
BEGIN;

-- ==========================================
-- 1. ARTWORK PROOFS
-- ==========================================

CREATE TABLE public.artwork_proofs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_item_id UUID NOT NULL
        REFERENCES public.order_items(id),

    design_version_id UUID
        REFERENCES public.design_versions(id),

    version_number INTEGER NOT NULL DEFAULT 1,

    title TEXT NOT NULL,

    storage_bucket TEXT NOT NULL
        DEFAULT 'order-proofs',

    storage_path TEXT NOT NULL,

    file_sha256 TEXT NOT NULL,

    preview_path TEXT,

    admin_notes TEXT,

    created_by UUID NOT NULL
        REFERENCES public.profiles(id),

    published_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    UNIQUE (order_item_id, version_number),
    UNIQUE (storage_bucket, storage_path),

    CHECK (version_number > 0),

    CHECK (storage_bucket = 'order-proofs'),

    CHECK (file_sha256 ~ '^[a-f0-9]{64}$')
);

-- ==========================================
-- 2. PROOF REVIEWS
-- ==========================================

CREATE TABLE public.proof_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    proof_id UUID NOT NULL UNIQUE
        REFERENCES public.artwork_proofs(id),

    reviewed_by UUID NOT NULL
        REFERENCES public.profiles(id),

    decision TEXT NOT NULL CHECK (
        decision IN (
            'approved',
            'changes_requested'
        )
    ),

    comments TEXT,

    reviewed_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CHECK (
        decision <> 'changes_requested'
        OR NULLIF(BTRIM(comments), '') IS NOT NULL
    )
);

-- ==========================================
-- 3. VARIABLE DATA JOBS
-- ==========================================

CREATE TABLE public.variable_data_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_item_id UUID NOT NULL
        REFERENCES public.order_items(id),

    uploaded_by UUID NOT NULL
        REFERENCES public.profiles(id),

    original_file_name TEXT NOT NULL,

    storage_bucket TEXT NOT NULL
        DEFAULT 'variable-data',

    storage_path TEXT NOT NULL,

    file_sha256 TEXT NOT NULL,

    status TEXT NOT NULL DEFAULT 'uploaded'
        CHECK (
            status IN (
                'uploaded',
                'validating',
                'validated',
                'validation_failed',
                'processing',
                'completed',
                'failed',
                'cancelled'
            )
        ),

    column_headers JSONB NOT NULL DEFAULT '[]',

    field_mapping JSONB NOT NULL DEFAULT '{}',

    total_rows INTEGER NOT NULL DEFAULT 0,
    valid_rows INTEGER NOT NULL DEFAULT 0,
    invalid_rows INTEGER NOT NULL DEFAULT 0,
    processed_rows INTEGER NOT NULL DEFAULT 0,
    failed_rows INTEGER NOT NULL DEFAULT 0,

    error_message TEXT,

    validated_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    UNIQUE (storage_bucket, storage_path),

    CHECK (storage_bucket = 'variable-data'),

    CHECK (file_sha256 ~ '^[a-f0-9]{64}$'),

    CHECK (total_rows >= 0),
    CHECK (valid_rows >= 0),
    CHECK (invalid_rows >= 0),
    CHECK (processed_rows >= 0),
    CHECK (failed_rows >= 0),

    CHECK (
        valid_rows + invalid_rows <= total_rows
    ),

    CHECK (
        processed_rows + failed_rows <= valid_rows
    ),

    CHECK (
        jsonb_typeof(column_headers) = 'array'
    ),

    CHECK (
        jsonb_typeof(field_mapping) = 'object'
    )
);

-- ==========================================
-- 4. VARIABLE DATA ROWS
-- ==========================================

CREATE TABLE public.variable_data_rows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    variable_data_job_id UUID NOT NULL
        REFERENCES public.variable_data_jobs(id),

    row_number INTEGER NOT NULL,

    row_data JSONB NOT NULL DEFAULT '{}',

    merged_data JSONB NOT NULL DEFAULT '{}',

    validation_status TEXT NOT NULL
        DEFAULT 'pending'
        CHECK (
            validation_status IN (
                'pending',
                'valid',
                'invalid'
            )
        ),

    validation_errors JSONB NOT NULL DEFAULT '[]',

    processing_status TEXT NOT NULL
        DEFAULT 'pending'
        CHECK (
            processing_status IN (
                'pending',
                'processing',
                'completed',
                'failed',
                'skipped'
            )
        ),

    fitting_metadata JSONB NOT NULL DEFAULT '{}',

    error_message TEXT,

    processed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    UNIQUE (variable_data_job_id, row_number),

    CHECK (row_number > 0),

    CHECK (jsonb_typeof(row_data) = 'object'),

    CHECK (jsonb_typeof(merged_data) = 'object'),

    CHECK (
        jsonb_typeof(validation_errors) = 'array'
    ),

    CHECK (
        jsonb_typeof(fitting_metadata) = 'object'
    )
);

