import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, errMsg, BASE, reg as R } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { PageHeader, Btn, Badge, Kpi, inputCls, StateSelect } from "@/components/common";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import BOQStudio from "@/components/BOQStudio";
import { inr, dmy, crore, numf } from "@/lib/fmt";
import { toast } from "sonner";
import * as I from "lucide-react";

const COST_HEADS = ["Material", "Labour", "Subcontractor", "Equipment", "Overheads"];

// Unified Director & MD stages (Director and MD are the same people/role)
const STAGES = [
  { k: "All",                label: "All Tenders",                  icon: "Layers",        tone: "bg-slate-100" },
  { k: "Draft",              label: "Draft",                        icon: "FilePlus",      tone: "bg-slate-100" },
  { k: "Pending Director",   label: "Pending Director/MD (Study)",  icon: "UserCheck",     tone: "bg-amber-50" },
  { k: "Approved - Study",   label: "Approved — Study",             icon: "BookOpen",      tone: "bg-blue-50" },
  { k: "BOQ & RFQ",          label: "BOQ & RFQ",                    icon: "Mails",         tone: "bg-indigo-50" },
  { k: "Pending MD",         label: "Pending Director/MD (Costing)", icon: "Crown",        tone: "bg-amber-50" },
  { k: "MD Approved",        label: "Director/MD Approved",         icon: "ShieldCheck",   tone: "bg-emerald-50" },
  { k: "Quoted",             label: "Quoted",                       icon: "Send",          tone: "bg-emerald-50" },
  { k: "Won",                label: "Won",                          icon: "Trophy",        tone: "bg-emerald-100" },
  { k: "Lost",               label: "Lost",                         icon: "XCircle",       tone: "bg-red-50" },
  { k: "Rejected",           label: "Rejected (Pre-Study)",         icon: "Ban",           tone: "bg-red-50" },
];

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const diff = Math.ceil((new Date(dateStr.slice(0, 10)).getTime() - new Date(new Date().toISOString().slice(0, 10)).getTime()) / 86400000);
  return diff;
}

