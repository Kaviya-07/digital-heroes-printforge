function numberField(
  name,
  label,
  min = 0,
  max = 1000000,
  step = 0.01
) {
  return {
    name,
    label,
    type: "number",
    min,
    max,
    step,
    required: true,
  };
}

const activeField = {
  name: "is_active",
  label: "Active",
  type: "checkbox",
};

const effectiveDateFields = [
  {
    name: "effective_from",
    label: "Effective from",
    type: "date",
    required: true,
  },
  {
    name: "effective_to",
    label: "Effective until (optional)",
    type: "date",
    required: false,
  },
];

export const taxRateFields = [
  {
    name: "name",
    label: "Tax name",
    type: "text",
    required: true,
    maxLength: 150,
  },
  {
    name: "country_code",
    label: "Country",
    type: "select",
    required: true,
    options: [
      {
        value: "GB",
        label: "United Kingdom",
      },
    ],
  },

  numberField(
    "rate_percentage",
    "VAT percentage",
    0,
    100
  ),

  ...effectiveDateFields,

  activeField,
];

export function getTaxRateDefaults() {
  return {
    name: "",
    country_code: "GB",
    rate_percentage: 20,
    effective_from: new Date()
      .toISOString()
      .slice(0, 10),
    effective_to: "",
    is_active: true,
  };
}

export function getPricingRuleFields(taxRates) {
  return [
    {
      name: "pricing_type",
      label: "Pricing type",
      type: "select",
      required: true,
      options: [
        {
          value: "fixed",
          label: "Fixed pricing",
        },
        {
          value: "area",
          label: "Area based",
        },
        {
          value: "perimeter",
          label: "Perimeter based",
        },
      ],
    },

    {
      name: "currency",
      label: "Currency",
      type: "select",
      required: true,
      options: [
        {
          value: "GBP",
          label: "GBP (£)",
        },
      ],
    },

    {
      name: "tax_rate_id",
      label: "VAT rate",
      type: "select",
      required: true,
      options: taxRates.map((tax) => ({
        value: tax.id,
        label: `${tax.name} (${tax.rate_percentage}%)`,
      })),
    },

    numberField(
      "base_unit_price",
      "Base unit price (£)",
      0,
      1000000,
      0.0001
    ),

    numberField(
      "price_per_square_cm",
      "Price per cm² (£)",
      0,
      1000000,
      0.0001
    ),

    numberField(
      "price_per_linear_cm",
      "Price per linear cm (£)",
      0,
      1000000,
      0.0001
    ),

    numberField(
      "setup_fee",
      "Setup fee (£)"
    ),

    numberField(
      "minimum_order_price",
      "Minimum order value (£)"
    ),

    ...effectiveDateFields,

    activeField,
  ];
}

export function getPricingRuleDefaults() {
  return {
    pricing_type: "fixed",
    currency: "GBP",
    tax_rate_id: "",
    base_unit_price: 1,
    price_per_square_cm: 0,
    price_per_linear_cm: 0,
    setup_fee: 0,
    minimum_order_price: 0,
    effective_from: new Date()
      .toISOString()
      .slice(0, 10),
    effective_to: "",
    is_active: false,
  };
}

export const volumeDiscountFields = [
  numberField(
    "minimum_quantity",
    "Minimum quantity",
    1,
    100000,
    1
  ),

  numberField(
    "discount_percentage",
    "Discount percentage",
    0,
    100
  ),

  activeField,
];

export const volumeDiscountDefaults = {
  minimum_quantity: 50,
  discount_percentage: 5,
  is_active: true,
};