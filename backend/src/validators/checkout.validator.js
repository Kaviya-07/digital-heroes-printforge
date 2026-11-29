
import { z } from "zod";

export const orderIdSchema = z.string().uuid();

export const createQuoteSchema = z.object({
  customerNotes: z
    .string()
    .trim()
    .max(1000)
    .optional(),
}).strict();

export const addressSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(2)
    .max(150),

  companyName: z
    .string()
    .trim()
    .max(150)
    .optional(),

  email: z
    .string()
    .email()
    .max(254),

  phone: z
    .string()
    .trim()
    .min(5)
    .max(30)
    .regex(/^[0-9+\-()\s]+$/),

  addressLine1: z
    .string()
    .trim()
    .min(3)
    .max(200),

  addressLine2: z
    .string()
    .trim()
    .max(200)
    .optional(),

  city: z
    .string()
    .trim()
    .min(2)
    .max(100),

  state: z
    .string()
    .trim()
    .max(100)
    .optional(),

  postalCode: z
    .string()
    .trim()
    .min(2)
    .max(20),

  country: z.literal("GB"),

}).strict();

export const createOrderSchema = z.object({
  quoteId: z.string().uuid(),

  billingAddress: addressSchema,

  shippingAddress: addressSchema.optional(),

  sameAsBilling: z.boolean().default(true),

  customerNotes: z
    .string()
    .trim()
    .max(1000)
    .optional(),

}).strict().superRefine((data, ctx) => {
  if (
    !data.sameAsBilling &&
    !data.shippingAddress
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["shippingAddress"],
      message: "Shipping address is required",
    });
  }
});

export const orderQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .max(10000)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(100)
    .default(10),

  status: z.enum([
    "order",
    "artwork",
    "proof",
    "production",
    "completed",
    "cancelled",
  ]).optional(),

}).strict();
