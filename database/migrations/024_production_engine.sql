BEGIN;

-- Proof reviews are tied to a content-addressed immutable design snapshot.
ALTER TABLE public.artwork_proofs
    ADD COLUMN IF NOT EXISTS production_source_snapshot JSONB,
    ADD COLUMN IF NOT EXISTS production_source_sha256 TEXT;
ALTER TABLE public.artwork_proofs
    ADD CONSTRAINT artwork_proofs_source_snapshot_object
        CHECK (production_source_snapshot IS NULL OR jsonb_typeof(production_source_snapshot) = 'object'),
    ADD CONSTRAINT artwork_proofs_source_sha256_format
        CHECK (production_source_sha256 IS NULL OR production_source_sha256 ~ '^[a-f0-9]{64}$');

ALTER TABLE public.variable_data_jobs
    ADD COLUMN IF NOT EXISTS design_version_id UUID REFERENCES public.design_versions(id);
UPDATE public.variable_data_jobs vdj
SET design_version_id = oi.design_version_id
FROM public.order_items oi
WHERE vdj.order_item_id = oi.id AND vdj.design_version_id IS NULL;
CREATE INDEX IF NOT EXISTS idx_variable_jobs_design_version
    ON public.variable_data_jobs (design_version_id, status);

ALTER TABLE public.production_jobs
    ADD COLUMN IF NOT EXISTS design_version_id UUID REFERENCES public.design_versions(id),
    ADD COLUMN IF NOT EXISTS production_source_snapshot JSONB,
    ADD COLUMN IF NOT EXISTS production_source_sha256 TEXT,
    ADD COLUMN IF NOT EXISTS worker_id TEXT,
    ADD COLUMN IF NOT EXISTS lease_token UUID,
    ADD COLUMN IF NOT EXISTS lease_expires_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS heartbeat_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS attempt_id UUID,
    ADD COLUMN IF NOT EXISTS next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ADD COLUMN IF NOT EXISTS retry_of_job_id UUID REFERENCES public.production_jobs(id),
    ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS max_attempts INTEGER NOT NULL DEFAULT 3,
    ADD COLUMN IF NOT EXISTS cancel_requested_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS error_category TEXT;
UPDATE public.production_jobs pj
SET design_version_id = COALESCE(
    (SELECT ap.design_version_id FROM public.artwork_proofs ap WHERE ap.id = pj.proof_id),
    (SELECT oi.design_version_id FROM public.order_items oi WHERE oi.id = pj.order_item_id)
)
WHERE pj.design_version_id IS NULL;
UPDATE public.production_jobs
SET status = 'failed', error_category = 'WORKER_INTERRUPTED',
    error_message = 'Job was processing before the production worker lease system was installed.',
    failed_units = total_units, updated_at = NOW()
WHERE status = 'processing';
ALTER TABLE public.production_jobs
    ADD CONSTRAINT production_jobs_source_snapshot_object
        CHECK (production_source_snapshot IS NULL OR jsonb_typeof(production_source_snapshot) = 'object'),
    ADD CONSTRAINT production_jobs_source_sha256_format
        CHECK (production_source_sha256 IS NULL OR production_source_sha256 ~ '^[a-f0-9]{64}$'),
    ADD CONSTRAINT production_jobs_retry_bounds CHECK (retry_count >= 0 AND max_attempts BETWEEN 1 AND 10),
    ADD CONSTRAINT production_jobs_lease_consistency CHECK (
        (status = 'processing' AND worker_id IS NOT NULL AND lease_token IS NOT NULL AND lease_expires_at IS NOT NULL AND attempt_id IS NOT NULL)
        OR status <> 'processing'
    );
CREATE INDEX IF NOT EXISTS idx_production_jobs_claim
    ON public.production_jobs (status, priority, next_attempt_at, created_at);
CREATE INDEX IF NOT EXISTS idx_production_jobs_expired_lease
    ON public.production_jobs (lease_expires_at) WHERE status = 'processing';

ALTER TABLE public.production_files
    ADD COLUMN IF NOT EXISTS attempt_id UUID,
    ADD COLUMN IF NOT EXISTS production_source_sha256 TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_production_files_attempt_path
    ON public.production_files (production_job_id, attempt_id, storage_path)
    WHERE attempt_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_production_files_attempt
    ON public.production_files (production_job_id, attempt_id);

CREATE TABLE IF NOT EXISTS public.production_row_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    production_job_id UUID NOT NULL REFERENCES public.production_jobs(id),
    attempt_id UUID NOT NULL,
    variable_data_row_id UUID NOT NULL REFERENCES public.variable_data_rows(id),
    status TEXT NOT NULL CHECK (status IN ('processing', 'completed', 'failed', 'cancelled')),
    fitting_metadata JSONB NOT NULL DEFAULT '[]',
    error_category TEXT,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (production_job_id, attempt_id, variable_data_row_id),
    CHECK (jsonb_typeof(fitting_metadata) IN ('array', 'object'))
);
CREATE INDEX IF NOT EXISTS idx_production_row_results_job
    ON public.production_row_results (production_job_id, attempt_id, status);
ALTER TABLE public.production_row_results ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.production_row_results FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.production_row_results TO service_role;

-- Once a design version is tied to a proof or job, its version data and its
-- associated assets/placeholders cannot be edited in place.
CREATE OR REPLACE FUNCTION public.prevent_locked_production_source_mutation()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE v_version_id UUID;
BEGIN
    IF TG_TABLE_NAME = 'design_versions' THEN
        v_version_id := OLD.id;
    ELSIF TG_TABLE_NAME = 'design_assets' OR TG_TABLE_NAME = 'design_placeholders' THEN
        IF TG_OP = 'INSERT' THEN v_version_id := NEW.design_version_id; ELSE v_version_id := OLD.design_version_id; END IF;
    ELSIF TG_TABLE_NAME = 'artwork_uploads' THEN
        IF EXISTS (SELECT 1 FROM public.design_assets da JOIN public.artwork_proofs ap ON ap.design_version_id = da.design_version_id WHERE da.artwork_upload_id = OLD.id)
           OR EXISTS (SELECT 1 FROM public.design_assets da JOIN public.production_jobs pj ON pj.design_version_id = da.design_version_id WHERE da.artwork_upload_id = OLD.id) THEN
            RAISE EXCEPTION 'Artwork asset is locked by an approved production source';
        END IF;
        IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
    ELSE
        IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
    END IF;
    IF EXISTS (SELECT 1 FROM public.artwork_proofs WHERE design_version_id = v_version_id)
       OR EXISTS (SELECT 1 FROM public.production_jobs WHERE design_version_id = v_version_id) THEN
        RAISE EXCEPTION 'Approved production source is immutable; create a new design version and obtain fresh approval';
    END IF;
    IF TG_OP = 'UPDATE' AND TG_TABLE_NAME IN ('design_assets', 'design_placeholders')
       AND NEW.design_version_id IS DISTINCT FROM OLD.design_version_id
       AND (EXISTS (SELECT 1 FROM public.artwork_proofs WHERE design_version_id = NEW.design_version_id)
         OR EXISTS (SELECT 1 FROM public.production_jobs WHERE design_version_id = NEW.design_version_id)) THEN
        RAISE EXCEPTION 'Cannot add source content to a locked design version';
    END IF;
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;
DROP TRIGGER IF EXISTS lock_production_design_versions ON public.design_versions;
CREATE TRIGGER lock_production_design_versions BEFORE UPDATE OR DELETE ON public.design_versions
    FOR EACH ROW EXECUTE FUNCTION public.prevent_locked_production_source_mutation();
