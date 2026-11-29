BEGIN;

-- Queue ordering is ascending: priority 1 is highest, 10 is lowest.
CREATE INDEX IF NOT EXISTS idx_admin_variable_data_created
    ON public.variable_data_jobs (created_at DESC, id);
CREATE INDEX IF NOT EXISTS idx_admin_production_status_priority
    ON public.production_jobs (status, priority, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_production_logs_level
    ON public.production_job_logs (production_job_id, log_level, created_at DESC);

CREATE OR REPLACE VIEW public.admin_variable_data_summary AS
SELECT COUNT(*)::BIGINT AS total_batches,
       COUNT(*) FILTER (WHERE status = 'validated')::BIGINT AS validated_batches,
       COUNT(*) FILTER (WHERE status = 'validation_failed')::BIGINT AS invalid_batches,
       COUNT(*) FILTER (WHERE status = 'processing')::BIGINT AS processing_batches,
       COUNT(*) FILTER (WHERE status = 'completed')::BIGINT AS completed_batches,
       COALESCE(SUM(total_rows), 0)::BIGINT AS total_records
FROM public.variable_data_jobs;

CREATE OR REPLACE VIEW public.admin_production_summary AS
SELECT COUNT(*) FILTER (WHERE status = 'queued')::BIGINT AS queued,
       COUNT(*) FILTER (WHERE status = 'processing')::BIGINT AS processing,
       COUNT(*) FILTER (WHERE status = 'completed')::BIGINT AS completed,
       COUNT(*) FILTER (WHERE status = 'failed')::BIGINT AS failed,
       COUNT(*) FILTER (WHERE status = 'cancelled')::BIGINT AS cancelled,
       COALESCE(SUM(total_units), 0)::BIGINT AS "totalUnits"
FROM public.production_jobs;

CREATE OR REPLACE VIEW public.admin_variable_data_queue AS
SELECT vdj.*, oi.product_id, oi.product_name, oi.quantity AS order_quantity,
       o.id AS order_id, o.order_number, o.status AS order_status,
       o.payment_status, o.user_id, p.full_name AS customer_name,
       p.company_name AS customer_company
FROM public.variable_data_jobs vdj
JOIN public.order_items oi ON oi.id = vdj.order_item_id
JOIN public.orders o ON o.id = oi.order_id
LEFT JOIN public.profiles p ON p.id = o.user_id;

CREATE OR REPLACE VIEW public.admin_production_queue AS
SELECT pj.*, oi.product_name, oi.quantity AS item_quantity, o.id AS order_id,
       o.order_number, o.user_id, p.full_name AS customer_name
FROM public.production_jobs pj
JOIN public.order_items oi ON oi.id = pj.order_item_id
JOIN public.orders o ON o.id = oi.order_id
LEFT JOIN public.profiles p ON p.id = o.user_id;

REVOKE ALL ON public.admin_variable_data_summary, public.admin_production_summary,
    public.admin_variable_data_queue, public.admin_production_queue FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_variable_data_summary, public.admin_production_summary,
    public.admin_variable_data_queue, public.admin_production_queue TO service_role;

CREATE OR REPLACE FUNCTION public.admin_create_production_job(
    p_admin_id UUID,
    p_order_item_id UUID,
    p_job_type TEXT,
    p_proof_id UUID,
    p_variable_data_job_id UUID,
    p_output_formats TEXT[],
    p_priority INTEGER,
    p_assigned_to UUID DEFAULT NULL
)
RETURNS public.production_jobs
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    v_item public.order_items%ROWTYPE;
    v_order public.orders%ROWTYPE;
    v_job public.production_jobs%ROWTYPE;
    v_latest_proof UUID;
    v_has_placeholders BOOLEAN := FALSE;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;
    IF p_job_type NOT IN ('single', 'variable_data') OR p_priority NOT BETWEEN 1 AND 10
       OR p_output_formats IS NULL OR cardinality(p_output_formats) = 0
       OR NOT (p_output_formats <@ ARRAY['pdf', 'png']) THEN
        RAISE EXCEPTION 'Invalid production job options';
    END IF;
    IF p_assigned_to IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_assigned_to AND role = 'admin') THEN
        RAISE EXCEPTION 'Assigned user must be an administrator';
    END IF;
    SELECT * INTO v_item FROM public.order_items WHERE id = p_order_item_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Order item not found'; END IF;
    SELECT * INTO v_order FROM public.orders WHERE id = v_item.order_id FOR UPDATE;
    IF v_order.payment_status <> 'paid' OR v_order.status <> 'production' OR v_order.archived_at IS NOT NULL THEN
        RAISE EXCEPTION 'Order must be paid, active and in production';
    END IF;
    IF v_item.design_version_id IS NULL THEN RAISE EXCEPTION 'A saved design is required'; END IF;
    SELECT EXISTS (SELECT 1 FROM public.design_placeholders WHERE design_version_id = v_item.design_version_id) INTO v_has_placeholders;
    IF v_item.requires_proof THEN
        SELECT id INTO v_latest_proof FROM public.artwork_proofs WHERE order_item_id = v_item.id ORDER BY version_number DESC LIMIT 1;
        IF NOT public.is_item_proof_approved(v_item.id) OR p_proof_id IS DISTINCT FROM v_latest_proof THEN
            RAISE EXCEPTION 'The latest proof must be approved and selected';
        END IF;
    ELSIF p_proof_id IS NOT NULL THEN
        RAISE EXCEPTION 'This item does not require a proof';
    END IF;
    IF v_item.supports_variable_data AND v_has_placeholders AND p_job_type <> 'variable_data' THEN
        RAISE EXCEPTION 'This item requires a validated variable-data batch';
    END IF;
    IF p_job_type = 'variable_data' THEN
        IF NOT v_item.supports_variable_data OR p_variable_data_job_id IS NULL THEN RAISE EXCEPTION 'Variable data is not available for this item'; END IF;
        IF NOT EXISTS (SELECT 1 FROM public.variable_data_jobs WHERE id = p_variable_data_job_id AND order_item_id = v_item.id AND status = 'validated' AND total_rows = v_item.quantity AND valid_rows = v_item.quantity AND invalid_rows = 0) THEN
            RAISE EXCEPTION 'Selected CSV must be validated and match the order quantity';
        END IF;
    ELSIF p_variable_data_job_id IS NOT NULL THEN
        RAISE EXCEPTION 'Single jobs cannot reference a CSV batch';
    END IF;
    INSERT INTO public.production_jobs(order_item_id, proof_id, variable_data_job_id, job_type, status, priority, assigned_to, requested_by, output_formats, total_units)
    VALUES (v_item.id, p_proof_id, p_variable_data_job_id, p_job_type, 'queued', p_priority, p_assigned_to, p_admin_id, p_output_formats, v_item.quantity)
    RETURNING * INTO v_job;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details)
    VALUES (v_job.id, 'info', 'Production job queued by administrator', jsonb_build_object('priority', p_priority, 'priority_order', '1 is highest'));
    INSERT INTO public.admin_activity_logs(admin_id, action, entity_type, entity_id, description, new_values)
    VALUES (p_admin_id, 'production_job_created', 'production_job', v_job.id, 'Production job queued', jsonb_build_object('order_item_id', v_item.id, 'job_type', p_job_type, 'priority', p_priority, 'variable_data_job_id', p_variable_data_job_id));
    RETURN v_job;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_production_priority(p_admin_id UUID, p_job_id UUID, p_priority INTEGER)
