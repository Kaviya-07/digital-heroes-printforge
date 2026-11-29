import {
  supabaseAdmin,
} from "../config/supabase.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

import {
  addressIdSchema,
} from "../validators/address.validator.js";

function addressId(req) {
  const result = addressIdSchema.safeParse(
    req.params.id
  );

  if (!result.success) {
    throw new ApiError(400, "Invalid address ID.");
  }

  return result.data;
}

function mapAddress(payload) {
  return {
    address_type: payload.addressType,
    recipient_name: payload.recipientName,
    company_name: payload.companyName || null,
    phone: payload.phone || null,
    address_line_1: payload.addressLine1,
    address_line_2: payload.addressLine2 || null,
    city: payload.city,
    state: payload.state || null,
    postal_code: payload.postalCode.toUpperCase(),
    country: payload.country,
  };
}

export const listAddresses = asyncHandler(
  async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("addresses")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      throw new ApiError(
        500,
        "Unable to retrieve addresses."
      );
    }

    res.status(200).json(
      new ApiResponse(200, {
        addresses: data,
      })
    );
  }
);

export const addAddress = asyncHandler(
  async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("addresses")
      .insert({
        ...mapAddress(req.validatedBody),
        user_id: req.user.id,
        is_default: false,
      })
      .select()
      .single();

    if (error) {
      throw new ApiError(
        500,
        "Unable to create address."
      );
    }

    res.status(201).json(
      new ApiResponse(
        201,
        data,
        "Address created."
      )
    );
  }
);

export const editAddress = asyncHandler(
  async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("addresses")
      .update({
        ...mapAddress(req.validatedBody),
        is_default: false,
      })
      .eq("id", addressId(req))
      .eq("user_id", req.user.id)
      .select()
      .maybeSingle();

    if (error) {
      throw new ApiError(
        500,
        "Unable to update address."
      );
    }

    if (!data) {
      throw new ApiError(
        404,
        "Address not found."
      );
    }

    res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Address updated."
      )
    );
  }
);

export const removeAddress = asyncHandler(
  async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("addresses")
      .delete()
      .eq("id", addressId(req))
      .eq("user_id", req.user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      throw new ApiError(
        500,
        "Unable to delete address."
      );
    }

    if (!data) {
      throw new ApiError(
        404,
        "Address not found."
      );
    }

    res.status(200).json(
      new ApiResponse(
        200,
        { id: data.id },
        "Address deleted."
      )
    );
  }
);