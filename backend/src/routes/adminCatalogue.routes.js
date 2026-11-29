import { Router } from "express";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

import {
  authorize,
} from "../middleware/role.middleware.js";

import validate from
  "../middleware/validate.middleware.js";

import {
  createCatalogueController,
} from "../controllers/adminCatalogue.controller.js";

import {
  divisionSchema,
  categorySchema,
  productSchema,
} from "../validators/adminCatalogue.validator.js";

import {
  materialSchema,
  productMaterialSchema,
  productDimensionSchema,
  productOptionSchema,
  productOptionValueSchema,
} from "../validators/adminConfiguration.validator.js";

import {
  taxRateSchema,
  pricingRuleSchema,
  volumeDiscountSchema,
} from "../validators/adminPricing.validator.js";

const router = Router();

router.use(authenticate);
router.use(authorize("admin"));

const resources = [
  ["divisions", divisionSchema],
  ["categories", categorySchema],
  ["products", productSchema],
  ["materials", materialSchema],
  ["product_materials", productMaterialSchema],
  ["product_dimensions", productDimensionSchema],
  ["product_options", productOptionSchema],
  ["product_option_values", productOptionValueSchema],
  ["tax_rates", taxRateSchema],
  ["pricing_rules", pricingRuleSchema],
  ["volume_discounts", volumeDiscountSchema],
];

for (const [resource, schema] of resources) {
  const controller =
    createCatalogueController(resource);

  router.get(
    `/${resource}`,
    controller.list
  );

  router.post(
    `/${resource}`,
    validate(schema),
    controller.create
  );

  router.put(
    `/${resource}/:id`,
    validate(schema),
    controller.update
  );
}

export default router;