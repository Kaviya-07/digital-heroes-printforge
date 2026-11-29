import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import workerConfig from "../../config/productionWorker.js";
import ApiError from "../../utils/ApiError.js";
import { calculatePrintDimensions } from "../../utils/printDimensions.js";
import { resolveInlineImage } from "./assetResolver.service.js";

let registerFont;
let StaticCanvas;
let sharp;
let rendererRuntime;
const MAX_OBJECTS = 500;
const MAX_IMAGE_PIXELS = 40_000_000;
const allowedObjects = new Set(["text", "textbox", "i-text", "image", "rect", "circle", "ellipse", "line", "triangle", "polygon", "polyline", "path", "group"]);
const windowsFontFile = new Map([
  ["Arial", ["arial.ttf", "arialbd.ttf"]], ["Verdana", ["verdana.ttf", "verdanab.ttf"]],
  ["Georgia", ["georgia.ttf", "georgiab.ttf"]], ["Times New Roman", ["times.ttf", "timesbd.ttf"]],
  ["Courier New", ["cour.ttf", "courbd.ttf"]], ["Trebuchet MS", ["trebuc.ttf", "trebucbd.ttf"]],
  ["Tahoma", ["tahoma.ttf", "tahomabd.ttf"]], ["Impact", ["impact.ttf", "impact.ttf"]],
]);
const registered = new Set();

async function ensureRendererRuntime() {
  if (!rendererRuntime) {
    rendererRuntime = Promise.all([import("canvas"), import("fabric/node"), import("sharp")]).then(([canvas, fabric, sharpModule]) => {
      registerFont = canvas.registerFont;
      StaticCanvas = fabric.StaticCanvas;
      sharp = sharpModule.default;
      fabric.FabricObject.customProperties = [...new Set([...(fabric.FabricObject.customProperties || []), "id", "name", "placeholderKey"] )];
    }).catch(error => {
      rendererRuntime = null;
      throw new ApiError(503, `Native production renderer is unavailable: ${error.message}`, [{ field: "RENDERER_UNAVAILABLE", message: "Install the worker's native canvas dependencies for this operating system." }]);
    });
  }
  await rendererRuntime;
}

function invalid(message, category = "INVALID_APPROVED_SOURCE") { throw new ApiError(422, message, [{ field: category, message }]); }

function resolveFontFile(family, weight) {
  if (!windowsFontFile.has(family)) invalid(`Font “${family}” is not on the production renderer allowlist`, "MISSING_FONT");
  const bold = String(weight).toLowerCase() === "bold" || Number(weight) >= 600;
  if (process.platform === "win32") {
    const fontFolder = path.join(process.env.WINDIR || "C:\\Windows", "Fonts");
    const names = windowsFontFile.get(family);
    const filename = names[bold ? 1 : 0];
    const filepath = path.join(fontFolder, filename);
    if (!existsSync(filepath)) invalid(`Required font face ${family}${bold ? " Bold" : " Regular"} is not installed`, "MISSING_FONT");
    return filepath;
  }
  try {
    const matched = execFileSync("fc-match", ["-f", "%{family}", family], { encoding: "utf8", timeout: 1500 }).split(",")[0].trim().toLowerCase();
    if (!matched || !matched.includes(family.toLowerCase())) invalid(`Required font family ${family} is not installed on this worker`, "MISSING_FONT");
  } catch (error) {
    if (error instanceof ApiError) throw error;
    invalid(`Fontconfig could not verify the required font ${family}`, "MISSING_FONT");
  }
  return null;
}

function registerAvailableFont(family, weight) {
  const filepath = resolveFontFile(family, weight);
  if (filepath && !registered.has(filepath)) {
    registerFont(filepath, { family, weight: String(weight).toLowerCase() === "bold" || Number(weight) >= 600 ? "bold" : "normal" });
    registered.add(filepath);
  }
}

