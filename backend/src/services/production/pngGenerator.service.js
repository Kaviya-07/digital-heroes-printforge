import { renderArtwork } from "./artworkRenderer.service.js";

export async function generatePng(version, assets, options = {}) {
  const result = await renderArtwork(version, assets, options);
  return { buffer: result.buffer, info: result.info, dimensions: result.dimensions, warnings: result.warnings };
}
