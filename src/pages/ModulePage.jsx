import React, { useEffect, useState } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { api, errMsg, openBlob } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { MODULES, REG, CUSTOM_TABS } from "@/config/registers";
import RegisterTable from "@/components/RegisterTable";
import { CUSTOM } from "@/components/CustomTabs";
import { RfqActions, PoActions } from "@/components/Procurement";
import { PageHeader, Btn, Badge, RefSelect, inputCls, useRef_ } from "@/components/common";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { inr, numf } from "@/lib/fmt";
import { toast } from "sonner";
import { UserCheck, KeyRound, Package, Star, ShieldAlert, MapPin, FolderKanban, HardHat, Smartphone, Plus } from "lucide-react";

function EmpActions({ r, load }) {
  const { cid } = useApp();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState([]);
  const verify = async () => { try { const x = (await api.post(`/c/${cid}/employees/${r.id}/verify-docs`, { verified: sel })).data; toast.success(x.docs_verified ? "All mandatory docs verified — login unlocked" : "Saved; mandatory docs still pending"); setOpen(false); load(); } catch (e) { toast.error(errMsg(e)); } };
  const login = async () => { if (!r.email) return toast.error("Employee has no email"); try { const x = (await api.post(`/c/${cid}/employees/${r.id}/create-login`, {})).data; toast.success(`Login created (Welcome@123)${x.onboarding_locked ? " — locked until HR verifies documents" : ""}`); } catch (e) { toast.error(errMsg(e)); } };
  return (<>
    <button title="Verify onboarding documents" className="p-1 rounded hover:bg-slate-100" onClick={() => { setSel((r.onboarding_docs || []).filter((d) => d.verified).map((d) => d.name)); setOpen(true); }} data-testid={`emp-verify-${r.id}`}><UserCheck className="w-3.5 h-3.5 text-emerald-700" /></button>
    <button title="Create login" className="p-1 rounded hover:bg-slate-100" onClick={login}><KeyRound className="w-3.5 h-3.5" /></button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="bg-white max-w-md"><DialogHeader><DialogTitle>Onboarding gate · {r.name}</DialogTitle></DialogHeader>
      <p className="text-[12px] text-slate-500">Stage 1: documents collected. Stage 2: HR verifies. Login stays locked until all mandatory documents are verified.</p>
      {(r.onboarding_docs || [{ name: "Aadhaar", mandatory: true }, { name: "PAN", mandatory: true }, { name: "Bank details", mandatory: true }]).map((d) => (
        <label key={d.name} className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={sel.includes(d.name)} onChange={(e) => setSel(e.target.checked ? [...sel, d.name] : sel.filter((x) => x !== d.name))} data-testid={`verify-doc-${d.name}`} />{d.name} {d.mandatory !== false && <Badge t="amber">mandatory</Badge>}</label>))}
      <Btn onClick={verify} data-testid="verify-docs-save">Save verification</Btn></DialogContent></Dialog>
  </>);
}

function IncidentActions({ r, load }) {
  const { cid } = useApp();
  const [open, setOpen] = useState(false);
  const [ins, setIns] = useState(null);
  const [amt, setAmt] = useState("");
  const go = async () => { try { await api.post(`/c/${cid}/incidents/${r.id}/insurance-claim`, { insurance_id: ins, amount: Number(amt || 0) }); toast.success("Insurance claim started"); setOpen(false); load(); } catch (e) { toast.error(errMsg(e)); } };
  return (<><button title="Start insurance claim" className="p-1 rounded hover:bg-slate-100" onClick={() => setOpen(true)}><ShieldAlert className="w-3.5 h-3.5 text-amber-700" /></button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="bg-white max-w-md"><DialogHeader><DialogTitle>Start insurance claim</DialogTitle></DialogHeader>
      <RefSelect cid={cid} reg="insurance" value={ins} onChange={setIns} />
      <label className="block text-[12px]">Claim Amount (₹)<input type="number" className={inputCls} value={amt} onChange={(e) => setAmt(e.target.value)} /></label>
      <Btn onClick={go} disabled={!ins}>File claim</Btn></DialogContent></Dialog></>);
}

