
import { z } from "zod";

export const productQuerySchema = z.object({
  division: z.string().trim().max(100).optional(),

  category: z.string().trim().max(100).optional(),

  search: z
    .string()
    .trim()
    .max(100)
    .regex(/^[\p{L}\p{N}\s-]*$/u)
    .optional(),

  featured: z
    .enum(["true", "false"])
    .optional(),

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
    .default(12),
}).strict();

export const productSlugSchema = z
  .string()
  .min(1)
  .max(150)
  .regex(/^[a-z0-9-]+$/);
