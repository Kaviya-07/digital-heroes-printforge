import "dotenv/config";
import os from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import config from "../config/productionWorker.js";
import { claimJob, heartbeat, assertLease, writeLog, recordRow, completeJob, failJob, finalizeCancel, validRows } from "../services/production/productionQueue.service.js";
import { preflightArtwork } from "../services/production/artworkRenderer.service.js";
import { loadVerifiedProductionSource, generateProductionFormats } from "../services/production/productionEngine.service.js";
import { applyVariablePlaceholders } from "../services/production/textFitting.service.js";
import { storeArtifact } from "../services/production/productionStorage.service.js";
import { createProductionZip } from "../services/production/zipGenerator.service.js";
import { paddedRow } from "../utils/productionPaths.js";
import { sha256 } from "../utils/fileChecksum.js";

const workerId = `${os.hostname()}:${process.pid}:${randomUUID()}`;
let stopping = false;
const active = new Set();
process.on("SIGINT", () => { stopping = true; });
process.on("SIGTERM", () => { stopping = true; });

async function render(job, token, checkCancel) {
  const source = await loadVerifiedProductionSource(job);
  const version = { ...source.version, editor_json: source.version.editor_json };
  const manifest = { schemaVersion: 1, orderNumber: job.order.order_number, productionJobId: job.id, attemptId: job.attempt_id, orderItemId: job.order_item.id, productName: job.order_item.product_name, approvedProofVersion: job.production_source_snapshot.artwork?.versionNumber ?? null, sourceSha256: job.production_source_sha256, csvBatchId: job.variable_data_job_id, expectedRecords: job.job_type === "variable_data" ? Number(job.production_source_snapshot.variableData?.totalRows || 0) : 1, generatedRecords: 0, widthMm: Number(version.width_mm), heightMm: Number(version.height_mm), widthPx: Math.round((Number(version.width_mm) + 2 * Number(version.bleed_mm)) / 25.4 * Number(version.print_dpi)), heightPx: Math.round((Number(version.height_mm) + 2 * Number(version.bleed_mm)) / 25.4 * Number(version.print_dpi)), bleedMm: Number(version.bleed_mm), dpi: Number(version.print_dpi), requestedFormats: job.output_formats, outputs: [] };
  const archiveFiles = [];
  let archiveInputBytes = 0;
  const makeOutputs = async (row = null, json = null, fitting = []) => {
    await assertLease(job.id, token);
    const renderVersion = json ? { ...version, editor_json: json } : version;
    const result = await generateProductionFormats(renderVersion, source.assets, job.output_formats, { maxPixels: config.maxRenderPixels });
    const rowName = row ? `batch/${paddedRow(row.row_number)}` : "print-ready";
    for (const format of job.output_formats) {
      const bytes = result.outputs.get(format);
      const fileName = `${rowName}.${format}`;
      const rowMeta = row ? { rowNumber: row.row_number } : {};
      const stored = await storeArtifact(job, token, bytes, { rowId: row?.id, fileName, format, contentType: format === "png" ? "image/png" : "application/pdf", widthPx: result.info.width, heightPx: result.info.height, metadata: { ...rowMeta, fitting, ...(row ? {} : { manifest }) } });
      manifest.outputs.push({ fileName, format, sha256: stored.file_sha256, rowNumber: row?.row_number || null });
      if (row) {
        archiveInputBytes += bytes.length;
        if (archiveInputBytes > config.maxBatchArchiveBytes) throw Object.assign(new Error("Batch outputs exceed the configured archive size limit"), { category: "ARCHIVE_LIMIT", retryable: false });
        archiveFiles.push({ name: fileName, buffer: bytes });
      }
    }
    if (row) manifest.generatedRecords += 1;
  };
  if (job.job_type === "single") {
    await makeOutputs();
  } else {
    if (!job.production_source_snapshot.variableData || job.production_source_snapshot.variableData.id !== job.variable_data_job_id) throw Object.assign(new Error("Variable-data source does not match the queued batch"), { category: "INVALID_VARIABLE_DATA_SOURCE", retryable: false });
    const rows = await validRows(job.variable_data_job_id);
    const fields = source.version.design_placeholders || [];
    await preflightArtwork(version, source.assets, { maxPixels: config.maxRenderPixels });
    for (const row of rows) {
      await assertLease(job.id, token);
      if (await checkCancel()) { await finalizeCancel(job.id, token); return; }
      await recordRow(job.id, token, row.id, "processing");
      try {
        const fitted = await applyVariablePlaceholders(version.editor_json, fields, row.merged_data || row.row_data || {});
        await makeOutputs(row, fitted.editorJson, fitted.fittingMetadata);
        await recordRow(job.id, token, row.id, "completed", fitted.fittingMetadata);
      } catch (error) {
        const category = error.category || error.errors?.[0]?.field || "ROW_RENDER_FAILED";
        await recordRow(job.id, token, row.id, "failed", [], category, error.message);
        manifest.outputs.push({ rowNumber: row.row_number, status: "failed", category, message: error.message });
      }
    }
    if (manifest.outputs.some(output => output.status === "failed")) throw Object.assign(new Error("One or more variable-data rows could not be rendered; see row results"), { category: "VARIABLE_DATA_ROW_FAILURE", retryable: false });
    await assertLease(job.id, token);
    const temp = await mkdtemp(path.join(config.tempDir, "zip-"));
    try {
      const archivePath = path.join(temp, "production.zip");
      const zip = await createProductionZip(archiveFiles, archivePath, manifest, config.maxBatchArchiveBytes);
      const dims = source.version;
      await storeArtifact(job, token, zip, { fileName: "batch.zip", format: "zip", fileType: "batch_archive", contentType: "application/zip", widthPx: Math.round((Number(dims.width_mm) + 2 * Number(dims.bleed_mm)) / 25.4 * Number(dims.print_dpi)), heightPx: Math.round((Number(dims.height_mm) + 2 * Number(dims.bleed_mm)) / 25.4 * Number(dims.print_dpi)), metadata: { manifestSha256: sha256(JSON.stringify(manifest)), successfulRows: rows.length } });
    } finally { await rm(temp, { recursive: true, force: true }); }
  }
  await completeJob(job.id, token, job.attempt_id);
}

