import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, FilePlus2, Image as ImageIcon, Pencil, Search, ToggleLeft, ToggleRight } from "lucide-react";
import { getAdminTemplates, updateTemplateStatus } from "../../services/templateGallery.service";
import { getProducts } from "../../services/product.service";
import EmptyState from "../../components/common/EmptyState";

const field = "rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-accent";

export default function AdminTemplatesPage() {
  const [result, setResult] = useState({ items: [], pagination: {}, summary: {} });
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [productId, setProductId] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setBusy(true); setError("");
    try { setResult(await getAdminTemplates({ page, limit: 12, search, productId: productId || undefined, status })); }
    catch (e) { setError(e.response?.data?.message || "Unable to load templates."); }
    finally { setBusy(false); }
  }, [page, search, productId, status]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { getProducts({ page: 1, limit: 100 }).then(r => setProducts(r.products || [])).catch(() => {}); }, []);

  async function toggle(item) {
    try { await updateTemplateStatus(item.id, !item.is_active); setNotice(`Template ${item.is_active ? "deactivated" : "activated"}.`); await load(); }
    catch (e) { setError(e.response?.data?.message || "Unable to change template status."); }
  }
  function duplicate(item) {
    const query = new URLSearchParams({ duplicate: item.id });
    window.location.assign(`/admin/templates/new?${query}`);
  }

  const summary = result.summary || {};
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold text-primary">Design templates</h2><p className="mt-1 text-sm text-muted">Create product ready layouts and variable data fields.</p></div><Link to="/admin/templates/new" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90"><FilePlus2 size={17}/>Create template</Link></div>
    {notice && <div role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
    {error && <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[["All templates",summary.total], ["Active",summary.active], ["Inactive",summary.inactive], ["Variable data",summary.variableData]].map(([label,value])=><div key={label} className="rounded-xl border border-line bg-white p-4"><p className="text-sm text-muted">{label}</p><p className="mt-2 text-2xl font-bold text-primary">{value ?? "—"}</p></div>)}</div>
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-white p-3 sm:flex-row">
      <label className="relative flex-1"><Search className="absolute left-3 top-3 text-muted" size={16}/><input className={`${field} w-full pl-9`} value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Search templates" aria-label="Search templates"/></label>
      <select className={field} value={productId} onChange={e=>{setProductId(e.target.value);setPage(1);}}><option value="">All products</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <select className={field} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
    </div>
    {busy ? <div className="rounded-xl border border-line bg-white p-10 text-center text-sm text-muted">Loading templates…</div> : result.items.length === 0 ? <EmptyState icon={ImageIcon} title="No templates found" description="Create a template or adjust your filters."/> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{result.items.map(item=><article key={item.id} className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="relative flex aspect-[4/3] items-center justify-center bg-cream"><img src={item.preview_url || ""} alt={`${item.name} preview`} className="h-full w-full object-contain" onError={e=>{e.currentTarget.style.display="none";}}/><span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-primary">{item.is_active ? "Active" : "Inactive"}</span></div>
      <div className="space-y-3 p-4"><div><h3 className="font-semibold text-primary">{item.name}</h3><p className="mt-1 text-xs text-muted">{item.products?.name || "Product"} · {item.width_mm} × {item.height_mm} mm</p></div><div className="flex flex-wrap gap-2">{item.supports_variable_data && <span className="rounded-full bg-cream px-2.5 py-1 text-xs">Variable data</span>}{item.is_featured && <span className="rounded-full bg-cream px-2.5 py-1 text-xs">Featured</span>}<span className="rounded-full bg-cream px-2.5 py-1 text-xs">{item.template_placeholders?.length || 0} fields</span></div>
        <div className="flex flex-wrap gap-2 border-t border-line pt-3"><Link className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-medium hover:bg-background" to={`/admin/templates/${item.id}/edit`}><Pencil size={14}/>Edit</Link><button onClick={()=>duplicate(item)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-medium hover:bg-background"><Copy size={14}/>Duplicate</button><button onClick={()=>toggle(item)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-medium hover:bg-background">{item.is_active?<ToggleRight size={14}/>:<ToggleLeft size={14}/>} {item.is_active?"Deactivate":"Activate"}</button></div>
      </div></article>)}</div>}
    {!busy && (result.pagination?.totalPages || 0)>1 && <div className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-sm"><span>Page {page} of {result.pagination.totalPages}</span><div className="flex gap-2"><button className="rounded-lg border border-line px-3 py-2 disabled:opacity-40" disabled={page<=1} onClick={()=>setPage(x=>x-1)}>Previous</button><button className="rounded-lg border border-line px-3 py-2 disabled:opacity-40" disabled={page>=result.pagination.totalPages} onClick={()=>setPage(x=>x+1)}>Next</button></div></div>}
  </div>;
}
