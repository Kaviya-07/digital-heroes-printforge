import path from "node:path";

const integer = (key, fallback, min, max) => {
  const value = Number(process.env[key] ?? fallback);
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${key} must be an integer between ${min} and ${max}`);
  return value;
};
const enabledRaw = String(process.env.PRODUCTION_WORKER_ENABLED ?? "false").toLowerCase();
if (!["true", "false"].includes(enabledRaw)) throw new Error("PRODUCTION_WORKER_ENABLED must be true or false");

export default Object.freeze({
  enabled: enabledRaw === "true",
  pollIntervalMs: integer("PRODUCTION_WORKER_POLL_INTERVAL_MS", 1500, 250, 60000),
  concurrency: integer("PRODUCTION_WORKER_CONCURRENCY", 1, 1, 4),
  leaseSeconds: integer("PRODUCTION_WORKER_LEASE_SECONDS", 120, 30, 900),
  heartbeatSeconds: integer("PRODUCTION_WORKER_HEARTBEAT_SECONDS", 30, 5, 300),
  maxAttempts: integer("PRODUCTION_WORKER_MAX_ATTEMPTS", 3, 1, 10),
  maxRenderPixels: integer("PRODUCTION_MAX_RENDER_PIXELS", 20000000, 100000, 40000000),
  tempDir: path.resolve(process.env.PRODUCTION_TEMP_DIR || "./tmp/production"),
  maxBatchArchiveBytes: integer("PRODUCTION_MAX_BATCH_ARCHIVE_BYTES", 40000000, 1000000, 500000000),
  fontDir: path.resolve(process.env.PRODUCTION_FONT_DIR || "./assets/fonts"),
});
