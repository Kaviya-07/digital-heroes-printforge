
BEGIN;

-- ==========================================
-- CREATE VARIABLE DATA JOB
-- ==========================================

CREATE OR REPLACE FUNCTION
public.create_variable_data_job(
    p_order_item_id UUID,
    p_user_id UUID,
    p_file_name TEXT,
    p_storage_path TEXT,
    p_file_sha256 TEXT,
    p_column_headers JSONB,
    p_field_mapping JSONB,
    p_rows JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_item public.order_items%ROWTYPE;
    v_order public.orders%ROWTYPE;
    v_job public.variable_data_jobs%ROWTYPE;
    v_total INTEGER;
    v_valid INTEGER;
    v_invalid INTEGER;
BEGIN

    SELECT *
    INTO v_item
    FROM public.order_items
    WHERE id = p_order_item_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order item not found';
    END IF;

    SELECT *
    INTO v_order
    FROM public.orders
    WHERE id = v_item.order_id
    FOR UPDATE;

    IF v_order.user_id <> p_user_id
       AND NOT EXISTS (
           SELECT 1
           FROM public.profiles
           WHERE id = p_user_id
             AND role = 'admin'
       )
    THEN
        RAISE EXCEPTION 'Access denied';
    END IF;

    IF v_order.status NOT IN (
        'order',
        'artwork'
    ) THEN
        RAISE EXCEPTION
            'CSV changes are unavailable after proof publication';
    END IF;

    IF NOT v_item.supports_variable_data THEN
        RAISE EXCEPTION
            'Variable data is not supported';
    END IF;

    IF v_item.design_version_id IS NULL THEN
        RAISE EXCEPTION
            'Artwork design is required';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.artwork_proofs
        WHERE order_item_id = p_order_item_id
    ) THEN
        RAISE EXCEPTION
            'Published artwork cannot be modified';
    END IF;

    IF jsonb_typeof(p_rows) <> 'array' THEN
        RAISE EXCEPTION 'Invalid CSV rows';
    END IF;

    v_total := jsonb_array_length(p_rows);

    IF v_total < 1 OR v_total > 1000 THEN
        RAISE EXCEPTION 'Invalid CSV row count';
    END IF;

    SELECT COUNT(*)
    INTO v_valid
    FROM jsonb_array_elements(p_rows) AS r
    WHERE r->>'validationStatus' = 'valid';

    v_invalid := v_total - v_valid;

    -- Create batch job.

    INSERT INTO public.variable_data_jobs (
        order_item_id,
        uploaded_by,
        original_file_name,
        storage_bucket,
        storage_path,
        file_sha256,
        status,
        column_headers,
        field_mapping,
        total_rows,
        valid_rows,
        invalid_rows,
        error_message,
        validated_at
    )
    VALUES (
        p_order_item_id,
        p_user_id,
        p_file_name,
        'variable-data',
        p_storage_path,
        p_file_sha256,

        CASE
            WHEN v_invalid = 0
             AND v_total = v_item.quantity
            THEN 'validated'
            ELSE 'validation_failed'
        END,

        p_column_headers,
        p_field_mapping,
        v_total,
        v_valid,
        v_invalid,

        CASE
            WHEN v_total <> v_item.quantity
            THEN 'CSV row count must match order quantity'
            WHEN v_invalid > 0
            THEN 'CSV contains invalid records'
            ELSE NULL
        END,

        NOW()
    )
    RETURNING * INTO v_job;

    -- Insert individual records.

    INSERT INTO public.variable_data_rows (
        variable_data_job_id,
        row_number,
        row_data,
        merged_data,
        validation_status,
        validation_errors,
        processing_status
    )
    SELECT
        v_job.id,
        (r->>'rowNumber')::INTEGER,
        r->'rowData',
        r->'mergedData',
        r->>'validationStatus',
        r->'validationErrors',
        'pending'
    FROM jsonb_array_elements(p_rows) AS r;

    -- Supersede earlier validated CSV batches.

    IF v_job.status = 'validated' THEN

        UPDATE public.variable_data_jobs
        SET status = 'cancelled'
        WHERE order_item_id = p_order_item_id
          AND id <> v_job.id
          AND status = 'validated';

    END IF;

    RETURN to_jsonb(v_job);

