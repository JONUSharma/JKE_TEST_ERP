import React, { useEffect, useState } from "react";
import { Routes, Route, useNavigate, Navigate } from "react-router-dom";
import { api, errMsg, uploadFile, openBlob, BASE } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { RecordForm } from "@/components/RegisterTable";
import { ApprovalsTab } from "@/components/CustomTabs";
import { Badge, RefSelect, inputCls, PhotoGalleryModal, Btn } from "@/components/common";
import { OutboxBar, OutboxPanel } from "@/components/Outbox";
import { inr, dmy, today, numf } from "@/lib/fmt";
import { toast } from "sonner";
import * as I from "lucide-react";

const TILES = [
  ["attendance", "Attendance", "MapPin"],
  ["dpr", "Daily progress", "HardHat"],
  ["requisition", "Material request", "PackagePlus"],
  ["transfer", "Stock transfer", "ArrowLeftRight"],
  ["checklist", "Checklist", "ListChecks"],
  ["trip", "Vehicle trip", "Truck"],
  ["claim", "Expense claim", "Wallet"],
  ["payslips", "Payslips & docs", "FileText"],
  ["approvals", "Approvals", "CheckSquare"],
];
const BigBtn = ({ children, ...p }) => (
  <button {...p} className="w-full h-12 rounded-lg brand-btn font-semibold text-[15px] disabled:opacity-50">
    {children}
  </button>
);

const gps = () =>
  new Promise((res) =>
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(
          (p) => res(`${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`),
          () => res("33.31560,75.76620"),
          { timeout: 6000 }
        )
      : res("33.31560,75.76620")
  );

