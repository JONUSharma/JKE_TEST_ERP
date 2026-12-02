import React, { useEffect, useState, useCallback } from "react";
import { api, errMsg } from "@/lib/api";
import { Btn, Badge } from "@/components/common";
import { crore, inr, numf, dmy } from "@/lib/fmt";
import { toast } from "sonner";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
} from "recharts";
import {
  TrendingUp,
  CalendarClock,
  AlertTriangle,
  ShieldCheck,
  Sliders,
  RotateCcw,
  Zap,
  Activity,
  CheckCircle2,
  Gauge,
  Layers,
} from "lucide-react";

const CI_META = {
  P50: {
    key: "P50",
    short: "P50 (50% CI)",
    title: "P50 Median Estimate (50% Confidence)",
    desc: "Most likely statistical outcome based on historical DPR & WBS progress velocity",
    badge: "blue",
  },
  P80: {
    key: "P80",
    short: "P80 (80% CI)",
    title: "P80 High-Confidence Bound (80% Confidence Interval)",
    desc: "International EPC standard contingency bound — 80% probability of finishing on or below this estimate",
    badge: "amber",
  },
  P95: {
    key: "P95",
    short: "P95 (95% CI)",
    title: "P95 Tail-Risk Stress Bound (95% Confidence Interval)",
    desc: "Conservative upper tail bound accounting for ROW holds, monsoon drag & commodity spikes",
    badge: "red",
  },
};