export function GenerateSubWoFromWbsModal({ open, onClose, onCreated, defaultProjectId }) {
  const { cid } = useApp();
  const projects = useRef_(cid, "projects");
  const subcontractors = useRef_(cid, "subcontractors");
  const [pid, setPid] = useState(defaultProjectId || "");
  const [subId, setSubId] = useState("");
  const [projectDetail, setProjectDetail] = useState(null);
  const [selectedWbs, setSelectedWbs] = useState({});
  const [retentionPct, setRetentionPct] = useState(5);
  const [grantMobile, setGrantMobile] = useState(true);
  const [mobileEmail, setMobileEmail] = useState("");
  const [mobilePassword, setMobilePassword] = useState("Demo@123");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      const initialPid = defaultProjectId || projects[0]?.id || "";
      setPid(initialPid);
      if (subcontractors[0]?.id && !subId) {
        setSubId(subcontractors[0].id);
        setMobileEmail(subcontractors[0].email || `sub.${subcontractors[0].id.slice(-4)}@jkee.in`);
      }
    }
  }, [open, projects, subcontractors, defaultProjectId]);

  useEffect(() => {
    if (!pid || !cid) {
      setProjectDetail(null);
      setSelectedWbs({});
      return;
    }
    api.get(`/c/${cid}/r/projects/${pid}`).then((r) => {
      const p = r.data;
      setProjectDetail(p);
      const init = {};
      (p.wbs || []).forEach((w) => {
        init[w.id] = {
          selected: true,
          qty: Number(w.qty) || 0,
          rate: Number(w.rate) || 0,
        };
      });
      setSelectedWbs(init);
    }).catch(() => {});
  }, [pid, cid]);

  const wbsRows = projectDetail?.wbs || [];
  const chosenItems = wbsRows
    .filter((w) => selectedWbs[w.id]?.selected && Number(selectedWbs[w.id]?.qty) > 0)
    .map((w) => ({
      wbs_id: w.id,
      code: w.code,
      name: w.name,
      uom: w.uom,
      qty: Number(selectedWbs[w.id]?.qty) || 0,
      rate: Number(selectedWbs[w.id]?.rate ?? w.rate) || 0,
    }));

  const totalWoAmount = chosenItems.reduce((s, it) => s + it.qty * it.rate, 0);

  const submit = async () => {
    if (!pid) return toast.error("Select a project");
    if (!subId) return toast.error("Select a subcontractor");
    if (!chosenItems.length) return toast.error("Select at least one WBS item and quantity from the project");
    setBusy(true);
    try {
      const r = (
        await api.post(`/c/${cid}/projects/${pid}/subcontractor-wo`, {
          subcontractor_id: subId,
          wbs_items: chosenItems,
          retention_pct: Number(retentionPct) || 5,
          grant_mobile_access: grantMobile,
          mobile_email: mobileEmail,
          mobile_password: mobilePassword,
        })
      ).data;
      toast.success(
        `Work Order ${r.wo?.number} (${inr(r.wo?.amount)}) generated from WBS${r.mobile_login ? ` · Subcontractor Mobile Login active (${r.mobile_login})` : ""}`
      );
      onCreated?.(r);
      onClose?.();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose?.()}>
      <DialogContent className="bg-white max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="generate-sub-wo-dialog">
        <DialogHeader>
          <DialogTitle>Generate Subcontractor Work Order from Project WBS & Grant Mobile DPR Access</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-[12px]">
          <div className="grid sm:grid-cols-3 gap-3 bg-slate-50 border rounded-lg p-3">
            <label>
              Project *
              <select
                className={inputCls}
                value={pid}
                onChange={(e) => setPid(e.target.value)}
                data-testid="sub-wo-project-select"
              >
                <option value="">Select project…</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} · {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Subcontractor *
              <select
                className={inputCls}
                value={subId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSubId(id);
                  const sub = subcontractors.find((s) => s.id === id);
                  if (sub) setMobileEmail(sub.email || `sub.${sub.name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8)}@jkee.in`);
                }}
                data-testid="sub-wo-subcontractor-select"
              >
                <option value="">Select subcontractor…</option>
                {subcontractors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.trade || "EPC"})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Retention %
              <input
                type="number"
                className={inputCls}
                value={retentionPct}
                onChange={(e) => setRetentionPct(e.target.value)}
                data-testid="sub-wo-retention"
              />
            </label>
          </div>

          <div>
            <div className="font-semibold text-[13px] mb-1">
              Select Scope & Quantity of Work from Project WBS ({chosenItems.length} WBS items selected · Total {inr(totalWoAmount)})
            </div>
            <div className="border rounded-lg overflow-x-auto max-h-64">
              <table className="erp-table w-full" data-testid="sub-wo-wbs-table">
                <thead>
                  <tr>
                    <th className="w-10">Include</th>
                    <th>WBS Code</th>
                    <th>WBS Activity / Description</th>
                    <th>UOM</th>
                    <th className="text-right">Project WBS Qty</th>
                    <th className="text-right">Subcontract Qty</th>
                    <th className="text-right">Subcontract Rate (₹)</th>
                    <th className="text-right">Line Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {wbsRows.map((w) => {
                    const st = selectedWbs[w.id] || { selected: false, qty: w.qty, rate: w.rate };
                    const amt = (Number(st.qty) || 0) * (Number(st.rate) || 0);
                    return (
                      <tr key={w.id} data-testid={`sub-wo-wbs-row-${w.id}`}>
                        <td>
                          <input
                            type="checkbox"
                            checked={!!st.selected}
                            onChange={(e) =>
                              setSelectedWbs({
                                ...selectedWbs,
                                [w.id]: { ...st, selected: e.target.checked },
                              })
                            }
                            data-testid={`sub-wo-wbs-check-${w.id}`}
                          />
                        </td>
                        <td className="font-mono text-[11px]">{w.code}</td>
                        <td className="font-medium">{w.name}</td>
                        <td>{w.uom}</td>
                        <td className="n text-slate-500">{numf(w.qty)}</td>
                        <td className="text-right">
                          <input
                            type="number"
                            className="w-24 h-7 border rounded px-1.5 text-right text-[12px]"
                            value={st.qty ?? 0}
                            onChange={(e) =>
                              setSelectedWbs({
                                ...selectedWbs,
                                [w.id]: { ...st, qty: Number(e.target.value) || 0, selected: true },
                              })
                            }
                            data-testid={`sub-wo-wbs-qty-${w.id}`}
                          />
                        </td>
                        <td className="text-right">
                          <input
                            type="number"
                            className="w-28 h-7 border rounded px-1.5 text-right text-[12px]"
                            value={st.rate ?? 0}
                            onChange={(e) =>
                              setSelectedWbs({
                                ...selectedWbs,
                                [w.id]: { ...st, rate: Number(e.target.value) || 0, selected: true },
                              })
                            }
                            data-testid={`sub-wo-wbs-rate-${w.id}`}
                          />
                        </td>
                        <td className="n font-semibold">{st.selected ? inr(amt) : "—"}</td>
                      </tr>
                    );
                  })}
                  {!wbsRows.length && (
                    <tr>
                      <td colSpan={8} className="text-center text-slate-400 py-4">
                        No WBS items found on this project.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-3 space-y-2">
            <label className="flex items-center gap-2 font-semibold text-indigo-950 cursor-pointer">
              <input
                type="checkbox"
                checked={grantMobile}
                onChange={(e) => setGrantMobile(e.target.checked)}
                data-testid="sub-wo-grant-mobile"
              />
              <Smartphone className="w-4 h-4 text-indigo-700" />
              <span>Grant Subcontractor Mobile App Access to Add DPR for their Assigned WBS Part</span>
            </label>
            {grantMobile && (
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <label>
                  Subcontractor Mobile Login Email
                  <input
                    className={inputCls}
                    value={mobileEmail}
                    onChange={(e) => setMobileEmail(e.target.value)}
                    placeholder="subcontractor@jkee.in"
                    data-testid="sub-wo-mobile-email"
                  />
                </label>
                <label>
                  Subcontractor Mobile Password
                  <input
                    className={inputCls}
                    value={mobilePassword}
                    onChange={(e) => setMobilePassword(e.target.value)}
                    placeholder="Demo@123"
                    data-testid="sub-wo-mobile-password"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Btn variant="outline" onClick={onClose}>
            Cancel
          </Btn>
          <Btn onClick={submit} disabled={busy} data-testid="sub-wo-create-confirm">
            {busy ? "Generating…" : `Generate Work Order (${inr(totalWoAmount)})`}
          </Btn>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const ACTIONS = {
  rfqs: (r, l) => <RfqActions r={r} load={l} />,
  pos: (r, l) => <PoActions r={r} load={l} />,
  employees: (r, l) => <EmpActions r={r} load={l} />,
  incidents: (r, l) => <IncidentActions r={r} load={l} />,
};

export function useRegActions(cid) {
  return {
    ...ACTIONS,
    ra_bills: (r) => <button title="Submission pack" className="p-1 rounded hover:bg-slate-100" onClick={() => openBlob(`/c/${cid}/ra_bills/${r.id}/pack`)} data-testid={`ra-pack-${r.id}`}><Package className="w-3.5 h-3.5 text-indigo-700" /></button>,
    subcontractors: (r, l) => <button title="Recompute rating (NCR aware)" className="p-1 rounded hover:bg-slate-100" onClick={async () => { const x = (await api.get(`/c/${cid}/subcontractors/${r.id}/rating`)).data; toast.success(`Score ${x.score} (avg WO ${x.avg_wo_rating}, ${x.ncr_total} NCRs, ${x.ncr_open} open)`); l(); }}><Star className="w-3.5 h-3.5 text-amber-600" /></button>,
  };
}

export default function ModulePage() {
  const { mod } = useParams();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const { cid, user } = useApp();
  const sites = useRef_(cid, "sites");
  const projects = useRef_(cid, "projects");
  const [locFilter, setLocFilter] = useState("");
  const [projFilter, setProjFilter] = useState("");
  const [subWoOpen, setSubWoOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const m = MODULES.find((x) => x.key === mod);
  const actions = useRegActions(cid);
  if (!m) return "Unknown module";
  const tabs = m.tabs.filter((t) => !user.hidden_tabs?.includes(t));
  const tab = sp.get("tab") && tabs.includes(sp.get("tab")) ? sp.get("tab") : tabs[0];
  const C = CUSTOM[tab];

  // Build register filter for Inventory (M5) location-wise filtering and Site Progress (M6) project-wise filtering
  const regFilter = {};
  if (mod === "M5" && locFilter && ["stock_ledger", "stock_transfers", "grns", "equipment"].includes(tab)) {
    regFilter.location = locFilter;
  }
  if (mod === "M6" && projFilter && ["dprs", "drawings", "rfis"].includes(tab)) {
    regFilter.project_id = projFilter;
  }
  if (mod === "M7" && projFilter && ["work_orders", "sub_dprs", "sub_bills"].includes(tab)) {
    regFilter.project_id = projFilter;
  }

  return (
    <div className="fade-up">
      <PageHeader title={m.title}>
        {mod === "M7" && (
          <div className="flex items-center gap-2">
            <Btn variant="outline" onClick={() => nav("/mobile/dpr")} data-testid="sub-open-mobile-dpr-btn">
              <Smartphone className="w-3.5 h-3.5" /> Subcontractor Mobile DPR
            </Btn>
            <Btn onClick={() => setSubWoOpen(true)} data-testid="sub-generate-wo-wbs-btn">
              <Plus className="w-3.5 h-3.5" /> Generate Work Order from Project WBS
            </Btn>
          </div>
        )}
      </PageHeader>

      {/* Location-wise filtering bar in Inventory (M5) */}
      {mod === "M5" && tab !== "_stock" && (
        <div className="bg-white border rounded-lg p-2.5 mb-3 flex flex-wrap items-center justify-between gap-2" data-testid="inventory-location-filter-bar">
          <label className="text-[12px] font-medium flex items-center gap-2">
            <MapPin className="w-4 h-4 text-indigo-600" />
            <span>Filter Inventory by Location:</span>
            <select
              className={`${inputCls} w-64`}
              value={locFilter}
              onChange={(e) => setLocFilter(e.target.value)}
              data-testid="inventory-location-select"
            >
              <option value="">All Locations (Central Store + All Sites)</option>
              <option value="CENTRAL">Central Store (CENTRAL)</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.state || "Site"})
                </option>
              ))}
            </select>
          </label>
          {locFilter && (
            <Btn variant="ghost" onClick={() => setLocFilter("")}>
              Clear Location Filter
            </Btn>
          )}
        </div>
      )}

      {/* Project-wise filtering bar in Site Progress (M6) & Subcontractors (M7) */}
      {(mod === "M6" || mod === "M7") && (
        <div className="bg-white border rounded-lg p-2.5 mb-3 flex flex-wrap items-center justify-between gap-2" data-testid="site-progress-project-filter-bar">
          <label className="text-[12px] font-medium flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-indigo-600" />
            <span>Filter by Project:</span>
            <select
              className={`${inputCls} w-72`}
              value={projFilter}
              onChange={(e) => setProjFilter(e.target.value)}
              data-testid="site-progress-project-select"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
          </label>
          {projFilter && (
            <Btn variant="ghost" onClick={() => setProjFilter("")} data-testid="site-progress-project-clear">
              Show All Projects
            </Btn>
          )}
        </div>
      )}

      {/* International EPC Standard Controls Suite for M3 through M12 */}
      <InternationalModuleSuite
        mod={mod}
        cid={cid}
        projFilter={projFilter}
        onReload={() => setReloadKey((k) => k + 1)}
      />

      <div className="flex flex-wrap gap-1 mb-3 border-b border-slate-200" data-testid="module-tabs">
        {tabs.map((t) => (
          <button key={t} onClick={() => setSp({ tab: t })} className={`px-3 py-1.5 text-[12px] font-medium rounded-t-md -mb-px border ${t === tab ? "bg-white border-slate-200 border-b-white brand-text" : "border-transparent text-slate-600 hover:text-slate-900"}`} data-testid={`tab-${t}`}>
            {CUSTOM_TABS[t] || REG[t]?.title || t}
          </button>
        ))}
      </div>
      {C ? (
        <C />
      ) : (
        <RegisterTable
          key={`${tab}-${locFilter}-${projFilter}-${reloadKey}`}
          reg={tab}
          filter={regFilter}
          defaults={projFilter ? { project_id: projFilter } : undefined}
          actions={actions[tab]}
          reloadKey={reloadKey}
        />
      )}

      {subWoOpen && (
        <GenerateSubWoFromWbsModal
          open={subWoOpen}
          onClose={() => setSubWoOpen(false)}
          defaultProjectId={projFilter}
          onCreated={() => setReloadKey((k) => k + 1)}
        />
      )}
    </div>
  );
}

