
import { Router } from "express";

import {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
} from "../controllers/cart.controller.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import validate from "../middleware/validate.middleware.js";

import {
  addCartItemSchema,
  updateCartItemSchema,
} from "../validators/cart.validator.js";

const router = Router();

// All cart routes require authentication.

router.use(authenticate);

// Get active cart

router.get(
  "/",
  getCart
);

// Add product to cart

router.post(
  "/items",
  validate(addCartItemSchema),
  addItem
);

// Update product quantity or notes

router.patch(
  "/items/:id",
  validate(updateCartItemSchema),
  updateItem
);

// Remove product from cart

router.delete(
  "/items/:id",
  removeItem
);

// Clear entire cart

router.delete(
  "/",
  clearCart
);

export default router;
