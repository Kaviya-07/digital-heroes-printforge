
import {
  getProductConfiguration,
  getActivePricingRule,
} from "../repositories/product.repository.js";

import { calculatePricing } from "../utils/pricingCalculator.js";
import ApiError from "../utils/ApiError.js";

export const calculateProductPrice = async (
  input
) => {
  const {
    productId,
    materialId,
    widthMm,
    heightMm,
    quantity,
    options,
  } = input;

  const product =
    await getProductConfiguration(productId);

  // ========================================
  // QUANTITY VALIDATION
  // ========================================

  if (
    quantity < product.minimum_quantity ||
    quantity > product.maximum_quantity
  ) {
    throw new ApiError(
      400,
      `Quantity must be between ` +
      `${product.minimum_quantity} and ` +
      `${product.maximum_quantity}`
    );
  }

  // ========================================
  // DIMENSION VALIDATION
  // ========================================

  const dimensions = Array.isArray(
    product.product_dimensions
  )
    ? product.product_dimensions[0]
    : product.product_dimensions;

  if (!dimensions) {
    throw new ApiError(
      409,
      "Product dimensions are not configured"
    );
  }

  if (
    widthMm < dimensions.min_width_mm ||
    widthMm > dimensions.max_width_mm
  ) {
    throw new ApiError(
      400,
      `Width must be between ` +
      `${dimensions.min_width_mm} and ` +
      `${dimensions.max_width_mm} mm`
    );
  }

  if (
    heightMm < dimensions.min_height_mm ||
    heightMm > dimensions.max_height_mm
  ) {
    throw new ApiError(
      400,
      `Height must be between ` +
      `${dimensions.min_height_mm} and ` +
      `${dimensions.max_height_mm} mm`
    );
  }

  if (
    !dimensions.allow_custom_dimensions &&
    (
      widthMm !== Number(
        dimensions.default_width_mm
      ) ||
      heightMm !== Number(
        dimensions.default_height_mm
      )
    )
  ) {
    throw new ApiError(
      400,
      "Custom dimensions are not allowed"
    );
  }

  // ========================================
  // MATERIAL VALIDATION
  // ========================================

  const material =
    product.product_materials.find(
      (item) => item.material_id === materialId
    );

  if (!material) {
    throw new ApiError(
      400,
      "Selected material is not available"
    );
  }

  // ========================================
  // PRODUCT OPTION VALIDATION
  // ========================================

  const selectedOptions = [];

  const selectedOptionIds = new Set();

  for (const selection of options) {
    if (
      selectedOptionIds.has(selection.optionId)
    ) {
      throw new ApiError(
        400,
        "Duplicate product option"
      );
    }

    selectedOptionIds.add(selection.optionId);

    const option =
      product.product_options.find(
        (item) =>
          item.id === selection.optionId
      );

    if (!option) {
      throw new ApiError(
        400,
        "Invalid product option"
      );
    }

    if (
      !["select", "radio"].includes(
        option.input_type
      )
    ) {
      throw new ApiError(
        400,
        "Unsupported option input type"
      );
    }

    const optionValue =
      option.product_option_values.find(
        (item) =>
          item.id === selection.valueId
      );

    if (!optionValue) {
      throw new ApiError(
        400,
        `Invalid value for ${option.name}`
      );
    }

    selectedOptions.push({
      ...optionValue,
      optionId: option.id,
      optionName: option.name,
    });
  }

  // ========================================
  // REQUIRED OPTIONS
  // ========================================

  for (const option of product.product_options) {
    if (
      option.is_required &&
      !selectedOptionIds.has(option.id)
    ) {
      throw new ApiError(
        400,
        `${option.name} is required`
      );
    }
  }

  // ========================================
  // ACTIVE PRICING RULE
  // ========================================

  const rule = await getActivePricingRule(
    productId
  );

  // ========================================
  // CALCULATE FINAL PRICE
  // ========================================

  const pricing = calculatePricing({
    rule,
    material,
    selectedOptions,
    widthMm,
    heightMm,
    quantity,
  });

  return {
    product: {
      id: product.id,
      name: product.name,
      productCode: product.product_code,
    },

    material: {
      id: material.material_id,
      name: material.materials.name,
    },

    selectedOptions: selectedOptions.map(
      (item) => ({
        optionId: item.optionId,
        optionName: item.optionName,
        valueId: item.id,
        value: item.label,
      })
    ),

    pricingRuleId: rule.id,

    pricing,

    calculatedAt: new Date().toISOString(),
  };
};
