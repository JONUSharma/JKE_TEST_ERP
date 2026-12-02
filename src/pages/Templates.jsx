import React, { useEffect, useState } from "react";
import { api, errMsg } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { PageHeader, Btn, Badge, inputCls } from "@/components/common";
import { toast } from "sonner";
import * as I from "lucide-react";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

const KINDS = [
  ["ra_bill", "RA Bill"],
  ["po", "Purchase Order (PO)"],
  ["rfq", "Request for Quotation (RFQ)"],
  ["invoice", "Tax Invoice"],
  ["wo", "Work Order (WO)"],
  ["dpr", "Daily Progress Report (DPR)"],
  ["email", "Email Notification"],
];
const LANGS = [
  ["en", "English"],
  ["hi", "Hindi"],
];

const DEFAULT_HTML = (kind) => {
  if (kind === "email") {
    return "Dear {{ vendor_name }},\n\nPlease find enclosed {{ subject }} from {{ company.name }}.\n\nRegards,\n{{ company.name }}";
  }
  const label = KINDS.find(([k]) => k === kind)?.[1] || kind.toUpperCase();
  return `<div style="font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a;border:1px solid #cbd5e1;border-radius:8px;">
  <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1e3a8a;padding-bottom:12px;margin-bottom:16px;">
    <div>
      <div style="font-weight:700;font-size:16px;color:#1e3a8a;">${label}</div>
      <div style="font-size:12px;color:#475569;">Ref No: <b>{{ rec.number }}</b> · Date: {{ rec.date }}</div>
    </div>
    <div style="text-align:right;font-size:12px;color:#475569;">
      <div>State: <b>{{ company.default_state }}</b> · GSTIN: {{ company.gstin }}</div>
    </div>
  </div>
  <div style="font-size:13px;line-height:1.6;">
    <p><b>Project / Party:</b> {{ rec.vendor_name }} {{ rec.client }} ({{ rec.project_code }})</p>
    <p><b>Gross / Subtotal:</b> {{ rec.gross_amount|inr }} · <b>Total Value:</b> {{ rec.total|inr }}</p>
    <p><b>Net Payable:</b> {{ rec.net_payable|inr }}</p>
  </div>
</div>`;
};

