import { z } from "zod";

export const resourceIdSchema = z.string().uuid();

export const fieldMappingSchema = z
  .record(
    z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/),
    z.string().trim().min(1).max(100)
  )
  .refine(
    value => Object.keys(value).length <= 50,
    "Maximum 50 mapped fields are allowed"
  );

export const csvUploadSchema = z.object({
  fieldMapping: z.string().max(20000).optional(),
}).strict();

export const rowQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  status: z.enum(["valid", "invalid", "pending"]).optional(),
}).strict();