END;
$$;


-- ==========================================
-- PROTECT CSV DATA AFTER PROOF PUBLICATION
-- ==========================================

CREATE OR REPLACE FUNCTION
public.protect_variable_data()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_item_id UUID;
    v_order_id UUID;
BEGIN

    IF TG_TABLE_NAME = 'variable_data_jobs' THEN

        v_item_id := OLD.order_item_id;

    ELSE

        SELECT order_item_id
        INTO v_item_id
        FROM public.variable_data_jobs
        WHERE id = OLD.variable_data_job_id;

    END IF;

    SELECT order_id
    INTO v_order_id
    FROM public.order_items
    WHERE id = v_item_id;

    PERFORM id
    FROM public.orders
    WHERE id = v_order_id
    FOR UPDATE;

    IF EXISTS (
        SELECT 1
        FROM public.artwork_proofs
        WHERE order_item_id = v_item_id
    ) THEN

        IF TG_OP = 'DELETE' THEN

            RAISE EXCEPTION
                'Published CSV records cannot be deleted';

        END IF;

        IF TG_TABLE_NAME = 'variable_data_jobs' THEN

            IF (
                to_jsonb(NEW) -
                ARRAY[
                    'status',
                    'processed_rows',
                    'failed_rows',
                    'error_message',
                    'started_at',
                    'completed_at',
                    'updated_at'
                ]
            ) IS DISTINCT FROM (
                to_jsonb(OLD) -
                ARRAY[
                    'status',
                    'processed_rows',
                    'failed_rows',
                    'error_message',
                    'started_at',
                    'completed_at',
                    'updated_at'
                ]
            ) THEN

                RAISE EXCEPTION
                    'Published CSV data is immutable';

            END IF;

        ELSE

            IF (
                to_jsonb(NEW) -
                ARRAY[
                    'processing_status',
                    'fitting_metadata',
                    'error_message',
                    'processed_at',
                    'updated_at'
                ]
            ) IS DISTINCT FROM (
                to_jsonb(OLD) -
                ARRAY[
                    'processing_status',
                    'fitting_metadata',
                    'error_message',
                    'processed_at',
                    'updated_at'
                ]
            ) THEN

                RAISE EXCEPTION
                    'Published CSV row is immutable';

            END IF;

        END IF;

    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER protect_variable_data_jobs
BEFORE UPDATE OR DELETE
ON public.variable_data_jobs
FOR EACH ROW
EXECUTE FUNCTION public.protect_variable_data();

CREATE TRIGGER protect_variable_data_rows
BEFORE UPDATE OR DELETE
ON public.variable_data_rows
FOR EACH ROW
EXECUTE FUNCTION public.protect_variable_data();


-- ==========================================
-- REQUIRE VALIDATED CSV BEFORE PROOF
-- ==========================================

CREATE OR REPLACE FUNCTION
public.require_validated_csv_for_proof()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_item public.order_items%ROWTYPE;
BEGIN

    SELECT *
    INTO v_item
    FROM public.order_items
    WHERE id = NEW.order_item_id;

    PERFORM id
    FROM public.orders
    WHERE id = v_item.order_id
    FOR UPDATE;

    IF v_item.supports_variable_data
       AND EXISTS (
           SELECT 1
           FROM public.design_placeholders
           WHERE design_version_id =
                 v_item.design_version_id
       )
       AND NOT EXISTS (
           SELECT 1
           FROM public.variable_data_jobs
           WHERE order_item_id = v_item.id
             AND status = 'validated'
             AND total_rows = v_item.quantity
             AND invalid_rows = 0
             AND valid_rows = total_rows
       )
    THEN

        RAISE EXCEPTION
            'Validated CSV is required before proof publication';

    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER require_csv_before_proof
BEFORE INSERT
ON public.artwork_proofs
FOR EACH ROW
EXECUTE FUNCTION
public.require_validated_csv_for_proof();


-- ==========================================
-- FUNCTION SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.create_variable_data_job(
    UUID, UUID, TEXT, TEXT,
    TEXT, JSONB, JSONB, JSONB
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.create_variable_data_job(
    UUID, UUID, TEXT, TEXT,
    TEXT, JSONB, JSONB, JSONB
)
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
