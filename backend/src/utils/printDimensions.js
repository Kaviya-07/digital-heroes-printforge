import ApiError from "./ApiError.js";

const MAX_DIMENSION_PX = 20000;
const MAX_PIXELS = 40_000_000;
export const mmToPoints = mm => Number(mm) / 25.4 * 72;

export function calculatePrintDimensions({ widthMm, heightMm, bleedMm = 0, dpi = 300, maxPixels = MAX_PIXELS }) {
  const trimWidthMm = Number(widthMm);
  const trimHeightMm = Number(heightMm);
  const bleed = Number(bleedMm);
  const resolution = Number(dpi);
  if (![trimWidthMm, trimHeightMm, bleed, resolution].every(Number.isFinite)
    || trimWidthMm <= 0 || trimHeightMm <= 0 || bleed < 0 || resolution < 72 || resolution > 1200) {
    throw new ApiError(422, "Invalid approved print dimensions or DPI", [{ field: "dimensions", message: "Physical dimensions, bleed and print DPI must be valid." }]);
  }
  const fullWidthMm = trimWidthMm + 2 * bleed;
  const fullHeightMm = trimHeightMm + 2 * bleed;
  const widthPx = Math.round(fullWidthMm / 25.4 * resolution);
  const heightPx = Math.round(fullHeightMm / 25.4 * resolution);
  if (widthPx > MAX_DIMENSION_PX || heightPx > MAX_DIMENSION_PX || widthPx * heightPx > maxPixels) {
    throw new ApiError(422, "Approved artwork exceeds the configured render pixel limit", [{ field: "dimensions", message: `Output is ${widthPx} × ${heightPx}px; reduce dimensions or DPI before production.` }]);
  }
  return {
    trimWidthMm, trimHeightMm, bleedMm: bleed, fullWidthMm, fullHeightMm,
    dpi: resolution, widthPx, heightPx,
    pageWidthPt: mmToPoints(fullWidthMm), pageHeightPt: mmToPoints(fullHeightMm),
    bleedPt: mmToPoints(bleed),
    trimBoxPt: [mmToPoints(bleed), mmToPoints(bleed), mmToPoints(bleed) + mmToPoints(trimWidthMm), mmToPoints(bleed) + mmToPoints(trimHeightMm)],
    fullCanvasIncludesBleed: true,
  };
}