DROP TRIGGER IF EXISTS lock_production_design_assets ON public.design_assets;
CREATE TRIGGER lock_production_design_assets BEFORE INSERT OR UPDATE OR DELETE ON public.design_assets
    FOR EACH ROW EXECUTE FUNCTION public.prevent_locked_production_source_mutation();
DROP TRIGGER IF EXISTS lock_production_design_placeholders ON public.design_placeholders;
CREATE TRIGGER lock_production_design_placeholders BEFORE INSERT OR UPDATE OR DELETE ON public.design_placeholders
    FOR EACH ROW EXECUTE FUNCTION public.prevent_locked_production_source_mutation();
DROP TRIGGER IF EXISTS lock_production_artwork_uploads ON public.artwork_uploads;
CREATE TRIGGER lock_production_artwork_uploads BEFORE UPDATE OR DELETE ON public.artwork_uploads
    FOR EACH ROW EXECUTE FUNCTION public.prevent_locked_production_source_mutation();

CREATE OR REPLACE FUNCTION public.set_variable_job_design_version()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT design_version_id INTO NEW.design_version_id FROM public.order_items WHERE id = NEW.order_item_id;
    ELSIF OLD.design_version_id IS NOT NULL AND NEW.design_version_id IS DISTINCT FROM OLD.design_version_id THEN
        RAISE EXCEPTION 'Variable-data batches are bound to the design version used during upload';
    END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS bind_variable_job_design_version ON public.variable_data_jobs;
CREATE TRIGGER bind_variable_job_design_version BEFORE INSERT OR UPDATE OF design_version_id ON public.variable_data_jobs
    FOR EACH ROW EXECUTE FUNCTION public.set_variable_job_design_version();

CREATE OR REPLACE FUNCTION public.validate_proof_source_snapshot()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE v_design public.design_versions%ROWTYPE; v_asset_count INTEGER; v_snap_asset_count INTEGER;
BEGIN
    SELECT * INTO v_design FROM public.design_versions WHERE id = NEW.design_version_id;
    IF NOT FOUND OR NEW.production_source_snapshot IS NULL OR NEW.production_source_sha256 IS NULL THEN
        RAISE EXCEPTION 'Proof must include a content-addressed approved production source snapshot';
    END IF;
    IF NEW.production_source_snapshot->>'designVersionId' IS DISTINCT FROM NEW.design_version_id::TEXT
       OR (NEW.production_source_snapshot->>'widthMm')::NUMERIC IS DISTINCT FROM v_design.width_mm
       OR (NEW.production_source_snapshot->>'heightMm')::NUMERIC IS DISTINCT FROM v_design.height_mm
       OR (NEW.production_source_snapshot->>'bleedMm')::NUMERIC IS DISTINCT FROM v_design.bleed_mm
       OR (NEW.production_source_snapshot->>'printDpi')::INTEGER IS DISTINCT FROM v_design.print_dpi
       OR NEW.production_source_snapshot->>'sourceSha256' IS DISTINCT FROM NEW.production_source_sha256 THEN
        RAISE EXCEPTION 'Proof source snapshot does not match its immutable design version';
    END IF;
    SELECT COUNT(*) INTO v_asset_count FROM public.design_assets WHERE design_version_id = NEW.design_version_id;
    SELECT jsonb_array_length(COALESCE(NEW.production_source_snapshot->'assets', '[]'::JSONB)) INTO v_snap_asset_count;
    IF v_asset_count <> v_snap_asset_count THEN RAISE EXCEPTION 'Proof source snapshot artwork asset list is incomplete'; END IF;
    RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS validate_proof_source_snapshot ON public.artwork_proofs;
CREATE TRIGGER validate_proof_source_snapshot BEFORE INSERT ON public.artwork_proofs
    FOR EACH ROW EXECUTE FUNCTION public.validate_proof_source_snapshot();

