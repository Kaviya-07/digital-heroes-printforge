import { Router } from "express";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  authorize,
} from "../middleware/role.middleware.js";

import validate from
  "../middleware/validate.middleware.js";

import ApiResponse from "../utils/ApiResponse.js";

import {
  getAdminDashboard,
} from "../controllers/adminDashboard.controller.js";

import {
  listAdminOrders,
  getAdminOrder,
  updateAdminOrderStatus,
  updateAdminOrderNotes,
} from "../controllers/adminOrder.controller.js";

import {
  updateOrderStatusSchema,
  updateOrderNotesSchema,
} from "../validators/adminOrder.validator.js";

const router = Router();

router.use(authenticate);
router.use(authorize("admin"));

// ADMIN HEALTH

router.get("/health", (req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        status: "healthy",
        role: req.user.role,
      },
      "Admin API is available."
    )
  );
});

// DASHBOARD

router.get(
  "/dashboard",
  getAdminDashboard
);

// ORDER MANAGEMENT

router.get(
  "/orders",
  listAdminOrders
);

router.get(
  "/orders/:orderId",
  getAdminOrder
);

router.patch(
  "/orders/:orderId/status",
  validate(updateOrderStatusSchema),
  updateAdminOrderStatus
);

router.patch(
  "/orders/:orderId/notes",
  validate(updateOrderNotesSchema),
  updateAdminOrderNotes
);

export default router;