import { useEffect, useRef, useState } from "react";
import { FileImage, UploadCloud } from "lucide-react";
import { uploadAdminProof } from "../../../services/adminProof.service";

export default function ProofUploader({ orderItemId, disabled = false, disabledReason, onPublished }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef(null);
  const busyRef = useRef(false);

  useEffect(() => {
    if (!file) { setPreview(""); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(candidate) {
    setError("");
    if (!candidate) return;
    if (!["image/png", "image/jpeg"].includes(candidate.type)) { setError("Choose a PNG or JPEG proof image."); return; }
    if (candidate.size > 10 * 1024 * 1024) { setError("Proof images must be 10 MB or smaller."); return; }
    setFile(candidate);
    if (!title) setTitle(candidate.name.replace(/\.[^.]+$/, ""));
  }

  async function submit(event) {
    event.preventDefault();
    if (busyRef.current || disabled) return;
    if (!file) { setError("Choose a proof image first."); return; }
    if (!title.trim()) { setError("Enter a title for the proof."); return; }
    if (!window.confirm("Publish this proof version for customer approval? The published version will be immutable.")) return;
    busyRef.current = true; setBusy(true); setError(""); setProgress(0);
    try {
      const result = await uploadAdminProof(orderItemId, { file, title: title.trim(), adminNotes: notes.trim(), onProgress: setProgress });
      setFile(null); setTitle(""); setNotes(""); setProgress(0);
      if (input.current) input.current.value = "";
      onPublished?.(result);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to publish proof.");
    } finally {
      busyRef.current = false; setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-line bg-white p-4">
      <div><h3 className="font-semibold text-primary">Publish proof</h3><p className="mt-1 text-xs text-muted">A revised proof requires a fresh customer review.</p></div>
      {disabled ? <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{disabledReason || "Proof publication is unavailable. Verify payment, order status, archive state and required CSV validation."}</p> : <>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); choose(event.dataTransfer.files?.[0]); }} className="flex w-full flex-col items-center rounded-lg border border-dashed border-accent/60 bg-primary-light p-5 text-center"><UploadCloud size={25} className="text-primary"/><span className="mt-2 text-sm font-medium">Drop PNG/JPEG here or browse</span><span className="mt-1 text-xs text-muted">Up to 10 MB</span></button>
        <input ref={input} type="file" accept="image/png,image/jpeg" className="hidden" onChange={event => choose(event.target.files?.[0])}/>
        {file && <><div className="flex items-center gap-2 rounded-lg bg-cream p-2 text-sm"><FileImage size={17}/><span className="min-w-0 flex-1 truncate">{file.name}</span><span className="text-xs text-muted">{(file.size / 1024 / 1024).toFixed(1)} MB</span></div>{preview && <img src={preview} alt="Selected proof preview" className="max-h-48 w-full rounded-lg bg-cream object-contain"/>}</>}
        <label className="block text-xs font-medium text-muted">Proof title<input required maxLength={150} className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 text-sm" value={title} onChange={event => setTitle(event.target.value)}/></label>
        <label className="block text-xs font-medium text-muted">Customer-facing notes<textarea maxLength={2000} rows={3} className="mt-1 w-full rounded-lg border border-line px-3 py-2.5 text-sm" value={notes} onChange={event => setNotes(event.target.value)} placeholder="Notes shown with the proof to the customer"/></label>
        {busy && <div><div className="h-2 overflow-hidden rounded bg-cream"><div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }}/></div><p className="mt-1 text-right text-xs text-muted">{progress}% uploaded</p></div>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <button disabled={busy || !file} className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Uploading and publishing…" : "Publish for customer approval"}</button>
      </>}
    </form>
  );
}
