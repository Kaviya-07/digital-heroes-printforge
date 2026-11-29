
BEGIN;

CREATE OR REPLACE FUNCTION
public.create_customer_design_version(
    p_user_id UUID,
    p_design_id UUID,
    p_width_mm NUMERIC,
    p_height_mm NUMERIC,
    p_editor_json JSONB,
    p_product_configuration JSONB,
    p_artwork_ids UUID[],
    p_version_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_design public.customer_designs%ROWTYPE;
    v_product public.products%ROWTYPE;
    v_dimensions public.product_dimensions%ROWTYPE;
    v_version public.design_versions%ROWTYPE;
    v_next_version INTEGER;
    v_artwork_id UUID;
BEGIN

    -- Lock the design during version creation.

    SELECT *
    INTO v_design
    FROM public.customer_designs
    WHERE id = p_design_id
      AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Design not found';
    END IF;

    IF v_design.status NOT IN ('draft', 'saved') THEN
        RAISE EXCEPTION 'Design is not editable';
    END IF;

    SELECT *
    INTO v_product
    FROM public.products
    WHERE id = v_design.product_id
      AND is_active = true;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product unavailable';
    END IF;

    SELECT *
    INTO v_dimensions
    FROM public.product_dimensions
    WHERE product_id = v_design.product_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Dimensions unavailable';
    END IF;

    IF p_width_mm IS NULL
       OR p_height_mm IS NULL
       OR p_width_mm NOT BETWEEN
          v_dimensions.min_width_mm
          AND v_dimensions.max_width_mm
       OR p_height_mm NOT BETWEEN
          v_dimensions.min_height_mm
          AND v_dimensions.max_height_mm
    THEN
        RAISE EXCEPTION 'Invalid dimensions';
    END IF;

    IF NOT v_dimensions.allow_custom_dimensions
       AND (
          p_width_mm <> v_dimensions.default_width_mm
          OR
          p_height_mm <> v_dimensions.default_height_mm
       )
    THEN
        RAISE EXCEPTION 'Custom dimensions not allowed';
    END IF;

    IF v_design.design_method = 'upload'
       AND COALESCE(cardinality(p_artwork_ids), 0) = 0
    THEN
        RAISE EXCEPTION 'Artwork is required';
    END IF;

    -- Generate the next version number.

    SELECT COALESCE(MAX(version_number), 0) + 1
    INTO v_next_version
    FROM public.design_versions
    WHERE design_id = p_design_id;

    -- Verify artwork ownership.

    FOREACH v_artwork_id IN ARRAY
        COALESCE(p_artwork_ids, ARRAY[]::UUID[])
    LOOP

        IF NOT EXISTS (
            SELECT 1
            FROM public.artwork_uploads
            WHERE id = v_artwork_id
              AND user_id = p_user_id
              AND validation_status IN (
                  'pending',
                  'valid'
              )
        ) THEN
            RAISE EXCEPTION 'Invalid artwork';
        END IF;

    END LOOP;

    -- Insert the immutable version.

    INSERT INTO public.design_versions (
        design_id,
        version_number,
        width_mm,
        height_mm,
        bleed_mm,
        safe_margin_mm,
        print_dpi,
        editor_json,
        product_configuration,
        validation_status,
        version_notes
    )
    VALUES (
        p_design_id,
        v_next_version,
        p_width_mm,
        p_height_mm,
        v_product.bleed_mm,
        v_product.safe_margin_mm,
        v_product.print_dpi,
        p_editor_json,
        p_product_configuration,
        'pending',
        p_version_notes
    )
    RETURNING * INTO v_version;

    -- Associate uploaded artwork.

    INSERT INTO public.design_assets (
        design_version_id,
        artwork_upload_id,
        asset_type
    )
    SELECT
        v_version.id,
        artwork_id,
        'artwork'
    FROM (
        SELECT DISTINCT unnest(
            COALESCE(p_artwork_ids, ARRAY[]::UUID[])
        ) AS artwork_id
    ) AS assets;

    UPDATE public.customer_designs
    SET status = 'saved',
        updated_at = NOW()
    WHERE id = p_design_id;

    RETURN to_jsonb(v_version);

END;
$$;

REVOKE ALL ON FUNCTION
public.create_customer_design_version(
    UUID, UUID, NUMERIC, NUMERIC,
    JSONB, JSONB, UUID[], TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.create_customer_design_version(
    UUID, UUID, NUMERIC, NUMERIC,
    JSONB, JSONB, UUID[], TEXT
)
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
