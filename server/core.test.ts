import test from "node:test";
import assert from "node:assert/strict";
import {
  computePreCosting,
  combineUnbilledDprs,
  computeRaBillPure,
  maskData,
  renderTemplateString,
  evaluateHrPortalAccess,
  deriveRoleFromDesignation,
  validateAttendanceSubmission,
  wrapWithCompanyLetterhead,
  computeProjectKpiSummary,
  SOOTHING_THEMES,
  computeTowerProgress,
  computeSubstationEquipmentProgress,
  computeVisualTrackerSummary,
  LINE_MILESTONES,
  SUBSTATION_STEPS,
  makeStepRecord,
} from "./core.ts";

test("Pictorial Progress Tracking computes exact PDF worked examples for Line Tower and Substation Equipment", () => {
  // Worked example 1 (PDF Page 26):
  // Tower T8 has Excavation Completed (green, 1.0 * 15 = 15), Foundation Completed (blue, 1.0 * 30 = 30),
  // Erection Under Progress (yellow, 0.5 * 25 = 12.5), everything else Not Started (0).
  // Expected Tower T8 % = 15 + 30 + 12.5 = 57.5%
  const t8 = {
    id: "tw8",
    number: 8,
    tower_type: "DC",
    body_ext: 6,
    foundation_class: "W",
    milestones: {
      excavation: { status: "completed" },
      foundation: { status: "completed" },
      erection: { status: "in_progress" },
      tack_welding: { status: "not_started" },
      earthing: { status: "not_started" },
      stringing: { status: "not_started" },
      testing: { status: "not_started" },
      commissioning: { status: "not_started" },
    },
  };
  const resT8 = computeTowerProgress(t8);
  assert.equal(resT8.pct, 57.5);
  assert.equal(resT8.has_hold, false);

  // Worked example 2 (PDF Page 26):
  // Circuit Breaker with S1 (10%), S2 (8%), S3 (7%) Completed, S4 (25%) Under Progress, S5–S10 Not Started.
  // Expected CB % = 10 + 8 + 7 + (0.5 * 25) = 37.5%
  const cb = {
    id: "eq_cb",
    type: "CB",
    name: "420kV SF6 Circuit Breaker",
    steps: {
      S1: { status: "completed" },
      S2: { status: "completed" },
      S3: { status: "completed" },
      S4: { status: "in_progress" },
      S5: { status: "not_started" },
      S6: { status: "not_started" },
      S7: { status: "not_started" },
      S8: { status: "not_started" },
      S9: { status: "not_started" },
      S10: { status: "not_started" },
    },
  };
  const resCb = computeSubstationEquipmentProgress(cb);
  assert.equal(resCb.pct, 37.5);
  assert.equal(resCb.applicable_weight, 100);

  // N/A denominator exclusion test (PDF Page 19 & 26):
  // Power Transformer (ICT) has no lattice support structure (S2 = N/A, weight 8 excluded -> applicable weight 92)
  const ict = {
    id: "eq_ict",
    type: "ICT",
    name: "500MVA 400/220/33kV Auto Transformer",
    steps: {
      S1: makeStepRecord("completed", SUBSTATION_STEPS[0]),
      S2: makeStepRecord("na", SUBSTATION_STEPS[1]),
      S3: makeStepRecord("completed", SUBSTATION_STEPS[2]),
      S4: makeStepRecord("completed", SUBSTATION_STEPS[3]),
      S5: makeStepRecord("completed", SUBSTATION_STEPS[4]),
      S6: makeStepRecord("completed", SUBSTATION_STEPS[5]),
      S7: makeStepRecord("completed", SUBSTATION_STEPS[6]),
      S8: makeStepRecord("completed", SUBSTATION_STEPS[7]),
      S9: makeStepRecord("completed", SUBSTATION_STEPS[8]),
      S10: makeStepRecord("completed", SUBSTATION_STEPS[9]),
    },
  };
  const resIct = computeSubstationEquipmentProgress(ict);
  assert.equal(resIct.applicable_weight, 92);
  assert.equal(resIct.pct, 100);

  // Full tracker summary with HOLD item generating Critical Obstruction Register exception
  const summary = computeVisualTrackerSummary({
    sheets: [
      {
        id: "sh_line",
        type: "transmission_line",
        title: "220kV D/C Balasore–Baisinga Line",
        towers: [
          t8,
          {
            id: "tw13",
            number: 13,
            tower_type: "DD",
            body_ext: 9,
            foundation_class: "W",
            hold_reason: "ROW court stay order by landowner",
            milestones: {
              excavation: makeStepRecord("hold", LINE_MILESTONES[0]),
            },
          },
        ],
      },
      {
        id: "sh_sub",
        type: "substation",
        title: "400/220kV GSS Baisinga",
        bays: [
          {
            id: "bay1",
            code: "BAY-401",
            name: "500MVA ICT-1 Bay",
            equipment: [cb, ict],
          },
        ],
      },
    ],
  });

  assert.equal(summary.line_pct, 28.8);
  assert.equal(summary.substation_pct, 68.8);
  assert.equal(summary.exceptions.length, 1);
  assert.equal(summary.exceptions[0].item_code, "Tower T13");
});

