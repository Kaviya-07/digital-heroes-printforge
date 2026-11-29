CREATE INDEX IF NOT EXISTS idx_categories_division
ON public.categories(division_id);

CREATE INDEX IF NOT EXISTS idx_products_category
ON public.products(category_id);

CREATE INDEX IF NOT EXISTS idx_products_active
ON public.products(is_active);

CREATE INDEX IF NOT EXISTS idx_divisions_active
ON public.divisions(is_active);