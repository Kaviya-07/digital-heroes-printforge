import { useState } from "react";
import { getProductionFileUrl } from "../../../services/adminProduction.service";

export default function ProductionFiles({ files = [] }) {
  const [error, setError] = useState("");
  async function download(id) {
    try { setError(""); const { url } = await getProductionFileUrl(id); window.open(url, "_blank", "noopener,noreferrer"); }
    catch (e) { setError(e.response?.data?.message || "Unable to create the file download link"); }
  }
  return <section className="rounded-xl border border-line bg-white p-4">
    <h2 className="font-semibold">Generated files</h2>{error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    {!files.length ? <p className="mt-3 text-sm text-muted">No production output files exist for this job.</p> : <div className="mt-3 divide-y divide-line">{files.map(f => <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm font-medium">{f.file_name}</p><p className="text-xs text-muted">{f.file_type?.replaceAll("_", " ")} · {f.file_format?.toUpperCase()} · {Math.ceil(f.file_size_bytes / 1024)} KB · {f.width_mm} × {f.height_mm} mm · {f.width_px} × {f.height_px} px · {f.dpi || "—"} DPI · {f.bleed_mm ?? "—"} mm bleed</p><p className="mt-1 text-xs text-muted">Generated {new Date(f.created_at).toLocaleString()}{f.variable_data_row_id ? ` · CSV row ${f.variable_data_rows?.row_number ?? "associated"}` : ""}</p></div><button onClick={() => download(f.id)} className="text-sm font-medium text-accent">Download</button></div>)}</div>}
  </section>;
}
