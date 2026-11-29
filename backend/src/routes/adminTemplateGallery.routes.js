import { Router } from "express";
import validate from "../middleware/validate.middleware.js";
import { galleryUpload } from "../middleware/galleryUpload.middleware.js";
import { galleryCategorySchema, galleryItemSchema, galleryStatusSchema, templateSaveSchema, templateStatusSchema } from "../validators/adminTemplateGallery.validator.js";
import * as controller from "../controllers/adminTemplateGallery.controller.js";

const router = Router();
router.get("/templates", controller.listAdminTemplates);
router.get("/templates/:id", controller.getAdminTemplate);
router.post("/templates", validate(templateSaveSchema), controller.createAdminTemplate);
router.patch("/templates/:id", validate(templateSaveSchema), controller.updateAdminTemplate);
router.patch("/templates/:id/status", validate(templateStatusSchema), controller.updateAdminTemplateStatus);
router.post("/templates/:id/preview", controller.updateAdminTemplatePreview);

router.get("/gallery", controller.listAdminGallery);
router.get("/gallery/categories", controller.listGalleryCategories);
router.post("/gallery/categories", validate(galleryCategorySchema), controller.createGalleryCategory);
router.patch("/gallery/categories/:id", validate(galleryCategorySchema), controller.updateGalleryCategory);
router.post("/gallery", galleryUpload, controller.createAdminGalleryItem);
router.patch("/gallery/:id", controller.updateAdminGalleryItem);
router.patch("/gallery/:id/status", validate(galleryStatusSchema), controller.updateAdminGalleryStatus);
export default router;
