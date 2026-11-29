import { z } from "zod";
import * as service from "../services/adminTemplateGallery.service.js";
import { galleryCategorySchema, galleryItemSchema, galleryStatusSchema, listQuerySchema, templateSaveSchema, templateStatusSchema } from "../validators/adminTemplateGallery.validator.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const idSchema = z.string().uuid();
const paramsId = req => {
  const result = idSchema.safeParse(req.params.id);
  if (!result.success) throw new ApiError(400, "Invalid resource ID");
  return result.data;
};
const validate = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success) throw new ApiError(400, "Request validation failed", result.error.issues.map(issue => ({ field: issue.path.join("."), message: issue.message })));
  return result.data;
};
const send = (res, data, message, status = 200) => res.status(status).json(new ApiResponse(status, data, message));

export const listAdminTemplates = asyncHandler(async (req, res) => send(res, await service.listAdminTemplates(validate(listQuerySchema, req.query)), "Templates retrieved successfully"));
export const getAdminTemplate = asyncHandler(async (req, res) => send(res, await service.getAdminTemplate(paramsId(req)), "Template retrieved successfully"));
export const createAdminTemplate = asyncHandler(async (req, res) => send(res, await service.saveAdminTemplate(req.user.id, validate(templateSaveSchema, req.body)), "Template created successfully", 201));
export const updateAdminTemplate = asyncHandler(async (req, res) => send(res, await service.saveAdminTemplate(req.user.id, validate(templateSaveSchema, req.body), paramsId(req)), "Template updated successfully"));
export const updateAdminTemplateStatus = asyncHandler(async (req, res) => {
  const { isActive } = validate(templateStatusSchema, req.body);
  send(res, await service.setTemplateStatus(req.user.id, paramsId(req), isActive), "Template status updated successfully");
});
export const updateAdminTemplatePreview = asyncHandler(async (req, res) => {
  const parsed = z.object({ previewDataUrl: z.string().min(1).max(7_000_000) }).safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, "A valid PNG preview is required.");
  send(res, await service.saveTemplatePreview(req.user.id, paramsId(req), parsed.data.previewDataUrl), "Template preview saved successfully");
});
export const listAdminGallery = asyncHandler(async (req, res) => send(res, await service.listGallery(validate(listQuerySchema, req.query), true), "Gallery retrieved successfully"));
export const createAdminGalleryItem = asyncHandler(async (req, res) => {
  const fields = validate(galleryItemSchema, { ...req.body, productId: req.body.productId || null, displayOrder: req.body.displayOrder ?? 0, isFeatured: req.body.isFeatured === "true" || req.body.isFeatured === true, isPublished: req.body.isPublished === "true" || req.body.isPublished === true });
  send(res, await service.createGalleryItem(req.user.id, fields, req.file), "Gallery image created successfully", 201);
});
export const updateAdminGalleryItem = asyncHandler(async (req, res) => {
  const fields = validate(galleryItemSchema, { ...req.body, productId: req.body.productId || null, displayOrder: req.body.displayOrder ?? 0, isFeatured: req.body.isFeatured === "true" || req.body.isFeatured === true, isPublished: req.body.isPublished === "true" || req.body.isPublished === true });
  send(res, await service.updateGalleryItem(req.user.id, paramsId(req), fields), "Gallery image updated successfully");
});
export const updateAdminGalleryStatus = asyncHandler(async (req, res) => {
  const { isPublished } = validate(galleryStatusSchema, req.body);
  send(res, await service.setGalleryStatus(req.user.id, paramsId(req), isPublished), "Gallery publication updated successfully");
});
export const listGalleryCategories = asyncHandler(async (req, res) => send(res, await service.listGalleryCategories({ includeInactive: req.baseUrl.includes("/admin") }), "Gallery categories retrieved successfully"));
export const createGalleryCategory = asyncHandler(async (req, res) => send(res, await service.saveGalleryCategory(req.user.id, validate(galleryCategorySchema, req.body)), "Gallery category created successfully", 201));
export const updateGalleryCategory = asyncHandler(async (req, res) => send(res, await service.saveGalleryCategory(req.user.id, validate(galleryCategorySchema, req.body), paramsId(req)), "Gallery category updated successfully"));
export const listPublicGallery = asyncHandler(async (req, res) => send(res, await service.listGallery(validate(listQuerySchema, req.query), false), "Gallery retrieved successfully"));
