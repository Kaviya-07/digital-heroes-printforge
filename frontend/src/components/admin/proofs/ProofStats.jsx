import { CheckCircle2, Clock3, FileQuestion, MessageSquare, ShieldCheck } from "lucide-react";

const cards = [
  ["Awaiting artwork", "awaitingArtwork", FileQuestion, "text-slate-600"],
  ["Pending approval", "pendingApproval", Clock3, "text-amber-700"],
  ["Changes requested", "changesRequested", MessageSquare, "text-orange-700"],
  ["Approved proofs", "approved", CheckCircle2, "text-emerald-700"],
  ["Not required", "notRequired", ShieldCheck, "text-primary"],
];

export default function ProofStats({ summary = {} }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">{cards.map(([label,key,Icon,color])=><div key={key} className="rounded-xl border border-line bg-white p-4"><div className="flex items-center justify-between"><p className="text-xs text-muted">{label}</p><Icon size={17} className={color}/></div><p className="mt-2 text-2xl font-bold text-primary">{summary[key] ?? "—"}</p></div>)}</div>;
}