async function processJob(job) {
  let cancelled = false;
  let heartbeatBusy = false;
  const timer = setInterval(async () => {
    if (heartbeatBusy) return;
    heartbeatBusy = true;
    try { cancelled = await heartbeat(job.id, job.lease_token, workerId, config.leaseSeconds); }
    catch (error) { console.error("Production worker heartbeat lost", job.id, error.message); cancelled = true; }
    finally { heartbeatBusy = false; }
  }, config.heartbeatSeconds * 1000);
  timer.unref();
  try {
    await writeLog(job.id, job.lease_token, "info", "Production preflight started", { sourceSha256: job.production_source_sha256 });
    await render(job, job.lease_token, async () => cancelled);
  } catch (error) {
    if (/cancellation was requested/i.test(error.message || "")) cancelled = true;
    if (cancelled) { await finalizeCancel(job.id, job.lease_token).catch(() => {}); }
    else {
      const category = error.category || "PRODUCTION_FAILURE";
      const retryable = error.retryable ?? !(error.statusCode >= 400 && error.statusCode < 500);
      await failJob(job.id, job.lease_token, category, error.message || "Production attempt failed", retryable, Math.min(300, 15 * 2 ** Math.max(0, job.attempt_count - 1))).catch(failure => console.error("Could not persist production failure", job.id, failure.message));
    }
  } finally { clearInterval(timer); }
}

async function main() {
  if (!config.enabled) throw new Error("Production worker is disabled; set PRODUCTION_WORKER_ENABLED=true in backend/.env");
  console.log(`Production worker ${workerId} started with concurrency ${config.concurrency}`);
  while (!stopping) {
    while (!stopping && active.size < config.concurrency) {
      const job = await claimJob(workerId, config.leaseSeconds, config.maxAttempts);
      if (!job) break;
      const task = processJob(job).finally(() => active.delete(task));
      active.add(task);
    }
    if (!active.size || active.size >= config.concurrency) await delay(config.pollIntervalMs);
    else await Promise.race([delay(config.pollIntervalMs), ...active]);
  }
  await Promise.allSettled([...active]);
  console.log("Production worker stopped gracefully");
}

main().catch(error => { console.error("Production worker stopped", error.message); process.exitCode = 1; });