export default function PredictiveForecastPanel({
  cid,
  pid,
  initialForecast,
  onMitigationApplied,
}) {
  const [forecast, setForecast] = useState(initialForecast || null);
  const [selectedCi, setSelectedCi] = useState("P80");
  const [crewMultiplier, setCrewMultiplier] = useState(1.0);
  const [commodityShock, setCommodityShock] = useState(0);
  const [rowDeltaDays, setRowDeltaDays] = useState(0);
  const [simBusy, setSimBusy] = useState(false);
  const [applyBusy, setApplyBusy] = useState(false);

  const runSimulation = useCallback(
    async (params) => {
      if (!cid || !pid) return;
      setSimBusy(true);
      try {
        const r = await api.post(`/c/${cid}/projects/${pid}/predictive-forecast/simulate`, {
          crew_multiplier: params.crew_multiplier,
          commodity_shock_pct: params.commodity_shock_pct,
          row_resolution_days: params.row_resolution_days,
          iterations: 1000,
        });
        setForecast(r.data);
      } catch (e) {
        toast.error(errMsg(e));
      }
      setSimBusy(false);
    },
    [cid, pid]
  );

  useEffect(() => {
    if (initialForecast) {
      setForecast(initialForecast);
    } else if (cid && pid) {
      api
        .get(`/c/${cid}/projects/${pid}/predictive-forecast`)
        .then((r) => setForecast(r.data))
        .catch(() => {});
    }
  }, [cid, pid, initialForecast]);

  if (!forecast) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
        Running 1,000-trial Monte Carlo predictive completion & budget overrun simulation…
      </div>
    );
  }

  const base = forecast.baseline || {};
  const schedIntervals = forecast.schedule_forecast?.intervals || {};
  const costIntervals = forecast.cost_forecast?.intervals || {};
  const activeSched = schedIntervals[selectedCi] || schedIntervals.P80 || {};
  const activeCost = costIntervals[selectedCi] || costIntervals.P80 || {};
  const p10Sched = schedIntervals.P10 || {};
  const p50Sched = schedIntervals.P50 || {};
  const p80Sched = schedIntervals.P80 || {};
  const p95Sched = schedIntervals.P95 || {};
  const p50Cost = costIntervals.P50 || {};
  const p80Cost = costIntervals.P80 || {};
  const p95Cost = costIntervals.P95 || {};
  const ldInfo = forecast.schedule_forecast?.ld_exposure_p80 || {};

  const applyPresetScenario = (preset) => {
    let nextCrew = 1.0;
    let nextShock = 0;
    let nextRow = 0;
    if (preset === "accelerated") {
      nextCrew = 1.25;
      nextShock = 0;
      nextRow = -10;
    } else if (preset === "stress") {
      nextCrew = 0.9;
      nextShock = 8;
      nextRow = 20;
    } else if (preset === "fast_row") {
      nextCrew = 1.15;
      nextShock = -2;
      nextRow = -15;
    }
    setCrewMultiplier(nextCrew);
    setCommodityShock(nextShock);
    setRowDeltaDays(nextRow);
    runSimulation({
      crew_multiplier: nextCrew,
      commodity_shock_pct: nextShock,
      row_resolution_days: nextRow,
    });
  };

  const handleApplyMitigation = async () => {
    setApplyBusy(true);
    try {
      const strategy =
        crewMultiplier > 1 || rowDeltaDays < 0
          ? `Deploy ${crewMultiplier.toFixed(2)}x Erection/Stringing Gangs & Fast-Track ROW Clearance (${rowDeltaDays}d)`
          : `Lock ${selectedCi} Contingency Reserve (${crore(Math.max(0, activeCost.overrun_amt))}) & File FIDIC EOT Notice`;
      const r = (
        await api.post(`/c/${cid}/projects/${pid}/predictive-forecast/apply-mitigation`, {
          strategy,
          confidence_level: selectedCi,
          crew_multiplier: crewMultiplier,
          commodity_shock_pct: commodityShock,
          row_resolution_days: rowDeltaDays,
        })
      ).data;
      toast.success(r.message || "Predictive recovery plan applied");
      setForecast((prev) => ({
        ...prev,
        mitigation_log: r.mitigation_log || prev.mitigation_log,
      }));
      onMitigationApplied?.();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setApplyBusy(false);
  };

  return (
    <div className="space-y-4" data-testid="predictive-forecast-panel">
      {/* Top Executive Header & Confidence Interval Selector */}
      <div className="rounded-xl border border-indigo-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 text-white shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded bg-emerald-400/20 border border-emerald-300/40 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                MONTE CARLO PREDICTIVE ENGINE · {forecast.iterations || 1000} SIMULATIONS
              </span>
              <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                Historical Velocity: {base.historical_daily_velocity_pct}%/day vs Plan {base.planned_daily_velocity_pct}%/day
              </span>
            </div>
            <h3 className="text-base font-heading font-bold text-white mt-1.5">
              Predictive Completion Date & 5-Head Budget Overrun Forecasting with Confidence Intervals
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Combines historical DPR physical velocity, WBS critical-path float, active ROW/forest hindrances, and Cost Performance Index (CPI {base.cpi}) into P50, P80, and P95 confidence bounds.
            </p>
          </div>

          {/* Confidence Interval Pill Switcher */}
          <div className="flex flex-col items-end gap-1.5">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-300">
              Active Decision Confidence Level
            </div>
            <div
              className="inline-flex rounded-lg bg-slate-950/90 p-1 border border-slate-700"
              data-testid="forecast-ci-selector"
            >
              {["P50", "P80", "P95"].map((ciKey) => {
                const active = selectedCi === ciKey;
                return (
                  <button
                    key={ciKey}
                    type="button"
                    onClick={() => setSelectedCi(ciKey)}
                    data-testid={`select-ci-${ciKey}`}
                    className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                      active
                        ? "bg-emerald-500 text-slate-950 shadow-2xs"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {CI_META[ciKey].short}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive What-If Monte Carlo Simulation Control Bar */}
      <div
        className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
        data-testid="forecast-what-if-simulator"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-900">
              Interactive What-If Scenario Simulator (Re-computes P50 / P80 / P95 Confidence Intervals)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPresetScenario("baseline")}
              data-testid="preset-baseline"
              className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Historical Baseline
            </button>
            <button
              type="button"
              onClick={() => applyPresetScenario("accelerated")}
              data-testid="preset-accelerated"
              className="rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800"
            >
              +25% Gang Acceleration
            </button>
            <button
              type="button"
              onClick={() => applyPresetScenario("fast_row")}
              data-testid="preset-fast-row"
              className="rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 text-[11px] font-semibold text-sky-800"
            >
              Fast-Track ROW (-15d)
            </button>
            <button
              type="button"
              onClick={() => applyPresetScenario("stress")}
              data-testid="preset-stress"
              className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-semibold text-rose-800"
            >
              Monsoon + PVC Stress (+8%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center text-xs">
          <div className="space-y-1">
            <div className="flex justify-between font-semibold text-slate-700">
              <span>Gang / Crew Deployment Pace</span>
              <span className="font-mono text-indigo-700">{crewMultiplier.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.50"
              step="0.05"
              value={crewMultiplier}
              onChange={(e) => setCrewMultiplier(Number(e.target.value))}
              onMouseUp={() =>
                runSimulation({
                  crew_multiplier: crewMultiplier,
                  commodity_shock_pct: commodityShock,
                  row_resolution_days: rowDeltaDays,
                })
              }
              onTouchEnd={() =>
                runSimulation({
                  crew_multiplier: crewMultiplier,
                  commodity_shock_pct: commodityShock,
                  row_resolution_days: rowDeltaDays,
                })
              }
              className="w-full accent-indigo-600"
              data-testid="slider-crew-multiplier"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>0.75x (Shortage)</span>
              <span>1.0x (Current)</span>
              <span>1.50x (Double Shift)</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between font-semibold text-slate-700">
              <span>IEEMA Commodity Shock (Cu/Al/Steel)</span>
              <span className="font-mono text-indigo-700">
                {commodityShock >= 0 ? `+${commodityShock}%` : `${commodityShock}%`}
              </span>
            </div>
            <input
              type="range"
              min="-5"
              max="15"
              step="1"
              value={commodityShock}
              onChange={(e) => setCommodityShock(Number(e.target.value))}
              onMouseUp={() =>
                runSimulation({
                  crew_multiplier: crewMultiplier,
                  commodity_shock_pct: commodityShock,
                  row_resolution_days: rowDeltaDays,
                })
              }
              onTouchEnd={() =>
                runSimulation({
                  crew_multiplier: crewMultiplier,
                  commodity_shock_pct: commodityShock,
                  row_resolution_days: rowDeltaDays,
                })
              }
              className="w-full accent-indigo-600"
              data-testid="slider-commodity-shock"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>-5% Softening</span>
              <span>0% Baseline</span>
              <span>+15% Spike</span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between font-semibold text-slate-700">
              <span>ROW / Forest Hindrance Delta</span>
              <span className="font-mono text-indigo-700">
                {rowDeltaDays >= 0 ? `+${rowDeltaDays} days` : `${rowDeltaDays} days`}
              </span>
            </div>
            <input
              type="range"
              min="-20"
              max="45"
              step="5"
              value={rowDeltaDays}
              onChange={(e) => setRowDeltaDays(Number(e.target.value))}
              onMouseUp={() =>
                runSimulation({
                  crew_multiplier: crewMultiplier,
                  commodity_shock_pct: commodityShock,
                  row_resolution_days: rowDeltaDays,
                })
              }
              onTouchEnd={() =>
                runSimulation({
                  crew_multiplier: crewMultiplier,
                  commodity_shock_pct: commodityShock,
                  row_resolution_days: rowDeltaDays,
                })
              }
              className="w-full accent-indigo-600"
              data-testid="slider-row-delta"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>-20d Fast-Track</span>
              <span>0d Current</span>
              <span>+45d Hold</span>
            </div>
          </div>

          <div className="flex flex-col justify-end gap-1.5">
            <Btn
              onClick={() =>
                runSimulation({
                  crew_multiplier: crewMultiplier,
                  commodity_shock_pct: commodityShock,
                  row_resolution_days: rowDeltaDays,
                })
              }
              disabled={simBusy}
              data-testid="run-forecast-sim-btn"
            >
              <Activity className="w-3.5 h-3.5 mr-1" />
              {simBusy ? "Simulating…" : "Re-Run 1,000 Monte Carlo Trials"}
            </Btn>
            <button
              type="button"
              onClick={handleApplyMitigation}
              disabled={applyBusy}
              data-testid="apply-forecast-mitigation-btn"
              className="h-8 rounded-lg border border-emerald-600 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold text-[11px] px-3 transition"
            >
              {applyBusy ? "Applying…" : `Commit ${selectedCi} Recovery Directive →`}
            </button>
          </div>
        </div>
      </div>

      {/* 4 Primary Confidence Interval Forecast Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Card 1: Completion Date Forecast & Confidence Interval */}
        <div
          className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
          data-testid="forecast-card-completion-date"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-indigo-600" />
              Est. Completion ({selectedCi} CI)
            </span>
            <Badge t={activeSched.delay_days <= 0 ? "green" : activeSched.delay_days <= 25 ? "amber" : "red"}>
              {activeSched.delay_days <= 0
                ? `${Math.abs(activeSched.delay_days)}d Early`
                : `+${activeSched.delay_days}d Slippage`}
            </Badge>
          </div>

          <div className="text-xl font-heading font-extrabold text-slate-900 num">
            {dmy(activeSched.completion_date)}
          </div>

          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>Contract Target: <b className="text-slate-700">{dmy(base.contract_end_date)}</b></span>
            <span>On-Time Prob: <b className="text-emerald-700">{forecast.schedule_forecast?.on_time_probability_pct}%</b></span>
          </div>

          {/* Confidence Interval Spread Bar: P10 -> P50 -> P80 -> P95 */}
          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2 space-y-1 text-[11px]">
            <div className="text-[10px] font-semibold uppercase text-slate-400">
              Completion Date Confidence Interval Band
            </div>
            <div className="grid grid-cols-3 gap-1 text-center">
              <div className={`rounded p-1 ${selectedCi === "P50" ? "bg-indigo-100/80 font-bold text-indigo-950" : "bg-white"}`}>
                <div className="text-[9.5px] text-slate-500">P50 (Median)</div>
                <div className="num text-[11px]">{dmy(p50Sched.completion_date)}</div>
                <div className="text-[9.5px] text-slate-500">
                  {p50Sched.delay_days > 0 ? `+${p50Sched.delay_days}d` : `${p50Sched.delay_days}d`}
                </div>
              </div>
              <div className={`rounded p-1 ${selectedCi === "P80" ? "bg-amber-100/80 font-bold text-amber-950" : "bg-white"}`}>
                <div className="text-[9.5px] text-slate-500">P80 (80% CI)</div>
                <div className="num text-[11px]">{dmy(p80Sched.completion_date)}</div>
                <div className="text-[9.5px] text-amber-700">
                  {p80Sched.delay_days > 0 ? `+${p80Sched.delay_days}d` : `${p80Sched.delay_days}d`}
                </div>
              </div>
              <div className={`rounded p-1 ${selectedCi === "P95" ? "bg-rose-100/80 font-bold text-rose-950" : "bg-white"}`}>
                <div className="text-[9.5px] text-slate-500">P95 (95% CI)</div>
                <div className="num text-[11px]">{dmy(p95Sched.completion_date)}</div>
                <div className="text-[9.5px] text-rose-700">
                  {p95Sched.delay_days > 0 ? `+${p95Sched.delay_days}d` : `${p95Sched.delay_days}d`}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Projected Cost at Completion (EAC) & Overrun Confidence Interval */}
        <div
          className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
          data-testid="forecast-card-budget-overrun"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-rose-600" />
              Projected Cost ({selectedCi} EAC)
            </span>
            <Badge t={activeCost.overrun_amt <= 0 ? "green" : activeCost.overrun_pct <= 5 ? "amber" : "red"}>
              {activeCost.overrun_amt <= 0
                ? "Under Budget"
                : `+${activeCost.overrun_pct}% Overrun`}
            </Badge>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div className="text-xl font-heading font-extrabold text-slate-900 num">
              {crore(activeCost.eac)}
            </div>
            <div
              className={`text-xs font-bold num ${
                activeCost.overrun_amt > 0 ? "text-rose-600" : "text-emerald-700"
              }`}
            >
              {activeCost.overrun_amt > 0
                ? `+${crore(activeCost.overrun_amt)} Overrun`
                : `${crore(activeCost.overrun_amt)} Savings`}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>5-Head BAC: <b className="text-slate-700">{crore(base.budget_at_completion)}</b></span>
            <span>Overrun Prob: <b className="text-rose-600">{forecast.cost_forecast?.overrun_probability_pct}%</b></span>
          </div>

          {/* Cost Confidence Interval Spread: P50 -> P80 -> P95 */}
          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2 space-y-1 text-[11px]">
            <div className="text-[10px] font-semibold uppercase text-slate-400">
              Budget Overrun Confidence Interval [P50 … P95]
            </div>
            <div className="grid grid-cols-3 gap-1 text-center">
              <div className={`rounded p-1 ${selectedCi === "P50" ? "bg-indigo-100/80 font-bold text-indigo-950" : "bg-white"}`}>
                <div className="text-[9.5px] text-slate-500">P50 EAC</div>
                <div className="num text-[11px]">{crore(p50Cost.eac)}</div>
                <div className="text-[9.5px] text-slate-500">
                  {p50Cost.overrun_pct >= 0 ? `+${p50Cost.overrun_pct}%` : `${p50Cost.overrun_pct}%`}
                </div>
              </div>
              <div className={`rounded p-1 ${selectedCi === "P80" ? "bg-amber-100/80 font-bold text-amber-950" : "bg-white"}`}>
                <div className="text-[9.5px] text-slate-500">P80 (80% CI)</div>
                <div className="num text-[11px]">{crore(p80Cost.eac)}</div>
                <div className="text-[9.5px] text-amber-700">
                  {p80Cost.overrun_pct >= 0 ? `+${p80Cost.overrun_pct}%` : `${p80Cost.overrun_pct}%`}
                </div>
              </div>
              <div className={`rounded p-1 ${selectedCi === "P95" ? "bg-rose-100/80 font-bold text-rose-950" : "bg-white"}`}>
                <div className="text-[9.5px] text-slate-500">P95 (95% CI)</div>
                <div className="num text-[11px]">{crore(p95Cost.eac)}</div>
                <div className="text-[9.5px] text-rose-700">
                  {p95Cost.overrun_pct >= 0 ? `+${p95Cost.overrun_pct}%` : `${p95Cost.overrun_pct}%`}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Velocity & Liquidated Damages (LD) Shield Analysis */}
        <div
          className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
          data-testid="forecast-card-velocity"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-emerald-600" />
              Progress Velocity & LD Shield
            </span>
            <Badge t={base.spi >= 0.98 ? "green" : "amber"}>SPI {base.spi}</Badge>
          </div>

          <div className="text-xl font-heading font-extrabold text-slate-900 num">
            {base.historical_daily_velocity_pct}% <span className="text-xs font-normal text-slate-500">/ day actual</span>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>Req. Pace: <b className="text-slate-800">{base.required_daily_velocity_pct}%/day</b></span>
            <span>EOT Shield: <b className="text-indigo-700">+{ldInfo.eot_shield_days || 0}d</b></span>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">Unexcused P80 Slippage:</span>
              <b className={ldInfo.net_unexcused_delay_days > 0 ? "text-rose-600 num" : "text-emerald-700 num"}>
                {ldInfo.net_unexcused_delay_days || 0} days
              </b>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Est. P80 LD Exposure (0.5%/wk):</span>
              <b className="text-slate-800 num">
                {crore(ldInfo.ld_exposure_amt || 0)} ({ldInfo.ld_exposure_pct || 0}%)
              </b>
            </div>
          </div>
        </div>

        {/* Card 4: Projected EPC Margin & Contingency Adequacy */}
        <div
          className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
          data-testid="forecast-card-margin"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
              Projected Net Margin ({selectedCi})
            </span>
            <Badge t={activeCost.projected_margin_pct >= 10 ? "green" : activeCost.projected_margin_pct >= 5 ? "amber" : "red"}>
              CPI {base.cpi}
            </Badge>
          </div>

          <div className="text-xl font-heading font-extrabold text-slate-900 num">
            {numf(activeCost.projected_margin_pct, 1)}%
          </div>

          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>Contract: <b className="text-slate-800">{crore(base.contract_value)}</b></span>
            <span>ETC to Finish: <b className="text-slate-800">{crore(activeCost.etc)}</b></span>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2 space-y-1 text-[11px]">
            <div className="text-[10px] font-semibold uppercase text-slate-400">
              Margin Confidence Interval [P95 … P50]
            </div>
            <div className="flex items-center justify-between">
              <span>P50: <b className="text-emerald-700 num">{p50Cost.projected_margin_pct}%</b></span>
              <span>P80: <b className="text-amber-700 num">{p80Cost.projected_margin_pct}%</b></span>
              <span>P95: <b className="text-rose-700 num">{p95Cost.projected_margin_pct}%</b></span>
            </div>
          </div>
        </div>
      </div>

      {/* Dual Predictive Trajectory Fan Charts (Schedule Completion Cone + Budget Overrun Cone) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Fan Chart 1: Physical Progress Completion Trajectory Cone */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                Schedule Completion Confidence Cone (P50 / P80 / P95)
              </div>
              <div className="text-sm font-bold text-slate-900">
                Historical Progress (EV %) vs Forward Completion Trajectory Fan
              </div>
            </div>
            <Badge t="blue">Target: 100%</Badge>
          </div>
          <ResponsiveContainer width="100%" height={255}>
            <ComposedChart data={forecast.fan_chart || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} />
              <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 10, fill: "#64748b" }} />
              <Tooltip formatter={(val, name) => [Array.isArray(val) ? `${val[0]}% – ${val[1]}%` : `${val}%`, name]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area
                type="monotone"
                dataKey="ci_ev_range"
                name="P50–P95 Confidence Fan"
                fill="#818CF8"
                fillOpacity={0.18}
                stroke="none"
              />
              <Line
                type="monotone"
                dataKey="planned_pv"
                name="Planned Baseline (PV %)"
                stroke="#94A3B8"
                strokeDasharray="5 4"
                dot={false}
                strokeWidth={1.8}
              />
              <Line
                type="monotone"
                dataKey="actual_ev"
                name="Historical Earned (EV %)"
                stroke="#0F172A"
                strokeWidth={2.6}
              />
              <Line
                type="monotone"
                dataKey="p50_ev"
                name="P50 Median Forecast (%)"
                stroke="#10B981"
                strokeWidth={2}
                strokeDasharray="3 3"
              />
              <Line
                type="monotone"
                dataKey="p80_ev"
                name="P80 High-Confidence (%)"
                stroke="#F59E0B"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="p95_ev"
                name="P95 Tail-Risk Bound (%)"
                stroke="#E11D48"
                strokeWidth={1.8}
                strokeDasharray="2 2"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Fan Chart 2: Cumulative Spend & Budget Overrun Cone */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-rose-700">
                Budget Overrun Confidence Cone (₹ Crores)
              </div>
              <div className="text-sm font-bold text-slate-900">
                Cumulative Actual Cost vs P50 / P80 / P95 EAC Trajectory & BAC Ceiling
              </div>
            </div>
            <Badge t="red">BAC Ceiling: {crore(base.budget_at_completion)}</Badge>
          </div>
          <ResponsiveContainer width="100%" height={255}>
            <ComposedChart data={forecast.fan_chart || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} />
              <YAxis tickFormatter={(v) => `₹${v}Cr`} tick={{ fontSize: 10, fill: "#64748b" }} />
              <Tooltip formatter={(val, name) => [Array.isArray(val) ? `₹${val[0]}Cr – ₹${val[1]}Cr` : `₹${val} Cr`, name]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine
                y={Number(((base.budget_at_completion || 0) / 1e7).toFixed(2))}
                stroke="#DC2626"
                strokeDasharray="4 4"
                label={{ value: "100% BAC Budget Ceiling", position: "insideTopLeft", fontSize: 10, fill: "#DC2626" }}
              />
              <Area
                type="monotone"
                dataKey="ci_cost_range"
                name="P50–P95 Overrun Confidence Cone"
                fill="#F43F5E"
                fillOpacity={0.16}
                stroke="none"
              />
              <Line
                type="monotone"
                dataKey="baseline_budget_cr"
                name="Planned Cost Baseline (₹Cr)"
                stroke="#94A3B8"
                strokeDasharray="5 4"
                dot={false}
                strokeWidth={1.6}
              />
              <Line
                type="monotone"
                dataKey="actual_cost_cr"
                name="Historical Actual Spend (₹Cr)"
                stroke="#0F172A"
                strokeWidth={2.6}
              />
              <Line
                type="monotone"
                dataKey="p50_cost_cr"
                name="P50 Median EAC (₹Cr)"
                stroke="#10B981"
                strokeWidth={2}
                strokeDasharray="3 3"
              />
              <Line
                type="monotone"
                dataKey="p80_cost_cr"
                name="P80 High-Confidence EAC (₹Cr)"
                stroke="#F59E0B"
                strokeWidth={2.2}
              />
              <Line
                type="monotone"
                dataKey="p95_cost_cr"
                name="P95 Stress EAC (₹Cr)"
                stroke="#E11D48"
                strokeWidth={1.8}
                strokeDasharray="2 2"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 5-Cost-Head Overrun Forecast Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              5-Cost-Head Predictive Overrun Breakdown (P50 / P80 / P95 Confidence Bounds)
            </h4>
            <p className="text-xs text-slate-500">
              Head-wise burn efficiency (CPI), projected Estimate at Completion (EAC), and primary overrun drivers
            </p>
          </div>
          <Badge t="amber">Active Bound: {CI_META[selectedCi].short}</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="erp-table w-full" data-testid="head-forecast-table">
            <thead>
              <tr>
                <th>Cost Head</th>
                <th className="n">Allocated Budget</th>
                <th className="n">Actual Spend</th>
                <th className="n">Head CPI</th>
                <th className="n">P50 EAC (50% CI)</th>
                <th className="n">P80 EAC (80% CI)</th>
                <th className="n">P95 EAC (95% CI)</th>
                <th className="n">P80 Overrun / Savings</th>
                <th>Risk Status</th>
                <th>Primary Predictive Driver</th>
              </tr>
            </thead>
            <tbody>
              {(forecast.head_forecasts || []).map((hf) => (
                <tr key={hf.head} data-testid={`forecast-head-row-${hf.head}`}>
                  <td className="font-bold text-slate-900">{hf.head}</td>
                  <td className="n font-medium">{crore(hf.budget)}</td>
                  <td className="n">
                    {crore(hf.actual)}{" "}
                    <span className="text-[10.5px] text-slate-400">({hf.utilization_pct}%)</span>
                  </td>
                  <td className="n font-mono font-semibold">
                    <span className={hf.cpi_head >= 1 ? "text-emerald-700" : "text-rose-600"}>
                      {numf(hf.cpi_head, 2)}
                    </span>
                  </td>
                  <td className="n">{crore(hf.p50_eac)}</td>
                  <td className="n font-bold text-slate-900">{crore(hf.p80_eac)}</td>
                  <td className="n text-rose-800">{crore(hf.p95_eac)}</td>
                  <td className="n font-bold">
                    <span className={hf.p80_overrun > 0 ? "text-rose-600" : "text-emerald-700"}>
                      {hf.p80_overrun > 0 ? `+${crore(hf.p80_overrun)}` : crore(hf.p80_overrun)} (
                      {hf.p80_overrun_pct >= 0 ? `+${hf.p80_overrun_pct}%` : `${hf.p80_overrun_pct}%`})
                    </span>
                  </td>
                  <td>
                    <Badge
                      t={
                        hf.risk_level === "High Overrun Risk"
                          ? "red"
                          : hf.risk_level === "Moderate Watch"
                          ? "amber"
                          : "green"
                      }
                    >
                      {hf.risk_level}
                    </Badge>
                  </td>
                  <td className="text-xs text-slate-600 max-w-xs">{hf.driver}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Row: Critical Path WBS Completion Forecast + Monte Carlo Probability Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden lg:col-span-2">
          <div className="px-4 py-3 border-b border-slate-200/80">
            <h4 className="text-sm font-bold text-slate-900">
              WBS & Pictorial Critical-Path Completion Date Intervals
            </h4>
            <p className="text-xs text-slate-500">
              Work package completion forecasts derived from historical daily crew output and total float sensitivity
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="erp-table w-full" data-testid="schedule-drivers-table">
              <thead>
                <tr>
                  <th>WBS Code</th>
                  <th>Work Package</th>
                  <th className="n">Progress</th>
                  <th className="n">Total Float</th>
                  <th>P50 Finish</th>
                  <th>P80 Finish (80% CI)</th>
                  <th>P95 Finish (95% CI)</th>
                </tr>
              </thead>
              <tbody>
                {(forecast.schedule_drivers || []).map((sd) => (
                  <tr key={sd.code}>
                    <td className="font-mono font-bold text-slate-800">{sd.code}</td>
                    <td>
                      <div className="font-medium text-slate-900">{sd.name}</div>
                      <div className="text-[10.5px] text-slate-400">
                        {sd.done_qty} / {sd.qty} {sd.uom}
                      </div>
                    </td>
                    <td className="n font-semibold">{sd.progress_pct}%</td>
                    <td className="n">
                      {sd.is_critical ? (
                        <Badge t="red">0d Critical</Badge>
                      ) : (
                        <Badge t="blue">{sd.float_days}d Float</Badge>
                      )}
                    </td>
                    <td className="num text-xs">{dmy(sd.p50_finish_date)}</td>
                    <td className="num text-xs font-bold text-amber-800">{dmy(sd.p80_finish_date)}</td>
                    <td className="num text-xs text-rose-800">{dmy(sd.p95_finish_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Monte Carlo Cost Probability Distribution Histogram */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              Monte Carlo Cost Distribution
            </div>
            <div className="text-sm font-bold text-slate-900 mb-2">
              EAC Probability Histogram ({forecast.iterations || 1000} Runs)
            </div>
            <ResponsiveContainer width="100%" height={195}>
              <BarChart data={forecast.distribution_buckets || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 9.5, fill: "#64748b" }} />
                <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 10, fill: "#64748b" }} />
                <Tooltip formatter={(v) => [`${v}% of simulated runs`, "Probability"]} />
                <Bar dataKey="probability_pct" name="Probability %" radius={[4, 4, 0, 0]}>
                  {(forecast.distribution_buckets || []).map((entry, idx) => (
                    <Cell key={idx} fill={entry.is_overrun ? "#E11D48" : "#10B981"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {Array.isArray(forecast.mitigation_log) && forecast.mitigation_log.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] space-y-1">
              <div className="font-bold text-slate-700">Latest Applied Recovery Directive:</div>
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-emerald-950">
                <div className="font-semibold">{forecast.mitigation_log[0].strategy}</div>
                <div className="text-[10px] text-emerald-700">
                  Bound: {forecast.mitigation_log[0].confidence_level} · By {forecast.mitigation_log[0].applied_by}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
