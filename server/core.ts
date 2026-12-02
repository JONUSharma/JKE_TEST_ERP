import crypto from "crypto";

export const HEADS = ["Material", "Labour", "Subcontractor", "Equipment", "Overheads"] as const;
export type CostHead = (typeof HEADS)[number];

export const ROLES_SEED: Record<string, { modules: Record<string, string>; masked_fields: string[]; hidden_tabs: string[] }> = {
  "Super Admin": {
    modules: { M1: "admin", M2: "admin", M3: "admin", M4: "admin", M5: "admin", M6: "admin", M7: "admin", M8: "admin", M9: "admin", M10: "admin", M11: "admin", M12: "admin", M13: "admin", M14: "admin", M15: "admin", ADMIN: "admin" },
    masked_fields: [],
    hidden_tabs: [],
  },
  "Director": {
    modules: { M1: "approve", M2: "approve", M3: "approve", M4: "approve", M5: "approve", M6: "approve", M7: "approve", M8: "approve", M9: "approve", M10: "approve", M11: "approve", M12: "view", M13: "approve", M14: "view", M15: "view", ADMIN: "view" },
    masked_fields: [],
    hidden_tabs: [],
  },
  "Tendering Head": {
    modules: { M1: "edit", M2: "view", M4: "view", M9: "view", M13: "view", M14: "view", M15: "view" },
    masked_fields: ["salary", "basic", "net_pay"],
    hidden_tabs: [],
  },
  "Estimation Engineer": {
    modules: { M1: "edit", M4: "view", M13: "view", M14: "view" },
    masked_fields: ["salary", "basic", "net_pay", "margin_pct", "margin_amt"],
    hidden_tabs: ["maf"],
  },
  "Project Manager": {
    modules: { M1: "view", M2: "approve", M3: "approve", M4: "approve", M5: "approve", M6: "approve", M7: "approve", M8: "approve", M9: "view", M10: "edit", M11: "edit", M13: "edit", M14: "view", M15: "view" },
    masked_fields: ["salary", "basic", "net_pay"],
    hidden_tabs: [],
  },
  "Site Engineer": {
    modules: { M2: "view", M3: "edit", M4: "edit", M5: "edit", M6: "edit", M7: "approve", M10: "edit", M13: "edit" },
    masked_fields: ["salary", "basic", "net_pay", "rate", "std_rate", "last_po_rate", "total", "subtotal", "margin_pct"],
    hidden_tabs: ["payroll_runs", "payslips", "costings"],
  },
  "Procurement Head": {
    modules: { M1: "view", M2: "view", M4: "approve", M5: "edit", M7: "view", M13: "edit", M14: "view", M15: "view" },
    masked_fields: ["salary", "basic", "net_pay"],
    hidden_tabs: [],
  },
  "Store Keeper": {
    modules: { M4: "edit", M5: "edit", M13: "view" },
    masked_fields: ["salary", "basic", "net_pay", "rate", "std_rate", "last_po_rate", "total", "subtotal"],
    hidden_tabs: ["quotes", "pos", "vendor_advances"],
  },
  "HR Manager": {
    modules: { M3: "admin", M10: "edit", M13: "edit", M14: "view", M15: "view" },
    masked_fields: [],
    hidden_tabs: [],
  },
  "Accounts Head": {
    modules: { M1: "view", M2: "view", M3: "approve", M4: "approve", M5: "view", M7: "approve", M8: "approve", M9: "edit", M11: "edit", M12: "edit", M13: "edit", M14: "view", M15: "view" },
    masked_fields: [],
    hidden_tabs: [],
  },
  "Accountant": {
    modules: { M3: "view", M4: "view", M7: "edit", M8: "edit", M9: "edit", M12: "edit", M13: "view", M14: "view" },
    masked_fields: ["salary", "basic"],
    hidden_tabs: ["payroll_runs"],
  },
  "Safety Officer": {
    modules: { M2: "view", M3: "view", M5: "view", M6: "view", M10: "edit", M13: "edit" },
    masked_fields: ["salary", "basic", "net_pay", "rate", "total"],
    hidden_tabs: ["contracts", "disputes"],
  },
  "Auditor": {
    modules: { M1: "view", M2: "view", M3: "view", M4: "view", M5: "view", M6: "view", M7: "view", M8: "view", M9: "view", M10: "view", M11: "view", M12: "view", M13: "view", M14: "view", M15: "view", ADMIN: "view" },
    masked_fields: [],
    hidden_tabs: [],
  },
  "Client": {
    modules: { M11: "view" },
    masked_fields: ["salary", "basic", "rate", "cost", "budget"],
    hidden_tabs: [],
  },
  "Subcontractor": {
    modules: { M2: "view", M6: "edit", M7: "edit" },
    masked_fields: ["salary", "basic", "net_pay", "margin_pct", "margin_amt", "budget"],
    hidden_tabs: ["payroll_runs", "payslips", "costings"],
  },
};

export const INDIAN_STATES = [
  { code: "JK", gst_code: "01", name: "Jammu & Kashmir" },
  { code: "HP", gst_code: "02", name: "Himachal Pradesh" },
  { code: "PB", gst_code: "03", name: "Punjab" },
  { code: "CH", gst_code: "04", name: "Chandigarh" },
  { code: "UT", gst_code: "05", name: "Uttarakhand" },
  { code: "UK", gst_code: "05", name: "Uttarakhand (UK)" },
  { code: "HR", gst_code: "06", name: "Haryana" },
  { code: "DL", gst_code: "07", name: "Delhi" },
  { code: "RJ", gst_code: "08", name: "Rajasthan" },
  { code: "UP", gst_code: "09", name: "Uttar Pradesh" },
  { code: "BR", gst_code: "10", name: "Bihar" },
  { code: "SK", gst_code: "11", name: "Sikkim" },
  { code: "AR", gst_code: "12", name: "Arunachal Pradesh" },
  { code: "AS", gst_code: "18", name: "Assam" },
  { code: "WB", gst_code: "19", name: "West Bengal" },
  { code: "JH", gst_code: "20", name: "Jharkhand" },
  { code: "OD", gst_code: "21", name: "Odisha" },
  { code: "CG", gst_code: "22", name: "Chhattisgarh" },
  { code: "MP", gst_code: "23", name: "Madhya Pradesh" },
  { code: "GJ", gst_code: "24", name: "Gujarat" },
  { code: "MH", gst_code: "27", name: "Maharashtra" },
  { code: "KA", gst_code: "29", name: "Karnataka" },
  { code: "GA", gst_code: "30", name: "Goa" },
  { code: "KL", gst_code: "32", name: "Kerala" },
  { code: "TN", gst_code: "33", name: "Tamil Nadu" },
  { code: "TS", gst_code: "36", name: "Telangana" },
  { code: "AP", gst_code: "37", name: "Andhra Pradesh" },
  { code: "LA", gst_code: "38", name: "Ladakh" },
] as const;


export const REGISTER_CONFIG: Record<string, { module: string; prefix: string | null; approvalLevels: string[] | "PO" | null }> = {
  // M1
  tenders: { module: "M1", prefix: null, approvalLevels: null },
  costings: { module: "M1", prefix: null, approvalLevels: ["Director"] },
  maf: { module: "M1", prefix: null, approvalLevels: null },
  corrigenda: { module: "M1", prefix: null, approvalLevels: null },
  // M2
  projects: { module: "M2", prefix: null, approvalLevels: null },
  sites: { module: "M2", prefix: null, approvalLevels: null },
  wbs: { module: "M2", prefix: null, approvalLevels: null },
  change_orders: { module: "M2", prefix: "CO", approvalLevels: ["Project Manager", "Director"] },
  hindrances: { module: "M2", prefix: null, approvalLevels: null },
  // M3
  employees: { module: "M3", prefix: "EMP", approvalLevels: null },
  attendance: { module: "M3", prefix: null, approvalLevels: null },
  payroll_runs: { module: "M3", prefix: "PR", approvalLevels: ["HR Manager", "Accounts Head"] },
  payslips: { module: "M3", prefix: null, approvalLevels: null },
  claims: { module: "M3", prefix: "CLM", approvalLevels: ["Project Manager", "Accounts Head"] },
  advances: { module: "M3", prefix: "ADV", approvalLevels: ["Accounts Head"] },
  petty_cash: { module: "M3", prefix: null, approvalLevels: null },
  hr_letters: { module: "M3", prefix: "HRL", approvalLevels: null },
  trainings: { module: "M3", prefix: null, approvalLevels: null },
  min_wages: { module: "M3", prefix: null, approvalLevels: null },
  // M4
  products: { module: "M4", prefix: null, approvalLevels: null },
  vendors: { module: "M4", prefix: "VEN", approvalLevels: null },
  requisitions: { module: "M4", prefix: "MR", approvalLevels: ["Project Manager"] },
  rfqs: { module: "M4", prefix: "RFQ", approvalLevels: null },
  quotes: { module: "M4", prefix: null, approvalLevels: null },
  pos: { module: "M4", prefix: "PO", approvalLevels: "PO" },
  grns: { module: "M4", prefix: "GRN", approvalLevels: null },
  vendor_advances: { module: "M4", prefix: "VA", approvalLevels: ["Accounts Head"] },
  // M5
  stock_ledger: { module: "M5", prefix: null, approvalLevels: null },
  stock_transfers: { module: "M5", prefix: "ST", approvalLevels: ["Project Manager"] },
  free_issue: { module: "M5", prefix: null, approvalLevels: null },
  equipment: { module: "M5", prefix: null, approvalLevels: null },
  equipment_usage: { module: "M5", prefix: null, approvalLevels: null },
  vehicles: { module: "M5", prefix: null, approvalLevels: null },
  trips: { module: "M5", prefix: null, approvalLevels: null },
  insurance: { module: "M5", prefix: null, approvalLevels: null },
  // M6
  dprs: { module: "M6", prefix: "DPR", approvalLevels: ["Project Manager"] },
  drawings: { module: "M6", prefix: null, approvalLevels: null },
  rfis: { module: "M6", prefix: "RFI", approvalLevels: null },
  // M7
  subcontractors: { module: "M7", prefix: null, approvalLevels: null },
  work_orders: { module: "M7", prefix: "WO", approvalLevels: ["Project Manager"] },
  sub_dprs: { module: "M7", prefix: null, approvalLevels: ["Site Engineer", "Project Manager"] },
  sub_bills: { module: "M7", prefix: "SB", approvalLevels: ["Project Manager", "Accounts Head"] },
  sub_payments: { module: "M7", prefix: null, approvalLevels: null },
  // M8
  ra_bills: { module: "M8", prefix: "RA", approvalLevels: ["Project Manager", "Accounts Head"] },
  invoices: { module: "M8", prefix: "INV", approvalLevels: null },
  receipts: { module: "M8", prefix: "RCT", approvalLevels: null },
  deductions: { module: "M8", prefix: null, approvalLevels: null },
  credit_notes: { module: "M8", prefix: "CN", approvalLevels: null },
  // M9
  bgs: { module: "M9", prefix: null, approvalLevels: null },
  mob_advances: { module: "M9", prefix: null, approvalLevels: null },
  // M10
  checklists: { module: "M10", prefix: null, approvalLevels: null },
  checklist_runs: { module: "M10", prefix: null, approvalLevels: null },
  incidents: { module: "M10", prefix: "INC", approvalLevels: null },
  ncrs: { module: "M10", prefix: "NCR", approvalLevels: null },
  contracts: { module: "M10", prefix: null, approvalLevels: null },
  compliances: { module: "M10", prefix: null, approvalLevels: null },
  disputes: { module: "M10", prefix: null, approvalLevels: null },
  warranties: { module: "M10", prefix: null, approvalLevels: null },
  permits: { module: "M10", prefix: null, approvalLevels: null },
  correspondence: { module: "M10", prefix: "LTR", approvalLevels: null },
  // M12
  tally_mappings: { module: "M12", prefix: null, approvalLevels: null },
  vouchers: { module: "M12", prefix: null, approvalLevels: null },
  // M13
  tasks: { module: "M13", prefix: null, approvalLevels: null },
  documents: { module: "M13", prefix: null, approvalLevels: null },
  vault_docs: { module: "M13", prefix: null, approvalLevels: null },
  // M15
  communications: { module: "M15", prefix: null, approvalLevels: null },
  reminders: { module: "M15", prefix: null, approvalLevels: null },
};

export function uid(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}

export function now(): string {
  return new Date().toISOString();
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function num(v: any, defaultVal = 0): number {
  if (v === null || v === undefined || v === "") return defaultVal;
  const n = Number(v);
  return Number.isFinite(n) ? n : defaultVal;
}

export function fy(dStr?: string | null): string {
  const dt = dStr && dStr.length >= 10 ? new Date(dStr.slice(0, 10)) : new Date();
  const y = dt.getFullYear();
  const m = dt.getMonth() + 1;
  const startYear = m >= 4 ? y : y - 1;
  return `${String(startYear).slice(-2)}${String(startYear + 1).slice(-2)}`;
}

export function formatInr(v: any): string {
  const n = num(v, 0);
  const neg = n < 0;
  const abs = Math.abs(n);
  const [wholeStr, dec] = abs.toFixed(2).split(".");
  let whole = wholeStr;
  if (whole.length > 3) {
    let head = whole.slice(0, -3);
    const tail = whole.slice(-3);
    const parts: string[] = [];
    while (head.length > 2) {
      parts.unshift(head.slice(-2));
      head = head.slice(0, -2);
    }
    if (head) parts.unshift(head);
    whole = parts.join(",") + "," + tail;
  }
  return `${neg ? "-" : ""}Rs ${whole}.${dec}`;
}

export function maskData<T>(obj: T, maskedFields: string[]): T {
  if (!maskedFields || maskedFields.length === 0) return obj;
  const set = new Set(maskedFields);
  const walk = (x: any): any => {
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === "object") {
      const out: Record<string, any> = {};
      for (const [k, v] of Object.entries(x)) {
        out[k] = set.has(k) && v !== null && v !== undefined && v !== "" ? "••••" : walk(v);
      }
      return out;
    }
    return x;
  };
  return walk(obj);
}

/**
 * Pure 5-Cost-Head + Margin Pre-Costing Calculator.
 * Heads: Material, Labour, Subcontractor, Equipment, Overheads + Margin %
 */
export interface PreCostingItemInput {
  id?: string;
  code?: string;
  desc?: string;
  uom?: string;
  qty?: number;
  est_rate?: number;
  locked_rate?: number;
  locked_vendor_id?: string | null;
  material?: number;
  labour?: number;
  subcontractor?: number;
  equipment?: number;
  overheads?: number;
  margin_pct?: number;
}

export interface PreCostingResult {
  items: Array<
    PreCostingItemInput & {
      material: number;
      labour: number;
      subcontractor: number;
      equipment: number;
      overheads: number;
      unit_cost: number;
      cost: number;
      margin_pct: number;
      bid_rate: number;
      sell: number;
    }
  >;
  head_totals: Record<CostHead, number>;
  total_cost: number;
  margin_amt: number;
  bid_value: number;
  margin_pct_effective: number;
}

export function computePreCosting(
  rawItems: PreCostingItemInput[],
  defaultMarginPct = 10,
  defaultSubHeadsPct?: { labour_pct?: number; subcontractor_pct?: number; equipment_pct?: number; overheads_pct?: number }
): PreCostingResult {
  const head_totals: Record<CostHead, number> = {
    Material: 0,
    Labour: 0,
    Subcontractor: 0,
    Equipment: 0,
    Overheads: 0,
  };

  let totalSell = 0;

  const items = (rawItems || []).map((it) => {
    const qty = num(it.qty, 0);
    const baseMat = it.material !== undefined && it.material !== null
      ? num(it.material)
      : num(it.locked_rate) || num(it.est_rate);

    const labour = it.labour !== undefined && it.labour !== null
      ? num(it.labour)
      : defaultSubHeadsPct?.labour_pct !== undefined
      ? Math.round(baseMat * (num(defaultSubHeadsPct.labour_pct) / 100) * 100) / 100
      : 0;

    const subcontractor = it.subcontractor !== undefined && it.subcontractor !== null
      ? num(it.subcontractor)
      : defaultSubHeadsPct?.subcontractor_pct !== undefined
      ? Math.round(baseMat * (num(defaultSubHeadsPct.subcontractor_pct) / 100) * 100) / 100
      : 0;

    const equipment = it.equipment !== undefined && it.equipment !== null
      ? num(it.equipment)
      : defaultSubHeadsPct?.equipment_pct !== undefined
      ? Math.round(baseMat * (num(defaultSubHeadsPct.equipment_pct) / 100) * 100) / 100
      : 0;

    const overheads = it.overheads !== undefined && it.overheads !== null
      ? num(it.overheads)
      : defaultSubHeadsPct?.overheads_pct !== undefined
      ? Math.round((baseMat + labour + subcontractor + equipment) * (num(defaultSubHeadsPct.overheads_pct) / 100) * 100) / 100
      : 0;

    const mPct = it.margin_pct !== undefined && it.margin_pct !== null ? num(it.margin_pct) : num(defaultMarginPct, 10);

    head_totals.Material += baseMat * qty;
    head_totals.Labour += labour * qty;
    head_totals.Subcontractor += subcontractor * qty;
    head_totals.Equipment += equipment * qty;
    head_totals.Overheads += overheads * qty;

    const unit_cost = Math.round((baseMat + labour + subcontractor + equipment + overheads) * 100) / 100;
    const cost = Math.round(unit_cost * qty * 100) / 100;
    const bid_rate = Math.round(unit_cost * (1 + mPct / 100) * 100) / 100;
    const sell = Math.round(cost * (1 + mPct / 100) * 100) / 100;
    totalSell += sell;

    return {
      ...it,
      material: baseMat,
      labour,
      subcontractor,
      equipment,
      overheads,
      unit_cost,
      cost,
      margin_pct: mPct,
      bid_rate,
      sell,
    };
  });

  for (const h of HEADS) {
    head_totals[h] = Math.round(head_totals[h] * 100) / 100;
  }
  const total_cost = Math.round(Object.values(head_totals).reduce((a, b) => a + b, 0) * 100) / 100;
  const bid_value = Math.round(totalSell * 100) / 100;
  const margin_amt = Math.round((bid_value - total_cost) * 100) / 100;
  const margin_pct_effective = total_cost > 0 ? Math.round(((bid_value - total_cost) * 10000) / total_cost) / 100 : 0;

  return {
    items,
    head_totals,
    total_cost,
    margin_amt,
    bid_value,
    margin_pct_effective,
  };
}

