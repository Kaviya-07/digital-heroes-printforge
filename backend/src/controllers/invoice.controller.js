
import {
  retrieveInvoice,
  downloadInvoice,
} from "../services/invoice.service.js";

import {
  orderIdSchema,
} from "../validators/checkout.validator.js";

import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const getOrderId = req => {
  const result = orderIdSchema.safeParse(
    req.params.orderId
  );

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid order ID"
    );
  }

  return result.data;
};

export const getInvoice = asyncHandler(
  async (req, res) => {
    const { invoice } = await retrieveInvoice(
      req.user.id,
      getOrderId(req)
    );

    const data = {
      id: invoice.id,
      invoiceNumber: invoice.invoice_number,
      status: invoice.status,
      currency: invoice.currency,
      netAmount: invoice.net_amount,
      taxAmount: invoice.tax_amount,
      totalAmount: invoice.total_amount,
      issuedAt: invoice.issued_at,
      paidAt: invoice.paid_at,
    };

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Invoice retrieved successfully"
      )
    );
  }
);

export const getInvoiceDownload = asyncHandler(
  async (req, res) => {
    const data = await downloadInvoice(
      req.user.id,
      getOrderId(req)
    );

    return res.status(200).json(
      new ApiResponse(
        200,
        data,
        "Invoice download URL generated"
      )
    );
  }
);
