import { randomUUID } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import { supabaseAdmin } from "../config/supabase.js";
import { createSignedUrl, removePrivateFile, uploadPrivateFile } from "./storage.service.js";
import ApiError from "../utils/ApiError.js";

const TEMPLATE_BUCKET = "design-templates";
const GALLERY_BUCKET = "gallery";
let sharpRuntime;
const loadSharp = () => sharpRuntime ||= import("sharp").then(module => module.default);
const paging = (page, limit, count) => ({ page, limit, totalRecords: count || 0, totalPages: Math.ceil((count || 0) / limit) });
const fail = (error, message = "Database operation failed") => {
  if (error) {
    console.error(message, { code: error.code, message: error.message, details: error.details });
    throw new ApiError(500, message);
  }
};

async function signed(bucket, path) {
  return path ? createSignedUrl(bucket, path, 300, false) : null;
}

async function audit(adminId, action, entityType, entityId, description, newValues = null) {
  const { error } = await supabaseAdmin.from("admin_activity_logs").insert({
    admin_id: adminId, action, entity_type: entityType,
    entity_id: entityId, description, new_values: newValues,
  });
  fail(error, "Unable to record administrator activity");
}

export async function listAdminTemplates(query) {
  const from = (query.page - 1) * query.limit;
  const filtered = () => {
    let q = supabaseAdmin.from("design_templates");
    if (query.search) q = q.ilike("name", `%${query.search}%`);
    if (query.productId) q = q.eq("product_id", query.productId);
    if (query.status === "active") q = q.eq("is_active", true);
    if (query.status === "inactive") q = q.eq("is_active", false);
    return q;
  };
  const { data, error, count } = await filtered().select("*, products(id,name,slug), template_placeholders(id)", { count: "exact" }).order("updated_at", { ascending: false }).range(from, from + query.limit - 1);
  fail(error, "Unable to retrieve templates");
  const [activeCount, inactiveCount, variableCount] = await Promise.all([
    filtered().select("id", { count: "exact", head: true }).eq("is_active", true),
    filtered().select("id", { count: "exact", head: true }).eq("is_active", false),
    filtered().select("id", { count: "exact", head: true }).eq("supports_variable_data", true),
  ]);
  fail(activeCount.error || inactiveCount.error || variableCount.error, "Unable to count templates");
  const rows = await Promise.all((data || []).map(async item => ({ ...item, preview_url: await signed(TEMPLATE_BUCKET, item.preview_path) })));
  return { items: rows, pagination: paging(query.page, query.limit, count), summary: {
    total: count || 0, active: activeCount.count || 0,
    inactive: inactiveCount.count || 0,
    variableData: variableCount.count || 0,
  } };
}

export async function getAdminTemplate(id) {
  const { data, error } = await supabaseAdmin.from("design_templates")
    .select("*, products(id,name,slug,supports_variable_data), template_placeholders(*)")
    .eq("id", id).maybeSingle();
  fail(error, "Unable to retrieve template");
  if (!data) throw new ApiError(404, "Template not found");
  return { ...data, preview_url: await signed(TEMPLATE_BUCKET, data.preview_path) };
}

async function validateProductAndDimensions(input) {
  const { data: product, error } = await supabaseAdmin.from("products")
    .select("id,name,is_active,supports_variable_data,product_dimensions(*)")
    .eq("id", input.productId).maybeSingle();
  fail(error, "Unable to validate template product");
  if (!product?.is_active) throw new ApiError(400, "Select an active product.");
  if (input.supportsVariableData && !product.supports_variable_data) throw new ApiError(400, "This product does not support variable data.");
  const d = product.product_dimensions?.[0];
  if (d && (input.widthMm < Number(d.min_width_mm) || input.widthMm > Number(d.max_width_mm) || input.heightMm < Number(d.min_height_mm) || input.heightMm > Number(d.max_height_mm))) {
    throw new ApiError(400, "Template dimensions are outside the product limits.");
  }
}

