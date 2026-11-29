import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { getCatalogue } from "../../services/adminCatalogue.service";
import { getAdminProofs, getAdminProofSummary } from "../../services/adminProof.service";
import ProofStats from "../../components/admin/proofs/ProofStats";
import ProofFilters from "../../components/admin/proofs/ProofFilters";
import ProofTable from "../../components/admin/proofs/ProofTable";
import Loader from "../../components/common/Loader";

const initial={search:"",productId:"",status:"",dateFrom:"",dateTo:""};
export default function AdminProofsPage(){
  const [filters,setFilters]=useState(initial);const [appliedSearch,setAppliedSearch]=useState("");
  const [products,setProducts]=useState([]);const [summary,setSummary]=useState(null);const [result,setResult]=useState({items:[],pagination:{}});
  const [page,setPage]=useState(1);const [loading,setLoading]=useState(true);const [summaryLoading,setSummaryLoading]=useState(true);const [error,setError]=useState("");const [revision,setRevision]=useState(0);
  useEffect(()=>{getCatalogue("products").then(data=>setProducts(data||[])).catch(()=>{});},[]);
  useEffect(()=>{const timer=setTimeout(()=>setAppliedSearch(filters.search),300);return()=>clearTimeout(timer);},[filters.search]);
  const loadSummary=useCallback(async()=>{setSummaryLoading(true);try{setSummary(await getAdminProofSummary());}catch(e){setError(e.response?.data?.message||"Unable to load proof summary.");}finally{setSummaryLoading(false);}},[]);
  const loadQueue=useCallback(async()=>{setLoading(true);setError("");try{setResult(await getAdminProofs({page,limit:20,search:appliedSearch,productId:filters.productId||undefined,status:filters.status,dateFrom:filters.dateFrom,dateTo:filters.dateTo}));}catch(e){setError(e.response?.data?.message||"Unable to load artwork queue.");}finally{setLoading(false);}},[page,appliedSearch,filters.productId,filters.status,filters.dateFrom,filters.dateTo]);
  useEffect(()=>{loadSummary();},[loadSummary,revision]);useEffect(()=>{loadQueue();},[loadQueue,revision]);
  function change(key,value){setFilters(old=>({...old,[key]:value}));setPage(1);}
  function clear(){setFilters(initial);setAppliedSearch("");setPage(1);}
  return <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold text-primary">Artwork and proofs</h2><p className="mt-1 text-sm text-muted">Inspect order artwork, publish proof revisions and track customer approvals.</p></div><button disabled={loading||summaryLoading} onClick={()=>setRevision(x=>x+1)} className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2.5 text-sm font-medium disabled:opacity-50"><RefreshCw size={16}/>Refresh</button></div>
    {error&&<div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {summaryLoading?<div className="h-24 animate-pulse rounded-xl bg-white"/>:<ProofStats summary={summary||{}}/>}
    <ProofFilters filters={filters} products={products} onChange={change} onClear={clear}/>
    {loading?<Loader message="Loading artwork queue…"/>:<><ProofTable items={result.items||[]}/>{result.pagination?.totalPages>1&&<div className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-sm"><span>{result.pagination.totalRecords} items · Page {page} of {result.pagination.totalPages}</span><div className="flex gap-2"><button disabled={page<=1} onClick={()=>setPage(x=>x-1)} className="rounded-lg border border-line px-3 py-2 disabled:opacity-40">Previous</button><button disabled={page>=result.pagination.totalPages} onClick={()=>setPage(x=>x+1)} className="rounded-lg border border-line px-3 py-2 disabled:opacity-40">Next</button></div></div>}</>}
    <p className="text-xs text-muted">Cancelled and archived orders are excluded from the active queue. <Link to="/admin/orders" className="font-medium text-accent">View orders</Link></p>
  </div>;
}
