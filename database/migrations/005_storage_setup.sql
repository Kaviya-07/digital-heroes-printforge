
BEGIN;

-- ==========================================
-- CREATE STORAGE BUCKETS
-- ==========================================

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES

-- Public product catalogue images

(
    'product-images',
    'product-images',
    TRUE,
    5242880,
    ARRAY[
        'image/png',
        'image/jpeg',
        'image/webp'
    ]
),

-- Private template assets

(
    'design-templates',
    'design-templates',
    FALSE,
    20971520,
    ARRAY[
        'image/png',
        'image/jpeg',
        'image/webp',
        'image/svg+xml',
        'application/json'
    ]
),

-- Private customer artwork

(
    'customer-artwork',
    'customer-artwork',
    FALSE,
    20971520,
    ARRAY[
        'application/pdf',
        'image/svg+xml',
        'application/postscript',
        'application/illustrator',
        'application/octet-stream',
        'image/png',
        'image/jpeg'
    ]
),

-- Private saved design previews

(
    'design-previews',
    'design-previews',
    FALSE,
    10485760,
    ARRAY[
        'image/png',
        'image/jpeg',
        'image/webp'
    ]
),

-- Private customer proofs

(
    'order-proofs',
    'order-proofs',
    FALSE,
    20971520,
    ARRAY[
        'application/pdf',
        'image/png',
        'image/jpeg'
    ]
),

-- Admin-only production files

(
    'production-files',
    'production-files',
    FALSE,
    52428800,
    ARRAY[
        'application/pdf',
        'image/png',
        'application/zip'
    ]
),

-- Private variable data CSV files

(
    'variable-data',
    'variable-data',
    FALSE,
    10485760,
    ARRAY[
        'text/csv',
        'application/csv',
        'application/vnd.ms-excel',
        'text/plain'
    ]
),

-- Private customer invoices

(
    'invoices',
    'invoices',
    FALSE,
    10485760,
    ARRAY[
        'application/pdf'
    ]
)

ON CONFLICT (id) DO NOTHING;

COMMIT;
