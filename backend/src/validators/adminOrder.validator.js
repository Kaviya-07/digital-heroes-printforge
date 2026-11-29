import { z } from "zod";

const orderStatuses = [
  "",
  "order",
  "artwork",
  "proof",
  "production",
  "completed",
  "cancelled",
];

const paymentStatuses = [
  "",
  "pending",
  "processing",
  "paid",
  "failed",
  "partially_refunded",
  "refunded",
  "cancelled",
];

const dateFilter = z.union([
  z.literal(""),
  z.string().date(),
]).default("");

export const adminOrderIdSchema =
  z.string().uuid();

export const adminOrderQuerySchema = z.object({
  search: z.string().trim().max(100).default(""),

  status: z.enum(orderStatuses).default(""),

  paymentStatus:
    z.enum(paymentStatuses).default(""),

  dateFrom: dateFilter,

  dateTo: dateFilter,

  page: z.coerce.number()
    .int().min(1).max(100000).default(1),

  limit: z.coerce.number()
    .int().min(1).max(100).default(20),
}).refine(
  (data) =>
    !data.dateFrom ||
    !data.dateTo ||
    data.dateFrom <= data.dateTo,
  {
    message: "Invalid date range.",
    path: ["dateTo"],
  }
);

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "artwork",
    "production",
    "completed",
    "cancelled",
  ]),

  notes: z.string()
    .trim()
    .max(1000)
    .default(""),
}).strict().refine(
  (data) =>
    data.status !== "cancelled" ||
    data.notes.length > 0,
  {
    message: "Cancellation reason is required.",
    path: ["notes"],
  }
);

export const updateOrderNotesSchema = z.object({
  notes: z.string().max(5000),
}).strict();