/**
 * Pure helper to combine non-billed DPR items into editable RA Bill lines.
 */
export function combineUnbilledDprs(
  dprs: Array<{ id: string; number?: string; date?: string; items?: Array<{ wbs_id: string; qty: number }> }>,
  wbsList: Array<{ id: string; code?: string; name?: string; uom?: string; qty?: number; rate?: number; done_qty?: number; billed_qty?: number }>,
  previousRaBills: Array<{ id: string; status?: string; lines?: Array<{ wbs_id: string; current_qty: number }> }>
) {
  const wbsMap = new Map(wbsList.map((w) => [w.id, w]));
  const prevByWbs = new Map<string, number>();

  for (const b of previousRaBills || []) {
    if (b.status && !["Draft", "Rejected"].includes(b.status)) {
      for (const ln of b.lines || []) {
        prevByWbs.set(ln.wbs_id, (prevByWbs.get(ln.wbs_id) || 0) + num(ln.current_qty));
      }
    }
  }

  const combined = new Map<
    string,
    {
      wbs_id: string;
      code: string;
      description: string;
      uom: string;
      rate: number;
      wo_qty: number;
      certified_qty: number;
      previous_qty: number;
      current_qty: number;
      dpr_ids: string[];
      dpr_refs: string[];
    }
  >();

  for (const d of dprs || []) {
    for (const it of d.items || []) {
      const q = num(it.qty);
      if (!it.wbs_id || q <= 0) continue;
      const w = wbsMap.get(it.wbs_id) || { id: it.wbs_id, code: "", name: it.wbs_id, uom: "Nos", qty: 0, rate: 0, done_qty: 0 };
      const existing = combined.get(it.wbs_id);
      if (existing) {
        existing.current_qty = Math.round((existing.current_qty + q) * 1000) / 1000;
        if (!existing.dpr_ids.includes(d.id)) existing.dpr_ids.push(d.id);
        if (d.number && !existing.dpr_refs.includes(d.number)) existing.dpr_refs.push(d.number);
      } else {
        combined.set(it.wbs_id, {
          wbs_id: it.wbs_id,
          code: w.code || "",
          description: w.name || "",
          uom: w.uom || "Nos",
          rate: num(w.rate),
          wo_qty: num(w.qty),
          certified_qty: num(w.done_qty),
          previous_qty: prevByWbs.get(it.wbs_id) || 0,
          current_qty: q,
          dpr_ids: [d.id],
          dpr_refs: d.number ? [d.number] : [],
        });
      }
    }
  }

  return Array.from(combined.values()).map((ln) => ({
    ...ln,
    cumulative_qty: Math.round((ln.previous_qty + ln.current_qty) * 1000) / 1000,
    amount: Math.round(ln.current_qty * ln.rate * 100) / 100,
  }));
}

/**
 * Pure RA Bill computation (matching hooks.compute_ra + allowing rate/description overrides when combining DPRs)
 */
export function computeRaBillPure(
  bill: Record<string, any>,
  project: Record<string, any>,
  wbsList: Array<Record<string, any>>,
  otherBills: Array<Record<string, any>>
) {
  const wbsMap = new Map((wbsList || []).map((w) => [w.id, w]));
  const activeBills = (otherBills || []).filter(
    (b) => b.id !== bill.id && !["Draft", "Rejected"].includes(b.status || "")
  );

  const errors: string[] = [];
  let gross = 0;

  const lines = (bill.lines || []).map((ln: Record<string, any>) => {
    const w = wbsMap.get(ln.wbs_id) || {};
    let prev = 0;
    for (const b of activeBills) {
      for (const x of b.lines || []) {
        if (x.wbs_id === ln.wbs_id) prev += num(x.current_qty);
      }
    }
    const cur = num(ln.current_qty);
    const rate = ln.rate !== undefined && ln.rate !== null && ln.rate !== "" ? num(ln.rate) : num(w.rate);
    const wo_qty = num(w.qty, cur + prev);
    const certified_qty = Math.max(num(w.done_qty), prev + cur);
    const cumulative_qty = Math.round((prev + cur) * 1000) / 1000;
    const amount = Math.round(cur * rate * 100) / 100;

    if (num(w.done_qty) > 0 && prev + cur > num(w.done_qty) + 1e-6 && !bill.allow_override) {
      errors.push(`${w.code || ""} ${w.name || ""}: cumulative ${prev + cur} exceeds certified (DPR-approved) qty ${num(w.done_qty)}`);
    }
    if (num(w.qty) > 0 && prev + cur > num(w.qty) + 1e-6 && !bill.allow_override) {
      errors.push(`${w.code || ""} ${w.name || ""}: cumulative ${prev + cur} exceeds WO qty ${num(w.qty)}`);
    }

    gross += amount;
    return {
      ...ln,
      description: ln.description || w.name || "",
      uom: ln.uom || w.uom || "Nos",
      rate,
      wo_qty,
      certified_qty,
      previous_qty: prev,
      current_qty: cur,
      cumulative_qty,
      amount,
    };
  });

  gross = Math.round(gross * 100) / 100;
  const escalation = Math.round((gross * num(bill.escalation_pct)) / 100 * 100) / 100;
  const billed_before = activeBills.reduce((s, b) => s + num(b.gross), 0);
  const wo_value = num(project?.contract_value);
  if (wo_value && billed_before + gross > wo_value + 1 && !bill.allow_override) {
    errors.push(`Cumulative billing ${(billed_before + gross).toLocaleString("en-IN")} exceeds WO value ${wo_value.toLocaleString("en-IN")}`);
  }

  const taxable = Math.round((gross + escalation) * 100) / 100;
  const gst = Math.round((taxable * num(bill.gst_pct, 18)) / 100 * 100) / 100;
  const retention_amt = Math.round((gross * num(bill.retention_pct)) / 100 * 100) / 100;
  const mob_recovery_amt = Math.round((gross * num(bill.mob_recovery_pct)) / 100 * 100) / 100;
  const tds_amt = Math.round((gross * num(bill.tds_pct)) / 100 * 100) / 100;
  const gst_tds_amt = Math.round((gross * num(bill.gst_tds_pct)) / 100 * 100) / 100;
  const labour_cess_amt = Math.round((gross * num(bill.labour_cess_pct)) / 100 * 100) / 100;

  const total_deductions =
    Math.round(
      (retention_amt +
        mob_recovery_amt +
        tds_amt +
        gst_tds_amt +
        labour_cess_amt +
        num(bill.other_deductions) +
        num(bill.ld_amount)) *
        100
    ) / 100;

  const invoice_total = Math.round((taxable + gst) * 100) / 100;
  const net_payable = Math.round((invoice_total - total_deductions) * 100) / 100;

  return {
    ...bill,
    lines,
    gross,
    escalation,
    taxable,
    gst,
    invoice_total,
    retention_amt,
    mob_recovery_amt,
    tds_amt,
    gst_tds_amt,
    labour_cess_amt,
    total_deductions,
    net_payable,
    previous_billed: Math.round(billed_before * 100) / 100,
    errors,
  };
}

/**
 * Simple Jinja-style template renderer for Template Studio (`{{ company.name }}`, `{{ rec.total|inr }}`, `{% for it in rec.get('items', []) %}`)
 */
export function renderTemplateString(template: string, context: { company?: any; rec?: any; [k: string]: any }): string {
  if (!template) return "";
  let out = template;

  // Handle simple {% for it in ... %} ... {% endfor %} blocks
  out = out.replace(/\{%\s*for\s+(\w+)\s+in\s+([^%]+?)\s*%\}([\s\S]*?)\{%\s*endfor\s*%\}/g, (_m, itemVar, expr, body) => {
    let arr: any[] = [];
    if (expr.includes("items")) arr = context.rec?.items || [];
    else if (expr.includes("lines")) arr = context.rec?.lines || [];
    if (!Array.isArray(arr)) arr = [];
    return arr
      .map((item) => {
        return body.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_m2: string, token: string) => {
          const [rawPath, filter] = token.split("|").map((s: string) => s.trim());
          let val: any = "";
          if (rawPath.startsWith(`${itemVar}.`)) {
            const prop = rawPath.slice(itemVar.length + 1);
            val = item?.[prop];
          } else {
            val = resolvePath(context, rawPath);
          }
          if (filter === "inr") return formatInr(val);
          return val ?? "";
        });
      })
      .join("");
  });

  // Replace {{ path | filter }}
  out = out.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_m, token) => {
    const [rawPath, filter] = token.split("|").map((s: string) => s.trim());
    const val = resolvePath(context, rawPath);
    if (filter === "inr") return formatInr(val);
    return val ?? "";
  });

  return out;
}

