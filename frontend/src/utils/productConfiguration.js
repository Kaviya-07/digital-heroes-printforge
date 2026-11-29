function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function asObject(value) {
  return Array.isArray(value)
    ? value[0] || null
    : value || null;
}

export function normalizeProductDetails(data) {
  const product = data.product || data;

  const dimensions = asObject(
    data.dimensions ||
    product.dimensions ||
    product.product_dimensions
  );

  const materials = asArray(
    data.materials ||
    product.materials ||
    product.product_materials
  )
    .filter((item) => item.is_active !== false)
    .map((item) => {
      const material = asObject(
        item.materials || item.material || item
      );

      return {
        ...item,
        materialId:
          item.material_id || material.id,
        name: material.name,
        description: material.description,
        thicknessMm: material.thickness_mm,
      };
    });

  const options = asArray(
    data.options ||
    product.options ||
    product.product_options
  )
    .filter((item) => item.is_active !== false)
    .map((option) => ({
      ...option,

      values: asArray(
        option.values ||
        option.product_option_values
      ).filter(
        (value) => value.is_active !== false
      ),
    }));

  const pricing = asObject(
    data.pricing ||
    data.pricingRule ||
    product.pricing
  );

  const discounts = asArray(
    pricing?.volume_discounts ||
    pricing?.volumeDiscounts ||
    pricing?.discounts ||
    data.volumeDiscounts ||
    data.discounts
  )
    .filter((item) => item.is_active !== false)
    .sort(
      (a, b) =>
        Number(a.minimum_quantity) -
        Number(b.minimum_quantity)
    );

  return {
    ...product,
    dimensions,
    materials,
    options,
    pricing,
    discounts,
  };
}

export function createInitialConfiguration(product) {
  const defaultMaterial =
    product.materials.find(
      (item) => item.is_default
    ) || product.materials[0];

  const selectedOptions = product.options
    .map((option) => {
      const defaultValue =
        option.values.find(
          (value) => value.is_default
        ) ||
        (option.is_required
          ? option.values[0]
          : null);

      return defaultValue
        ? {
            optionId: option.id,
            valueId: defaultValue.id,
          }
        : null;
    })
    .filter(Boolean);

  return {
    productId: product.id,

    materialId:
      defaultMaterial?.materialId || "",

    widthMm: Number(
      product.dimensions?.default_width_mm || 50
    ),

    heightMm: Number(
      product.dimensions?.default_height_mm || 50
    ),

    quantity: Number(
      product.minimum_quantity || 1
    ),

    options: selectedOptions,

    designMethod: "editor",
  };
}

export function validateConfiguration(
  product,
  configuration
) {
  const errors = {};

  if (!product || !configuration) {
    return {
      product: "Product configuration is unavailable.",
    };
  }

  const dimensions = product.dimensions;

  const width = Number(configuration.widthMm);
  const height = Number(configuration.heightMm);
  const quantity = Number(configuration.quantity);

  if (
    !product.materials.some(
      (item) =>
        item.materialId === configuration.materialId
    )
  ) {
    errors.materialId = "Select a valid material.";
  }

  if (
    !Number.isFinite(width) ||
    width <= 0 ||
    width < Number(dimensions?.min_width_mm || 1) ||
    width > Number(dimensions?.max_width_mm || 10000)
  ) {
    errors.widthMm = `Width must be between ${
      dimensions?.min_width_mm || 1
    } and ${
      dimensions?.max_width_mm || 10000
    } mm.`;
  }

  if (
    !Number.isFinite(height) ||
    height <= 0 ||
    height < Number(dimensions?.min_height_mm || 1) ||
    height > Number(dimensions?.max_height_mm || 10000)
  ) {
    errors.heightMm = `Height must be between ${
      dimensions?.min_height_mm || 1
    } and ${
      dimensions?.max_height_mm || 10000
    } mm.`;
  }

  if (
    dimensions?.allow_custom_dimensions === false
  ) {
    if (
      width !== Number(dimensions.default_width_mm)
    ) {
      errors.widthMm = "This product has a fixed width.";
    }

    if (
      height !== Number(dimensions.default_height_mm)
    ) {
      errors.heightMm = "This product has a fixed height.";
    }
  }

  if (
    !Number.isInteger(quantity) ||
    quantity < Number(product.minimum_quantity || 1) ||
    quantity > Number(product.maximum_quantity || 10000)
  ) {
    errors.quantity = `Quantity must be a whole number between ${
      product.minimum_quantity || 1
    } and ${
      product.maximum_quantity || 10000
    }.`;
  }

  product.options.forEach((option) => {
    const selected = configuration.options.find(
      (item) => item.optionId === option.id
    );

    if (
      option.is_required &&
      !selected
    ) {
      errors[option.id] = `Select ${option.name}.`;
    }

    if (
      selected &&
      !option.values.some(
        (value) => value.id === selected.valueId
      )
    ) {
      errors[option.id] = `Invalid ${option.name}.`;
    }
  });

  return errors;
}

export function buildPricingPayload(configuration) {
  return {
    productId: configuration.productId,
    materialId: configuration.materialId,

    widthMm: Number(
      Number(configuration.widthMm).toFixed(2)
    ),

    heightMm: Number(
      Number(configuration.heightMm).toFixed(2)
    ),

    quantity: Number(configuration.quantity),

    options: configuration.options.map(
      ({ optionId, valueId }) => ({
        optionId,
        valueId,
      })
    ),
  };
}