-- ==========================================
-- 5. PRODUCTION JOBS
-- ==========================================

CREATE TABLE public.production_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_item_id UUID NOT NULL
        REFERENCES public.order_items(id),

    proof_id UUID
        REFERENCES public.artwork_proofs(id),

    variable_data_job_id UUID
        REFERENCES public.variable_data_jobs(id),

    job_type TEXT NOT NULL DEFAULT 'single'
        CHECK (
            job_type IN ('single', 'variable_data')
        ),

    status TEXT NOT NULL DEFAULT 'queued'
        CHECK (
            status IN (
                'queued',
                'processing',
                'completed',
                'failed',
                'cancelled'
            )
        ),

    priority INTEGER NOT NULL DEFAULT 5,

    assigned_to UUID
        REFERENCES public.profiles(id),

    requested_by UUID NOT NULL
        REFERENCES public.profiles(id),

    output_formats TEXT[] NOT NULL
        DEFAULT ARRAY['pdf', 'png'],

    total_units INTEGER NOT NULL,

    processed_units INTEGER NOT NULL DEFAULT 0,
    failed_units INTEGER NOT NULL DEFAULT 0,

    attempt_count INTEGER NOT NULL DEFAULT 0,

    error_message TEXT,

    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CHECK (priority BETWEEN 1 AND 10),
    CHECK (total_units > 0),
    CHECK (processed_units >= 0),
    CHECK (failed_units >= 0),
    CHECK (attempt_count >= 0),

    CHECK (
        processed_units + failed_units <= total_units
    ),

    CHECK (
        cardinality(output_formats) > 0
        AND output_formats <@ ARRAY['pdf', 'png']
    ),

    CHECK (
        (
            job_type = 'single'
            AND variable_data_job_id IS NULL
        )
        OR
        (
            job_type = 'variable_data'
            AND variable_data_job_id IS NOT NULL
        )
    ),

    CHECK (
        status <> 'completed'
        OR (
            processed_units = total_units
            AND failed_units = 0
            AND completed_at IS NOT NULL
        )
    )
);

CREATE UNIQUE INDEX idx_active_production_job
ON public.production_jobs(order_item_id)
WHERE status IN ('queued', 'processing');

-- ==========================================
-- 6. PRODUCTION FILES
-- ==========================================

CREATE TABLE public.production_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    production_job_id UUID NOT NULL
        REFERENCES public.production_jobs(id),

    variable_data_row_id UUID
        REFERENCES public.variable_data_rows(id),

    file_name TEXT NOT NULL,

    file_format TEXT NOT NULL
        CHECK (
            file_format IN ('pdf', 'png', 'zip')
        ),

    file_type TEXT NOT NULL DEFAULT 'print_ready'
        CHECK (
            file_type IN (
                'print_ready',
                'batch_archive',
                'cut_path'
            )
        ),

    storage_bucket TEXT NOT NULL
        DEFAULT 'production-files',

    storage_path TEXT NOT NULL,

    file_size_bytes BIGINT NOT NULL,

    file_sha256 TEXT NOT NULL,

    width_mm NUMERIC(10,2),
    height_mm NUMERIC(10,2),

    width_px INTEGER,
    height_px INTEGER,

    dpi INTEGER,

    bleed_mm NUMERIC(8,2),

    metadata JSONB NOT NULL DEFAULT '{}',

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    UNIQUE (storage_bucket, storage_path),

    CHECK (storage_bucket = 'production-files'),

    CHECK (file_size_bytes > 0),

    CHECK (file_sha256 ~ '^[a-f0-9]{64}$'),

    CHECK (width_mm > 0),
    CHECK (height_mm > 0),
    CHECK (width_px > 0),
    CHECK (height_px > 0),
    CHECK (dpi > 0),
    CHECK (bleed_mm >= 0),

    CHECK (jsonb_typeof(metadata) = 'object')
);

-- ==========================================
-- 7. PRODUCTION JOB LOGS
-- ==========================================

CREATE TABLE public.production_job_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    production_job_id UUID NOT NULL
        REFERENCES public.production_jobs(id),

    log_level TEXT NOT NULL DEFAULT 'info'
        CHECK (
            log_level IN (
                'info',
                'warning',
                'error',
                'success'
            )
        ),

    message TEXT NOT NULL,

    details JSONB NOT NULL DEFAULT '{}',

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CHECK (jsonb_typeof(details) = 'object')
);