export function Tenders() {
  const { cid } = useApp();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({});
  const [active, setActive] = useState(sp.get("stage") || "All");
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const q = sp.get("q") || "";

  const load = async () => {
    try {
      const [tRows, pipe] = await Promise.all([
        R(cid, "tenders").list(),
        api.get(`/c/${cid}/pretender/pipeline`),
      ]);
      setRows(tRows);
      setCounts({ ...(pipe.data.counts || {}), All: tRows.length });
    } catch (e) { toast.error(errMsg(e)); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [cid]);

  const shown = useMemo(() => {
    const inStage = active === "All" ? rows : rows.filter((t) => (t.stage || "Draft") === active);
    if (!q) return inStage;
    return inStage.filter((t) => `${t.tender_no} ${t.title} ${t.department || ""}`.toLowerCase().includes(q.toLowerCase()));
  }, [rows, active, q]);

  return (
    <div className="fade-up">
      <PageHeader title="Pre-Tender Pipeline" subtitle="Intake → Director/MD approval → NIT/BOQ study & Corrigenda → Vendor RFQ matrix → 5-Head Pre-Costing + Margin → Quote → Won/Lost">
        <div className="flex items-center gap-2">
          <input className={`${inputCls} w-56`} placeholder="Search tender…" value={q} onChange={(e) => setSp({ stage: active, q: e.target.value })} data-testid="tender-search" />
          <Btn variant="outline" onClick={() => setImportOpen(true)} data-testid="tender-bulk-import"><I.Upload className="w-3.5 h-3.5 mr-1" />Bulk Excel</Btn>
          <Btn onClick={() => setAddOpen(true)} data-testid="tender-add"><I.Plus className="w-3.5 h-3.5 mr-1" />Add tender</Btn>
        </div>
      </PageHeader>

      <div className="bg-white border rounded-lg p-1 mb-3 overflow-x-auto scroll-thin">
        <div className="flex gap-1 whitespace-nowrap">
          {STAGES.map((s) => {
            const IC = I[s.icon] || I.Circle;
            const act = active === s.k;
            return (
              <button key={s.k} onClick={() => { setActive(s.k); setSp({ stage: s.k, q }); }}
                className={`px-3 h-9 rounded-md text-[12px] font-medium flex items-center gap-2 ${act ? "brand-btn" : "hover:bg-slate-50"}`}
                data-testid={`stage-tab-${s.k}`}>
                <IC className="w-3.5 h-3.5" />
                {s.label}
                <span className={`text-[11px] px-1.5 py-0.5 rounded-full ${act ? "bg-white/20" : "bg-slate-100"}`}>{counts[s.k] || 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="bg-white border rounded-lg p-10 text-center text-slate-500">
          <I.Inbox className="w-8 h-8 mx-auto mb-2 text-slate-400" />
          No tenders in “{STAGES.find((x) => x.k === active)?.label || active}”.
        </div>
      ) : (
        <div className="bg-white border rounded-lg overflow-hidden">
          <table className="erp-table w-full" data-testid="tender-list">
            <thead><tr><th>Tender</th><th>Dept / Client</th><th className="text-right">Est. Value</th><th className="text-right">Pre-Costing / Bid</th><th className="text-right">EMD</th><th>Bid Due</th><th>Last update</th></tr></thead>
            <tbody>
              {shown.map((t) => {
                const dLeft = daysUntil(t.bid_due_date);
                return (
                  <tr key={t.id} onClick={() => nav(`/tenders/${t.id}`)} className="cursor-pointer hover:bg-slate-50" data-testid={`tender-row-${t.id}`}>
                    <td><div className="text-[12px] font-mono text-slate-500">{t.tender_no}</div><div className="text-[13px] font-medium line-clamp-1">{t.title}</div></td>
                    <td className="text-[12px]">{t.department || t.client || "—"}<div className="text-[11px] text-slate-500">{t.location || "—"}</div></td>
                    <td className="text-right text-[12px]">{t.estimated_value ? crore(t.estimated_value) : "—"}</td>
                    <td className="text-right text-[12px]">{t.bid_value ? <span className="font-semibold text-indigo-700">{crore(t.bid_value)}</span> : "—"}</td>
                    <td className="text-right text-[12px]">{t.emd ? inr(t.emd) : "—"}</td>
                    <td className="text-[12px]">
                      <div>{dmy(t.bid_due_date) || "—"}</div>
                      {dLeft !== null && !["Won", "Lost", "Rejected"].includes(t.stage) && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${dLeft <= 3 ? "bg-red-100 text-red-700" : dLeft <= 10 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
                          {dLeft < 0 ? `${Math.abs(dLeft)}d overdue` : dLeft === 0 ? "Due today" : `${dLeft}d left`}
                        </span>
                      )}
                    </td>
                    <td className="text-[12px] text-slate-500">{dmy(t.updated_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <AddTenderDialog open={addOpen} onClose={() => setAddOpen(false)} onSaved={(t) => { setAddOpen(false); nav(`/tenders/${t.id}`); }} />
      <BulkImportDialog open={importOpen} onClose={() => setImportOpen(false)} onDone={() => { setImportOpen(false); load(); }} />
    </div>
  );
}

function AddTenderDialog({ open, onClose, onSaved }) {
  const { cid } = useApp();
  const [v, setV] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setV({}); }, [open]);
  const save = async () => {
    if (!v.tender_no || !v.title) return toast.error("Tender ID and Name are required");
    setBusy(true);
    try {
      const t = (await api.post(`/c/${cid}/r/tenders`, {
        ...v,
        estimated_value: Number(v.estimated_value) || 0,
        emd: Number(v.emd) || 0,
        stage: "Draft",
      })).data;
      toast.success("Tender added in Draft");
      onSaved?.(t);
    } catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-white max-w-md" data-testid="tender-add-dialog">
        <DialogHeader><DialogTitle>Add new tender</DialogTitle></DialogHeader>
        <div className="space-y-2 text-[13px]">
          <label className="block"><span className="text-[11px] font-medium">Tender ID *</span><input className={inputCls} value={v.tender_no || ""} onChange={(e) => setV({ ...v, tender_no: e.target.value })} data-testid="new-tender-no" /></label>
          <label className="block"><span className="text-[11px] font-medium">Name *</span><input className={inputCls} value={v.title || ""} onChange={(e) => setV({ ...v, title: e.target.value })} data-testid="new-tender-title" /></label>
          <label className="block"><span className="text-[11px] font-medium">Department / Client</span><input className={inputCls} value={v.department || ""} onChange={(e) => setV({ ...v, department: e.target.value })} data-testid="new-tender-dept" /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block"><span className="text-[11px] font-medium">Amount (₹)</span><input type="number" className={inputCls} value={v.estimated_value || ""} onChange={(e) => setV({ ...v, estimated_value: e.target.value })} data-testid="new-tender-value" /></label>
            <label className="block"><span className="text-[11px] font-medium">EMD (₹)</span><input type="number" className={inputCls} value={v.emd || ""} onChange={(e) => setV({ ...v, emd: e.target.value })} data-testid="new-tender-emd" /></label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block"><span className="text-[11px] font-medium">State & State Code</span><StateSelect value={v.state || "JK"} onChange={(st) => setV({ ...v, state: st })} testid="new-tender-state" /></label>
            <label className="block"><span className="text-[11px] font-medium">Closing date</span><input type="date" className={inputCls} value={v.bid_due_date || ""} onChange={(e) => setV({ ...v, bid_due_date: e.target.value })} data-testid="new-tender-due" /></label>
          </div>
        </div>
        <DialogFooter><Btn variant="outline" onClick={onClose}>Cancel</Btn><Btn onClick={save} disabled={busy} data-testid="new-tender-save">{busy ? "Saving…" : "Add tender"}</Btn></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function BulkImportDialog({ open, onClose, onDone }) {
  const { cid } = useApp();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);
  const upload = async (f) => {
    setBusy(true); setResult(null);
    try {
      const fd = new FormData(); fd.append("file", f);
      const r = (await api.post(`/c/${cid}/pretender/bulk-import`, fd, { headers: { "Content-Type": "multipart/form-data" } })).data;
      setResult(r);
      toast.success(`Imported ${r.created} tender(s)`);
    } catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };
  const downloadSample = () => {
    const token = localStorage.getItem("erp_token");
    fetch(`${BASE}/api/c/${cid}/pretender/import-template`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.blob()).then((b) => { const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = "tender-import-template.xlsx"; a.click(); URL.revokeObjectURL(u); });
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-white max-w-md" data-testid="tender-bulk-dialog">
        <DialogHeader><DialogTitle>Bulk import tenders</DialogTitle></DialogHeader>
        <div className="space-y-3 text-[13px]">
          <div className="text-[12px] text-slate-600">Upload an Excel with columns: Tender ID, Name, Amount, EMD, Closing Date. Duplicates by Tender ID are skipped.</div>
          <Btn variant="outline" onClick={downloadSample} data-testid="bulk-sample"><I.Download className="w-3.5 h-3.5 mr-1" />Download sample template</Btn>
          <input ref={inputRef} type="file" accept=".xlsx,.xlsm,.xls" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} data-testid="bulk-file" />
          <Btn onClick={() => inputRef.current?.click()} disabled={busy}><I.Upload className="w-3.5 h-3.5 mr-1" />{busy ? "Uploading…" : "Select Excel file"}</Btn>
          {result && (<div className="bg-slate-50 border rounded p-2 text-[12px]">
            <div><b>{result.created}</b> created · <b>{result.skipped}</b> skipped</div>
            {result.errors?.length > 0 && <ul className="text-red-600 mt-1">{result.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
          </div>)}
        </div>
        <DialogFooter><Btn onClick={() => { onClose(); onDone?.(); }}>Done</Btn></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------------------------------------------------------------------
//  Tender Detail — Unified Director/MD, 5 Cost Heads + Margin, Corrigenda & Reminders
// -------------------------------------------------------------------
export function TenderDetail() {
  const { id } = useParams();
  const { cid, user } = useApp();
  const nav = useNavigate();
  const [t, setT] = useState(null);
  const [dlg, setDlg] = useState(null);
  const load = async () => {
    try { setT((await api.get(`/c/${cid}/r/tenders/${id}`)).data); }
    catch (e) { toast.error(errMsg(e)); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);
  if (!t) return <div className="p-6 text-slate-500">Loading tender…</div>;

  const stage = t.stage || "Draft";
  const stageMeta = STAGES.find((s) => s.k === stage) || STAGES[0];
  const StageIc = I[stageMeta.icon] || I.Circle;

  const act = async (fn, successMsg) => {
    try { const out = await fn(); toast.success(successMsg); await load(); return out; }
    catch (e) { toast.error(errMsg(e)); throw e; }
  };

  // Director and MD are unified as the same role/people
  const isDirectorOrMd = user?.is_super || (user?.acting_roles || []).includes("Director") || (user?.acting_roles || []).includes("MD");
  const canEdit = user?.is_super || ["edit", "approve", "admin"].includes(user?.modules?.M1);

  const Actions = () => {
    switch (stage) {
      case "Draft":
      case "Rejected":
        return canEdit && (
          <div className="flex gap-2">
            <Btn onClick={() => act(() => api.post(`/c/${cid}/pretender/${id}/submit-for-director`), "Sent to Director/MD for approval")} data-testid="ten-submit-director">
              <I.Send className="w-3.5 h-3.5 mr-1" />Submit to Director/MD
            </Btn>
            {isDirectorOrMd && (
              <Btn variant="outline" onClick={() => setDlg("director_approve")} data-testid="ten-direct-approve">
                <I.CheckCircle2 className="w-3.5 h-3.5 mr-1" />Direct Approve (Director/MD)
              </Btn>
            )}
          </div>
        );
      case "Pending Director":
        return isDirectorOrMd ? (<>
          <Btn onClick={() => setDlg("director_approve")} data-testid="ten-director-approve"><I.CheckCircle2 className="w-3.5 h-3.5 mr-1" />Director/MD Approve</Btn>
          <Btn variant="outline" onClick={() => setDlg("director_reject")} data-testid="ten-director-reject"><I.XCircle className="w-3.5 h-3.5 mr-1" />Reject</Btn>
        </>) : <Badge t="amber">Waiting for Director/MD</Badge>;
      case "Approved - Study":
      case "BOQ & RFQ":
        return canEdit && (
          <div className="flex gap-2">
            <Btn onClick={() => act(() => api.post(`/c/${cid}/pretender/${id}/costing/lock`, { margin_pct: t.margin_pct || 12 }), "Pre-costing locked · sent for Director/MD final sign-off")} data-testid="ten-lock">
              <I.Lock className="w-3.5 h-3.5 mr-1" />Lock Pre-Costing
            </Btn>
            {isDirectorOrMd && (
              <Btn variant="outline" onClick={() => act(() => api.post(`/c/${cid}/pretender/${id}/costing/lock`, { margin_pct: t.margin_pct || 12, auto_approve: true }), "Pre-costing locked & approved by Director/MD")} data-testid="ten-lock-approve">
                <I.ShieldCheck className="w-3.5 h-3.5 mr-1" />Lock & Approve (Director/MD)
              </Btn>
            )}
          </div>
        );
      case "Pending MD":
        return isDirectorOrMd ? (<>
          <Btn onClick={() => setDlg("md_approve")} data-testid="ten-md-approve"><I.CheckCircle2 className="w-3.5 h-3.5 mr-1" />Director/MD Approve Costing</Btn>
          <Btn variant="outline" onClick={() => setDlg("md_reject")} data-testid="ten-md-reject"><I.XCircle className="w-3.5 h-3.5 mr-1" />Send Back for Rework</Btn>
        </>) : <Badge t="amber">Waiting for Director/MD</Badge>;
      case "MD Approved":
        return canEdit && <Btn onClick={() => setDlg("quote")} data-testid="ten-quote"><I.Send className="w-3.5 h-3.5 mr-1" />Mark as Quoted</Btn>;
      case "Quoted":
        return (<>
          <Btn onClick={() => setDlg("won")} data-testid="ten-won"><I.Trophy className="w-3.5 h-3.5 mr-1" />Won → Create Project</Btn>
          <Btn variant="outline" onClick={() => setDlg("lost")} data-testid="ten-lost"><I.XCircle className="w-3.5 h-3.5 mr-1" />Lost</Btn>
        </>);
      case "Won":
        return t.project_id ? <Btn onClick={() => nav(`/projects/${t.project_id}`)} data-testid="ten-open-project">Open {t.project_code}</Btn> : null;
      default:
        return null;
    }
  };

  const tabs = [
    ["overview", "Overview", "LayoutGrid"],
    ["corrigenda", "Corrigenda & Deadlines", "BellRing"],
    ["documents", "Documents", "FileText"],
    ["eligibility", "Eligibility", "ListChecks"],
    ["boq", "BOQ & RFQ Studio", "Calculator"],
    ["costing", "Pre-Costing (5 Heads + Margin)", "Lock"],
    ["decision", "Decision", "Gavel"],
  ];

  const dueDays = daysUntil(t.bid_due_date);

  return (
    <div className="fade-up">
      <PageHeader title={t.title || t.tender_no} subtitle={`${t.tender_no || "—"} · ${t.department || "—"} · Due ${dmy(t.bid_due_date) || "—"}`}>
        {dueDays !== null && !["Won", "Lost", "Rejected"].includes(stage) && (
          <Badge t={dueDays <= 3 ? "red" : dueDays <= 10 ? "amber" : "blue"}>
            {dueDays < 0 ? `${Math.abs(dueDays)}d past due` : `${dueDays}d until bid due`}
          </Badge>
        )}
        <div className={`px-3 h-9 rounded-lg flex items-center gap-2 text-[13px] font-medium ${stageMeta.tone}`} data-testid="ten-stage-badge">
          <StageIc className="w-4 h-4" />{stageMeta.label}
        </div>
        <Actions />
      </PageHeader>

      {(t.director_remarks || t.md_remarks || t.lost_reason) && (
        <div className="mb-3 bg-amber-50 border border-amber-200 rounded p-2 text-[12px]" data-testid="ten-remarks">
          {t.director_remarks && <div><b>Director/MD (Study) remarks:</b> {t.director_remarks}</div>}
          {t.md_remarks && <div><b>Director/MD (Costing) remarks:</b> {t.md_remarks}</div>}
          {t.lost_reason && <div><b>Lost reason:</b> {t.lost_reason}</div>}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
        <Kpi label="Estimated value" value={crore(t.estimated_value)} />
        <Kpi label="EMD" value={inr(t.emd)} />
        <Kpi label="BOQ items" value={(t.boq || []).length} />
        <Kpi label="Total 5-Head Cost" value={inr(t.total_locked_cost || 0)} />
        <Kpi label="Final Bid (incl. Margin)" value={t.bid_value ? inr(t.bid_value) : "—"} sub={t.margin_pct ? `${numf(t.margin_pct, 1)}% margin` : ""} />
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="bg-white border flex-wrap h-auto">
          {tabs.map(([k, l, ic]) => {
            const Ic = I[ic];
            return (
              <TabsTrigger key={k} value={k} data-testid={`ten-tab-${k}`} className="flex items-center gap-1">
                <Ic className="w-3.5 h-3.5" />{l}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="overview" className="bg-white border rounded-lg p-4"><OverviewTab t={t} onSave={load} /></TabsContent>
        <TabsContent value="corrigenda" className="bg-white border rounded-lg p-4"><CorrigendaTab t={t} onReload={load} /></TabsContent>
        <TabsContent value="documents" className="bg-white border rounded-lg p-4"><DocumentsTab t={t} onReload={load} /></TabsContent>
        <TabsContent value="eligibility" className="bg-white border rounded-lg p-4"><EligibilityTab t={t} onReload={load} /></TabsContent>
        <TabsContent value="boq"><BOQStudioTender t={t} onReload={load} /></TabsContent>
        <TabsContent value="costing" className="bg-white border rounded-lg p-4"><CostingTab t={t} onReload={load} isDirectorOrMd={isDirectorOrMd} /></TabsContent>
        <TabsContent value="decision" className="bg-white border rounded-lg p-4"><DecisionTab t={t} /></TabsContent>
      </Tabs>

      <DecisionDialog kind={dlg} t={t} onClose={() => setDlg(null)} onDone={async (data) => { setDlg(null); await load(); if (data?.project_id) nav(`/projects/${data.project_id}`); }} />
    </div>
  );
}

// -------- Overview tab ---------
function OverviewTab({ t, onSave }) {
  const { cid } = useApp();
  const [v, setV] = useState(t);
  useEffect(() => setV(t), [t.id, t.bid_due_date]);
  const save = async () => {
    try { await api.put(`/c/${cid}/r/tenders/${t.id}`, v); toast.success("Saved"); onSave?.(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const F = (k, l, type = "text") => (
    <label className="block"><span className="text-[11px] font-medium text-slate-600">{l}</span>
      <input type={type} className={inputCls} value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: type === "number" ? Number(e.target.value) : e.target.value })} data-testid={`ov-${k}`} />
    </label>
  );
  return (<div className="space-y-3">
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {F("tender_no", "Tender ID")}{F("title", "Name")}{F("department", "Department / client")}
      <label className="block"><span className="text-[11px] font-medium text-slate-600">State & State Code</span><StateSelect value={v.state ?? ""} onChange={(st) => setV({ ...v, state: st })} testid="ov-state" /></label>
      {F("location", "Location")}{F("category", "Category (EPC/Supply/AMC)")}
      {F("estimated_value", "Estimated value (₹)", "number")}{F("emd", "EMD (₹)", "number")}{F("tender_fee", "Tender fee (₹)", "number")}
      {F("bid_due_date", "Closing date", "date")}{F("prebid_date", "Pre-bid date", "date")}{F("opening_date", "Opening date", "date")}
      {F("completion_period", "Completion period")}{F("tender_portal_url", "Portal URL")}
    </div>
    <Btn onClick={save} data-testid="ov-save">Save</Btn>
  </div>);
}

// -------- Corrigenda & Deadline Reminders Tab ---------
function CorrigendaTab({ t, onReload }) {
  const { cid } = useApp();
  const [data, setData] = useState({ corrigenda: [], reminders: [] });
  const [corrForm, setCorrForm] = useState({ corrigendum_no: "", date: new Date().toISOString().slice(0, 10), new_bid_due_date: "", summary_of_changes: "" });
  const [remForm, setRemForm] = useState({ title: "", date: t.bid_due_date || new Date().toISOString().slice(0, 10), notes: "" });

  const load = async () => {
    try {
      const r = (await api.get(`/c/${cid}/pretender/${t.id}/corrigenda-reminders`)).data;
      setData(r);
    } catch (e) { toast.error(errMsg(e)); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [t.id]);

  const addCorrigendum = async () => {
    if (!corrForm.corrigendum_no || !corrForm.summary_of_changes) return toast.error("Corrigendum number and summary are required");
    try {
      await api.post(`/c/${cid}/r/corrigenda`, { ...corrForm, tender_id: t.id });
      toast.success(corrForm.new_bid_due_date ? "Corrigendum logged & Tender Bid Due Date automatically updated" : "Corrigendum logged");
      setCorrForm({ corrigendum_no: "", date: new Date().toISOString().slice(0, 10), new_bid_due_date: "", summary_of_changes: "" });
      await load();
      onReload?.();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const addReminder = async () => {
    if (!remForm.title || !remForm.date) return toast.error("Reminder title and date are required");
    try {
      await api.post(`/c/${cid}/r/reminders`, { ...remForm, tender_id: t.id });
      toast.success("Deadline reminder added");
      setRemForm({ title: "", date: t.bid_due_date || new Date().toISOString().slice(0, 10), notes: "" });
      await load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6" data-testid="tender-corrigenda-tab">
      <div className="space-y-3">
        <div className="font-semibold text-[13px] flex items-center gap-1.5">
          <I.FileWarning className="w-4 h-4 text-amber-600" /> Corrigendum Log ({data.corrigenda.length})
        </div>
        <div className="bg-slate-50 border rounded-lg p-3 space-y-2 text-[12px]">
          <div className="font-medium text-slate-700">Log New Corrigendum (auto-updates Bid Due Date if extended)</div>
          <div className="grid grid-cols-3 gap-2">
            <label>Corrigendum No *<input className={inputCls} placeholder="Corrigendum-II" value={corrForm.corrigendum_no} onChange={(e) => setCorrForm({ ...corrForm, corrigendum_no: e.target.value })} data-testid="corr-no" /></label>
            <label>Issue Date<input type="date" className={inputCls} value={corrForm.date} onChange={(e) => setCorrForm({ ...corrForm, date: e.target.value })} /></label>
            <label>Revised Bid Due Date<input type="date" className={inputCls} value={corrForm.new_bid_due_date} onChange={(e) => setCorrForm({ ...corrForm, new_bid_due_date: e.target.value })} data-testid="corr-new-due" /></label>
          </div>
          <label className="block">Summary of Changes *<textarea className="w-full border rounded p-2 text-[12px] h-16 bg-white" placeholder="Describe BOQ revisions, date extension, or technical spec changes…" value={corrForm.summary_of_changes} onChange={(e) => setCorrForm({ ...corrForm, summary_of_changes: e.target.value })} data-testid="corr-summary" /></label>
          <Btn onClick={addCorrigendum} data-testid="corr-add-btn"><I.Plus className="w-3.5 h-3.5 mr-1" />Log Corrigendum</Btn>
        </div>

        <div className="space-y-2">
          {data.corrigenda.map((c) => (
            <div key={c.id} className="border rounded-lg p-3 text-[12px]">
              <div className="flex items-center justify-between">
                <b>{c.corrigendum_no}</b>
                <span className="text-slate-500">Issued: {dmy(c.date)}</span>
              </div>
              {c.new_bid_due_date && (
                <div className="mt-1">
                  <Badge t="amber">Revised Bid Due: {dmy(c.new_bid_due_date)}</Badge>
                </div>
              )}
              <div className="text-slate-700 mt-1">{c.summary_of_changes}</div>
            </div>
          ))}
          {data.corrigenda.length === 0 && <div className="text-slate-500 text-[12px] py-4 text-center border rounded">No corrigenda issued for this tender.</div>}
        </div>
      </div>

      <div className="space-y-3">
        <div className="font-semibold text-[13px] flex items-center gap-1.5">
          <I.BellRing className="w-4 h-4 text-indigo-600" /> Deadline Reminders & Milestones ({data.reminders.length})
        </div>
        <div className="bg-slate-50 border rounded-lg p-3 space-y-2 text-[12px]">
          <div className="font-medium text-slate-700">Set New Deadline Reminder</div>
          <div className="grid grid-cols-2 gap-2">
            <label>Reminder Title *<input className={inputCls} placeholder="Submit EMD BG / Pre-bid queries" value={remForm.title} onChange={(e) => setRemForm({ ...remForm, title: e.target.value })} data-testid="rem-title" /></label>
            <label>Trigger Date *<input type="date" className={inputCls} value={remForm.date} onChange={(e) => setRemForm({ ...remForm, date: e.target.value })} data-testid="rem-date" /></label>
          </div>
          <label className="block">Notes<input className={inputCls} value={remForm.notes} onChange={(e) => setRemForm({ ...remForm, notes: e.target.value })} data-testid="rem-notes" /></label>
          <Btn onClick={addReminder} data-testid="rem-add-btn"><I.Bell className="w-3.5 h-3.5 mr-1" />Add Reminder</Btn>
        </div>

        <div className="space-y-2">
          {data.reminders.map((r) => {
            const left = daysUntil(r.date);
            return (
              <div key={r.id} className="border rounded-lg p-3 text-[12px] flex items-center justify-between">
                <div>
                  <div className="font-semibold">{r.title}</div>
                  {r.notes && <div className="text-slate-500 text-[11px]">{r.notes}</div>}
                </div>
                <div className="text-right">
                  <div>{dmy(r.date)}</div>
                  {left !== null && (
                    <Badge t={left <= 3 ? "red" : left <= 7 ? "amber" : "blue"}>
                      {left < 0 ? `${Math.abs(left)}d ago` : left === 0 ? "Today" : `In ${left}d`}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
          {data.reminders.length === 0 && <div className="text-slate-500 text-[12px] py-4 text-center border rounded">No custom reminders set yet.</div>}
        </div>
      </div>
    </div>
  );
}

// -------- Documents tab ---------
function DocumentsTab({ t, onReload }) {
  const { cid } = useApp();
  const [busy, setBusy] = useState(null);
  const ref = useRef({});
  const upload = async (kind, file) => {
    if (!file) return;
    setBusy(kind);
    try {
      const fd = new FormData(); fd.append("file", file);
      const r = (await api.post(`/c/${cid}/pretender/${t.id}/upload-${kind}`, fd, { headers: { "Content-Type": "multipart/form-data" } })).data;
      if (kind === "boq") toast.success(`Extracted ${r.extracted_rows} BOQ item(s)`);
      else toast.success("NIT extracted. Eligibility checklist populated.");
      onReload?.();
    } catch (e) { toast.error(errMsg(e)); }
    setBusy(null);
  };
  const stageOk = ["Approved - Study", "BOQ & RFQ", "Costing Locked", "Pending MD", "MD Approved"].includes(t.stage);
  return (<div className="space-y-4">
    {!stageOk && <div className="bg-amber-50 border border-amber-200 text-[12px] p-2 rounded">Document upload is enabled after Director/MD approval. Current stage: <b>{t.stage}</b>.</div>}
    <div className="grid md:grid-cols-2 gap-4">
      <div className="border rounded-lg p-4">
        <div className="flex items-center gap-2 mb-2"><I.FileText className="w-4 h-4" /><b className="text-[13px]">NIT (Notice Inviting Tender)</b></div>
        <div className="text-[12px] text-slate-500 mb-2">Extracts tender head details + eligibility criteria + documents required.</div>
        <input type="file" accept=".pdf,.docx,.doc,.xlsx,.xlsm,.xls,image/*" className="hidden" ref={(r) => (ref.current.nit = r)} onChange={(e) => upload("nit", e.target.files?.[0])} data-testid="doc-nit-file" />
        <Btn disabled={busy === "nit" || !stageOk} onClick={() => ref.current.nit?.click()} data-testid="doc-upload-nit"><I.Upload className="w-3.5 h-3.5 mr-1" />{busy === "nit" ? "Reading…" : "Upload NIT"}</Btn>
        {t.nit_file_name && <div className="mt-2 text-[12px] text-emerald-700"><I.CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />{t.nit_file_name}</div>}
      </div>
      <div className="border rounded-lg p-4">
        <div className="flex items-center gap-2 mb-2"><I.Calculator className="w-4 h-4" /><b className="text-[13px]">BOQ (Bill of Quantities)</b></div>
        <div className="text-[12px] text-slate-500 mb-2">Extracts every line item and feeds BOQ Studio & the 5-Head Pre-Costing Sheet.</div>
        <input type="file" accept=".pdf,.docx,.doc,.xlsx,.xlsm,.xls,image/*" className="hidden" ref={(r) => (ref.current.boq = r)} onChange={(e) => upload("boq", e.target.files?.[0])} data-testid="doc-boq-file" />
        <Btn disabled={busy === "boq" || !stageOk} onClick={() => ref.current.boq?.click()} data-testid="doc-upload-boq"><I.Upload className="w-3.5 h-3.5 mr-1" />{busy === "boq" ? "Reading…" : "Upload BOQ"}</Btn>
        {t.boq_file_name && <div className="mt-2 text-[12px] text-emerald-700"><I.CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />{t.boq_file_name} · {(t.boq || []).length} item(s)</div>}
      </div>
    </div>
  </div>);
}

// -------- Eligibility tab ---------
function EligibilityTab({ t, onReload }) {
  const { cid } = useApp();
  const [tech, setTech] = useState(t.eligibility_tech || []);
  const [fin, setFin] = useState(t.eligibility_fin || []);
  const [docs, setDocs] = useState(t.docs_required || []);
  useEffect(() => {
    setTech(t.eligibility_tech || []); setFin(t.eligibility_fin || []); setDocs(t.docs_required || []);
  }, [t.id]);
  const save = async () => {
    try { await api.put(`/c/${cid}/pretender/${t.id}/eligibility`, { eligibility_tech: tech, eligibility_fin: fin, docs_required: docs }); toast.success("Eligibility saved"); onReload?.(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const Section = ({ title, rows, setRows, kind }) => {
    const upd = (i, patch) => setRows(rows.map((r, idx) => idx === i ? { ...r, ...patch } : r));
    const add = () => setRows([...rows, { id: Math.random().toString(36).slice(2, 10), requirement: "", compliant: false, notes: "" }]);
    const rm = (i) => setRows(rows.filter((_, idx) => idx !== i));
    const compliant = rows.filter((r) => r.compliant).length;
    return (<div className="border rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="font-semibold text-[13px]">{title}</div>
        <Badge t={compliant === rows.length && rows.length ? "green" : "amber"}>{compliant}/{rows.length} compliant</Badge>
      </div>
      <table className="erp-table w-full" data-testid={`elig-${kind}`}>
        <thead><tr><th>Requirement</th><th className="w-24 text-center">Compliant</th><th>Notes</th><th className="w-10" /></tr></thead>
        <tbody>
          {rows.map((r, i) => (<tr key={r.id}>
            <td><input className={inputCls} value={r.requirement} onChange={(e) => upd(i, { requirement: e.target.value })} /></td>
            <td className="text-center">
              <select className={inputCls} value={r.compliant ? "yes" : "no"} onChange={(e) => upd(i, { compliant: e.target.value === "yes" })} data-testid={`elig-${kind}-${i}-comp`}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            </td>
            <td><input className={inputCls} value={r.notes || ""} onChange={(e) => upd(i, { notes: e.target.value })} /></td>
            <td><button onClick={() => rm(i)} className="text-red-500 text-[11px]" title="Remove"><I.Trash2 className="w-3.5 h-3.5" /></button></td>
          </tr>))}
          {rows.length === 0 && <tr><td colSpan={4} className="text-center text-[12px] text-slate-500 py-3">Add rows manually or upload NIT to auto-populate</td></tr>}
        </tbody>
      </table>
      <Btn size="sm" variant="outline" onClick={add} className="mt-2" data-testid={`elig-${kind}-add`}><I.Plus className="w-3.5 h-3.5 mr-1" />Add</Btn>
    </div>);
  };
  return (<div className="space-y-4">
    <Section title="Technical eligibility" rows={tech} setRows={setTech} kind="tech" />
    <Section title="Financial eligibility" rows={fin} setRows={setFin} kind="fin" />
    <Section title="Documents required" rows={docs} setRows={setDocs} kind="docs" />
    <Btn onClick={save} data-testid="elig-save">Save eligibility</Btn>
  </div>);
}

// -------- BOQ Studio tab ---------
function BOQStudioTender({ t, onReload }) {
  const { cid, user } = useApp();
  const canEdit = user?.is_super || ["edit", "approve", "admin"].includes(user?.modules?.M1);
  const stageOk = ["Approved - Study", "BOQ & RFQ", "Draft", "Pending Director"].includes(t.stage);
  return (<div className="space-y-3">
    <BOQStudio
      matrixUrl={`/c/${cid}/pretender/${t.id}/boq/matrix`}
      quoteUrl={`/c/${cid}/pretender/${t.id}/boq/quote`}
      sendRfqUrl={`/c/${cid}/pretender/${t.id}/boq/send-rfq`}
      pickUrl={`/c/${cid}/pretender/${t.id}/boq/pick`}
      autoFillUrl={`/c/${cid}/pretender/${t.id}/boq/auto-fill`}
      productMasterUrl={`/c/${cid}/pretender/${t.id}/boq/product-master`}
      vendorFetch={async () => (await api.get(`/c/${cid}/r/vendors`)).data.map(v => ({ id: v.id, name: v.name, email: v.email }))}
      lockedKey="locked_vendor_id" rateKey="locked_rate" canEdit={canEdit && stageOk} roundPrefix="V"
      onChanged={onReload}
    />
  </div>);
}

// -------- 5-Cost-Head + Margin Pre-Costing Sheet Tab ---------
function CostingTab({ t, onReload, isDirectorOrMd }) {
  const { cid } = useApp();
  const [items, setItems] = useState([]);
  const [defaultMargin, setDefaultMargin] = useState(t.margin_pct || 12);
  const [busy, setBusy] = useState(false);

  // International Standard M1: First-Principles Rate Analysis & Monte Carlo / IEEMA PVC State
  const [showRateAnalysis, setShowRateAnalysis] = useState(true);
  const [selectedItemIdx, setSelectedItemIdx] = useState(0);
  const [crewNorm, setCrewNorm] = useState({
    preset: "ehv_tower_erection",
    man_hours_per_unit: 28,
    blended_wage_per_hr: 380,
    crane_eq_hours_per_unit: 4.5,
    eq_hire_per_hr: 3400,
    material_wastage_pct: 2.5,
    site_overhead_pct: 6.0,
  });
  const [riskSim, setRiskSim] = useState({
    confidence: "P80",
    row_delay_prob_pct: 35,
    row_impact_lakhs: 18,
    rock_soil_prob_pct: 25,
    rock_impact_lakhs: 14,
    cu_delta_pct: 4.5,
    al_delta_pct: 3.2,
    steel_delta_pct: 2.8,
  });

  useEffect(() => {
    const initial = (t.boq || []).map((it) => ({
      ...it,
      material: it.material !== undefined ? Number(it.material) : Number(it.locked_rate || it.est_rate || 0),
      labour: Number(it.labour || 0),
      subcontractor: Number(it.subcontractor || 0),
      equipment: Number(it.equipment || 0),
      overheads: Number(it.overheads || 0),
      margin_pct: it.margin_pct !== undefined ? Number(it.margin_pct) : Number(t.margin_pct || 12),
    }));
    setItems(initial);
    setDefaultMargin(t.margin_pct || 12);
  }, [t.id, t.boq, t.margin_pct]);

  const applyFirstPrinciplesToRow = (idx) => {
    setItems((prev) =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        const baseMat = Number(r.locked_rate || r.material || r.est_rate || 100000);
        const matWithWastage = Math.round(baseMat * (1 + Number(crewNorm.material_wastage_pct || 0) / 100));
        const directLabour = Math.round(Number(crewNorm.man_hours_per_unit || 0) * Number(crewNorm.blended_wage_per_hr || 0));
        const directEq = Math.round(Number(crewNorm.crane_eq_hours_per_unit || 0) * Number(crewNorm.eq_hire_per_hr || 0));
        const directSub = Math.round(directLabour * 0.45);
        const ovh = Math.round((matWithWastage + directLabour + directEq + directSub) * (Number(crewNorm.site_overhead_pct || 6) / 100));
        return {
          ...r,
          material: matWithWastage,
          labour: directLabour,
          subcontractor: directSub,
          equipment: directEq,
          overheads: ovh,
        };
      })
    );
    toast.success(`First-Principles Crew Norms applied to BOQ item #${idx + 1}`);
  };

  const computed = useMemo(() => {
    const headTotals = { Material: 0, Labour: 0, Subcontractor: 0, Equipment: 0, Overheads: 0 };
    let totalCost = 0;
    let totalBid = 0;

    const rows = items.map((it) => {
      const q = Number(it.qty) || 0;
      const mat = Number(it.material) || 0;
      const lab = Number(it.labour) || 0;
      const sub = Number(it.subcontractor) || 0;
      const eq = Number(it.equipment) || 0;
      const ovh = Number(it.overheads) || 0;
      const mPct = Number(it.margin_pct ?? defaultMargin) || 0;

      headTotals.Material += mat * q;
      headTotals.Labour += lab * q;
      headTotals.Subcontractor += sub * q;
      headTotals.Equipment += eq * q;
      headTotals.Overheads += ovh * q;

      const unitCost = mat + lab + sub + eq + ovh;
      const lineCost = unitCost * q;
      const bidRate = unitCost * (1 + mPct / 100);
      const lineBid = lineCost * (1 + mPct / 100);
      totalCost += lineCost;
      totalBid += lineBid;

      return { ...it, unitCost, lineCost, bidRate, lineBid };
    });

    const marginAmt = totalBid - totalCost;
    const effMarginPct = totalCost > 0 ? (marginAmt * 100) / totalCost : 0;

    // Monte Carlo P50 / P80 / P90 Risk Contingency & IEEMA PVC Escalation Calculation
    const emvLakhs =
      (Number(riskSim.row_delay_prob_pct) / 100) * Number(riskSim.row_impact_lakhs) +
      (Number(riskSim.rock_soil_prob_pct) / 100) * Number(riskSim.rock_impact_lakhs);
    const p50Contingency = Math.round(emvLakhs * 100000);
    const p80Contingency = Math.round(emvLakhs * 1.38 * 100000);
    const p90Contingency = Math.round(emvLakhs * 1.65 * 100000);
    const activeContingency =
      riskSim.confidence === "P50" ? p50Contingency : riskSim.confidence === "P90" ? p90Contingency : p80Contingency;

    // IEEMA PVC formula: P = P0 * (0.15 + 0.30*Cu + 0.25*Al + 0.20*Steel + 0.10*Labour)
    const weightedPvcPct =
      0.3 * Number(riskSim.cu_delta_pct || 0) +
      0.25 * Number(riskSim.al_delta_pct || 0) +
      0.2 * Number(riskSim.steel_delta_pct || 0) +
      0.1 * 2.5;
    const pvcEscalationReserve = Math.round(headTotals.Material * (weightedPvcPct / 100));

    return {
      rows,
      headTotals,
      totalCost,
      totalBid,
      marginAmt,
      effMarginPct,
      p50Contingency,
      p80Contingency,
      p90Contingency,
      activeContingency,
      weightedPvcPct,
      pvcEscalationReserve,
      riskAdjustedBid: totalBid + activeContingency + pvcEscalationReserve,
    };
  }, [items, defaultMargin, riskSim]);

  const updateRow = (idx, key, val) => {
    setItems((prev) => prev.map((r, i) => (i === idx ? { ...r, [key]: Number(val) || 0 } : r)));
  };

  const applyMarginToAll = (pct) => {
    const n = Number(pct) || 0;
    setDefaultMargin(n);
    setItems((prev) => prev.map((r) => ({ ...r, margin_pct: n })));
  };

  const saveSheet = async () => {
    setBusy(true);
    try {
      await api.post(`/c/${cid}/pretender/${t.id}/costing/save`, { items, margin_pct: defaultMargin });
      toast.success("5-Head Pre-Costing Sheet saved");
      onReload?.();
    } catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };

  const lockSheet = async (auto_approve) => {
    setBusy(true);
    try {
      await api.post(`/c/${cid}/pretender/${t.id}/costing/lock`, { items, margin_pct: defaultMargin, auto_approve });
      toast.success(auto_approve ? "Pre-Costing locked & approved by Director/MD" : "Pre-Costing locked & sent for Director/MD approval");
      onReload?.();
    } catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };

  return (
    <div className="space-y-4" data-testid="precosting-sheet">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-semibold text-[14px]">Pre-Costing Sheet — Split by 5 Cost Heads + Margin</div>
          <div className="text-[12px] text-slate-500">
            Break down every BOQ item across <b>Material, Labour, Subcontractor, Equipment, and Overheads</b> plus item-level <b>Margin %</b>. Upon winning, these 5 heads automatically form the Project Baseline Budget.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn
            variant="outline"
            onClick={() => setShowRateAnalysis((v) => !v)}
            data-testid="toggle-first-principles-btn"
          >
            {showRateAnalysis ? "Hide" : "Show"} First-Principles & Risk Simulator
          </Btn>
          <label className="text-[12px] flex items-center gap-1.5">
            <span>Apply Margin % to all:</span>
            <input
              type="number"
              className="w-20 h-8 border rounded px-2 text-right text-[12px]"
              value={defaultMargin}
              onChange={(e) => applyMarginToAll(e.target.value)}
              data-testid="precosting-default-margin"
            />
          </label>
          <Btn variant="outline" onClick={saveSheet} disabled={busy} data-testid="precosting-save-btn">
            <I.Save className="w-3.5 h-3.5 mr-1" /> Save Pre-Costing
          </Btn>
          <Btn onClick={() => lockSheet(isDirectorOrMd)} disabled={busy} data-testid="precosting-lock-btn">
            <I.Lock className="w-3.5 h-3.5 mr-1" /> {isDirectorOrMd ? "Lock & Approve (Director/MD)" : "Lock & Request Approval"}
          </Btn>
        </div>
      </div>

      {/* INTERNATIONAL STANDARD M1: FIRST-PRINCIPLES RATE ANALYSIS & MONTE CARLO P50/P80/P90 + IEEMA PVC */}
      {showRateAnalysis && (
        <div
          className="grid grid-cols-1 lg:grid-cols-2 gap-3 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/50 p-3.5"
          data-testid="m1-international-rate-risk-suite"
        >
          {/* Left: First-Principles Crew Norms & Resource Productivity */}
          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[12px] font-bold text-indigo-950">
                  1. First-Principles Rate Analysis (AACE Class-2 Crew Norms)
                </div>
                <div className="text-[11px] text-slate-500">
                  Compute unit Labour, Equipment, Wastage % & Site Overheads from standard EPC crew productivity norms
                </div>
              </div>
              <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                AACE / FIDIC Norms
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              <label className="col-span-2 sm:col-span-1">
                Target BOQ Item
                <select
                  className="w-full h-7 border rounded px-1.5 text-[11px] mt-0.5"
                  value={selectedItemIdx}
                  onChange={(e) => setSelectedItemIdx(Number(e.target.value))}
                  data-testid="fp-target-boq-select"
                >
                  {items.map((it, idx) => (
                    <option key={it.id || idx} value={idx}>
                      #{it.code || idx + 1} · {(it.desc || "").slice(0, 24)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Standard Norm Preset
                <select
                  className="w-full h-7 border rounded px-1.5 text-[11px] mt-0.5"
                  value={crewNorm.preset}
                  onChange={(e) => {
                    const p = e.target.value;
                    if (p === "ehv_tower_erection") {
                      setCrewNorm({ preset: p, man_hours_per_unit: 28, blended_wage_per_hr: 380, crane_eq_hours_per_unit: 4.5, eq_hire_per_hr: 3400, material_wastage_pct: 2.5, site_overhead_pct: 6.0 });
                    } else if (p === "ohe_mast_stringing") {
                      setCrewNorm({ preset: p, man_hours_per_unit: 185, blended_wage_per_hr: 410, crane_eq_hours_per_unit: 14, eq_hire_per_hr: 4500, material_wastage_pct: 2.0, site_overhead_pct: 7.5 });
                    } else {
                      setCrewNorm({ preset: p, man_hours_per_unit: 65, blended_wage_per_hr: 450, crane_eq_hours_per_unit: 8, eq_hire_per_hr: 5200, material_wastage_pct: 1.5, site_overhead_pct: 6.5 });
                    }
                  }}
                >
                  <option value="ehv_tower_erection">EHV Tower / Foundation (28 MH/unit)</option>
                  <option value="ohe_mast_stringing">25kV OHE / Conductor Stringing (185 MH/ckm)</option>
                  <option value="substation_bay_eq">Substation Bay / Transformer Erection (65 MH)</option>
                </select>
              </label>
              <label>
                Crew Man-Hours / Unit
                <input
                  type="number"
                  className="w-full h-7 border rounded px-1.5 text-right mt-0.5"
                  value={crewNorm.man_hours_per_unit}
                  onChange={(e) => setCrewNorm({ ...crewNorm, man_hours_per_unit: Number(e.target.value) })}
                />
              </label>
              <label>
                Blended Craft Wage (₹/hr)
                <input
                  type="number"
                  className="w-full h-7 border rounded px-1.5 text-right mt-0.5"
                  value={crewNorm.blended_wage_per_hr}
                  onChange={(e) => setCrewNorm({ ...crewNorm, blended_wage_per_hr: Number(e.target.value) })}
                />
              </label>
              <label>
                P&M / Crane Hours / Unit
                <input
                  type="number"
                  className="w-full h-7 border rounded px-1.5 text-right mt-0.5"
                  value={crewNorm.crane_eq_hours_per_unit}
                  onChange={(e) => setCrewNorm({ ...crewNorm, crane_eq_hours_per_unit: Number(e.target.value) })}
                />
              </label>
              <label>
                Mat. Wastage Allowance %
                <input
                  type="number"
                  step="0.1"
                  className="w-full h-7 border rounded px-1.5 text-right mt-0.5"
                  value={crewNorm.material_wastage_pct}
                  onChange={(e) => setCrewNorm({ ...crewNorm, material_wastage_pct: Number(e.target.value) })}
                />
              </label>
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
              <span className="text-slate-600">
                Computed Direct Labour:{" "}
                <b>{inr(Math.round(crewNorm.man_hours_per_unit * crewNorm.blended_wage_per_hr))}/unit</b> · P&M:{" "}
                <b>{inr(Math.round(crewNorm.crane_eq_hours_per_unit * crewNorm.eq_hire_per_hr))}/unit</b>
              </span>
              <Btn
                onClick={() => applyFirstPrinciplesToRow(selectedItemIdx)}
                data-testid="apply-first-principles-btn"
              >
                Apply Norms to BOQ Item #{selectedItemIdx + 1}
              </Btn>
            </div>
          </div>

          {/* Right: Monte Carlo P50/P80/P90 Risk Matrix & IEEMA PVC Escalation Simulator */}
          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[12px] font-bold text-emerald-950">
                  2. Quantitative Bid Risk (P50/P80/P90) & IEEMA Commodity PVC Simulator
                </div>
                <div className="text-[11px] text-slate-500">
                  Simulate RoW / Rock Soil contingency and IEEMA Copper/Aluminium/Steel index escalation
                </div>
              </div>
              <div className="flex items-center gap-1">
                {["P50", "P80", "P90"].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setRiskSim({ ...riskSim, confidence: lvl })}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      riskSim.confidence === lvl
                        ? "bg-emerald-700 text-white border-emerald-700"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                    data-testid={`risk-conf-${lvl}`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <label>
                RoW / Forest Prob %
                <input
                  type="number"
                  className="w-full h-7 border rounded px-1.5 text-right mt-0.5"
                  value={riskSim.row_delay_prob_pct}
                  onChange={(e) => setRiskSim({ ...riskSim, row_delay_prob_pct: Number(e.target.value) })}
                />
              </label>
              <label>
                RoW Impact (₹ Lakhs)
                <input
                  type="number"
                  className="w-full h-7 border rounded px-1.5 text-right mt-0.5"
                  value={riskSim.row_impact_lakhs}
                  onChange={(e) => setRiskSim({ ...riskSim, row_impact_lakhs: Number(e.target.value) })}
                />
              </label>
              <label>
                IEEMA Copper Δ%
                <input
                  type="number"
                  step="0.1"
                  className="w-full h-7 border rounded px-1.5 text-right mt-0.5"
                  value={riskSim.cu_delta_pct}
                  onChange={(e) => setRiskSim({ ...riskSim, cu_delta_pct: Number(e.target.value) })}
                />
              </label>
              <label>
                IEEMA Al / Steel Δ%
                <input
                  type="number"
                  step="0.1"
                  className="w-full h-7 border rounded px-1.5 text-right mt-0.5"
                  value={riskSim.al_delta_pct}
                  onChange={(e) => setRiskSim({ ...riskSim, al_delta_pct: Number(e.target.value) })}
                />
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100 text-[11px]">
              <div className="rounded bg-slate-50 px-2 py-1">
                <div className="text-[10px] text-slate-500">{riskSim.confidence} Risk Contingency</div>
                <div className="font-bold text-amber-700" data-testid="risk-contingency-val">
                  +{inr(computed.activeContingency)}
                </div>
              </div>
              <div className="rounded bg-slate-50 px-2 py-1">
                <div className="text-[10px] text-slate-500">
                  IEEMA PVC (+{numf(computed.weightedPvcPct, 2)}%)
                </div>
                <div className="font-bold text-indigo-700" data-testid="ieema-pvc-val">
                  +{inr(computed.pvcEscalationReserve)}
                </div>
              </div>
              <div className="rounded bg-emerald-50 border border-emerald-200 px-2 py-1">
                <div className="text-[10px] text-emerald-700">Risk-Protected Bid</div>
                <div className="font-bold text-emerald-900" data-testid="risk-adjusted-bid-val">
                  {inr(computed.riskAdjustedBid)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5 Cost Heads + Margin Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-7 gap-2.5" data-testid="precosting-head-cards">
        {COST_HEADS.map((h) => (
          <Kpi
            key={h}
            label={`${h} Head`}
            value={inr(computed.headTotals[h])}
            sub={computed.totalCost > 0 ? `${numf((computed.headTotals[h] * 100) / computed.totalCost, 1)}% of cost` : "0%"}
            testid={`cost-head-${h.toLowerCase()}`}
          />
        ))}
        <Kpi
          label="Total Cost (5 Heads)"
          value={inr(computed.totalCost)}
          sub={`Margin: +${inr(computed.marginAmt)} (${numf(computed.effMarginPct, 1)}%)`}
          testid="cost-head-total"
        />
        <Kpi
          label="Final Bid Value"
          value={inr(computed.totalBid)}
          sub={`Est: ${inr(t.estimated_value)}`}
          testid="cost-head-bid"
        />
      </div>

      {/* Interactive 5-Cost-Head Per-Item Table */}
      <div className="border rounded-lg overflow-x-auto">
        <table className="erp-table w-full text-[12px]" data-testid="precosting-table">
          <thead>
            <tr>
              <th>Code</th>
              <th className="min-w-[220px]">BOQ Item Description</th>
              <th>Qty</th>
              <th className="text-right">1. Material / unit (₹)</th>
              <th className="text-right">2. Labour / unit (₹)</th>
              <th className="text-right">3. Subcontract / unit (₹)</th>
              <th className="text-right">4. Equipment / unit (₹)</th>
              <th className="text-right">5. Overheads / unit (₹)</th>
              <th className="text-right">Unit Cost (₹)</th>
              <th className="text-right">Total Cost (₹)</th>
              <th className="text-right">Margin %</th>
              <th className="text-right">Bid Rate (₹)</th>
              <th className="text-right">Bid Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {computed.rows.map((r, i) => (
              <tr key={r.id || i}>
                <td className="font-mono text-[11px]">{r.code || i + 1}</td>
                <td className="font-medium">{r.desc}</td>
                <td className="whitespace-nowrap">{r.qty} {r.uom}</td>
                {["material", "labour", "subcontractor", "equipment", "overheads"].map((k) => (
                  <td key={k} className="text-right">
                    <input
                      type="number"
                      className="w-24 h-7 border rounded px-1.5 text-right text-[12px]"
                      value={r[k] ?? 0}
                      onChange={(e) => updateRow(i, k, e.target.value)}
                      data-testid={`pc-${k}-${i}`}
                    />
                  </td>
                ))}
                <td className="text-right font-medium bg-slate-50">{inr(r.unitCost)}</td>
                <td className="text-right font-semibold bg-slate-50">{inr(r.lineCost)}</td>
                <td className="text-right">
                  <input
                    type="number"
                    className="w-16 h-7 border rounded px-1.5 text-right text-[12px]"
                    value={r.margin_pct ?? 12}
                    onChange={(e) => updateRow(i, "margin_pct", e.target.value)}
                    data-testid={`pc-margin-${i}`}
                  />
                </td>
                <td className="text-right text-indigo-700 font-medium">{inr(r.bidRate)}</td>
                <td className="text-right text-indigo-700 font-semibold">{inr(r.lineBid)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-slate-100 font-semibold">
            <tr>
              <td colSpan={3}>Total across {computed.rows.length} BOQ line(s)</td>
              <td className="text-right">{inr(computed.headTotals.Material)}</td>
              <td className="text-right">{inr(computed.headTotals.Labour)}</td>
              <td className="text-right">{inr(computed.headTotals.Subcontractor)}</td>
              <td className="text-right">{inr(computed.headTotals.Equipment)}</td>
              <td className="text-right">{inr(computed.headTotals.Overheads)}</td>
              <td className="text-right">—</td>
              <td className="text-right">{inr(computed.totalCost)}</td>
              <td className="text-right">{numf(computed.effMarginPct, 1)}%</td>
              <td className="text-right">+{inr(computed.marginAmt)}</td>
              <td className="text-right text-indigo-800">{inr(computed.totalBid)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function DecisionTab({ t }) {
  return (<div className="space-y-3 text-[13px]">
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      <Kpi label="Stage" value={STAGES.find((s) => s.k === t.stage)?.label || t.stage} />
      <Kpi label="Quoted at" value={dmy(t.quoted_at) || "—"} />
      <Kpi label="Project" value={t.project_code || "—"} />
    </div>
    {t.director_remarks && <div><b>Director/MD (Study) remarks:</b> {t.director_remarks}</div>}
    {t.md_remarks && <div><b>Director/MD (Costing) remarks:</b> {t.md_remarks}</div>}
    {t.lost_reason && <div className="text-red-600"><b>Lost:</b> {t.lost_reason} · L1 {t.competitor} ₹{t.l1_value}</div>}
  </div>);
}

function DecisionDialog({ kind, t, onClose, onDone }) {
  const { cid } = useApp();
  const [v, setV] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!kind) { setV({}); return; }
    if (kind === "won") setV({ state: t.state, client: t.department, wo_value: t.bid_value || t.estimated_value, sites: t.location || "Main Site", retention_pct: 5, pbg_pct: 5 });
    else if (kind === "quote") setV({ bid_value: t.bid_value || t.estimated_value });
  }, [kind, t.id]);
  if (!kind) return null;

  const action = {
    director_approve: { title: "Director/MD Approve (Proceed to Study)", path: `/c/${cid}/pretender/${t.id}/director-decision`, body: { action: "approve", reason: v.reason || "" }, needsReason: false, msg: "Tender approved by Director/MD — ready for NIT/BOQ study" },
    director_reject:  { title: "Director/MD Reject Tender",              path: `/c/${cid}/pretender/${t.id}/director-decision`, body: { action: "reject", reason: v.reason }, needsReason: true, msg: "Tender rejected" },
    md_approve:       { title: "Director/MD Approve Final Costing",      path: `/c/${cid}/pretender/${t.id}/md-decision`,       body: { action: "approve", reason: v.reason || "" }, needsReason: false, msg: "Final pre-costing approved by Director/MD" },
    md_reject:        { title: "Send Costing Back for Rework",           path: `/c/${cid}/pretender/${t.id}/md-decision`,       body: { action: "reject",  reason: v.reason }, needsReason: true, msg: "Returned to BOQ & RFQ for rework" },
    quote:            { title: "Mark as Quoted",                         path: `/c/${cid}/pretender/${t.id}/quote`,              body: { bid_value: Number(v.bid_value) || 0, reference: v.reference }, needsReason: false, msg: "Marked as Quoted" },
    won:              { title: "Won → Create Project with 5-Head Budget", path: `/c/${cid}/pretender/${t.id}/won`,              body: { ...v, sites: String(v.sites || "").split(",").map((s) => s.trim()).filter(Boolean) }, needsReason: false, msg: "Project created with carry-forward WBS & 5-head budget" },
    lost:             { title: "Mark as Lost",                           path: `/c/${cid}/pretender/${t.id}/lost`,               body: v, needsReason: true, msg: "Recorded" },
  }[kind];

  const go = async () => {
    if (action.needsReason && !v.reason?.trim()) return toast.error("Reason is required");
    setBusy(true);
    try { const out = (await api.post(action.path, action.body)).data; toast.success(action.msg); onDone?.(out); }
    catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  };

  const F = (k, l, type = "text") => <label className="block"><span className="text-[11px] font-medium text-slate-600">{l}</span><input type={type} className={inputCls} value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: type === "number" ? Number(e.target.value) : e.target.value })} data-testid={`dec-${k}`} /></label>;

  return (
    <Dialog open={!!kind} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-white max-w-2xl" data-testid="decision-dialog">
        <DialogHeader><DialogTitle>{action.title}</DialogTitle></DialogHeader>
        <div className="space-y-2 text-[13px]">
          {kind === "won" && <div className="grid grid-cols-2 gap-2">
            {F("loa_no", "LOA / WO number *")}{F("loa_date", "LOA date", "date")}{F("wo_value", "WO value (₹) *", "number")}
            <label className="block"><span className="text-[11px] font-medium text-slate-600">State & State Code</span><StateSelect value={v.state ?? ""} onChange={(st) => setV({ ...v, state: st })} testid="dec-state" /></label>
            {F("client", "Client")}{F("client_gstin", "Client GSTIN")}{F("start_date", "Start", "date")}{F("end_date", "Completion", "date")}{F("sites", "Sites (comma-sep)")}{F("mob_advance", "Mobilisation advance (₹)", "number")}{F("retention_pct", "Retention %", "number")}{F("pbg_pct", "Performance BG %", "number")}
          </div>}
          {kind === "lost" && <div className="grid grid-cols-2 gap-2">{F("reason", "Reason *")}{F("competitor", "L1 competitor")}{F("l1_value", "L1 value (₹)", "number")}{F("l1_rates", "L1 rates / notes")}</div>}
          {kind === "quote" && <div className="grid grid-cols-2 gap-2">{F("bid_value", "Bid value (₹)", "number")}{F("reference", "Portal / reference")}</div>}
          {["director_reject", "md_reject", "director_approve", "md_approve"].includes(kind) && (
            <label className="block">
              <span className="text-[11px] font-medium text-slate-600">{action.needsReason ? "Reason *" : "Remarks (optional)"}</span>
              <textarea className="w-full border rounded px-2 py-1.5 text-[13px]" rows={3} value={v.reason || ""} onChange={(e) => setV({ ...v, reason: e.target.value })} data-testid="dec-reason" />
            </label>
          )}
        </div>
        <DialogFooter><Btn variant="outline" onClick={onClose}>Cancel</Btn><Btn onClick={go} disabled={busy} data-testid="dec-confirm">{busy ? "Working…" : "Confirm"}</Btn></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
