import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, safeStorage } from "@/lib/api";
import { applyTheme, PRESETS } from "@/lib/fmt";

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    const tok = safeStorage.getItem("erp_token");
    const loggedOut = safeStorage.getItem("erp_logged_out") === "1";
    if (!tok && loggedOut) {
      setLoading(false);
      return;
    }
    try {
      const me = (await api.get("/auth/me", { timeout: 8000 })).data;
      setUser(me);
      const cid = safeStorage.getItem("erp_company") || "c_jkee";
      if (cid) {
        try {
          const c = (await api.get(`/companies/${cid}`, { timeout: 8000 })).data;
          setCompany(c);
          safeStorage.setItem("erp_company", c.id);
          applyTheme(c.theme);
        } catch {
          safeStorage.removeItem("erp_company");
        }
      }
    } catch {
      safeStorage.removeItem("erp_token");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = async (email, password) => {
    const r = (await api.post("/auth/login", { email, password })).data;
    safeStorage.removeItem("erp_logged_out");
    safeStorage.setItem("erp_token", r.token);
    setUser(r.user);
    return r.user;
  };
  const logout = () => {
    safeStorage.removeItem("erp_token");
    safeStorage.removeItem("erp_company");
    safeStorage.setItem("erp_logged_out", "1");
    setUser(null);
    setCompany(null);
    applyTheme(null);
  };
  const selectCompany = async (c) => {
    safeStorage.setItem("erp_company", c.id);
    const full = (await api.get(`/companies/${c.id}`)).data;
    setCompany(full);
    applyTheme(full.theme);
  };
  const refreshCompany = async () => {
    if (!company) return;
    const full = (await api.get(`/companies/${company.id}`)).data;
    setCompany(full); applyTheme(full.theme);
  };
  const updateCompanyTheme = async (themeInput, targetCid) => {
    const id = targetCid || company?.id;
    if (!id) {
      applyTheme(themeInput);
      return null;
    }
    const presetKey = typeof themeInput === "string" ? themeInput : themeInput?.preset;
    const payload =
      typeof themeInput === "string"
        ? { preset: presetKey, ...(PRESETS[presetKey] || {}) }
        : { ...(presetKey && PRESETS[presetKey] ? PRESETS[presetKey] : {}), ...themeInput };
    applyTheme(payload);
    const updated = (await api.post(`/companies/${id}/theme`, payload)).data;
    if (!targetCid || targetCid === company?.id) {
      setCompany(updated);
    }
    return updated;
  };
  const level = (m) => (user?.is_super ? "admin" : user?.modules?.[m] || "none");
  const can = (m, lv = "view") => {
    const L = { none: 0, view: 1, edit: 2, approve: 3, admin: 4 };
    return L[level(m)] >= L[lv];
  };
  const hasRole = (r) => user?.is_super || user?.acting_roles?.includes(r);

  return (
    <Ctx.Provider value={{ user, company, cid: company?.id, loading, login, logout, selectCompany, refreshCompany, updateCompanyTheme, can, level, hasRole, setUser }}>
      {children}
    </Ctx.Provider>
  );
}

