
BEGIN;

-- ==========================================
-- 1. PRODUCT DIVISIONS
-- ==========================================

CREATE TABLE public.divisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    image_url TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 2. PRODUCT CATEGORIES
-- ==========================================

CREATE TABLE public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    division_id UUID NOT NULL
        REFERENCES public.divisions(id),
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (division_id, slug)
);

-- ==========================================
-- 3. PRODUCTS
-- ==========================================

CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL
        REFERENCES public.categories(id),

    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    product_code TEXT NOT NULL UNIQUE,
    description TEXT,
    short_description TEXT,
    image_url TEXT,

    minimum_quantity INTEGER NOT NULL DEFAULT 1,
    maximum_quantity INTEGER NOT NULL DEFAULT 10000,

    supports_custom_design BOOLEAN
        NOT NULL DEFAULT TRUE,

    supports_artwork_upload BOOLEAN
        NOT NULL DEFAULT TRUE,

    supports_variable_data BOOLEAN
        NOT NULL DEFAULT FALSE,

    requires_proof BOOLEAN
        NOT NULL DEFAULT TRUE,

    production_days INTEGER NOT NULL DEFAULT 5,

    bleed_mm NUMERIC(8,2) NOT NULL DEFAULT 3,
    safe_margin_mm NUMERIC(8,2) NOT NULL DEFAULT 3,
    print_dpi INTEGER NOT NULL DEFAULT 300,

    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (minimum_quantity > 0),
    CHECK (maximum_quantity >= minimum_quantity),
    CHECK (production_days >= 0),
    CHECK (bleed_mm >= 0),
    CHECK (safe_margin_mm >= 0),
    CHECK (print_dpi > 0)
);

-- ==========================================
-- 4. MATERIALS
-- ==========================================

CREATE TABLE public.materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    description TEXT,
    thickness_mm NUMERIC(8,2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (thickness_mm > 0)
);

-- ==========================================
-- 5. PRODUCT MATERIALS
-- ==========================================

CREATE TABLE public.product_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL
        REFERENCES public.products(id),

    material_id UUID NOT NULL
        REFERENCES public.materials(id),

    price_multiplier NUMERIC(10,4)
        NOT NULL DEFAULT 1,

    additional_unit_price NUMERIC(12,4)
        NOT NULL DEFAULT 0,

    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (product_id, material_id),

    CHECK (price_multiplier > 0),
    CHECK (additional_unit_price >= 0)
);

CREATE UNIQUE INDEX idx_default_product_material
ON public.product_materials(product_id)
WHERE is_default = TRUE AND is_active = TRUE;

-- ==========================================
-- 6. PRODUCT OPTIONS
-- ==========================================

CREATE TABLE public.product_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL
        REFERENCES public.products(id),

    name TEXT NOT NULL,
    option_key TEXT NOT NULL,

    input_type TEXT NOT NULL CHECK (
        input_type IN (
            'select',
            'radio',
            'checkbox',
            'text',
            'number',
            'color'
        )
    ),

    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    validation_rules JSONB NOT NULL DEFAULT '{}',
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (product_id, option_key),

    CHECK (
        jsonb_typeof(validation_rules) = 'object'
    )
);

-- ==========================================
-- 7. PRODUCT OPTION VALUES
-- ==========================================

CREATE TABLE public.product_option_values (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    option_id UUID NOT NULL
        REFERENCES public.product_options(id),

    label TEXT NOT NULL,
    value TEXT NOT NULL,

    additional_unit_price NUMERIC(12,4)
        NOT NULL DEFAULT 0,

    price_multiplier NUMERIC(10,4)
        NOT NULL DEFAULT 1,

    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (option_id, value),

    CHECK (additional_unit_price >= 0),
    CHECK (price_multiplier > 0)
);

CREATE UNIQUE INDEX idx_default_option_value
ON public.product_option_values(option_id)
WHERE is_default = TRUE AND is_active = TRUE;

-- ==========================================
-- 8. PRODUCT DIMENSIONS
-- All measurements stored in millimetres
-- ==========================================

CREATE TABLE public.product_dimensions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL UNIQUE
        REFERENCES public.products(id),

    minimum_width_mm NUMERIC(10,2) NOT NULL,
    maximum_width_mm NUMERIC(10,2) NOT NULL,
    minimum_height_mm NUMERIC(10,2) NOT NULL,
    maximum_height_mm NUMERIC(10,2) NOT NULL,

    default_width_mm NUMERIC(10,2) NOT NULL,
    default_height_mm NUMERIC(10,2) NOT NULL,

    allow_custom_dimensions BOOLEAN
        NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (minimum_width_mm > 0),
    CHECK (minimum_height_mm > 0),

    CHECK (
        maximum_width_mm >= minimum_width_mm
    ),

    CHECK (
        maximum_height_mm >= minimum_height_mm
    ),

    CHECK (
        default_width_mm BETWEEN
        minimum_width_mm AND maximum_width_mm
    ),

    CHECK (
        default_height_mm BETWEEN
        minimum_height_mm AND maximum_height_mm
    )
);

