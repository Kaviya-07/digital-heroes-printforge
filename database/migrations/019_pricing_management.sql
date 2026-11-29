BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS
idx_pricing_single_active_rule
ON public.pricing_rules(product_id)
WHERE is_active = true;

CREATE UNIQUE INDEX IF NOT EXISTS
idx_volume_discount_unique_quantity
ON public.volume_discounts(
    pricing_rule_id,
    minimum_quantity
);

CREATE INDEX IF NOT EXISTS
idx_pricing_rules_product
ON public.pricing_rules(product_id);

CREATE INDEX IF NOT EXISTS
idx_volume_discounts_rule
ON public.volume_discounts(pricing_rule_id);

CREATE INDEX IF NOT EXISTS
idx_tax_rates_country
ON public.tax_rates(country_code);

ALTER TABLE public.pricing_rules
ADD CONSTRAINT pricing_valid_effective_dates
CHECK (
    effective_to IS NULL
    OR effective_to >= effective_from
);

ALTER TABLE public.tax_rates
ADD CONSTRAINT tax_valid_effective_dates
CHECK (
    effective_to IS NULL
    OR effective_to >= effective_from
);

ALTER TABLE public.volume_discounts
ADD CONSTRAINT volume_discount_valid_percentage
CHECK (
    discount_percentage >= 0
    AND discount_percentage <= 100
);

COMMIT;