function resolvePath(ctx: any, pathStr: string): any {
  const cleaned = pathStr.replace(/\.get\(['"](\w+)['"](?:,\s*[^)]+)?\)/g, ".$1");
  const parts = cleaned.split(".");
  let cur = ctx;
  for (const p of parts) {
    if (cur == null) return "";
    cur = cur[p];
  }
  return cur ?? "";
}

export const BASIC_PORTAL_ROLES = [
  "Site Engineer",
  "Project Manager",
  "Tendering Head",
  "Estimation Engineer",
  "Procurement Head",
  "Store Keeper",
  "Accounts Head",
  "Accountant",
  "HR Manager",
  "Safety Officer",
  "Auditor",
  "Director",
  "Super Admin",
] as const;

export function deriveRoleFromDesignation(designation = "", explicitRole = ""): string {
  if (explicitRole && explicitRole !== "None" && explicitRole !== "None (No Portal Access)") {
    return explicitRole;
  }
  const d = designation.toLowerCase();
  if (d.includes("super admin")) return "Super Admin";
  if (d.includes("director") || d.includes("managing director") || d === "md") return "Director";
  if (d.includes("project manager") || d.startsWith("pm")) return "Project Manager";
  if (d.includes("tender")) return "Tendering Head";
  if (d.includes("estimat")) return "Estimation Engineer";
  if (d.includes("procure") || d.includes("purchase")) return "Procurement Head";
  if (d.includes("store")) return "Store Keeper";
  if (d.includes("hr") || d.includes("human resource")) return "HR Manager";
  if (d.includes("accounts head") || d.includes("ca ") || d.includes("finance head")) return "Accounts Head";
  if (d.includes("account")) return "Accountant";
  if (d.includes("safety") || d.includes("ehs")) return "Safety Officer";
  if (d.includes("audit")) return "Auditor";
  if (d.includes("site") || d.includes("engineer")) return "Site Engineer";
  return "";
}

/**
 * Enforces that only employees registered in HR with HR-granted role access can access the portal.
 */
export function evaluateHrPortalAccess(
  user: Record<string, any> | null | undefined,
  allEmployees: Record<string, any>[],
  roleNames: string[] = []
): { allowed: boolean; reason?: string; employee?: Record<string, any> } {
  if (!user) {
    return { allowed: false, reason: "Invalid email or password" };
  }
  if (user.locked) {
    return { allowed: false, reason: "Access denied: Portal access has been disabled or revoked by HR." };
  }
  if (user.onboarding_locked) {
    return { allowed: false, reason: "Account locked until HR verifies mandatory onboarding documents." };
  }
  // External client portal users only access /portal read-only views
  if (roleNames.includes("Client") && !user.is_super && roleNames.length === 1) {
    return { allowed: true };
  }
  // Subcontractor portal/mobile users assigned to a project Work Order
  if (roleNames.includes("Subcontractor") && user.subcontractor_id) {
    return { allowed: true };
  }

  const emailLower = (user.email || "").trim().toLowerCase();
  const matchingEmps = allEmployees.filter(
    (e) =>
      (user.employee_id && e.id === user.employee_id) ||
      (e.user_id && e.user_id === user.id) ||
      (emailLower && (e.email || "").trim().toLowerCase() === emailLower)
  );

  if (matchingEmps.length === 0) {
    return {
      allowed: false,
      reason: "Access denied: Only employees added in HR have permission to access the portal. Please contact HR.",
    };
  }

  const activeEmp = matchingEmps.find((e) => e.status !== "Exited") || matchingEmps[0];
  if (activeEmp.status === "Exited") {
    return {
      allowed: false,
      reason: "Access denied: Employee is marked as Exited in HR.",
    };
  }
  if (
    activeEmp.portal_access === "Revoked" ||
    activeEmp.portal_access === false ||
    activeEmp.portal_role === "None" ||
    activeEmp.portal_role === "None (No Portal Access)"
  ) {
    return {
      allowed: false,
      reason: "Access denied: HR has not granted portal role access to this employee.",
    };
  }
  if (activeEmp.docs_verified === false || String(activeEmp.onboarding_stage || "").includes("Pending")) {
    return {
      allowed: false,
      reason: "Account locked until HR verifies mandatory onboarding documents.",
    };
  }
  if ((!user.roles || user.roles.length === 0) && !activeEmp.portal_role && !user.is_super) {
    return {
      allowed: false,
      reason: "Access denied: HR has not assigned a basic portal role to this employee.",
    };
  }

  return { allowed: true, employee: activeEmp };
}

export const ATTENDANCE_MODES = ["Geo + Selfie (Both)", "Geo Only", "Selfie Only"] as const;

export function validateAttendanceSubmission(
  attendanceMode: string | undefined | null,
  payload: { gps?: string; photo?: any; method?: string }
): { valid: boolean; error?: string } {
  const mode = attendanceMode || "Geo + Selfie (Both)";
  const hasGps = Boolean(payload.gps && String(payload.gps).trim().length > 2 && payload.gps !== "no-gps");
  const hasSelfie = Boolean(payload.photo && (typeof payload.photo === "string" ? payload.photo.length > 0 : payload.photo.id || payload.photo.data_url));

  if (mode === "Geo + Selfie (Both)") {
    if (!hasGps) return { valid: false, error: "HR requires Geo-location (GPS) for your attendance." };
    if (!hasSelfie) return { valid: false, error: "HR requires a live Selfie photo for your attendance." };
  } else if (mode === "Geo Only") {
    if (!hasGps) return { valid: false, error: "HR requires Geo-location (GPS) for your attendance." };
  } else if (mode === "Selfie Only") {
    if (!hasSelfie) return { valid: false, error: "HR requires a live Selfie photo for your attendance." };
  }
  return { valid: true };
}

export function buildCompanyLetterheadHtml(company: Record<string, any> = {}): string {
  const primary = company?.theme?.primary || "#20309A";
  const accent = company?.theme?.accent || "#BB232B";
  const name = company?.name || "Company Name";
  const shortCode = company?.short_code || "ERP";
  const address = company?.address || "";
  const cin = company?.cin ? `CIN: ${company.cin}` : "";
  const pan = company?.pan ? `PAN: ${company.pan}` : "";
  const tan = company?.tan ? `TAN: ${company.tan}` : "";
  const gstin = Array.isArray(company?.gstins) && company.gstins.length > 0 ? `GSTIN: ${company.gstins[0].gstin} (${company.gstins[0].state})` : "";
  const metaLine = [cin, pan, tan, gstin].filter(Boolean).join("  |  ");

  return `<div class="company-letterhead" style="font-family:Inter,Arial,sans-serif;border-bottom:3px solid ${primary};padding-bottom:14px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center">
  <div style="display:flex;align-items:center;gap:14px">
    <div style="width:48px;height:48px;border-radius:10px;background:${primary};color:#ffffff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;letter-spacing:0.5px;border-bottom:4px solid ${accent}">${shortCode}</div>
    <div>
      <div style="font-size:20px;font-weight:800;color:${primary};letter-spacing:-0.3px;margin:0">${name}</div>
      <div style="font-size:11.5px;color:#334155;margin-top:2px">${address}</div>
      ${metaLine ? `<div style="font-size:10.5px;color:#64748b;margin-top:3px;font-family:monospace">${metaLine}</div>` : ""}
    </div>
  </div>
  <div style="text-align:right;font-size:10.5px;color:#475569">
    <div style="font-weight:700;color:${accent};text-transform:uppercase;letter-spacing:0.8px">Official Letterhead</div>
    <div>State Footprint: ${(company?.states || ["JK"]).join(", ")}</div>
  </div>
</div>`;
}

export function wrapWithCompanyLetterhead(renderedHtml: string, company: Record<string, any> = {}, useLetterhead = true): string {
  if (!useLetterhead) return renderedHtml;
  if (renderedHtml.includes("company-letterhead")) return renderedHtml;
  const lh = buildCompanyLetterheadHtml(company);
  return `<div style="font-family:Inter,Arial,sans-serif;padding:20px;color:#0f172a;background:#ffffff">${lh}${renderedHtml}</div>`;
}

export interface SoothingThemePreset {
  key: string;
  name: string;
  subtitle: string;
  primary: string;
  surface: string;
  canvas: string;
  card: string;
  accent: string;
  text: string;
  muted: string;
  border: string;
  isDark?: boolean;
}

export const SOOTHING_THEMES: Record<string, SoothingThemePreset> = {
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

export interface ProjectKpiSummary {
  id: string;
  code: string;
  name: string;
  client: string;
  state: string;
  status: string;
  contract_value: number;
  billed_value: number;
  billed_pct: number;
  unbilled_value: number;
  physical_pct: number;
  budget_total: number;
  actual_total: number;
  budget_remaining: number;
  budget_utilization_pct: number;
  budget_variance_pct: number;
  cpi: number;
  budget_status: "Healthy" | "Watch" | "Overrun Risk";
  head_breakdown: Array<{
    head: CostHead;
    budget: number;
    actual: number;
    utilization_pct: number;
  }>;
  start_date: string;
  end_date: string;
  total_days: number;
  elapsed_days: number;
  days_remaining: number;
  time_elapsed_pct: number;
  schedule_variance_pct: number;
  spi: number;
  timeline_status: "On Track" | "Ahead" | "Watch" | "Delayed" | "Completed";
  projected_margin_pct: number;
  forecast?: {
    p50_completion_date: string;
    p80_completion_date: string;
    p95_completion_date: string;
    p50_delay_days: number;
    p80_delay_days: number;
    p95_delay_days: number;
    on_time_probability_pct: number;
    p50_eac: number;
    p80_eac: number;
    p95_eac: number;
    p50_overrun_amt: number;
    p80_overrun_amt: number;
    p95_overrun_amt: number;
    p80_overrun_pct: number;
    overrun_probability_pct: number;
    daily_velocity_pct: number;
    required_velocity_pct: number;
  };
}

export interface PredictiveSimulationParams {
  crew_multiplier?: number;
  commodity_shock_pct?: number;
  row_resolution_days?: number;
  iterations?: number;
  reference_date?: string;
}

function addDaysToIso(baseIso: string, daysToAdd: number): string {
  const ms = new Date(baseIso).getTime() + Math.round(daysToAdd) * 86400000;
  return new Date(ms).toISOString().slice(0, 10);
}

function seededPrng(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function () {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function computeProjectPredictiveForecast(
  project: Record<string, any>,
  context: {
    dprs?: Record<string, any>[];
    wbs?: Record<string, any>[];
    hindrances?: Record<string, any>[];
  } = {},
  simParams: PredictiveSimulationParams = {}
) {
  const refIso = simParams.reference_date || today();
  const refTime = new Date(refIso).getTime();
  const bObj = project.budget || {};

  let budget_total = 0;
  let actual_total = 0;
  for (const head of HEADS) {
    const hData = bObj[head] || {};
    budget_total += num(hData.budget);
    actual_total += num(hData.actual);
  }
  const contract_value = num(project.contract_value);
  if (budget_total <= 0) budget_total = Math.round(contract_value * 0.86) || 10000000;

  const physical_pct = Math.min(100, Math.max(0, num(project.physical_pct)));
  const startStr = project.start_date || refIso;
  const endStr = project.end_date || addDaysToIso(refIso, 180);
  const startMs = new Date(startStr).getTime();
  const endMs = new Date(endStr).getTime();

  const total_days = Math.max(30, Math.round((endMs - startMs) / 86400000));
  const elapsed_days = Math.max(10, Math.round((refTime - startMs) / 86400000));
  const days_remaining_contract = Math.round((endMs - refTime) / 86400000);
  const time_elapsed_pct =
    project.status === "Closed"
      ? 100
      : Math.min(100, Math.max(2, Math.round((elapsed_days / total_days) * 1000) / 10));

  const earned_value = Math.round((budget_total * physical_pct) / 100);
  const planned_value = Math.round((budget_total * time_elapsed_pct) / 100);
  const effective_ac = actual_total > 0 ? actual_total : Math.round(earned_value * 0.96);

  const spi = planned_value > 0 ? Math.round((earned_value / planned_value) * 100) / 100 : 1.0;
  const cpi = effective_ac > 0 ? Math.round((earned_value / effective_ac) * 100) / 100 : 1.0;

  // Historical daily velocity (% physical completion per day)
  const planned_daily_velocity = 100 / total_days;
  const raw_hist_velocity = physical_pct > 0 ? physical_pct / elapsed_days : planned_daily_velocity * 0.9;
  const historical_daily_velocity = Math.max(planned_daily_velocity * 0.35, raw_hist_velocity);

  const remaining_pct = Math.max(0, 100 - physical_pct);
  const required_daily_velocity =
    days_remaining_contract > 0 ? remaining_pct / days_remaining_contract : remaining_pct;

  // Scenario simulation parameters
  const crewMultiplier = Math.min(2.0, Math.max(0.5, Number(simParams.crew_multiplier ?? 1.0)));
  const commodityShockPct = Math.min(30, Math.max(-15, Number(simParams.commodity_shock_pct ?? 0)));
  const rowResolutionDeltaDays = Math.min(90, Math.max(-45, Number(simParams.row_resolution_days ?? 0)));
  const iterations = Math.min(2500, Math.max(200, Number(simParams.iterations ?? 1000)));

  const hindrances = context.hindrances || [];
  const openHindrances = hindrances.filter((h) => h.status !== "Resolved" && h.status !== "Closed");
  const eotDaysClaimed = hindrances.reduce((s, h) => s + num(h.eot_days_claimed || h.days_lost || 0), 0);
  const baseHindranceDragDays = openHindrances.length * 6 + rowResolutionDeltaDays;

  // Monte Carlo simulation (1,000 trials) for remaining duration & remaining cost
  const rand = seededPrng(
    `${project.id || project.code}:${crewMultiplier}:${commodityShockPct}:${rowResolutionDeltaDays}:${physical_pct}:${actual_total}`
  );

  const simRemainingDays: number[] = [];
  const simTotalCosts: number[] = [];

  const baseRemDays =
    remaining_pct <= 0
      ? 0
      : Math.max(5, remaining_pct / (historical_daily_velocity * crewMultiplier) + baseHindranceDragDays);

  // Schedule volatility depends on SPI deviation and active hindrances
  const schedSigma = Math.max(0.11, (1 - Math.min(1.05, spi)) * 0.45 + 0.14 + openHindrances.length * 0.025);
  // Cost volatility depends on CPI deviation and commodity shock
  const costSigma = Math.max(0.06, Math.abs(1 - cpi) * 0.4 + 0.075);

  const remBudgetWork = Math.max(0, budget_total - earned_value);
  // Composite cost performance index (80% CPI + 20% SPI schedule-burn coupling)
  const compositeCostIndex = Math.max(0.58, (cpi * 0.82 + spi * 0.18) * (1 + (crewMultiplier - 1) * -0.06));
  const commodityFactor = 1 + (commodityShockPct / 100) * 0.58; // ~58% material/equipment share in EPC

  for (let i = 0; i < iterations; i++) {
    // Box-Muller normal sample with slight right-skew (EPC tail delays & cost overruns are right-skewed)
    const u1 = Math.max(1e-6, rand());
    const u2 = Math.max(1e-6, rand());
    const z1 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    const z2 = Math.sqrt(-2.0 * Math.log(u1)) * Math.sin(2.0 * Math.PI * u2);

    // Right-skewed multiplier using log-normal transform
    const durFactor = Math.exp(z1 * schedSigma + (schedSigma * schedSigma) / 2.2);
    const trialRemDays = remaining_pct <= 0 ? 0 : Math.max(2, Math.round(baseRemDays * durFactor));
    simRemainingDays.push(trialRemDays);

    // Remaining cost coupled mildly with schedule slippage (standing overheads & equipment)
    const schedDriftRatio = baseRemDays > 0 ? trialRemDays / baseRemDays : 1;
    const costNoise = Math.exp(z2 * costSigma + (costSigma * costSigma) / 2.5);
    const trialEtc =
      remaining_pct <= 0
        ? 0
        : (remBudgetWork / compositeCostIndex) *
          commodityFactor *
          (0.84 + 0.16 * schedDriftRatio) *
          costNoise;
    simTotalCosts.push(Math.round(effective_ac + trialEtc));
  }

  simRemainingDays.sort((a, b) => a - b);
  simTotalCosts.sort((a, b) => a - b);

  const pickPct = (arr: number[], q: number) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor(arr.length * q)))];

  const p10RemDays = pickPct(simRemainingDays, 0.1);
  const p50RemDays = pickPct(simRemainingDays, 0.5);
  const p80RemDays = pickPct(simRemainingDays, 0.8);
  const p95RemDays = pickPct(simRemainingDays, 0.95);

  const p10Date = remaining_pct <= 0 ? endStr : addDaysToIso(refIso, p10RemDays);
  const p50Date = remaining_pct <= 0 ? endStr : addDaysToIso(refIso, p50RemDays);
  const p80Date = remaining_pct <= 0 ? endStr : addDaysToIso(refIso, p80RemDays);
  const p95Date = remaining_pct <= 0 ? endStr : addDaysToIso(refIso, p95RemDays);

  const p10DelayDays = remaining_pct <= 0 ? 0 : p10RemDays - days_remaining_contract;
  const p50DelayDays = remaining_pct <= 0 ? 0 : p50RemDays - days_remaining_contract;
  const p80DelayDays = remaining_pct <= 0 ? 0 : p80RemDays - days_remaining_contract;
  const p95DelayDays = remaining_pct <= 0 ? 0 : p95RemDays - days_remaining_contract;

  const p10Eac = pickPct(simTotalCosts, 0.1);
  const p50Eac = pickPct(simTotalCosts, 0.5);
  const p80Eac = pickPct(simTotalCosts, 0.8);
  const p95Eac = pickPct(simTotalCosts, 0.95);

  const allowedRemDaysWithEot = days_remaining_contract + eotDaysClaimed;
  const onTimeTrials = simRemainingDays.filter((d) => d <= allowedRemDaysWithEot).length;
  const on_time_probability_pct =
    remaining_pct <= 0 ? 100 : Math.min(99, Math.max(4, Math.round((onTimeTrials / iterations) * 100)));

  const overrunTrials = simTotalCosts.filter((c) => c > budget_total).length;
  const overrun_probability_pct =
    remaining_pct <= 0
      ? effective_ac > budget_total
        ? 100
        : 0
      : Math.min(99, Math.max(3, Math.round((overrunTrials / iterations) * 100)));

  // 5-Cost-Head Forecast with P50 / P80 / P95 confidence intervals
  const head_forecasts = HEADS.map((head) => {
    const hData = bObj[head] || {};
    const hBudget = num(hData.budget) || Math.round(budget_total * 0.2);
    const hActual = num(hData.actual);
    const hEarned = (hBudget * physical_pct) / 100;
    const hCpi =
      hActual > 0 && physical_pct > 5
        ? Math.min(1.35, Math.max(0.62, Math.round((hEarned / hActual) * 100) / 100))
        : cpi;
    const hRemWork = Math.max(0, hBudget - hEarned);

    const headShock =
      head === "Material"
        ? 1 + commodityShockPct / 100
        : head === "Overheads" || head === "Equipment"
        ? 1 + Math.max(-0.08, (p50DelayDays / Math.max(60, total_days)) * 0.45)
        : head === "Labour"
        ? 1 + (crewMultiplier - 1) * 0.12
        : 1;

    const hP50Etc = remaining_pct <= 0 ? 0 : Math.round((hRemWork / hCpi) * headShock);
    const hP50Eac = hActual + hP50Etc;
    const hP80Eac = hActual + Math.round(hP50Etc * (1 + costSigma * 0.85));
    const hP95Eac = hActual + Math.round(hP50Etc * (1 + costSigma * 1.65));

    const p80Overrun = hP80Eac - hBudget;
    const p80OverrunPct = hBudget > 0 ? Math.round((p80Overrun / hBudget) * 1000) / 10 : 0;

    const driverMap: Record<string, string> = {
      Material:
        commodityShockPct > 0
          ? `IEEMA PVC Copper/Alu/Steel shock (+${commodityShockPct}%) + transformer/cable PO variance`
          : "Conductor, tower steel & switchgear ex-works procurement burn vs BOQ allowance",
      Labour:
        crewMultiplier > 1
          ? `Accelerated ${crewMultiplier}x gang deployment & overtime shift premium`
          : "Tower erection, stringing & civil foundation gang productivity rate",
      Subcontractor: "Piece-rate civil & erection work-order measurement drift vs 95% ceiling",
      Equipment: "Hydra crane, stringing tensioner/puller & DG set hire duration sensitivity",
      Overheads: "Site camp, BG commission, insurance & extended tenure standing establishment",
    };

    return {
      head,
      budget: hBudget,
      actual: hActual,
      cpi_head: hCpi,
      utilization_pct: hBudget > 0 ? Math.round((hActual / hBudget) * 1000) / 10 : 0,
      p50_eac: hP50Eac,
      p80_eac: hP80Eac,
      p95_eac: hP95Eac,
      p50_overrun: hP50Eac - hBudget,
      p80_overrun: p80Overrun,
      p95_overrun: hP95Eac - hBudget,
      p80_overrun_pct: p80OverrunPct,
      risk_level: p80OverrunPct > 8 ? "High Overrun Risk" : p80OverrunPct > 0 ? "Moderate Watch" : "Within Budget",
      driver: driverMap[head] || "Historical burn rate projection",
    };
  });

  // Historical + Forward Confidence Interval Fan Chart (6 past periods + Today + 4 future horizons)
  const fan_chart: Record<string, any>[] = [];
  const histSteps = 5;
  for (let i = 0; i <= histSteps; i++) {
    const ratio = (i + 1) / (histSteps + 1);
    const ptDate = addDaysToIso(startStr, Math.round(elapsed_days * ratio));
    const ptPlanned = Math.min(100, Math.round(time_elapsed_pct * ratio * 10) / 10);
    // Slight realistic S-curve curvature in historical data
    const curveFactor = Math.pow(ratio, 1.05);
    const ptActualEv = Math.min(100, Math.round(physical_pct * curveFactor * 10) / 10);
    const ptActualCostCr = Number(((effective_ac * curveFactor) / 1e7).toFixed(2));
    const ptBaselineCostCr = Number((((budget_total * ptPlanned) / 100) / 1e7).toFixed(2));

    const isToday = i === histSteps;
    fan_chart.push({
      date: isToday ? `${refIso} (Now)` : ptDate,
      phase: isToday ? "Current" : "Historical",
      planned_pv: ptPlanned,
      actual_ev: ptActualEv,
      p50_ev: isToday ? ptActualEv : null,
      p80_ev: isToday ? ptActualEv : null,
      p95_ev: isToday ? ptActualEv : null,
      ci_ev_range: isToday ? [ptActualEv, ptActualEv] : null,
      actual_cost_cr: ptActualCostCr,
      baseline_budget_cr: ptBaselineCostCr,
      bac_ceiling_cr: Number((budget_total / 1e7).toFixed(2)),
      p50_cost_cr: isToday ? ptActualCostCr : null,
      p80_cost_cr: isToday ? ptActualCostCr : null,
      p95_cost_cr: isToday ? ptActualCostCr : null,
      ci_cost_range: isToday ? [ptActualCostCr, ptActualCostCr] : null,
    });
  }

  const futureSteps = 4;
  const horizonMaxDays = Math.max(30, p95RemDays);
  for (let j = 1; j <= futureSteps; j++) {
    const fRatio = j / futureSteps;
    const daysOut = Math.round(horizonMaxDays * fRatio);
    const ptDate = addDaysToIso(refIso, daysOut);

    const plannedAtHorizon = Math.min(
      100,
      Math.round((time_elapsed_pct + (daysOut / Math.max(1, total_days)) * 100) * 10) / 10
    );
    const p50EvAtHorizon =
      p50RemDays <= 0
        ? 100
        : Math.min(100, Math.round((physical_pct + remaining_pct * Math.min(1, daysOut / p50RemDays)) * 10) / 10);
    const p80EvAtHorizon =
      p80RemDays <= 0
        ? 100
        : Math.min(100, Math.round((physical_pct + remaining_pct * Math.min(1, daysOut / p80RemDays)) * 10) / 10);
    const p95EvAtHorizon =
      p95RemDays <= 0
        ? 100
        : Math.min(100, Math.round((physical_pct + remaining_pct * Math.min(1, daysOut / p95RemDays)) * 10) / 10);

    const p50CostAtHorizon = Number(
      ((effective_ac + (p50Eac - effective_ac) * Math.min(1, daysOut / Math.max(1, p50RemDays))) / 1e7).toFixed(2)
    );
    const p80CostAtHorizon = Number(
      ((effective_ac + (p80Eac - effective_ac) * Math.min(1, daysOut / Math.max(1, p80RemDays))) / 1e7).toFixed(2)
    );
    const p95CostAtHorizon = Number(
      ((effective_ac + (p95Eac - effective_ac) * Math.min(1, daysOut / Math.max(1, p95RemDays))) / 1e7).toFixed(2)
    );

    fan_chart.push({
      date: ptDate,
      phase: "Forecast",
      planned_pv: plannedAtHorizon,
      actual_ev: null,
      p50_ev: p50EvAtHorizon,
      p80_ev: p80EvAtHorizon,
      p95_ev: p95EvAtHorizon,
      ci_ev_range: [p95EvAtHorizon, p50EvAtHorizon],
      actual_cost_cr: null,
      baseline_budget_cr: Number((((budget_total * plannedAtHorizon) / 100) / 1e7).toFixed(2)),
      bac_ceiling_cr: Number((budget_total / 1e7).toFixed(2)),
      p50_cost_cr: p50CostAtHorizon,
      p80_cost_cr: p80CostAtHorizon,
      p95_cost_cr: p95CostAtHorizon,
      ci_cost_range: [p50CostAtHorizon, p95CostAtHorizon],
    });
  }

  // Schedule & WBS Critical-Path Drivers
  const wbsItems = (context.wbs || []).filter((w) => w.level !== 1 && num(w.qty) > 0);
  const schedule_drivers = (wbsItems.length > 0
    ? wbsItems
    : [
        {
          code: "WBS-2.1",
          name: "Tower Foundation & Stub Setting (Pile / Wet Locations)",
          qty: 47,
          done_qty: Math.round((47 * physical_pct) / 100),
          uom: "Locs",
          total_float_days: 0,
          is_critical: true,
        },
        {
          code: "WBS-3.2",
          name: "Superstructure Tower Erection & Tack Welding",
          qty: 47,
          done_qty: Math.round((47 * Math.max(0, physical_pct - 12)) / 100),
          uom: "Towers",
          total_float_days: 0,
          is_critical: true,
        },
        {
          code: "WBS-4.1",
          name: "ACSR Moose / Zebra Conductor Stringing & Sagging",
          qty: 12.25,
          done_qty: Number(((12.25 * Math.max(0, physical_pct - 22)) / 100).toFixed(2)),
          uom: "CKM",
          total_float_days: 3,
          is_critical: false,
        },
        {
          code: "WBS-5.1",
          name: "Switchyard Bay Equipment Erection, Testing & CEIG Charging",
          qty: 6,
          done_qty: Math.round((6 * physical_pct) / 100),
          uom: "Bays",
          total_float_days: 0,
          is_critical: true,
        },
      ]
  )
    .slice(0, 6)
    .map((w, idx) => {
      const q = Math.max(1, num(w.qty));
      const dq = Math.min(q, num(w.done_qty));
      const pct = Math.round((dq / q) * 1000) / 10;
      const isCrit = w.is_critical ?? idx % 2 === 0;
      const wP50Days = Math.max(0, Math.round((p50RemDays * (100 - pct)) / 100));
      const wP80Days = Math.max(0, Math.round((p80RemDays * (100 - pct)) / 100));
      const wP95Days = Math.max(0, Math.round((p95RemDays * (100 - pct)) / 100));
      return {
        code: w.code || `WBS-${idx + 1}`,
        name: w.name || w.description || "EPC Work Package",
        uom: w.uom || "Nos",
        qty: q,
        done_qty: dq,
        progress_pct: pct,
        is_critical: Boolean(isCrit),
        float_days: w.total_float_days ?? (isCrit ? 0 : 4),
        p50_finish_date: addDaysToIso(refIso, wP50Days),
        p80_finish_date: addDaysToIso(refIso, wP80Days),
        p95_finish_date: addDaysToIso(refIso, wP95Days),
        delay_impact_days: isCrit ? Math.max(0, wP80Days - Math.max(0, days_remaining_contract)) : 0,
      };
    });

  // Probability distribution histogram buckets (5 buckets across P10..P95)
  const minCost = simTotalCosts[0] || budget_total;
  const maxCost = simTotalCosts[simTotalCosts.length - 1] || budget_total * 1.15;
  const bucketSpan = Math.max(100000, (maxCost - minCost) / 6);
  const distribution_buckets = Array.from({ length: 6 }, (_, bIdx) => {
    const lo = minCost + bIdx * bucketSpan;
    const hi = lo + bucketSpan;
    const count = simTotalCosts.filter((c) => c >= lo && (bIdx === 5 ? c <= hi : c < hi)).length;
    const midCr = Number((((lo + hi) / 2) / 1e7).toFixed(2));
    const overrunPct = budget_total > 0 ? Math.round(((((lo + hi) / 2 - budget_total) / budget_total) * 1000)) / 10 : 0;
    return {
      bucket: `₹${midCr}Cr (${overrunPct >= 0 ? "+" : ""}${overrunPct}%)`,
      probability_pct: Math.round((count / iterations) * 1000) / 10,
      is_overrun: (lo + hi) / 2 > budget_total,
    };
  });

  // Liquidated Damages (LD) exposure vs FIDIC EOT protection
  const netUnexcusedDelayP80 = Math.max(0, p80DelayDays - eotDaysClaimed);
  const ldWeeksP80 = Math.ceil(netUnexcusedDelayP80 / 7);
  const ldRatePerWeekPct = 0.5; // standard 0.5% per week capped at 10%
  const ldExposurePctP80 = Math.min(10, Math.round(ldWeeksP80 * ldRatePerWeekPct * 10) / 10);
  const ldExposureAmtP80 = Math.round((contract_value * ldExposurePctP80) / 100);

  return {
    project_id: project.id,
    project_code: project.code,
    reference_date: refIso,
    iterations,
    simulation_params: {
      crew_multiplier: crewMultiplier,
      commodity_shock_pct: commodityShockPct,
      row_resolution_days: rowResolutionDeltaDays,
    },
    baseline: {
      contract_value,
      budget_at_completion: budget_total,
      actual_cost: effective_ac,
      earned_value,
      planned_value,
      physical_pct,
      time_elapsed_pct,
      spi,
      cpi,
      start_date: startStr,
      contract_end_date: endStr,
      days_remaining_contract,
      eot_days_claimed: eotDaysClaimed,
      historical_daily_velocity_pct: Math.round(historical_daily_velocity * 1000) / 1000,
      planned_daily_velocity_pct: Math.round(planned_daily_velocity * 1000) / 1000,
      required_daily_velocity_pct: Math.round(required_daily_velocity * 1000) / 1000,
    },
    schedule_forecast: {
      on_time_probability_pct,
      intervals: {
        P10: {
          label: "P10 (Optimistic · 10% CI)",
          completion_date: p10Date,
          remaining_days: p10RemDays,
          delay_days: p10DelayDays,
        },
        P50: {
          label: "P50 (Most Likely · 50% Median CI)",
          completion_date: p50Date,
          remaining_days: p50RemDays,
          delay_days: p50DelayDays,
        },
        P80: {
          label: "P80 (High Confidence · 80% CI)",
          completion_date: p80Date,
          remaining_days: p80RemDays,
          delay_days: p80DelayDays,
        },
        P95: {
          label: "P95 (Conservative Tail Risk · 95% CI)",
          completion_date: p95Date,
          remaining_days: p95RemDays,
          delay_days: p95DelayDays,
        },
      },
      ld_exposure_p80: {
        eot_shield_days: eotDaysClaimed,
        net_unexcused_delay_days: netUnexcusedDelayP80,
        ld_exposure_pct: ldExposurePctP80,
        ld_exposure_amt: ldExposureAmtP80,
      },
    },
    cost_forecast: {
      overrun_probability_pct,
      within_budget_probability_pct: 100 - overrun_probability_pct,
      intervals: {
        P10: {
          label: "P10 (Optimistic · 10% CI)",
          eac: p10Eac,
          etc: Math.max(0, p10Eac - effective_ac),
          overrun_amt: p10Eac - budget_total,
          overrun_pct: budget_total > 0 ? Math.round(((p10Eac - budget_total) / budget_total) * 1000) / 10 : 0,
          projected_margin_pct:
            contract_value > 0 ? Math.round(((contract_value - p10Eac) / contract_value) * 1000) / 10 : 0,
        },
        P50: {
          label: "P50 (Most Likely · 50% Median CI)",
          eac: p50Eac,
          etc: Math.max(0, p50Eac - effective_ac),
          overrun_amt: p50Eac - budget_total,
          overrun_pct: budget_total > 0 ? Math.round(((p50Eac - budget_total) / budget_total) * 1000) / 10 : 0,
          projected_margin_pct:
            contract_value > 0 ? Math.round(((contract_value - p50Eac) / contract_value) * 1000) / 10 : 0,
        },
        P80: {
          label: "P80 (High Confidence · 80% CI)",
          eac: p80Eac,
          etc: Math.max(0, p80Eac - effective_ac),
          overrun_amt: p80Eac - budget_total,
          overrun_pct: budget_total > 0 ? Math.round(((p80Eac - budget_total) / budget_total) * 1000) / 10 : 0,
          projected_margin_pct:
            contract_value > 0 ? Math.round(((contract_value - p80Eac) / contract_value) * 1000) / 10 : 0,
        },
        P95: {
          label: "P95 (Conservative Tail Risk · 95% CI)",
          eac: p95Eac,
          etc: Math.max(0, p95Eac - effective_ac),
          overrun_amt: p95Eac - budget_total,
          overrun_pct: budget_total > 0 ? Math.round(((p95Eac - budget_total) / budget_total) * 1000) / 10 : 0,
          projected_margin_pct:
            contract_value > 0 ? Math.round(((contract_value - p95Eac) / contract_value) * 1000) / 10 : 0,
        },
      },
    },
    head_forecasts,
    schedule_drivers,
    fan_chart,
    distribution_buckets,
  };
}

export function computeProjectKpiSummary(
  project: Record<string, any>,
  referenceDateStr?: string
): ProjectKpiSummary {
  const refTime = referenceDateStr ? new Date(referenceDateStr).getTime() : Date.now();
  const bObj = project.budget || {};

  let budget_total = 0;
  let actual_total = 0;

  const head_breakdown: ProjectKpiSummary["head_breakdown"] = HEADS.map((head) => {
    const hData = bObj[head] || {};
    const bVal = num(hData.budget);
    const aVal = num(hData.actual);
    budget_total += bVal;
    actual_total += aVal;
    return {
      head,
      budget: bVal,
      actual: aVal,
      utilization_pct: bVal > 0 ? Math.round((aVal / bVal) * 1000) / 10 : 0,
    };
  });

  const contract_value = num(project.contract_value);
  const billed_value = num(project.billed_value);
  const physical_pct = Math.min(100, Math.max(0, num(project.physical_pct)));
  const billed_pct = contract_value > 0 ? Math.round((billed_value / contract_value) * 1000) / 10 : 0;
  const work_done_value = Math.round((contract_value * physical_pct) / 100);
  const unbilled_value = Math.max(0, work_done_value - billed_value);

  const budget_remaining = Math.max(0, budget_total - actual_total);
  const budget_utilization_pct = budget_total > 0 ? Math.round((actual_total / budget_total) * 1000) / 10 : 0;
  const budget_variance_pct = Math.round((budget_utilization_pct - physical_pct) * 10) / 10;

  // Earned Value vs Actual Cost (CPI)
  const earnedCostValue = (budget_total * physical_pct) / 100;
  const cpi = actual_total > 0 ? Math.round((earnedCostValue / actual_total) * 100) / 100 : 1.0;

  let budget_status: ProjectKpiSummary["budget_status"] = "Healthy";
  if (budget_utilization_pct > 100 || (project.status !== "Closed" && budget_variance_pct > 15)) {
    budget_status = "Overrun Risk";
  } else if (budget_utilization_pct > 88 || (project.status !== "Closed" && budget_variance_pct > 6)) {
    budget_status = "Watch";
  }

  // Timeline calculations
  const startStr = project.start_date || today();
  const endStr = project.end_date || today();
  const startMs = new Date(startStr).getTime();
  const endMs = new Date(endStr).getTime();
  const total_days = Math.max(1, Math.round((endMs - startMs) / 86400000));
  const elapsed_days = Math.max(0, Math.round((refTime - startMs) / 86400000));
  const days_remaining = Math.round((endMs - refTime) / 86400000);
  const time_elapsed_pct =
    project.status === "Closed"
      ? 100
      : Math.min(100, Math.max(0, Math.round((elapsed_days / total_days) * 1000) / 10));

  const schedule_variance_pct = Math.round((physical_pct - time_elapsed_pct) * 10) / 10;
  const spi =
    time_elapsed_pct > 0
      ? Math.round((physical_pct / time_elapsed_pct) * 100) / 100
      : physical_pct > 0
      ? 1.15
      : 1.0;

  let timeline_status: ProjectKpiSummary["timeline_status"] = "On Track";
  if (project.status === "Closed" || physical_pct >= 100) {
    timeline_status = "Completed";
  } else if (days_remaining < 0 || schedule_variance_pct < -15) {
    timeline_status = "Delayed";
  } else if (schedule_variance_pct < -5 || (days_remaining <= 30 && physical_pct < 85)) {
    timeline_status = "Watch";
  } else if (schedule_variance_pct >= 5) {
    timeline_status = "Ahead";
  } else {
    timeline_status = "On Track";
  }

  const projected_margin_pct =
    contract_value > 0
      ? Math.round(((contract_value - Math.max(budget_total, actual_total)) / contract_value) * 1000) / 10
      : 0;

  const pred = computeProjectPredictiveForecast(
    project,
    {},
    { reference_date: referenceDateStr, iterations: 400 }
  );

  return {
    id: project.id,
    code: project.code,
    name: project.name,
    client: project.client || "",
    state: project.state || "JK",
    status: project.status || "Active",
    contract_value,
    billed_value,
    billed_pct,
    unbilled_value,
    physical_pct,
    budget_total,
    actual_total,
    budget_remaining,
    budget_utilization_pct,
    budget_variance_pct,
    cpi,
    budget_status,
    head_breakdown,
    start_date: startStr,
    end_date: endStr,
    total_days,
    elapsed_days,
    days_remaining,
    time_elapsed_pct,
    schedule_variance_pct,
    spi,
    timeline_status,
    projected_margin_pct,
    forecast: {
      p50_completion_date: pred.schedule_forecast.intervals.P50.completion_date,
      p80_completion_date: pred.schedule_forecast.intervals.P80.completion_date,
      p95_completion_date: pred.schedule_forecast.intervals.P95.completion_date,
      p50_delay_days: pred.schedule_forecast.intervals.P50.delay_days,
      p80_delay_days: pred.schedule_forecast.intervals.P80.delay_days,
      p95_delay_days: pred.schedule_forecast.intervals.P95.delay_days,
      on_time_probability_pct: pred.schedule_forecast.on_time_probability_pct,
      p50_eac: pred.cost_forecast.intervals.P50.eac,
      p80_eac: pred.cost_forecast.intervals.P80.eac,
      p95_eac: pred.cost_forecast.intervals.P95.eac,
      p50_overrun_amt: pred.cost_forecast.intervals.P50.overrun_amt,
      p80_overrun_amt: pred.cost_forecast.intervals.P80.overrun_amt,
      p95_overrun_amt: pred.cost_forecast.intervals.P95.overrun_amt,
      p80_overrun_pct: pred.cost_forecast.intervals.P80.overrun_pct,
      overrun_probability_pct: pred.cost_forecast.overrun_probability_pct,
      daily_velocity_pct: pred.baseline.historical_daily_velocity_pct,
      required_velocity_pct: pred.baseline.required_daily_velocity_pct,
    },
  };
}

// ============================================================================
// PICTORIAL PROGRESS TRACKING SYSTEM (Line, Substation, Civil & O&M)
// Implements the colour-to-percentage math and detailed tasks/sub-tasks from
// Pictorial_Progress_Tracking_System_Line_and_Substation.pdf
// ============================================================================

export type VisualStatus = "not_started" | "in_progress" | "completed" | "hold" | "na";

export interface VisualSubTaskTemplate {
  code: string;
  label: string;
  hold_point?: string;
}

export interface VisualStepTemplate {
  key: string;
  code: string;
  label: string;
  short: string;
  visual_element: string;
  done_color: string;
  done_hex: string;
  weight: number;
  hold_point: string;
  subtasks: VisualSubTaskTemplate[];
}

export const LINE_MILESTONES: VisualStepTemplate[] = [
  {
    key: "excavation",
    code: "L4",
    label: "Pit Marking & Excavation",
    short: "Excavation",
    visual_element: "Base rectangle",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 15,
    hold_point: "H1",
    subtasks: [
      { code: "L4.1", label: "Pegging & 4-leg pit marking (diagonal check)" },
      { code: "L4.2", label: "Excavation to design depth & dewatering/shoring" },
      { code: "L4.3", label: "Pit bottom level & soil/rock strata verification", hold_point: "H1" },
    ],
  },
  {
    key: "foundation",
    code: "L5",
    label: "Stub Setting, Concreting & Backfill",
    short: "Foundation",
    visual_element: "Square body",
    done_color: "Blue",
    done_hex: "#2563EB",
    weight: 30,
    hold_point: "H2–H5",
    subtasks: [
      { code: "L5.1", label: "PCC levelling course cast & cured" },
      { code: "L5.2", label: "Stub & template setting (level, diagonal & slope check)", hold_point: "H2" },
      { code: "L5.3", label: "Reinforcement cage tying & cover blocks", hold_point: "H3" },
      { code: "L5.4", label: "Formwork, concreting (M20/M25/M30) & cube casting", hold_point: "H4" },
      { code: "L5.5", label: "Curing, compacted backfilling & coping/chimney finish", hold_point: "H5" },
      { code: "L5.6", label: "28-day cube test acceptance & foundation clearance" },
    ],
  },
  {
    key: "erection",
    code: "L6",
    label: "Tower Superstructure Erection",
    short: "Erection",
    visual_element: "Triangular roof",
    done_color: "Red",
    done_hex: "#DC2626",
    weight: 25,
    hold_point: "H6",
    subtasks: [
      { code: "L6.1", label: "Tower steel material & bolt/nut kit verification" },
      { code: "L6.2", label: "Ground assembly of leg extensions & lower panels" },
      { code: "L6.3", label: "Superstructure panel-by-panel erection" },
      { code: "L6.4", label: "Cross-arms, earthwire peak & insulator hanger fixing" },
      { code: "L6.5", label: "Plumb / verticality check (<= 1 in 360) & member audit", hold_point: "H6" },
    ],
  },
  {
    key: "tack_welding",
    code: "L7",
    label: "Bolt Tightening, Tack Welding & Accessories",
    short: "Tack Welding",
    visual_element: "Peak star",
    done_color: "Gold",
    done_hex: "#EAB308",
    weight: 5,
    hold_point: "H7",
    subtasks: [
      { code: "L7.1", label: "100% final spanner & torque bolt tightening" },
      { code: "L7.2", label: "Torque wrench sample audit by QA engineer" },
      { code: "L7.3", label: "Thread punching, nut tack welding (up to 6m) & cold zinc paint" },
      { code: "L7.4", label: "Number, danger, phase, circuit plates, ACD & bird guards", hold_point: "H7" },
    ],
  },
  {
    key: "earthing",
    code: "L8",
    label: "Tower Earthing & TFR Measurement",
    short: "Earthing",
    visual_element: "Base zig-zag",
    done_color: "Red",
    done_hex: "#DC2626",
    weight: 3,
    hold_point: "H8",
    subtasks: [
      { code: "L8.1", label: "Pipe-type / counterpoise earthing & GI strip connection" },
      { code: "L8.2", label: "Dry-season Tower Footing Resistance (TFR <= 10 Ω) verified", hold_point: "H8" },
    ],
  },
  {
    key: "stringing",
    code: "L9",
    label: "Insulator Hoisting, Stringing, Sagging & OPGW",
    short: "Stringing",
    visual_element: "Span swoosh",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 15,
    hold_point: "H9",
    subtasks: [
      { code: "L9.1", label: "Tension section H6–H8 clearance & crossing scaffolds/permits", hold_point: "H9a" },
      { code: "L9.2", label: "Composite / porcelain insulator string hoisting & aerial rollers" },
      { code: "L9.3", label: "Pilot wire & tension-controlled ACSR Zebra conductor paying-out" },
      { code: "L9.4", label: "Final sag & temperature chart verification + dead-end compression", hold_point: "H9b" },
      { code: "L9.5", label: "Clipping-in, suspension clamps, Armour rods, spacers & dampers" },
      { code: "L9.6", label: "Earthwire & 48F OPGW stringing, joint boxes & OTDR splice test" },
      { code: "L9.7", label: "Jumpering at tension towers & ground/crossing clearance check", hold_point: "H9" },
    ],
  },
  {
    key: "testing",
    code: "L10",
    label: "Final Line Patrol, Punch-List & Pre-Comm Tests",
    short: "Pre-comm Tests (T)",
    visual_element: "Badge T",
    done_color: "Teal",
    done_hex: "#0D9488",
    weight: 4,
    hold_point: "H10",
    subtasks: [
      { code: "L10.1", label: "Joint tower-by-tower walkdown & Category-A/B punch list closure" },
      { code: "L10.2", label: "Phase sequence, IR (5kV Megger), conductor impedance & OPGW OTDR", hold_point: "H10" },
    ],
  },
  {
    key: "commissioning",
    code: "L11",
    label: "Statutory Clearances, Charging & Handover",
    short: "Commissioning (C)",
    visual_element: "Badge C",
    done_color: "Purple",
    done_hex: "#7C3AED",
    weight: 3,
    hold_point: "H11",
    subtasks: [
      { code: "L11.1", label: "CEIG statutory inspection approval, PTCC & Forest/RoW sign-off", hold_point: "H11" },
      { code: "L11.2", label: "Line clear permit, no-load charging & 72-hour soak/trial run" },
      { code: "L11.3", label: "As-built tower schedule, O&M manuals & Taking Over Certificate" },
    ],
  },
];

export const SUBSTATION_STEPS: VisualStepTemplate[] = [
  {
    key: "S1",
    code: "S1",
    label: "Foundation / Plinth Cast & Accepted",
    short: "Foundation (S1)",
    visual_element: "Base rectangle",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 10,
    hold_point: "HS1",
    subtasks: [
      { code: "S1.1", label: "Excavation, PCC & anchor bolt pocket / template setting" },
      { code: "S1.2", label: "Reinforcement, shuttering, RCC pedestal/plinth pour & curing" },
      { code: "S1.3", label: "Foundation level, centreline & cube strength acceptance", hold_point: "HS1" },
    ],
  },
  {
    key: "S2",
    code: "S2",
    label: "Support Structure Erected & Aligned",
    short: "Structure (S2)",
    visual_element: "Square body",
    done_color: "Blue",
    done_hex: "#2563EB",
    weight: 8,
    hold_point: "HS2",
    subtasks: [
      { code: "S2.1", label: "Galvanised lattice / pipe support structure erection on plinth" },
      { code: "S2.2", label: "Plumb, level, elevation, bolt torque & non-shrink grouting", hold_point: "HS2" },
    ],
  },
  {
    key: "S3",
    code: "S3",
    label: "Equipment Received & Site Inspected",
    short: "Received (R)",
    visual_element: "Badge R",
    done_color: "Teal",
    done_hex: "#0F766E",
    weight: 7,
    hold_point: "HS3",
    subtasks: [
      { code: "S3.1", label: "Factory Acceptance Test (FAT) clearance & MDCC issued" },
      { code: "S3.2", label: "Unloading, packing list verification & visual damage check" },
      { code: "S3.3", label: "N2/SF6 positive pressure, impact recorder & bushing IR check", hold_point: "HS3" },
    ],
  },
  {
    key: "S4",
    code: "S4",
    label: "Equipment Erected on Structure / Plinth",
    short: "Erection (S4)",
    visual_element: "Triangular roof",
    done_color: "Red",
    done_hex: "#DC2626",
    weight: 25,
    hold_point: "HS4",
    subtasks: [
      { code: "S4.1", label: "Crane hoisting, pole/tank/mechanism box assembly & alignment" },
      { code: "S4.2", label: "SF6 gas evacuation/filling or vacuum pulling & hot-oil filtration" },
      { code: "S4.3", label: "Mechanical alignment, gas moisture/leak or oil BDV/DGA sign-off", hold_point: "HS4" },
    ],
  },
  {
    key: "S5",
    code: "S5",
    label: "HV Busbar / Jumper Connections Done",
    short: "Jumpers (J)",
    visual_element: "Badge J",
    done_color: "Teal",
    done_hex: "#0F766E",
    weight: 10,
    hold_point: "HS5",
    subtasks: [
      { code: "S5.1", label: "Bimetallic terminal pad preparation, oxide paste & clamp assembly" },
      { code: "S5.2", label: "Torque wrench verification, sag & phase-to-earth clearance check", hold_point: "HS5" },
    ],
  },
  {
    key: "S6",
    code: "S6",
    label: "Equipment & Structure Earthing Connected",
    short: "Earthing (S6)",
    visual_element: "Base zig-zag",
    done_color: "Red",
    done_hex: "#DC2626",
    weight: 5,
    hold_point: "HS6",
    subtasks: [
      { code: "S6.1", label: "Two distinct GI/Cu earth risers welded & bolted to main earth grid" },
      { code: "S6.2", label: "Neutral/HF earth bonding & joint contact resistance measurement", hold_point: "HS6" },
    ],
  },
  {
    key: "S7",
    code: "S7",
    label: "Control & Power Cabling + Terminations",
    short: "Cabling (K)",
    visual_element: "Badge K",
    done_color: "Teal",
    done_hex: "#0F766E",
    weight: 10,
    hold_point: "HS7",
    subtasks: [
      { code: "S7.1", label: "Armoured control & power cable laying in trenches to MK/CRP/SAS" },
      { code: "S7.2", label: "Brass glanding, ferruling, lug crimping, point-to-point & Megger test", hold_point: "HS7" },
    ],
  },
  {
    key: "S8",
    code: "S8",
    label: "Pre-Commissioning & Relay / SAS Tests",
    short: "Testing (S8)",
    visual_element: "Peak star",
    done_color: "Gold",
    done_hex: "#EAB308",
    weight: 12,
    hold_point: "HS8",
    subtasks: [
      { code: "S8.1", label: "Site diagnostic tests (IR, Tan-Delta, CRM, CB timing/DCRM, CT/PT ratio)" },
      { code: "S8.2", label: "Secondary injection, trip matrix, interlocks & IEC 61850 SAS SCADA test", hold_point: "HS8" },
    ],
  },
  {
    key: "S9",
    code: "S9",
    label: "Punch List Cleared & Walkdown Signed",
    short: "Punch Cleared (P)",
    visual_element: "Badge P",
    done_color: "Teal",
    done_hex: "#0F766E",
    weight: 5,
    hold_point: "HS9",
    subtasks: [
      { code: "S9.1", label: "All Category-A pre-energisation punch items rectified & verified" },
      { code: "S9.2", label: "Bay naming plates, phase markers & joint QA walkdown certificate", hold_point: "HS9" },
    ],
  },
  {
    key: "S10",
    code: "S10",
    label: "Charged, On-Load Test & Handed Over",
    short: "Charged (⚡)",
    visual_element: "Lightning bolt",
    done_color: "Purple",
    done_hex: "#7C3AED",
    weight: 8,
    hold_point: "HS10",
    subtasks: [
      { code: "S10.1", label: "CEIG approval, relay settings loaded & pre-charging checklist signed", hold_point: "HS10" },
      { code: "S10.2", label: "HV energisation, phaser/vector group check & trial operation handover" },
    ],
  },
];

export const CIVIL_CHEVRON_STEPS: VisualStepTemplate[] = [
  {
    key: "C1",
    code: "C1",
    label: "Mobilised & Site Prep",
    short: "1. Mobilised / Site Prep",
    visual_element: "Chevron 1",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 15,
    hold_point: "HC1",
    subtasks: [
      { code: "C1.1", label: "Drawing approved for construction (AFC) & survey layout pegging" },
      { code: "C1.2", label: "Site clearing, grading & material/machinery mobilisation" },
      { code: "C1.3", label: "Setting-out benchmark & level verification", hold_point: "HC1" },
    ],
  },
  {
    key: "C2",
    code: "C2",
    label: "Excavation & Foundation",
    short: "2. Excavation / Foundation",
    visual_element: "Chevron 2",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 20,
    hold_point: "HC2",
    subtasks: [
      { code: "C2.1", label: "Earthwork excavation in soil/rock & anti-termite/PCC bed" },
      { code: "C2.2", label: "Footing/raft reinforcement, shuttering & RCC concreting" },
      { code: "C2.3", label: "Plinth beam, curing, backfilling & foundation cube approval", hold_point: "HC2" },
    ],
  },
  {
    key: "C3",
    code: "C3",
    label: "Structure & Superstructure",
    short: "3. Structure / Superstructure",
    visual_element: "Chevron 3",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 25,
    hold_point: "HC3",
    subtasks: [
      { code: "C3.1", label: "RCC columns, beams, roof slab or structural steel framing" },
      { code: "C3.2", label: "Brick/block masonry walls, trenches, cable ducts & lintels" },
      { code: "C3.3", label: "Structural plumb, cover & waterproofing inspection", hold_point: "HC3" },
    ],
  },
  {
    key: "C4",
    code: "C4",
    label: "Installation & Finishing",
    short: "4. Installation / Finishing",
    visual_element: "Chevron 4",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 20,
    hold_point: "HC4",
    subtasks: [
      { code: "C4.1", label: "Internal/external plastering, epoxy/vitrified flooring & false ceiling" },
      { code: "C4.2", label: "Doors, windows, rolling shutters, HVAC, lighting & plumbing" },
      { code: "C4.3", label: "Painting, gravel spreading / covers & architectural finish check", hold_point: "HC4" },
    ],
  },
  {
    key: "C5",
    code: "C5",
    label: "Testing & Inspection",
    short: "5. Testing / Inspection",
    visual_element: "Chevron 5",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 10,
    hold_point: "HC5",
    subtasks: [
      { code: "C5.1", label: "Functional tests (earth grid resistance, hydro-test, lux level, drainage)" },
      { code: "C5.2", label: "Joint client/QA snag-list inspection & rectification", hold_point: "HC5" },
    ],
  },
  {
    key: "C6",
    code: "C6",
    label: "Handed Over & Operational",
    short: "6. Handed Over / Operational",
    visual_element: "Chevron 6",
    done_color: "Purple",
    done_hex: "#7C3AED",
    weight: 10,
    hold_point: "HC6",
    subtasks: [
      { code: "C6.1", label: "As-built civil drawings & test certificates submitted" },
      { code: "C6.2", label: "Final takeover & put into continuous operation", hold_point: "HC6" },
    ],
  },
];

export const OM_TRACKER_STEPS: VisualStepTemplate[] = [
  {
    key: "O1",
    code: "O1",
    label: "Patrol & Thermography Inspection",
    short: "1. Patrol & Thermography",
    visual_element: "Chevron 1",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 15,
    hold_point: "HO1",
    subtasks: [
      { code: "O1.1", label: "Visual ground/drone patrol of spans, towers or switchyard bay" },
      { code: "O1.2", label: "IR thermography scan of clamps, joints & bushings under load" },
      { code: "O1.3", label: "Corona / acoustic inspection & vegetation clearance survey", hold_point: "HO1" },
    ],
  },
  {
    key: "O2",
    code: "O2",
    label: "Defect & Hotspot Classification",
    short: "2. Defect & Hotspot Log",
    visual_element: "Chevron 2",
    done_color: "Blue",
    done_hex: "#2563EB",
    weight: 15,
    hold_point: "HO2",
    subtasks: [
      { code: "O2.1", label: "Categorise observations (Critical / Major / Minor) with GPS photos" },
      { code: "O2.2", label: "Spares, tools & crew allocation for rectification", hold_point: "HO2" },
    ],
  },
  {
    key: "O3",
    code: "O3",
    label: "Shutdown Permit (PTW) & LOTO",
    short: "3. Shutdown PTW & LOTO",
    visual_element: "Chevron 3",
    done_color: "Gold",
    done_hex: "#EAB308",
    weight: 15,
    hold_point: "HO3",
    subtasks: [
      { code: "O3.1", label: "SLDC / OPTCL outage requisition & Permit-to-Work (PTW) issued" },
      { code: "O3.2", label: "Isolator opening, discharge rod application & portable earthing LOTO", hold_point: "HO3" },
    ],
  },
  {
    key: "O4",
    code: "O4",
    label: "Maintenance & Rectification Work",
    short: "4. Maintenance Execution",
    visual_element: "Chevron 4",
    done_color: "Red",
    done_hex: "#DC2626",
    weight: 25,
    hold_point: "HO4",
    subtasks: [
      { code: "O4.1", label: "Insulator cleaning/replacement, clamp re-torquing or ROW tree trimming" },
      { code: "O4.2", label: "Mechanism lubrication, silica gel / gasket replacement & oil top-up" },
      { code: "O4.3", label: "Supervisor quality verification of completed maintenance", hold_point: "HO4" },
    ],
  },
  {
    key: "O5",
    code: "O5",
    label: "Diagnostic Testing (IR / TFR / DGA)",
    short: "5. Diagnostic Tests",
    visual_element: "Chevron 5",
    done_color: "Teal",
    done_hex: "#0D9488",
    weight: 15,
    hold_point: "HO5",
    subtasks: [
      { code: "O5.1", label: "Tower Footing Resistance (TFR), IR, Tan-Delta or Oil BDV/DGA test" },
      { code: "O5.2", label: "Test results compared against CEA / IEC limits & approved", hold_point: "HO5" },
    ],
  },
  {
    key: "O6",
    code: "O6",
    label: "PTW Cancellation & Return to Service",
    short: "6. Return to Service",
    visual_element: "Chevron 6",
    done_color: "Purple",
    done_hex: "#7C3AED",
    weight: 15,
    hold_point: "HO6",
    subtasks: [
      { code: "O6.1", label: "Removal of temporary earths, tool count & PTW surrender" },
      { code: "O6.2", label: "Re-energisation & post-charging load check signed off", hold_point: "HO6" },
    ],
  },
];

export function statusNumericValue(status?: string): number {
  if (status === "completed") return 1.0;
  if (status === "in_progress") return 0.5;
  return 0.0; // not_started, hold, na
}

export function deriveStepStatusFromSubtasks(
  subtasks: Record<string, boolean> | undefined,
  templateSubtasks: VisualSubTaskTemplate[],
  currentStatus?: VisualStatus
): VisualStatus {
  if (currentStatus === "hold" || currentStatus === "na") return currentStatus;
  if (!subtasks || templateSubtasks.length === 0) return currentStatus || "not_started";
  let doneCount = 0;
  for (const st of templateSubtasks) {
    if (subtasks[st.code]) doneCount++;
  }
  if (doneCount === 0) return "not_started";
  if (doneCount >= templateSubtasks.length) return "completed";
  return "in_progress";
}

export function computeTowerProgress(tower: Record<string, any>): {
  pct: number;
  has_hold: boolean;
  hold_steps: string[];
  completed_count: number;
} {
  const milestones = tower.milestones || {};
  let weightedSum = 0;
  let totalWeight = 0;
  const hold_steps: string[] = [];
  let completed_count = 0;

  for (const m of LINE_MILESTONES) {
    const entry = milestones[m.key] || {};
    const status: VisualStatus = typeof entry === "string" ? (entry as VisualStatus) : entry.status || "not_started";
    if (status === "na") continue;
    totalWeight += m.weight;
    if (status === "hold") {
      hold_steps.push(m.short);
    } else {
      const val = statusNumericValue(status);
      weightedSum += val * m.weight;
      if (status === "completed") completed_count++;
    }
  }

  const pct = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 1000) / 10 : 0;
  return {
    pct,
    has_hold: hold_steps.length > 0 || Boolean(tower.hold_reason),
    hold_steps,
    completed_count,
  };
}

export function computeSubstationEquipmentProgress(eq: Record<string, any>): {
  pct: number;
  has_hold: boolean;
  hold_steps: string[];
  applicable_weight: number;
} {
  const steps = eq.steps || {};
  let weightedSum = 0;
  let applicableWeight = 0;
  const hold_steps: string[] = [];

  for (const s of SUBSTATION_STEPS) {
    const entry = steps[s.key] || {};
    const status: VisualStatus = typeof entry === "string" ? (entry as VisualStatus) : entry.status || "not_started";
    if (status === "na") continue; // Excluded from denominator per PDF Section 3.5 & 4.1
    applicableWeight += s.weight;
    if (status === "hold") {
      hold_steps.push(s.code);
    } else {
      weightedSum += statusNumericValue(status) * s.weight;
    }
  }

  const pct = applicableWeight > 0 ? Math.round((weightedSum / applicableWeight) * 1000) / 10 : 0;
  return {
    pct,
    has_hold: hold_steps.length > 0 || Boolean(eq.hold_reason),
    hold_steps,
    applicable_weight: applicableWeight,
  };
}

export function computeChevronPackageProgress(
  pkg: Record<string, any>,
  stepTemplates: VisualStepTemplate[] = CIVIL_CHEVRON_STEPS
): {
  pct: number;
  has_hold: boolean;
  hold_steps: string[];
} {
  const steps = pkg.steps || {};
  let weightedSum = 0;
  let applicableWeight = 0;
  const hold_steps: string[] = [];

  for (const s of stepTemplates) {
    const entry = steps[s.key] || {};
    const status: VisualStatus = typeof entry === "string" ? (entry as VisualStatus) : entry.status || "not_started";
    if (status === "na") continue;
    applicableWeight += s.weight;
    if (status === "hold") {
      hold_steps.push(s.code);
    } else {
      weightedSum += statusNumericValue(status) * s.weight;
    }
  }

  const pct = applicableWeight > 0 ? Math.round((weightedSum / applicableWeight) * 1000) / 10 : 0;
  return {
    pct,
    has_hold: hold_steps.length > 0 || Boolean(pkg.hold_reason),
    hold_steps,
  };
}

export function computeVisualTrackerSummary(tracker: Record<string, any>) {
  const sheets: Array<Record<string, any>> = Array.isArray(tracker?.sheets) ? tracker.sheets : [];
  const exceptions: Array<Record<string, any>> = [];

  let line_pct = 0;
  let line_count = 0;
  let line_towers_total = 0;
  let line_towers_completed = 0;
  let line_towers_hold = 0;
  const line_activity_breakdown: Array<{
    key: string;
    code: string;
    label: string;
    short: string;
    weight: number;
    done_hex: string;
    completed: number;
    in_progress: number;
    hold: number;
    not_started: number;
    total: number;
    pct: number;
  }> = LINE_MILESTONES.map((m) => ({
    key: m.key,
    code: m.code,
    label: m.label,
    short: m.short,
    weight: m.weight,
    done_hex: m.done_hex,
    completed: 0,
    in_progress: 0,
    hold: 0,
    not_started: 0,
    total: 0,
    pct: 0,
  }));

  let substation_pct = 0;
  let substation_count = 0;
  let substation_eq_total = 0;
  let substation_eq_charged = 0;
  const substation_step_breakdown = SUBSTATION_STEPS.map((s) => ({
    key: s.key,
    code: s.code,
    label: s.label,
    short: s.short,
    weight: s.weight,
    done_hex: s.done_hex,
    completed: 0,
    in_progress: 0,
    hold: 0,
    not_started: 0,
    total: 0,
    pct: 0,
  }));
  const bay_summaries: Array<{
    bay_id: string;
    sheet_id: string;
    name: string;
    code: string;
    voltage: string;
    pct: number;
    equipment_count: number;
    has_hold: boolean;
  }> = [];

  let civil_pct = 0;
  let civil_count = 0;
  let om_pct = 0;
  let om_count = 0;

  const enriched_sheets = sheets.map((sheet) => {
    if (sheet.type === "transmission_line") {
      const towers: Array<Record<string, any>> = Array.isArray(sheet.towers) ? sheet.towers : [];
      let sheetSum = 0;
      const enrichedTowers = towers.map((tw) => {
        const res = computeTowerProgress(tw);
        sheetSum += res.pct;
        line_towers_total++;
        if (res.pct >= 100) line_towers_completed++;
        if (res.has_hold) {
          line_towers_hold++;
          exceptions.push({
            id: `${sheet.id}_${tw.id}`,
            sheet_id: sheet.id,
            sheet_title: sheet.title,
            category: "Line",
            item_code: `Tower T${tw.number}`,
            item_name: `${tw.tower_type || "DA"}+${tw.body_ext ?? 0} (${tw.foundation_class || "N"})`,
            status: "HOLD",
            reason: tw.hold_reason || `Hold on ${res.hold_steps.join(", ") || "Foundation / RoW"}`,
            owner: tw.agency || "Line Team / Liaison",
            target_date: tw.target_date || "",
          });
        }
        for (let idx = 0; idx < LINE_MILESTONES.length; idx++) {
          const m = LINE_MILESTONES[idx];
          const entry = tw.milestones?.[m.key];
          const st: VisualStatus = typeof entry === "string" ? (entry as VisualStatus) : entry?.status || "not_started";
          if (st === "na") continue;
          line_activity_breakdown[idx].total++;
          if (st === "completed") line_activity_breakdown[idx].completed++;
          else if (st === "in_progress") line_activity_breakdown[idx].in_progress++;
          else if (st === "hold") line_activity_breakdown[idx].hold++;
          else line_activity_breakdown[idx].not_started++;
        }
        return { ...tw, computed_pct: res.pct, has_hold: res.has_hold, hold_steps: res.hold_steps };
      });
      const sheetPct = towers.length > 0 ? Math.round((sheetSum / towers.length) * 10) / 10 : 0;
      line_pct += sheetPct;
      line_count++;
      return { ...sheet, towers: enrichedTowers, computed_pct: sheetPct };
    }

    if (sheet.type === "substation") {
      const bays: Array<Record<string, any>> = Array.isArray(sheet.bays) ? sheet.bays : [];
      let eqSum = 0;
      let eqCount = 0;
      const enrichedBays = bays.map((bay) => {
        const eqList: Array<Record<string, any>> = Array.isArray(bay.equipment) ? bay.equipment : [];
        let baySum = 0;
        let bayHold = false;
        const enrichedEq = eqList.map((eq) => {
          const res = computeSubstationEquipmentProgress(eq);
          baySum += res.pct;
          eqSum += res.pct;
          eqCount++;
          substation_eq_total++;
          const s10 = eq.steps?.S10;
          const s10Status = typeof s10 === "string" ? s10 : s10?.status;
          if (s10Status === "completed") substation_eq_charged++;
          if (res.has_hold) {
            bayHold = true;
            exceptions.push({
              id: `${sheet.id}_${bay.id}_${eq.id}`,
              sheet_id: sheet.id,
              sheet_title: sheet.title,
              category: "Substation",
              item_code: `${bay.code || bay.name} · ${eq.tag || eq.type}`,
              item_name: eq.name || eq.type,
              status: "HOLD",
              reason: eq.hold_reason || `Hold at step ${res.hold_steps.join(", ")}`,
              owner: eq.owner || "Substation / Testing Team",
              target_date: eq.target_date || "",
            });
          }
          for (let idx = 0; idx < SUBSTATION_STEPS.length; idx++) {
            const s = SUBSTATION_STEPS[idx];
            const entry = eq.steps?.[s.key];
            const st: VisualStatus = typeof entry === "string" ? (entry as VisualStatus) : entry?.status || "not_started";
            if (st === "na") continue;
            substation_step_breakdown[idx].total++;
            if (st === "completed") substation_step_breakdown[idx].completed++;
            else if (st === "in_progress") substation_step_breakdown[idx].in_progress++;
            else if (st === "hold") substation_step_breakdown[idx].hold++;
            else substation_step_breakdown[idx].not_started++;
          }
          return { ...eq, computed_pct: res.pct, has_hold: res.has_hold, hold_steps: res.hold_steps };
        });
        const bayPct = eqList.length > 0 ? Math.round((baySum / eqList.length) * 10) / 10 : 0;
        bay_summaries.push({
          bay_id: bay.id,
          sheet_id: sheet.id,
          name: bay.name,
          code: bay.code || bay.name,
          voltage: bay.voltage || sheet.voltage || "400/220kV",
          pct: bayPct,
          equipment_count: eqList.length,
          has_hold: bayHold,
        });
        return { ...bay, equipment: enrichedEq, computed_pct: bayPct, has_hold: bayHold };
      });
      const sheetPct = eqCount > 0 ? Math.round((eqSum / eqCount) * 10) / 10 : 0;
      substation_pct += sheetPct;
      substation_count++;
      return { ...sheet, bays: enrichedBays, computed_pct: sheetPct };
    }

    if (sheet.type === "civil") {
      const packages: Array<Record<string, any>> = Array.isArray(sheet.packages) ? sheet.packages : [];
      const tplList: VisualStepTemplate[] =
        Array.isArray(sheet.step_templates) && sheet.step_templates.length > 0
          ? sheet.step_templates
          : CIVIL_CHEVRON_STEPS;
      let pkgSum = 0;
      const enrichedPkgs = packages.map((pkg) => {
        const res = computeChevronPackageProgress(pkg, tplList);
        pkgSum += res.pct;
        if (res.has_hold) {
          exceptions.push({
            id: `${sheet.id}_${pkg.id}`,
            sheet_id: sheet.id,
            sheet_title: sheet.title,
            category: sheet.short_tab || "Civil & Common",
            item_code: pkg.code || pkg.id,
            item_name: pkg.name,
            status: "HOLD",
            reason: pkg.hold_reason || `Hold on ${res.hold_steps.join(", ")}`,
            owner: pkg.owner || "Civil Execution Team",
            target_date: pkg.target_date || "",
          });
        }
        return { ...pkg, computed_pct: res.pct, has_hold: res.has_hold, hold_steps: res.hold_steps };
      });
      const sheetPct = packages.length > 0 ? Math.round((pkgSum / packages.length) * 10) / 10 : 0;
      civil_pct += sheetPct;
      civil_count++;
      return { ...sheet, step_templates: tplList, packages: enrichedPkgs, computed_pct: sheetPct };
    }

    // O&M, S&T or Custom Chevron tracker
    const packages: Array<Record<string, any>> = Array.isArray(sheet.packages) ? sheet.packages : [];
    const tplList: VisualStepTemplate[] =
      Array.isArray(sheet.step_templates) && sheet.step_templates.length > 0
        ? sheet.step_templates
        : OM_TRACKER_STEPS;
    let pkgSum = 0;
    const enrichedPkgs = packages.map((pkg) => {
      const res = computeChevronPackageProgress(pkg, tplList);
      pkgSum += res.pct;
      if (res.has_hold) {
        exceptions.push({
          id: `${sheet.id}_${pkg.id}`,
          sheet_id: sheet.id,
          sheet_title: sheet.title,
          category: sheet.short_tab || "O&M / Specialized",
          item_code: pkg.code || pkg.id,
          item_name: pkg.name,
          status: "HOLD",
          reason: pkg.hold_reason || `Hold on ${res.hold_steps.join(", ")}`,
          owner: pkg.owner || "O&M / S&T Engineer",
          target_date: pkg.target_date || "",
        });
      }
      return { ...pkg, computed_pct: res.pct, has_hold: res.has_hold, hold_steps: res.hold_steps };
    });
    const sheetPct = packages.length > 0 ? Math.round((pkgSum / packages.length) * 10) / 10 : 0;
    om_pct += sheetPct;
    om_count++;
    return { ...sheet, step_templates: tplList, packages: enrichedPkgs, computed_pct: sheetPct };
  });

  for (const act of line_activity_breakdown) {
    act.pct =
      act.total > 0
        ? Math.round(((act.completed * 1.0 + act.in_progress * 0.5) / act.total) * 1000) / 10
        : 0;
  }
  for (const st of substation_step_breakdown) {
    st.pct =
      st.total > 0
        ? Math.round(((st.completed * 1.0 + st.in_progress * 0.5) / st.total) * 1000) / 10
        : 0;
  }

  const final_line_pct = line_count > 0 ? Math.round((line_pct / line_count) * 10) / 10 : 0;
  const final_substation_pct = substation_count > 0 ? Math.round((substation_pct / substation_count) * 10) / 10 : 0;
  const final_civil_pct = civil_count > 0 ? Math.round((civil_pct / civil_count) * 10) / 10 : 0;
  const final_om_pct = om_count > 0 ? Math.round((om_pct / om_count) * 10) / 10 : 0;

  // Overall weighted project % across active categories
  let weightedOverallSum = 0;
  let weightedOverallDenom = 0;
  if (line_count > 0) {
    weightedOverallSum += final_line_pct * 35;
    weightedOverallDenom += 35;
  }
  if (substation_count > 0) {
    weightedOverallSum += final_substation_pct * 45;
    weightedOverallDenom += 45;
  }
  if (civil_count > 0) {
    weightedOverallSum += final_civil_pct * 15;
    weightedOverallDenom += 15;
  }
  if (om_count > 0) {
    weightedOverallSum += final_om_pct * 5;
    weightedOverallDenom += 5;
  }
  const project_overall_pct =
    weightedOverallDenom > 0 ? Math.round((weightedOverallSum / weightedOverallDenom) * 10) / 10 : 0;

  return {
    project_overall_pct,
    line_pct: final_line_pct,
    substation_pct: final_substation_pct,
    civil_pct: final_civil_pct,
    om_pct: final_om_pct,
    has_line: line_count > 0,
    has_substation: substation_count > 0,
    has_civil: civil_count > 0,
    has_om: om_count > 0,
    line_towers_total,
    line_towers_completed,
    line_towers_hold,
    substation_eq_total,
    substation_eq_charged,
    line_activity_breakdown,
    substation_step_breakdown,
    bay_summaries,
    exceptions,
    sheets: enriched_sheets,
  };
}

export function makeStepRecord(status: VisualStatus, template: VisualStepTemplate, extra: Record<string, any> = {}) {
  const subtasks: Record<string, boolean> = {};
  template.subtasks.forEach((st, idx) => {
    if (status === "completed") subtasks[st.code] = true;
    else if (status === "in_progress") subtasks[st.code] = idx < Math.ceil(template.subtasks.length / 2);
    else subtasks[st.code] = false;
  });
  return {
    status,
    subtasks,
    qa_signed: status === "completed",
    updated_at: extra.updated_at || today(),
    dpr_ref: extra.dpr_ref || "",
    remarks: extra.remarks || "",
  };
}

// ============================================================================
// UNIVERSAL EPC PROJECT VISUAL BUILDER: DOMAINS & MODULAR COMPONENT CATALOG
// Supports O&M, Electrical Grid Substation, Transmission Line, Railway OHE,
// Civil Buildings, Civil Roads, or a hybrid mixture of any components:
// (Foundations, Masts, Electrification, SSP, TSS, Civil Track Laying, S&T, etc.)
// ============================================================================

export const RAILWAY_OHE_STEPS: VisualStepTemplate[] = [
  {
    key: "excavation",
    code: "R1",
    label: "Pegging & OHE Foundation Excavation",
    short: "Excavation",
    visual_element: "Base rectangle",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 15,
    hold_point: "HR1",
    subtasks: [
      { code: "R1.1", label: "LOP / Pegging survey & track-center implantation check" },
      { code: "R1.2", label: "OHE mast / portal pit excavation alongside track" },
      { code: "R1.3", label: "Soil bearing & depth clearance by Railway Engineer", hold_point: "HR1" },
    ],
  },
  {
    key: "foundation",
    code: "R2",
    label: "Mast / Portal Foundation Concreting & Grouting",
    short: "Foundations",
    visual_element: "Square body",
    done_color: "Blue",
    done_hex: "#2563EB",
    weight: 25,
    hold_point: "HR2",
    subtasks: [
      { code: "R2.1", label: "Core-hole / anchor bolt foundation M20/M25 concreting" },
      { code: "R2.2", label: "Curing, cube test & muffler / coping finishing", hold_point: "HR2" },
    ],
  },
  {
    key: "erection",
    code: "R3",
    label: "BFB / RSJ / TTC Mast & Portal Erection",
    short: "Masts Erection",
    visual_element: "Triangular roof",
    done_color: "Red",
    done_hex: "#DC2626",
    weight: 25,
    hold_point: "HR3",
    subtasks: [
      { code: "R3.1", label: "Mast / portal upright erection with traffic block / crane" },
      { code: "R3.2", label: "Implantation, super-elevation & plumb grouting sign-off", hold_point: "HR3" },
    ],
  },
  {
    key: "tack_welding",
    code: "R4",
    label: "Cantilever Assembly, Bracket & Insulators",
    short: "Cantilever",
    visual_element: "Peak star",
    done_color: "Gold",
    done_hex: "#EAB308",
    weight: 8,
    hold_point: "HR4",
    subtasks: [
      { code: "R4.1", label: "25kV composite stay/bracket insulator & swivel bracket mounting" },
      { code: "R4.2", label: "Dropper, register arm & steady arm adjustment", hold_point: "HR4" },
    ],
  },
  {
    key: "earthing",
    code: "R5",
    label: "Structure Bonding, Rail Earthing & Return",
    short: "Bonding & Earth",
    visual_element: "Base zig-zag",
    done_color: "Red",
    done_hex: "#DC2626",
    weight: 5,
    hold_point: "HR5",
    subtasks: [
      { code: "R5.1", label: "Structure-to-rail earth bond, longitudinal & cross bonding" },
      { code: "R5.2", label: "Earth pit resistance (<= 10 Ω) & ATD earthing verified", hold_point: "HR5" },
    ],
  },
  {
    key: "stringing",
    code: "R6",
    label: "25kV Contact & Catenary Wire Electrification Stringing",
    short: "Electrification",
    visual_element: "Span swoosh",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 15,
    hold_point: "HR6",
    subtasks: [
      { code: "R6.1", label: "Catenary (65 sqmm) & grooved copper contact wire (107 sqmm) wiring" },
      { code: "R6.2", label: "Auto-Tensioning Device (ATD), stagger (+/-200mm) & contact height check", hold_point: "HR6" },
    ],
  },
  {
    key: "testing",
    code: "R7",
    label: "Tower Wagon (TW) Trial, SED & S&T Immunisation",
    short: "TW Trial (T)",
    visual_element: "Badge T",
    done_color: "Teal",
    done_hex: "#0D9488",
    weight: 4,
    hold_point: "HR7",
    subtasks: [
      { code: "R7.1", label: "Pantograph clearance, section insulator & ATD movement check" },
      { code: "R7.2", label: "25kV Megger IR test & S&T track-circuit/telecom immunisation", hold_point: "HR7" },
    ],
  },
  {
    key: "commissioning",
    code: "R8",
    label: "EIG / CRS Inspection & 25kV AC Charging",
    short: "25kV Charged (C)",
    visual_element: "Badge C",
    done_color: "Purple",
    done_hex: "#7C3AED",
    weight: 3,
    hold_point: "HR8",
    subtasks: [
      { code: "R8.1", label: "EIG / CRS statutory sanction & public caution notice" },
      { code: "R8.2", label: "25kV AC OHE charging from TSS/SSP & electric loco trial run", hold_point: "HR8" },
    ],
  },
];

export const CIVIL_ROADS_TRACK_STEPS: VisualStepTemplate[] = [
  {
    key: "C1",
    code: "RT1",
    label: "Survey, Alignment & ROW Clearing",
    short: "1. Survey & Clearing",
    visual_element: "Chevron 1",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 12,
    hold_point: "HRT1",
    subtasks: [
      { code: "RT1.1", label: "Centerline DGPS survey, chainage pillars & L-section approval" },
      { code: "RT1.2", label: "ROW clearing, utility shifting & OGL joint recording", hold_point: "HRT1" },
    ],
  },
  {
    key: "C2",
    code: "RT2",
    label: "Earthwork, Embankment & Subgrade / Blanket",
    short: "2. Earthwork & Subgrade",
    visual_element: "Chevron 2",
    done_color: "Blue",
    done_hex: "#2563EB",
    weight: 22,
    hold_point: "HRT2",
    subtasks: [
      { code: "RT2.1", label: "Embankment filling, watering & 97%/98% MDD compaction" },
      { code: "RT2.2", label: "Subgrade / Railway formation blanket layer & CBR/EV2 test", hold_point: "HRT2" },
    ],
  },
  {
    key: "C3",
    code: "RT3",
    label: "Culverts, Bridges, Drains & Retaining Walls",
    short: "3. Culverts & Drainage",
    visual_element: "Chevron 3",
    done_color: "Teal",
    done_hex: "#0D9488",
    weight: 18,
    hold_point: "HRT3",
    subtasks: [
      { code: "RT3.1", label: "RCC box/pipe culverts, minor bridges & side drains" },
      { code: "RT3.2", label: "RE wall / protection works & hydraulic clearance", hold_point: "HRT3" },
    ],
  },
  {
    key: "C4",
    code: "RT4",
    label: "GSB / WMM Base OR Ballast Bed & PSC Sleepers",
    short: "4. Base / Ballast & Sleepers",
    visual_element: "Chevron 4",
    done_color: "Gold",
    done_hex: "#EAB308",
    weight: 20,
    hold_point: "HRT4",
    subtasks: [
      { code: "RT4.1", label: "GSB/WMM layer compaction OR 65mm track ballast spreading" },
      { code: "RT4.2", label: "PSC monoblock sleeper laying at 1660 Nos/km spacing", hold_point: "HRT4" },
    ],
  },
  {
    key: "C5",
    code: "RT5",
    label: "Bituminous / PQC Pavement OR 60kg Rail Linking & Welding",
    short: "5. Pavement / Track Laying",
    visual_element: "Chevron 5",
    done_color: "Red",
    done_hex: "#DC2626",
    weight: 18,
    hold_point: "HRT5",
    subtasks: [
      { code: "RT5.1", label: "DBM/BC or PQC concrete pavement OR 60kg UIC rail linking & FBW/AT welding" },
      { code: "RT5.2", label: "Tamping machine packing, destressing & USFD weld testing", hold_point: "HRT5" },
    ],
  },
  {
    key: "C6",
    code: "RT6",
    label: "Safety Furniture, Testing & Traffic / CRS Opening",
    short: "6. Testing & Commissioning",
    visual_element: "Chevron 6",
    done_color: "Purple",
    done_hex: "#7C3AED",
    weight: 10,
    hold_point: "HRT6",
    subtasks: [
      { code: "RT6.1", label: "Signage, crash barriers, track parameters / oscillation trial" },
      { code: "RT6.2", label: "Final safety audit & commissioning for traffic", hold_point: "HRT6" },
    ],
  },
];

export const RAILWAY_ST_STEPS: VisualStepTemplate[] = [
  {
    key: "C1",
    code: "ST1",
    label: "Cable Route Survey, Trenching & HDD",
    short: "1. Trenching & HDD",
    visual_element: "Chevron 1",
    done_color: "Green",
    done_hex: "#16A34A",
    weight: 18,
    hold_point: "HST1",
    subtasks: [
      { code: "ST1.1", label: "Joint cable route survey & utility clearance" },
      { code: "ST1.2", label: "1.2m cable trench excavation, DWC/GI pipe & track HDD crossings", hold_point: "HST1" },
    ],
  },
  {
    key: "C2",
    code: "ST2",
    label: "6-Quad, OFC & Signalling Cable Laying",
    short: "2. Signalling & OFC Cabling",
    visual_element: "Chevron 2",
    done_color: "Blue",
    done_hex: "#2563EB",
    weight: 20,
    hold_point: "HST2",
    subtasks: [
      { code: "ST2.1", label: "Signalling cable, 6-Quad telecom & 24F OFC laying + Megger/OTDR test" },
      { code: "ST2.2", label: "Brick protection, warning tape, backfilling & route markers", hold_point: "HST2" },
    ],
  },
  {
    key: "C3",
    code: "ST3",
    label: "Outdoor Location Boxes, Signals & Point Machines",
    short: "3. Signals, Points & MSDAC",
    visual_element: "Chevron 3",
    done_color: "Red",
    done_hex: "#DC2626",
    weight: 22,
    hold_point: "HST3",
    subtasks: [
      { code: "ST3.1", label: "Apparatus cases (Location Boxes), LED signal units & foundations" },
      { code: "ST3.2", label: "IRS Electric Point Machines, MSDAC axle counters & track bonding", hold_point: "HST3" },
    ],
  },
  {
    key: "C4",
    code: "ST4",
    label: "Indoor Electronic Interlocking (EI), Relay Racks & IPS",
    short: "4. Indoor EI, Relays & IPS",
    visual_element: "Chevron 4",
    done_color: "Gold",
    done_hex: "#EAB308",
    weight: 18,
    hold_point: "HST4",
    subtasks: [
      { code: "ST4.1", label: "Electronic Interlocking (EI) CPU rack, VDU panel & IPS power supply" },
      { code: "ST4.2", label: "CT rack termination, wiring & data-logger integration", hold_point: "HST4" },
    ],
  },
  {
    key: "C5",
    code: "ST5",
    label: "25kV AC Immunisation, Bell Test & Factory/Site FAT",
    short: "5. Bell Test & Selection Table",
    visual_element: "Chevron 5",
    done_color: "Teal",
    done_hex: "#0D9488",
    weight: 12,
    hold_point: "HST5",
    subtasks: [
      { code: "ST5.1", label: "100% wire-to-wire bell test, earth leak & 25kV AC immunisation check" },
      { code: "ST5.2", label: "Route Control Chart / Selection Table simulation & RDSO safety test", hold_point: "HST5" },
    ],
  },
  {
    key: "C6",
    code: "ST6",
    label: "NI Block, CRS Sanction & EI Commissioning",
    short: "6. NI Block & Commissioning",
    visual_element: "Chevron 6",
    done_color: "Purple",
    done_hex: "#7C3AED",
    weight: 10,
    hold_point: "HST6",
    subtasks: [
      { code: "ST6.1", label: "Non-Interlocked (NI) block cut-over & joint S&T/Traffic point trial" },
      { code: "ST6.2", label: "Safety certificate signed & EI system commissioned", hold_point: "HST6" },
    ],
  },
];

export interface VisualDomainPreset {
  key: string;
  name: string;
  label: string;
  short: string;
  description: string;
  badge: string;
  default_components: string[];
  recommended_components: string[];
}

export interface VisualComponentTemplate {
  key: string;
  name: string;
  label: string;
  short_tab: string;
  category: string;
  sheet_type: "transmission_line" | "substation" | "civil" | "om";
  grammar_badge: string;
  description: string;
  default_config: Record<string, any>;
}

export const VISUAL_DOMAIN_CATALOG: VisualDomainPreset[] = [
  {
    key: "hybrid_custom",
    name: "Hybrid / Multi-Disciplinary EPC Project (Custom Mix)",
    label: "Hybrid / Custom Mix",
    short: "Hybrid / Custom Mix",
    description: "Pick and combine any mix of Foundations, Masts, Electrification, SSP, TSS, Substation Bays, Towers, Civil Track Laying, Buildings, Roads, S&T, and O&M.",
    badge: "Mix Any Components",
    default_components: ["foundations", "masts", "electrification", "tss", "ssp", "civil_track_laying", "s_and_t"],
    recommended_components: ["foundations", "masts", "electrification", "tss", "ssp", "civil_track_laying", "s_and_t"],
  },
  {
    key: "railway_ohe",
    name: "Railway Electrification (25kV AC OHE, TSS, SSP, Track & S&T)",
    label: "Railway OHE & Track",
    short: "Railway OHE & Track",
    description: "Complete Railway Composite EPC visual tracking: OHE Foundations, Masts & Portals, 25kV Contact/Catenary Electrification, Traction Substation (TSS), Sectioning Posts (SSP/SP), Civil Track Laying, and S&T.",
    badge: "CORE / RVNL / IRCON",
    default_components: ["foundations", "masts", "electrification", "tss", "ssp", "civil_track_laying", "s_and_t"],
    recommended_components: ["foundations", "masts", "electrification", "tss", "ssp", "civil_track_laying", "s_and_t"],
  },
  {
    key: "grid_substation",
    name: "Electrical Grid Substation (400kV / 220kV / 132kV / 33kV AIS & GIS)",
    label: "Electrical Grid Substation",
    short: "Electrical Grid Substation",
    description: "Switchyard Busbar SLD + S1–S10 Bay Equipment Tiles (ICT, CB, CT, CVT, ISO, LA, CRP/SAS), Control Room & Plinth Foundations.",
    badge: "EHV / HV Switchyard",
    default_components: ["grid_substation_bays", "foundations", "civil_buildings", "om_patrol"],
    recommended_components: ["grid_substation_bays", "foundations", "civil_buildings", "om_patrol"],
  },
  {
    key: "transmission_line",
    name: "EHV / HV Transmission Line (765kV / 400kV / 220kV / 132kV / 33kV)",
    label: "Transmission Line",
    short: "Transmission Line",
    description: "House-per-Tower visual corridor chart (L4–L11: Excavation, Foundation, Tower Erection, Tack Weld, Earthing, Stringing, Testing & Charging).",
    badge: "House-per-Tower",
    default_components: ["transmission_towers", "foundations", "om_patrol"],
    recommended_components: ["transmission_towers", "foundations", "om_patrol"],
  },
  {
    key: "civil_buildings",
    name: "Civil Buildings, Industrial Plants & Control Complexes",
    label: "Civil Buildings",
    short: "Civil Buildings",
    description: "6-Step Chevron tracking for Control Rooms, Substation Buildings, Transit Camps, Structural Framing, MEP Finishing & Handover.",
    badge: "Buildings & MEP",
    default_components: ["civil_buildings", "foundations"],
    recommended_components: ["civil_buildings", "foundations"],
  },
  {
    key: "civil_roads",
    name: "Civil Roads, Highways, Bridges & Earthwork Corridors",
    label: "Civil Roads & Bridges",
    short: "Civil Roads & Bridges",
    description: "Chainage & package chevrons for Survey, Embankment, Culverts/Bridges, GSB/WMM Base, Bituminous/PQC Pavement & Road Safety.",
    badge: "Highways & Civil",
    default_components: ["civil_roads", "foundations"],
    recommended_components: ["civil_roads", "foundations"],
  },
  {
    key: "om",
    name: "Operation & Maintenance (O&M), Patrol & Diagnostic Audits",
    label: "O&M & Diagnostics",
    short: "O&M & Diagnostics",
    description: "Patrol & IR Thermography, Defect Log, Shutdown PTW/LOTO, Rectification, TFR/DGA Diagnostic Tests & Return to Service.",
    badge: "O&M Lifecycle",
    default_components: ["om_patrol"],
    recommended_components: ["om_patrol"],
  },
];

export const VISUAL_COMPONENT_CATALOG: VisualComponentTemplate[] = [
  {
    key: "foundations",
    name: "Foundations (Tower / Mast / Equipment Plinths & Pile Caps)",
    label: "Foundations (Tower / Mast / Plinths)",
    short_tab: "Foundations",
    category: "Civil & Foundations",
    sheet_type: "civil",
    grammar_badge: "6-Step Chevrons (C1–C6)",
    description: "Soil investigation, pit excavation, PCC, stub/anchor-bolt setting, RCC concreting (M20/M25/M30), backfilling & cube strength clearance.",
    default_config: {
      type: "civil",
      component_key: "foundations",
      short_tab: "Foundations",
      title: "Foundations — Tower, Mast & Equipment Plinth Foundations",
      subtitle: "Excavation, Stub / Anchor Bolt Setting, RCC Concreting, Curing & Cube Acceptance",
      voltage: "Civil Foundations",
      package_names:
        "Soil Investigation & Pit Marking, Open / Wet / Rock Pit Excavation & Shoring, PCC Levelling & Stub / Anchor Template Setting, Reinforcement Cage & Formwork Alignment, RCC M25/M30 Concreting & Cube Testing, Compacted Backfilling, Coping & Muffler Finish",
    },
  },
  {
    key: "masts",
    name: "Masts & Portals (Railway OHE Masts / Lattice Towers / Gantries)",
    label: "Masts & Portals (Railway OHE Masts)",
    short_tab: "Masts & Portals",
    category: "Railway OHE & Line Structures",
    sheet_type: "transmission_line",
    grammar_badge: "House-per-Mast (R1–R8)",
    description: "Railway OHE BFB/RSJ/TTC Masts, Portal Uprights, Boom Erection, Cantilever Bracket Assembly & Structure-to-Rail Bonding.",
    default_config: {
      type: "transmission_line",
      component_key: "masts",
      short_tab: "Masts & Portals",
      unit_label: "Mast",
      unit_prefix: "M",
      title: "OHE Masts, Portals & Cantilever Structures (House-per-Mast Chart)",
      subtitle: "25kV AC Railway OHE · Mast Foundation, Upright Erection, Cantilever Bracket & Rail Earth Bonding",
      voltage: "25kV AC OHE",
      tower_count: 24,
      line_length_km: 1.6,
      start_gantry: "KM 100/01 (Station Limit A)",
      end_gantry: "KM 101/24 (Section Limit B)",
      step_templates: RAILWAY_OHE_STEPS,
    },
  },
  {
    key: "electrification",
    name: "Electrification (25kV AC OHE Catenary & Contact Wire / HV Stringing)",
    label: "Electrification (25kV AC OHE / Wiring)",
    short_tab: "Electrification",
    category: "Railway OHE & Line Stringing",
    sheet_type: "transmission_line",
    grammar_badge: "Span & Wiring Chart",
    description: "Catenary & Contact Wire Payout, Auto-Tensioning Devices (ATD), Droppering, Stagger Adjustment, Tower Wagon Trial & 25kV Charging.",
    default_config: {
      type: "transmission_line",
      component_key: "electrification",
      short_tab: "Electrification",
      unit_label: "OHE Loc",
      unit_prefix: "OHE",
      title: "25kV AC OHE Electrification — Contact & Catenary Wiring Tracker",
      subtitle: "Tension Length Wiring, Dropper Clipping, ATD Regulation, Tower Wagon Trial & EIG/CRS Charging",
      voltage: "25kV AC 50Hz",
      tower_count: 20,
      line_length_km: 15.0,
      start_gantry: "TSS Feeding Post (FP-01)",
      end_gantry: "Neutral Section (SP-01)",
      step_templates: RAILWAY_OHE_STEPS,
    },
  },
  {
    key: "ssp",
    name: "SSP / SP (Sub-Sectioning & Paralleling Post / Sectioning Post)",
    label: "SSP / SP (Sectioning & Paralleling Post)",
    short_tab: "SSP / SP",
    category: "Railway Traction Power",
    sheet_type: "substation",
    grammar_badge: "Bay SLD + S1–S10 Tiles",
    description: "25kV AC Single-Phase Interrupter Bays, Bridging Interrupter, Auxiliary Transformer (AT), PT, LA, RTU/SCADA & Marshalling Kiosk.",
    default_config: {
      type: "substation",
      component_key: "ssp",
      short_tab: "SSP / SP",
      title: "25kV AC SSP & SP — Sub-Sectioning & Paralleling Post Equipment Matrix",
      subtitle: "25kV Vacuum/SF6 Interrupters, Bridging BM, 25kV/240V Aux Transformer, LA, PT & SCADA RTU",
      voltage: "25kV AC 1-Ph",
      bay_names:
        "SSP-01 UP Line Paralleling & Sectioning Bay, SSP-01 DN Line Paralleling & Sectioning Bay, SP-01 Neutral Section Bridging Interrupter Bay, SSP-02 UP/DN Interrupter & SCADA RTU Bay",
    },
  },
  {
    key: "tss",
    name: "TSS (132/25kV or 220/25kV Railway Traction Sub-Station)",
    label: "TSS (132/25kV Traction Sub-Station)",
    short_tab: "TSS",
    category: "Railway Traction Power",
    sheet_type: "substation",
    grammar_badge: "Bay SLD + S1–S10 Tiles",
    description: "2×21.6/30.24MVA Scott/Single-Phase Traction Transformers, 132/220kV Primary Bays, 25kV Feeding Post (FP) Circuit Breakers, Capacitor Bank & SCADA.",
    default_config: {
      type: "substation",
      component_key: "tss",
      short_tab: "TSS",
      title: "132/25kV Traction Sub-Station (TSS) & Feeding Post (FP) Bay Tracker",
      subtitle: "2×30.24MVA Traction Transformers, 132kV Incoming Bays, 25kV Feeder Breakers, Harmonic Filter / Cap Bank & SCADA",
      voltage: "132/25kV AC",
      bay_names:
        "132kV Grid Incoming Bay-1, 30.24MVA Traction Transformer Bay-1 (TT-1), 30.24MVA Traction Transformer Bay-2 (TT-2), 25kV Feeding Post (FP) UP & DN Track Bay, 25kV Shunt Capacitor Bank & Auxiliary Bay",
    },
  },
  {
    key: "civil_track_laying",
    name: "Civil Track Laying (Earthwork, Blanket, Ballast, PSC Sleepers & 60kg Rail)",
    label: "Civil Track Laying (Ballast, Sleepers & Rail)",
    short_tab: "Civil Track Laying",
    category: "Railway & Civil Track",
    sheet_type: "civil",
    grammar_badge: "6-Step Track Chevrons",
    description: "Formation earthwork, blanket layer, minor bridges, 65mm track ballast bed, PSC sleeper laying, 60kg UIC rail linking, FBW/AT welding & tamping.",
    default_config: {
      type: "civil",
      component_key: "civil_track_laying",
      short_tab: "Civil Track Laying",
      title: "Civil Track Laying — Formation, Ballast, PSC Sleepers & 60kg Rail Linking",
      subtitle: "Earthwork & Blanket, Bridges/Culverts, Track Ballast, PSC Sleeper Laying, Rail Flash-Butt Welding & Tamping",
      voltage: "Broad Gauge 1676mm",
      step_templates: CIVIL_ROADS_TRACK_STEPS,
      package_names:
        "Earthwork Formation, Compaction & Blanket Layer, Minor Bridges, RUBs & Trackside Drainage, Track Ballast Supply & Bottom Ballast Spreading, PSC Monoblock Sleeper Laying & Elastic Rail Clips, 60kg UIC Rail Linking, Flash-Butt / AT Welding & USFD, Points & Crossings (Turnouts), Tamping & Destressing",
    },
  },
  {
    key: "s_and_t",
    name: "S&T (Signalling & Telecommunication — EI, Point Machines, MSDAC & OFC)",
    label: "S&T (Signalling, EI, Point Machines & OFC)",
    short_tab: "S&T",
    category: "Railway Signalling & Telecom",
    sheet_type: "civil",
    grammar_badge: "6-Step S&T Chevrons",
    description: "Trenching, 6-Quad & 24F OFC Cabling, Location Boxes, LED Signals, Electric Point Machines, MSDAC Axle Counters, Electronic Interlocking (EI) & CRS.",
    default_config: {
      type: "civil",
      component_key: "s_and_t",
      short_tab: "S&T",
      title: "S&T — Railway Signalling, Electronic Interlocking (EI) & Telecom Tracker",
      subtitle: "6-Quad/OFC Cabling, Location Boxes, LED Signals, IRS Point Machines, MSDAC, Indoor EI Rack & 25kV AC Immunisation",
      voltage: "EI & 24F OFC",
      step_templates: RAILWAY_ST_STEPS,
      package_names:
        "Outdoor Signalling Cable Trenching, HDD & Laying, 6-Quad Telecom & 24F OFC Splicing + STM/SDH Hut, Outdoor Location Boxes (Apparatus Cases) & Colour Light LED Signals, IRS Electric Point Machines & Clamp Lock Turnouts, Multi-Section Digital Axle Counters (MSDAC) & Track Circuits, Indoor Electronic Interlocking (EI), VDU, IPS & Data Logger",
    },
  },
  {
    key: "transmission_towers",
    name: "Transmission Line Towers (EHV/HV 400kV / 220kV / 132kV / 33kV)",
    label: "Transmission Line Towers (EHV / HV)",
    short_tab: "Transmission Line",
    category: "Power Transmission",
    sheet_type: "transmission_line",
    grammar_badge: "House-per-Tower (L4–L11)",
    description: "Lattice Towers (DA/DB/DC/DD), Pit Excavation, Stub Concreting, Superstructure Erection, Tack Welding, Earthing, ACSR/OPGW Stringing & Charging.",
    default_config: {
      type: "transmission_line",
      component_key: "transmission_towers",
      short_tab: "Transmission Line",
      title: "220kV / 132kV D/C Transmission Line — House-per-Tower Progress Chart",
      subtitle: "8 Visual Elements per Tower (Excavation, Foundation, Erection, Tack Weld, Earthing, Stringing, Testing & Charging)",
      voltage: "220kV D/C",
      tower_count: 24,
      line_length_km: 8.5,
      start_gantry: "Sending Substation Gantry",
      end_gantry: "Receiving Substation Gantry",
    },
  },
  {
    key: "grid_substation_bays",
    name: "Electrical Grid Substation Bays (400kV / 220kV / 132kV / 33kV Switchyard)",
    label: "Electrical Grid Substation Bays",
    short_tab: "Grid Substation",
    category: "Power Substation",
    sheet_type: "substation",
    grammar_badge: "Busbar SLD + S1–S10 Tiles",
    description: "Switchyard Busbar SLD and S1–S10 Equipment Tiles for ICT/Power Transformers, SF6 Circuit Breakers, Isolators, CT, CVT, LA, BPI, MK & IEC 61850 CRP.",
    default_config: {
      type: "substation",
      component_key: "grid_substation_bays",
      short_tab: "Grid Substation",
      title: "Electrical Grid Substation — Switchyard SLD & Bay Equipment Matrix",
      subtitle: "S1–S10 Equipment Progress across ICT Bays, Feeder Bays, Bus Coupler & SAS Protection Panels",
      voltage: "220/132/33kV",
      bay_names:
        "Incoming Line Feeder Bay-1, Power Transformer / ICT Bay-1, Power Transformer / ICT Bay-2, Bus Coupler & Transfer Bay, Outgoing Feeder Bay-2",
    },
  },
  {
    key: "civil_buildings",
    name: "Civil Buildings (Control Room, GIS Hall, TSS Building & Staff Quarters)",
    label: "Civil Buildings (Control Room & Complexes)",
    short_tab: "Civil Buildings",
    category: "Civil Infrastructure",
    sheet_type: "civil",
    grammar_badge: "6-Step Building Chevrons",
    description: "RCC Foundations, Columns & Slab Framing, Masonry, Cable Trenches, Epoxy/Anti-Static Flooring, HVAC, Fire Alarm & Building Handover.",
    default_config: {
      type: "civil",
      component_key: "civil_buildings",
      short_tab: "Civil Buildings",
      title: "Civil Buildings — Control Room, GIS / Relay Hall & Utility Complex",
      subtitle: "6-Step Chevron Tracker (Site Prep, Substructure, Superstructure, MEP/Finishing, Testing & Handover)",
      voltage: "Civil Buildings",
      package_names:
        "Main Control Room & SAS / EI Relay Building, Battery Room, Charger Room & Aux LT Switchgear Hall, Indoor GIS / Switchgear Hall & EOT Crane Girders, Cable Basement, Indoor RCC Trenches & Fire Barriers, HVAC, Vesda Smoke Detection, Access Control & Lighting, Administrative Block, Security Complex & Transit Quarters",
    },
  },
  {
    key: "civil_roads",
    name: "Civil Roads, Bridges, Drainage & Earthwork",
    label: "Civil Roads, Bridges & Drainage",
    short_tab: "Civil Roads",
    category: "Civil Infrastructure",
    sheet_type: "civil",
    grammar_badge: "6-Step Road Chevrons",
    description: "Earthwork Grading, Subgrade, Culverts & Storm Drains, GSB/WMM Base Course, PQC Concrete / Bituminous Pavement & Compound Wall.",
    default_config: {
      type: "civil",
      component_key: "civil_roads",
      short_tab: "Civil Roads",
      title: "Civil Roads, Culverts, Drainage & Boundary Infrastructure",
      subtitle: "Survey & Clearing, Earthwork Subgrade, Culverts/Drains, GSB/WMM Base, PQC/Bituminous Pavement & Safety",
      voltage: "Roads & Civil",
      step_templates: CIVIL_ROADS_TRACK_STEPS,
      package_names:
        "Site Grading, Embankment & Subgrade Compaction, Heavy-Duty Approach Road & Transformer Haulage Track, Internal Concrete Patrol Roads (7m / 3.5m Carriageway), RCC Box Culverts, Storm Water Drains & Rainwater Harvesting, Precast RCC Compound Boundary Wall & Chain-Link Fencing, Road Illumination, Crash Barriers & Signage",
    },
  },
  {
    key: "om_patrol",
    name: "O&M, Thermography Patrol, Testing & Statutory Clearances (CEIG / CRS)",
    label: "O&M, Thermography Patrol & Clearances",
    short_tab: "O&M & Patrol",
    category: "O&M & Commissioning",
    sheet_type: "om",
    grammar_badge: "6-Step O&M Chevrons (O1–O6)",
    description: "Drone/IR Thermography Patrol, Hotspot Defect Log, Shutdown PTW & LOTO, Maintenance Execution, TFR/Oil DGA/IR Diagnostics & Statutory Handover.",
    default_config: {
      type: "om",
      component_key: "om_patrol",
      short_tab: "O&M & Patrol",
      title: "O&M, Diagnostic Testing & Statutory Clearance Tracker",
      subtitle: "O1–O6 Lifecycle: Patrol & Thermography, Defect Log, PTW/LOTO, Rectification, Diagnostics & Return to Service",
      voltage: "O&M & Statutory",
      package_names:
        "Line / OHE Corridor Drone & IR Thermography Patrol, Earth Resistance (TFR <= 10 Ω) & Grid Continuity Audit, Transformer / ICT Oil BDV, DGA, Tan-Delta & SFRA Diagnostics, Protection Relay Coordination, SCADA & Telecom Link Audit, Statutory CEIG / EIG / CRS Inspection & PTCC Clearances, Mandatory Spares Handover & Emergency Breakdown Readiness",
    },
  },
];

