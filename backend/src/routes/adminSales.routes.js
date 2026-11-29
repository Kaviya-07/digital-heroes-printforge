import { Router } from "express";
import { z } from "zod";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  authorize,
} from "../middleware/role.middleware.js";

import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";

import {
  retrieveSalesSummary,
  retrieveCustomers,
  retrieveCustomer,
  retrieveQuotes,
  retrieveQuote,
  cancelQuote,
} from "../services/adminSales.service.js";

const router = Router();

router.use(authenticate);
router.use(authorize("admin"));

const paginationSchema = z.object({
  page: z.coerce.number()
    .int()
    .min(1)
    .max(100000)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(10),

  search: z.string()
    .trim()
    .max(100)
    .default(""),
});

const customerQuerySchema =
  paginationSchema.extend({
    status: z.enum([
      "",
      "paying",
      "new",
    ]).default(""),
  });

const quoteQuerySchema =
  paginationSchema.extend({
    status: z.enum([
      "",
      "draft",
      "issued",
      "accepted",
      "expired",
      "converted",
      "cancelled",
    ]).default(""),

    customerId: z.string()
      .uuid()
      .optional(),
  });

const cancellationSchema = z.object({
  reason: z.string()
    .trim()
    .min(5)
    .max(1000),
}).strict();

function parse(schema, input) {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new ApiError(
      400,
      "Request validation failed.",
      result.error.issues
    );
  }

  return result.data;
}

function getId(req) {
  return parse(
    z.string().uuid(),
    req.params.id
  );
}

router.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const data = await retrieveSalesSummary();

    res.status(200).json(
      new ApiResponse(200, data)
    );
  })
);

router.get(
  "/customers",
  asyncHandler(async (req, res) => {
    const filters = parse(
      customerQuerySchema,
      req.query
    );

    const data = await retrieveCustomers(filters);

    res.status(200).json(
      new ApiResponse(200, data)
    );
  })
);

router.get(
  "/customers/:id",
  asyncHandler(async (req, res) => {
    const data = await retrieveCustomer(
      getId(req)
    );

    res.status(200).json(
      new ApiResponse(200, data)
    );
  })
);

router.get(
  "/quotes",
  asyncHandler(async (req, res) => {
    const filters = parse(
      quoteQuerySchema,
      req.query
    );

    const data = await retrieveQuotes(filters);

    res.status(200).json(
      new ApiResponse(200, data)
    );
  })
);

router.get(
  "/quotes/:id",
  asyncHandler(async (req, res) => {
    const data = await retrieveQuote(
      getId(req)
    );

    res.status(200).json(
      new ApiResponse(200, data)
    );
  })
);

router.post(
  "/quotes/:id/cancel",
  asyncHandler(async (req, res) => {
    const { reason } = parse(
      cancellationSchema,
      req.body
    );

    const data = await cancelQuote(
      req.user.id,
      getId(req),
      reason
    );

    res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Quotation cancelled successfully."
      )
    );
  })
);

export default router;