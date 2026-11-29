import path from "node:path";
import ApiError from "../utils/ApiError.js";

function segment(value, field) {
  const safe = String(value ?? "").normalize("NFKC").replace(/[^a-zA-Z0-9_-]/g, "_").replace(/_+/g, "_");
  if (!safe || safe === "." || safe === "..") throw new ApiError(422, `Invalid ${field} for production storage path`);
  return safe.slice(0, 100);
}

export function productionAttemptRoot({ orderNumber, orderItemId, productionJobId, attemptId }) {
  return path.posix.join(
    segment(orderNumber, "order number"), segment(orderItemId, "order item ID"),
    segment(productionJobId, "job ID"), segment(attemptId, "attempt ID")
  );
}

export function productionStoragePath(context, filename) {
  const parts = String(filename).split("/");
  if (!parts.length || parts.some(part => !part || part === "." || part === ".." || !/^[a-zA-Z0-9_.-]+$/.test(part)) || String(filename).includes("\\")) throw new ApiError(422, "Invalid production filename");
  return path.posix.join("production-files", productionAttemptRoot(context), ...parts);
}

export const paddedRow = rowNumber => String(rowNumber).padStart(4, "0");
