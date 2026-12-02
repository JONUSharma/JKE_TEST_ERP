import React, { useEffect, useState } from "react";
import { api, errMsg } from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { Btn, Badge, inputCls } from "@/components/common";
import RegisterTable from "@/components/RegisterTable";
import { toast } from "sonner";
import * as I from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { inr } from "@/lib/fmt";
import { getWorkspaceAccessToken } from "@/lib/googleWorkspace";

export default function BOQStudio({
  matrixUrl,
  quoteUrl,
  sendRfqUrl,
  pickUrl,
  autoFillUrl,
  productMasterUrl,
  vendorFetch,
  lockedKey,
  rateKey,
  canEdit = true,
  roundPrefix = "V",
  onChanged,
}) {
  const { cid } = useApp();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [masterDrawer, setMasterDrawer] = useState(null); // "products" | "vendors" | "subcontractors"
  const [vendors, setVendors] = useState([]);
  const [sel, setSel] = useState({ item_ids: [], vendor_ids: [], due_date: "", notes: "" });

  const load = async () => {
    try {
      setData((await api.get(matrixUrl)).data);
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  useEffect(() => {
    load(); // eslint-disable-line
  }, [matrixUrl]);
  useEffect(() => {
    vendorFetch?.().then(setVendors); // eslint-disable-line
  }, []);

  if (!data) return <div className="text-slate-500 text-center py-10">Loading BOQ Studio…</div>;

  const setCell = async (item_id, c, rate) => {
    if (!canEdit) return;
    try {
      await api.post(quoteUrl, { item_id, vendor_id: c.vendor_id, round: c.round, rate: Number(rate) || 0 });
      load();
      onChanged?.();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const pick = async (item_id, c, rate) => {
    if (!canEdit) return;
    try {
      await api.post(pickUrl, { item_id, vendor_id: c.vendor_id, rate: Number(rate) || 0 });
      toast.success("Vendor + rate locked for this item (Material cost head updated)");
      load();
      onChanged?.();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const handleProductMasterAction = async (item, action) => {
    try {
      if (productMasterUrl) {
        const res = (await api.post(productMasterUrl, { item_id: item.id, action })).data;
        toast.success(
          action === "add"
            ? `Added "${item.desc}" to Product Master (${res.product?.code || "New"})`
            : `Skipped Product Master for "${item.desc}" — item continues for RFQ & quoting`
        );
      } else if (action === "add" && cid) {
        const p = (
          await api.post(`/c/${cid}/r/products`, {
            name: item.desc,
            category: "Electrical",
            uom: item.uom || "Nos",
            hsn: "8537",
            gst_pct: 18,
            ref_rate: Number(item.locked_rate || item.est_rate || 0),
          })
        ).data;
        toast.success(`Added "${item.desc}" to Product Master (${p.code})`);
      }
      load();
      onChanged?.();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const openSend = () => {
    setSel({ item_ids: data.items.map((i) => i.id), vendor_ids: [], due_date: "", notes: "" });
    setSendOpen(true);
  };
  const sendRfq = async () => {
    if (!sel.vendor_ids.length) return toast.error("Pick at least one vendor");
    setBusy(true);
    try {
      const gmail_access_token = getWorkspaceAccessToken();
      const r = (await api.post(sendRfqUrl, { ...sel, gmail_access_token })).data;
      toast.success(`RFQ email dispatched to ${r.vendors?.length || 0} vendor(s) · round ${r.round}`);
      setSendOpen(false);
      load();
      onChanged?.();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };
  const autoFill = async () => {
    setBusy(true);
    try {
      const r = (await api.post(autoFillUrl)).data;
      toast.success(`Auto-filled ${r.cells_filled || 0} cell(s) from ${r.processed || 0} email(s)`);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setBusy(false);
  };

  const cheapestForItem = (row) => {
    const rates = Object.entries(row.cells)
      .map(([k, v]) => [k, Number(v.rate)])
      .filter(([, r]) => r > 0);
    if (!rates.length) return null;
    rates.sort((a, b) => a[1] - b[1]);
    return rates[0][0];
  };

  const unlistedCount = (data.items || []).filter((i) => !i.in_product_master).length;

  return (
    <div className="space-y-3" data-testid="boq-studio">
      <div className="bg-slate-50 border rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[12px] text-slate-600 flex flex-wrap items-center gap-2">
          <span>
            <b>{data.items.length}</b> BOQ items · <b>{data.vendors.length}</b> vendor(s) · rounds <b>{data.rounds.join(", ") || "—"}</b>
          </span>
          {unlistedCount > 0 && (
            <Badge t="amber">
              {unlistedCount} item(s) not in Product Master (can still be quoted & processed, or added/skipped below)
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Btn variant="outline" onClick={() => setMasterDrawer("products")} data-testid="boq-open-product-master">
            <I.Package className="w-3.5 h-3.5 mr-1" />Product Master
          </Btn>
          <Btn variant="outline" onClick={() => setMasterDrawer("vendors")} data-testid="boq-open-vendor-master">
            <I.Building2 className="w-3.5 h-3.5 mr-1" />Vendor Master
          </Btn>
          <Btn variant="outline" onClick={() => setMasterDrawer("subcontractors")} data-testid="boq-open-sub-master">
            <I.HardHat className="w-3.5 h-3.5 mr-1" />Subcontractor Master
          </Btn>
          {canEdit && autoFillUrl && (
            <Btn variant="outline" onClick={autoFill} disabled={busy} data-testid="boq-autofill">
              <I.Sparkles className="w-3.5 h-3.5 mr-1" />Auto-fill from mailbox
            </Btn>
          )}
          {canEdit && (
            <Btn onClick={openSend} disabled={busy} data-testid="boq-send-rfq">
              <I.Send className="w-3.5 h-3.5 mr-1" />Send RFQ to vendors
            </Btn>
          )}
        </div>
      </div>

      {data.items.length === 0 ? (
        <div className="bg-white border rounded-lg p-10 text-center text-slate-500">
          <I.ListChecks className="w-8 h-8 mx-auto mb-2 text-slate-400" />
          No BOQ items yet. Upload the BOQ document to populate this table.
        </div>
      ) : (
        <div className="bg-white border rounded-lg overflow-x-auto">
          <table className="erp-table w-full" data-testid="boq-studio-table">
            <thead>
              <tr>
                <th className="text-left sticky left-0 bg-white z-10">#</th>
                <th className="text-left sticky left-[32px] bg-white z-10 min-w-[270px]">BOQ Item & Product Master Status</th>
                <th>UOM</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Est. rate</th>
                {data.columns.map((c) => (
                  <th key={c.key} className="text-right min-w-[110px]">
                    <div className="text-[11px] font-semibold truncate" title={c.vendor_name}>
                      {c.vendor_name}
                    </div>
                    <div className="text-[10px] text-slate-500 font-normal">
                      {roundPrefix}
                      {c.round}
                    </div>
                  </th>
                ))}
                <th className="text-right min-w-[140px]">Picked</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, idx) => {
                const best = cheapestForItem(row);
                const picked_vid = row.item[lockedKey];
                const picked_rate = row.item[rateKey];
                const inMaster = !!row.item.in_product_master;
                const skipped = !!row.item.master_skipped;
                return (
                  <tr key={row.item.id}>
                    <td className="text-[11px] text-slate-400 sticky left-0 bg-white">{idx + 1}</td>
                    <td className="sticky left-[32px] bg-white">
                      <div className="text-[12px] font-medium">{row.item.desc}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {row.item.code && <span className="text-[10px] text-slate-500 font-mono">{row.item.code}</span>}
                        {inMaster ? (
                          <Badge t="green">In Product Master ({row.item.product_code || "Linked"})</Badge>
                        ) : skipped ? (
                          <Badge t="blue">Master Skipped · Quoting Active</Badge>
                        ) : (
                          <Badge t="amber">Unlisted · Quotes Allowed</Badge>
                        )}
                        {!inMaster && canEdit && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleProductMasterAction(row.item, "add")}
                              className="text-[10px] bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 rounded px-1.5 py-0.5 font-medium"
                              data-testid={`boq-add-master-${row.item.id}`}
                            >
                              + Add to Product Master
                            </button>
                            {!skipped && (
                              <button
                                type="button"
                                onClick={() => handleProductMasterAction(row.item, "skip")}
                                className="text-[10px] bg-slate-100 text-slate-600 hover:bg-slate-200 rounded px-1.5 py-0.5"
                                data-testid={`boq-skip-master-${row.item.id}`}
                              >
                                Skip
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="text-[12px]">{row.item.uom}</td>
                    <td className="text-right text-[12px]">{row.item.qty}</td>
                    <td className="text-right text-[12px] text-slate-500">{row.item.est_rate ? inr(row.item.est_rate) : "—"}</td>
                    {data.columns.map((c) => {
                      const cell = row.cells[c.key] || {};
                      const r = cell.rate;
                      const isBest = best === c.key;
                      const isPicked = picked_vid === c.vendor_id && Number(picked_rate) === Number(r);
                      return (
                        <td key={c.key} className={`text-right p-1 ${isBest ? "bg-emerald-50" : ""} ${isPicked ? "ring-2 ring-indigo-300" : ""}`}>
                          <input
                            type="number"
                            step="any"
                            defaultValue={r ?? ""}
                            disabled={!canEdit}
                            onBlur={(e) => {
                              const nv = Number(e.target.value) || 0;
                              if (nv !== Number(r || 0)) setCell(row.item.id, c, nv);
                            }}
                            className={`w-[100px] text-right text-[12px] border rounded px-1 py-0.5 ${cell.status === "Invited" ? "bg-slate-50" : "bg-white"}`}
                            data-testid={`boq-cell-${row.item.id}-${c.key}`}
                            title={cell.source ? `source: ${cell.source}` : cell.status}
                          />
                          {r > 0 && canEdit && (
                            <button
                              className="block text-[10px] text-indigo-600 mt-0.5 hover:underline mx-auto"
                              onClick={() => pick(row.item.id, c, r)}
                              data-testid={`boq-pick-${row.item.id}-${c.key}`}
                            >
                              pick
                            </button>
                          )}
                        </td>
                      );
                    })}
                    <td className="text-right">
                      {picked_vid && picked_rate ? (
                        <div>
                          <div className="text-[12px] font-semibold text-indigo-700">{inr(picked_rate)}</div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {data.vendors.find((v) => v.vendor_id === picked_vid)?.vendor_name || "—"}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 font-semibold">
              <tr>
                <td colSpan={5 + data.columns.length} className="text-right text-[12px] py-2">
                  Total locked cost
                </td>
                <td className="text-right text-[13px]" data-testid="boq-total-locked">
                  {inr(data.items.reduce((s, it) => s + (it[rateKey] || 0) * (it.qty || 0), 0))}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      <Dialog open={sendOpen} onOpenChange={setSendOpen}>
        <DialogContent className="bg-white max-w-2xl">
          <DialogHeader>
            <DialogTitle>Send RFQ to vendors</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-[13px]">
            <label className="block">
              <span className="text-[11px] font-medium text-slate-600">Vendors</span>
              <div className="border rounded p-2 max-h-56 overflow-y-auto grid grid-cols-2 gap-1">
                {vendors.length === 0 ? (
                  <div className="text-[12px] text-slate-500">No vendors available</div>
                ) : (
                  vendors.map((v) => (
                    <label key={v.id} className="flex items-center gap-2 text-[12px]">
                      <input
                        type="checkbox"
                        checked={sel.vendor_ids.includes(v.id)}
                        onChange={(e) =>
                          setSel((s) => ({
                            ...s,
                            vendor_ids: e.target.checked ? [...s.vendor_ids, v.id] : s.vendor_ids.filter((x) => x !== v.id),
                          }))
                        }
                        data-testid={`rfq-vendor-${v.id}`}
                      />
                      <span className="truncate">
                        {v.name} <span className="text-slate-400">{v.email ? "•" : "(no email)"}</span>
                      </span>
                    </label>
                  ))
                )}
              </div>
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-slate-600">Items (default: all — including unlisted BOQ products)</span>
              <div className="border rounded p-2 max-h-40 overflow-y-auto">
                {data.items.map((it) => (
                  <label key={it.id} className="flex items-center gap-2 text-[12px]">
                    <input
                      type="checkbox"
                      checked={sel.item_ids.includes(it.id)}
                      onChange={(e) =>
                        setSel((s) => ({
                          ...s,
                          item_ids: e.target.checked ? [...s.item_ids, it.id] : s.item_ids.filter((x) => x !== it.id),
                        }))
                      }
                    />
                    <span className="truncate">
                      {it.desc} ({it.qty} {it.uom}) {!it.in_product_master && <span className="text-amber-700 text-[10px]">[Unlisted]</span>}
                    </span>
                  </label>
                ))}
              </div>
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-slate-600">Reply due date</span>
              <input type="date" className={inputCls} value={sel.due_date} onChange={(e) => setSel({ ...sel, due_date: e.target.value })} data-testid="rfq-due" />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-slate-600">Notes (shown in email)</span>
              <textarea className="w-full border rounded px-2 py-1.5 text-[13px]" rows={2} value={sel.notes} onChange={(e) => setSel({ ...sel, notes: e.target.value })} />
            </label>
          </div>
          <DialogFooter>
            <Btn variant="outline" onClick={() => setSendOpen(false)}>
              Cancel
            </Btn>
            <Btn onClick={sendRfq} disabled={busy} data-testid="rfq-send-confirm">
              {busy ? "Sending…" : "Send RFQ"}
            </Btn>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!masterDrawer} onOpenChange={(o) => !o && {}}>
        <DialogContent className="bg-white max-w-5xl max-h-[85vh] overflow-y-auto" data-testid="boq-master-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>
                {masterDrawer === "products"
                  ? "Product Master"
                  : masterDrawer === "vendors"
                  ? "Vendor Master"
                  : "Subcontractor Master"}
              </span>
              <Btn
                variant="outline"
                onClick={() => {
                  setMasterDrawer(null);
                  load();
                  vendorFetch?.().then(setVendors);
                }}
              >
                Done
              </Btn>
            </DialogTitle>
          </DialogHeader>
          {masterDrawer && <RegisterTable reg={masterDrawer} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
