import { z } from "zod";

const uuid = z.string().uuid();

const date = z.string().date();

const amount = z.number()
  .min(0)
  .max(1000000);

const percentage = z.number()
  .min(0)
  .max(100);

const effectiveTo = z.preprocess(
  (value) => value === "" ? null : value,
  date.nullable()
);

export const taxRateSchema = z.object({
  name: z.string().trim().min(2).max(150),

  country_code: z.literal("GB"),

  rate_percentage: percentage,

  effective_from: date,

  effective_to: effectiveTo,

  is_active: z.boolean(),
}).strict().refine(
  (data) =>
    !data.effective_to ||
    data.effective_to >= data.effective_from,
  {
    message: "End date cannot precede start date.",
    path: ["effective_to"],
  }
);

export const pricingRuleSchema = z.object({
  product_id: uuid,

  tax_rate_id: uuid,

  pricing_type: z.enum([
    "fixed",
    "area",
    "perimeter",
  ]),

  currency: z.literal("GBP"),

  base_unit_price: amount,

  price_per_square_cm: amount,

  price_per_linear_cm: amount,

  setup_fee: amount,

  minimum_order_price: amount,

  effective_from: date,

  effective_to: effectiveTo,

  is_active: z.boolean(),
}).strict().superRefine((data, context) => {
  if (
    data.effective_to &&
    data.effective_to < data.effective_from
  ) {
    context.addIssue({
      code: "custom",
      path: ["effective_to"],
      message: "Invalid effective date range.",
    });
  }

  if (
    data.pricing_type === "area" &&
    data.price_per_square_cm <= 0
  ) {
    context.addIssue({
      code: "custom",
      path: ["price_per_square_cm"],
      message: "Area pricing requires a positive area rate.",
    });
  }

  if (
    data.pricing_type === "perimeter" &&
    data.price_per_linear_cm <= 0
  ) {
    context.addIssue({
      code: "custom",
      path: ["price_per_linear_cm"],
      message: "Perimeter pricing requires a positive linear rate.",
    });
  }

  if (
    data.pricing_type === "fixed" &&
    data.base_unit_price <= 0
  ) {
    context.addIssue({
      code: "custom",
      path: ["base_unit_price"],
      message: "Fixed pricing requires a positive unit price.",
    });
  }
});

export const volumeDiscountSchema = z.object({
  pricing_rule_id: uuid,

  minimum_quantity: z.number()
    .int()
    .min(1)
    .max(100000),

  discount_percentage: percentage,

  is_active: z.boolean(),
}).strict();