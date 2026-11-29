import { supabaseAdmin } from "../config/supabase.js";
import { createSignedUrl } from "./storage.service.js";
import ApiError from "../utils/ApiError.js";

const PAGE_VIEW = "admin_artwork_queue";
const PROOF_BUCKET = "order-proofs";
const IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);
const PREVIEW_TYPES = new Set(["i-text", "textbox", "text", "rect", "circle", "ellipse", "line", "image", "triangle"]);
const fail = (error, message) => {
  if (error) {
    console.error("Admin proof database error", { code: error.code, message: error.message });
    throw new ApiError(500, message);
  }
};
const pagination = (page, limit, total) => ({ page, limit, totalRecords: total || 0, totalPages: Math.ceil((total || 0) / limit) });

function safeEditorPreview(value, widthMm, heightMm, bleedMm = 0) {
  if (!value || typeof value !== "object" || !Array.isArray(value.objects)) return null;
  const safeNumber = (input, fallback = 0, min = -10000, max = 10000) => Number.isFinite(Number(input)) ? Math.max(min, Math.min(max, Number(input))) : fallback;
  const safeColor = input => typeof input === "string" && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|transparent|white|black|red|blue|green|yellow|orange|purple|gray|grey)$/i.test(input) ? input : undefined;
  const objects = value.objects.slice(0, 300).flatMap(object => {
    if (!PREVIEW_TYPES.has(object?.type)) return [];
    const clean = { type: object.type };
    for (const key of ["id", "name", "placeholderKey"]) if (typeof object[key] === "string") clean[key] = object[key].slice(0, 120);
    const numberRanges = {
      left: [-6000, 6000], top: [-6000, 6000], width: [0, 3000], height: [0, 3000],
      scaleX: [0.01, 20], scaleY: [0.01, 20], angle: [-3600, 3600], opacity: [0, 1],
      strokeWidth: [0, 100], radius: [0, 3000], rx: [0, 3000], ry: [0, 3000],
      fontSize: [1, 500], lineHeight: [0.1, 10], charSpacing: [-1000, 5000],
    };
    for (const [key, [min, max]] of Object.entries(numberRanges)) {
      if (object[key] !== undefined) clean[key] = safeNumber(object[key], key === "scaleX" || key === "scaleY" || key === "opacity" || key === "lineHeight" ? 1 : 0, min, max);
    }
    for (const key of ["originX", "originY", "fontFamily", "fontWeight", "fontStyle", "textAlign", "strokeLineCap", "strokeLineJoin"]) {
      if (typeof object[key] === "string") clean[key] = object[key].slice(0, 80);
    }
    for (const key of ["fill", "stroke"]) { const color = safeColor(object[key]); if (color) clean[key] = color; }
    for (const key of ["flipX", "flipY", "underline", "overline", "linethrough", "visible"]) if (typeof object[key] === "boolean") clean[key] = object[key];
    if (["text", "i-text", "textbox"].includes(object.type) && typeof object.text === "string") clean.text = object.text.slice(0, 20000);
    if (object.type === "image" && typeof object.src === "string" && object.src.length <= 4_000_000 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(object.src)) clean.src = object.src;
    if (object.type === "image" && !clean.src) return [];
    return [clean];
  });
  return {
    version: typeof value.version === "string" ? value.version.slice(0, 30) : undefined,
    width: Math.max(1, Math.min(3000, Math.round((Number(widthMm) + Number(bleedMm) * 2) * 96 / 25.4) || safeNumber(value.width, 800))),
    height: Math.max(1, Math.min(3000, Math.round((Number(heightMm) + Number(bleedMm) * 2) * 96 / 25.4) || safeNumber(value.height, 600))),
    backgroundColor: safeColor(value.backgroundColor) || "#FFFFFF",
    objects,
  };
}

function queueQuery(filters) {
  let query = supabaseAdmin.from(PAGE_VIEW).select("*", { count: "exact" });
  if (filters.productId) query = query.eq("product_id", filters.productId);
  if (filters.status) query = query.eq("proof_status", filters.status);
  if (filters.dateFrom) query = query.gte("updated_at", `${filters.dateFrom}T00:00:00.000Z`);
  if (filters.dateTo) query = query.lte("updated_at", `${filters.dateTo}T23:59:59.999Z`);
  if (filters.search) {
    const term = filters.search.replace(/[^\p{L}\p{N}\s_-]/gu, " ").trim();
    if (term) query = query.or([
      `order_number.ilike.%${term}%`,
      `customer_name.ilike.%${term}%`,
      `customer_company.ilike.%${term}%`,
      `product_name.ilike.%${term}%`,
    ].join(","));
  }
  return query;
}

export async function getProofQueue(filters) {
  const from = (filters.page - 1) * filters.limit;
  const { data, error, count } = await queueQuery(filters)
    .order("updated_at", { ascending: false }).range(from, from + filters.limit - 1);
  fail(error, "Unable to retrieve artwork queue");
  return { items: data || [], pagination: pagination(filters.page, filters.limit, count) };
}

