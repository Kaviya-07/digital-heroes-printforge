
BEGIN;

-- ==========================================
-- 1. START ARTWORK PREPARATION
-- ==========================================

CREATE OR REPLACE FUNCTION
public.start_order_artwork(
    p_order_id UUID,
    p_admin_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = p_admin_id
          AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;

    SELECT *
    INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found';
    END IF;

    IF v_order.payment_status <> 'paid' THEN
        RAISE EXCEPTION 'Payment is not confirmed';
    END IF;

    IF v_order.status <> 'order' THEN
        RAISE EXCEPTION 'Invalid order status';
    END IF;

    UPDATE public.orders
    SET status = 'artwork'
    WHERE id = p_order_id
    RETURNING * INTO v_order;

    INSERT INTO public.admin_activity_logs (
        admin_id,
        action,
        entity_type,
        entity_id,
        description
    )
    VALUES (
        p_admin_id,
        'start_artwork',
        'order',
        p_order_id,
        'Artwork preparation started'
    );

    RETURN to_jsonb(v_order);

END;
$$;


-- ==========================================
-- 2. PUBLISH NEW PROOF VERSION
-- ==========================================

CREATE OR REPLACE FUNCTION
public.publish_artwork_proof(
    p_order_item_id UUID,
    p_admin_id UUID,
    p_title TEXT,
    p_storage_path TEXT,
    p_file_sha256 TEXT,
    p_admin_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_item public.order_items%ROWTYPE;
    v_proof public.artwork_proofs%ROWTYPE;
    v_version INTEGER;
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = p_admin_id
          AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Admin access required';
    END IF;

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

    IF v_order.payment_status <> 'paid' THEN
        RAISE EXCEPTION 'Payment is not confirmed';
    END IF;

    IF v_order.status NOT IN (
        'artwork',
        'proof'
    ) THEN
        RAISE EXCEPTION 'Invalid order status';
    END IF;

    IF NOT v_item.requires_proof THEN
        RAISE EXCEPTION 'Proof is not required';
    END IF;

    SELECT COALESCE(MAX(version_number), 0) + 1
    INTO v_version
    FROM public.artwork_proofs
    WHERE order_item_id = p_order_item_id;

    INSERT INTO public.artwork_proofs (
        order_item_id,
        design_version_id,
        version_number,
        title,
        storage_bucket,
        storage_path,
        file_sha256,
        admin_notes,
        created_by
    )
    VALUES (
        p_order_item_id,
        v_item.design_version_id,
        v_version,
        p_title,
        'order-proofs',
        p_storage_path,
        p_file_sha256,
        p_admin_notes,
        p_admin_id
    )
    RETURNING * INTO v_proof;

    IF v_order.status = 'artwork' THEN

        UPDATE public.orders
        SET status = 'proof'
        WHERE id = v_order.id;

    END IF;

    INSERT INTO public.admin_activity_logs (
        admin_id,
        action,
        entity_type,
        entity_id,
        description
    )
    VALUES (
        p_admin_id,
        'publish_proof',
        'artwork_proof',
        v_proof.id,
        'Published artwork proof version '
            || v_version::TEXT
    );

    RETURN to_jsonb(v_proof);

END;
$$;


-- ==========================================
-- 3. CUSTOMER PROOF REVIEW
-- ==========================================

CREATE OR REPLACE FUNCTION
public.submit_proof_review(
    p_proof_id UUID,
    p_user_id UUID,
    p_decision TEXT,
    p_comments TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_proof public.artwork_proofs%ROWTYPE;
    v_order public.orders%ROWTYPE;
    v_review public.proof_reviews%ROWTYPE;
    v_latest_version INTEGER;
    v_all_approved BOOLEAN;
BEGIN

    IF p_decision NOT IN (
        'approved',
        'changes_requested'
    ) THEN
        RAISE EXCEPTION 'Invalid review decision';
    END IF;

    IF p_decision = 'changes_requested'
       AND NULLIF(TRIM(p_comments), '') IS NULL
    THEN
        RAISE EXCEPTION 'Comments are required';
    END IF;

    SELECT *
    INTO v_proof
    FROM public.artwork_proofs
    WHERE id = p_proof_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Proof not found';
    END IF;

    SELECT o.*
    INTO v_order
    FROM public.orders o
    JOIN public.order_items oi
      ON oi.order_id = o.id
    WHERE oi.id = v_proof.order_item_id
      AND o.user_id = p_user_id
    FOR UPDATE OF o;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Proof not found';
    END IF;

    IF v_order.status <> 'proof'
       OR v_order.payment_status <> 'paid'
    THEN
        RAISE EXCEPTION 'Proof review unavailable';
    END IF;

    SELECT MAX(version_number)
    INTO v_latest_version
    FROM public.artwork_proofs
    WHERE order_item_id = v_proof.order_item_id;

    IF v_proof.version_number <> v_latest_version THEN
        RAISE EXCEPTION 'Review the latest proof';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.proof_reviews
        WHERE proof_id = p_proof_id
    ) THEN
        RAISE EXCEPTION 'Proof already reviewed';
    END IF;

    INSERT INTO public.proof_reviews (
        proof_id,
        reviewed_by,
        decision,
        comments
    )
    VALUES (
        p_proof_id,
        p_user_id,
        p_decision,
        p_comments
    )
    RETURNING * INTO v_review;

    -- Check all proof-required order items.

    SELECT NOT EXISTS (
        SELECT 1
        FROM public.order_items oi
        WHERE oi.order_id = v_order.id
          AND oi.requires_proof
          AND NOT public.is_item_proof_approved(oi.id)
    )
    INTO v_all_approved;

    RETURN jsonb_build_object(
        'review', to_jsonb(v_review),
        'orderId', v_order.id,
        'allProofsApproved', v_all_approved
    );

END;
$$;


-- ==========================================
-- 4. FUNCTION SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.start_order_artwork(UUID, UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.start_order_artwork(UUID, UUID)
TO service_role;


REVOKE ALL ON FUNCTION
public.publish_artwork_proof(
    UUID, UUID, TEXT, TEXT, TEXT, TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.publish_artwork_proof(
    UUID, UUID, TEXT, TEXT, TEXT, TEXT
)
TO service_role;


REVOKE ALL ON FUNCTION
public.submit_proof_review(
    UUID, UUID, TEXT, TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.submit_proof_review(
    UUID, UUID, TEXT, TEXT
)
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
