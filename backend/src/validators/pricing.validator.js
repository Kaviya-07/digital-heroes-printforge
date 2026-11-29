
import { z } from "zod";

export const calculatePriceSchema = z.object({
  productId: z.string().uuid(),

  materialId: z.string().uuid(),

  widthMm: z
    .number()
    .positive()
    .max(10000),

  heightMm: z
    .number()
    .positive()
    .max(10000),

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

}).strict();
