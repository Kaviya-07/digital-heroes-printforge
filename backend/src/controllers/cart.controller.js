
import {
  retrieveCart,
  addProductToCart,
  editCartItem,
  deleteCartItem,
  clearCustomerCart,
} from "../services/cart.service.js";

import {
  cartItemIdSchema,
} from "../validators/cart.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const getItemId = req => {
  const result = cartItemIdSchema.safeParse(
    req.params.id
  );

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid cart item ID"
    );
  }

  return result.data;
};

// GET CART

export const getCart = asyncHandler(
  async (req, res) => {
    const data = await retrieveCart(
      req.user.id
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Cart retrieved successfully"
      )
    );
  }
);

// ADD ITEM

export const addItem = asyncHandler(
  async (req, res) => {
    const data = await addProductToCart(
      req.user.id,
      req.validatedBody
    );

    return res.status(201).json(
      new ApiResponse(
        201,
        data,
        "Product added to cart"
      )
    );
  }
);

// UPDATE ITEM

export const updateItem = asyncHandler(
  async (req, res) => {
    const data = await editCartItem(
      req.user.id,
      getItemId(req),
      req.validatedBody
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Cart item updated successfully"
      )
    );
  }
);

// REMOVE ITEM

export const removeItem = asyncHandler(
  async (req, res) => {
    const data = await deleteCartItem(
      req.user.id,
      getItemId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Product removed from cart"
      )
    );
  }
);

// CLEAR CART

export const clearCart = asyncHandler(
  async (req, res) => {
    const data = await clearCustomerCart(
      req.user.id
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Cart cleared successfully"
      )
    );
  }
);