-- ==========================================
-- 9. TAX RATES
-- ==========================================

CREATE TABLE public.tax_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name TEXT NOT NULL,
    country_code CHAR(2) NOT NULL,

    rate_percentage NUMERIC(5,2) NOT NULL,

    effective_from TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    effective_to TIMESTAMPTZ,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (rate_percentage BETWEEN 0 AND 100),

    CHECK (
        effective_to IS NULL
        OR effective_to > effective_from
    )
);

-- ==========================================
-- 10. PRICING RULES
-- ==========================================

CREATE TABLE public.pricing_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL
        REFERENCES public.products(id),

    tax_rate_id UUID NOT NULL
        REFERENCES public.tax_rates(id),

    pricing_type TEXT NOT NULL CHECK (
        pricing_type IN (
            'fixed',
            'area',
            'perimeter'
        )
    ),

    currency CHAR(3) NOT NULL DEFAULT 'GBP',

    base_unit_price NUMERIC(12,4)
        NOT NULL DEFAULT 0,

    price_per_square_cm NUMERIC(12,4)
        NOT NULL DEFAULT 0,

    price_per_linear_cm NUMERIC(12,4)
        NOT NULL DEFAULT 0,

    setup_fee NUMERIC(12,2)
        NOT NULL DEFAULT 0,

    minimum_order_price NUMERIC(12,2)
        NOT NULL DEFAULT 0,

    effective_from TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    effective_to TIMESTAMPTZ,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (base_unit_price >= 0),
    CHECK (price_per_square_cm >= 0),
    CHECK (price_per_linear_cm >= 0),
    CHECK (setup_fee >= 0),
    CHECK (minimum_order_price >= 0),

    CHECK (
        effective_to IS NULL
        OR effective_to > effective_from
    )
);

CREATE UNIQUE INDEX idx_active_pricing_rule
ON public.pricing_rules(product_id)
WHERE is_active = TRUE;

-- ==========================================
-- 11. VOLUME DISCOUNTS
-- ==========================================

CREATE TABLE public.volume_discounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    pricing_rule_id UUID NOT NULL
        REFERENCES public.pricing_rules(id),

    minimum_quantity INTEGER NOT NULL,

    discount_percentage NUMERIC(5,2)
        NOT NULL DEFAULT 0,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (pricing_rule_id, minimum_quantity),

    CHECK (minimum_quantity > 0),

    CHECK (
        discount_percentage BETWEEN 0 AND 100
    )
);

-- ==========================================
-- 12. INDEXES
-- ==========================================

CREATE INDEX idx_categories_division
ON public.categories(division_id);

CREATE INDEX idx_products_category
ON public.products(category_id);

CREATE INDEX idx_products_active
ON public.products(is_active);

CREATE INDEX idx_product_materials_material
ON public.product_materials(material_id);

CREATE INDEX idx_pricing_rules_product
ON public.pricing_rules(product_id);

CREATE INDEX idx_pricing_rules_tax
ON public.pricing_rules(tax_rate_id);

-- ==========================================
-- 13. UPDATED_AT TRIGGERS
-- 14. ROW LEVEL SECURITY
-- 15. TABLE PERMISSIONS
-- ==========================================

DO $$
DECLARE
    table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        'divisions',
        'categories',
        'products',
        'materials',
        'product_materials',
        'product_options',
        'product_option_values',
        'product_dimensions',
        'tax_rates',
        'pricing_rules',
        'volume_discounts'
    ]
    LOOP

        EXECUTE format(
            'CREATE TRIGGER %I
             BEFORE UPDATE ON public.%I
             FOR EACH ROW
             EXECUTE FUNCTION public.set_updated_at()',
            table_name || '_updated_at',
            table_name
        );

        EXECUTE format(
            'ALTER TABLE public.%I
             ENABLE ROW LEVEL SECURITY',
            table_name
        );

        EXECUTE format(
            'REVOKE ALL ON public.%I
             FROM PUBLIC, anon, authenticated',
            table_name
        );

        EXECUTE format(
            'GRANT ALL ON public.%I
             TO service_role',
            table_name
        );

    END LOOP;
END;
$$;

-- All catalogue access will initially go
-- through the Express backend.
-- No direct browser table access is granted.

GRANT USAGE ON SCHEMA public TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
