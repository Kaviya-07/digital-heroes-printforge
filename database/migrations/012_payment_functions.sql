
BEGIN;

-- ==========================================
-- 1. PREVENT MULTIPLE PAYMENT ATTEMPTS
-- ==========================================

CREATE UNIQUE INDEX IF NOT EXISTS
unique_active_order_payment
ON public.payments(order_id)
WHERE status IN (
    'pending',
    'processing',
    'paid'
);

-- ==========================================
-- 2. RESERVE PAYMENT RECORD
-- ==========================================

CREATE OR REPLACE FUNCTION
public.reserve_order_payment(
    p_user_id UUID,
    p_order_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_payment public.payments%ROWTYPE;
BEGIN

    SELECT *
    INTO v_order
    FROM public.orders
    WHERE id = p_order_id
      AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found';
    END IF;

    IF v_order.status <> 'order'
       OR v_order.payment_status
          NOT IN ('pending', 'processing', 'failed')
    THEN
        RAISE EXCEPTION 'Order is not payable';
    END IF;

    IF v_order.total_amount <= 0 THEN
        RAISE EXCEPTION 'Invalid payment amount';
    END IF;

    SELECT *
    INTO v_payment
    FROM public.payments
    WHERE order_id = p_order_id
      AND status IN ('pending', 'processing');

    IF FOUND THEN
        RETURN to_jsonb(v_payment);
    END IF;

    INSERT INTO public.payments (
        order_id,
        provider,
        idempotency_key,
        status,
        currency,
        amount
    )
    VALUES (
        p_order_id,
        'stripe',
        'stripe-' || gen_random_uuid()::TEXT,
        'pending',
        v_order.currency,
        v_order.total_amount
    )
    RETURNING * INTO v_payment;

    RETURN to_jsonb(v_payment);

END;
$$;

-- ==========================================
-- 3. PROCESS VERIFIED STRIPE PAYMENT
-- ==========================================

CREATE OR REPLACE FUNCTION
public.confirm_stripe_payment(
    p_event_id TEXT,
    p_event_type TEXT,
    p_payment_id UUID,
    p_order_id UUID,
    p_session_id TEXT,
    p_provider_payment_id TEXT,
    p_amount NUMERIC,
    p_currency TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_payment public.payments%ROWTYPE;
    v_event_id UUID;
    v_billing JSONB;
BEGIN

    SELECT *
    INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found';
    END IF;

    SELECT *
    INTO v_payment
    FROM public.payments
    WHERE id = p_payment_id
      AND order_id = p_order_id
      AND provider = 'stripe'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Payment not found';
    END IF;

    IF v_payment.amount <> p_amount
       OR v_order.total_amount <> p_amount
       OR UPPER(v_payment.currency) <> UPPER(p_currency)
       OR UPPER(v_order.currency) <> UPPER(p_currency)
    THEN
        RAISE EXCEPTION 'Payment amount mismatch';
    END IF;

    IF v_payment.checkout_session_id IS NOT NULL
       AND v_payment.checkout_session_id <> p_session_id
    THEN
        RAISE EXCEPTION 'Checkout session mismatch';
    END IF;

    -- Record the webhook event only once.

    INSERT INTO public.payment_events (
        payment_id,
        provider,
        provider_event_id,
        event_type,
        processing_status,
        event_data
    )
    VALUES (
        p_payment_id,
        'stripe',
        p_event_id,
        p_event_type,
        'pending',
        jsonb_build_object(
            'orderId', p_order_id,
            'sessionId', p_session_id,
            'amount', p_amount,
            'currency', p_currency
        )
    )
    ON CONFLICT (
        provider,
        provider_event_id
    )
    DO NOTHING
    RETURNING id INTO v_event_id;

    IF v_event_id IS NULL THEN
        RETURN jsonb_build_object(
            'duplicate', true,
            'orderId', p_order_id
        );
    END IF;

    -- Handle repeated success events safely.

    IF v_payment.status = 'paid'
       AND v_order.payment_status = 'paid'
    THEN

        UPDATE public.payment_events
        SET processing_status = 'processed',
            processed_at = NOW()
        WHERE id = v_event_id;

        RETURN jsonb_build_object(
            'duplicate', true,
            'orderId', p_order_id
        );

    END IF;

    IF v_order.status = 'cancelled'
       OR v_order.payment_status = 'paid'
       OR v_payment.status NOT IN (
           'pending',
           'processing'
       )
    THEN
        RAISE EXCEPTION
            'Payment requires manual reconciliation';
    END IF;

    UPDATE public.payments
    SET
        status = 'paid',
        checkout_session_id = p_session_id,
        provider_payment_id = p_provider_payment_id,
        payment_method = 'card',
        paid_at = NOW()
    WHERE id = p_payment_id;

    UPDATE public.orders
    SET payment_status = 'paid'
    WHERE id = p_order_id;

    -- Create invoice record from billing snapshot.

    SELECT to_jsonb(oa)
    INTO v_billing
    FROM public.order_addresses oa
    WHERE order_id = p_order_id
      AND address_type = 'billing';

    INSERT INTO public.invoices (
        order_id,
        status,
        currency,
        net_amount,
        tax_amount,
        total_amount,
        billing_snapshot,
        issued_at,
        paid_at,
        accounting_sync_status
    )
    VALUES (
        p_order_id,
        'paid',
        v_order.currency,
        v_order.total_amount - v_order.tax_amount,
        v_order.tax_amount,
        v_order.total_amount,
        COALESCE(v_billing, '{}'::JSONB),
        NOW(),
        NOW(),
        'not_synced'
    )
    ON CONFLICT (order_id)
    DO NOTHING;

    UPDATE public.payment_events
    SET
        processing_status = 'processed',
        processed_at = NOW()
    WHERE id = v_event_id;

    RETURN jsonb_build_object(
        'success', true,
        'orderId', p_order_id,
        'paymentStatus', 'paid'
    );

END;
$$;

-- ==========================================
-- 4. EXPIRED CHECKOUT SESSION
-- ==========================================

CREATE OR REPLACE FUNCTION
public.expire_stripe_payment(
    p_payment_id UUID,
    p_order_id UUID,
    p_session_id TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN

    PERFORM id
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    UPDATE public.payments
    SET
        status = 'failed',
        failure_message = 'Checkout session expired'
    WHERE id = p_payment_id
      AND order_id = p_order_id
      AND checkout_session_id = p_session_id
      AND status IN ('pending', 'processing');

    IF FOUND THEN

        UPDATE public.orders
        SET payment_status = 'failed'
        WHERE id = p_order_id
          AND payment_status IN (
              'pending',
              'processing'
          );

    END IF;

END;
$$;

-- ==========================================
-- 5. FUNCTION SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.reserve_order_payment(UUID, UUID)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.reserve_order_payment(UUID, UUID)
TO service_role;

REVOKE ALL ON FUNCTION
public.confirm_stripe_payment(
    TEXT, TEXT, UUID, UUID,
    TEXT, TEXT, NUMERIC, TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.confirm_stripe_payment(
    TEXT, TEXT, UUID, UUID,
    TEXT, TEXT, NUMERIC, TEXT
)
TO service_role;

REVOKE ALL ON FUNCTION
public.expire_stripe_payment(
    UUID, UUID, TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.expire_stripe_payment(
    UUID, UUID, TEXT
)
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
