
INSERT INTO public.design_templates (
    product_id,
    name,
    description,
    width_mm,
    height_mm,
    editor_json,
    bleed_mm,
    safe_margin_mm,
    print_dpi,
    supports_variable_data,
    is_active,
    is_featured
)
SELECT
    p.id,
    t.template_name,
    t.description,
    d.default_width_mm,
    d.default_height_mm,
    jsonb_build_object(
        'objects', '[]'::jsonb,
        'background', '#FFFFFF'
    ),
    p.bleed_mm,
    p.safe_margin_mm,
    p.print_dpi,
    p.supports_variable_data,
    true,
    true
FROM (
    VALUES
    (
        'custom-vinyl-stickers',
        'Minimal Brand Sticker',
        'Custom business logo sticker template'
    ),
    (
        'personalised-race-bib',
        'Classic Race Bib',
        'Personalised participant number template'
    ),
    (
        'custom-mtb-number-board',
        'MTB Racing Board',
        'Mountain bike racing number board template'
    ),
    (
        'custom-rubber-stamp',
        'Business Stamp',
        'Professional company stamp template'
    ),
    (
        'personalised-acrylic-trophy',
        'Achievement Award',
        'Personalised award template'
    ),
    (
        'custom-laser-cut-acrylic',
        'Custom Acrylic Sign',
        'Custom acrylic signage template'
    )
) AS t (
    product_slug,
    template_name,
    description
)
JOIN public.products p
    ON p.slug = t.product_slug
JOIN public.product_dimensions d
    ON d.product_id = p.id
WHERE NOT EXISTS (
    SELECT 1
    FROM public.design_templates dt
    WHERE dt.product_id = p.id
      AND dt.name = t.template_name
);
