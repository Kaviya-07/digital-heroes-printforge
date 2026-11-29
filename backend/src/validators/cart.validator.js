
import { z } from "zod";

export const cartItemIdSchema = z.string().uuid();

export const addCartItemSchema = z.object({
  productId: z.string().uuid(),

  materialId: z.string().uuid(),

  designVersionId: z
    .string()
    .uuid()
    .nullable()
    .optional(),

  widthMm: z
    .number()
    .positive()
    .max(10000)
    .multipleOf(0.01),

  heightMm: z
    .number()
    .positive()
    .max(10000)
    .multipleOf(0.01),

  quantity: z
    .number()
    .int()
    .positive()
    .max(100000),

  options: z.array(
    z.object({
      optionId: z.string().uuid(),
      valueId: z.string().uuid(),
    }).strict()
  ).max(50).default([]),

  customerNotes: z
    .string()
    .trim()
    .max(1000)
    .optional(),

}).strict();

export const updateCartItemSchema = z.object({
  quantity: z
    .number()
    .int()
    .positive()
    .max(100000)
    .optional(),

  customerNotes: z
    .string()
    .trim()
    .max(1000)
    .optional(),

}).strict().refine(
  data => Object.keys(data).length > 0,
  {
    message: "At least one field is required",
  }
);
