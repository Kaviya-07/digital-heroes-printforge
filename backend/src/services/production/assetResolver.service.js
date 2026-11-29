import { fileTypeFromBuffer } from "file-type";
import { sha256, sourceChecksum } from "../../utils/fileChecksum.js";
import { supabaseAdmin } from "../../config/supabase.js";
import ApiError from "../../utils/ApiError.js";

const MAX_ASSET_BYTES = 20 * 1024 * 1024;
const MAX_ASSET_PIXELS = 40_000_000;
const rasterMime = new Map([["png", "image/png"], ["jpg", "image/jpeg"], ["jpeg", "image/jpeg"]]);

const fail = (message, category = "MISSING_ASSET") => { throw new ApiError(422, message, [{ field: category, message }]); };

export async function loadDesignVersion(versionId) {
  const { data, error } = await supabaseAdmin.from("design_versions").select(`
    *, customer_designs!inner(id,user_id,design_method),
    design_assets(id,artwork_upload_id,asset_type,canvas_object_id,
      artwork_uploads!inner(id,user_id,original_file_name,file_extension,mime_type,file_size_bytes,storage_bucket,storage_path,width_px,height_px,detected_dpi,validation_status,metadata)),
    design_placeholders(id,field_key,field_label,field_type,canvas_object_id,default_value,maximum_length,minimum_font_size,maximum_font_size,auto_fit,is_required)
  `).eq("id", versionId).maybeSingle();
  if (error) throw new ApiError(500, "Unable to read the pinned production design version");
  if (!data) fail("The approved design version is missing", "INVALID_APPROVED_SOURCE");
  return data;
}

async function getAssetBytes(upload) {
  if (!rasterMime.has(upload.file_extension) || rasterMime.get(upload.file_extension) !== upload.mime_type) {
    fail(`Artwork “${upload.original_file_name}” is ${upload.file_extension.toUpperCase()}, which this production renderer cannot safely convert. Replace it with an approved PNG or JPEG source.`, "UNSUPPORTED_ARTWORK_FORMAT");
  }
  if (upload.storage_bucket !== "customer-artwork" || !upload.storage_path || upload.storage_path.includes("..") || upload.storage_path.startsWith("/")) fail("Artwork storage reference is invalid", "INVALID_ASSET_REFERENCE");
  const { data, error } = await supabaseAdmin.storage.from("customer-artwork").download(upload.storage_path);
  if (error || !data) fail(`Unable to retrieve approved artwork asset “${upload.original_file_name}”`, "MISSING_ASSET");
  const buffer = Buffer.from(await data.arrayBuffer());
  if (!buffer.length || buffer.length > MAX_ASSET_BYTES || buffer.length !== Number(upload.file_size_bytes)) fail("Artwork asset size differs from the approved upload metadata", "INVALID_ASSET_REFERENCE");
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || detected.mime !== upload.mime_type) fail("Artwork asset contents do not match its recorded image type", "INVALID_ASSET_REFERENCE");
  return buffer;
}

async function assetRecords(version) {
  const assets = [];
  for (const link of version.design_assets || []) {
    const upload = link.artwork_uploads;
    if (!upload || upload.user_id !== version.customer_designs.user_id || upload.validation_status === "invalid") fail("Artwork asset is not owned by the design owner or failed upload validation", "INVALID_ASSET_REFERENCE");
    const buffer = await getAssetBytes(upload);
    assets.push({ link, upload, buffer, sha256: sha256(buffer) });
  }
  return assets;
}

export function buildSourceSnapshot(version, assets) {
  const orderedAssets = assets.map(({ link, upload, sha256: checksum }) => ({
    designAssetId: link.id, artworkUploadId: upload.id, assetType: link.asset_type,
    canvasObjectId: link.canvas_object_id, fileExtension: upload.file_extension,
    mimeType: upload.mime_type, fileSizeBytes: Number(upload.file_size_bytes),
    widthPx: upload.width_px, heightPx: upload.height_px, detectedDpi: upload.detected_dpi,
    sha256: checksum,
  })).sort((a, b) => a.designAssetId.localeCompare(b.designAssetId));
  const placeholders = [...(version.design_placeholders || [])].sort((a, b) => a.field_key.localeCompare(b.field_key));
  const body = {
    schemaVersion: 1, designVersionId: version.id, designMethod: version.customer_designs.design_method,
    versionNumber: version.version_number, widthMm: Number(version.width_mm), heightMm: Number(version.height_mm),
    bleedMm: Number(version.bleed_mm), safeMarginMm: Number(version.safe_margin_mm), printDpi: Number(version.print_dpi),
    editorJsonSha256: sha256(JSON.stringify(version.editor_json)),
    productConfiguration: version.product_configuration,
    placeholders, assets: orderedAssets,
  };
  const checksumInput = { ...body, editorJson: version.editor_json };
  return { snapshot: { ...body, sourceSha256: sourceChecksum(checksumInput) }, checksum: sourceChecksum(checksumInput), assets };
}

export async function createSourceSnapshot(versionId) {
  const version = await loadDesignVersion(versionId);
  const assets = await assetRecords(version);
  return { version, ...buildSourceSnapshot(version, assets) };
}

export async function resolveApprovedSource(versionId, expectedSnapshot, expectedChecksum) {
  const resolved = await createSourceSnapshot(versionId);
  if (resolved.checksum !== expectedChecksum || resolved.snapshot.sourceSha256 !== expectedSnapshot?.sourceSha256
    || resolved.snapshot.designVersionId !== expectedSnapshot?.designVersionId) {
    fail("The approved design source checksum no longer matches its immutable snapshot", "INVALID_APPROVED_SOURCE");
  }
  return resolved;
}

export async function resolveInlineImage(source) {
  if (typeof source !== "string" || source.length > 28 * 1024 * 1024) fail("Artwork image source is missing or exceeds the supported size", "INVALID_ASSET_REFERENCE");
  const match = source.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) fail("External and non-raster image URLs are not permitted in production artwork", "INVALID_ASSET_REFERENCE");
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.length > MAX_ASSET_BYTES) fail("Embedded artwork image exceeds the production asset size limit", "INVALID_ASSET_REFERENCE");
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || detected.mime !== `image/${match[1].toLowerCase() === "jpg" ? "jpeg" : match[1].toLowerCase()}`) fail("Embedded image contents are invalid", "INVALID_ASSET_REFERENCE");
  return buffer;
}

export { MAX_ASSET_PIXELS };
