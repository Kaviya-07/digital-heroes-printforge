
BEGIN;

-- ==========================================
-- 1. DESIGN TEMPLATES
-- ==========================================

CREATE TABLE public.design_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL
        REFERENCES public.products(id),

    created_by UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    name TEXT NOT NULL,
    description TEXT,

    width_mm NUMERIC(10,2) NOT NULL,
    height_mm NUMERIC(10,2) NOT NULL,

    editor_json JSONB NOT NULL DEFAULT '{}',

    preview_path TEXT,

    bleed_mm NUMERIC(8,2) NOT NULL DEFAULT 3,
    safe_margin_mm NUMERIC(8,2) NOT NULL DEFAULT 3,
    print_dpi INTEGER NOT NULL DEFAULT 300,

    supports_variable_data BOOLEAN
        NOT NULL DEFAULT FALSE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (width_mm > 0),
    CHECK (height_mm > 0),
    CHECK (bleed_mm >= 0),
    CHECK (safe_margin_mm >= 0),
    CHECK (print_dpi > 0),

    CHECK (
        jsonb_typeof(editor_json) = 'object'
    )
);

-- ==========================================
-- 2. TEMPLATE PLACEHOLDERS
-- ==========================================

CREATE TABLE public.template_placeholders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    template_id UUID NOT NULL
        REFERENCES public.design_templates(id)
        ON DELETE CASCADE,

    field_key TEXT NOT NULL,
    field_label TEXT NOT NULL,

    field_type TEXT NOT NULL CHECK (
        field_type IN ('text', 'number', 'image')
    ),

    canvas_object_id TEXT NOT NULL,

    default_value TEXT,
    maximum_length INTEGER,

    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    auto_fit BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (template_id, field_key),

    CHECK (maximum_length > 0)
);

-- ==========================================
-- 3. CUSTOMER DESIGNS
-- ==========================================

CREATE TABLE public.customer_designs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id),

    product_id UUID NOT NULL
        REFERENCES public.products(id),

    template_id UUID
        REFERENCES public.design_templates(id)
        ON DELETE SET NULL,

    name TEXT NOT NULL,

    design_method TEXT NOT NULL DEFAULT 'editor'
        CHECK (
            design_method IN (
                'editor',
                'template',
                'upload'
            )
        ),

    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (
            status IN (
                'draft',
                'saved',
                'submitted',
                'archived'
            )
        ),

    is_favourite BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (id, user_id)
);

-- ==========================================
-- 4. DESIGN VERSIONS
-- ==========================================

CREATE TABLE public.design_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    design_id UUID NOT NULL
        REFERENCES public.customer_designs(id),

    version_number INTEGER NOT NULL DEFAULT 1,

    width_mm NUMERIC(10,2) NOT NULL,
    height_mm NUMERIC(10,2) NOT NULL,

    bleed_mm NUMERIC(8,2) NOT NULL DEFAULT 3,
    safe_margin_mm NUMERIC(8,2) NOT NULL DEFAULT 3,
    print_dpi INTEGER NOT NULL DEFAULT 300,

    editor_json JSONB NOT NULL DEFAULT '{}',

    product_configuration JSONB
        NOT NULL DEFAULT '{}',

    preview_path TEXT,

    validation_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            validation_status IN (
                'pending',
                'valid',
                'warning',
                'invalid'
            )
        ),

    validation_errors JSONB
        NOT NULL DEFAULT '[]',

    version_notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (design_id, version_number),

    CHECK (version_number > 0),
    CHECK (width_mm > 0),
    CHECK (height_mm > 0),
    CHECK (bleed_mm >= 0),
    CHECK (safe_margin_mm >= 0),
    CHECK (print_dpi > 0),

    CHECK (
        jsonb_typeof(editor_json) = 'object'
    ),

    CHECK (
        jsonb_typeof(product_configuration) = 'object'
    ),

    CHECK (
        jsonb_typeof(validation_errors) = 'array'
    )
);

-- ==========================================
-- 5. ARTWORK UPLOADS
-- ==========================================

