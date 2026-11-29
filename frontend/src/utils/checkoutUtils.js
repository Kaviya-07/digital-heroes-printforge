export function getErrorMessage(
  error,
  fallback = "Something went wrong."
) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export function normalizeCart(result) {
  const source = result?.cart || result || {};

  const items =
    result?.items || source.items || [];

  const totals =
    result?.summary ||
    result?.totals ||
    source.summary ||
    result ||
    {};

  return {
    id:
      result?.cartId ||
      source.id ||
      null,

    currency:
      totals.currency ||
      source.currency ||
      "GBP",

    items,

    canCheckout:
      result?.canCheckout ??
      (
        items.length > 0 &&
        items.every(
          (item) =>
            item.design_version_id ||
            item.designVersionId
        )
      ),

    summary: {
      subtotal: Number(
        totals.subtotal || 0
      ),

      discountAmount: Number(
        totals.discountAmount ??
        totals.discount_amount ??
        0
      ),

      setupAmount: Number(
        totals.setupAmount ??
        totals.setup_amount ??
        totals.setupFee ??
        0
      ),

      minimumOrderAdjustment: Number(
        totals.minimumOrderAdjustment ??
        totals.minimum_order_adjustment ??
        0
      ),

      shippingAmount: Number(
        totals.shippingAmount ??
        totals.shipping_amount ??
        0
      ),

      taxAmount: Number(
        totals.taxAmount ??
        totals.tax_amount ??
        0
      ),

      totalAmount: Number(
        totals.totalAmount ??
        totals.total_amount ??
        0
      ),
    },
  };
}

export function emptyAddress() {
  return {
    recipientName: "",
    companyName: "",
    email: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "GB",
  };
}

export function validateAddress(address) {
  const errors = {};

  const requiredFields = {
    recipientName: "Full name",
    email: "Email address",
    phone: "Phone number",
    addressLine1: "Street address",
    city: "City",
    postalCode: "Postcode",
  };

  Object.entries(requiredFields).forEach(
    ([key, label]) => {
      if (!String(address[key] || "").trim()) {
        errors[key] = `${label} is required.`;
      }
    }
  );

  if (
    address.email &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      address.email
    )
  ) {
    errors.email = "Enter a valid email address.";
  }

  if (
    address.phone &&
    !/^[+\d\s()-]{7,20}$/.test(
      address.phone
    )
  ) {
    errors.phone = "Enter a valid phone number.";
  }

  if (
    address.postalCode &&
    !/^(GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i.test(
      address.postalCode.trim()
    )
  ) {
    errors.postalCode =
      "Enter a valid UK postcode format.";
  }

  return errors;
}

export function cleanAddress(address) {
  return Object.fromEntries(
    Object.entries(address).map(
      ([key, value]) => [
        key,
        typeof value === "string"
          ? value.trim()
          : value,
      ]
    )
  );
}

export function normalizeQuote(result) {
  return result?.quote || result;
}

export function normalizeOrder(result) {
  return result?.order || result;
}

export function normalizePaymentStatus(result) {
  return (
    result?.order?.payment_status ||
    result?.paymentStatus ||
    result?.payment_status ||
    result?.payment?.status ||
    "pending"
  );
}