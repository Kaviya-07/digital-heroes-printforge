BEGIN;

-- Fast queue/history lookups without duplicating workflow state.
CREATE INDEX IF NOT EXISTS idx_proofs_item_version_latest
    ON public.artwork_proofs (order_item_id, version_number DESC);
CREATE INDEX IF NOT EXISTS idx_proof_reviews_proof_reviewed
    ON public.proof_reviews (proof_id, reviewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_variable_jobs_item_status
    ON public.variable_data_jobs (order_item_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_product
    ON public.order_items (order_id, product_id);
CREATE INDEX IF NOT EXISTS idx_orders_active_proof_queue
    ON public.orders (updated_at DESC, status)
    WHERE archived_at IS NULL AND status <> 'cancelled';

CREATE OR REPLACE VIEW public.admin_artwork_queue
WITH (security_invoker = true)
AS
SELECT
    oi.id AS order_item_id,
    oi.order_id,
    o.order_number,
    o.user_id AS customer_id,
    COALESCE(NULLIF(BTRIM(p.full_name), ''), 'Customer') AS customer_name,
    p.company_name AS customer_company,
    oi.product_id,
    oi.product_name,
    oi.product_code,
    oi.quantity,
    oi.width_mm,
    oi.height_mm,
    o.payment_status,
    o.status AS order_status,
    o.archived_at,
    oi.requires_proof,
    oi.supports_variable_data,
    oi.design_version_id,
    latest.id AS latest_proof_id,
    latest.version_number AS latest_proof_version,
    latest.title AS latest_proof_title,
    latest.published_at AS latest_proof_published_at,
    review.decision AS latest_review_decision,
    review.comments AS latest_review_comments,
    review.reviewed_at AS latest_reviewed_at,
    CASE
        WHEN NOT oi.requires_proof THEN 'not_required'
        WHEN latest.id IS NULL THEN 'awaiting_artwork'
        WHEN review.decision = 'approved' THEN 'approved'
        WHEN review.decision = 'changes_requested' THEN 'changes_requested'
        ELSE 'pending_approval'
    END AS proof_status,
    GREATEST(o.updated_at, oi.created_at, latest.published_at, review.reviewed_at) AS updated_at
FROM public.order_items oi
JOIN public.orders o ON o.id = oi.order_id
LEFT JOIN public.profiles p ON p.id = o.user_id
LEFT JOIN LATERAL (
    SELECT ap.id, ap.version_number, ap.title, ap.published_at
    FROM public.artwork_proofs ap
    WHERE ap.order_item_id = oi.id
    ORDER BY ap.version_number DESC
    LIMIT 1
) latest ON TRUE
LEFT JOIN LATERAL (
    SELECT pr.decision, pr.comments, pr.reviewed_at
    FROM public.proof_reviews pr
    WHERE pr.proof_id = latest.id
    LIMIT 1
) review ON TRUE
WHERE o.status <> 'cancelled'
  AND o.archived_at IS NULL;

REVOKE ALL ON public.admin_artwork_queue FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_artwork_queue TO service_role;

-- Extend the existing production gate: preserve transition/payment/proof/job
-- checks and additionally require all applicable CSV batches to be validated.
CREATE OR REPLACE FUNCTION public.enforce_order_workflow()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NEW.archived_at IS NOT NULL
       AND (OLD.archived_at IS DISTINCT FROM NEW.archived_at)
       AND NEW.status NOT IN ('completed', 'cancelled') THEN
        RAISE EXCEPTION 'Only completed or cancelled orders may be archived';
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NEW.status <> 'order' THEN
            RAISE EXCEPTION 'New orders must begin at order status';
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.archived_at IS NOT NULL
       AND OLD.status IS DISTINCT FROM NEW.status
       AND NEW.status NOT IN ('cancelled') THEN
        RAISE EXCEPTION 'Archived orders cannot advance in the workflow';
    END IF;

    IF OLD.status IS DISTINCT FROM NEW.status AND NOT (
        (OLD.status = 'order' AND NEW.status IN ('artwork', 'cancelled')) OR
        (OLD.status = 'artwork' AND NEW.status IN ('proof', 'cancelled')) OR
        (OLD.status = 'proof' AND NEW.status IN ('artwork', 'production', 'cancelled')) OR
        (OLD.status = 'production' AND NEW.status IN ('completed', 'cancelled'))
    ) THEN
        RAISE EXCEPTION 'Invalid order status transition';
    END IF;

    IF NEW.status IN ('production', 'completed')
       AND OLD.status IS DISTINCT FROM NEW.status THEN
        IF NEW.archived_at IS NOT NULL OR NEW.status = 'cancelled' THEN
            RAISE EXCEPTION 'Archived or cancelled orders cannot enter production';
        END IF;
        IF NEW.payment_status <> 'paid' THEN
            RAISE EXCEPTION 'Payment must be verified before production';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM public.order_items WHERE order_id = NEW.id) THEN
            RAISE EXCEPTION 'Order has no items';
        END IF;
        IF EXISTS (
            SELECT 1 FROM public.order_items oi
            WHERE oi.order_id = NEW.id AND oi.requires_proof
              AND NOT public.is_item_proof_approved(oi.id)
        ) THEN
            RAISE EXCEPTION 'All required latest proofs must be approved';
        END IF;
        IF EXISTS (
            SELECT 1
            FROM public.order_items oi
            WHERE oi.order_id = NEW.id
              AND oi.supports_variable_data
              AND oi.design_version_id IS NOT NULL
              AND EXISTS (
                  SELECT 1 FROM public.design_placeholders dp
                  WHERE dp.design_version_id = oi.design_version_id
              )
              AND NOT EXISTS (
                  SELECT 1 FROM public.variable_data_jobs vdj
                  WHERE vdj.order_item_id = oi.id
                    AND vdj.status = 'validated'
                    AND vdj.total_rows = oi.quantity
                    AND vdj.valid_rows = oi.quantity
                    AND vdj.invalid_rows = 0
              )
        ) THEN
            RAISE EXCEPTION 'All required variable data must be validated before production';
        END IF;
    END IF;

    IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM NEW.status THEN
        IF EXISTS (
            SELECT 1 FROM public.order_items oi
            WHERE oi.order_id = NEW.id
              AND NOT EXISTS (
                  SELECT 1 FROM public.production_jobs pj
                  WHERE pj.order_item_id = oi.id AND pj.status = 'completed'
                    AND EXISTS (SELECT 1 FROM public.production_files pf WHERE pf.production_job_id = pj.id)
              )
        ) THEN
            RAISE EXCEPTION 'All order items must finish production';
        END IF;
        NEW.completed_at := NOW();
    END IF;

    IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM NEW.status THEN
        NEW.cancelled_at := NOW();
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_production_gate ON public.orders;
CREATE TRIGGER enforce_production_gate
BEFORE INSERT OR UPDATE
ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.enforce_order_workflow();

-- An already archived order cannot be started or published into proof review.
CREATE OR REPLACE FUNCTION public.validate_new_proof()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_status public.order_status;
    v_archived_at TIMESTAMPTZ;
    v_design_version_id UUID;
    v_next_version INTEGER;
BEGIN
    SELECT o.status, o.archived_at, oi.design_version_id
      INTO v_status, v_archived_at, v_design_version_id
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
     WHERE oi.id = NEW.order_item_id
     FOR UPDATE OF o;
    IF NOT FOUND THEN RAISE EXCEPTION 'Order item not found'; END IF;
    IF v_archived_at IS NOT NULL OR v_status NOT IN ('artwork', 'proof') THEN
        RAISE EXCEPTION 'Proofs can only be published for active artwork or proof orders';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = NEW.created_by AND role = 'admin') THEN
        RAISE EXCEPTION 'Only admins can publish proofs';
    END IF;
    IF NEW.design_version_id IS DISTINCT FROM v_design_version_id THEN
        RAISE EXCEPTION 'Proof design does not match order artwork';
    END IF;
    SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_version
      FROM public.artwork_proofs WHERE order_item_id = NEW.order_item_id;
    IF NEW.version_number <> v_next_version THEN RAISE EXCEPTION 'Invalid proof version number'; END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_archived_proof_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.artwork_proofs ap
        JOIN public.order_items oi ON oi.id = ap.order_item_id
        JOIN public.orders o ON o.id = oi.order_id
        WHERE ap.id = NEW.proof_id
          AND (o.archived_at IS NOT NULL OR o.status = 'cancelled')
    ) THEN
        RAISE EXCEPTION 'Archived or cancelled orders cannot receive proof reviews';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reject_archived_proof_review
    ON public.proof_reviews;
CREATE TRIGGER reject_archived_proof_review
BEFORE INSERT ON public.proof_reviews
FOR EACH ROW EXECUTE FUNCTION public.reject_archived_proof_review();

NOTIFY pgrst, 'reload schema';
COMMIT;