export async function getProofQueueSummary() {
  const statuses = ["awaiting_artwork", "pending_approval", "changes_requested", "approved", "not_required"];
  const totals = await Promise.all(statuses.map(status => supabaseAdmin.from(PAGE_VIEW).select("order_item_id", { count: "exact", head: true }).eq("proof_status", status)));
  totals.forEach(({ error }) => fail(error, "Unable to retrieve artwork queue summary"));
  return {
    awaitingArtwork: totals[0].count || 0,
    pendingApproval: totals[1].count || 0,
    changesRequested: totals[2].count || 0,
    approved: totals[3].count || 0,
    notRequired: totals[4].count || 0,
    total: totals.reduce((sum, item) => sum + (item.count || 0), 0),
  };
}

async function requireItem(orderItemId) {
  const { data, error } = await supabaseAdmin.from("order_items").select(`
    *,
    orders!inner(id,user_id,order_number,status,payment_status,archived_at,created_at,updated_at,profiles!orders_user_id_fkey(id,full_name,company_name,phone)),
    products!order_items_product_id_fkey(id,name,product_code,bleed_mm,safe_margin_mm,print_dpi,supports_variable_data)
  `).eq("id", orderItemId).maybeSingle();
  fail(error, "Unable to retrieve order artwork");
  if (!data) throw new ApiError(404, "Order item not found");
  return data;
}

async function retrieveVersion(designVersionId) {
  if (!designVersionId) return null;
  const { data, error } = await supabaseAdmin.from("design_versions").select(`
    *,
    customer_designs!inner(name,design_method,template_id),
    design_placeholders(id,field_key,field_label,field_type,canvas_object_id,default_value,maximum_length,is_required,auto_fit),
    design_assets(id,artwork_upload_id,asset_type,canvas_object_id,artwork_uploads(id,original_file_name,file_extension,mime_type,file_size_bytes,width_px,height_px,detected_dpi,validation_status,validation_message,metadata,storage_bucket,storage_path))
  `).eq("id", designVersionId).maybeSingle();
  fail(error, "Unable to retrieve saved artwork version");
  if (!data) throw new ApiError(404, "Saved design version not found");
  return data;
}

async function formatArtworkAsset(asset) {
  const upload = asset.artwork_uploads;
  if (!upload) return null;
  const previewUrl = IMAGE_MIME.has(upload.mime_type)
    ? await createSignedUrl(upload.storage_bucket, upload.storage_path, 300, false)
    : null;
  return {
    id: asset.id,
    artworkUploadId: upload.id,
    assetType: asset.asset_type,
    canvasObjectId: asset.canvas_object_id,
    fileName: upload.original_file_name,
    extension: upload.file_extension,
    mimeType: upload.mime_type,
    sizeBytes: upload.file_size_bytes,
    widthPx: upload.width_px,
    heightPx: upload.height_px,
    detectedDpi: upload.detected_dpi,
    validationStatus: upload.validation_status,
    validationMessage: upload.validation_message,
    metadata: upload.metadata,
    previewUrl,
  };
}

async function formatProof(proof, latestVersion) {
  const previewUrl = await createSignedUrl(PROOF_BUCKET, proof.storage_path, 300, false);
  const downloadUrl = await createSignedUrl(PROOF_BUCKET, proof.storage_path, 300, true);
  const review = Array.isArray(proof.proof_reviews) ? proof.proof_reviews[0] : proof.proof_reviews;
  return {
    id: proof.id, orderItemId: proof.order_item_id, designVersionId: proof.design_version_id,
    versionNumber: proof.version_number, title: proof.title, publishedAt: proof.published_at,
    publishedBy: proof.profiles?.full_name || "Administrator",
    adminNotes: proof.admin_notes, previewUrl, downloadUrl,
    isLatest: proof.version_number === latestVersion,
    review: review ? { decision: review.decision, comments: review.comments, reviewedAt: review.reviewed_at } : null,
  };
}