CREATE TABLE public.artwork_uploads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id),

    original_file_name TEXT NOT NULL,

    file_extension TEXT NOT NULL
        CHECK (
            file_extension IN (
                'pdf',
                'svg',
                'ai',
                'png',
                'jpg',
                'jpeg'
            )
        ),

    mime_type TEXT NOT NULL,

    file_size_bytes BIGINT NOT NULL,

    storage_bucket TEXT NOT NULL
        DEFAULT 'customer-artwork',

    storage_path TEXT NOT NULL,

    width_px INTEGER,
    height_px INTEGER,
    detected_dpi INTEGER,

    validation_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            validation_status IN (
                'pending',
                'valid',
                'invalid'
            )
        ),

    validation_message TEXT,

    metadata JSONB NOT NULL DEFAULT '{}',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (storage_bucket, storage_path),

    CHECK (file_size_bytes > 0),
    CHECK (file_size_bytes <= 20971520),

    CHECK (width_px > 0),
    CHECK (height_px > 0),
    CHECK (detected_dpi > 0),

    CHECK (
        jsonb_typeof(metadata) = 'object'
    )
);

-- ==========================================
-- 6. DESIGN ASSETS
-- ==========================================

CREATE TABLE public.design_assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    design_version_id UUID NOT NULL
        REFERENCES public.design_versions(id),

    artwork_upload_id UUID NOT NULL
        REFERENCES public.artwork_uploads(id),

    asset_type TEXT NOT NULL
        CHECK (
            asset_type IN (
                'logo',
                'image',
                'background',
                'artwork'
            )
        ),

    canvas_object_id TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 7. DESIGN PLACEHOLDERS
-- ==========================================

CREATE TABLE public.design_placeholders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    design_version_id UUID NOT NULL
        REFERENCES public.design_versions(id),

    field_key TEXT NOT NULL,
    field_label TEXT NOT NULL,

    field_type TEXT NOT NULL DEFAULT 'text'
        CHECK (
            field_type IN ('text', 'number', 'image')
        ),

    canvas_object_id TEXT NOT NULL,

    default_value TEXT,
    maximum_length INTEGER,

    minimum_font_size NUMERIC(8,2),
    maximum_font_size NUMERIC(8,2),

    auto_fit BOOLEAN NOT NULL DEFAULT TRUE,
    is_required BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (design_version_id, field_key),

    CHECK (maximum_length > 0),
    CHECK (minimum_font_size > 0),
    CHECK (maximum_font_size > 0),

    CHECK (
        maximum_font_size >= minimum_font_size
    )
);

-- ==========================================
-- 8. INDEXES
-- ==========================================

CREATE INDEX idx_templates_product
ON public.design_templates(product_id);

CREATE INDEX idx_designs_user
ON public.customer_designs(user_id);

CREATE INDEX idx_designs_product
ON public.customer_designs(product_id);

CREATE INDEX idx_designs_template
ON public.customer_designs(template_id);

CREATE INDEX idx_designs_status
ON public.customer_designs(status);

CREATE INDEX idx_artwork_user
ON public.artwork_uploads(user_id);

CREATE INDEX idx_assets_version
ON public.design_assets(design_version_id);

CREATE INDEX idx_assets_upload
ON public.design_assets(artwork_upload_id);

-- ==========================================
-- 9. UPDATED_AT TRIGGERS
-- ==========================================

DO $$
DECLARE
    table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        'design_templates',
        'template_placeholders',
        'customer_designs',
        'artwork_uploads'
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
    END LOOP;
END;
$$;

-- ==========================================
-- 10. VERIFY ASSET OWNERSHIP
-- ==========================================

CREATE FUNCTION public.check_design_asset_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.design_versions dv
        JOIN public.customer_designs cd
            ON cd.id = dv.design_id
        JOIN public.artwork_uploads au
            ON au.id = NEW.artwork_upload_id
        WHERE dv.id = NEW.design_version_id
        AND cd.user_id = au.user_id
    ) THEN
        RAISE EXCEPTION
            'Artwork must belong to the design owner';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER validate_design_asset_owner
BEFORE INSERT OR UPDATE ON public.design_assets
FOR EACH ROW
EXECUTE FUNCTION public.check_design_asset_owner();

-- ==========================================
-- 11. ROW LEVEL SECURITY & PERMISSIONS
-- ==========================================

DO $$
DECLARE
    table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        'design_templates',
        'template_placeholders',
        'customer_designs',
        'design_versions',
        'artwork_uploads',
        'design_assets',
        'design_placeholders'
    ]
    LOOP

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

-- All design operations will use
-- authenticated Express backend APIs.

NOTIFY pgrst, 'reload schema';

COMMIT;
