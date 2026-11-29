import { ZipArchive } from "archiver";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";

export async function createProductionZip(files, outputPath, manifest, maxBytes) {
  await mkdir(path.dirname(outputPath), { recursive: true });
  const output = createWriteStream(outputPath);
  const archive = new ZipArchive({ zlib: { level: 6 } });
  archive.pipe(output);
  archive.append(JSON.stringify(manifest, null, 2), { name: "manifest.json" });
  for (const file of files) archive.append(file.buffer, { name: file.name });
  archive.finalize();
  await new Promise((resolve, reject) => { output.once("close", resolve); output.once("error", reject); archive.once("error", reject); });
  const info = await stat(outputPath);
  if (info.size > maxBytes) { await rm(outputPath, { force: true }); throw Object.assign(new Error("Batch archive exceeds the configured size limit"), { category: "ARCHIVE_LIMIT", retryable: false }); }
  return readFile(outputPath);
}
