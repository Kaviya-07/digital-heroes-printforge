import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ProductionProgress from "../../components/admin/production/ProductionProgress";
import ProductionLogs from "../../components/admin/production/ProductionLogs";
import ProductionFiles from "../../components/admin/production/ProductionFiles";
import { cancelProductionJob, getProductionJob, retryProductionJob, updateProductionPriority } from "../../services/adminProduction.service";

export default function AdminProductionDetailsPage() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setJob(await getProductionJob(jobId)); setError(""); }
    catch (e) { setError(e.response?.data?.message || e.message || "Unable to load job"); }
  }, [jobId]);
  useEffect(() => {
    let current = true;
    getProductionJob(jobId)
      .then(data => { if (current) { setJob(data); setError(""); } })
      .catch(e => { if (current) setError(e.response?.data?.message || e.message || "Unable to load job"); });
    return () => { current = false; };
  }, [jobId]);
  useEffect(() => {
    if (!job || !["queued", "processing"].includes(job.status)) return undefined;
    const timer = window.setInterval(() => { void load(); }, 8000);
    return () => window.clearInterval(timer);
  }, [job, load]);
  async function act(fn, ...args) {
    try { await fn(...args); await load(); }
    catch (e) { setError(e.response?.data?.message || e.message || "Action failed"); }
  }
  if (!job) return <main className="space-y-4"><Link to="/admin/production" className="text-sm text-accent">← Production queue</Link>{error ? <p role="alert" className="rounded bg-red-50 p-4 text-sm text-danger">{error}</p> : <p className="text-sm text-muted">Loading production job…</p>}</main>;
  const order = job.order_items?.orders || {};
  const item = job.order_items || {};
  const values = [
    ["Order", order.order_number], ["Customer", order.profiles?.full_name],
    ["Product", item.product_name], ["Quantity", item.quantity],
    ["Job type", job.job_type?.replaceAll("_", " ")], ["Status", job.status],
    ["Priority", job.priority], ["Assigned administrator", job.assignedAdmin?.full_name || (job.assigned_to ? "Administrator" : "Unassigned")],
    ["Approved proof", job.proof ? `Version ${job.proof.version_number}` : "Not required"],
    ["CSV batch", job.csvBatch ? `${job.csvBatch.original_file_name} · ${job.csvBatch.status}` : "Not used"],
    ["Output formats", (job.output_formats || []).join(", ").toUpperCase()], ["Attempt count", `${job.attempt_count} / ${job.max_attempts}`],
    ["Worker", job.worker_id || "Not assigned"], ["Last heartbeat", job.heartbeat_at ? new Date(job.heartbeat_at).toLocaleString() : "—"],
    ["Error category", job.error_category || "—"], ["Source checksum", job.production_source_sha256 || "—"],
    ["Created", new Date(job.created_at).toLocaleString()], ["Started", job.started_at ? new Date(job.started_at).toLocaleString() : "—"],
    ["Completed", job.completed_at ? new Date(job.completed_at).toLocaleString() : "—"], ["Error", job.error_message || "—"],
  ];
  return <main className="space-y-5">
    <Link to="/admin/production" className="text-sm font-medium text-accent">← Production queue</Link>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold text-primary">Production job</h1><p className="mt-1 break-all text-xs text-muted">{job.id}</p></div><div className="flex gap-2">{job.status === "queued" && <><select aria-label="Priority" value={job.priority} onChange={e => act(updateProductionPriority, job.id, Number(e.target.value))} className="rounded border border-line px-2"><option value="1">Priority 1 (highest)</option>{Array.from({ length: 9 }, (_, i) => <option key={i + 2} value={i + 2}>Priority {i + 2}</option>)}</select><button onClick={() => act(cancelProductionJob, job.id)} className="rounded border border-line px-3 py-2 text-sm">Cancel queued</button></>}{job.status === "processing" && <button disabled={Boolean(job.cancel_requested_at)} onClick={() => act(cancelProductionJob, job.id)} className="rounded border border-line px-3 py-2 text-sm disabled:opacity-60">{job.cancel_requested_at ? "Cancellation requested" : "Request cancellation"}</button>}{job.status === "failed" && <button onClick={() => act(retryProductionJob, job.id)} className="rounded bg-primary px-3 py-2 text-sm text-white">Retry as new attempt</button>}</div></div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">{error}</p>}
    {job.status === "queued" && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">This job is queued. Rendering and progress updates begin only when a production worker is running.</p>}
    {job.status === "processing" && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Progress shown here comes from persisted worker counters.</p>}
    <section className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">{values.map(([label, value]) => <div key={label}><p className="text-xs text-muted">{label}</p><p className="mt-1 break-words text-sm font-medium capitalize text-primary">{value ?? "—"}</p></div>)}</section>
    <ProductionProgress job={job}/><ProductionLogs jobId={job.id} logs={job.logs}/><ProductionFiles files={job.files}/>
  </main>;
}
