BEGIN;

CREATE INDEX IF NOT EXISTS idx_sales_orders_user
ON public.orders(user_id);

CREATE INDEX IF NOT EXISTS idx_sales_quotes_user
ON public.quotes(user_id);

CREATE INDEX IF NOT EXISTS idx_sales_quotes_status
ON public.quotes(status);

CREATE INDEX IF NOT EXISTS idx_sales_profiles_role
ON public.profiles(role);

CREATE OR REPLACE VIEW public.v_admin_customers
WITH (security_invoker = true)
AS
WITH order_summary AS (
    SELECT
        user_id,
        COUNT(*) AS total_orders,

        COUNT(*) FILTER (
            WHERE payment_status = 'paid'
        ) AS paid_orders,

        COALESCE(
            SUM(total_amount) FILTER (
                WHERE payment_status = 'paid'
            ),
            0
        ) AS total_spent,

        MAX(created_at) AS last_order_at

    FROM public.orders
    GROUP BY user_id
),

quote_summary AS (
    SELECT
        user_id,
        COUNT(*) AS total_quotes
    FROM public.quotes
    GROUP BY user_id
)

SELECT
    p.id,
    p.full_name,
    u.email,
    p.phone,
    p.company_name,
    p.created_at,
    p.updated_at,

    COALESCE(o.total_orders, 0) AS total_orders,
    COALESCE(o.paid_orders, 0) AS paid_orders,
    COALESCE(o.total_spent, 0) AS total_spent,
    COALESCE(q.total_quotes, 0) AS total_quotes,

    o.last_order_at

FROM public.profiles p

LEFT JOIN auth.users u
    ON u.id = p.id

LEFT JOIN order_summary o
    ON o.user_id = p.id

LEFT JOIN quote_summary q
    ON q.user_id = p.id

WHERE p.role = 'customer';


CREATE OR REPLACE VIEW public.v_admin_quotes
WITH (security_invoker = true)
AS
SELECT
    q.id,
    q.quote_number,
    q.user_id,
    p.full_name AS customer_name,
    p.company_name,
    q.status,
    q.currency,
    q.subtotal,
    q.discount_amount,
    q.setup_amount,
    q.minimum_order_adjustment,
    q.shipping_amount,
    q.tax_amount,
    q.total_amount,
    q.valid_until,
    q.customer_notes,
    q.created_at,
    q.updated_at,

    CASE
        WHEN q.status IN ('draft', 'issued', 'accepted')
             AND q.valid_until < NOW()
        THEN 'expired'
        ELSE q.status::TEXT
    END AS display_status,

    o.id AS order_id,
    o.order_number

FROM public.quotes q

LEFT JOIN public.profiles p
    ON p.id = q.user_id

LEFT JOIN public.orders o
    ON o.quote_id = q.id;


REVOKE ALL ON public.v_admin_customers
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON public.v_admin_quotes
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.v_admin_customers
TO service_role;

GRANT SELECT ON public.v_admin_quotes
TO service_role;


CREATE OR REPLACE FUNCTION public.get_admin_sales_summary()
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
    SELECT jsonb_build_object(

        'totalCustomers',
        (
            SELECT COUNT(*)
            FROM public.v_admin_customers
        ),

        'payingCustomers',
        (
            SELECT COUNT(*)
            FROM public.v_admin_customers
            WHERE paid_orders > 0
        ),

        'newCustomers',
        (
            SELECT COUNT(*)
            FROM public.v_admin_customers
            WHERE created_at >=
                date_trunc('month', NOW())
        ),

        'totalQuotes',
        (
            SELECT COUNT(*)
            FROM public.v_admin_quotes
        ),

        'openQuotes',
        (
            SELECT COUNT(*)
            FROM public.v_admin_quotes
            WHERE display_status IN (
                'draft',
                'issued',
                'accepted'
            )
        ),

        'convertedQuotes',
        (
            SELECT COUNT(*)
            FROM public.v_admin_quotes
            WHERE status = 'converted'
        )
    );
$$;

REVOKE ALL ON FUNCTION public.get_admin_sales_summary()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_admin_sales_summary()
TO service_role;


CREATE OR REPLACE FUNCTION public.cancel_admin_quote(
    p_admin_id UUID,
    p_quote_id UUID,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_quote public.quotes%ROWTYPE;
    v_updated public.quotes%ROWTYPE;
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = p_admin_id
        AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Administrator access required';
    END IF;

    IF p_reason IS NULL
       OR LENGTH(TRIM(p_reason)) < 5
       OR LENGTH(p_reason) > 1000
    THEN
        RAISE EXCEPTION 'Valid cancellation reason required';
    END IF;

    SELECT *
    INTO v_quote
    FROM public.quotes
    WHERE id = p_quote_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Quotation not found';
    END IF;

    IF v_quote.status NOT IN ('draft', 'issued') THEN
        RAISE EXCEPTION
            'Only draft or issued quotations can be cancelled';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.orders
        WHERE quote_id = p_quote_id
    ) THEN
        RAISE EXCEPTION
            'Quotation already has an associated order';
    END IF;

    UPDATE public.quotes
    SET status = 'cancelled'
    WHERE id = p_quote_id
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
        'cancel_quote',
        'quote',
        p_quote_id,
        TRIM(p_reason),
        to_jsonb(v_quote),
        to_jsonb(v_updated)
    );

    RETURN to_jsonb(v_updated);

END;
$$;

REVOKE ALL ON FUNCTION public.cancel_admin_quote(
    UUID, UUID, TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.cancel_admin_quote(
    UUID, UUID, TEXT
)
TO service_role;

COMMIT;