export async function saveAdminTemplate(adminId, input, id = null) {
  await validateProductAndDimensions(input);
  const { data, error } = await supabaseAdmin.rpc("admin_save_design_template", {
    p_admin_id: adminId,
    p_template_id: id,
    p_template: {
      product_id: input.productId, name: input.name, description: input.description,
      width_mm: input.widthMm, height_mm: input.heightMm, bleed_mm: input.bleedMm,
      safe_margin_mm: input.safeMarginMm, print_dpi: input.printDpi,
      editor_json: input.editorJson, supports_variable_data: input.supportsVariableData,
      is_featured: input.isFeatured, is_active: input.isActive,
    },
    p_placeholders: input.placeholders.map(p => ({
      field_key: p.fieldKey, field_label: p.fieldLabel, field_type: p.fieldType,
      canvas_object_id: p.canvasObjectId, default_value: p.defaultValue,
      maximum_length: p.maximumLength, is_required: p.isRequired, auto_fit: p.autoFit,
    })),
  });
  fail(error, "Unable to save template");
  return getAdminTemplate(data.id);
}

export async function setTemplateStatus(adminId, id, isActive) {
  const { data, error } = await supabaseAdmin.from("design_templates").update({ is_active: isActive }).eq("id", id).select().maybeSingle();
  fail(error, "Unable to update template status");
  if (!data) throw new ApiError(404, "Template not found");
  await audit(adminId, "status_change", "design_template", id, `Template ${isActive ? "activated" : "deactivated"}`, { is_active: isActive });
  return data;
}

export async function saveTemplatePreview(adminId, id, dataUrl) {
  const template = await getAdminTemplate(id);
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || "");
  if (!match) throw new ApiError(400, "Preview must be a PNG image.");
  const buffer = Buffer.from(match[1], "base64");
  if (!buffer.length || buffer.length > 5 * 1024 * 1024) throw new ApiError(400, "Preview image is too large.");
  const detected = await fileTypeFromBuffer(buffer);
  if (detected?.mime !== "image/png") throw new ApiError(400, "Invalid preview image content.");
  const path = `${id}/${randomUUID()}.webp`;
  const sharp = await loadSharp();
  const optimized = await sharp(buffer, { limitInputPixels: 16000000 }).rotate().webp({ quality: 84 }).toBuffer();
  await uploadPrivateFile({ bucket: TEMPLATE_BUCKET, path, buffer: optimized, contentType: "image/webp" });
  const { error } = await supabaseAdmin.from("design_templates").update({ preview_path: path }).eq("id", id);
  if (error) { await removePrivateFile(TEMPLATE_BUCKET, path).catch(() => {}); fail(error, "Unable to save template preview"); }
  if (template.preview_path) await removePrivateFile(TEMPLATE_BUCKET, template.preview_path).catch(() => {});
  await audit(adminId, "preview_update", "design_template", id, "Updated design template preview");
  return { previewUrl: await signed(TEMPLATE_BUCKET, path) };
}

export async function listGalleryCategories({ includeInactive = false } = {}) {
  let query = supabaseAdmin.from("gallery_categories").select("*").order("display_order").order("name");
  if (!includeInactive) query = query.eq("is_active", true);
  const { data, error } = await query;
  fail(error, "Unable to retrieve gallery categories");
  return data || [];
}

export async function listGallery(query, isAdmin = false) {
  const from = (query.page - 1) * query.limit;
  const filtered = (includeStatus = true) => {
    let q = supabaseAdmin.from("gallery_items");
    if (!isAdmin) q = q.eq("is_published", true).eq("gallery_categories.is_active", true);
    if (query.search) q = q.ilike("title", `%${query.search}%`);
    if (query.categoryId) q = q.eq("category_id", query.categoryId);
    if (query.categorySlug) q = q.eq("gallery_categories.slug", query.categorySlug);
    if (includeStatus && query.status === "published") q = q.eq("is_published", true);
    if (includeStatus && query.status === "unpublished") q = q.eq("is_published", false);
    return q;
  };
  let request = filtered().select("*, gallery_categories!inner(id,name,slug,is_active), products(id,name,slug)", { count: "exact" });
  const { data, error, count } = await request.order("display_order").order("created_at", { ascending: false }).range(from, from + query.limit - 1);
  fail(error, "Unable to retrieve gallery");
  const [publishedCount, unpublishedCount, featuredCount] = await Promise.all([
    filtered(false).select("id, gallery_categories!inner(id,slug,is_active)", { count: "exact", head: true }).eq("is_published", true),
    filtered(false).select("id, gallery_categories!inner(id,slug,is_active)", { count: "exact", head: true }).eq("is_published", false),
    filtered(false).select("id, gallery_categories!inner(id,slug,is_active)", { count: "exact", head: true }).eq("is_featured", true),
  ]);
  fail(publishedCount.error || unpublishedCount.error || featuredCount.error, "Unable to count gallery images");
  const items = await Promise.all((data || []).map(async item => ({ ...item, image_url: await signed(GALLERY_BUCKET, item.image_path) })));
  return { items, pagination: paging(query.page, query.limit, count), summary: {
    total: count || 0,
    published: publishedCount.count || 0,
    unpublished: unpublishedCount.count || 0,
    featured: featuredCount.count || 0,
  } };
}