export default function Templates() {
  const { cid, company } = useApp();
  const [list, setList] = useState([]);
  const [cur, setCur] = useState(null);
  const [kindFilter, setKindFilter] = useState("all");
  const [preview, setPreview] = useState("");
  const [previewing, setPreviewing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const r = (await api.get(`/c/${cid}/pdf-templates`)).data;
      setList(r);
      if (r.length && !cur) setCur({ ...r[0], use_letterhead: r[0].use_letterhead !== false });
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  useEffect(() => {
    load(); // eslint-disable-line
  }, [cid]);

  const createNew = (defaultKind = "ra_bill") => {
    const k = kindFilter !== "all" ? kindFilter : defaultKind;
    const label = KINDS.find(([key]) => key === k)?.[1] || "Document";
    setCur({
      name: `Custom ${label} Template`,
      kind: k,
      language: "en",
      html: DEFAULT_HTML(k),
      subject: k === "email" ? "RFQ {{ rec.number }} from {{ company.name }}" : "",
      use_letterhead: true,
      active: true,
    });
    setPreview("");
  };

  const save = async () => {
    if (!cur?.name?.trim()) return toast.error("Template name is required");
    setBusy(true);
    try {
      const r = (await api.post(`/c/${cid}/pdf-templates`, { ...cur, use_letterhead: cur.use_letterhead !== false })).data;
      toast.success(`Saved ${r.name} (v${r.version}) with Company Letterhead`);
      setCur(r);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };

  const remove = async (id) => {
    try {
      await api.delete(`/c/${cid}/pdf-templates/${id}`);
      toast.success("Template deleted");
      setCur(null);
      setPreview("");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const seedDefaults = async () => {
    try {
      const r = (await api.post(`/c/${cid}/pdf-templates/seed-defaults`)).data;
      toast.success(r.inserted ? `Added ${r.inserted} default template(s)` : "All default templates already present");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const doPreview = async () => {
    if (!cur) return;
    setPreviewing(true);
    try {
      const tid = cur.id || "draft";
      const r = (
        await api.post(`/c/${cid}/pdf-templates/${tid}/preview`, {
          html: cur.html,
          kind: cur.kind,
          use_letterhead: cur.use_letterhead !== false,
        })
      ).data;
      setPreview(r.html);
    } catch (e) {
      toast.error(errMsg(e));
      setPreview("");
    }
    setPreviewing(false);
  };

  const filteredList = list.filter((t) => kindFilter === "all" || t.kind === kindFilter);
  const primaryColor = company?.theme?.primary || "#20309A";
  const accentColor = company?.theme?.accent || "#BB232B";
  const gstin = company?.gstins?.[0]?.gstin || company?.gstin || "01AABCJ1234F1Z5";

  return (
    <div className="fade-up p-4 space-y-4" data-testid="templates-page">
      <PageHeader
        title="Template Studio (Official Company Letterhead)"
        subtitle="Create and customize RA Bills, PO, RFQ, Tax Invoices, Work Orders, DPR & Email templates on your active Company Letterhead"
        extra={
          <div className="flex flex-wrap gap-2">
            <Btn variant="outline" onClick={seedDefaults} data-testid="tpl-seed">
              <I.Sparkles className="w-4 h-4 mr-1" />Restore Default Pack
            </Btn>
            <Btn onClick={() => createNew("ra_bill")} data-testid="tpl-new">
              <I.Plus className="w-4 h-4 mr-1" />New Template (with Company Letterhead)
            </Btn>
          </div>
        }
      />

      {/* Official Company Letterhead Banner Preview */}
      <div
        className="bg-white border rounded-xl p-4 shadow-xs"
        style={{ borderTop: `5px solid ${primaryColor}`, borderBottom: `2px solid ${accentColor}` }}
        data-testid="company-letterhead-banner"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-lg flex items-center justify-center text-white font-bold text-base"
              style={{ background: primaryColor }}
            >
              {company?.short_code || "ERP"}
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-indigo-700">
                Active Official Company Letterhead (Automatically Applied to Templates)
              </div>
              <div className="font-heading font-bold text-base" style={{ color: primaryColor }}>
                {company?.name || "Company"}
              </div>
              <div className="text-[11px] text-slate-500">
                {company?.address || "Registered Office"} · State: <b>{company?.default_state || "JK"}</b>
              </div>
            </div>
          </div>
          <div className="text-right text-[11px] text-slate-600 space-y-0.5">
            <div>
              <b>GSTIN:</b> {gstin} · <b>PAN:</b> {company?.pan || "—"}
            </div>
            <div>
              <b>CIN:</b> {company?.cin || "—"} · <b>Email:</b> {company?.reply_to || "info@company.in"}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-white border rounded-lg p-2">
        <button
          onClick={() => setKindFilter("all")}
          className={`px-2.5 py-1 rounded text-[12px] font-medium ${kindFilter === "all" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          data-testid="tpl-filter-all"
        >
          All ({list.length})
        </button>
        {KINDS.map(([k, label]) => {
          const count = list.filter((t) => t.kind === k).length;
          return (
            <button
              key={k}
              onClick={() => setKindFilter(k)}
              className={`px-2.5 py-1 rounded text-[12px] font-medium ${kindFilter === k ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}
              data-testid={`tpl-filter-${k}`}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-[290px_1fr] gap-4">
        <div className="space-y-1.5">
          {filteredList.length === 0 && (
            <div className="text-[12px] text-slate-500 p-4 text-center border rounded bg-white">
              No templates in this category. Click <b>New Template</b> to create one.
            </div>
          )}
          {filteredList.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setCur({ ...t, use_letterhead: t.use_letterhead !== false });
                setPreview("");
              }}
              className={`w-full text-left px-3 py-2.5 rounded-lg border text-[13px] transition ${cur?.id === t.id ? "brand-btn" : "bg-white hover:border-blue-300"}`}
              data-testid={`tpl-pick-${t.id}`}
            >
              <div className="flex items-center justify-between gap-2">
                <b className="truncate">{t.name}</b>
                <Badge variant="info">v{t.version || 1}</Badge>
              </div>
              <div className="text-[11px] opacity-75 mt-0.5 flex items-center justify-between">
                <span>
                  {KINDS.find(([k]) => k === t.kind)?.[1] || t.kind} · {t.language?.toUpperCase()}
                </span>
                {t.active ? <span className="text-emerald-500 font-semibold">Active · Letterhead</span> : <span>Draft</span>}
              </div>
            </button>
          ))}
        </div>

        {cur ? (
          <div className="bg-white border rounded-lg p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <label className="text-[12px] font-medium">
                Template Name
                <input
                  className={inputCls}
                  value={cur.name || ""}
                  onChange={(e) => setCur({ ...cur, name: e.target.value })}
                  data-testid="tpl-name"
                />
              </label>
              <label className="text-[12px] font-medium">
                Document Kind
                <Select value={cur.kind} onValueChange={(v) => setCur({ ...cur, kind: v, html: cur.html || DEFAULT_HTML(v) })}>
                  <SelectTrigger className="h-9" data-testid="tpl-kind">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {KINDS.map(([k, l]) => (
                      <SelectItem key={k} value={k}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="text-[12px] font-medium">
                Language
                <Select value={cur.language || "en"} onValueChange={(v) => setCur({ ...cur, language: v })}>
                  <SelectTrigger className="h-9" data-testid="tpl-lang">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {LANGS.map(([k, l]) => (
                      <SelectItem key={k} value={k}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <label className="flex items-center gap-1.5 text-[12px] font-medium cursor-pointer" data-testid="tpl-use-letterhead-label">
                  <input
                    type="checkbox"
                    checked={cur.use_letterhead !== false}
                    onChange={(e) => setCur({ ...cur, use_letterhead: e.target.checked })}
                    data-testid="tpl-use-letterhead"
                  />
                  <span>Use Company Letterhead</span>
                </label>
                <label className="flex items-center gap-1.5 text-[12px] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!cur.active}
                    onChange={(e) => setCur({ ...cur, active: e.target.checked })}
                  />
                  <span>Active</span>
                </label>
                {cur.id && (
                  <Btn size="sm" variant="outline" onClick={() => remove(cur.id)} data-testid="tpl-delete">
                    <I.Trash2 className="w-3.5 h-3.5 mr-1 text-red-500" />Delete
                  </Btn>
                )}
              </div>
            </div>

            {cur.kind === "email" && (
              <label className="block text-[12px] font-medium">
                Email Subject Template
                <input
                  className={inputCls}
                  value={cur.subject || ""}
                  onChange={(e) => setCur({ ...cur, subject: e.target.value })}
                  placeholder="RFQ {{ rec.number }} from {{ company.name }}"
                  data-testid="tpl-subject"
                />
              </label>
            )}

            <label className="block text-[12px] font-medium">
              Template Body ({cur.kind === "email" ? "Plain Text / HTML with Placeholders" : "HTML with Placeholders — Official Company Letterhead is automatically injected at top"})
              <textarea
                className="w-full border rounded-lg px-3 py-2 text-[12px] font-mono h-72 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={cur.html || ""}
                onChange={(e) => setCur({ ...cur, html: e.target.value })}
                data-testid="tpl-html"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <Btn onClick={save} disabled={busy} data-testid="tpl-save">
                  <I.Save className="w-4 h-4 mr-1" />
                  {busy ? "Saving…" : cur.id ? `Save New Version (v${(cur.version || 1) + 1})` : "Create Template"}
                </Btn>
                <Btn variant="outline" onClick={doPreview} disabled={previewing} data-testid="tpl-preview">
                  <I.Eye className="w-4 h-4 mr-1" />
                  {previewing ? "Rendering…" : "Live Preview with Company Letterhead"}
                </Btn>
                <Btn variant="ghost" size="sm" onClick={() => setCur({ ...cur, html: DEFAULT_HTML(cur.kind) })}>
                  Reset Starter HTML
                </Btn>
              </div>
              <div className="text-[11px] text-slate-500">
                Variables: <code>{"{{ company.letterhead }}"}</code>, <code>{"{{ company.name }}"}</code>, <code>{"{{ rec.number }}"}</code>, <code>{"{{ rec.total|inr }}"}</code>
              </div>
            </div>

            {preview && (
              <div className="border rounded-lg bg-slate-50 overflow-hidden mt-3" data-testid="tpl-preview-box">
                <div className="text-[11px] px-3 py-1.5 bg-slate-100 font-semibold flex items-center justify-between">
                  <span>
                    Rendered Document Preview ({KINDS.find(([k]) => k === cur.kind)?.[1]}) ·{" "}
                    {cur.use_letterhead !== false ? `With ${company?.short_code || "Company"} Official Letterhead` : "Without Letterhead"}
                  </span>
                  <button onClick={() => setPreview("")} className="text-slate-500 hover:text-slate-800">
                    Close
                  </button>
                </div>
                {cur.kind === "email" ? (
                  <pre className="p-4 text-[12px] whitespace-pre-wrap max-h-[50vh] overflow-auto bg-white">{preview}</pre>
                ) : (
                  <iframe title="preview" className="w-full h-[500px] bg-white" srcDoc={preview} />
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white border rounded-lg p-10 text-center text-slate-500">
            Select a template on the left or click <b>New Template</b> to design one on your Company Letterhead.
          </div>
        )}
      </div>
    </div>
  );
}