CREATE OR REPLACE FUNCTION public.assert_production_job_eligible(p_job_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_job public.production_jobs%ROWTYPE;
    v_item public.order_items%ROWTYPE;
    v_order public.orders%ROWTYPE;
    v_latest_proof UUID;
    v_csv public.variable_data_jobs%ROWTYPE;
    v_placeholder_count INTEGER;
BEGIN
    SELECT * INTO v_job FROM public.production_jobs WHERE id = p_job_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Production job not found'; END IF;
    SELECT * INTO v_item FROM public.order_items WHERE id = v_job.order_item_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Order item not found'; END IF;
    SELECT * INTO v_order FROM public.orders WHERE id = v_item.order_id;
    IF NOT FOUND OR v_order.payment_status <> 'paid' OR v_order.status <> 'production' OR v_order.archived_at IS NOT NULL THEN
        RAISE EXCEPTION 'Order is not eligible for production';
    END IF;
    IF v_item.design_version_id IS NULL OR v_job.design_version_id IS DISTINCT FROM v_item.design_version_id THEN
        RAISE EXCEPTION 'Production job does not reference the current saved design version';
    END IF;
    IF v_job.production_source_snapshot IS NULL OR v_job.production_source_sha256 IS NULL THEN
        RAISE EXCEPTION 'Production job has no verified source snapshot; publish a fresh proof or create a new job';
    END IF;
    IF v_job.production_source_snapshot->'artwork'->>'sourceSha256' IS DISTINCT FROM v_job.production_source_snapshot->>'artworkSourceSha256'
       OR v_job.production_source_snapshot->'artwork'->>'designVersionId' IS DISTINCT FROM v_job.design_version_id::TEXT THEN
        RAISE EXCEPTION 'Production artwork source checksum does not match its immutable design snapshot';
    END IF;
    IF v_item.requires_proof THEN
        SELECT id INTO v_latest_proof FROM public.artwork_proofs WHERE order_item_id = v_item.id ORDER BY version_number DESC LIMIT 1;
        IF v_latest_proof IS NULL OR v_job.proof_id IS DISTINCT FROM v_latest_proof OR NOT public.is_item_proof_approved(v_item.id) THEN
            RAISE EXCEPTION 'The latest artwork proof is not approved for production';
        END IF;
        IF NOT EXISTS (
            SELECT 1 FROM public.artwork_proofs ap
            WHERE ap.id = v_latest_proof
              AND ap.production_source_sha256 = v_job.production_source_snapshot->>'artworkSourceSha256'
              AND ap.production_source_snapshot->>'designVersionId' = v_job.design_version_id::TEXT
        ) THEN RAISE EXCEPTION 'Production artwork source differs from the customer-approved proof source'; END IF;
    ELSIF v_job.proof_id IS NOT NULL THEN
        RAISE EXCEPTION 'Production job references an unnecessary proof';
    END IF;
    SELECT COUNT(*) INTO v_placeholder_count FROM public.design_placeholders WHERE design_version_id = v_job.design_version_id;
    IF v_item.supports_variable_data AND v_placeholder_count > 0 AND v_job.job_type <> 'variable_data' THEN
        RAISE EXCEPTION 'This design requires validated variable data';
    END IF;
    IF v_job.job_type = 'variable_data' THEN
        SELECT * INTO v_csv FROM public.variable_data_jobs WHERE id = v_job.variable_data_job_id;
        IF NOT FOUND OR v_csv.order_item_id <> v_item.id OR v_csv.design_version_id <> v_job.design_version_id
           OR v_csv.status <> 'validated' OR v_csv.total_rows <> v_item.quantity
           OR v_csv.valid_rows <> v_csv.total_rows OR v_csv.invalid_rows <> 0 THEN
            RAISE EXCEPTION 'CSV batch is not validated for this design version and order quantity';
        END IF;
        IF v_job.production_source_snapshot->'variableData'->>'id' IS DISTINCT FROM v_csv.id::TEXT
           OR v_job.production_source_snapshot->'variableData'->>'fileSha256' IS DISTINCT FROM v_csv.file_sha256 THEN
            RAISE EXCEPTION 'Production job CSV batch differs from its approved source snapshot';
        END IF;
        IF (SELECT COUNT(*) FROM public.variable_data_rows WHERE variable_data_job_id = v_csv.id AND validation_status = 'valid') <> v_item.quantity
           OR EXISTS (SELECT 1 FROM public.variable_data_rows WHERE variable_data_job_id = v_csv.id AND validation_status <> 'valid') THEN RAISE EXCEPTION 'CSV batch contains invalid or missing data rows'; END IF;
    ELSIF v_job.variable_data_job_id IS NOT NULL THEN
        RAISE EXCEPTION 'Single production job cannot reference a CSV batch';
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_create_production_job(
    p_admin_id UUID, p_order_item_id UUID, p_job_type TEXT, p_proof_id UUID,
    p_variable_data_job_id UUID, p_output_formats TEXT[], p_priority INTEGER,
    p_assigned_to UUID, p_production_source_snapshot JSONB, p_production_source_sha256 TEXT
)
RETURNS public.production_jobs
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_item public.order_items%ROWTYPE; v_order public.orders%ROWTYPE;
    v_job public.production_jobs%ROWTYPE; v_proof public.artwork_proofs%ROWTYPE;
    v_csv public.variable_data_jobs%ROWTYPE; v_source JSONB; v_source_sha TEXT;
    v_latest_proof UUID; v_placeholder_count INTEGER;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
    IF p_job_type NOT IN ('single', 'variable_data') OR p_priority NOT BETWEEN 1 AND 10
       OR p_output_formats IS NULL OR cardinality(p_output_formats) = 0 OR NOT (p_output_formats <@ ARRAY['pdf', 'png']) THEN
        RAISE EXCEPTION 'Invalid production job options';
    END IF;
    IF p_assigned_to IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_assigned_to AND role = 'admin') THEN RAISE EXCEPTION 'Assigned user must be an administrator'; END IF;
    IF p_production_source_snapshot IS NULL OR p_production_source_sha256 IS NULL OR jsonb_typeof(p_production_source_snapshot) <> 'object'
       OR p_production_source_sha256 !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Production source snapshot is invalid'; END IF;
    SELECT * INTO v_item FROM public.order_items WHERE id = p_order_item_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Order item not found'; END IF;
    SELECT * INTO v_order FROM public.orders WHERE id = v_item.order_id FOR UPDATE;
    IF v_order.payment_status <> 'paid' OR v_order.status <> 'production' OR v_order.archived_at IS NOT NULL THEN RAISE EXCEPTION 'Order must be paid, active and in production'; END IF;
    IF v_item.design_version_id IS NULL OR p_production_source_snapshot->'artwork'->>'designVersionId' IS DISTINCT FROM v_item.design_version_id::TEXT THEN RAISE EXCEPTION 'A matching saved design source is required'; END IF;
    SELECT COUNT(*) INTO v_placeholder_count FROM public.design_placeholders WHERE design_version_id = v_item.design_version_id;
    IF v_item.supports_variable_data AND v_placeholder_count > 0 AND p_job_type <> 'variable_data' THEN RAISE EXCEPTION 'This item requires a variable-data job'; END IF;
    IF v_item.requires_proof THEN
        SELECT id INTO v_latest_proof FROM public.artwork_proofs WHERE order_item_id = v_item.id ORDER BY version_number DESC LIMIT 1;
        IF v_latest_proof IS NULL OR p_proof_id IS DISTINCT FROM v_latest_proof OR NOT public.is_item_proof_approved(v_item.id) THEN RAISE EXCEPTION 'The latest proof must be approved and selected'; END IF;
        SELECT * INTO v_proof FROM public.artwork_proofs WHERE id = v_latest_proof;
        IF v_proof.production_source_snapshot IS NULL OR v_proof.production_source_sha256 IS NULL THEN RAISE EXCEPTION 'This proof predates source snapshots; publish a fresh proof before production'; END IF;
        IF p_production_source_snapshot->'artworkSourceSha256' <> to_jsonb(v_proof.production_source_sha256) THEN RAISE EXCEPTION 'Selected proof is approved for a different production source'; END IF;
        v_source := p_production_source_snapshot;
        v_source := jsonb_set(v_source, '{artwork}', v_proof.production_source_snapshot, TRUE);
        v_source := jsonb_set(v_source, '{artworkSourceSha256}', to_jsonb(v_proof.production_source_sha256), TRUE);
    ELSE
        IF p_proof_id IS NOT NULL THEN RAISE EXCEPTION 'This item does not require a proof'; END IF;
        v_source := p_production_source_snapshot;
    END IF;
    v_source_sha := p_production_source_sha256;
    IF p_job_type = 'variable_data' THEN
        SELECT * INTO v_csv FROM public.variable_data_jobs WHERE id = p_variable_data_job_id;
        IF NOT FOUND OR NOT v_item.supports_variable_data OR v_csv.order_item_id <> v_item.id OR v_csv.design_version_id <> v_item.design_version_id
           OR v_csv.status <> 'validated' OR v_csv.total_rows <> v_item.quantity OR v_csv.valid_rows <> v_csv.total_rows OR v_csv.invalid_rows <> 0 THEN
            RAISE EXCEPTION 'CSV must be validated for this design version and match the full ordered quantity';
        END IF;
        IF v_source->'variableData'->>'id' IS DISTINCT FROM v_csv.id::TEXT OR v_source->'variableData'->>'fileSha256' IS DISTINCT FROM v_csv.file_sha256 THEN
            RAISE EXCEPTION 'CSV batch differs from the submitted production source snapshot';
        END IF;
        IF (SELECT COUNT(*) FROM public.variable_data_rows WHERE variable_data_job_id = v_csv.id AND validation_status = 'valid') <> v_item.quantity
           OR EXISTS (SELECT 1 FROM public.variable_data_rows WHERE variable_data_job_id = v_csv.id AND validation_status <> 'valid') THEN RAISE EXCEPTION 'CSV batch contains invalid or missing data rows'; END IF;
    ELSIF p_variable_data_job_id IS NOT NULL OR v_source->>'variableData' IS NOT NULL THEN
        RAISE EXCEPTION 'Single production jobs cannot reference variable data';
    END IF;
    INSERT INTO public.production_jobs(order_item_id, proof_id, variable_data_job_id, job_type, status, priority, assigned_to, requested_by, output_formats, total_units, design_version_id, production_source_snapshot, production_source_sha256)
    VALUES (v_item.id, p_proof_id, p_variable_data_job_id, p_job_type, 'queued', p_priority, p_assigned_to, p_admin_id, p_output_formats, v_item.quantity, v_item.design_version_id, v_source, v_source_sha)
    RETURNING * INTO v_job;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details)
    VALUES (v_job.id, 'info', 'Production job queued', jsonb_build_object('priority', p_priority, 'priorityOrder', '1 is highest', 'sourceSha256', v_source_sha));
    INSERT INTO public.admin_activity_logs(admin_id, action, entity_type, entity_id, description, new_values)
    VALUES (p_admin_id, 'production_job_created', 'production_job', v_job.id, 'Production job queued', jsonb_build_object('order_item_id', v_item.id, 'job_type', p_job_type, 'priority', p_priority));
    RETURN v_job;
