import { sha256 } from "../../utils/fileChecksum.js";
import { productionStoragePath } from "../../utils/productionPaths.js";
import { supabaseAdmin } from "../../config/supabase.js";
import { registerFile } from "../../repositories/production.repository.js";

export async function storeArtifact(job, token, buffer, spec) {
  const fileName = spec.fileName;
  const storagePath = productionStoragePath({ orderNumber: job.order.order_number, orderItemId: job.order_item.id, productionJobId: job.id, attemptId: job.attempt_id }, fileName);
  const { error } = await supabaseAdmin.storage.from("production-files").upload(storagePath, buffer, { contentType: spec.contentType, upsert: false });
  if (error) throw new Error(`Private production artifact upload failed: ${error.message}`);
  try {
    return await registerFile(job.id, token, { rowId: spec.rowId || null, fileName, format: spec.format, fileType: spec.fileType || "print_ready", storagePath, sizeBytes: buffer.length, sha256: sha256(buffer), widthMm: job.design_version.width_mm, heightMm: job.design_version.height_mm, widthPx: spec.widthPx, heightPx: spec.heightPx, dpi: job.design_version.print_dpi, bleedMm: job.design_version.bleed_mm, metadata: { ...spec.metadata, outputModel: spec.format === "pdf" ? "raster-image-in-pdf" : "raster-png", sourceSha256: job.production_source_sha256, attemptId: job.attempt_id } });
  } catch (error) {
    await supabaseAdmin.storage.from("production-files").remove([storagePath]).catch(() => {});
    throw error;
  }
}
