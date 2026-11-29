
import { Router } from "express";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  getInvoice,
  getInvoiceDownload,
} from "../controllers/invoice.controller.js";

const router = Router();

router.use(authenticate);

router.get(
  "/:orderId",
  getInvoice
);

router.get(
  "/:orderId/download",
  getInvoiceDownload
);

export default router;
