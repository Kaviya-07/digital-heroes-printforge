import { Router } from "express";
import { listGalleryCategories, listPublicGallery } from "../controllers/adminTemplateGallery.controller.js";

const router = Router();
router.get("/", listPublicGallery);
router.get("/categories", listGalleryCategories);
export default router;