-- ==========================================
-- 8. INDEXES
-- ==========================================

CREATE INDEX idx_variable_jobs_item
ON public.variable_data_jobs(order_item_id);

CREATE INDEX idx_variable_jobs_status
ON public.variable_data_jobs(status);

CREATE INDEX idx_variable_rows_validation
ON public.variable_data_rows(
    variable_data_job_id,
    validation_status
);

CREATE INDEX idx_production_jobs_item
ON public.production_jobs(order_item_id);

CREATE INDEX idx_production_jobs_queue
ON public.production_jobs(
    status,
    priority,
    created_at
);

CREATE INDEX idx_production_files_job
ON public.production_files(production_job_id);

CREATE INDEX idx_production_logs_job
ON public.production_job_logs(
    production_job_id,
    created_at
);

-- ==========================================
-- 9. VALIDATE PROOF CREATION
-- ==========================================

CREATE FUNCTION public.validate_new_proof()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    current_status public.order_status;
    item_design UUID;
    next_version INTEGER;
BEGIN

    SELECT o.status, oi.design_version_id
    INTO current_status, item_design
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    WHERE oi.id = NEW.order_item_id
    FOR UPDATE OF o;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order item not found';
    END IF;

    IF current_status NOT IN ('artwork', 'proof') THEN
        RAISE EXCEPTION
            'Proofs can only be published during artwork or proof stages';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = NEW.created_by
        AND role = 'admin'
    ) THEN
        RAISE EXCEPTION
            'Only admins can publish proofs';
    END IF;

    IF NEW.design_version_id IS DISTINCT FROM item_design THEN
        RAISE EXCEPTION
            'Proof design does not match order artwork';
    END IF;

    SELECT COALESCE(MAX(version_number), 0) + 1
    INTO next_version
    FROM public.artwork_proofs
    WHERE order_item_id = NEW.order_item_id;

    IF NEW.version_number <> next_version THEN
        RAISE EXCEPTION
            'Invalid proof version number';
    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER validate_proof_insert
BEFORE INSERT ON public.artwork_proofs
FOR EACH ROW
EXECUTE FUNCTION public.validate_new_proof();

-- ==========================================
-- 10. VALIDATE CUSTOMER PROOF REVIEW
-- ==========================================

CREATE FUNCTION public.validate_proof_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    owner_id UUID;
    current_status public.order_status;
    item_id UUID;
    proof_version INTEGER;
BEGIN

    SELECT
        o.user_id,
        o.status,
        ap.order_item_id,
        ap.version_number
    INTO
        owner_id,
        current_status,
        item_id,
        proof_version
    FROM public.artwork_proofs ap
    JOIN public.order_items oi
        ON oi.id = ap.order_item_id
    JOIN public.orders o
        ON o.id = oi.order_id
    WHERE ap.id = NEW.proof_id
    FOR UPDATE OF o;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Proof not found';
    END IF;

    IF NEW.reviewed_by <> owner_id THEN
        RAISE EXCEPTION
            'Only the order owner can review this proof';
    END IF;

    IF current_status <> 'proof' THEN
        RAISE EXCEPTION
            'Order is not awaiting proof approval';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.artwork_proofs
        WHERE order_item_id = item_id
        AND version_number > proof_version
    ) THEN
        RAISE EXCEPTION
            'Only the latest proof can be reviewed';
    END IF;

    NEW.reviewed_at := NOW();

    RETURN NEW;

END;
$$;

CREATE TRIGGER validate_customer_proof_review
BEFORE INSERT ON public.proof_reviews
FOR EACH ROW
EXECUTE FUNCTION public.validate_proof_review();

-- ==========================================
-- 11. PROOF AUDIT IMMUTABILITY
-- ==========================================

CREATE FUNCTION public.prevent_audit_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    RAISE EXCEPTION
        'Historical proof and approval records cannot be modified or deleted';

END;
$$;

CREATE TRIGGER protect_proof_history
BEFORE UPDATE OR DELETE
ON public.artwork_proofs
FOR EACH ROW
EXECUTE FUNCTION public.prevent_audit_mutation();

CREATE TRIGGER protect_proof_reviews
BEFORE UPDATE OR DELETE
ON public.proof_reviews
FOR EACH ROW
EXECUTE FUNCTION public.prevent_audit_mutation();

-- ==========================================
-- 12. CHECK LATEST PROOF APPROVAL
-- ==========================================

