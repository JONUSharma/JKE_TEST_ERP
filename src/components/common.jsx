import React, { useEffect, useState } from "react";
import { api, openBlob, uploadFile, errMsg } from "@/lib/api";
import { refLabel, itemCols, INDIAN_STATES } from "@/config/registers";
import { inr, dmy, numf, PRESETS } from "@/lib/fmt";
import { useApp } from "@/context/AppContext";
import { toast } from "sonner";
import { Plus, Trash2, Paperclip, Eye, Loader2, Image as ImageIcon, Palette, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const cache = new Map();
export const clearRefCache = (cid, reg) => cache.delete(`${cid}:${reg}`);
export function useRef_(cid, reg) {
  const [rows, setRows] = useState(cache.get(`${cid}:${reg}`)?.data || []);
  useEffect(() => {
    if (!cid || !reg) return;
    const key = `${cid}:${reg}`;
    const c = cache.get(key);
    if (c?.data && Date.now() - c.t < 30000) { setRows(c.data); return; }
    const p = c?.p && Date.now() - c.t < 30000 ? c.p : api.get(`/c/${cid}/r/${reg}`).then((r) => r.data).catch(() => []);
    cache.set(key, { p, t: Date.now() });
    p.then((d) => { cache.set(key, { data: d, p, t: Date.now() }); setRows(d); });
  }, [cid, reg]);
  return rows;
}

const SC = {
  green: "bg-emerald-50/90 text-emerald-700 border-emerald-200/80",
  amber: "bg-amber-50/90 text-amber-800 border-amber-200/80",
  red: "bg-rose-50/90 text-rose-700 border-rose-200/80",
  blue: "bg-sky-50/90 text-sky-700 border-sky-200/80",
  grey: "bg-slate-100/90 text-slate-600 border-slate-200/80",
};
const tone = (s = "") => {
  const x = String(s).toLowerCase();
  if (/(approved|active|won|go$|synced|sent|verified|paid|closed|confirmed|delivered|acknowledged|available|pass|recovered|released|issued|done|answered|filed|^p$|granted|connected|on track|ahead|healthy|completed)/.test(x)) return "green";
  if (/(reject|lost|no-go|fail|expired|missing|overdue|blacklist|open$|^a$|danger|blocked|revoked|delayed|overrun)/.test(x)) return "red";
  if (/(pending|submitted|draft|awaiting|partial|progress|l1|l2|reopen|due|warning|unverified|queued|outstanding|hd|watch)/.test(x)) return "amber";
  return "blue";
};
export const Badge = ({ children, t, className = "" }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap tracking-tight ${SC[t || tone(children)]} ${className}`}>
    {children === true ? "Yes" : children === false ? "No" : children}
  </span>
);

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 mb-5 pb-3 border-b border-slate-200/70">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight font-heading text-slate-900" data-testid="page-title">{title}</h1>
      {subtitle && <p className="text-[13px] text-slate-500 mt-1 leading-relaxed">{subtitle}</p>}
    </div>
    <div className="flex flex-wrap items-center gap-2.5">{children}</div>
  </div>
);

export const Kpi = ({ label, value, sub, testid, tone: t, icon: Icon }) => (
  <div className="erp-card p-4 transition-all" data-testid={testid}>
    <div className="flex items-center justify-between gap-2">
      <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{label}</div>
      {Icon && <Icon className="w-4 h-4 text-slate-400 shrink-0" />}
    </div>
    <div className={`text-xl font-semibold num mt-1.5 tracking-tight ${t === "red" ? "text-rose-600" : t === "green" ? "text-emerald-700" : t === "amber" ? "text-amber-700" : "text-slate-900"}`}>{value}</div>
    {sub && <div className="text-[11.5px] text-slate-500 mt-1 leading-snug">{sub}</div>}
  </div>
);

export const Btn = ({ children, variant = "brand", className = "", loading, ...p }) => {
  const v = {
    brand: "brand-btn shadow-xs hover:opacity-95",
    accent: "accent-btn shadow-xs hover:opacity-95",
    outline: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300",
    ghost: "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900",
    danger: "bg-rose-600 text-white hover:bg-rose-700 shadow-xs",
  }[variant];
  return (
    <button {...p} disabled={p.disabled || loading} className={`inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-lg text-[12.5px] font-medium transition-all disabled:opacity-50 ${v} ${className}`}>
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{children}
    </button>
  );
};

export const inputCls = "h-8.5 w-full rounded-lg border border-slate-200/90 bg-white px-2.5 text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/25 focus:border-[var(--brand-primary)] transition-all";

export function SoothingThemePicker({ targetCid, currentTheme, onApplied, compact = false }) {
  const { company, updateCompanyTheme } = useApp();
  const [busyKey, setBusyKey] = useState("");
  const activePreset = (currentTheme || company?.theme)?.preset || "nordic-slate";

  const pickTheme = async (key) => {
    setBusyKey(key);
    try {
      const updated = await updateCompanyTheme({ preset: key }, targetCid || company?.id);
      const themeName = PRESETS[key]?.name || key;
      toast.success(`Applied "${themeName}" soothing theme`);
      onApplied?.(updated, key);
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusyKey("");
  };

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-1.5" data-testid="soothing-theme-picker-compact">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 mr-1">
          <Palette className="w-3.5 h-3.5" /> Theme:
        </span>
        {Object.entries(PRESETS).map(([k, p]) => {
          const isAct = activePreset === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => pickTheme(k)}
              disabled={busyKey === k}
              title={`${p.name} — ${p.subtitle || ""}`}
              data-testid={`theme-chip-${k}`}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium border transition-all ${
                isAct
                  ? "border-slate-800 bg-slate-900 text-white shadow-xs"
                  : "border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/10" style={{ background: p.primary }} />
              <span className="w-2 h-2 rounded-full shrink-0 border border-black/10 -ml-1" style={{ background: p.canvas }} />
              <span>{p.name}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5" data-testid="soothing-theme-picker">
      {Object.entries(PRESETS).map(([k, p]) => {
        const isAct = activePreset === k;
        return (
          <button
            key={k}
            type="button"
            onClick={() => pickTheme(k)}
            disabled={busyKey === k}
            data-testid={`preset-${k}`}
            className={`group text-left rounded-xl border p-3 transition-all ${
              isAct
                ? "border-slate-800 ring-2 ring-slate-800/15 bg-white shadow-xs"
                : "border-slate-200/90 bg-white/90 hover:border-slate-300 hover:bg-white"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-md border border-black/10" style={{ background: p.primary }} title="Primary" />
                <span className="w-4 h-4 rounded-md border border-black/10" style={{ background: p.surface }} title="Sidebar Surface" />
                <span className="w-4 h-4 rounded-md border border-black/10" style={{ background: p.canvas }} title="Soothing Canvas" />
                <span className="w-4 h-4 rounded-md border border-black/10" style={{ background: p.accent }} title="Accent" />
              </div>
              {isAct && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Check className="w-3 h-3" /> Active
                </span>
              )}
            </div>
            <div className="font-heading font-semibold text-[13px] text-slate-800">{p.name}</div>
            {p.subtitle && <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{p.subtitle}</div>}
          </button>
        );
      })}
    </div>
  );
}

