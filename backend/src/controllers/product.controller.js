
import {
  getDivisions,
  getCategories,
  getProducts,
  getProductConfiguration,
  getActivePricingRule,
} from "../repositories/product.repository.js";

import {
  productQuerySchema,
  productSlugSchema,
} from "../validators/product.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

export const listDivisions = asyncHandler(
  async (req, res) => {
    const data = await getDivisions();

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Divisions retrieved successfully"
      )
    );
  }
);

export const listCategories = asyncHandler(
  async (req, res) => {
    const division = req.query.division;

    if (
      division !== undefined &&
      !productSlugSchema.safeParse(division).success
    ) {
      throw new ApiError(
        400,
        "Invalid division slug"
      );
    }

    const data = await getCategories(division);

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Categories retrieved successfully"
      )
    );
  }
);

export const listProducts = asyncHandler(
  async (req, res) => {
    const result = productQuerySchema.safeParse(
      req.query
    );

    if (!result.success) {
      throw new ApiError(
        400,
        "Invalid product filters",
        result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        }))
      );
    }

    const data = await getProducts(result.data);

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Products retrieved successfully"
      )
    );
  }
);

export const getProductDetails = asyncHandler(
  async (req, res) => {
    const result = productSlugSchema.safeParse(
      req.params.slug
    );

    if (!result.success) {
      throw new ApiError(
        400,
        "Invalid product slug"
      );
    }

    const product =
      await getProductConfiguration(
        result.data,
        "slug"
      );

    const rule = await getActivePricingRule(
      product.id
    );

    const data = {
      ...product,

      pricing: {
        currency: rule.currency,

        pricingType: rule.pricing_type,

        baseUnitPrice: rule.base_unit_price,

        pricePerSquareCm:
          rule.price_per_square_cm,

        pricePerLinearCm:
          rule.price_per_linear_cm,

        setupFee: rule.setup_fee,

        minimumOrderPrice:
          rule.minimum_order_price,

        taxPercentage:
          rule.tax_rates.rate_percentage,

        volumeDiscounts:
          rule.volume_discounts.map(
            (item) => ({
              minimumQuantity:
                item.minimum_quantity,

              discountPercentage:
                item.discount_percentage,
            })
          ),
      },
    };

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Product details retrieved successfully"
      )
    );
  }
);
