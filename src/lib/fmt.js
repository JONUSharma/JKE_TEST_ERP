export const inr = (v, dec = 0) => {
  if (v === "••••") return v;
  if (v === null || v === undefined || v === "" || isNaN(Number(v))) return "-";
  return "₹ " + Number(v).toLocaleString("en-IN", { maximumFractionDigits: dec, minimumFractionDigits: dec });
};
export const numf = (v, dec = 2) => (v === "••••" ? v : v === null || v === undefined || v === "" ? "-" : Number(v).toLocaleString("en-IN", { maximumFractionDigits: dec }));
export const dmy = (d) => {
  if (!d || typeof d !== "string" || d.length < 10) return d || "-";
  return `${d.slice(8, 10)}-${d.slice(5, 7)}-${d.slice(0, 4)}`;
};
export const today = () => new Date().toISOString().slice(0, 10);
export const crore = (v) => (v ? `₹ ${(Number(v) / 1e7).toFixed(2)} Cr` : "₹ 0");

export const PRESETS = {
  "nordic-slate": {
    key: "nordic-slate",
    name: "Nordic Slate",
    subtitle: "Calm mineral slate & soft sky",
    primary: "#1E293B",
    surface: "#F1F5F9",
    canvas: "#F8FAFC",
    card: "#FFFFFF",
    accent: "#2563EB",
    text: "#0F172A",
    muted: "#64748B",
    border: "#E2E8F0",
  },
  "sage-sanctuary": {
    key: "sage-sanctuary",
    name: "Sage Sanctuary",
    subtitle: "Biophilic forest sage & warm oat",
    primary: "#1F3A33",
    surface: "#EDF3F0",
    canvas: "#F6F9F7",
    card: "#FFFFFF",
    accent: "#0D9488",
    text: "#132A24",
    muted: "#526D65",
    border: "#DCE7E2",
  },
  "warm-sandstone": {
    key: "warm-sandstone",
    name: "Warm Sandstone",
    subtitle: "Low-glare parchment & clay",
    primary: "#2C2523",
    surface: "#F3EFEA",
    canvas: "#FAF8F5",
    card: "#FFFFFF",
    accent: "#C25E3E",
    text: "#231D1B",
    muted: "#6E625D",
    border: "#E6E0D8",
  },
  "coastal-mist": {
    key: "coastal-mist",
    name: "Coastal Mist",
    subtitle: "Serene fjord blue & cool mist",
    primary: "#16324F",
    surface: "#EBF2F7",
    canvas: "#F5F9FC",
    card: "#FFFFFF",
    accent: "#0284C7",
    text: "#0F2537",
    muted: "#546E85",
    border: "#DCE7F0",
  },
  "lavender-dusk": {
    key: "lavender-dusk",
    name: "Cashmere Dusk",
    subtitle: "Soft twilight plum & warm stone",
    primary: "#2B263B",
    surface: "#F1EFF7",
    canvas: "#F9F8FC",
    card: "#FFFFFF",
    accent: "#6366F1",
    text: "#1E1A2B",
    muted: "#68627A",
    border: "#E4E1EE",
  },
  "alpine-cedar": {
    key: "alpine-cedar",
    name: "Alpine Cedar",
    subtitle: "Earthy pine & morningstone",
    primary: "#1B2E2B",
    surface: "#EBF1EE",
    canvas: "#F6F9F8",
    card: "#FFFFFF",
    accent: "#059669",
    text: "#11221F",
    muted: "#526863",
    border: "#D9E4E0",
  },
  "ocean-instinct": {
    key: "ocean-instinct",
    name: "Classic Royal",
    subtitle: "Architectural navy & warm coral",
    primary: "#1E2A78",
    surface: "#EEF2F8",
    canvas: "#F6F8FB",
    card: "#FFFFFF",
    accent: "#D93843",
    text: "#0F172A",
    muted: "#5B677D",
    border: "#E1E7F0",
  },
  "midnight-velvet": {
    key: "midnight-velvet",
    name: "Midnight Zen",
    subtitle: "Eye-care dark slate & soft cyan",
    primary: "#0B1120",
    surface: "#1E293B",
    canvas: "#0F172A",
    card: "#1E293B",
    accent: "#38BDF8",
    text: "#F1F5F9",
    muted: "#94A3B8",
    border: "#334155",
    isDark: true,
  },
};

const lum = (hex) => {
  const h = (hex || "#000000").replace("#", "");
  if (h.length < 6) return 0;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.substr(i, 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
export const fgFor = (hex) => (contrast(hex, "#FFFFFF") >= 3 ? "#FFFFFF" : "#0B1220");

const toHsl = (hex) => {
  const h = (hex || "#1E293B").replace("#", "");
  if (h.length < 6) return "222 47% 11%";
  let r = parseInt(h.substr(0, 2), 16) / 255, g = parseInt(h.substr(2, 2), 16) / 255, b = parseInt(h.substr(4, 2), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let hh = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    hh = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hh /= 6;
  }
  return `${Math.round(hh * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};

export function applyTheme(theme) {
  const presetBase = (theme?.preset && PRESETS[theme.preset]) || PRESETS["nordic-slate"];
  const t = { ...presetBase, ...(theme || {}) };
  const root = document.documentElement.style;
  const isDark = Boolean(t.isDark || t.preset === "midnight-velvet");
  root.setProperty("--brand-primary", t.primary || presetBase.primary);
  root.setProperty("--brand-surface", t.surface || presetBase.surface);
  root.setProperty("--brand-accent", t.accent || presetBase.accent);
  root.setProperty("--brand-primary-fg", fgFor(t.primary || presetBase.primary));
  root.setProperty("--brand-accent-fg", fgFor(t.accent || presetBase.accent));
  root.setProperty("--app-bg", t.canvas || presetBase.canvas || "#F8FAFC");
  root.setProperty("--card-bg", t.card || presetBase.card || "#FFFFFF");
  root.setProperty("--text-primary", t.text || presetBase.text || "#0F172A");
  root.setProperty("--text-muted", t.muted || presetBase.muted || "#64748B");
  root.setProperty("--border-subtle", t.border || presetBase.border || "#E2E8F0");
  root.setProperty("--primary", toHsl(t.primary || presetBase.primary));
  root.setProperty("--primary-foreground", fgFor(t.primary || presetBase.primary) === "#FFFFFF" ? "0 0% 100%" : "222 47% 8%");
  root.setProperty("--ring", toHsl(t.accent || t.primary || presetBase.primary));
  document.documentElement.classList.toggle("theme-dark", isDark);
}

