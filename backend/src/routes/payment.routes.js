
import { Router } from "express";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  createCheckout,
  getPaymentStatus,
} from "../controllers/payment.controller.js";

const router = Router();

router.use(authenticate);

router.post(
  "/checkout/:orderId",
  createCheckout
);

router.get(
  "/status/:orderId",
  getPaymentStatus
);

export default router;
