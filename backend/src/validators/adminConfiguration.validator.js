import { z } from "zod";

const uuid = z.string().uuid();

const money = z.number()
  .min(0)
  .max(100000);

const multiplier = z.number()
  .positive()
  .max(100);

const dimension = z.number()
  .positive()
  .max(10000);

const identifier = z.string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9_-]+$/);

export const materialSchema = z.object({
  name: z.string().trim().min(2).max(150),

  code: identifier,

  description: z.string().max(5000).default(""),

  thickness_mm: z.number()
    .positive()
    .max(1000)
    .nullable()
    .optional(),

  is_active: z.boolean().default(true),
}).strict();

export const productMaterialSchema = z.object({
  product_id: uuid,

  material_id: uuid,

  price_multiplier: multiplier,

  additional_unit_price: money,

  is_default: z.boolean().default(false),

  is_active: z.boolean().default(true),
}).strict().refine(
  (data) => !data.is_default || data.is_active,
  {
    message: "A default material must be active.",
    path: ["is_default"],
  }
);

export const productDimensionSchema = z.object({
  product_id: uuid,

  min_width_mm: dimension,

  max_width_mm: dimension,

  min_height_mm: dimension,

  max_height_mm: dimension,

  default_width_mm: dimension,

  default_height_mm: dimension,

  allow_custom_dimensions: z.boolean().default(true),
}).strict().superRefine((data, context) => {
  if (data.min_width_mm > data.max_width_mm) {
    context.addIssue({
      code: "custom",
      path: ["max_width_mm"],
      message: "Maximum width cannot be below minimum width.",
    });
  }

  if (data.min_height_mm > data.max_height_mm) {
    context.addIssue({
      code: "custom",
      path: ["max_height_mm"],
      message: "Maximum height cannot be below minimum height.",
    });
  }

  if (
    data.default_width_mm < data.min_width_mm ||
    data.default_width_mm > data.max_width_mm
  ) {
    context.addIssue({
      code: "custom",
      path: ["default_width_mm"],
      message: "Default width must be within the allowed range.",
    });
  }

  if (
    data.default_height_mm < data.min_height_mm ||
    data.default_height_mm > data.max_height_mm
  ) {
    context.addIssue({
      code: "custom",
      path: ["default_height_mm"],
      message: "Default height must be within the allowed range.",
    });
  }
});

export const productOptionSchema = z.object({
  product_id: uuid,

  name: z.string().trim().min(2).max(150),

  option_key: identifier,

  input_type: z.enum([
    "select",
    "radio",
  ]),

  is_required: z.boolean().default(true),

  validation_rules: z.record(
    z.string(),
    z.unknown()
  ).optional(),

  sort_order: z.number().int().min(0).default(0),

  is_active: z.boolean().default(true),
}).strict();

export const productOptionValueSchema = z.object({
  option_id: uuid,

  label: z.string().trim().min(1).max(150),

  value: z.string().trim().min(1).max(150),

  additional_unit_price: money,

  price_multiplier: multiplier,

  is_default: z.boolean().default(false),

  sort_order: z.number().int().min(0).default(0),

  is_active: z.boolean().default(true),
}).strict().refine(
  (data) => !data.is_default || data.is_active,
  {
    message: "A default option value must be active.",
    path: ["is_default"],
  }
);