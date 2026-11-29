
BEGIN;

-- ==========================================
-- 1. INSERT SIX DIVISIONS
-- ==========================================

INSERT INTO public.divisions
(name, slug, description, sort_order)
VALUES
(
    'Labels & Stickers',
    'labels-stickers',
    'Custom printed labels and stickers',
    1
),
(
    'Race & Event Numbers',
    'race-event-numbers',
    'Personalised race and event numbers',
    2
),
(
    'MTB Boards',
    'mtb-boards',
    'Mountain bike number boards',
    3
),
(
    'Stamps',
    'stamps',
    'Custom business and personal stamps',
    4
),
(
    'Trophies',
    'trophies',
    'Personalised trophies and awards',
    5
),
(
    'Laser-Cut Products',
    'laser-cut-products',
    'Precision laser-cut products',
    6
);

-- ==========================================
-- 2. INSERT CATEGORIES
-- ==========================================

INSERT INTO public.categories
(division_id, name, slug)
SELECT id, 'Custom Stickers', 'custom-stickers'
FROM public.divisions
WHERE slug = 'labels-stickers'

UNION ALL

SELECT id, 'Race Bibs', 'race-bibs'
FROM public.divisions
WHERE slug = 'race-event-numbers'

UNION ALL

SELECT id, 'Bike Number Boards', 'bike-number-boards'
FROM public.divisions
WHERE slug = 'mtb-boards'

UNION ALL

SELECT id, 'Custom Stamps', 'custom-stamps'
FROM public.divisions
WHERE slug = 'stamps'

UNION ALL

SELECT id, 'Custom Awards', 'custom-awards'
FROM public.divisions
WHERE slug = 'trophies'

UNION ALL

SELECT id, 'Acrylic Cutting', 'acrylic-cutting'
FROM public.divisions
WHERE slug = 'laser-cut-products';

-- ==========================================
-- 3. INSERT SAMPLE PRODUCTS
-- ==========================================

INSERT INTO public.products (
    category_id,
    name,
    slug,
    product_code,
    description,
    minimum_quantity,
    supports_variable_data,
    is_featured
)
SELECT
    id,
    'Custom Vinyl Stickers',
    'custom-vinyl-stickers',
    'STK-001',
    'Custom vinyl stickers with selectable finishes',
    10,
    FALSE,
    TRUE
FROM public.categories
WHERE slug = 'custom-stickers'

UNION ALL

SELECT
    id,
    'Personalised Race Bib',
    'personalised-race-bib',
    'RACE-001',
    'Race bibs with participant names and numbers',
    10,
    TRUE,
    TRUE
FROM public.categories
WHERE slug = 'race-bibs'

UNION ALL

SELECT
    id,
    'Custom MTB Number Board',
    'custom-mtb-number-board',
    'MTB-001',
    'Personalised mountain bike number boards',
    5,
    TRUE,
    TRUE
FROM public.categories
WHERE slug = 'bike-number-boards'

UNION ALL

SELECT
    id,
    'Custom Rubber Stamp',
    'custom-rubber-stamp',
    'STAMP-001',
    'Personalised text and logo rubber stamps',
    1,
    FALSE,
    FALSE
FROM public.categories
WHERE slug = 'custom-stamps'

UNION ALL

SELECT
    id,
    'Personalised Acrylic Trophy',
    'personalised-acrylic-trophy',
    'TRP-001',
    'Custom acrylic awards with personalised text',
    1,
    TRUE,
    FALSE
FROM public.categories
WHERE slug = 'custom-awards'

UNION ALL

SELECT
    id,
    'Custom Laser-Cut Acrylic',
    'custom-laser-cut-acrylic',
    'LASER-001',
    'Custom acrylic shapes and dimensions',
    1,
    FALSE,
    FALSE
FROM public.categories
WHERE slug = 'acrylic-cutting';

-- ==========================================
-- 4. INSERT MATERIALS
-- ==========================================

INSERT INTO public.materials
(name, code, description)
VALUES
('White Vinyl', 'VINYL-WHITE', 'White printable vinyl'),
('Clear Vinyl', 'VINYL-CLEAR', 'Transparent vinyl'),
('Paper', 'PAPER', 'Printable paper material'),
('Tyvek', 'TYVEK', 'Durable race bib material'),
('Polypropylene', 'PP', 'Lightweight plastic sheet'),
('Rubber', 'RUBBER', 'Stamp engraving rubber'),
('Acrylic 3mm', 'ACRYLIC-3', 'Three millimetre acrylic'),
('Acrylic 5mm', 'ACRYLIC-5', 'Five millimetre acrylic');

UPDATE public.materials
SET thickness_mm = 3
WHERE code = 'ACRYLIC-3';

UPDATE public.materials
SET thickness_mm = 5
WHERE code = 'ACRYLIC-5';

-- ==========================================
-- 5. MAP MATERIALS TO PRODUCTS
-- ==========================================

INSERT INTO public.product_materials (
    product_id,
    material_id,
    price_multiplier,
    is_default
)
SELECT
    p.id,
    m.id,
    v.multiplier,
    v.is_default
FROM (
    VALUES
    ('STK-001', 'VINYL-WHITE', 1.00, TRUE),
    ('STK-001', 'VINYL-CLEAR', 1.20, FALSE),
    ('STK-001', 'PAPER', 0.80, FALSE),
    ('RACE-001', 'TYVEK', 1.00, TRUE),
    ('RACE-001', 'PAPER', 0.75, FALSE),
    ('MTB-001', 'PP', 1.00, TRUE),
    ('STAMP-001', 'RUBBER', 1.00, TRUE),
    ('TRP-001', 'ACRYLIC-5', 1.00, TRUE),
    ('LASER-001', 'ACRYLIC-3', 1.00, TRUE),
    ('LASER-001', 'ACRYLIC-5', 1.40, FALSE)
) AS v(product_code, material_code, multiplier, is_default)
JOIN public.products p
    ON p.product_code = v.product_code