export async function getAdminProofItem(orderItemId) {
  const item = await requireItem(orderItemId);
  const [version, proofRows, variableResult, productionResult] = await Promise.all([
    retrieveVersion(item.design_version_id),
    supabaseAdmin.from("artwork_proofs").select(`*, profiles!artwork_proofs_created_by_fkey(full_name), proof_reviews(id,decision,comments,reviewed_at,reviewed_by,profiles!proof_reviews_reviewed_by_fkey(full_name))`).eq("order_item_id", orderItemId).order("version_number", { ascending: false }),
    supabaseAdmin.from("variable_data_jobs").select("id,status,total_rows,valid_rows,invalid_rows,processed_rows,failed_rows,error_message,validated_at,created_at,updated_at").eq("order_item_id", orderItemId).order("created_at", { ascending: false }).limit(20),
    supabaseAdmin.from("production_jobs").select("id,status,total_units,processed_units,failed_units,created_at").eq("order_item_id", orderItemId).order("created_at", { ascending: false }).limit(20),
  ]);
  fail(proofRows.error, "Unable to retrieve proof history");
  fail(variableResult.error, "Unable to retrieve variable-data status");
  fail(productionResult.error, "Unable to retrieve production status");
  const proofData = proofRows.data || [];
  const latestVersionNumber = proofData[0]?.version_number || 0;
  const [assets, designPreviewUrl, proofs] = await Promise.all([
    Promise.all((version?.design_assets || []).map(formatArtworkAsset).filter(Boolean)),
    version?.preview_path ? createSignedUrl("design-previews", version.preview_path, 300, false) : Promise.resolve(null),
    Promise.all(proofData.map(proof => formatProof(proof, latestVersionNumber))),
  ]);
  const validationWarnings = (assets || []).filter(asset => asset.validationStatus !== "valid" || asset.validationMessage).map(asset => ({
    fileName: asset.fileName,
    message: asset.validationMessage || `Automated artwork validation status: ${asset.validationStatus}.`,
  }));
  const latest = proofs[0];
  const status = !item.requires_proof ? "not_required" : !latest ? "awaiting_artwork" : latest.review?.decision === "approved" ? "approved" : latest.review?.decision === "changes_requested" ? "changes_requested" : "pending_approval";
  const csvRequired = Boolean(item.supports_variable_data && version?.design_placeholders?.length);
  const csvValid = !csvRequired || (variableResult.data || []).some(job => job.status === "validated" && Number(job.total_rows) === Number(item.quantity) && Number(job.valid_rows) === Number(item.quantity) && Number(job.invalid_rows) === 0);
  const proofApproved = !item.requires_proof || status === "approved";
  const noActiveProductionJob = !(productionResult.data || []).some(job => ["queued", "processing"].includes(job.status));
  const productionEligible = item.orders.payment_status === "paid" && !item.orders.archived_at && item.orders.status !== "cancelled" && proofApproved && csvValid && noActiveProductionJob;
  const orderWorkflowReady = item.orders.status === "production";
  return {
    orderItemId: item.id,
    order: { id: item.orders.id, orderNumber: item.orders.order_number, status: item.orders.status, paymentStatus: item.orders.payment_status, archivedAt: item.orders.archived_at, createdAt: item.orders.created_at },
    customer: item.orders.profiles,
    item: { productId: item.product_id, productName: item.product_name, productCode: item.product_code, quantity: item.quantity, widthMm: item.width_mm, heightMm: item.height_mm, requiresProof: item.requires_proof, supportsVariableData: item.supports_variable_data },
    productRequirements: { bleedMm: item.products.bleed_mm, safeMarginMm: item.products.safe_margin_mm, printDpi: item.products.print_dpi },
    proofStatus: status,
    design: version ? {
      id: version.id, name: version.customer_designs.name, method: version.customer_designs.design_method,
      versionNumber: version.version_number, widthMm: version.width_mm, heightMm: version.height_mm,
      bleedMm: version.bleed_mm, safeMarginMm: version.safe_margin_mm, printDpi: version.print_dpi,
      validationStatus: version.validation_status, validationErrors: version.validation_errors || [],
      validationWarnings,
      editorJson: safeEditorPreview(version.editor_json, version.width_mm, version.height_mm, version.bleed_mm), productConfiguration: version.product_configuration,
      previewUrl: designPreviewUrl, artworkAssets: assets,
    } : null,
    proofs,
    variableDataJobs: variableResult.data || [],
    productionJobs: productionResult.data || [],
    productionEligible: productionEligible && orderWorkflowReady,
    productionRequirements: {
      paymentVerified: item.orders.payment_status === "paid",
      latestProofApproved: proofApproved,
      variableDataRequired: csvRequired,
      variableDataValidated: csvValid,
      orderActive: item.orders.status !== "cancelled" && !item.orders.archived_at,
      orderWorkflowReady,
      noActiveProductionJob,
    },
  };
}

export async function getAdminProofAssets(orderItemId) {
  const item = await requireItem(orderItemId);
  const version = await retrieveVersion(item.design_version_id);
  return { orderItemId, designVersionId: version?.id || null, assets: await Promise.all((version?.design_assets || []).map(formatArtworkAsset).filter(Boolean)) };
}

export async function getOriginalAssetDownload(assetId) {
  const { data, error } = await supabaseAdmin.from("design_assets")
    .select("id,artwork_uploads!inner(id,original_file_name,mime_type,storage_bucket,storage_path)")
    .eq("id", assetId).maybeSingle();
  fail(error, "Unable to retrieve artwork asset");
  if (!data) throw new ApiError(404, "Artwork asset not found");
  const asset = data.artwork_uploads;
  return { assetId, fileName: asset.original_file_name, mimeType: asset.mime_type, downloadUrl: await createSignedUrl(asset.storage_bucket, asset.storage_path, 300, true), expiresIn: 300 };
}