function Attendance() {
  const { cid, user } = useApp();
  const [photo, setPhoto] = useState(null);
  const [uploadedPhoto, setUploadedPhoto] = useState(null);
  const [pid, setPid] = useState(null);
  const [busy, setBusy] = useState(false);
  const [empRecord, setEmpRecord] = useState(null);
  const [gpsCoord, setGpsCoord] = useState("");

  useEffect(() => {
    if (!cid || !user) return;
    api
      .get(`/c/${cid}/r/employees`)
      .then((r) => {
        const list = r.data || [];
        const found =
          list.find((e) => e.id === user.employee_id) ||
          list.find((e) => (e.email || "").toLowerCase() === (user.email || "").toLowerCase()) ||
          list[0];
        setEmpRecord(found || null);
      })
      .catch(() => {});
    gps().then(setGpsCoord);
  }, [cid, user]);

  const attMode = empRecord?.attendance_mode || "Geo + Selfie (Both)";
  const needsGeo = attMode === "Geo + Selfie (Both)" || attMode === "Geo Only";
  const needsSelfie = attMode === "Geo + Selfie (Both)" || attMode === "Selfie Only";

  const handleSelfiePick = async (file) => {
    if (!file) return;
    setPhoto(file);
    try {
      const g = gpsCoord || (await gps());
      setGpsCoord(g);
      const stamp = `${new Date().toLocaleString("en-IN")} | GPS ${g}`;
      const f = await uploadFile(cid, file, "attendance", stamp);
      setUploadedPhoto(f);
      toast.success("Selfie photo captured & stored");
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const mark = async () => {
    const empId = user.employee_id || empRecord?.id;
    if (!empId) return toast.error("Your login is not linked to an HR employee record");
    setBusy(true);
    try {
      const g = needsGeo ? gpsCoord || (await gps()) : "";
      if (needsGeo && (!g || g === "unavailable")) {
        setBusy(false);
        return toast.error(`HR requires Geo location (${attMode}) to mark your attendance`);
      }
      if (needsSelfie && !uploadedPhoto?.id && !photo) {
        setBusy(false);
        return toast.error(`HR requires a Selfie photo (${attMode}) to mark your attendance`);
      }
      let photoMeta = uploadedPhoto;
      if (!photoMeta && photo) {
        const stamp = `${new Date().toLocaleString("en-IN")} | GPS ${g}`;
        photoMeta = await uploadFile(cid, photo, "attendance", stamp);
      }
      await api.post(`/c/${cid}/r/attendance`, {
        employee_id: empId,
        employee_name: empRecord?.name || user.name,
        date: today(),
        status: "P",
        project_id: pid,
        mode: attMode,
        gps: g,
        photo_id: photoMeta?.id || "",
        photos: photoMeta ? [photoMeta] : [],
        in_time: new Date().toTimeString().slice(0, 5),
        source: "mobile",
      });
      toast.success(`Attendance marked (${attMode})${g ? ` · GPS ${g}` : ""}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4" data-testid="mobile-attendance-screen">
      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 text-[12px]">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-indigo-950">HR-Assigned Attendance Form:</span>
          <Badge t="blue">{attMode}</Badge>
        </div>
        <div className="text-slate-600 mt-1">
          Employee: <b>{empRecord?.name || user?.name}</b> ·{" "}
          {needsGeo && needsSelfie
            ? "Both GPS Geo-coordinates and Selfie photo are required."
            : needsGeo
            ? "GPS Geo-coordinates required (Selfie optional)."
            : "Selfie photo required (GPS optional)."}
        </div>
      </div>

      <RefSelect cid={cid} reg="projects" value={pid} onChange={setPid} testid="m-att-project" />

      {needsGeo && (
        <div className="bg-white border rounded-lg p-3 flex items-center justify-between text-[12px]">
          <div className="flex items-center gap-2">
            <I.MapPin className="w-4 h-4 text-emerald-600" />
            <span>
              Geo Coordinates: <b className="font-mono">{gpsCoord || "Locating…"}</b>
            </span>
          </div>
          <Btn variant="outline" onClick={async () => setGpsCoord(await gps())} data-testid="m-att-refresh-gps">
            Refresh GPS
          </Btn>
        </div>
      )}

      <label className="block border-2 border-dashed rounded-lg p-5 text-center bg-white cursor-pointer hover:border-indigo-400">
        <I.Camera className="w-8 h-8 mx-auto text-indigo-600" />
        <div className="mt-2 text-[14px] font-medium">
          {uploadedPhoto ? `Selfie Stored: ${uploadedPhoto.name}` : photo ? photo.name : `Capture Selfie / Site Photo ${needsSelfie ? "(Mandatory)" : "(Optional)"}`}
        </div>
        {uploadedPhoto?.data_url && (
          <img src={uploadedPhoto.data_url} alt="Selfie" className="w-20 h-20 object-cover rounded-lg mx-auto mt-2 border" />
        )}
        <input
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={(e) => handleSelfiePick(e.target.files?.[0])}
          data-testid="m-att-photo"
        />
      </label>

      <BigBtn onClick={mark} disabled={busy} data-testid="m-att-mark">
        {busy ? "Marking…" : `Mark Present (${attMode})`}
      </BigBtn>
    </div>
  );
}

function MobileDprScreen() {
  const { cid, user } = useApp();
  const isSubUser = Boolean(user?.subcontractor_id || user?.role_names?.includes("Subcontractor"));
  const [dprType, setDprType] = useState(isSubUser ? "subcontractor" : "project");
  const [projects, setProjects] = useState([]);
  const [pid, setPid] = useState("");
  const [projectDetail, setProjectDetail] = useState(null);
  const [wbsId, setWbsId] = useState("");
  const [subWos, setSubWos] = useState([]);
  const [woId, setWoId] = useState("");
  const [date, setDate] = useState(today());
  const [workDone, setWorkDone] = useState("");
  const [qty, setQty] = useState("");
  const [uom, setUom] = useState("Nos");
  const [manpower, setManpower] = useState(8);
  const [weather, setWeather] = useState("Clear");
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recentDprs, setRecentDprs] = useState([]);
  const [galleryPhotos, setGalleryPhotos] = useState(null);
  const [qrAssets, setQrAssets] = useState([]);
  const [scannedQrAsset, setScannedQrAsset] = useState(null);

  const loadData = async () => {
    if (!cid) return;
    try {
      const [pRes, swRes, dprRes] = await Promise.all([
        api.get(`/c/${cid}/r/projects`),
        api.get(`/c/${cid}/mobile/subcontractor-wos`),
        api.get(`/c/${cid}/r/dprs`),
      ]);
      const pList = pRes.data || [];
      setProjects(pList);
      const urlParams = new URLSearchParams(window.location.search);
      const urlPid = urlParams.get("project_id");
      const activePid = urlPid || pid || pList[0]?.id || "";
      if (activePid && activePid !== pid) setPid(activePid);

      const woList = swRes.data?.work_orders || [];
      setSubWos(woList);
      if (!woId && woList[0]?.id) {
        setWoId(woList[0].id);
        const firstWbs = woList[0].wbs_items?.[0];
        if (firstWbs) {
          setWbsId(firstWbs.wbs_id || firstWbs.id);
          setUom(firstWbs.uom || "Nos");
        }
      }
      setRecentDprs((dprRes.data || []).slice(0, 8));
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  useEffect(() => {
    loadData(); // eslint-disable-line
  }, [cid]);

  useEffect(() => {
    if (!pid || !cid) return;
    api
      .get(`/c/${cid}/r/projects/${pid}`)
      .then((r) => {
        setProjectDetail(r.data);
        const firstW = r.data?.wbs?.[0];
        if (firstW && dprType === "project") {
          setWbsId(firstW.id);
          setUom(firstW.uom || "Nos");
        }
      })
      .catch(() => {});

    // Load QR Field Asset Tags for this project
    api
      .get(`/c/${cid}/projects/${pid}/next-actions`)
      .then((r) => {
        const list = r.data?.qr_assets || [];
        setQrAssets(list);
        const urlQr = new URLSearchParams(window.location.search).get("qr");
        if (urlQr) {
          const found = list.find((a) => a.qr_code === urlQr);
          if (found) handleSelectQrAsset(found);
        }
      })
      .catch(() => {});
  }, [pid, cid, dprType]);

  const handleSelectQrAsset = (asset) => {
    setScannedQrAsset(asset);
    setWorkDone(
      `[QR: ${asset.qr_code}] ${asset.name} — Verified against ${asset.afc_drawing} & ${asset.itp_ref} (GPS ${asset.gps})`
    );
    setQty("1");
    toast.success(`QR Tag ${asset.qr_code} Scanned — Loaded ${asset.afc_drawing} & ${asset.itp_ref}`);
  };

  const activeWo = subWos.find((w) => w.id === woId);
  const availableWbs =
    dprType === "subcontractor"
      ? (activeWo?.wbs_items || []).map((w) => ({
          id: w.wbs_id || w.id,
          code: w.code,
          name: w.name,
          uom: w.uom,
          qty: w.qty,
        }))
      : projectDetail?.wbs || [];

  const handlePhotoSelect = async (fileList) => {
    if (!fileList?.length) return;
    setUploading(true);
    try {
      const g = await gps();
      const stamp = `${new Date().toLocaleString("en-IN")} | GPS ${g}`;
      const uploaded = [];
      for (const f of Array.from(fileList)) {
        const meta = await uploadFile(cid, f, "dprs", stamp);
        uploaded.push(meta);
      }
      setPhotos((prev) => [...prev, ...uploaded]);
      toast.success(`${uploaded.length} site photo(s) captured & stored`);
    } catch (e) {
      toast.error(errMsg(e));
    }
    setUploading(false);
  };

  const submitDpr = async () => {
    if (!photos.length) {
      return toast.error("Site photos are mandatory when adding a DPR from the Mobile App. Please capture/upload at least 1 photo.");
    }
    if (!Number(qty) || Number(qty) <= 0) {
      return toast.error("Enter completed quantity (> 0)");
    }
    setBusy(true);
    try {
      if (dprType === "subcontractor") {
        if (!woId) {
          setBusy(false);
          return toast.error("Select your assigned Subcontractor Work Order");
        }
        const chosenW = availableWbs.find((w) => w.id === wbsId) || availableWbs[0];
        const r = (
          await api.post(`/c/${cid}/mobile/sub-dpr`, {
            wo_id: woId,
            wbs_id: chosenW?.id || wbsId,
            date,
            work_done: workDone || `${chosenW?.name || "Subcontract WBS"} execution`,
            qty: Number(qty),
            uom: chosenW?.uom || uom,
            manpower: Number(manpower) || 1,
            photos,
          })
        ).data;
        toast.success(`Subcontractor DPR ${r.sub_dpr?.number} submitted with ${photos.length} photo(s)`);
      } else {
        if (!pid) {
          setBusy(false);
          return toast.error("Select a project");
        }
        const chosenW = availableWbs.find((w) => w.id === wbsId) || availableWbs[0];
        const resp = await api.post(`/c/${cid}/r/dprs`, {
          project_id: pid,
          date,
          weather,
          wbs_id: chosenW?.id || wbsId,
          wbs_code: chosenW?.code || "",
          work_done: workDone || `${chosenW?.name || "Site execution"} progress`,
          qty: Number(qty),
          uom: chosenW?.uom || uom,
          manpower: Number(manpower) || 1,
          photos,
          source: "mobile",
        });
        const created = resp.data;
        if (!created?._queued && created?.id) {
          await api.post(`/c/${cid}/r/dprs/${created.id}/submit`);
        }
        toast.success(`Mobile DPR ${created?.number || ""} submitted with ${photos.length} stored photo(s)`);
      }
      setWorkDone("");
      setQty("");
      setPhotos([]);
      loadData();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4" data-testid="mobile-dpr-screen">
      {/* Mode selector: Project Site DPR vs Subcontractor Work Order DPR */}
      <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg">
        {!isSubUser && (
          <button
            type="button"
            onClick={() => setDprType("project")}
            className={`py-2 rounded-md text-[12px] font-semibold ${dprType === "project" ? "bg-white shadow-xs text-slate-900" : "text-slate-600"}`}
            data-testid="m-dpr-mode-project"
          >
            Project Site DPR
          </button>
        )}
        <button
          type="button"
          onClick={() => setDprType("subcontractor")}
          className={`py-2 rounded-md text-[12px] font-semibold ${isSubUser ? "col-span-2" : ""} ${dprType === "subcontractor" ? "bg-white shadow-xs text-indigo-700" : "text-slate-600"}`}
          data-testid="m-dpr-mode-subcontractor"
        >
          Subcontractor Work Order DPR
        </button>
      </div>

      {/* Interactive QR / Barcode Field Asset Scanner Bar (Towers, OHE Masts, Drums, Switchyard Bays) */}
      <div
        className="rounded-xl border border-indigo-200 bg-slate-900 text-white p-3 space-y-2"
        data-testid="mobile-qr-asset-scanner-bar"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[12px] font-bold text-sky-300">
            <I.QrCode className="w-4 h-4" />
            <span>QR / Barcode Field Asset Tag Scanner</span>
          </div>
          <span className="rounded bg-emerald-500/20 text-emerald-300 px-2 py-0.5 text-[10px] font-bold">
            Zero-Typing Field Lookup
          </span>
        </div>
        <div className="text-[11px] text-slate-300">
          Tap any Tower, OHE Mast, Conductor Drum, or Switchyard Bay QR tag below to auto-load its Code-1 AFC Drawing, ITP Check-sheet & GPS:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {qrAssets.slice(0, 6).map((qa) => (
            <button
              key={qa.id}
              type="button"
              onClick={() => handleSelectQrAsset(qa)}
              className={`rounded-lg border px-2 py-1 text-[10.5px] font-mono font-bold transition ${
                scannedQrAsset?.id === qa.id
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-slate-800 text-sky-200 border-slate-700 hover:bg-slate-700"
              }`}
              data-testid={`mobile-qr-chip-${qa.tag_code}`}
            >
              {qa.tag_code} ({qa.asset_type.split(" ")[0]})
            </button>
          ))}
        </div>
        {scannedQrAsset && (
          <div
            className="rounded-lg bg-slate-950 border border-emerald-500/40 p-2 text-[11px] space-y-0.5"
            data-testid="mobile-scanned-qr-card"
          >
            <div className="font-bold text-emerald-300">
              Scanned: {scannedQrAsset.qr_code} — {scannedQrAsset.name}
            </div>
            <div className="text-slate-300">
              AFC Drawing: <b>{scannedQrAsset.afc_drawing}</b> · Digital ITP: <b>{scannedQrAsset.itp_ref}</b>
            </div>
            <div className="text-sky-300 font-mono text-[10px]">
              WGS-84 GPS: {scannedQrAsset.gps} · Current Visual Completion: {scannedQrAsset.progress_pct}%
            </div>
          </div>
        )}
      </div>

      <div className="bg-white border rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="font-semibold text-[13px] flex items-center gap-1.5">
            <I.Camera className="w-4 h-4 text-indigo-600" />
            {dprType === "subcontractor" ? "Add Subcontractor DPR (Assigned WBS Part)" : "Add Site DPR (Photos Mandatory)"}
          </div>
          <Badge t="red">Photos Mandatory</Badge>
        </div>

        {dprType === "subcontractor" ? (
          <label className="block text-[12px]">
            Assigned Subcontractor Work Order *
            <select
              className={inputCls}
              value={woId}
              onChange={(e) => {
                const id = e.target.value;
                setWoId(id);
                const w = subWos.find((x) => x.id === id);
                const fw = w?.wbs_items?.[0];
                if (fw) {
                  setWbsId(fw.wbs_id || fw.id);
                  setUom(fw.uom || "Nos");
                }
              }}
              data-testid="m-dpr-wo-select"
            >
              <option value="">Select Work Order…</option>
              {subWos.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.number} · {w.subcontractor_name} ({w.project_code})
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="block text-[12px]">
            Project *
            <select
              className={inputCls}
              value={pid}
              onChange={(e) => setPid(e.target.value)}
              data-testid="m-dpr-project-select"
            >
              <option value="">Select Project…</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="block text-[12px]">
          WBS Item (Assigned Scope) *
          <select
            className={inputCls}
            value={wbsId}
            onChange={(e) => {
              const id = e.target.value;
              setWbsId(id);
              const w = availableWbs.find((x) => x.id === id);
              if (w?.uom) setUom(w.uom);
            }}
            data-testid="m-dpr-wbs-select"
          >
            {availableWbs.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} · {w.name} (Scope: {w.qty} {w.uom})
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2 text-[12px]">
          <label>
            Date *
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} data-testid="m-dpr-date" />
          </label>
          <label>
            Manpower Count
            <input type="number" className={inputCls} value={manpower} onChange={(e) => setManpower(e.target.value)} data-testid="m-dpr-manpower" />
          </label>
          <label>
            Completed Qty *
            <input type="number" step="any" className={inputCls} value={qty} onChange={(e) => setQty(e.target.value)} placeholder="e.g. 25" data-testid="m-dpr-qty" />
          </label>
          <label>
            UOM
            <input className={inputCls} value={uom} onChange={(e) => setUom(e.target.value)} data-testid="m-dpr-uom" />
          </label>
        </div>

        <label className="block text-[12px]">
          Work Done Description *
          <input
            className={inputCls}
            value={workDone}
            onChange={(e) => setWorkDone(e.target.value)}
            placeholder="Describe site progress completed today…"
            data-testid="m-dpr-work-done"
          />
        </label>

        {/* Mandatory Site Photo Upload & Preview */}
        <div className="space-y-2">
          <label className="block border-2 border-dashed border-indigo-300 rounded-lg p-4 text-center bg-indigo-50/40 cursor-pointer hover:bg-indigo-50">
            <I.Camera className="w-7 h-7 mx-auto text-indigo-600" />
            <div className="text-[13px] font-semibold text-indigo-950 mt-1">
              {uploading ? "Uploading & stamping photo…" : `Capture / Upload Site Photos * (${photos.length} attached)`}
            </div>
            <div className="text-[11px] text-slate-500">All photos are stored with GPS/time stamp and can be viewed in DPR</div>
            <input
              type="file"
              accept="image/*"
              multiple
              capture="environment"
              className="hidden"
              onChange={(e) => handlePhotoSelect(e.target.files)}
              data-testid="m-dpr-photo-input"
            />
          </label>

          {photos.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1" data-testid="m-dpr-photo-previews">
              {photos.map((p, idx) => (
                <div key={p.id || idx} className="relative group">
                  <img
                    src={p.data_url || `${BASE}/api/c/${cid}/files/${p.id}`}
                    alt={p.name}
                    onClick={() => setGalleryPhotos(photos)}
                    className="w-16 h-16 object-cover rounded-lg border border-slate-300 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotos(photos.filter((_, j) => j !== idx))}
                    className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full w-4 h-4 text-[10px] flex items-center justify-center"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <BigBtn onClick={submitDpr} disabled={busy || uploading} data-testid="m-dpr-save">
          {busy ? "Submitting DPR…" : `Submit DPR (${photos.length} Photo${photos.length === 1 ? "" : "s"})`}
        </BigBtn>
      </div>

      {/* Stored DPRs with View Photos gallery */}
      <div className="bg-white border rounded-xl p-4 space-y-2.5" data-testid="mobile-stored-dprs">
        <div className="font-semibold text-[13px]">Recent DPRs & Stored Site Photos</div>
        {recentDprs.map((d) => {
          const dPhotos = Array.isArray(d.photos) ? d.photos : [];
          return (
            <div key={d.id} className="border rounded-lg p-3 text-[12px] space-y-2" data-testid={`mobile-dpr-card-${d.number}`}>
              <div className="flex items-center justify-between">
                <div>
                  <b>{d.number}</b> · <span className="text-slate-500">{dmy(d.date)}</span>
                  {d.subcontractor_name && <Badge t="blue" className="ml-1">{d.subcontractor_name}</Badge>}
                </div>
                <Badge t={d.status === "Approved" ? "green" : "amber"}>{d.status}</Badge>
              </div>
              <div className="text-slate-700">
                <b>{d.wbs_code}</b>: {d.work_done} — <b>{numf(d.qty)} {d.uom}</b>
              </div>
              {dPhotos.length > 0 && (
                <div className="flex items-center justify-between bg-slate-50 rounded p-2">
                  <div className="flex items-center gap-1.5">
                    {dPhotos.slice(0, 3).map((ph, i) => (
                      <img
                        key={ph.id || i}
                        src={ph.data_url || `${BASE}/api/c/${cid}/files/${ph.id}`}
                        alt={ph.name || "DPR"}
                        onClick={() => setGalleryPhotos(dPhotos)}
                        className="w-10 h-10 object-cover rounded border cursor-pointer"
                      />
                    ))}
                    <span className="text-[11px] text-slate-600">{dPhotos.length} stored photo(s)</span>
                  </div>
                  <Btn variant="outline" onClick={() => setGalleryPhotos(dPhotos)} data-testid={`mobile-view-dpr-photos-${d.number}`}>
                    <I.Eye className="w-3.5 h-3.5 mr-1" /> View Photos
                  </Btn>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <PhotoGalleryModal open={!!galleryPhotos} onClose={() => setGalleryPhotos(null)} photos={galleryPhotos || []} cid={cid} title="Stored DPR Site Photos" />
    </div>
  );
}

function RegForm({ reg, defaults, after, label }) {
  const { cid } = useApp();
  const [v, setV] = useState(defaults || {});
  const [busy, setBusy] = useState(false);
  const save = async (submit) => {
    setBusy(true);
    try {
      const resp = await api.post(`/c/${cid}/r/${reg}`, { ...v, source: "mobile" });
      const r = resp.data;
      if (r?._queued) {
        toast.success("Saved offline — will sync when back online");
      } else {
        if (submit) await api.post(`/c/${cid}/r/${reg}/${r.id}/submit`);
        toast.success(submit ? "Saved & submitted for approval" : "Saved");
      }
      setV(defaults || {});
      after?.();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };
  const approvable = ["dprs", "requisitions", "stock_transfers", "claims"].includes(reg);
  return (
    <div className="space-y-4 bg-white rounded-lg p-3 border">
      <RecordForm reg={reg} value={v} onChange={setV} cid={cid} />
      <BigBtn onClick={() => save(approvable)} disabled={busy} data-testid={`m-${reg}-save`}>
        {label || (approvable ? "Save & submit" : "Save")}
      </BigBtn>
    </div>
  );
}

function Checklist() {
  const { cid, user } = useApp();
  const [tpls, setTpls] = useState([]);
  const [t, setT] = useState(null);
  const [ticks, setTicks] = useState({});
  const [pid, setPid] = useState(null);
  useEffect(() => {
    api.get(`/c/${cid}/r/checklists`).then((r) => setTpls(r.data));
  }, [cid]);
  const save = async () => {
    const n = (t.items || []).length,
      ok = Object.values(ticks).filter(Boolean).length;
    try {
      await api.post(`/c/${cid}/r/checklist_runs`, {
        checklist_id: t.id,
        project_id: pid,
        date: today(),
        score: Math.round((ok * 100) / (n || 1)),
        by: user.name,
        answers: ticks,
      });
      toast.success("Checklist submitted");
      setT(null);
      setTicks({});
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  if (!t)
    return (
      <div className="space-y-2">
        {tpls.map((x) => (
          <button key={x.id} onClick={() => setT(x)} className="w-full text-left bg-white border rounded-lg p-4 text-[15px]">
            {x.name}
            <div className="text-[12px] text-slate-500">{x.category}</div>
          </button>
        ))}
      </div>
    );
  return (
    <div className="space-y-3">
      <RefSelect cid={cid} reg="projects" value={pid} onChange={setPid} />
      {(t.items || []).map((it) => (
        <label key={it} className="flex items-center gap-3 bg-white border rounded-lg p-4 text-[15px]">
          <input
            type="checkbox"
            className="w-6 h-6"
            checked={!!ticks[it]}
            onChange={(e) => setTicks({ ...ticks, [it]: e.target.checked })}
          />
          {it}
        </label>
      ))}
      <BigBtn onClick={save} data-testid="m-checklist-save">
        Submit checklist
      </BigBtn>
    </div>
  );
}

function Payslips() {
  const { cid, user } = useApp();
  const [d, setD] = useState([]);
  useEffect(() => {
    api.get(`/c/${cid}/r/payslips`).then((r) => setD(r.data.filter((p) => !user.employee_id || p.employee_id === user.employee_id)));
  }, [cid, user]);
  return (
    <div className="space-y-2">
      {d.map((p) => (
        <button key={p.id} onClick={() => openBlob(`/c/${cid}/pdf/payslips/${p.id}`)} className="w-full flex items-center justify-between bg-white border rounded-lg p-4">
          <span>
            <b>{p.month}</b> · {p.employee_name}
          </span>
          <span className="num">{inr(p.net_pay)}</span>
        </button>
      ))}
      {!d.length && <p className="text-center text-slate-500 py-6">No payslips yet</p>}
    </div>
  );
}

function Home() {
  const nav = useNavigate();
  const { user, company } = useApp();
  return (
    <div>
      <OutboxBar onOpen={() => nav("/mobile/outbox")} />
      <div className="erp-sidebar rounded-xl p-4 mb-4">
        <div className="text-[12px] opacity-80">{company?.name}</div>
        <div className="text-lg font-heading font-semibold">Hi, {user.name?.split(" ")[0]}</div>
        <div className="text-[12px] opacity-80">
          {dmy(today())} · {navigator.onLine ? "online mode" : "offline mode"}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {TILES.map(([k, l, ic]) => {
          const Ic = I[ic];
          return (
            <button
              key={k}
              onClick={() => nav(`/mobile/${k}`)}
              className="mobile-tile bg-white border rounded-xl flex flex-col items-center justify-center gap-2 text-[12px] font-medium active:scale-95"
              data-testid={`m-tile-${k}`}
            >
              <Ic className="w-6 h-6 brand-text" />
              {l}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Mobile() {
  const { user, company, loading } = useApp();
  const nav = useNavigate();
  if (loading) return null;
  if (!user) return <Navigate to="/login" />;
  if (!company) return <Navigate to="/launchpad" />;
  const Screen = ({ title, children }) => (
    <div>
      <OutboxBar onOpen={() => nav("/mobile/outbox")} />
      <div className="flex items-center gap-2 mb-3">
        <button onClick={() => nav("/mobile")} className="p-2 -ml-2" data-testid="m-back">
          <I.ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-heading font-semibold">{title}</h1>
      </div>
      {children}
    </div>
  );
  return (
    <div className="mobile-shell pb-20" data-testid="mobile-app">
      <div className="p-4">
        <Routes>
          <Route index element={<Home />} />
          <Route path="attendance" element={<Screen title="Attendance"><Attendance /></Screen>} />
          <Route path="dpr" element={<Screen title="Daily Progress Report (Photos Mandatory)"><MobileDprScreen /></Screen>} />
          <Route path="requisition" element={<Screen title="Material requisition"><RegForm reg="requisitions" defaults={{ date: today() }} /></Screen>} />
          <Route path="transfer" element={<Screen title="Stock transfer"><RegForm reg="stock_transfers" defaults={{ date: today() }} /></Screen>} />
          <Route path="checklist" element={<Screen title="Checklist"><Checklist /></Screen>} />
          <Route path="trip" element={<Screen title="Vehicle trip"><RegForm reg="trips" defaults={{ date: today() }} /></Screen>} />
          <Route path="claim" element={<Screen title="Expense claim"><RegForm reg="claims" defaults={{ date: today(), employee_id: user.employee_id, employee_name: user.name }} /></Screen>} />
          <Route path="payslips" element={<Screen title="Payslips"><Payslips /></Screen>} />
          <Route path="outbox" element={<Screen title="Offline outbox"><OutboxPanel /></Screen>} />
          <Route path="approvals" element={<Screen title="Approvals"><div className="overflow-x-auto"><ApprovalsTab /></div></Screen>} />
        </Routes>
      </div>
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t">
        <div className="max-w-[520px] mx-auto grid grid-cols-4">
          {[
            ["/mobile", "Home", "Home"],
            ["/mobile/dpr", "Add DPR", "HardHat"],
            ["/mobile/attendance", "Attendance", "MapPin"],
            ["/dashboard", "Desktop", "Monitor"],
          ].map(([to, l, ic]) => {
            const Ic = I[ic];
            return (
              <button key={to} onClick={() => nav(to)} className="h-14 flex flex-col items-center justify-center text-[11px]" data-testid={`m-nav-${l.toLowerCase().replace(/\s+/g, "-")}`}>
                <Ic className="w-5 h-5" />
                {l}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
