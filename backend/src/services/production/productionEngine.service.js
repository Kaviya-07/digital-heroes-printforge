import { resolveApprovedSource } from "./assetResolver.service.js";
import { generatePng } from "./pngGenerator.service.js";
import { rasterPdf } from "./pdfGenerator.service.js";
import { sourceChecksum } from "../../utils/fileChecksum.js";

export async function loadVerifiedProductionSource(job) {
  const source = await resolveApprovedSource(job.design_version_id, job.production_source_snapshot.artwork, job.production_source_snapshot.artworkSourceSha256);
  const checksum = sourceChecksum({ schemaVersion: 1, artwork: source.snapshot, artworkSourceSha256: source.checksum, variableData: job.production_source_snapshot.variableData });
  if (checksum !== job.production_source_sha256) throw Object.assign(new Error("Production source checksum changed after enqueue"), { category: "INVALID_APPROVED_SOURCE", retryable: false });
  return source;
}

export async function generateProductionFormats(version, assets, formats, options = {}) {
  const png = await generatePng(version, assets, options);
  const outputs = new Map([["png", png.buffer]]);
  if (formats.includes("pdf")) outputs.set("pdf", await rasterPdf(png.buffer, png.dimensions));
  return { ...png, outputs };
}