END;
$$;

CREATE OR REPLACE FUNCTION public.production_claim_next_job(p_worker_id TEXT, p_lease_seconds INTEGER, p_max_attempts INTEGER)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE; v_item public.order_items%ROWTYPE; v_order public.orders%ROWTYPE; v_design public.design_versions%ROWTYPE;
BEGIN
    IF NULLIF(BTRIM(p_worker_id), '') IS NULL OR length(p_worker_id) > 160 OR p_lease_seconds NOT BETWEEN 30 AND 900 OR p_max_attempts NOT BETWEEN 1 AND 10 THEN RAISE EXCEPTION 'Invalid worker claim settings'; END IF;
    WITH expired AS (
        UPDATE public.production_jobs pj SET status = 'failed', error_category = 'WORKER_INTERRUPTED',
            error_message = 'Worker lease expired; no worker retained ownership.',
            failed_units = LEAST(pj.total_units, GREATEST(pj.failed_units, pj.total_units - pj.processed_units)),
            worker_id = NULL, lease_token = NULL, lease_expires_at = NULL, heartbeat_at = NULL, cancel_requested_at = NULL, updated_at = NOW()
        WHERE pj.status = 'processing' AND pj.lease_expires_at < NOW()
        RETURNING pj.id, pj.variable_data_job_id, pj.attempt_id
    )
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details)
    SELECT id, 'error', 'Worker lease expired; attempt stopped safely', jsonb_build_object('category', 'WORKER_INTERRUPTED', 'attemptId', attempt_id) FROM expired;
    UPDATE public.production_row_results r SET status = 'failed', error_category = 'WORKER_INTERRUPTED', error_message = 'Worker lease expired', updated_at = NOW()
    WHERE r.status = 'processing' AND EXISTS (SELECT 1 FROM public.production_jobs pj WHERE pj.id = r.production_job_id AND pj.status = 'failed' AND pj.error_category = 'WORKER_INTERRUPTED' AND pj.attempt_id = r.attempt_id);
    UPDATE public.variable_data_rows vdr SET processing_status = 'failed', error_message = 'Worker lease expired', processed_at = NOW(), updated_at = NOW()
    WHERE vdr.processing_status IN ('processing', 'pending') AND EXISTS (
      SELECT 1 FROM public.production_jobs pj WHERE pj.variable_data_job_id = vdr.variable_data_job_id AND pj.status = 'failed' AND pj.error_category = 'WORKER_INTERRUPTED'
    );
    SELECT * INTO v_job FROM public.production_jobs pj WHERE pj.status = 'queued' AND pj.next_attempt_at <= NOW() ORDER BY pj.priority ASC, pj.created_at ASC FOR UPDATE SKIP LOCKED LIMIT 1;
    IF NOT FOUND THEN RETURN NULL; END IF;
    BEGIN
        PERFORM public.assert_production_job_eligible(v_job.id);
    EXCEPTION WHEN OTHERS THEN
        UPDATE public.production_jobs SET status = 'failed', error_category = 'ELIGIBILITY_FAILED', error_message = 'Production eligibility changed before worker claim.', failed_units = total_units, updated_at = NOW() WHERE id = v_job.id;
        INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (v_job.id, 'error', 'Job failed preflight eligibility at claim', jsonb_build_object('category', 'ELIGIBILITY_FAILED'));
        RETURN NULL;
    END;
    IF v_job.attempt_count >= LEAST(v_job.max_attempts, p_max_attempts) THEN
        UPDATE public.production_jobs SET status = 'failed', error_category = 'MAX_ATTEMPTS', error_message = 'The configured worker attempt limit was reached.', failed_units = total_units, updated_at = NOW() WHERE id = v_job.id;
        INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (v_job.id, 'error', 'Worker attempt limit reached', jsonb_build_object('category', 'MAX_ATTEMPTS'));
        RETURN NULL;
    END IF;
    UPDATE public.production_jobs SET status = 'processing', worker_id = p_worker_id, lease_token = gen_random_uuid(), attempt_id = gen_random_uuid(),
        lease_expires_at = NOW() + make_interval(secs => p_lease_seconds), heartbeat_at = NOW(), started_at = COALESCE(started_at, NOW()),
        attempt_count = attempt_count + 1, max_attempts = LEAST(max_attempts, p_max_attempts), processed_units = 0, failed_units = 0,
        error_message = NULL, error_category = NULL, updated_at = NOW()
    WHERE id = v_job.id RETURNING * INTO v_job;
    IF v_job.job_type = 'variable_data' THEN
        UPDATE public.variable_data_rows SET processing_status = 'pending', error_message = NULL, fitting_metadata = '{}', processed_at = NULL, updated_at = NOW()
        WHERE variable_data_job_id = v_job.variable_data_job_id AND validation_status = 'valid';
    END IF;
    SELECT * INTO v_item FROM public.order_items WHERE id = v_job.order_item_id;
    SELECT * INTO v_order FROM public.orders WHERE id = v_item.order_id;
    SELECT * INTO v_design FROM public.design_versions WHERE id = v_job.design_version_id;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details)
    VALUES (v_job.id, 'info', 'Production attempt claimed by worker', jsonb_build_object('workerId', p_worker_id, 'attemptId', v_job.attempt_id, 'attempt', v_job.attempt_count));
    RETURN to_jsonb(v_job) || jsonb_build_object(
        'order_item', jsonb_build_object('id', v_item.id, 'product_name', v_item.product_name, 'quantity', v_item.quantity, 'requires_proof', v_item.requires_proof, 'supports_variable_data', v_item.supports_variable_data, 'design_version_id', v_item.design_version_id, 'product_id', v_item.product_id),
        'order', jsonb_build_object('id', v_order.id, 'order_number', v_order.order_number, 'status', v_order.status, 'payment_status', v_order.payment_status, 'archived_at', v_order.archived_at), 'design_version', to_jsonb(v_design)
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.production_heartbeat(p_job_id UUID, p_lease_token UUID, p_worker_id TEXT, p_lease_seconds INTEGER)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE;
BEGIN
    IF p_lease_seconds NOT BETWEEN 30 AND 900 THEN RAISE EXCEPTION 'Invalid worker lease duration'; END IF;
    SELECT * INTO v_job FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND OR v_job.status <> 'processing' OR v_job.lease_token IS DISTINCT FROM p_lease_token
       OR v_job.worker_id IS DISTINCT FROM p_worker_id OR v_job.lease_expires_at <= NOW() THEN
        RAISE EXCEPTION 'Worker lease was lost';
    END IF;
    UPDATE public.production_jobs SET heartbeat_at = NOW(), lease_expires_at = NOW() + make_interval(secs => p_lease_seconds), updated_at = NOW() WHERE id = p_job_id RETURNING * INTO v_job;
    RETURN v_job.cancel_requested_at IS NOT NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.production_assert_lease(p_job_id UUID, p_lease_token UUID)
RETURNS public.production_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE;
BEGIN
    SELECT * INTO v_job FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND OR v_job.status <> 'processing' OR v_job.lease_token IS DISTINCT FROM p_lease_token OR v_job.lease_expires_at <= NOW() THEN RAISE EXCEPTION 'Worker lease was lost'; END IF;
    IF v_job.cancel_requested_at IS NOT NULL THEN RAISE EXCEPTION 'Production cancellation was requested'; END IF;
    PERFORM public.assert_production_job_eligible(p_job_id);
    RETURN v_job;
END;
$$;

CREATE OR REPLACE FUNCTION public.production_write_log(p_job_id UUID, p_lease_token UUID, p_level TEXT, p_message TEXT, p_details JSONB DEFAULT '{}'::JSONB)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE; v_log_id UUID;
BEGIN
    v_job := public.production_assert_lease(p_job_id, p_lease_token);
    IF p_level NOT IN ('info', 'warning', 'error', 'success') OR NULLIF(BTRIM(p_message), '') IS NULL OR jsonb_typeof(COALESCE(p_details, '{}'::JSONB)) <> 'object' THEN RAISE EXCEPTION 'Invalid production log entry'; END IF;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (p_job_id, p_level, LEFT(p_message, 1000), COALESCE(p_details, '{}'::JSONB)) RETURNING id INTO v_log_id;
    RETURN v_log_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.production_record_row(p_job_id UUID, p_lease_token UUID, p_row_id UUID, p_status TEXT, p_fitting_metadata JSONB DEFAULT '[]'::JSONB, p_error_category TEXT DEFAULT NULL, p_error_message TEXT DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE; v_csv_row public.variable_data_rows%ROWTYPE; v_done INTEGER; v_failed INTEGER; v_result public.production_row_results%ROWTYPE;
BEGIN
    v_job := public.production_assert_lease(p_job_id, p_lease_token);
    IF v_job.job_type <> 'variable_data' OR p_status NOT IN ('processing', 'completed', 'failed') THEN RAISE EXCEPTION 'Invalid variable-data row operation'; END IF;
    SELECT * INTO v_csv_row FROM public.variable_data_rows WHERE id = p_row_id AND variable_data_job_id = v_job.variable_data_job_id FOR UPDATE;
    IF NOT FOUND OR v_csv_row.validation_status <> 'valid' THEN RAISE EXCEPTION 'Production row is not a valid row in the selected CSV batch'; END IF;
    IF jsonb_typeof(COALESCE(p_fitting_metadata, '[]'::JSONB)) NOT IN ('array', 'object') THEN RAISE EXCEPTION 'Invalid fitting metadata'; END IF;
    INSERT INTO public.production_row_results(production_job_id, attempt_id, variable_data_row_id, status, fitting_metadata, error_category, error_message)
    VALUES (p_job_id, v_job.attempt_id, p_row_id, p_status, COALESCE(p_fitting_metadata, '[]'::JSONB), p_error_category, LEFT(p_error_message, 1000))
    ON CONFLICT (production_job_id, attempt_id, variable_data_row_id) DO UPDATE SET status = EXCLUDED.status, fitting_metadata = EXCLUDED.fitting_metadata, error_category = EXCLUDED.error_category, error_message = EXCLUDED.error_message, updated_at = NOW()
    RETURNING * INTO v_result;
    UPDATE public.variable_data_rows SET processing_status = CASE WHEN p_status = 'processing' THEN 'processing' WHEN p_status = 'completed' THEN 'completed' ELSE 'failed' END,
      fitting_metadata = COALESCE(p_fitting_metadata, '[]'::JSONB), error_message = CASE WHEN p_status = 'failed' THEN LEFT(p_error_message, 1000) ELSE NULL END,
      processed_at = CASE WHEN p_status IN ('completed', 'failed') THEN NOW() ELSE NULL END, updated_at = NOW()
    WHERE id = p_row_id;
    SELECT COUNT(*) FILTER (WHERE status = 'completed')::INTEGER, COUNT(*) FILTER (WHERE status = 'failed')::INTEGER INTO v_done, v_failed
      FROM public.production_row_results WHERE production_job_id = p_job_id AND attempt_id = v_job.attempt_id;
    UPDATE public.production_jobs SET processed_units = v_done, failed_units = v_failed, heartbeat_at = NOW(), lease_expires_at = GREATEST(lease_expires_at, NOW() + INTERVAL '30 seconds'), updated_at = NOW() WHERE id = p_job_id;
    RETURN to_jsonb(v_result);
END;
$$;

CREATE OR REPLACE FUNCTION public.production_register_file(p_job_id UUID, p_lease_token UUID, p_file JSONB)
RETURNS public.production_files LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE; v_item public.order_items%ROWTYPE; v_order public.orders%ROWTYPE; v_file public.production_files%ROWTYPE; v_path TEXT; v_row_id UUID;
BEGIN
    v_job := public.production_assert_lease(p_job_id, p_lease_token);
    SELECT * INTO v_item FROM public.order_items WHERE id = v_job.order_item_id;
    SELECT * INTO v_order FROM public.orders WHERE id = v_item.order_id;
    v_path := p_file->>'storagePath';
    IF v_path IS NULL OR v_path !~ ('^production-files/[A-Za-z0-9_-]+/' || v_item.id::TEXT || '/' || v_job.id::TEXT || '/' || v_job.attempt_id::TEXT || '/([A-Za-z0-9_.-]+/)*[A-Za-z0-9_.-]+$') THEN RAISE EXCEPTION 'Production storage path does not match the current job attempt'; END IF;
    IF p_file->>'sha256' !~ '^[a-f0-9]{64}$' OR (p_file->>'sizeBytes')::BIGINT <= 0 OR jsonb_typeof(COALESCE(p_file->'metadata', '{}'::JSONB)) <> 'object' THEN RAISE EXCEPTION 'Production file checksum or metadata is invalid'; END IF;
    IF p_file->>'format' NOT IN ('pdf', 'png', 'zip') OR p_file->>'fileType' NOT IN ('print_ready', 'batch_archive', 'cut_path') THEN RAISE EXCEPTION 'Unsupported production file type'; END IF;
    IF (p_file->>'widthMm')::NUMERIC <= 0 OR (p_file->>'heightMm')::NUMERIC <= 0 OR (p_file->>'widthPx')::INTEGER <= 0 OR (p_file->>'heightPx')::INTEGER <= 0 OR (p_file->>'dpi')::INTEGER <= 0 OR (p_file->>'bleedMm')::NUMERIC < 0 THEN RAISE EXCEPTION 'Production file dimensions are invalid'; END IF;
    IF p_file->>'fileType' = 'batch_archive' AND (v_job.job_type <> 'variable_data' OR p_file->>'format' <> 'zip') THEN RAISE EXCEPTION 'Batch archive is valid only for variable-data jobs'; END IF;
    IF (p_file->>'format' = 'zip') IS DISTINCT FROM (p_file->>'fileType' = 'batch_archive') THEN RAISE EXCEPTION 'ZIP output must be registered as a batch archive'; END IF;
    IF p_file->>'rowId' IS NOT NULL AND p_file->>'rowId' <> 'null' THEN
        v_row_id := (p_file->>'rowId')::UUID;
        IF v_job.job_type <> 'variable_data' OR NOT EXISTS (SELECT 1 FROM public.variable_data_rows WHERE id = v_row_id AND variable_data_job_id = v_job.variable_data_job_id AND validation_status = 'valid') THEN RAISE EXCEPTION 'Production file row does not belong to the selected validated CSV'; END IF;
    END IF;
    SELECT * INTO v_file FROM public.production_files WHERE storage_bucket = 'production-files' AND storage_path = v_path;
    IF FOUND THEN
        IF v_file.production_job_id = p_job_id AND v_file.attempt_id = v_job.attempt_id AND v_file.file_sha256 = p_file->>'sha256' THEN RETURN v_file; END IF;
        RAISE EXCEPTION 'Production storage path is already registered to another artifact';
    END IF;
    INSERT INTO public.production_files(production_job_id, variable_data_row_id, file_name, file_format, file_type, storage_bucket, storage_path, file_size_bytes, file_sha256, width_mm, height_mm, width_px, height_px, dpi, bleed_mm, metadata, attempt_id, production_source_sha256)
    VALUES (p_job_id, v_row_id, p_file->>'fileName', p_file->>'format', p_file->>'fileType', 'production-files', v_path, (p_file->>'sizeBytes')::BIGINT, p_file->>'sha256', (p_file->>'widthMm')::NUMERIC, (p_file->>'heightMm')::NUMERIC, (p_file->>'widthPx')::INTEGER, (p_file->>'heightPx')::INTEGER, (p_file->>'dpi')::INTEGER, (p_file->>'bleedMm')::NUMERIC, COALESCE(p_file->'metadata', '{}'::JSONB), v_job.attempt_id, v_job.production_source_sha256)
    RETURNING * INTO v_file;
    RETURN v_file;
END;
$$;

CREATE OR REPLACE FUNCTION public.production_complete_job(p_job_id UUID, p_lease_token UUID, p_attempt_id UUID)
RETURNS public.production_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE; v_count INTEGER; v_failed INTEGER; v_expected INTEGER;
BEGIN
    SELECT * INTO v_job FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Production job not found'; END IF;
    IF v_job.status = 'completed' AND v_job.attempt_id = p_attempt_id THEN RETURN v_job; END IF;
    IF v_job.status <> 'processing' OR v_job.lease_token IS DISTINCT FROM p_lease_token OR v_job.attempt_id IS DISTINCT FROM p_attempt_id OR v_job.lease_expires_at <= NOW() THEN RAISE EXCEPTION 'Worker lease was lost'; END IF;
    IF v_job.cancel_requested_at IS NOT NULL THEN RAISE EXCEPTION 'Production cancellation was requested'; END IF;
    PERFORM public.assert_production_job_eligible(p_job_id);
    IF v_job.job_type = 'single' THEN
        IF EXISTS (SELECT 1 FROM unnest(v_job.output_formats) fmt WHERE NOT EXISTS (SELECT 1 FROM public.production_files pf WHERE pf.production_job_id = p_job_id AND pf.attempt_id = v_job.attempt_id AND pf.file_type = 'print_ready' AND pf.file_format = fmt)) THEN RAISE EXCEPTION 'Requested single-artwork output files are incomplete'; END IF;
        v_count := v_job.total_units; v_failed := 0;
    ELSE
        SELECT COUNT(*) FILTER (WHERE status = 'completed')::INTEGER, COUNT(*) FILTER (WHERE status = 'failed')::INTEGER INTO v_count, v_failed FROM public.production_row_results WHERE production_job_id = p_job_id AND attempt_id = v_job.attempt_id;
        SELECT total_rows INTO v_expected FROM public.variable_data_jobs WHERE id = v_job.variable_data_job_id;
        IF v_count <> v_expected OR COALESCE(v_failed, 0) <> 0 OR EXISTS (SELECT 1 FROM public.production_row_results WHERE production_job_id = p_job_id AND attempt_id = v_job.attempt_id AND status <> 'completed') THEN RAISE EXCEPTION 'Not all validated variable-data records completed successfully'; END IF;
        IF EXISTS (
            SELECT 1 FROM public.variable_data_rows vdr CROSS JOIN unnest(v_job.output_formats) fmt
            WHERE vdr.variable_data_job_id = v_job.variable_data_job_id AND vdr.validation_status = 'valid'
              AND NOT EXISTS (SELECT 1 FROM public.production_files pf WHERE pf.production_job_id = p_job_id AND pf.attempt_id = v_job.attempt_id AND pf.variable_data_row_id = vdr.id AND pf.file_type = 'print_ready' AND pf.file_format = fmt)
        ) THEN RAISE EXCEPTION 'One or more validated records is missing a requested output format'; END IF;
        IF NOT EXISTS (SELECT 1 FROM public.production_files WHERE production_job_id = p_job_id AND attempt_id = v_job.attempt_id AND file_type = 'batch_archive' AND file_format = 'zip') THEN RAISE EXCEPTION 'Variable-data batch ZIP is missing'; END IF;
        UPDATE public.variable_data_jobs SET status = 'completed', processed_rows = v_expected, failed_rows = 0, completed_at = NOW(), updated_at = NOW() WHERE id = v_job.variable_data_job_id;
        v_count := v_job.total_units; v_failed := 0;
    END IF;
    UPDATE public.production_jobs SET status = 'completed', processed_units = v_count, failed_units = 0, completed_at = NOW(), error_message = NULL, error_category = NULL,
      worker_id = NULL, lease_token = NULL, lease_expires_at = NULL, heartbeat_at = NOW(), cancel_requested_at = NULL, updated_at = NOW()
    WHERE id = p_job_id RETURNING * INTO v_job;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (p_job_id, 'success', 'All requested production outputs were generated and verified', jsonb_build_object('attemptId', p_attempt_id, 'sourceSha256', v_job.production_source_sha256, 'filesRegistered', (SELECT COUNT(*) FROM public.production_files WHERE production_job_id = p_job_id AND attempt_id = p_attempt_id)));
    RETURN v_job;
END;
$$;

CREATE OR REPLACE FUNCTION public.production_fail_job(p_job_id UUID, p_lease_token UUID, p_category TEXT, p_message TEXT, p_retryable BOOLEAN, p_retry_delay_seconds INTEGER)
RETURNS public.production_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE; v_retry BOOLEAN;
BEGIN
    SELECT * INTO v_job FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND OR v_job.status <> 'processing' OR v_job.lease_token IS DISTINCT FROM p_lease_token OR v_job.lease_expires_at <= NOW() THEN RAISE EXCEPTION 'Worker lease was lost'; END IF;
    IF v_job.cancel_requested_at IS NOT NULL THEN RAISE EXCEPTION 'Cancellation must be finalized through the worker cancellation checkpoint'; END IF;
    v_retry := COALESCE(p_retryable, FALSE) AND v_job.attempt_count < v_job.max_attempts AND p_retry_delay_seconds BETWEEN 1 AND 3600;
    UPDATE public.production_jobs SET status = CASE WHEN v_retry THEN 'queued' ELSE 'failed' END, next_attempt_at = CASE WHEN v_retry THEN NOW() + make_interval(secs => p_retry_delay_seconds) ELSE next_attempt_at END,
      error_category = LEFT(COALESCE(p_category, 'PRODUCTION_FAILURE'), 80), error_message = LEFT(COALESCE(NULLIF(p_message, ''), 'Production processing failed.'), 1000),
      worker_id = NULL, lease_token = NULL, lease_expires_at = NULL, heartbeat_at = NOW(), cancel_requested_at = NULL,
      failed_units = CASE WHEN v_job.job_type = 'variable_data' THEN (SELECT COUNT(*)::INTEGER FROM public.production_row_results WHERE production_job_id = p_job_id AND attempt_id = v_job.attempt_id AND status = 'failed') ELSE 0 END,
      updated_at = NOW()
    WHERE id = p_job_id RETURNING * INTO v_job;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (p_job_id, CASE WHEN v_retry THEN 'warning' ELSE 'error' END, 'Production attempt failed', jsonb_build_object('category', v_job.error_category, 'retryScheduled', v_retry, 'attempt', v_job.attempt_count));
    RETURN v_job;
END;
$$;

CREATE OR REPLACE FUNCTION public.production_finalize_cancel(p_job_id UUID, p_lease_token UUID)
RETURNS public.production_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE;
BEGIN
    SELECT * INTO v_job FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND OR v_job.status <> 'processing' OR v_job.lease_token IS DISTINCT FROM p_lease_token OR v_job.cancel_requested_at IS NULL OR v_job.lease_expires_at <= NOW() THEN RAISE EXCEPTION 'Cancellation checkpoint does not own the current worker lease'; END IF;
    UPDATE public.production_jobs SET status = 'cancelled', worker_id = NULL, lease_token = NULL, lease_expires_at = NULL, heartbeat_at = NOW(), updated_at = NOW() WHERE id = p_job_id RETURNING * INTO v_job;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (p_job_id, 'warning', 'Production stopped at a safe cancellation checkpoint', jsonb_build_object('attemptId', v_job.attempt_id, 'processedUnits', v_job.processed_units, 'failedUnits', v_job.failed_units));
    RETURN v_job;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_cancel_production_job(p_admin_id UUID, p_job_id UUID)
RETURNS public.production_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE; v_previous TEXT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
    SELECT * INTO v_job FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Production job not found'; END IF;
    v_previous := v_job.status;
    IF v_job.status = 'queued' THEN
        UPDATE public.production_jobs SET status = 'cancelled', updated_at = NOW() WHERE id = p_job_id RETURNING * INTO v_job;
        INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (p_job_id, 'warning', 'Queued job cancelled by administrator', '{}'::JSONB);
    ELSIF v_job.status = 'processing' THEN
        IF v_job.cancel_requested_at IS NULL THEN UPDATE public.production_jobs SET cancel_requested_at = NOW(), updated_at = NOW() WHERE id = p_job_id RETURNING * INTO v_job; END IF;
        INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (p_job_id, 'warning', 'Administrator requested cancellation; worker will stop at its next safe checkpoint', jsonb_build_object('workerId', v_job.worker_id));
    ELSE
        RAISE EXCEPTION 'Only queued or processing jobs can be cancelled';
    END IF;
    INSERT INTO public.admin_activity_logs(admin_id, action, entity_type, entity_id, description, old_values, new_values)
    VALUES (p_admin_id, 'production_job_cancelled', 'production_job', p_job_id, 'Production cancellation requested', jsonb_build_object('status', v_previous), jsonb_build_object('status', v_job.status, 'cancel_requested', v_job.cancel_requested_at IS NOT NULL));
    RETURN v_job;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_retry_production_job(p_admin_id UUID, p_job_id UUID)
RETURNS public.production_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_old public.production_jobs%ROWTYPE; v_new public.production_jobs%ROWTYPE;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
    SELECT * INTO v_old FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Production job not found'; END IF;
    IF v_old.status <> 'failed' THEN RAISE EXCEPTION 'Only failed jobs can be retried'; END IF;
    IF v_old.retry_count >= v_old.max_attempts THEN RAISE EXCEPTION 'Maximum administrator retry count reached'; END IF;
    PERFORM public.assert_production_job_eligible(v_old.id);
    INSERT INTO public.production_jobs(order_item_id, proof_id, variable_data_job_id, job_type, status, priority, assigned_to, requested_by, output_formats, total_units, attempt_count, design_version_id, production_source_snapshot, production_source_sha256, retry_of_job_id, retry_count, max_attempts)
    VALUES (v_old.order_item_id, v_old.proof_id, v_old.variable_data_job_id, v_old.job_type, 'queued', v_old.priority, v_old.assigned_to, p_admin_id, v_old.output_formats, v_old.total_units, 0, v_old.design_version_id, v_old.production_source_snapshot, v_old.production_source_sha256, v_old.id, v_old.retry_count + 1, v_old.max_attempts)
    RETURNING * INTO v_new;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (v_new.id, 'warning', 'Administrator retry queued as a new immutable job attempt', jsonb_build_object('previousJobId', v_old.id, 'retryCount', v_new.retry_count));
    INSERT INTO public.admin_activity_logs(admin_id, action, entity_type, entity_id, description, old_values, new_values)
    VALUES (p_admin_id, 'production_job_retried', 'production_job', v_new.id, 'Failed production job retried as a new attempt', jsonb_build_object('previous_job_id', v_old.id), jsonb_build_object('retry_count', v_new.retry_count));
    RETURN v_new;
END;
$$;

DROP FUNCTION IF EXISTS public.publish_artwork_proof(UUID, UUID, TEXT, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.publish_artwork_proof(
    p_order_item_id UUID, p_admin_id UUID, p_title TEXT, p_storage_path TEXT,
    p_file_sha256 TEXT, p_admin_notes TEXT, p_source_snapshot JSONB, p_source_sha256 TEXT
)
RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_order public.orders%ROWTYPE; v_item public.order_items%ROWTYPE; v_proof public.artwork_proofs%ROWTYPE; v_version INTEGER;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN RAISE EXCEPTION 'Admin access required'; END IF;
    SELECT * INTO v_item FROM public.order_items WHERE id = p_order_item_id;
    IF NOT FOUND OR NOT v_item.requires_proof OR v_item.design_version_id IS NULL THEN RAISE EXCEPTION 'Proof is not available for this item'; END IF;
    SELECT * INTO v_order FROM public.orders WHERE id = v_item.order_id FOR UPDATE;
    IF v_order.payment_status <> 'paid' OR v_order.archived_at IS NOT NULL OR v_order.status NOT IN ('artwork','proof') THEN RAISE EXCEPTION 'Order is not ready for proof publication'; END IF;
    IF p_source_snapshot IS NULL OR p_source_sha256 IS NULL OR p_source_sha256 !~ '^[a-f0-9]{64}$' OR p_source_snapshot->>'sourceSha256' IS DISTINCT FROM p_source_sha256 OR p_source_snapshot->>'designVersionId' IS DISTINCT FROM v_item.design_version_id::TEXT THEN RAISE EXCEPTION 'Proof must be bound to the saved design source'; END IF;
    SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_version FROM public.artwork_proofs WHERE order_item_id = p_order_item_id;
    INSERT INTO public.artwork_proofs(order_item_id, design_version_id, version_number, title, storage_bucket, storage_path, file_sha256, admin_notes, created_by, production_source_snapshot, production_source_sha256)
    VALUES (p_order_item_id, v_item.design_version_id, v_version, p_title, 'order-proofs', p_storage_path, p_file_sha256, p_admin_notes, p_admin_id, p_source_snapshot, p_source_sha256)
    RETURNING * INTO v_proof;
    IF v_order.status = 'artwork' THEN UPDATE public.orders SET status = 'proof' WHERE id = v_order.id; END IF;
    INSERT INTO public.admin_activity_logs(admin_id, action, entity_type, entity_id, description)
    VALUES (p_admin_id, 'publish_proof', 'artwork_proof', v_proof.id, 'Published artwork proof version ' || v_version);
    RETURN to_jsonb(v_proof);
END;
$$;

-- The old eight-argument creator could enqueue work without a source snapshot.
DROP FUNCTION IF EXISTS public.admin_create_production_job(UUID, UUID, TEXT, UUID, UUID, TEXT[], INTEGER, UUID);
REVOKE ALL ON FUNCTION public.admin_create_production_job(UUID, UUID, TEXT, UUID, UUID, TEXT[], INTEGER, UUID, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_production_job(UUID, UUID, TEXT, UUID, UUID, TEXT[], INTEGER, UUID, JSONB, TEXT) TO service_role;
REVOKE ALL ON FUNCTION public.publish_artwork_proof(UUID, UUID, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.publish_artwork_proof(UUID, UUID, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT) TO service_role;
REVOKE ALL ON FUNCTION public.assert_production_job_eligible(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.production_claim_next_job(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.production_heartbeat(UUID, UUID, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.production_assert_lease(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.production_write_log(UUID, UUID, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.production_record_row(UUID, UUID, UUID, TEXT, JSONB, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.production_register_file(UUID, UUID, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.production_complete_job(UUID, UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.production_fail_job(UUID, UUID, TEXT, TEXT, BOOLEAN, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.production_finalize_cancel(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.production_claim_next_job(TEXT, INTEGER, INTEGER), public.production_heartbeat(UUID, UUID, TEXT, INTEGER), public.production_assert_lease(UUID, UUID), public.production_write_log(UUID, UUID, TEXT, TEXT, JSONB), public.production_record_row(UUID, UUID, UUID, TEXT, JSONB, TEXT, TEXT), public.production_register_file(UUID, UUID, JSONB), public.production_complete_job(UUID, UUID, UUID), public.production_fail_job(UUID, UUID, TEXT, TEXT, BOOLEAN, INTEGER), public.production_finalize_cancel(UUID, UUID) TO service_role;
COMMIT;