CREATE FUNCTION public.is_item_proof_approved(
    p_order_item_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
    SELECT COALESCE(
        (
            SELECT pr.decision = 'approved'
            FROM public.artwork_proofs ap
            LEFT JOIN public.proof_reviews pr
                ON pr.proof_id = ap.id
            WHERE ap.order_item_id = p_order_item_id
            ORDER BY ap.version_number DESC
            LIMIT 1
        ),
        FALSE
    );
$$;

-- ==========================================
-- 13. REPLACE TEMPORARY PRODUCTION GATE
-- ==========================================

DROP TRIGGER enforce_production_gate
ON public.orders;

DROP FUNCTION public.block_unverified_production();

CREATE FUNCTION public.enforce_order_workflow()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    IF TG_OP = 'INSERT' THEN

        IF NEW.status <> 'order' THEN
            RAISE EXCEPTION
                'New orders must begin at order status';
        END IF;

        RETURN NEW;

    END IF;

    IF OLD.status IS DISTINCT FROM NEW.status THEN

        IF NOT (
            (OLD.status = 'order'
                AND NEW.status IN ('artwork', 'cancelled'))

            OR

            (OLD.status = 'artwork'
                AND NEW.status IN ('proof', 'cancelled'))

            OR

            (OLD.status = 'proof'
                AND NEW.status IN (
                    'artwork',
                    'production',
                    'cancelled'
                ))

            OR

            (OLD.status = 'production'
                AND NEW.status IN (
                    'completed',
                    'cancelled'
                ))
        ) THEN

            RAISE EXCEPTION
                'Invalid order status transition';

        END IF;

    END IF;

    IF NEW.status IN ('production', 'completed')
       AND OLD.status IS DISTINCT FROM NEW.status THEN

        IF NEW.payment_status <> 'paid' THEN
            RAISE EXCEPTION
                'Payment must be verified before production';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM public.order_items
            WHERE order_id = NEW.id
        ) THEN
            RAISE EXCEPTION
                'Order has no items';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.order_items oi
            WHERE oi.order_id = NEW.id
            AND oi.requires_proof = TRUE
            AND NOT public.is_item_proof_approved(oi.id)
        ) THEN

            RAISE EXCEPTION
                'All required latest proofs must be approved';

        END IF;

    END IF;

    IF NEW.status = 'completed'
       AND OLD.status IS DISTINCT FROM NEW.status THEN

        IF EXISTS (
            SELECT 1
            FROM public.order_items oi
            WHERE oi.order_id = NEW.id
            AND NOT EXISTS (
                SELECT 1
                FROM public.production_jobs pj
                WHERE pj.order_item_id = oi.id
                AND pj.status = 'completed'
                AND EXISTS (
                    SELECT 1
                    FROM public.production_files pf
                    WHERE pf.production_job_id = pj.id
                )
            )
        ) THEN

            RAISE EXCEPTION
                'All order items must finish production';

        END IF;

        NEW.completed_at := NOW();

    END IF;

    IF NEW.status = 'cancelled'
       AND OLD.status IS DISTINCT FROM NEW.status THEN

        NEW.cancelled_at := NOW();

    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER enforce_production_gate
BEFORE INSERT OR UPDATE OF status
ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.enforce_order_workflow();

-- ==========================================
-- 14. VALIDATE PRODUCTION JOBS
-- ==========================================

CREATE FUNCTION public.validate_production_job()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    current_status public.order_status;
    current_payment public.payment_status;
    proof_required BOOLEAN;
    variable_supported BOOLEAN;
    item_quantity INTEGER;
    latest_proof_id UUID;
