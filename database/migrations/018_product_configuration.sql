CREATE INDEX IF NOT EXISTS idx_product_materials_product
ON public.product_materials(product_id);

CREATE INDEX IF NOT EXISTS idx_product_options_product
ON public.product_options(product_id);

CREATE INDEX IF NOT EXISTS idx_product_option_values_option
ON public.product_option_values(option_id);

-- Only one active default material per product.

CREATE UNIQUE INDEX IF NOT EXISTS
idx_product_material_single_default
ON public.product_materials(product_id)
WHERE is_default = true AND is_active = true;

-- Only one active default value per option.

CREATE UNIQUE INDEX IF NOT EXISTS
idx_product_option_single_default
ON public.product_option_values(option_id)
WHERE is_default = true AND is_active = true;

-- Prevent duplicate option keys within a product.

CREATE UNIQUE INDEX IF NOT EXISTS
idx_product_option_unique_key
ON public.product_options(product_id, option_key);

-- Prevent duplicate material assignments.

CREATE UNIQUE INDEX IF NOT EXISTS
idx_product_material_unique_assignment
ON public.product_materials(product_id, material_id);

-- Prevent duplicate values within an option.

CREATE UNIQUE INDEX IF NOT EXISTS
idx_product_option_unique_value
ON public.product_option_values(option_id, value);