JOIN public.materials m
    ON m.code = v.material_code;

-- ==========================================
-- 6. PRODUCT DIMENSIONS
-- ==========================================

INSERT INTO public.product_dimensions (
    product_id,
    minimum_width_mm,
    maximum_width_mm,
    minimum_height_mm,
    maximum_height_mm,
    default_width_mm,
    default_height_mm,
    allow_custom_dimensions
)
SELECT
    p.id,
    v.min_w,
    v.max_w,
    v.min_h,
    v.max_h,
    v.default_w,
    v.default_h,
    v.custom_size
FROM (
    VALUES
    ('STK-001', 10, 500, 10, 500, 50, 50, TRUE),
    ('RACE-001', 100, 300, 80, 250, 210, 150, TRUE),
    ('MTB-001', 100, 300, 100, 300, 180, 180, TRUE),
    ('STAMP-001', 10, 100, 10, 100, 50, 25, TRUE),
    ('TRP-001', 50, 300, 50, 500, 100, 200, TRUE),
    ('LASER-001', 10, 600, 10, 600, 100, 100, TRUE)
) AS v(
    code,
    min_w,
    max_w,
    min_h,
    max_h,
    default_w,
    default_h,
    custom_size
)
JOIN public.products p
    ON p.product_code = v.code;

-- ==========================================
-- 7. STICKER CONFIGURATION OPTIONS
-- ==========================================

INSERT INTO public.product_options (
    product_id,
    name,
    option_key,
    input_type,
    is_required,
    sort_order
)
SELECT
    id, 'Finish', 'finish', 'radio', TRUE, 1
FROM public.products
WHERE product_code = 'STK-001'

UNION ALL

SELECT
    id, 'Shape', 'shape', 'select', TRUE, 2
FROM public.products
WHERE product_code = 'STK-001';

-- ==========================================
-- 8. OPTION VALUES
-- ==========================================

INSERT INTO public.product_option_values (
    option_id,
    label,
    value,
    additional_unit_price,
    price_multiplier,
    is_default,
    sort_order
)
SELECT
    o.id,
    v.label,
    v.value,
    v.extra_price,
    v.multiplier,
    v.is_default,
    v.sort_order
FROM (
    VALUES
    ('finish', 'Gloss', 'gloss', 0.00, 1.00, TRUE, 1),
    ('finish', 'Matte', 'matte', 0.05, 1.00, FALSE, 2),
    ('finish', 'Laminated', 'laminated', 0.10, 1.00, FALSE, 3),
    ('shape', 'Square', 'square', 0.00, 1.00, TRUE, 1),
    ('shape', 'Circle', 'circle', 0.00, 1.00, FALSE, 2),
    ('shape', 'Rectangle', 'rectangle', 0.00, 1.00, FALSE, 3),
    ('shape', 'Custom Shape', 'custom', 0.00, 1.15, FALSE, 4)
) AS v(
    option_key,
    label,
    value,
    extra_price,
    multiplier,
    is_default,
    sort_order
)
JOIN public.product_options o
    ON o.option_key = v.option_key
JOIN public.products p
    ON p.id = o.product_id
WHERE p.product_code = 'STK-001';

-- ==========================================
-- 9. VAT CONFIGURATION
-- ==========================================

INSERT INTO public.tax_rates (
    name,
    country_code,
    rate_percentage
)
VALUES (
    'UK Standard VAT',
    'GB',
    20.00
);

-- ==========================================
-- 10. SAMPLE PRICING RULES
-- All prices exclude VAT in the database
-- ==========================================

INSERT INTO public.pricing_rules (
    product_id,
    tax_rate_id,
    pricing_type,
    base_unit_price,
    price_per_square_cm,
    price_per_linear_cm,
    setup_fee,
    minimum_order_price
)
SELECT
    p.id,
    t.id,
    v.pricing_type,
    v.base_price,
    v.area_price,
    v.linear_price,
    v.setup_fee,
    v.min_price
FROM (
    VALUES
    ('STK-001', 'area', 0.10, 0.02, 0.00, 5.00, 10.00),
    ('RACE-001', 'fixed', 1.50, 0.00, 0.00, 5.00, 15.00),
    ('MTB-001', 'fixed', 3.00, 0.00, 0.00, 5.00, 15.00),
    ('STAMP-001', 'area', 8.00, 0.20, 0.00, 0.00, 10.00),
    ('TRP-001', 'fixed', 15.00, 0.00, 0.00, 0.00, 15.00),
    ('LASER-001', 'perimeter', 2.00, 0.00, 0.15, 5.00, 10.00)
) AS v(
    code,
    pricing_type,
    base_price,
    area_price,
    linear_price,
    setup_fee,
    min_price
)
JOIN public.products p
    ON p.product_code = v.code
CROSS JOIN public.tax_rates t
WHERE t.name = 'UK Standard VAT';

-- ==========================================
-- 11. VOLUME DISCOUNTS
-- ==========================================

INSERT INTO public.volume_discounts (
    pricing_rule_id,
    minimum_quantity,
    discount_percentage
)
SELECT
    r.id,
    v.quantity,
    v.discount
FROM public.pricing_rules r
CROSS JOIN (
    VALUES
    (50, 5.00),
    (100, 10.00),
    (250, 15.00),
    (500, 20.00)
) AS v(quantity, discount);

COMMIT;