test("computePreCosting splits pre-costing by 5 cost heads plus margin", () => {
  const res = computePreCosting([
    {
      id: "i1",
      desc: "33/11kV 5MVA Power Transformer",
      qty: 2,
      locked_rate: 4500000,
      material: 4500000,
      labour: 150000,
      subcontractor: 200000,
      equipment: 100000,
      overheads: 250000,
      margin_pct: 12,
    },
    {
      id: "i2",
      desc: "33kV VCB Outdoor Panel",
      qty: 4,
      locked_rate: 380000,
      material: 380000,
      labour: 20000,
      subcontractor: 30000,
      equipment: 15000,
      overheads: 25000,
      margin_pct: 10,
    },
  ]);

  assert.equal(res.head_totals.Material, 2 * 4500000 + 4 * 380000);
  assert.equal(res.head_totals.Labour, 2 * 150000 + 4 * 20000);
  assert.equal(res.head_totals.Subcontractor, 2 * 200000 + 4 * 30000);
  assert.equal(res.head_totals.Equipment, 2 * 100000 + 4 * 15000);
  assert.equal(res.head_totals.Overheads, 2 * 250000 + 4 * 25000);
  assert.equal(res.total_cost, 10400000 + 1880000);
  assert.equal(res.bid_value, Math.round(10400000 * 1.12 + 1880000 * 1.1));
  assert.equal(res.margin_amt, res.bid_value - res.total_cost);
});

test("combineUnbilledDprs aggregates non-billed DPR quantities per WBS item and computes RA bill", () => {
  const wbs = [
    { id: "w1", code: "1.1", name: "Transformer Foundation", uom: "Nos", qty: 4, rate: 450000, done_qty: 3, billed_qty: 1 },
    { id: "w2", code: "1.2", name: "Cable Trenching", uom: "RM", qty: 1000, rate: 1200, done_qty: 500, billed_qty: 0 },
  ];
  const prevRaBills = [
    { id: "ra1", status: "Approved", gross: 450000, lines: [{ wbs_id: "w1", current_qty: 1 }] },
  ];
  const unbilledDprs = [
    { id: "dpr1", number: "DPR-001", items: [{ wbs_id: "w1", qty: 1 }, { wbs_id: "w2", qty: 200 }] },
    { id: "dpr2", number: "DPR-002", items: [{ wbs_id: "w1", qty: 1 }, { wbs_id: "w2", qty: 300 }] },
  ];

  const lines = combineUnbilledDprs(unbilledDprs, wbs, prevRaBills);
  assert.equal(lines.length, 2);

  const l1 = lines.find((x) => x.wbs_id === "w1")!;
  assert.equal(l1.previous_qty, 1);
  assert.equal(l1.current_qty, 2);
  assert.equal(l1.cumulative_qty, 3);
  assert.deepEqual(l1.dpr_refs, ["DPR-001", "DPR-002"]);

  const l2 = lines.find((x) => x.wbs_id === "w2")!;
  assert.equal(l2.current_qty, 500);

  const bill = computeRaBillPure(
    {
      id: "ra2",
      lines,
      gst_pct: 18,
      retention_pct: 5,
      mob_recovery_pct: 10,
      tds_pct: 2,
      gst_tds_pct: 2,
      labour_cess_pct: 1,
    },
    { contract_value: 50000000 },
    wbs,
    prevRaBills
  );

  assert.equal(bill.gross, 1500000);
  assert.equal(bill.gst, 270000);
  assert.equal(bill.invoice_total, 1770000);
  assert.equal(bill.errors.length, 0);
});

