
import { Router } from "express";
import rateLimit from "express-rate-limit";

import { calculatePrice } from "../controllers/pricing.controller.js";

import validate from "../middleware/validate.middleware.js";

import { calculatePriceSchema } from "../validators/pricing.validator.js";

const router = Router();

const pricingLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,

  standardHeaders: true,
  legacyHeaders: false,

  message: {
    statusCode: 429,
    success: false,
    message: "Too many pricing requests",
    errors: [],
  },
});

router.post(
  "/calculate",
  pricingLimiter,
  validate(calculatePriceSchema),
  calculatePrice
);

export default router;
