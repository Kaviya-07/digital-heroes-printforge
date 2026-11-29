import { createHash } from "node:crypto";

export const sha256 = value => createHash("sha256").update(value).digest("hex");

export function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export const sourceChecksum = value => sha256(stableJson(value));
