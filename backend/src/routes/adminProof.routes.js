import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import * as controller from "../controllers/adminProof.controller.js";

const router = Router();
router.use(authenticate, authorize("admin"));
router.get("/summary", controller.getAdminProofSummary);
router.get("/", controller.listAdminProofs);
router.get("/items/:orderItemId/assets", controller.getAdminProofAssets);
router.get("/items/:orderItemId", controller.getAdminProofItem);
router.get("/assets/:assetId/download", controller.downloadAdminProofAsset);
export default router;
