const commonFields = [
  {
    name: "name",
    label: "Name",
    type: "text",
    required: true,
    maxLength: 150,
  },
  {
    name: "slug",
    label: "URL slug",
    type: "text",
    required: true,
    maxLength: 100,
    pattern: "[a-z0-9]+(-[a-z0-9]+)*",
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    fullWidth: true,
    maxLength: 5000,
  },
  {
    name: "is_active",
    label: "Active",
    type: "checkbox",
  },
];

export const divisionFields = [
  ...commonFields,
  {
    name: "sort_order",
    label: "Display order",
    type: "number",
    min: 0,
    required: true,
  },
];

export const divisionDefaults = {
  name: "",
  slug: "",
  description: "",
  is_active: true,
  sort_order: 0,
};

export function getCategoryFields(divisions) {
  return [
    {
      name: "division_id",
      label: "Division",
      type: "select",
      required: true,
      options: divisions.map((division) => ({
        value: division.id,
        label: division.name,
      })),
    },
    ...commonFields,
    {
      name: "sort_order",
      label: "Display order",
      type: "number",
      min: 0,
      required: true,
    },
  ];
}

export const categoryDefaults = {
  ...divisionDefaults,
  division_id: "",
};

export function getProductFields(categories) {
  return [
    {
      name: "category_id",
      label: "Category",
      type: "select",
      required: true,
      options: categories.map((category) => ({
        value: category.id,
        label: category.name,
      })),
    },

    ...commonFields,

    {
      name: "product_code",
      label: "Product code",
      type: "text",
      required: true,
      maxLength: 50,
    },
    {
      name: "short_description",
      label: "Short description",
      type: "textarea",
      fullWidth: true,
      maxLength: 500,
    },
    {
      name: "minimum_quantity",
      label: "Minimum quantity",
      type: "number",
      min: 1,
      required: true,
    },
    {
      name: "maximum_quantity",
      label: "Maximum quantity",
      type: "number",
      min: 1,
      required: true,
    },
    {
      name: "production_days",
      label: "Production days",
      type: "number",
      min: 1,
      max: 365,
      required: true,
    },
    {
      name: "print_dpi",
      label: "Print resolution (DPI)",
      type: "number",
      min: 72,
      max: 1200,
      required: true,
    },
    {
      name: "bleed_mm",
      label: "Bleed (mm)",
      type: "number",
      min: 0,
      max: 20,
      step: 0.1,
      required: true,
    },
    {
      name: "safe_margin_mm",
      label: "Safe margin (mm)",
      type: "number",
      min: 0,
      max: 20,
      step: 0.1,
      required: true,
    },
    {
      name: "supports_custom_design",
      label: "Supports custom design",
      type: "checkbox",
    },
    {
      name: "supports_artwork_upload",
      label: "Supports artwork upload",
      type: "checkbox",
    },
    {
      name: "supports_variable_data",
      label: "Supports variable data",
      type: "checkbox",
    },
    {
      name: "requires_proof",
      label: "Requires proof approval",
      type: "checkbox",
    },
    {
      name: "is_featured",
      label: "Featured product",
      type: "checkbox",
    },
  ];
}

export const productDefaults = {
  name: "",
  slug: "",
  description: "",
  short_description: "",
  category_id: "",
  product_code: "",
  minimum_quantity: 1,
  maximum_quantity: 10000,
  production_days: 5,
  print_dpi: 300,
  bleed_mm: 3,
  safe_margin_mm: 3,
  supports_custom_design: true,
  supports_artwork_upload: true,
  supports_variable_data: false,
  requires_proof: true,
  is_featured: false,
  is_active: false,
};

export function generateSlug(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}