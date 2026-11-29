import { z } from "zod";

export const adminProofIdSchema = z.string().uuid();
export const adminProofQuerySchema = z.object({
  search: z.string().trim().max(100).default(""),
  productId: z.string().uuid().optional(),
  status: z.enum(["", "awaiting_artwork", "pending_approval", "changes_requested", "approved", "not_required"]).default(""),
  dateFrom: z.union([z.literal(""), z.string().date()]).default(""),
  dateTo: z.union([z.literal(""), z.string().date()]).default(""),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).strict().refine(data => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo, {
  message: "Invalid date range.", path: ["dateTo"],
});