test("maskData masks restricted fields recursively", () => {
  const row = { name: "Emp 1", salary: 65000, nested: { margin_pct: 12, public: "ok" } };
  const masked = maskData(row, ["salary", "margin_pct"]);
  assert.equal(masked.salary, "••••");
  assert.equal(masked.nested.margin_pct, "••••");
  assert.equal(masked.nested.public, "ok");
});

test("renderTemplateString renders variables, currency filters, and loops", () => {
  const tpl = `<h1>{{ company.name }}</h1><p>Total: {{ rec.total|inr }}</p><ul>{% for it in rec.get('items', []) %}<li>{{ it.desc }}: {{ it.amount|inr }}</li>{% endfor %}</ul>`;
  const html = renderTemplateString(tpl, {
    company: { name: "JKEE Infra" },
    rec: { total: 125000, items: [{ desc: "Panel", amount: 125000 }] },
  });
  assert.ok(html.includes("<h1>JKEE Infra</h1>"));
  assert.ok(html.includes("Rs 1,25,000.00"));
  assert.ok(html.includes("<li>Panel: Rs 1,25,000.00</li>"));
});

test("evaluateHrPortalAccess only allows employees registered in HR with granted role access", () => {
  const employees = [
    {
      id: "e1",
      name: "Suresh Raina",
      email: "pm@jkeepl.in",
      status: "Active",
      portal_access: "Granted",
      portal_role: "Project Manager",
      docs_verified: true,
      onboarding_stage: "Stage 2 - Verified",
    },
    {
      id: "e2",
      name: "Ramesh Kumar",
      email: "ramesh@jkeepl.in",
      status: "Active",
      portal_access: "Revoked",
      portal_role: "None",
      docs_verified: true,
      onboarding_stage: "Stage 2 - Verified",
    },
  ];

  const nonHrUser = { id: "u99", email: "outsider@jkeepl.in", roles: ["r_pm"] };
  const check1 = evaluateHrPortalAccess(nonHrUser, employees, ["Project Manager"]);
  assert.equal(check1.allowed, false);
  assert.ok(check1.reason?.includes("Only employees added in HR"));

  const hrUser = { id: "u1", email: "pm@jkeepl.in", employee_id: "e1", roles: ["r_pm"] };
  const check2 = evaluateHrPortalAccess(hrUser, employees, ["Project Manager"]);
  assert.equal(check2.allowed, true);
  assert.equal(check2.employee?.id, "e1");

  const revokedUser = { id: "u2", email: "ramesh@jkeepl.in", employee_id: "e2", roles: ["r_site"] };
  const check3 = evaluateHrPortalAccess(revokedUser, employees, ["Site Engineer"]);
  assert.equal(check3.allowed, false);

  assert.equal(deriveRoleFromDesignation("Senior Site Engineer", ""), "Site Engineer");
  assert.equal(deriveRoleFromDesignation("Helper", "Store Keeper"), "Store Keeper");

  const subUser = { id: "u_sub1", email: "chenabworks@gmail.com", subcontractor_id: "c_jkee_sub1", roles: ["r_sub"] };
  const checkSub = evaluateHrPortalAccess(subUser, employees, ["Subcontractor"]);
  assert.equal(checkSub.allowed, true);
});