export function StateSelect({ value, onChange, allowBlank = false, blankLabel = "— Select State —", showGstCode = true, className = "", testid, disabled }) {
  return (
    <select
      className={`${inputCls} ${className}`}
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      data-testid={testid}
      disabled={disabled}
    >
      {allowBlank && <option value="">{blankLabel}</option>}
      {INDIAN_STATES.map((s) => (
        <option key={s.code} value={s.code}>
          {showGstCode ? `${s.code} — ${s.name} (GST Code: ${s.gst_code})` : `${s.code} — ${s.name}`}
        </option>
      ))}
    </select>
  );
}

export function PhotoGalleryModal({ open, onClose, photos = [], cid, title = "Stored Site Photos" }) {
  const list = Array.isArray(photos) ? photos : photos ? [photos] : [];
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose?.()}>
      <DialogContent className="bg-white max-w-3xl max-h-[85vh] overflow-y-auto" data-testid="photo-gallery-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-indigo-600" />
            {title} ({list.length})
          </DialogTitle>
        </DialogHeader>
        {!list.length ? (
          <Empty text="No photos attached to this record" />
        ) : (
          <div className="grid md:grid-cols-2 gap-4 pt-2">
            {list.map((p, idx) => {
              const obj = typeof p === "object" ? p : { id: p, filename: `Photo #${idx + 1}` };
              const src = obj.data_url || (cid && obj.id ? `/api/c/${cid}/files/${obj.id}` : "");
              return (
                <div key={obj.id || idx} className="border rounded-lg overflow-hidden bg-slate-50 flex flex-col" data-testid={`dpr-photo-card-${idx}`}>
                  <div className="bg-slate-900 h-52 flex items-center justify-center overflow-hidden">
                    {src ? (
                      <img src={src} alt={obj.filename || obj.name || `Site photo ${idx + 1}`} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-slate-400 text-xs">Photo #{idx + 1}</span>
                    )}
                  </div>
                  <div className="p-2.5 text-[11px] flex items-center justify-between gap-2 bg-white border-t">
                    <div>
                      <div className="font-semibold text-slate-800 truncate max-w-[220px]">{obj.filename || obj.name || `Site Photo #${idx + 1}`}</div>
                      {obj.stamp && <div className="text-slate-500 font-mono text-[10px]">{obj.stamp}</div>}
                    </div>
                    {src && (
                      <a
                        href={src}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 hover:underline font-medium text-[11px]"
                      >
                        Open Full
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function RefSelect({ cid, reg, value, onChange, filter, testid, disabled }) {
  let rows = useRef_(cid, reg);
  if (filter) rows = rows.filter((r) => Object.entries(filter).every(([k, v]) => !v || r[k] === v));
  return (
    <select className={inputCls} value={value || ""} onChange={(e) => onChange(e.target.value || null, rows.find((r) => r.id === e.target.value))} data-testid={testid} disabled={disabled}>
      <option value="">— select —</option>
      {rows.map((r) => <option key={r.id} value={r.id}>{refLabel(reg, r)}</option>)}
    </select>
  );
}

export function RefText({ cid, reg, id }) {
  const rows = useRef_(cid, reg);
  if (!id) return "-";
  return refLabel(reg, rows.find((r) => r.id === id)) || "…";
}

export function LocSelect({ cid, value, onChange, testid }) {
  const sites = useRef_(cid, "sites");
  return (
    <select className={inputCls} value={value || ""} onChange={(e) => onChange(e.target.value)} data-testid={testid}>
      <option value="">— select —</option>
      <option value="CENTRAL">Central Store</option>
      {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
  );
}

export function FileField({ cid, value, onChange, testid, multiple, stamp }) {
  const [busy, setBusy] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const list = multiple ? value || [] : value ? [{ id: value }] : [];
  const pick = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setBusy(true);
    try {
      const out = [];
      for (const f of files) {
        let st = "";
        if (stamp) st = await stamp();
        const r = await uploadFile(cid, f, "", st);
        out.push({ id: r.id, name: r.filename || f.name, filename: r.filename || f.name, data_url: r.data_url, stamp: st || r.stamp });
      }
      onChange(multiple ? [...list, ...out] : out[0].id);
      toast.success("Uploaded");
    } catch (er) { toast.error(errMsg(er)); }
    setBusy(false); e.target.value = "";
  };
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {list.map((f, i) => {
          const obj = typeof f === "object" ? f : { id: f, name: `Photo #${i + 1}` };
          const src = obj.data_url || (cid && obj.id ? `/api/c/${cid}/files/${obj.id}` : "");
          return (
            <span key={(obj.id || "") + i} className="inline-flex items-center gap-1.5 text-[12px] border rounded px-2 py-0.5 bg-slate-50">
              {multiple && src && (
                <img src={src} alt={obj.name || "photo"} className="w-6 h-6 rounded object-cover border cursor-pointer" onClick={() => setGalleryOpen(true)} />
              )}
              <button
                type="button"
                className="inline-flex items-center gap-1 text-blue-700"
                onClick={() => (multiple ? setGalleryOpen(true) : openBlob(`/c/${cid}/files/${obj.id}`))}
              >
                <Eye className="w-3 h-3" />{obj.filename || obj.name || "View"}
              </button>
              <button type="button" onClick={() => onChange(multiple ? list.filter((_, j) => j !== i) : null)}>
                <Trash2 className="w-3 h-3 text-slate-400" />
              </button>
            </span>
          );
        })}
        {multiple && list.length > 0 && (
          <button
            type="button"
            onClick={() => setGalleryOpen(true)}
            className="inline-flex items-center gap-1 text-[12px] bg-indigo-50 text-indigo-700 border border-indigo-200 rounded px-2 py-1 font-medium hover:bg-indigo-100"
            data-testid={`${testid || "files"}-view-gallery`}
          >
            <ImageIcon className="w-3.5 h-3.5" /> View Photos ({list.length})
          </button>
        )}
        <label className="inline-flex items-center gap-1 text-[12px] cursor-pointer border border-dashed rounded px-2 py-1 hover:bg-slate-50" data-testid={testid}>
          {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Paperclip className="w-3 h-3" />} {multiple ? "Add photos / files" : list.length ? "Replace" : "Upload"}
          <input type="file" className="hidden" multiple={multiple} onChange={pick} accept={stamp ? "image/*" : undefined} capture={stamp ? "environment" : undefined} />
        </label>
      </div>
      {galleryOpen && (
        <PhotoGalleryModal open={galleryOpen} onClose={() => setGalleryOpen(false)} photos={list} cid={cid} />
      )}
    </div>
  );
}

export function ItemsEditor({ cid, cols, value, onChange, testid, projectId, disabled }) {
  const C = typeof cols === "string" ? itemCols(cols) : cols;
  const rows = value || [];
  const prods = useRef_(cid, "products");
  const set = (i, k, v, ref) => {
    const n = rows.map((r) => ({ ...r }));
    n[i][k] = v;
    if (k === "product_id" && ref) {
      const p = prods.find((x) => x.id === v) || ref;
      if (C.some((c) => c.k === "desc")) n[i].desc = p.name;
      if (C.some((c) => c.k === "uom")) n[i].uom = p.uom;
      if (C.some((c) => c.k === "rate") && !n[i].rate) n[i].rate = p.std_rate;
      if (C.some((c) => c.k === "gst_pct")) n[i].gst_pct = p.gst_pct ?? 18;
    }
    if (k === "wbs_id" && ref) n[i].wbs_name = ref.name;
    onChange(n);
  };
  const total = C.some((c) => c.k === "rate") ? rows.reduce((s, r) => s + (Number(r.qty ?? r.qty_received) || 0) * (Number(r.rate) || 0), 0) : null;
  return (
    <div className="border rounded-md overflow-x-auto" data-testid={testid}>
      <table className="erp-table w-full text-[12px]">
        <thead><tr>{C.map((c) => <th key={c.k}>{c.l}</th>)}<th /></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {C.map((c) => (
                <td key={c.k} className="min-w-[90px]">
                  {c.t === "r" ? <RefSelect cid={cid} reg={c.x} value={r[c.k]} onChange={(v, ref) => set(i, c.k, v, ref)} filter={c.x === "wbs" ? { project_id: projectId } : null} disabled={disabled} />
                    : c.t === "b" ? <input type="checkbox" checked={!!r[c.k]} onChange={(e) => set(i, c.k, e.target.checked)} disabled={disabled} />
                    : <input className={inputCls} disabled={disabled || r[c.k] === "••••"} type={["n", "m"].includes(c.t) ? "number" : "text"} value={r[c.k] ?? ""} onChange={(e) => set(i, c.k, ["n", "m"].includes(c.t) && e.target.value !== "" ? Number(e.target.value) : e.target.value)} />}
                </td>
              ))}
              <td>{!disabled && <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))}><Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-600" /></button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-between p-2 bg-slate-50">
        {!disabled ? <button type="button" className="text-[12px] inline-flex items-center gap-1 brand-text font-medium" onClick={() => onChange([...rows, {}])} data-testid={`${testid}-add-row`}><Plus className="w-3.5 h-3.5" />Add row</button> : <span />}
        {total !== null && <span className="num text-[12px]">Subtotal {inr(total)}</span>}
      </div>
    </div>
  );
}

export function Cell({ f, v, cid }) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  if (v === "••••") return <span className="text-slate-400">••••</span>;
  if (f.t === "files") {
    const list = Array.isArray(v) ? v : [];
    if (!list.length) return <span className="text-slate-400 text-[11px]">No photos</span>;
    const first = typeof list[0] === "object" ? list[0] : { id: list[0] };
    const src = first.data_url || (cid && first.id ? `/api/c/${cid}/files/${first.id}` : "");
    return (
      <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
        {src && (
          <img
            src={src}
            alt="DPR site"
            onClick={() => setGalleryOpen(true)}
            className="w-7 h-7 rounded object-cover border border-slate-300 cursor-pointer"
          />
        )}
        <button
          type="button"
          onClick={() => setGalleryOpen(true)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-medium hover:bg-indigo-100"
          data-testid="view-dpr-photos-btn"
        >
          <ImageIcon className="w-3 h-3" /> View ({list.length})
        </button>
        {galleryOpen && (
          <PhotoGalleryModal open={galleryOpen} onClose={() => setGalleryOpen(false)} photos={list} cid={cid} title="DPR Site Photos" />
        )}
      </div>
    );
  }
  if (f.t === "m") return inr(v);
  if (f.t === "n") return numf(v);
  if (f.t === "d") return dmy(v);
  if (f.t === "b") return <Badge t={v ? "green" : "grey"}>{v ? "Yes" : "No"}</Badge>;
  if (f.t === "r") return <RefText cid={cid} reg={f.x} id={v} />;
  if (f.t === "loc") return v === "CENTRAL" ? "Central Store" : <RefText cid={cid} reg="sites" id={v} />;
  if (f.k === "status" || f.k === "stage" || f.k.endsWith("_status") || f.t === "s") return v ? <Badge>{String(v)}</Badge> : "-";
  if (f.t === "f") return v ? <button className="text-blue-700 underline" onClick={(e) => { e.stopPropagation(); openBlob(`/c/${cid}/files/${v}`); }}>View</button> : "-";
  if (Array.isArray(v)) return `${v.length} items`;
  return v === null || v === undefined || v === "" ? "-" : String(v);
}

export const Empty = ({ text = "No records yet" }) => <div className="text-center text-slate-500 py-10 text-[13px]">{text}</div>;

