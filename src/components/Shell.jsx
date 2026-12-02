import React, { useEffect, useState } from "react";
import { NavLink, useNavigate, Outlet, Navigate } from "react-router-dom";
import * as Icons from "lucide-react";
import { useApp } from "@/context/AppContext";
import { MODULES } from "@/config/registers";
import { PRESETS } from "@/lib/fmt";
import { api, errMsg } from "@/lib/api";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import CoPilot from "@/components/CoPilot";

const MODULE_GROUPS = [
  { label: "Tenders & Execution", keys: ["M1", "M2", "M6", "M7", "M10", "M11"] },
  { label: "Procurement & Finance", keys: ["M4", "M5", "M8", "M9", "M12"] },
  { label: "People & Governance", keys: ["M3", "M13", "M14", "M15"] },
];

export default function Shell() {
  const { user, company, cid, can, logout, selectCompany, updateCompanyTheme, loading } = useApp();
  const nav = useNavigate();
  const [companies, setCompanies] = useState([]);
  const [counts, setCounts] = useState({ approvals: 0, alerts: 0 });
  const [q, setQ] = useState("");
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (user) api.get("/companies").then((r) => setCompanies(r.data));
  }, [user, company?.theme?.preset]);

  useEffect(() => {
    if (!cid) return;
    const f = () =>
      Promise.all([
        api.get(`/c/${cid}/approvals`, { params: { mine: true } }),
        api.get(`/c/${cid}/alerts`),
      ])
        .then(([a, b]) => setCounts({ approvals: a.data.length, alerts: b.data.length }))
        .catch(() => {});
    f();
    const t = setInterval(f, 60000);
    return () => clearInterval(t);
  }, [cid]);

  if (loading) return <div className="p-10 text-center text-slate-500">Loading workspace…</div>;
  if (!user) return <Navigate to="/login" />;
  if (user.role_names?.includes("Client") && !user.is_super) return <Navigate to="/portal" />;
  if (!company) return <Navigate to="/launchpad" />;

  const activePresetKey = company.theme?.preset || "nordic-slate";
  const activePreset = PRESETS[activePresetKey] || PRESETS["nordic-slate"];

  const handleSelectTheme = async (key) => {
    try {
      await updateCompanyTheme({ preset: key }, company.id);
      toast.success(`Theme updated to ${PRESETS[key]?.name || key}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const Item = ({ to, icon, label, testid, badgeCount }) => {
    const I = Icons[icon] || Icons.Circle;
    return (
      <NavLink
        to={to}
        end={to === "/admin"}
        data-testid={testid}
        className={({ isActive }) =>
          `nav-item flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium ${
            isActive ? "active" : ""
          }`
        }
      >
        <I className="w-4 h-4 shrink-0 opacity-85" />
        {!collapsed && <span className="truncate flex-1">{label}</span>}
        {!collapsed && badgeCount > 0 && (
          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-white/15 text-white num">
            {badgeCount}
          </span>
        )}
      </NavLink>
    );
  };

  const SectionLabel = ({ children }) =>
    collapsed ? (
      <div className="my-2 border-t border-white/10" />
    ) : (
      <div className="px-3 pt-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
        {children}
      </div>
    );

  return (
    <div className="flex h-screen overflow-hidden">
      <aside
        className={`erp-sidebar ${
          collapsed ? "w-[66px]" : "w-[252px]"
        } shrink-0 flex flex-col transition-all duration-200 select-none`}
        data-testid="sidebar"
      >
        <div className="h-14 flex items-center gap-2.5 px-3.5 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg accent-btn flex items-center justify-center font-bold text-[11px] shadow-xs shrink-0">
            {company.short_code?.slice(0, 2)}
          </div>
          {!collapsed && (
            <div className="leading-tight min-w-0 flex-1">
              <div className="font-heading font-semibold text-[13px] truncate tracking-tight">
                {company.short_code} EPC Workspace
              </div>
              <div className="text-[10.5px] text-white/60 truncate">{company.name}</div>
            </div>
          )}
          <button
            className="ml-auto p-1 rounded-md text-white/65 hover:text-white hover:bg-white/10 transition-colors"
            onClick={() => setCollapsed(!collapsed)}
            data-testid="sidebar-collapse"
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
          >
            <Icons.PanelLeft className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto scroll-thin px-2.5 py-3 space-y-0.5">
          <SectionLabel>Overview & Hub</SectionLabel>
          <Item to="/dashboard" icon="Gauge" label="Project KPI Dashboard" testid="nav-dashboard" />
          <Item
            to="/workspace-hub"
            icon="MailCheck"
            label="Gmail & Workspace Hub"
            testid="nav-workspace-hub"
          />

          {MODULE_GROUPS.map((grp) => {
            const groupMods = grp.keys
              .map((k) => MODULES.find((m) => m.key === k))
              .filter((m) => m && can(m.key));
            if (!groupMods.length) return null;
            return (
              <React.Fragment key={grp.label}>
                <SectionLabel>{grp.label}</SectionLabel>
                {groupMods.map((m) => (
                  <Item
                    key={m.key}
                    to={m.path || `/m/${m.key}`}
                    icon={m.icon}
                    label={m.title}
                    testid={`nav-${m.key}`}
                  />
                ))}
              </React.Fragment>
            );
          })}

          <SectionLabel>Studio & Administration</SectionLabel>
          <Item
            to="/admin/mailbox"
            icon="Mailbox"
            label="My & Vendor Mailboxes"
            testid="nav-mailbox"
          />
          {(user.is_super || can("ADMIN", "edit") || can("M14", "view")) && (
            <Item
              to="/admin/templates"
              icon="FileCode2"
              label="Template Studio"
              testid="nav-templates"
            />
          )}
          {(user.is_super || can("ADMIN", "edit")) && (
            <Item
              to="/admin"
              icon="Settings"
              label="Admin & Permissions"
              testid="nav-admin"
            />
          )}
          {user.is_super && (
            <Item
              to="/admin/rollback"
              icon="Undo2"
              label="Rollback (24h)"
              testid="nav-rollback"
            />
          )}
          {(user.is_super || user.role_names?.includes("Director")) && (
            <Item to="/mis" icon="BarChart3" label="Group MIS" testid="nav-mis" />
          )}
          <Item
            to="/mobile"
            icon="Smartphone"
            label="Site Mobile App"
            testid="nav-mobile"
          />
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 erp-topbar border-b border-slate-200/80 flex items-center gap-3 px-5 shrink-0">
          <div className="accent-bar w-1 h-6 rounded-full" />
          <DropdownMenu>
            <DropdownMenuTrigger
              className="flex items-center gap-2 text-[13px] font-semibold text-slate-800 hover:bg-slate-100/80 rounded-lg px-2.5 py-1.5 transition-colors"
              data-testid="company-switcher"
            >
              <span
                className="w-3 h-3 rounded-full ring-2 ring-black/5"
                style={{ background: company.theme?.primary }}
              />
              <span className="truncate max-w-[240px]">{company.name}</span>
              <Icons.ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white w-80 p-1.5 rounded-xl shadow-lg border-slate-200">
              <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-slate-400">
                Switch Active Company
              </DropdownMenuLabel>
              {companies.map((c) => (
                <DropdownMenuItem
                  key={c.id}
                  onClick={() => {
                    selectCompany(c);
                    nav("/dashboard");
                  }}
                  className="rounded-lg py-2 cursor-pointer"
                  data-testid={`switch-company-${c.short_code}`}
                >
                  <span
                    className="w-3 h-3 rounded-full mr-2.5 shrink-0"
                    style={{ background: c.theme?.primary }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-[12.5px] truncate">{c.name}</div>
                    <div className="text-[10.5px] text-slate-400">
                      {c.short_code} · Theme: {PRESETS[c.theme?.preset]?.name || c.theme?.preset || "Custom"}
                    </div>
                  </div>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => nav("/launchpad")}
                className="rounded-lg text-[12.5px] cursor-pointer"
              >
                <Icons.LayoutGrid className="w-3.5 h-3.5 mr-2 text-slate-500" />
                Open Company Launchpad
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              nav(`/tenders?q=${encodeURIComponent(q)}`);
            }}
            className="relative hidden md:block ml-1"
          >
            <Icons.Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search Tender ID or work…"
              className="h-8 w-64 pl-8 pr-3 text-[12.5px] border border-slate-200/90 rounded-lg bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 transition-all"
              data-testid="global-search"
            />
          </form>

          <div className="flex-1" />

          {/* Soothing Theme Switcher for any company */}
          <DropdownMenu>
            <DropdownMenuTrigger
              className="inline-flex items-center gap-2 h-8 px-3 rounded-lg border border-slate-200/90 bg-white/90 hover:bg-slate-50 text-[12px] font-medium text-slate-700 transition-all"
              data-testid="topbar-theme-switcher"
              title="Select soothing visual theme for this company"
            >
              <Icons.Palette className="w-3.5 h-3.5 text-slate-500" />
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/10"
                style={{ background: company.theme?.primary || activePreset.primary }}
              />
              <span className="hidden sm:inline">{activePreset?.name || "Soothing Theme"}</span>
              <Icons.ChevronDown className="w-3 h-3 text-slate-400" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="bg-white w-80 p-2 rounded-xl shadow-lg border-slate-200"
              data-testid="topbar-theme-menu"
            >
              <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-slate-400 px-2 py-1">
                Soothing Theme · {company.short_code}
              </DropdownMenuLabel>
              <div className="grid grid-cols-1 gap-1 mt-1">
                {Object.entries(PRESETS).map(([k, p]) => {
                  const isCurrent = activePresetKey === k;
                  return (
                    <DropdownMenuItem
                      key={k}
                      onClick={() => handleSelectTheme(k)}
                      data-testid={`topbar-theme-option-${k}`}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer ${
                        isCurrent ? "bg-slate-100/90 font-semibold" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center -space-x-1 shrink-0">
                          <span
                            className="w-4 h-4 rounded-full border border-white shadow-2xs"
                            style={{ background: p.primary }}
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-white shadow-2xs"
                            style={{ background: p.canvas }}
                          />
                          <span
                            className="w-4 h-4 rounded-full border border-white shadow-2xs"
                            style={{ background: p.accent }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12.5px] text-slate-800 truncate">{p.name}</div>
                          <div className="text-[10.5px] text-slate-500 truncate">{p.subtitle}</div>
                        </div>
                      </div>
                      {isCurrent && <Icons.Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </DropdownMenuItem>
                  );
                })}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            onClick={() => nav("/m/M13?tab=_approvals")}
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100/80 transition-colors"
            title="My approvals"
            data-testid="topbar-approvals"
          >
            <Icons.CheckSquare className="w-4 h-4" />
            {counts.approvals > 0 && (
              <span className="absolute top-0.5 right-0.5 accent-btn text-[9px] font-semibold rounded-full px-1.5 leading-4 num">
                {counts.approvals}
              </span>
            )}
          </button>
          <button
            onClick={() => nav("/m/M15?tab=_alerts")}
            className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100/80 transition-colors"
            title="Alerts"
            data-testid="topbar-alerts"
          >
            <Icons.Bell className="w-4 h-4" />
            {counts.alerts > 0 && (
              <span className="absolute top-0.5 right-0.5 bg-rose-600 text-white text-[9px] font-semibold rounded-full px-1.5 leading-4 num">
                {counts.alerts}
              </span>
            )}
          </button>
          <button
            onClick={() => nav("/m/M13?tab=_calendar")}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100/80 transition-colors"
            title="Calendar"
            data-testid="topbar-calendar"
          >
            <Icons.CalendarDays className="w-4 h-4" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              className="flex items-center gap-2 text-[12px] hover:bg-slate-100/80 rounded-lg px-2 py-1 transition-colors"
              data-testid="user-menu"
            >
              <span className="w-7 h-7 rounded-full brand-btn flex items-center justify-center text-[11px] font-semibold">
                {user.name?.[0]}
              </span>
              <span className="hidden lg:block text-left leading-tight">
                <span className="block font-medium text-slate-800">{user.name}</span>
                <span className="block text-slate-500 text-[10px]">
                  {user.role_names?.join(", ")}
                </span>
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white rounded-xl shadow-lg border-slate-200" align="end">
              <DropdownMenuItem onClick={() => nav("/m/M13?tab=tasks")}>
                My tasks
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => nav("/m/M3?tab=payslips")}>
                My payslips
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} data-testid="logout-btn">
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex-1 overflow-y-auto erp-content p-5 md:p-6 scroll-thin">
          <Outlet />
        </main>
      </div>
      <CoPilot />
    </div>
  );
}