test("validateAttendanceSubmission enforces HR-assigned Geo / Selfie attendance mode", () => {
  assert.equal(validateAttendanceSubmission("Geo + Selfie (Both)", { gps: "33.31, 75.76", photo: null }).valid, false);
  assert.equal(validateAttendanceSubmission("Geo + Selfie (Both)", { gps: "", photo: { id: "f1" } }).valid, false);
  assert.equal(validateAttendanceSubmission("Geo + Selfie (Both)", { gps: "33.31, 75.76", photo: { id: "f1" } }).valid, true);

  assert.equal(validateAttendanceSubmission("Geo Only", { gps: "33.31, 75.76", photo: null }).valid, true);
  assert.equal(validateAttendanceSubmission("Geo Only", { gps: "no-gps", photo: null }).valid, false);

  assert.equal(validateAttendanceSubmission("Selfie Only", { gps: "", photo: { id: "f1" } }).valid, true);
  assert.equal(validateAttendanceSubmission("Selfie Only", { gps: "33.31, 75.76", photo: null }).valid, false);
});

test("wrapWithCompanyLetterhead injects official company letterhead details", () => {
  const html = wrapWithCompanyLetterhead("<p>Body Content</p>", {
    name: "JK Electro Engineering Pvt Ltd",
    short_code: "JKEE",
    cin: "U31100JK2015PTC004521",
    pan: "AABCJ4521K",
    address: "Industrial Estate Gangyal, Jammu",
    gstins: [{ state: "JK", gstin: "01AABCJ4521K1Z5" }],
  });
  assert.ok(html.includes("company-letterhead"));
  assert.ok(html.includes("JK Electro Engineering Pvt Ltd"));
  assert.ok(html.includes("01AABCJ4521K1Z5"));
  assert.ok(html.includes("<p>Body Content</p>"));
});

test("computeProjectKpiSummary computes budget utilization, 5-head breakdown, CPI, SPI, and timeline status", () => {
  const proj = {
    id: "p1",
    code: "JKEE-JK-2501",
    name: "33/11kV Receiving Station — Kishtwar",
    client: "JKPDD",
    state: "JK",
    status: "Active",
    contract_value: 100000000,
    billed_value: 40000000,
    physical_pct: 50,
    start_date: "2026-01-01",
    end_date: "2026-11-01",
    budget: {
      Material: { budget: 50000000, actual: 24000000 },
      Labour: { budget: 15000000, actual: 7000000 },
      Subcontractor: { budget: 10000000, actual: 5000000 },
      Equipment: { budget: 5000000, actual: 2000000 },
      Overheads: { budget: 5000000, actual: 2000000 },
    },
  };

  const kpi = computeProjectKpiSummary(proj, "2026-06-02");
  assert.equal(kpi.budget_total, 85000000);
  assert.equal(kpi.actual_total, 40000000);
  assert.equal(kpi.budget_remaining, 45000000);
  assert.equal(kpi.budget_utilization_pct, 47.1);
  assert.equal(kpi.budget_status, "Healthy");
  assert.equal(kpi.head_breakdown.length, 5);
  assert.equal(kpi.billed_pct, 40);
  assert.equal(kpi.unbilled_value, 10000000);
  assert.ok(kpi.spi >= 0.95 && kpi.spi <= 1.05);
  assert.equal(kpi.timeline_status, "On Track");

  const delayedProj = {
    ...proj,
    physical_pct: 30,
    budget: {
      Material: { budget: 50000000, actual: 46000000 },
      Labour: { budget: 10000000, actual: 9000000 },
      Subcontractor: { budget: 10000000, actual: 8000000 },
      Equipment: { budget: 5000000, actual: 4000000 },
      Overheads: { budget: 5000000, actual: 4000000 },
    },
  };
  const kpiDelayed = computeProjectKpiSummary(delayedProj, "2026-10-15");
  assert.equal(kpiDelayed.budget_status, "Overrun Risk");
  assert.equal(kpiDelayed.timeline_status, "Delayed");

  assert.ok(Object.keys(SOOTHING_THEMES).length >= 7);
  assert.ok(SOOTHING_THEMES["nordic-slate"]);
  assert.ok(SOOTHING_THEMES["sage-sanctuary"]);
  assert.ok(SOOTHING_THEMES["warm-sandstone"]);
});