export async function createGalleryItem(adminId, input, file) {
  if (!file) throw new ApiError(400, "Choose a gallery image to upload.");
  if (file.size > 10 * 1024 * 1024) throw new ApiError(400, "Image must be 10 MB or smaller.");
  const detected = await fileTypeFromBuffer(file.buffer);
  if (!detected || !["image/png", "image/jpeg", "image/webp"].includes(detected.mime)) throw new ApiError(400, "Only PNG, JPG and WebP images are supported.");
  const sharp = await loadSharp();
  let metadata;
  try { metadata = await sharp(file.buffer, { limitInputPixels: 40000000 }).metadata(); await sharp(file.buffer, { limitInputPixels: 40000000 }).stats(); }
  catch { throw new ApiError(400, "The uploaded file is not a valid image."); }
  if (!metadata.width || !metadata.height) throw new ApiError(400, "The uploaded image has invalid dimensions.");
  const path = `${adminId}/${randomUUID()}.webp`;
  const buffer = await sharp(file.buffer, { limitInputPixels: 40000000 }).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
  await uploadPrivateFile({ bucket: GALLERY_BUCKET, path, buffer, contentType: "image/webp" });
  const { data, error } = await supabaseAdmin.from("gallery_items").insert({
    category_id: input.categoryId, product_id: input.productId || null,
    title: input.title, description: input.description || null, alt_text: input.altText,
    image_path: path, storage_bucket: GALLERY_BUCKET, display_order: input.displayOrder,
    is_featured: input.isFeatured, is_published: input.isPublished,
    published_at: input.isPublished ? new Date().toISOString() : null, created_by: adminId,
  }).select().single();
  if (error) { await removePrivateFile(GALLERY_BUCKET, path).catch(() => {}); fail(error, "Unable to save gallery image"); }
  await audit(adminId, "create", "gallery_item", data.id, "Added gallery image");
  return { ...data, image_url: await signed(GALLERY_BUCKET, path) };
}

export async function updateGalleryItem(adminId, id, input) {
  const updates = {
    category_id: input.categoryId, product_id: input.productId || null,
    title: input.title, description: input.description || null, alt_text: input.altText,
    display_order: input.displayOrder, is_featured: input.isFeatured,
    is_published: input.isPublished, published_at: input.isPublished ? new Date().toISOString() : null,
  };
  const { data, error } = await supabaseAdmin.from("gallery_items").update(updates).eq("id", id).select().maybeSingle();
  fail(error, "Unable to update gallery image");
  if (!data) throw new ApiError(404, "Gallery image not found");
  await audit(adminId, "update", "gallery_item", id, "Updated gallery image", updates);
  return { ...data, image_url: await signed(GALLERY_BUCKET, data.image_path) };
}

export async function setGalleryStatus(adminId, id, isPublished) {
  const { data, error } = await supabaseAdmin.from("gallery_items").update({ is_published: isPublished, published_at: isPublished ? new Date().toISOString() : null }).eq("id", id).select().maybeSingle();
  fail(error, "Unable to update gallery publication");
  if (!data) throw new ApiError(404, "Gallery image not found");
  await audit(adminId, "status_change", "gallery_item", id, `Gallery image ${isPublished ? "published" : "unpublished"}`);
  return data;
}

export async function saveGalleryCategory(adminId, input, id = null) {
  const query = id
    ? supabaseAdmin.from("gallery_categories").update({ name: input.name, slug: input.slug, description: input.description || null, display_order: input.displayOrder, is_active: input.isActive }).eq("id", id)
    : supabaseAdmin.from("gallery_categories").insert({ name: input.name, slug: input.slug, description: input.description || null, display_order: input.displayOrder, is_active: input.isActive });
  const { data, error } = await query.select().maybeSingle();
  if (error?.code === "23505") throw new ApiError(409, "A gallery category with this slug already exists.");
  fail(error, "Unable to save gallery category");
  if (!data) throw new ApiError(404, "Gallery category not found");
  await audit(adminId, id ? "update" : "create", "gallery_category", data.id, `${id ? "Updated" : "Created"} gallery category`);
  return data;
}