function InternationalModuleSuite({ mod, cid, onReload }) {
  const [data, setData] = useState(null);
  const [expanded, setExpanded] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const supported = ["M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "M11", "M12"].includes(mod);

  const loadSuite = async () => {
    if (!supported || !cid) return;
    try {
      const r = await api.get(`/c/${cid}/international-suite/${mod}`);
      setData(r.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadSuite();
  }, [mod, cid]);

  if (!supported || !data) return null;

  const runAction = async (action, payload = {}, successMsg = "Updated") => {
    setBusyId(payload.id || action);
    try {
      const r = (await api.post(`/c/${cid}/international-suite/${mod}/action`, { action, ...payload })).data;
      if (action === "export_erp_payload" && r.payload) {
        const blob = new Blob([r.payload], { type: r.mime || "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = r.filename || "ERP_Export.json";
        a.click();
        URL.revokeObjectURL(url);
      }
      toast.success(successMsg);
      await loadSuite();
      onReload?.();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusyId(null);
  };

  const titleByMod = {
    M3: "ISO 45001 High-Voltage PTW / Working-at-Height Competency Gate & WBS Craft Productivity",
    M4: "International Expediting Pipeline (GTP Cat-A → MQP → FAT → MDCC → ASN → GRN) & 3-Way Match",
    M5: "Material Accounting & Reconciliation (MAR Drum Traceability & Wastage %) + P&M Fleet Telematics",
    M6: "ISO 19650 Common Data Environment (CDE) Master Drawing Deliverable Gate (WIP → Shared → Code-1 AFC)",
    M7: "Back-to-Back Main BOQ Ceiling Lock (≤100% Qty) & Statutory Compliance Hold Gate (WC / PF / Safety NCR)",
    M8: "Rolling 13-Week Treasury Cash-Flow Forecast, Split-Billing (Schedule-1/2) & IEEMA PVC Escalation",
    M9: "Rolling 13-Week Working Capital & Bank Guarantee (ABG / PBG / LC) Liquidity Headroom",
    M10: "FIDIC Sub-Clause 20.1 / 8.4 28-Day Statutory EOT Claim Pipeline & Cat-A/B/C Turnover Dossier",
    M11: "Client Engineer Digital Co-Sign Center — Joint Measurement Sheets (JMS), Code-1 AFC & RFI Clearances",
    M12: "Enterprise ERP & Banking Connectors — SAP S/4HANA, Oracle NetSuite, ISO 20022 (pain.001 XML) & Tally Prime",
  };

  return (
    <div
      className="mb-3 rounded-xl border border-indigo-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-3.5 shadow-xs"
      data-testid={`international-suite-${mod}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
            INTERNATIONAL EPC STANDARD · {mod}
          </span>
          <span className="text-[13px] font-bold text-white">{titleByMod[mod]}</span>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="rounded bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-slate-200"
          data-testid={`toggle-intl-suite-${mod}`}
        >
          {expanded ? "Collapse Controls" : "Expand International Controls"}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 text-[12px]">
          {mod === "M3" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-7 rounded-lg border border-slate-700 bg-slate-950/80 p-2.5">
                <div className="text-[11px] font-bold text-emerald-300 mb-2">
                  High-Voltage / Working-at-Height Permit-to-Work (PTW) & Competency Interlock
                </div>
                <div className="space-y-1.5">
                  {(data.m3?.ptw_permits || []).map((ptw) => (
                    <div
                      key={ptw.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800 bg-slate-900/90 px-2.5 py-1.5"
                    >
                      <div>
                        <div className="font-semibold text-white">
                          {ptw.permit_no} · {ptw.crew_lead}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {ptw.work_type} · HV License Exp: {ptw.hv_license_expiry} · 7d Fatigue: {ptw.fatigue_hours_7d}h/60h
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            ptw.wah_cert_valid
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {ptw.status}
                        </span>
                        {!ptw.wah_cert_valid && (
                          <button
                            type="button"
                            disabled={busyId === ptw.id}
                            onClick={() =>
                              runAction("approve_ptw", { id: ptw.id }, "WAH & HV Competency Verified — PTW Cleared")
                            }
                            className="rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] px-2 py-0.5"
                            data-testid={`approve-ptw-${ptw.id}`}
                          >
                            Verify WAH & Clear PTW
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-5 rounded-lg border border-slate-700 bg-slate-950/80 p-2.5">
                <div className="text-[11px] font-bold text-sky-300 mb-2">
                  Daily Craft Timesheet-to-WBS Productivity (Man-Hours / Unit)
                </div>
                <div className="space-y-1.5">
                  {(data.m3?.wbs_productivity || []).map((wp) => (
                    <div key={wp.wbs_code} className="rounded border border-slate-800 bg-slate-900/90 px-2.5 py-1.5">
                      <div className="flex items-center justify-between font-semibold text-white">
                        <span>WBS {wp.wbs_code} · {wp.activity}</span>
                        <span className="text-emerald-400">PI: {wp.productivity_index}x</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-0.5">
                        <span>Norm: {wp.norm_mh_per_unit} | Actual: {wp.actual_mh_per_unit}</span>
                        <span className="text-slate-200 font-mono">{inr(wp.direct_labour_cost)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {mod === "M4" && (
            <div className="rounded-lg border border-slate-700 bg-slate-950/80 p-2.5 overflow-x-auto">
              <div className="text-[11px] font-bold text-emerald-300 mb-2">
                Equipment Manufacturing Expediting Stage-Gates (Synced to Switchyard SLD S2/S3 & 3-Way Invoice Match)
              </div>
              <table className="w-full text-left text-[11px]">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-1">PO / Vendor</th>
                    <th>Equipment & SLD Target</th>
                    <th>GTP / MQP</th>
                    <th>FAT Witness</th>
                    <th>Client MDCC</th>
                    <th>ASN / Site GRN</th>
                    <th>3-Way Match</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(data.m4?.expediting || []).map((ex) => (
                    <tr key={ex.id}>
                      <td className="py-1.5 font-semibold text-white">
                        {ex.po_number}
                        <div className="text-[10px] text-slate-400 font-normal">{ex.vendor}</div>
                      </td>
                      <td>
                        {ex.equipment}
                        <div className="text-[10px] text-sky-300">Target: {ex.bay_target}</div>
                      </td>
                      <td>
                        <span className="rounded bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 text-[10px] font-bold">
                          {ex.gtp_drawing} · {ex.mqp_status}
                        </span>
                      </td>
                      <td className="text-slate-200">{ex.fat_status}</td>
                      <td className="font-mono text-amber-300">{ex.mdcc_no}</td>
                      <td>
                        <div>{ex.asn_status}</div>
                        <div className="text-[10px] text-emerald-300">{ex.grn_status}</div>
                      </td>
                      <td>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            ex.three_way_match.includes("100%")
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {ex.three_way_match}
                        </span>
                      </td>
                      <td className="text-right">
                        {!ex.three_way_match.includes("100%") && (
                          <button
                            type="button"
                            disabled={busyId === ex.id}
                            onClick={() =>
                              runAction(
                                "issue_mdcc_and_grn",
                                { id: ex.id },
                                "MDCC Issued, Site GRN Posted & 3-Way Match Verified"
                              )
                            }
                            className="rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10px] px-2 py-1"
                            data-testid={`expedite-mdcc-${ex.id}`}
                          >
                            Issue MDCC & 3-Way Match
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {mod === "M5" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-7 rounded-lg border border-slate-700 bg-slate-950/80 p-2.5 overflow-x-auto">
                <div className="text-[11px] font-bold text-emerald-300 mb-1.5">
                  Material Accounting & Reconciliation (MAR) — Conductor Drum & Tower Steel Wastage Traceability
                </div>
                <table className="w-full text-left text-[11px]">
                  <thead className="text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-1">Drum / Lot No.</th>
                      <th>Span Allocated</th>
                      <th className="text-right">Issued</th>
                      <th className="text-right">Installed</th>
                      <th className="text-right">Wastage %</th>
                      <th>Status</th>
                      <th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {(data.m5?.mar_drums || []).map((d) => (
                      <tr key={d.id}>
                        <td className="py-1.5 font-semibold text-white">
                          {d.drum_no}
                          <div className="text-[10px] text-slate-400 font-normal">{d.material}</div>
                        </td>
                        <td className="text-sky-300">{d.span_allocated}</td>
                        <td className="text-right font-mono">{d.issued_m}</td>
                        <td className="text-right font-mono">{d.installed_design_m}</td>
                        <td className="text-right font-mono">
                          <span
                            className={
                              d.actual_wastage_pct > d.allowable_wastage_pct
                                ? "text-rose-400 font-bold"
                                : "text-emerald-300"
                            }
                          >
                            {d.actual_wastage_pct}% (Max {d.allowable_wastage_pct}%)
                          </span>
                        </td>
                        <td>{d.status}</td>
                        <td className="text-right">
                          {d.status.includes("Alert") && (
                            <button
                              type="button"
                              onClick={() =>
                                runAction("reconcile_mar_drum", { id: d.id }, "MAR Scrap & Recovery Reconciliation Posted")
                              }
                              className="rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[10px] px-2 py-0.5"
                              data-testid={`reconcile-mar-${d.id}`}
                            >
                              Post MAR Audit
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="lg:col-span-5 rounded-lg border border-slate-700 bg-slate-950/80 p-2.5">
                <div className="text-[11px] font-bold text-sky-300 mb-1.5">
                  Plant & Machinery (P&M) TPI Load-Test & Fuel Telematics (L/hr)
                </div>
                <div className="space-y-1.5">
                  {(data.m5?.pm_fleet || []).map((pm) => (
                    <div key={pm.asset_code} className="rounded border border-slate-800 bg-slate-900/90 px-2.5 py-1.5">
                      <div className="flex items-center justify-between font-semibold text-white">
                        <span>{pm.asset_code} · {pm.name}</span>
                        <span className="text-emerald-400 font-mono">{inr(pm.internal_hire_rate_day)}/day</span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5">
                        <span>TPI Fitness Exp: {pm.tpi_expiry} · {pm.status}</span>
                        <span className="text-sky-300">Fuel: {pm.actual_fuel_lph} L/hr (Norm {pm.fuel_norm_lph})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {(mod === "M6" || mod === "M11") && (
            <div className="rounded-lg border border-slate-700 bg-slate-950/80 p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="text-[11px] font-bold text-emerald-300">
                  {mod === "M6"
                    ? `ISO 19650 Master Drawing Deliverable List (MDL) — ${data.m6?.afc_count || 0}/${data.m6?.total_drawings || 0} Released as Code-1 AFC`
                    : "Client Engineer Digital Co-Sign — Code-1 AFC Drawing Approvals & Joint Measurement Sheets (JMS)"}
                </div>
                {mod === "M11" && (data.m11?.jms_signoffs || []).length > 0 && (
                  <span className="rounded bg-emerald-500/20 text-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                    Latest JMS Certificate: {data.m11.jms_signoffs[0].certificate_hash}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {(data.m6?.drawings || []).slice(0, 6).map((d) => {
                  const isAfc = String(d.cde_state || d.status).includes("AFC");
                  return (
                    <div
                      key={d.id}
                      className="rounded border border-slate-800 bg-slate-900/90 p-2 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-semibold text-white">
                          {d.number || d.code} · {d.title || d.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {d.discipline} · Rev {d.revision || "R0"} · {d.itp_ref}
                        </div>
                      </div>
                      {isAfc ? (
                        <span className="rounded bg-emerald-500/20 text-emerald-300 px-2 py-0.5 text-[10px] font-bold whitespace-nowrap">
                          Code-1 AFC
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            runAction("promote_drawing_afc", { id: d.id }, "Drawing Released as ISO 19650 Code-1 AFC")
                          }
                          className="rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10px] px-2 py-1 whitespace-nowrap"
                          data-testid={`promote-afc-${d.id}`}
                        >
                          Approve Code-1 AFC
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mod === "M7" && (
            <div className="rounded-lg border border-slate-700 bg-slate-950/80 p-2.5">
              <div className="text-[11px] font-bold text-emerald-300 mb-2">
                Back-to-Back Main Contract BOQ Quantity Ceiling Audit (Prevents Over-Certification &gt; 100% Main BOQ) & Statutory Hold Gate
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {(data.m7?.work_orders || []).slice(0, 4).map((wo) => (
                  <div
                    key={wo.id}
                    className="rounded border border-slate-800 bg-slate-900/90 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold text-white">
                        {wo.number} · {wo.subcontractor_name || wo.party || "Subcontractor"} ({inr(wo.amount)})
                      </div>
                      <div className="text-[10px] text-slate-300 mt-0.5">
                        Main BOQ Ceiling Utilized: <b className="text-emerald-400">{wo.boq_ceiling_pct}% / 100% Lock</b> · WC Policy: Valid · PF/ESI Challan: Verified · Open NCR: {wo.open_safety_ncr}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction("verify_sub_compliance", { id: wo.id }, "Subcontractor Statutory & BOQ Ceiling Audit Verified")
                      }
                      className="rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-bold text-[10px] px-2 py-1 whitespace-nowrap"
                      data-testid={`verify-sub-wo-${wo.id}`}
                    >
                      {wo.compliance_gate}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(mod === "M8" || mod === "M9") && (
            <div className="rounded-lg border border-slate-700 bg-slate-950/80 p-2.5 overflow-x-auto">
              <div className="text-[11px] font-bold text-emerald-300 mb-1.5">
                Rolling 13-Week Treasury Cash-Flow & Working Capital Liquidity Forecast (RA Inflows + IEEMA PVC vs. LC & Sub-Bill Outflows)
              </div>
              <table className="w-full text-left text-[11px]">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-1">Forecast Window</th>
                    <th className="text-right">RA Bill Inflow (Sch-1 & 2)</th>
                    <th className="text-right">IEEMA PVC Escalation</th>
                    <th className="text-right">Vendor LC / Supply Outflow</th>
                    <th className="text-right">Sub-Bill & Craft Payroll</th>
                    <th className="text-right">Net Cash Position</th>
                    <th className="text-right">Non-Fund BG Headroom</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(data.m8_m9?.treasury_13_week || []).map((row) => (
                    <tr key={row.period}>
                      <td className="py-1.5 font-semibold text-white">{row.period}</td>
                      <td className="text-right font-mono text-emerald-300">+{inr(row.ra_inflow)}</td>
                      <td className="text-right font-mono text-sky-300">+{inr(row.pvc_escalation)}</td>
                      <td className="text-right font-mono text-rose-300">-{inr(row.lc_vendor_outflow)}</td>
                      <td className="text-right font-mono text-amber-300">-{inr(row.sub_payroll_outflow)}</td>
                      <td className="text-right font-mono font-bold text-emerald-400">+{inr(row.net_cash_position)}</td>
                      <td className="text-right font-mono text-indigo-300">₹{row.bg_headroom_cr} Cr</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {mod === "M10" && (
            <div className="rounded-lg border border-slate-700 bg-slate-950/80 p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-emerald-300">
                  FIDIC Sub-Clause 20.1 / 8.4 Statutory Notice & Extension of Time (EOT) Register ({data.m10?.total_eot_days || 0} Days Claimed)
                </span>
                <span className="text-[10px] text-slate-400">
                  Auto-linked from Pictorial Visual Tracker Active Holds (H1–H11 / HS1–HS10)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {(data.m10?.fidic_notices || []).slice(0, 6).map((h) => (
                  <div key={h.id} className="rounded border border-slate-800 bg-slate-900/90 p-2">
                    <div className="font-semibold text-white">
                      {h.number || h.fidic_notice_ref || "FIDIC-20.1"} · {h.location || h.category || "Corridor Hold"}
                    </div>
                    <div className="text-[10px] text-slate-300 mt-0.5">
                      {h.description || h.reason || "RoW / Forest / Client Delay"} · EOT:{" "}
                      <b className="text-amber-300">{h.eot_days_claimed || h.days_lost || 14}d</b>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mod === "M12" && (
            <div className="rounded-lg border border-slate-700 bg-slate-950/80 p-2.5">
              <div className="text-[11px] font-bold text-emerald-300 mb-2">
                Multi-ERP WBS Cost-Center Accounting & ISO 20022 Treasury Payment Export Connectors ({data.m12?.voucher_count || 0} Vouchers Ready)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {(data.m12?.connectors || []).map((c) => (
                  <div
                    key={c.key}
                    className="rounded border border-slate-800 bg-slate-900/90 p-2.5 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-white">{c.name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Standard: {c.standard} · Format: {c.format}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          "export_erp_payload",
                          { connector: c.key },
                          `Generated ${c.name} Export File`
                        )
                      }
                      className="rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] px-2.5 py-1"
                      data-testid={`export-erp-${c.key}`}
                    >
                      Export {c.format} Payload
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

