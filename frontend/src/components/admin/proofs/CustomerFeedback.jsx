import { MessageSquareText } from "lucide-react";

const date=value=>value?new Date(value).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"}):"—";
export default function CustomerFeedback({ proofs=[] }) {
  const reviewed=proofs.filter(proof=>proof.review).sort((a,b)=>new Date(b.review.reviewedAt)-new Date(a.review.reviewedAt));
  return <section className="rounded-xl border border-line bg-white p-4"><div className="flex items-center gap-2"><MessageSquareText size={18} className="text-accent"/><h3 className="font-semibold text-primary">Customer feedback</h3></div>{!reviewed.length?<p className="mt-3 text-sm text-muted">No customer review has been submitted yet.</p>:<div className="mt-3 space-y-3">{reviewed.map(proof=><div key={proof.id} className="rounded-lg bg-background p-3"><p className="text-xs font-semibold text-primary">Version {proof.versionNumber} · {proof.review.decision==="approved"?"Approved":"Changes requested"}</p>{proof.review.comments&&<p className="mt-2 whitespace-pre-wrap text-sm text-ink">{proof.review.comments}</p>}<p className="mt-2 text-xs text-muted">{date(proof.review.reviewedAt)}</p></div>)}</div>}</section>;
}
