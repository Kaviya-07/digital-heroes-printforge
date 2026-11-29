CREATE OR REPLACE FUNCTION public.get_admin_orders(
    p_search TEXT DEFAULT '',
    p_status TEXT DEFAULT '',
    p_payment_status TEXT DEFAULT '',
    p_date_from DATE DEFAULT NULL,
    p_date_to DATE DEFAULT NULL,
    p_page INTEGER DEFAULT 1,
    p_limit INTEGER DEFAULT 20
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
WITH filtered AS (
    SELECT
        o.id,
        o.order_number,
        o.user_id,
        o.status,
        o.payment_status,
        o.total_amount,
        o.currency,
        o.created_at,
        o.updated_at,
        p.full_name AS customer_name,
        p.company_name,
        (
            SELECT COUNT(*)
            FROM public.order_items oi
            WHERE oi.order_id = o.id
        ) AS item_count
    FROM public.orders o
    LEFT JOIN public.profiles p
        ON p.id = o.user_id
    WHERE o.archived_at IS NULL

    AND (
        COALESCE(p_search, '') = ''
        OR o.order_number ILIKE '%' || p_search || '%'
        OR p.full_name ILIKE '%' || p_search || '%'
        OR p.company_name ILIKE '%' || p_search || '%'
        OR EXISTS (
            SELECT 1
            FROM public.order_items oi
            WHERE oi.order_id = o.id
            AND oi.product_name
                ILIKE '%' || p_search || '%'
        )
    )

    AND (
        COALESCE(p_status, '') = ''
        OR o.status::TEXT = p_status
    )

    AND (
        COALESCE(p_payment_status, '') = ''
        OR o.payment_status::TEXT = p_payment_status
    )

    AND (
        p_date_from IS NULL
        OR o.created_at >=
            (p_date_from::timestamp AT TIME ZONE 'UTC')
    )

    AND (
        p_date_to IS NULL
        OR o.created_at <
            ((p_date_to + 1)::timestamp AT TIME ZONE 'UTC')
    )
),
paged AS (
    SELECT *
    FROM filtered
    ORDER BY created_at DESC, id DESC
    LIMIT LEAST(GREATEST(p_limit, 1), 100)
    OFFSET (
        (GREATEST(p_page, 1) - 1)::BIGINT *
        LEAST(GREATEST(p_limit, 1), 100)
    )
)
SELECT jsonb_build_object(
    'orders',
        COALESCE(
            (
                SELECT jsonb_agg(
                    to_jsonb(p)
                    ORDER BY p.created_at DESC, p.id DESC
                )
                FROM paged p
            ),
            '[]'::JSONB
        ),
    'total',
        (SELECT COUNT(*) FROM filtered),
    'page',
        GREATEST(p_page, 1),
    'limit',
        LEAST(GREATEST(p_limit, 1), 100),
    'stats',
        jsonb_build_object(
            'newOrders',
                (
                    SELECT COUNT(*)
                    FROM public.orders
                    WHERE status = 'order'
                    AND archived_at IS NULL
                ),
            'activeOrders',
                (
                    SELECT COUNT(*)
                    FROM public.orders
                    WHERE status IN (
                        'order',
                        'artwork',
                        'proof',
                        'production'
                    )
                    AND archived_at IS NULL
                ),
            'completedOrders',
                (
                    SELECT COUNT(*)
                    FROM public.orders
                    WHERE status = 'completed'
                    AND archived_at IS NULL
                )
        )
);
$$;


CREATE OR REPLACE FUNCTION public.update_admin_order_status(
    p_admin_id UUID,
    p_order_id UUID,
    p_new_status TEXT,
    p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_updated public.orders%ROWTYPE;
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = p_admin_id
        AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    SELECT *
    INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found';
    END IF;

    IF v_order.archived_at IS NOT NULL THEN
        RAISE EXCEPTION 'Archived orders cannot be modified';
    END IF;

    IF p_new_status NOT IN (
        'artwork',
        'production',
        'completed',
        'cancelled'
    ) THEN
        RAISE EXCEPTION 'Unsupported workflow transition';
    END IF;

    IF v_order.status::TEXT = p_new_status THEN
        RAISE EXCEPTION 'Order is already in this stage';
    END IF;

    IF p_new_status IN (
        'artwork',
        'production',
        'completed'
    )
    AND v_order.payment_status <> 'paid' THEN
        RAISE EXCEPTION 'Payment must be confirmed first';
    END IF;

    IF p_new_status = 'cancelled' THEN

        IF COALESCE(TRIM(p_notes), '') = '' THEN
            RAISE EXCEPTION 'Cancellation reason is required';
        END IF;

        IF v_order.payment_status NOT IN (
            'pending',
            'failed',
            'cancelled',
            'refunded'
        ) THEN
            RAISE EXCEPTION
                'Resolve payment or refund before cancellation';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.payments
            WHERE order_id = p_order_id
            AND status IN ('pending', 'processing')
        ) THEN
            RAISE EXCEPTION
                'Resolve active payment sessions before cancellation';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.production_jobs pj
            JOIN public.order_items oi
                ON oi.id = pj.order_item_id
            WHERE oi.order_id = p_order_id
            AND pj.status IN ('queued', 'processing')
        ) THEN
            RAISE EXCEPTION
                'Resolve active production jobs before cancellation';
        END IF;

    END IF;

    -- Existing database workflow triggers enforce
    -- permitted transitions, proof approval and
    -- completed production file requirements.

    UPDATE public.orders
    SET
        status = p_new_status::public.order_status,
        cancellation_reason =
            CASE
                WHEN p_new_status = 'cancelled'
                    THEN TRIM(p_notes)
                ELSE cancellation_reason
            END
    WHERE id = p_order_id
    RETURNING * INTO v_updated;

    -- Attach the administrator and notes to the
    -- history entry created by the existing trigger.

    UPDATE public.order_status_history
    SET
        changed_by = p_admin_id,
        notes = NULLIF(TRIM(p_notes), '')
    WHERE id = (
        SELECT id
        FROM public.order_status_history
        WHERE order_id = p_order_id
        AND previous_status = v_order.status
        AND new_status = v_updated.status
        ORDER BY created_at DESC, id DESC
        LIMIT 1
    );

    INSERT INTO public.admin_activity_logs (
        admin_id,
        action,
        entity_type,
        entity_id,
        description,
        old_values,
        new_values
    )
    VALUES (
        p_admin_id,
        'order_status_updated',
        'order',
        p_order_id,
        'Order workflow status updated',
        jsonb_build_object(
            'status', v_order.status
        ),
        jsonb_build_object(
            'status', v_updated.status,
            'notes', p_notes
        )
    );

    RETURN to_jsonb(v_updated);

