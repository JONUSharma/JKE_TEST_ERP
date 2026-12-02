import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { API, api, errMsg, openBlob } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { inr, dmy, numf, applyTheme } from "@/lib/fmt";
import { Badge, Btn, inputCls, Kpi } from "@/components/common";
import { toast } from "sonner";
import { CheckCircle2, LogOut, Download } from "lucide-react";

export function VendorLink() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [v, setV] = useState({});
  const [done, setDone] = useState(null);
  useEffect(() => {
    axios.get(`${API}/public/v/${token}`).then((r) => {
      setD(r.data);
      applyTheme(r.data.company.theme);
      if (r.data.type === "rfq") {
        setV({ items: r.data.ref.items.map((i) => ({ ...i, rate: "", gst_pct: 18 })), freight: 0 });
      } else if (r.data.type === "vendor_expediting") {
        setV({
          gtp_ref: "DWG-BHEL-315MVA-AFC-R1",
          mqp_confirmed: "Confirmed as per IEC 60076 / IS 2026",
          fat_date: "2026-12-10",
          asn_no: "ASN-EHV-2026-108",
          vehicle_no: "OD-01-TR-9921 (Hydraulic Axle Trailer)",
          remarks: "All Type & Routine Test Reports uploaded for MDCC release.",
        });
      } else if (r.data.type === "client_jms") {
        setV({
          client_rep_name: `${r.data.ref?.client || "Client"} Resident Executive Engineer`,
          client_designation: "Executive Engineer (EHV / Project Monitoring)",
          certified_value: 6450000,
          itp_witness_ref: "ITP-FND-ERC-2026-SIGNED",
          remarks: "Verified Pictorial Visual Tracker progress, geo-tagged DPR photos & Code-1 AFC compliance.",
        });
      } else {
        setV({});
      }
    }).catch((e) => setErr(errMsg(e)));
  }, [token]);
  const submit = async () => { try { setDone((await axios.post(`${API}/public/v/${token}`, v)).data.message); } catch (e) { toast.error(errMsg(e)); } };
  if (err) return <div className="p-10 text-center">{err}</div>;
  if (!d) return <div className="p-10 text-center">Loading…</div>;
  const F = (k, l, t = "text") => <label className="block text-[12px]">{l}<input type={t} className={inputCls + " h-10"} value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: t === "number" ? Number(e.target.value) : e.target.value })} data-testid={`vl-${k}`} /></label>;
  const closed = d.expired || (d.status !== "Open" && !["vendor_expediting", "client_jms"].includes(d.type));
  return (
    <div className="min-h-screen bg-[#F4F6F9]">
      <div className="erp-sidebar px-6 py-4"><div className="max-w-3xl mx-auto flex items-center justify-between"><div className="font-heading font-semibold">{d.company.name}</div><Badge t={closed ? "red" : "green"}>{d.expired ? "Link expired" : "Active Self-Service Magic Link"}</Badge></div></div>
      <div className="max-w-3xl mx-auto p-6">
        <div className="bg-white border rounded-xl p-5 space-y-4" data-testid="vendor-link-page">
          <h1 className="text-xl font-heading font-semibold">{{
            rfq: `Quotation for RFQ ${d.ref?.number}`,
            onboarding: "Vendor registration",
            po_ack: `Acknowledge PO ${d.ref?.number}`,
            bill: `Submit bill against PO ${d.ref?.number}`,
            vendor_expediting: `Vendor Self-Service Expediting Portal — ${d.ref?.code || "EPC"} (GTP / FAT / ASN Dispatch)`,
            client_jms: `Client Resident Engineer Digital Co-Sign Portal — ${d.ref?.code || "EPC"} (JMS & ITP Check-Sheet)`,
          }[d.type]}</h1>
          {d.vendor && <p className="text-[13px] text-slate-600">Partner: <b>{d.vendor.name}</b></p>}
          {done ? <div className="flex items-center gap-2 text-emerald-700 font-semibold p-3 bg-emerald-50 border border-emerald-200 rounded-lg" data-testid="vendor-link-done"><CheckCircle2 className="w-5 h-5" />{done}</div> : closed ? <p className="text-slate-600">This secure link can no longer be used. Please contact the buyer for a new link.</p> : (<>
            {d.type === "rfq" && (<>
              <p className="text-[12px] text-slate-500">{d.ref.title} · quote by {dmy(d.ref.due_date)} · delivery at {d.ref.delivery_location || "-"}</p>
              <Btn variant="outline" onClick={() => window.open(`${API}/public/v/${token}/pdf`, "_blank")}><Download className="w-3.5 h-3.5" />Download RFQ PDF</Btn>
              <table className="erp-table w-full"><thead><tr><th>Item</th><th className="n">Qty</th><th>Rate (₹, excl. GST)</th><th>GST %</th></tr></thead>
                <tbody>{v.items.map((it, i) => <tr key={i}><td>{it.desc}</td><td className="n">{it.qty} {it.uom}</td><td><input type="number" className={inputCls + " h-10"} value={it.rate} onChange={(e) => setV({ ...v, items: v.items.map((x, j) => (j === i ? { ...x, rate: Number(e.target.value) } : x)) })} data-testid={`vl-rate-${i}`} /></td>
                  <td><input type="number" className={inputCls + " h-10 w-20"} value={it.gst_pct} onChange={(e) => setV({ ...v, items: v.items.map((x, j) => (j === i ? { ...x, gst_pct: Number(e.target.value) } : x)) })} /></td></tr>)}</tbody></table>
              <div className="grid sm:grid-cols-3 gap-3">{F("freight", "Freight (₹)", "number")}{F("payment_terms", "Payment terms")}{F("delivery_period", "Delivery period")}</div>
            </>)}
            {d.type === "onboarding" && <div className="grid sm:grid-cols-2 gap-3">{F("name", "Firm name")}{F("gstin", "GSTIN")}{F("pan", "PAN")}{F("category", "Category")}{F("state", "State")}{F("email", "Email")}{F("phone", "Phone")}{F("contact_person", "Contact person")}{F("bank_account", "Bank account")}{F("ifsc", "IFSC")}</div>}
            {d.type === "po_ack" && <><p className="text-[13px]">PO value {inr(d.ref.total)} · delivery by {dmy(d.ref.delivery_date)}</p><div className="grid sm:grid-cols-2 gap-3">{F("acknowledged_by", "Your name")}{F("committed_delivery", "Committed delivery date", "date")}{F("remarks", "Remarks")}</div></>}
            {d.type === "bill" && <div className="grid sm:grid-cols-2 gap-3">{F("bill_no", "Invoice no")}{F("bill_date", "Invoice date", "date")}{F("amount", "Invoice amount (₹)", "number")}{F("remarks", "Remarks")}</div>}
            {d.type === "vendor_expediting" && (
              <div className="space-y-3">
                <div className="rounded-lg bg-sky-50 border border-sky-200 p-3 text-[12px] text-sky-900">
                  <b>Zero Email Ping-Pong:</b> Submit your GTP/GA Drawing reference, request Factory Acceptance Test (FAT) witness dates, and log your Advance Shipping Notice (ASN) directly into the EPC Switchyard SLD & M4 Expediting pipeline.
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {F("gtp_ref", "GTP / GA Drawing Number (for Code-1 AFC)")}
                  {F("mqp_confirmed", "Manufacturing Quality Plan (MQP) Standard")}
                  {F("fat_date", "Proposed FAT Witness Date", "date")}
                  {F("asn_no", "Advance Shipping Notice (ASN) / Packing List No.")}
                  {F("vehicle_no", "Trailer / Consignment Vehicle Registration")}
                  {F("remarks", "Type Test / Routine Test Certificate Notes")}
                </div>
              </div>
            )}
            {d.type === "client_jms" && (
              <div className="space-y-3">
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-[12px] text-emerald-900">
                  <b>Client Resident Engineer Digital Co-Sign:</b> Project <b>{d.ref?.code} · {d.ref?.name}</b> ({numf(d.ref?.physical_pct)}% Physical Progress). Digitally co-signing this Joint Measurement Sheet (JMS) generates a cryptographic certificate and unlocks the contractor&apos;s Schedule-1/2 Client RA Bill.
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {F("client_rep_name", "Client Resident Engineer Name")}
                  {F("client_designation", "Designation / Division")}
                  {F("certified_value", "Certified Net Measurement Value (₹)", "number")}
                  {F("itp_witness_ref", "Verified Digital ITP & Code-1 AFC Reference")}
                  <div className="sm:col-span-2">{F("remarks", "Inspection & Measurement Verification Remarks")}</div>
                </div>
              </div>
            )}
            <Btn onClick={submit} className="h-10 px-5" data-testid="vl-submit">
              {d.type === "client_jms" ? "Digitally Co-Sign JMS & ITP Certificate" : d.type === "vendor_expediting" ? "Sync GTP, FAT Call & ASN to Project" : "Submit"}
            </Btn>
            <p className="text-[11px] text-slate-500">Your submission syncs directly to the live EPC project control register with an immutable timestamp.</p>
          </>)}
        </div>
      </div>
    </div>
  );
}