RETURNS public.production_jobs
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE; v_old INTEGER;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
    IF p_priority NOT BETWEEN 1 AND 10 THEN RAISE EXCEPTION 'Priority must be between 1 and 10'; END IF;
    SELECT * INTO v_job FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Production job not found'; END IF;
    IF v_job.status <> 'queued' THEN RAISE EXCEPTION 'Only queued jobs can change priority'; END IF;
    v_old := v_job.priority;
    UPDATE public.production_jobs SET priority = p_priority, updated_at = NOW() WHERE id = p_job_id RETURNING * INTO v_job;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (p_job_id, 'info', 'Queue priority updated', jsonb_build_object('old_priority', v_old, 'new_priority', p_priority));
    INSERT INTO public.admin_activity_logs(admin_id, action, entity_type, entity_id, description, old_values, new_values) VALUES (p_admin_id, 'production_priority_updated', 'production_job', p_job_id, 'Queued production priority updated', jsonb_build_object('priority', v_old), jsonb_build_object('priority', p_priority));
    RETURN v_job;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_retry_production_job(p_admin_id UUID, p_job_id UUID)
RETURNS public.production_jobs
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_old public.production_jobs%ROWTYPE; v_new public.production_jobs%ROWTYPE;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
    SELECT * INTO v_old FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Production job not found'; END IF;
    IF v_old.status <> 'failed' THEN RAISE EXCEPTION 'Only failed jobs can be retried'; END IF;
    INSERT INTO public.production_jobs(order_item_id, proof_id, variable_data_job_id, job_type, status, priority, assigned_to, requested_by, output_formats, total_units, attempt_count)
    VALUES (v_old.order_item_id, v_old.proof_id, v_old.variable_data_job_id, v_old.job_type, 'queued', v_old.priority, v_old.assigned_to, p_admin_id, v_old.output_formats, v_old.total_units, v_old.attempt_count + 1)
    RETURNING * INTO v_new;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (v_new.id, 'warning', 'Retry queued as a new immutable attempt', jsonb_build_object('previous_job_id', v_old.id, 'attempt', v_new.attempt_count));
    INSERT INTO public.admin_activity_logs(admin_id, action, entity_type, entity_id, description, old_values, new_values) VALUES (p_admin_id, 'production_job_retried', 'production_job', v_new.id, 'Failed production job retried as a new attempt', jsonb_build_object('previous_job_id', v_old.id, 'status', v_old.status), jsonb_build_object('attempt', v_new.attempt_count, 'status', v_new.status));
    RETURN v_new;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_cancel_production_job(p_admin_id UUID, p_job_id UUID)
RETURNS public.production_jobs
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_job public.production_jobs%ROWTYPE;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
    SELECT * INTO v_job FROM public.production_jobs WHERE id = p_job_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Production job not found'; END IF;
    IF v_job.status <> 'queued' THEN RAISE EXCEPTION 'Only queued jobs can be cancelled; processing jobs require worker cancellation support'; END IF;
    UPDATE public.production_jobs SET status = 'cancelled', updated_at = NOW() WHERE id = p_job_id RETURNING * INTO v_job;
    INSERT INTO public.production_job_logs(production_job_id, log_level, message, details) VALUES (p_job_id, 'warning', 'Queued job cancelled by administrator', '{}'::jsonb);
    INSERT INTO public.admin_activity_logs(admin_id, action, entity_type, entity_id, description, old_values, new_values) VALUES (p_admin_id, 'production_job_cancelled', 'production_job', p_job_id, 'Queued production job cancelled', jsonb_build_object('status', 'queued'), jsonb_build_object('status', 'cancelled'));
    RETURN v_job;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_create_production_job(UUID, UUID, TEXT, UUID, UUID, TEXT[], INTEGER, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_set_production_priority(UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_retry_production_job(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_cancel_production_job(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_production_job(UUID, UUID, TEXT, UUID, UUID, TEXT[], INTEGER, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_production_priority(UUID, UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_retry_production_job(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_cancel_production_job(UUID, UUID) TO service_role;

COMMIT;
