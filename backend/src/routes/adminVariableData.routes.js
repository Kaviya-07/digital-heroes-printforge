import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";
import * as c from "../controllers/adminVariableData.controller.js";
const router = Router(); router.use(authenticate, authorize("admin"));
router.get("/summary", c.summary); router.get("/products", c.products); router.get("/jobs", c.list); router.get("/jobs/:jobId/rows", c.rows); router.get("/jobs/:jobId/download", c.download); router.get("/jobs/:jobId/errors/download", c.errorsDownload); router.get("/jobs/:jobId", c.detail);
export default router;
