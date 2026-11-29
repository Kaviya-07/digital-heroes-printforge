import { z } from "zod";

const slug = z.string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const commonFields = {
  name: z.string().trim().min(2).max(150),
  slug,
  description: z.string().max(5000).default(""),
  is_active: z.boolean().default(true),
};

export const divisionSchema = z.object({
  ...commonFields,
  sort_order: z.number().int().min(0).default(0),
}).strict();

export const categorySchema = z.object({
  ...commonFields,
  division_id: z.string().uuid(),
  sort_order: z.number().int().min(0).default(0),
}).strict();

export const productSchema = z.object({
  ...commonFields,
  category_id: z.string().uuid(),
  product_code: z.string().trim().min(2).max(50),
  short_description: z.string().max(500).default(""),
  minimum_quantity: z.number().int().min(1),
  maximum_quantity: z.number().int().min(1),
  supports_custom_design: z.boolean().default(true),
  supports_artwork_upload: z.boolean().default(true),
  supports_variable_data: z.boolean().default(false),
  requires_proof: z.boolean().default(true),
  production_days: z.number().int().min(1).max(365),
  bleed_mm: z.number().min(0).max(20),
  safe_margin_mm: z.number().min(0).max(20),
  print_dpi: z.number().int().min(72).max(1200),
  is_featured: z.boolean().default(false),
}).strict().refine(
  (data) =>
    data.maximum_quantity >= data.minimum_quantity,
  {
    message: "Maximum quantity must be greater than or equal to minimum quantity.",
    path: ["maximum_quantity"],
  }
);

export const catalogueIdSchema = z.string().uuid();