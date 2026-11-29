import { z } from "zod";

export const idSchema = z.string().uuid();
const date = z.union([z.literal(""), z.string().date()]).default("");
export const variableQuerySchema = z.object({
  search: z.string().trim().max(100).default(""), status: z.string().max(30).default(""),
  productId: z.union([z.literal(""), z.string().uuid()]).default(""), orderItemId: z.union([z.literal(""), z.string().uuid()]).default(""), dateFrom: date, dateTo: date,
  page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(20),
}).strict().refine(data => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo, { message: "Invalid date range", path: ["dateTo"] });
export const rowsQuerySchema = z.object({ page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(25), status: z.enum(["", "valid", "invalid", "pending"]).default("") }).strict();
