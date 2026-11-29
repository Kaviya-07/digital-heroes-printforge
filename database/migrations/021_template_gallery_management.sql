BEGIN;

-- Existing template and gallery tables are extended in place.
ALTER TABLE public.design_templates
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_design_templates_admin_search
    ON public.design_templates (created_at DESC, id);
CREATE INDEX IF NOT EXISTS idx_design_templates_admin_product_status
    ON public.design_templates (product_id, is_active, is_featured);
CREATE INDEX IF NOT EXISTS idx_template_placeholders_template_key
    ON public.template_placeholders (template_id, field_key);
CREATE INDEX IF NOT EXISTS idx_gallery_items_admin_order
    ON public.gallery_items (category_id, is_published, display_order, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gallery_categories_admin_order
    ON public.gallery_categories (is_active, display_order, name);

-- The gallery table already uses this private bucket; create it when absent.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'gallery', 'gallery', FALSE, 10485760,
    ARRAY['image/webp']::TEXT[]
)
ON CONFLICT (id) DO UPDATE SET
    public = FALSE,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/webp']::TEXT[];

-- Save a template and its placeholder definitions as one audited transaction.
CREATE OR REPLACE FUNCTION public.admin_save_design_template(
    p_admin_id UUID,
    p_template_id UUID,
    p_template JSONB,
    p_placeholders JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_template public.design_templates%ROWTYPE;
    v_old JSONB;
    v_new JSONB;
    v_item JSONB;
    v_object_ids TEXT[];
BEGIN
    IF p_admin_id IS NULL OR jsonb_typeof(p_template) <> 'object'
       OR jsonb_typeof(p_placeholders) <> 'array' THEN
        RAISE EXCEPTION 'Invalid template payload';
    END IF;

    SELECT COALESCE(array_agg(obj->>'id'), ARRAY[]::TEXT[])
      INTO v_object_ids
      FROM jsonb_array_elements(COALESCE(p_template->'editor_json'->'objects', '[]'::JSONB)) obj
     WHERE obj->>'id' IS NOT NULL;

    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(p_placeholders) p
        WHERE COALESCE(p->>'field_key', '') = ''
           OR COALESCE(p->>'canvas_object_id', '') = ''
           OR NOT ((p->>'canvas_object_id') = ANY(v_object_ids))
    ) THEN
        RAISE EXCEPTION 'Placeholder references an unknown canvas object';
    END IF;

    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(p_placeholders) p
        GROUP BY p->>'field_key' HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Placeholder field keys must be unique';
    END IF;

    IF p_template_id IS NULL THEN
        INSERT INTO public.design_templates (
            product_id, created_by, name, description, width_mm, height_mm,
            bleed_mm, safe_margin_mm, print_dpi, editor_json,
            supports_variable_data, is_featured, is_active
        ) VALUES (
            (p_template->>'product_id')::UUID, p_admin_id,
            p_template->>'name', p_template->>'description',
            (p_template->>'width_mm')::NUMERIC,
            (p_template->>'height_mm')::NUMERIC,
            COALESCE((p_template->>'bleed_mm')::NUMERIC, 3),
            COALESCE((p_template->>'safe_margin_mm')::NUMERIC, 3),
            COALESCE((p_template->>'print_dpi')::INTEGER, 300),
            COALESCE(p_template->'editor_json', '{}'::JSONB),
            COALESCE((p_template->>'supports_variable_data')::BOOLEAN, FALSE),
            COALESCE((p_template->>'is_featured')::BOOLEAN, FALSE),
            COALESCE((p_template->>'is_active')::BOOLEAN, TRUE)
        ) RETURNING * INTO v_template;
        v_old := NULL;
    ELSE
        SELECT to_jsonb(t) INTO v_old
          FROM public.design_templates t
         WHERE t.id = p_template_id FOR UPDATE;
        IF NOT FOUND THEN RAISE EXCEPTION 'Template not found'; END IF;

        UPDATE public.design_templates SET
            product_id = (p_template->>'product_id')::UUID,
            name = p_template->>'name',
            description = p_template->>'description',
            width_mm = (p_template->>'width_mm')::NUMERIC,
            height_mm = (p_template->>'height_mm')::NUMERIC,
            bleed_mm = COALESCE((p_template->>'bleed_mm')::NUMERIC, 3),
            safe_margin_mm = COALESCE((p_template->>'safe_margin_mm')::NUMERIC, 3),
            print_dpi = COALESCE((p_template->>'print_dpi')::INTEGER, 300),
            editor_json = COALESCE(p_template->'editor_json', '{}'::JSONB),
            supports_variable_data = COALESCE((p_template->>'supports_variable_data')::BOOLEAN, FALSE),
            is_featured = COALESCE((p_template->>'is_featured')::BOOLEAN, FALSE),
            is_active = COALESCE((p_template->>'is_active')::BOOLEAN, TRUE)
        WHERE id = p_template_id RETURNING * INTO v_template;
    END IF;

    DELETE FROM public.template_placeholders WHERE template_id = v_template.id;
    FOR v_item IN SELECT value FROM jsonb_array_elements(p_placeholders)
    LOOP
        INSERT INTO public.template_placeholders (
            template_id, field_key, field_label, field_type,
            canvas_object_id, default_value, maximum_length, is_required, auto_fit
        ) VALUES (
            v_template.id, v_item->>'field_key', v_item->>'field_label',
            v_item->>'field_type', v_item->>'canvas_object_id',
            NULLIF(v_item->>'default_value', ''),
            NULLIF(v_item->>'maximum_length', '')::INTEGER,
            COALESCE((v_item->>'is_required')::BOOLEAN, FALSE),
            COALESCE((v_item->>'auto_fit')::BOOLEAN, TRUE)
        );
    END LOOP;

    v_new := to_jsonb(v_template) || jsonb_build_object('placeholders', p_placeholders);
    INSERT INTO public.admin_activity_logs (
        admin_id, action, entity_type, entity_id, description, old_values, new_values
    ) VALUES (
        p_admin_id,
        CASE WHEN p_template_id IS NULL THEN 'create' ELSE 'update' END,
        'design_template', v_template.id,
        CASE WHEN p_template_id IS NULL THEN 'Created design template' ELSE 'Updated design template' END,
        v_old, v_new
    );

    RETURN v_new;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_save_design_template(UUID, UUID, JSONB, JSONB)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_design_template(UUID, UUID, JSONB, JSONB)
    TO service_role;

-- Snapshot template field definitions onto each newly saved customer version.
CREATE OR REPLACE FUNCTION public.copy_template_placeholders_to_version()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.design_placeholders (
        design_version_id, field_key, field_label, field_type,
        canvas_object_id, default_value, maximum_length, auto_fit, is_required
    )
    SELECT NEW.id, tp.field_key, tp.field_label, tp.field_type,
           tp.canvas_object_id, tp.default_value, tp.maximum_length,
           tp.auto_fit, tp.is_required
      FROM public.template_placeholders tp
      JOIN public.customer_designs cd ON cd.template_id = tp.template_id
     WHERE cd.id = NEW.design_id
       AND tp.field_type IN ('text', 'number');
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS copy_template_placeholders_after_version
    ON public.design_versions;
CREATE TRIGGER copy_template_placeholders_after_version
AFTER INSERT ON public.design_versions
FOR EACH ROW EXECUTE FUNCTION public.copy_template_placeholders_to_version();

NOTIFY pgrst, 'reload schema';
COMMIT;