BEGIN

    IF NEW.status = 'cancelled' THEN
        RETURN NEW;
    END IF;

    SELECT
        o.status,
        o.payment_status,
        oi.requires_proof,
        oi.supports_variable_data,
        oi.quantity
    INTO
        current_status,
        current_payment,
        proof_required,
        variable_supported,
        item_quantity
    FROM public.order_items oi
    JOIN public.orders o
        ON o.id = oi.order_id
    WHERE oi.id = NEW.order_item_id
    FOR UPDATE OF o;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order item not found';
    END IF;

    IF current_status <> 'production'
       OR current_payment <> 'paid' THEN

        RAISE EXCEPTION
            'Order is not eligible for production';

    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = NEW.requested_by
        AND role = 'admin'
    ) THEN

        RAISE EXCEPTION
            'Only admins can request production';

    END IF;

    IF proof_required THEN

        SELECT id INTO latest_proof_id
        FROM public.artwork_proofs
        WHERE order_item_id = NEW.order_item_id
        ORDER BY version_number DESC
        LIMIT 1;

        IF NOT public.is_item_proof_approved(
            NEW.order_item_id
        )
        OR NEW.proof_id IS DISTINCT FROM latest_proof_id THEN

            RAISE EXCEPTION
                'Production must use the latest approved proof';

        END IF;

    END IF;

    IF NEW.proof_id IS NOT NULL AND NOT EXISTS (
        SELECT 1
        FROM public.artwork_proofs
        WHERE id = NEW.proof_id
        AND order_item_id = NEW.order_item_id
    ) THEN

        RAISE EXCEPTION
            'Proof does not belong to this order item';

    END IF;

    IF NEW.total_units <> item_quantity THEN

        RAISE EXCEPTION
            'Production quantity must match order quantity';

    END IF;

    IF NEW.job_type = 'variable_data' THEN

        IF NOT variable_supported THEN

            RAISE EXCEPTION
                'Product does not support variable data';

        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM public.variable_data_jobs
            WHERE id = NEW.variable_data_job_id
            AND order_item_id = NEW.order_item_id
            AND status IN (
                'validated',
                'processing',
                'completed'
            )
            AND total_rows = item_quantity
            AND valid_rows = total_rows
            AND invalid_rows = 0
        ) THEN

            RAISE EXCEPTION
                'CSV data must be fully validated and match quantity';

        END IF;

    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER validate_production_job_write
BEFORE INSERT OR UPDATE
ON public.production_jobs
FOR EACH ROW
EXECUTE FUNCTION public.validate_production_job();

-- ==========================================
-- 15. VALIDATE PRODUCTION FILE REFERENCES
-- ==========================================

CREATE FUNCTION public.validate_production_file()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    current_status public.order_status;
    current_payment public.payment_status;
    job_status TEXT;
    csv_job_id UUID;
    item_id UUID;
    approved_proof_id UUID;
    proof_required BOOLEAN;
BEGIN

    SELECT
        o.status,
        o.payment_status,
        pj.status,
        pj.variable_data_job_id,
        oi.id,
        pj.proof_id,
        oi.requires_proof
    INTO
        current_status,
        current_payment,
        job_status,
        csv_job_id,
        item_id,
        approved_proof_id,
        proof_required
    FROM public.production_jobs pj
    JOIN public.order_items oi
        ON oi.id = pj.order_item_id
    JOIN public.orders o
        ON o.id = oi.order_id
    WHERE pj.id = NEW.production_job_id
    FOR UPDATE OF o;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Production job not found';
    END IF;

    IF current_status <> 'production'
       OR current_payment <> 'paid'
       OR job_status <> 'processing' THEN

        RAISE EXCEPTION
            'Production file creation is not permitted';

    END IF;

    IF proof_required AND (
        NOT public.is_item_proof_approved(item_id)
        OR approved_proof_id IS DISTINCT FROM (
            SELECT id
            FROM public.artwork_proofs
            WHERE order_item_id = item_id
            ORDER BY version_number DESC
            LIMIT 1
        )
    ) THEN

        RAISE EXCEPTION
            'Production proof is not approved';

    END IF;

    IF NEW.variable_data_row_id IS NOT NULL
       AND NOT EXISTS (
           SELECT 1
           FROM public.variable_data_rows
           WHERE id = NEW.variable_data_row_id
           AND variable_data_job_id = csv_job_id
           AND validation_status = 'valid'
       ) THEN

        RAISE EXCEPTION
            'Invalid variable data row';

    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER validate_production_file_insert
BEFORE INSERT ON public.production_files
FOR EACH ROW
EXECUTE FUNCTION public.validate_production_file();

-- ==========================================
-- 16. UPDATED_AT TRIGGERS
-- ==========================================

DO $$
DECLARE
    table_name TEXT;
BEGIN

    FOREACH table_name IN ARRAY ARRAY[
        'variable_data_jobs',
        'variable_data_rows',
        'production_jobs'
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
-- 17. ROW LEVEL SECURITY AND PERMISSIONS
-- ==========================================

DO $$
DECLARE
    table_name TEXT;
BEGIN

    FOREACH table_name IN ARRAY ARRAY[
        'artwork_proofs',
        'proof_reviews',
        'variable_data_jobs',
        'variable_data_rows',
        'production_jobs',
        'production_files',
        'production_job_logs'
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

REVOKE ALL ON FUNCTION
    public.is_item_proof_approved(UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.is_item_proof_approved(UUID)
TO service_role;

-- Protect audit records from normal
-- service-role update and delete operations.

REVOKE UPDATE, DELETE, TRUNCATE
ON public.artwork_proofs, public.proof_reviews
FROM service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
