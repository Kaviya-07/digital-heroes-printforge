import { useEffect, useState } from "react";
import { createProductionJob, getEligibleProductionItems, getProductionAdministrators } from "../../../services/adminProduction.service";

export default function ProductionJobForm({ onCreated, onClose, preferredItemId = "" }) {
  const [items, setItems] = useState([]);
  const [administrators, setAdministrators] = useState([]);
  const [itemId, setItemId] = useState(preferredItemId);
  const [type, setType] = useState("single");
  const [csv, setCsv] = useState("");
  const [priority, setPriority] = useState(5);
  const [assignedTo, setAssignedTo] = useState("");
  const [formats, setFormats] = useState(["pdf", "png"]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    Promise.all([getEligibleProductionItems(), getProductionAdministrators()])
      .then(([eligible, admins]) => { setItems(eligible); setAdministrators(admins); })
      .catch(e => setError(e.response?.data?.message || e.message || "Unable to load production options"));
  }, []);
  const item = items.find(x => x.id === itemId);
  useEffect(() => { if (item?.csvRequired) setType("variable_data"); }, [item?.id]);
  async function submit(e) {
    e.preventDefault();
    if (!item || busy) return;
    setBusy(true); setError("");
    try {
      await createProductionJob({ orderItemId: item.id, jobType: type, proofId: item.requires_proof ? item.approvedProof?.id : null, variableDataJobId: type === "variable_data" ? csv : null, priority: Number(priority), assignedTo: assignedTo || null, outputFormats: formats });
      onCreated();
    } catch (e) { setError(e.response?.data?.message || e.message || "Unable to create the job"); }
    finally { setBusy(false); }
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4"><form onSubmit={submit} className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-auto rounded-xl bg-white p-5 shadow-xl">
    <div className="flex justify-between"><h2 className="text-lg font-semibold">Create production job</h2><button type="button" onClick={onClose}>Close</button></div>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-danger">{error}</p>}
    <label className="block text-sm">Eligible order item<select required value={itemId} onChange={e => { setItemId(e.target.value); setCsv(""); setType("single"); }} className="mt-1 w-full rounded border border-line p-2"><option value="">Select order item</option>{items.filter(x => x.eligible).map(x => <option value={x.id} key={x.id}>{x.orders?.order_number} · {x.product_name} · Qty {x.quantity}</option>)}</select></label>
    {item && <>
      <p className="text-xs text-muted">Quantity: {item.quantity} · Proof: {item.requires_proof ? `approved v${item.approvedProof?.version_number}` : "not required"}</p>
      <label className="block text-sm">Job type<select value={type} onChange={e => setType(e.target.value)} className="mt-1 w-full rounded border border-line p-2"><option value="single" disabled={item.csvRequired}>Single</option><option value="variable_data" disabled={!item.csvRequired}>Variable data</option></select></label>
      {item.csvRequired && <label className="block text-sm">Validated CSV batch<select required value={csv} onChange={e => setCsv(e.target.value)} className="mt-1 w-full rounded border border-line p-2"><option value="">Select CSV batch</option>{item.validatedCsvBatches.map(batch => <option key={batch.id} value={batch.id}>{batch.id} · {batch.total_rows} rows</option>)}</select></label>}
      <label className="block text-sm">Priority (1 highest, 10 lowest)<input type="number" min="1" max="10" value={priority} onChange={e => setPriority(e.target.value)} className="mt-1 w-full rounded border border-line p-2"/></label>
      <label className="block text-sm">Assigned administrator<select value={assignedTo} onChange={e => setAssignedTo(e.target.value)} className="mt-1 w-full rounded border border-line p-2"><option value="">Unassigned</option>{administrators.map(admin => <option key={admin.id} value={admin.id}>{admin.full_name || admin.id}</option>)}</select></label>
      <fieldset className="flex gap-4 text-sm"><legend>Output formats</legend>{["pdf", "png"].map(format => <label key={format} className="flex gap-1"><input type="checkbox" checked={formats.includes(format)} onChange={() => setFormats(value => value.includes(format) ? value.filter(x => x !== format) : [...value, format])}/>{format.toUpperCase()}</label>)}</fieldset>
    </>}
    {!items.some(x => x.eligible) && <p className="text-sm text-muted">No order items currently meet production requirements.</p>}
    <div className="flex justify-end gap-2"><button type="button" onClick={onClose} className="rounded border border-line px-3 py-2">Cancel</button><button disabled={!item?.eligible || !formats.length || busy} className="rounded bg-primary px-4 py-2 text-white disabled:opacity-50">{busy ? "Queueing…" : "Create queued job"}</button></div>
  </form></div>;
}