function validateObject(object, seen, count) {
  if (!object || typeof object !== "object" || Array.isArray(object)) invalid("Artwork contains an invalid Fabric object", "UNSUPPORTED_ARTWORK_OBJECT");
  count.value += 1;
  if (count.value > MAX_OBJECTS) invalid(`Artwork exceeds ${MAX_OBJECTS} supported objects`, "UNSUPPORTED_ARTWORK_OBJECT");
  if (!allowedObjects.has(object.type)) invalid(`Artwork object type “${String(object.type)}” is not supported by the production renderer`, "UNSUPPORTED_ARTWORK_OBJECT");
  const numeric = ["left", "top", "width", "height", "scaleX", "scaleY", "angle", "opacity", "fontSize", "strokeWidth"];
  for (const key of numeric) if (object[key] !== undefined && (!Number.isFinite(Number(object[key])) || Math.abs(Number(object[key])) > 100000)) invalid(`Artwork contains an invalid ${key} transform`, "INVALID_OBJECT_TRANSFORM");
  if ((Number(object.scaleX ?? 1) <= 0) || (Number(object.scaleY ?? 1) <= 0)) invalid("Artwork contains a zero or negative object scale", "INVALID_OBJECT_TRANSFORM");
  if (object.type === "image") {
    if (object.filters?.length) invalid("Filtered images are not yet supported. Replace them with a flattened approved image.", "UNSUPPORTED_ARTWORK_OBJECT");
    if (object.src && !/^data:image\/(png|jpeg|webp);base64,/i.test(object.src)) invalid("Remote, file and blob image URLs are forbidden in production artwork", "INVALID_ASSET_REFERENCE");
  }
  if (object.fill && typeof object.fill !== "string" && typeof object.fill !== "object") invalid("Artwork fill is invalid", "UNSUPPORTED_ARTWORK_OBJECT");
  if (object.fill && typeof object.fill === "object" && !object.fill.colorStops && object.fill.type !== "pattern") invalid("Unsupported artwork fill configuration", "UNSUPPORTED_ARTWORK_OBJECT");
  if (object.fill?.type === "pattern") invalid("Pattern fills are not supported by production rendering", "UNSUPPORTED_ARTWORK_OBJECT");
  for (const key of ["objects"]) if (object[key] !== undefined) {
    if (!Array.isArray(object[key])) invalid("Artwork group contents are invalid", "UNSUPPORTED_ARTWORK_OBJECT");
    for (const child of object[key]) validateObject(child, seen, count);
  }
  if (object.clipPath) validateObject(object.clipPath, seen, count);
  if (seen.has(object)) invalid("Artwork contains a recursive group", "UNSUPPORTED_ARTWORK_OBJECT");
  seen.add(object);
  if (object.type === "path" && (!Array.isArray(object.path) || object.path.length > 10000)) invalid("Artwork vector path is empty or too complex", "UNSUPPORTED_ARTWORK_OBJECT");
}

function canvasJson(version, assetList) {
  const json = structuredClone(version.editor_json || {});
  if (!Array.isArray(json.objects)) invalid("Approved design version has no supported Fabric canvas objects", "MISSING_ARTWORK");
  if (!json.objects.length && version.customer_designs.design_method === "upload") {
    if (assetList.length !== 1) invalid("Uploaded artwork requires exactly one linked PNG or JPEG source", "MISSING_ARTWORK");
    if (Number(version.bleed_mm) > 0) invalid("Uploaded raster artwork has no verifiable bleed extension. Use editor artwork that includes the full bleed canvas or a product with zero bleed.", "INSUFFICIENT_BLEED");
    const image = assetList[0];
    const meta = image.upload;
    if (!meta.width_px || !meta.height_px) invalid("Uploaded raster artwork has no recorded pixel dimensions", "INVALID_DIMENSIONS");
    const canvasWidth = Number(json.width || Math.round((Number(version.width_mm) + Number(version.bleed_mm) * 2) / 25.4 * 96));
    const canvasHeight = Number(json.height || Math.round((Number(version.height_mm) + Number(version.bleed_mm) * 2) / 25.4 * 96));
    const scale = Math.min(canvasWidth / meta.width_px, canvasHeight / meta.height_px);
    json.width = canvasWidth; json.height = canvasHeight; json.background = "#FFFFFF"; json.backgroundColor = "#FFFFFF";
    json.objects = [{ type: "image", version: "6.9.1", src: `data:${meta.mime_type};base64,${image.buffer.toString("base64")}`, left: canvasWidth / 2, top: canvasHeight / 2, originX: "center", originY: "center", width: meta.width_px, height: meta.height_px, scaleX: scale, scaleY: scale, opacity: 1, visible: true, id: image.link.canvas_object_id || image.upload.id, name: meta.original_file_name }];
  }
  const seen = new Set();
  const count = { value: 0 };
  for (const object of json.objects) validateObject(object, seen, count);
  if (typeof json.backgroundColor === "string" && !/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|transparent|white|black)$/i.test(json.backgroundColor)) invalid("Canvas background uses an unsupported color format", "UNSUPPORTED_ARTWORK_OBJECT");
  return json;
}

