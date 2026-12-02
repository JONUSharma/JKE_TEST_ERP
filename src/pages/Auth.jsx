import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/context/AppContext";
import { api, errMsg } from "@/lib/api";
import { Btn, inputCls } from "@/components/common";
import { toast } from "sonner";
import { Plus, BarChart3, LogOut, Building2, Trash2, Settings, Palette } from "lucide-react";
import { applyTheme, PRESETS } from "@/lib/fmt";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export function Login() {
  const { login } = useApp();
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@jkeepl.in");
  const [pw, setPw] = useState("Admin@2026#");
  const [busy, setBusy] = useState(false);
  useEffect(() => applyTheme(null), []);
  const go = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const u = await login(email, pw);
      if (u.role_names?.includes("Subcontractor") && !u.is_super) nav("/mobile/dpr");
      else nav(u.role_names?.includes("Client") && !u.is_super ? "/portal" : "/launchpad");
    } catch (er) { toast.error(errMsg(er)); }
    setBusy(false);
  };
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 text-white" style={{ background: "#0B1220" }}>
        <div className="flex items-center gap-2.5"><div className="w-8 h-8 rounded-lg bg-[#2B5B84] flex items-center justify-center font-bold">JK</div><span className="font-heading font-semibold tracking-tight">JKEE EPC ERP</span></div>
        <div>
          <h1 className="text-4xl font-heading font-semibold leading-tight tracking-tight">Tender to closure.<br />One Project Code.</h1>
          <p className="mt-4 text-slate-300 max-w-md leading-relaxed">Multi-company Electrical & Civil EPC lifecycle platform — tenders, award, 5-head budget utilization, execution schedules, RA billing, BGs, Tally and closure in one calm, connected workspace.</p>
        </div>
        <div className="text-[12px] text-slate-400">15 modules · multi-state GST · soothing company themes</div>
      </div>
      <div className="flex items-center justify-center p-6 bg-[#F4F7FA]">
        <form onSubmit={go} className="bg-white border border-slate-200/90 rounded-2xl p-7 w-full max-w-sm space-y-4 shadow-xs" data-testid="login-form">
          <div><h2 className="text-xl font-heading font-semibold text-slate-900">Sign in</h2><p className="text-[12px] text-slate-500 mt-0.5">Session times out after 12 hours. Logins are recorded.</p></div>
          <label className="block"><span className="text-[11px] font-medium text-slate-600">Email</span><input className={inputCls + " h-9 mt-1"} value={email} onChange={(e) => setEmail(e.target.value)} data-testid="login-email" /></label>
          <label className="block"><span className="text-[11px] font-medium text-slate-600">Password</span><input type="password" className={inputCls + " h-9 mt-1"} value={pw} onChange={(e) => setPw(e.target.value)} data-testid="login-password" /></label>
          <button type="submit" disabled={busy} className="w-full h-9 rounded-lg text-white font-medium bg-[#2B5B84] hover:bg-[#234b6e] disabled:opacity-60 transition-colors" data-testid="login-submit">{busy ? "Signing in…" : "Sign in"}</button>
          <div className="text-[11px] text-slate-500 border-t pt-3 leading-relaxed">Demo: admin@jkeepl.in / Admin@2026# · HR employees (director@jkee.in, pm.jammu@jkee.in, site.kishtwar@jkee.in) use Demo@123 · Subcontractor Mobile: subcontractor@jkee.in / Demo@123</div>
        </form>
      </div>
    </div>
  );
}

