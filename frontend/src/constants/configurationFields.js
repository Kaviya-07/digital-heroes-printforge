function textField(name, label) {
  return {
    name,
    label,
    type: "text",
    required: true,
    maxLength: 150,
  };
}

function numberField(
  name,
  label,
  min = 0,
  step = 1,
  max
) {
  return {
    name,
    label,
    type: "number",
    min,
    step,
    max,
    required: true,
  };
}

function checkboxField(name, label) {
  return {
    name,
    label,
    type: "checkbox",
  };
}

function selectField(name, label, records) {
  return {
    name,
    label,
    type: "select",
    required: true,
    options: records.map((record) => ({
      value: record.id,
      label: record.name,
    })),
  };
}

const activeField = checkboxField(
  "is_active",
  "Active"
);

const defaultField = checkboxField(
  "is_default",
  "Default selection"
);

const multiplierField = numberField(
  "price_multiplier",
  "Price multiplier",
  0.0001,
  0.0001,
  100
);

const additionalPriceField = numberField(
  "additional_unit_price",
  "Additional price per unit (£)",
  0,
  0.0001,
  100000
);

export const materialFields = [
  textField("name", "Material name"),

  {
    ...textField("code", "Material code"),
    maxLength: 100,
    pattern: "[a-zA-Z0-9_-]+",
  },

  {
    name: "description",
    label: "Description",
    type: "textarea",
    fullWidth: true,
    maxLength: 5000,
  },

  activeField,
];

export const materialDefaults = {
  name: "",
  code: "",
  description: "",
  is_active: true,
};

export function getProductMaterialFields(materials) {
  return [
    selectField(
      "material_id",
      "Material",
      materials
    ),

    multiplierField,

    additionalPriceField,

    defaultField,

    activeField,
  ];
}

export const productMaterialDefaults = {
  material_id: "",
  price_multiplier: 1,
  additional_unit_price: 0,
  is_default: false,
  is_active: true,
};

export const dimensionFields = [
  numberField(
    "min_width_mm",
    "Minimum width (mm)",
    0.01,
    0.01,
    10000
  ),

  numberField(
    "max_width_mm",
    "Maximum width (mm)",
    0.01,
    0.01,
    10000
  ),

  numberField(
    "min_height_mm",
    "Minimum height (mm)",
    0.01,
    0.01,
    10000
  ),

  numberField(
    "max_height_mm",
    "Maximum height (mm)",
    0.01,
    0.01,
    10000
  ),

  numberField(
    "default_width_mm",
    "Default width (mm)",
    0.01,
    0.01,
    10000
  ),

  numberField(
    "default_height_mm",
    "Default height (mm)",
    0.01,
    0.01,
    10000
  ),

  checkboxField(
    "allow_custom_dimensions",
    "Allow custom dimensions"
  ),
];

export const dimensionDefaults = {
  min_width_mm: 10,
  max_width_mm: 500,
  min_height_mm: 10,
  max_height_mm: 500,
  default_width_mm: 50,
  default_height_mm: 50,
  allow_custom_dimensions: true,
};

export const optionFields = [
  textField("name", "Option name"),

  {
    ...textField("option_key", "Option key"),
    maxLength: 100,
    pattern: "[a-zA-Z0-9_-]+",
  },

  {
    name: "input_type",
    label: "Input type",
    type: "select",
    required: true,
    options: [
      {
        value: "select",
        label: "Dropdown",
      },
      {
        value: "radio",
        label: "Radio buttons",
      },
    ],
  },

  numberField(
    "sort_order",
    "Display order"
  ),

  checkboxField(
    "is_required",
    "Required option"
  ),

  activeField,
];

export const optionDefaults = {
  name: "",
  option_key: "",
  input_type: "select",
  sort_order: 0,
  is_required: true,
  is_active: true,
};

export const optionValueFields = [
  textField("label", "Display label"),

  textField("value", "Internal value"),

  additionalPriceField,

  multiplierField,

  numberField(
    "sort_order",
    "Display order"
  ),

  defaultField,

  activeField,
];

export const optionValueDefaults = {
  label: "",
  value: "",
  additional_unit_price: 0,
  price_multiplier: 1,
  sort_order: 0,
  is_default: false,
  is_active: true,
};