export function Verify() {
  const { code } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => { axios.get(`${API}/public/verify/${code}`).then((r) => setD(r.data)).catch((e) => setErr(errMsg(e))); }, [code]);
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-6">
      <div className="bg-white border rounded-xl p-6 max-w-md w-full text-center" data-testid="verify-page">
        {err ? <><Badge t="red">Not verified</Badge><p className="mt-3">{err}</p></> : !d ? "Checking…" : <><CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" /><h1 className="text-lg font-heading font-semibold mt-2">Genuine document</h1><p className="text-[13px] mt-2">{d.doc_type} <b>{d.number}</b><br />issued by {d.company_name}<br />generated {dmy(d.at)}</p></>}
      </div>
    </div>
  );
}

export function Portal() {
  const { user, logout, loading } = useApp();
  const nav = useNavigate();
  const { cid, pid } = useParams();
  const [list, setList] = useState(null);
  const [d, setD] = useState(null);
  useEffect(() => { if (user) api.get("/portal/projects").then((r) => setList(r.data)); }, [user]);
  useEffect(() => { if (cid && pid) api.get(`/portal/${cid}/projects/${pid}`).then((r) => setD(r.data)).catch((e) => toast.error(errMsg(e))); }, [cid, pid]);
  if (loading) return null;
  if (!user) { nav("/login"); return null; }
  return (
    <div className="min-h-screen bg-[#F4F6F9]">
      <div className="bg-[#0B1220] text-white px-6 py-3 flex items-center justify-between"><div className="font-heading font-semibold">Client portal <Badge t="grey">Read-only</Badge></div><button onClick={logout} className="text-[12px] flex items-center gap-1" data-testid="portal-logout"><LogOut className="w-3.5 h-3.5" />Logout</button></div>
      <div className="max-w-5xl mx-auto p-6 space-y-4">
        {!pid ? (<div className="grid sm:grid-cols-2 gap-3" data-testid="portal-projects">{(list || []).map((p) => (
          <button key={p.id} onClick={() => nav(`/portal/${p.company_id}/${p.id}`)} className="text-left bg-white border rounded-xl p-4 hover:shadow" data-testid={`portal-project-${p.code}`}>
            <div className="text-[11px] text-slate-500">{p.company_name}</div><div className="font-mono text-[12px]">{p.code}</div><div className="font-medium">{p.name}</div>
            <div className="h-2 bg-slate-100 rounded mt-3"><div className="h-2 rounded bg-emerald-600" style={{ width: `${p.physical_pct || 0}%` }} /></div><div className="text-[11px] mt-1">{numf(p.physical_pct)}% complete</div></button>))}
          {list && !list.length && <p className="text-slate-500">No projects shared with you yet.</p>}</div>
        ) : !d ? "Loading…" : (<>
          <button className="text-[12px] underline" onClick={() => nav("/portal")}>← All projects</button>
          <h1 className="text-xl font-heading font-semibold">{d.project.code} · {d.project.name}</h1>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3"><Kpi label="Contract value" value={inr(d.project.contract_value)} /><Kpi label="Progress" value={`${numf(d.project.physical_pct)}%`} /><Kpi label="Billed" value={inr(d.project.billed_value)} /><Kpi label="Completion" value={dmy(d.project.end_date)} /></div>
          <div className="bg-white border rounded-lg"><div className="p-3 font-semibold text-[13px] border-b">Milestones</div><table className="erp-table w-full" data-testid="portal-milestones"><tbody>{d.milestones.map((m) => <tr key={m.code}><td>{m.code}</td><td>{m.name}</td><td className="w-1/3"><div className="h-2 bg-slate-100 rounded"><div className="h-2 rounded bg-emerald-600" style={{ width: `${m.pct}%` }} /></div></td><td className="n">{m.pct}%</td></tr>)}</tbody></table></div>
          <div className="bg-white border rounded-lg"><div className="p-3 font-semibold text-[13px] border-b">RA bills & payment status</div><table className="erp-table w-full" data-testid="portal-bills"><thead><tr><th>Bill</th><th>Date</th><th className="n">Invoice total</th><th className="n">Received</th><th>Status</th><th /></tr></thead>
            <tbody>{d.ra_bills.map((b) => <tr key={b.id}><td>{b.number}</td><td>{dmy(b.bill_date)}</td><td className="n">{inr(b.invoice_total)}</td><td className="n">{inr(b.received)}</td><td><Badge>{b.payment_status}</Badge></td><td><Btn variant="outline" onClick={() => openBlob(`/portal/${cid}/pdf/${b.id}`)}>PDF</Btn></td></tr>)}</tbody></table>
            {!d.ra_bills.length && <p className="p-3 text-[12px] text-slate-500">No certified bills yet.</p>}</div>
        </>)}
      </div>
    </div>
  );
}