export function Launchpad() {
  const { user, selectCompany, updateCompanyTheme, logout, loading } = useApp();
  const nav = useNavigate();
  const [rows, setRows] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [delBusy, setDelBusy] = useState(false);
  const loadCompanies = () => api.get("/companies").then((r) => setRows(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { applyTheme(null); loadCompanies(); }, []);
  if (loading) return null;
  if (!user) { nav("/login"); return null; }
  const open = async (c) => { await selectCompany(c); nav("/dashboard"); };
  const canDelete = user.is_super || user.role_names?.includes("Director");

  const changeCardTheme = async (c, presetKey) => {
    try {
      await updateCompanyTheme({ preset: presetKey }, c.id);
      toast.success(`${c.short_code} theme set to "${PRESETS[presetKey]?.name || presetKey}"`);
      loadCompanies();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const confirmDelete = async () => {
    if (!delTarget) return;
    setDelBusy(true);
    try {
      await api.delete(`/companies/${delTarget.id}`);
      toast.success(`Deleted company "${delTarget.name}"`);
      setDelTarget(null);
      loadCompanies();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setDelBusy(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA]">
      <div className="bg-[#182232] text-white">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[12px] text-slate-400">Welcome, {user.name}</div>
            <h1 className="text-3xl font-heading font-semibold mt-1 tracking-tight">Company Launchpad</h1>
            <p className="text-slate-300 text-[13px] mt-1">Select a company workspace or customize its soothing visual theme below.</p>
          </div>
          <div className="flex gap-2">
            {(user.is_super || user.role_names?.includes("Director")) && <Btn variant="outline" onClick={() => nav("/mis")} data-testid="launchpad-group-mis"><BarChart3 className="w-3.5 h-3.5" />Group MIS</Btn>}
            <Btn variant="outline" onClick={logout}><LogOut className="w-3.5 h-3.5" />Logout</Btn>
          </div>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-6 py-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {(rows || []).map((c) => (
          <div key={c.id} onClick={() => open(c)} className="cursor-pointer text-left bg-white border border-slate-200/90 rounded-2xl overflow-hidden hover:shadow-md transition-all fade-up relative group" data-testid={`company-card-${c.short_code}`}>
            <div className="h-2" style={{ background: c.theme?.primary }} />
            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white shrink-0 shadow-xs" style={{ background: c.theme?.primary }}>{c.short_code}</div>
                  <div className="min-w-0"><div className="font-heading font-semibold truncate text-slate-900">{c.name}</div><div className="text-[11px] text-slate-500">{c.default_state} · PAN {c.pan}</div></div>
                </div>
                {canDelete && (
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => nav(`/companies/${c.id}`)}
                      title="Edit company settings"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      data-testid={`edit-company-${c.short_code}`}
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                    {(rows || []).length > 1 && (
                      <button
                        type="button"
                        onClick={() => setDelTarget(c)}
                        title="Delete company"
                        className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                        data-testid={`delete-company-${c.short_code}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                {[["GSTINs", c.stats?.gstin_count], ["Running projects", c.stats?.projects_running], ["Pending approvals", c.stats?.pending_approvals]].map(([l, v]) => (
                  <div key={l} className="bg-slate-50/90 border border-slate-100 rounded-xl p-2.5"><div className="text-lg font-semibold num text-slate-800">{v ?? 0}</div><div className="text-[10.5px] text-slate-500">{l}</div></div>
                ))}
              </div>
              <div
                className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1.5">
                  {["primary", "surface", "canvas", "accent"].map((k) => (
                    <span
                      key={k}
                      className="w-4 h-4 rounded-full border border-black/10"
                      style={{ background: c.theme?.[k] || PRESETS[c.theme?.preset]?.[k] || "#ccc" }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={c.theme?.preset || "nordic-slate"}
                    onChange={(e) => changeCardTheme(c, e.target.value)}
                    data-testid={`launchpad-theme-select-${c.short_code}`}
                    className="h-7 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11.5px] font-medium text-slate-700 hover:bg-white focus:outline-none"
                  >
                    {Object.entries(PRESETS).map(([k, p]) => (
                      <option key={k} value={k}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        ))}
        {user.is_super && (
          <button onClick={() => nav("/companies/new")} className="border-2 border-dashed border-slate-300 rounded-2xl flex flex-col items-center justify-center min-h-[220px] text-slate-600 hover:bg-white transition-colors" data-testid="create-company-card">
            <Plus className="w-7 h-7" /><span className="mt-2 font-medium">Create New Company</span><span className="text-[11px] text-slate-500">4-step wizard with soothing themes</span>
          </button>
        )}
        {rows && !rows.length && !user.is_super && <div className="text-slate-500 col-span-3 text-center py-10"><Building2 className="w-6 h-6 inline" /> No company access assigned. Contact your administrator.</div>}
      </div>

      <Dialog open={!!delTarget} onOpenChange={(o) => !o && setDelTarget(null)}>
        <DialogContent className="bg-white max-w-md" data-testid="delete-company-dialog">
          <DialogHeader>
            <DialogTitle>Delete Company — {delTarget?.name}</DialogTitle>
          </DialogHeader>
          <p className="text-[13px] text-slate-600">
            Are you sure you want to permanently delete <b>{delTarget?.name}</b> ({delTarget?.short_code}) and all its associated sample/company records?
          </p>
          <DialogFooter>
            <Btn variant="outline" onClick={() => setDelTarget(null)}>Cancel</Btn>
            <Btn variant="danger" onClick={confirmDelete} disabled={delBusy} data-testid="confirm-delete-company">
              {delBusy ? "Deleting…" : "Delete Company"}
            </Btn>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