export async function preflightArtwork(version, assetList, { maxPixels = workerConfig.maxRenderPixels } = {}) {
  await ensureRendererRuntime();
  const dimensions = calculatePrintDimensions({ widthMm: version.width_mm, heightMm: version.height_mm, bleedMm: version.bleed_mm, dpi: version.print_dpi, maxPixels });
  const json = canvasJson(version, assetList);
  const expectedEditorWidth = Math.round((dimensions.fullWidthMm / 25.4) * 96);
  const expectedEditorHeight = Math.round((dimensions.fullHeightMm / 25.4) * 96);
  if (Math.abs(Number(json.width) - expectedEditorWidth) > 2 || Math.abs(Number(json.height) - expectedEditorHeight) > 2) {
    invalid("Saved Fabric canvas dimensions do not match the approved physical dimensions including bleed. Save a new design version before production.", "INVALID_DIMENSIONS");
  }
  for (const object of json.objects) {
    const walk = item => {
      if (["text", "i-text", "textbox"].includes(item.type)) registerAvailableFont(String(item.fontFamily || "Arial"), item.fontWeight || "normal");
      for (const child of item.objects || []) walk(child);
      if (item.clipPath) walk(item.clipPath);
    };
    walk(object);
  }
  if (Number(version.bleed_mm) > 0 && (json.backgroundColor === "transparent" || !json.backgroundColor)) {
    const bleedPx = Number(version.bleed_mm) / 25.4 * 96;
    const extendsIntoBleed = json.objects.some(object => {
      const x = Number(object.left || 0); const y = Number(object.top || 0);
      const width = Number(object.width || 0) * Number(object.scaleX || 1);
      const height = Number(object.height || 0) * Number(object.scaleY || 1);
      return x - width / 2 < bleedPx || y - height / 2 < bleedPx || x + width / 2 > Number(json.width) - bleedPx || y + height / 2 > Number(json.height) - bleedPx;
    });
    if (!extendsIntoBleed) invalid("Transparent bleed area contains no artwork extension. Add background or artwork through the bleed before production.", "INSUFFICIENT_BLEED");
  }
  for (const object of json.objects) {
    const walk = async item => {
      if (item.type === "image") {
        const bytes = await resolveInlineImage(item.src);
        const info = await sharp(bytes, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: "error" }).metadata();
        if (!info.width || !info.height || info.width * info.height > MAX_IMAGE_PIXELS) invalid("Artwork image exceeds the decoded pixel limit", "INVALID_ASSET_REFERENCE");
        const physicalWidthMm = Number(item.width) * Number(item.scaleX || 1) / Number(json.width) * dimensions.fullWidthMm;
        const physicalHeightMm = Number(item.height) * Number(item.scaleY || 1) / Number(json.height) * dimensions.fullHeightMm;
        const effectiveDpi = Math.min(info.width / (physicalWidthMm / 25.4), info.height / (physicalHeightMm / 25.4));
        if (effectiveDpi + 0.5 < dimensions.dpi) invalid(`Placed image resolution is ${Math.floor(effectiveDpi)} DPI; ${dimensions.dpi} DPI is required. Replace it with a higher-resolution source image.`, "LOW_RESOLUTION_ARTWORK");
      }
      for (const child of item.objects || []) await walk(child);
      if (item.clipPath) await walk(item.clipPath);
    };
    await walk(object);
  }
  return { json, dimensions, warnings: [] };
}

export async function renderArtwork(version, assetList, options = {}) {
  const preflight = await preflightArtwork(version, assetList, options);
  const canvas = new StaticCanvas(undefined, { width: Number(preflight.json.width), height: Number(preflight.json.height), enableRetinaScaling: false, renderOnAddRemove: false });
  try {
    await canvas.loadFromJSON(preflight.json);
    canvas.renderAll();
    const ratio = preflight.dimensions.dpi / 96;
    let dataUrl;
    try { dataUrl = canvas.toDataURL({ format: "png", multiplier: ratio, enableRetinaScaling: false }); }
    catch (error) { invalid(`Artwork rendering failed: ${error.message}`, "RENDERING_FAILURE"); }
    const raw = Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");
    const output = await sharp(raw, { limitInputPixels: options.maxPixels || workerConfig.maxRenderPixels, failOn: "error" })
      .resize(preflight.dimensions.widthPx, preflight.dimensions.heightPx, { fit: "fill" })
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .withMetadata({ density: preflight.dimensions.dpi })
      .toBuffer({ resolveWithObject: true });
    if (output.info.format !== "png" || output.info.width !== preflight.dimensions.widthPx || output.info.height !== preflight.dimensions.heightPx) invalid("Generated PNG dimensions failed validation", "PNG_GENERATION_FAILURE");
    return { buffer: output.data, info: output.info, dimensions: preflight.dimensions, warnings: preflight.warnings, editorJson: preflight.json };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    invalid(`Fabric.js failed to render approved artwork: ${error.message}`, "RENDERING_FAILURE");
  } finally {
    await canvas.dispose();
  }
}
