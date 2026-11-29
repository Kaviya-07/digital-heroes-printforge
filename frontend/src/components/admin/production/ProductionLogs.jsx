import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getProductionLogs } from "../../../services/adminProduction.service";

export default function ProductionLogs({ jobId, logs = [] }) {
  const routeParams = useParams();
  const targetJobId = jobId || routeParams.jobId;
  const [items, setItems] = useState(logs);
  const [page, setPage] = useState(1);
  const [level, setLevel] = useState("");
  const [pagination, setPagination] = useState({ totalPages: 1 });
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    getProductionLogs(targetJobId, { page, limit: 20, level }).then(result => {
      if (live) { setItems(result.items || []); setPagination(result.pagination || { totalPages: 1 }); setError(""); }
    }).catch(e => { if (live) setError(e.response?.data?.message || "Unable to load logs"); });
    return () => { live = false; };
  }, [targetJobId, page, level]);
  return <section className="rounded-xl border border-line bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Production logs</h2><select value={level} onChange={e => { setLevel(e.target.value); setPage(1); }} aria-label="Filter log level" className="rounded border border-line px-2 py-1 text-sm"><option value="">All levels</option>{["info", "warning", "error", "success"].map(x => <option key={x}>{x}</option>)}</select></div>
    {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    {!items.length ? <p className="mt-3 text-sm text-muted">No log entries have been recorded.</p> : <div className="mt-3 divide-y divide-line">{items.map(log => <article key={log.id} className="py-3 first:pt-0"><div className="flex flex-wrap justify-between gap-2"><span className="text-sm font-medium capitalize">{log.log_level} · {log.message}</span><time className="text-xs text-muted">{new Date(log.created_at).toLocaleString()}</time></div>{log.details && Object.keys(log.details).length > 0 && <pre className="mt-1 overflow-auto text-xs text-muted">{JSON.stringify(log.details)}</pre>}</article>)}</div>}
    <div className="mt-3 flex items-center justify-between text-xs text-muted"><span>Page {page} of {pagination.totalPages || 1}</span><div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage(x => x - 1)} className="rounded border border-line px-2 py-1 disabled:opacity-40">Previous</button><button disabled={page >= (pagination.totalPages || 1)} onClick={() => setPage(x => x + 1)} className="rounded border border-line px-2 py-1 disabled:opacity-40">Next</button></div></div>
  </section>;
}
