
import { Router } from "express";

import {
  createQuote,
  listQuotes,
  getQuote,
} from "../controllers/quote.controller.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import validate from "../middleware/validate.middleware.js";

import {
  createQuoteSchema,
} from "../validators/checkout.validator.js";

const router = Router();

router.use(authenticate);

router.get(
  "/",
  listQuotes
);

router.post(
  "/",
  validate(createQuoteSchema),
  createQuote
);

router.get(
  "/:id",
  getQuote
);

export default router;