END;
$$;


CREATE OR REPLACE FUNCTION public.update_admin_order_notes(
    p_admin_id UUID,
    p_order_id UUID,
    p_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_updated public.orders%ROWTYPE;
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = p_admin_id
        AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF LENGTH(COALESCE(p_notes, '')) > 5000 THEN
        RAISE EXCEPTION 'Notes cannot exceed 5000 characters';
    END IF;

    SELECT *
    INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found';
    END IF;

    IF v_order.archived_at IS NOT NULL THEN
        RAISE EXCEPTION 'Archived orders cannot be modified';
    END IF;

    UPDATE public.orders
    SET internal_notes = p_notes
    WHERE id = p_order_id
    RETURNING * INTO v_updated;

    INSERT INTO public.admin_activity_logs (
        admin_id,
        action,
        entity_type,
        entity_id,
        description,
        old_values,
        new_values
    )
    VALUES (
        p_admin_id,
        'order_notes_updated',
        'order',
        p_order_id,
        'Internal order notes updated',
        jsonb_build_object(
            'internal_notes', v_order.internal_notes
        ),
        jsonb_build_object(
            'internal_notes', p_notes
        )
    );

    RETURN to_jsonb(v_updated);

END;
$$;


REVOKE ALL ON FUNCTION public.get_admin_orders(
    TEXT, TEXT, TEXT, DATE, DATE, INTEGER, INTEGER
)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.update_admin_order_status(
    UUID, UUID, TEXT, TEXT
)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.update_admin_order_notes(
    UUID, UUID, TEXT
)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION public.get_admin_orders(
    TEXT, TEXT, TEXT, DATE, DATE, INTEGER, INTEGER
)
TO service_role;

GRANT EXECUTE ON FUNCTION public.update_admin_order_status(
    UUID, UUID, TEXT, TEXT
)
TO service_role;

GRANT EXECUTE ON FUNCTION public.update_admin_order_notes(
    UUID, UUID, TEXT
)
TO service_role;