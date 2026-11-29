
import { Router } from "express";

import {
  createOrder,
  listOrders,
  getOrder,
  trackOrder,
  reorderOrder,
} from "../controllers/order.controller.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import validate from "../middleware/validate.middleware.js";

import {
  createOrderSchema,
} from "../validators/checkout.validator.js";

const router = Router();

router.use(authenticate);

router.get("/", listOrders);

router.post(
  "/",
  validate(createOrderSchema),
  createOrder
);

router.get(
  "/:id/tracking",
  trackOrder
);

router.post(
  "/:id/reorder",
  reorderOrder
);

router.get(
  "/:id",
  getOrder
);

export default router;
