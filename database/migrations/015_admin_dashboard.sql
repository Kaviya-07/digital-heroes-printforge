CREATE OR REPLACE FUNCTION public.get_admin_dashboard()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
WITH paid_orders AS (
    SELECT *
    FROM public.orders
    WHERE payment_status = 'paid'
),
months AS (
    SELECT generate_series(
        date_trunc('month', timezone('UTC', now()))
            - interval '5 months',
        date_trunc('month', timezone('UTC', now())),
        interval '1 month'
    ) AS month_start
),
monthly_sales AS (
    SELECT
        m.month_start,
        COALESCE(SUM(o.total_amount), 0) AS revenue,
        COUNT(o.id) AS orders
    FROM months m
    LEFT JOIN paid_orders o
        ON timezone('UTC', o.created_at) >= m.month_start
        AND timezone('UTC', o.created_at)
            < m.month_start + interval '1 month'
    GROUP BY m.month_start
),
pipeline AS (
    SELECT
        status::text AS status,
        COUNT(*) AS count
    FROM public.orders
    GROUP BY status
),
latest_proofs AS (
    SELECT DISTINCT ON (order_item_id)
        id,
        order_item_id
    FROM public.artwork_proofs
    ORDER BY order_item_id, version_number DESC
),
top_products AS (
    SELECT
        oi.product_id,
        oi.product_name,
        SUM(oi.quantity) AS units_sold,
        SUM(oi.total_amount) AS revenue
    FROM public.order_items oi
    JOIN paid_orders o
        ON o.id = oi.order_id
    GROUP BY
        oi.product_id,
        oi.product_name
    ORDER BY revenue DESC
    LIMIT 5
),
recent_orders AS (
    SELECT
        o.id,
        o.order_number,
        o.created_at,
        o.status,
        o.payment_status,
        o.total_amount,
        o.currency,
        p.full_name AS customer_name
    FROM public.orders o
    LEFT JOIN public.profiles p
        ON p.id = o.user_id
    ORDER BY o.created_at DESC
    LIMIT 8
)
SELECT jsonb_build_object(
    'stats', jsonb_build_object(
        'totalRevenue',
            COALESCE(
                (SELECT SUM(total_amount)
                 FROM paid_orders), 0
            ),
        'totalOrders',
            (SELECT COUNT(*) FROM public.orders),
        'totalCustomers',
            (SELECT COUNT(*)
             FROM public.profiles
             WHERE role = 'customer'),
        'averageOrderValue',
            COALESCE(
                (SELECT ROUND(AVG(total_amount), 2)
                 FROM paid_orders), 0
            ),
        'pendingProofs',
            (
                SELECT COUNT(*)
                FROM latest_proofs lp
                JOIN public.order_items oi
                    ON oi.id = lp.order_item_id
                JOIN public.orders o
                    ON o.id = oi.order_id
                LEFT JOIN public.proof_reviews pr
                    ON pr.proof_id = lp.id
                WHERE pr.id IS NULL
                    AND o.status = 'proof'
            ),
        'inProduction',
            (SELECT COUNT(*)
             FROM public.orders
             WHERE status = 'production'),
        'completedOrders',
            (SELECT COUNT(*)
             FROM public.orders
             WHERE status = 'completed'),
        'pendingPayments',
            (SELECT COUNT(*)
             FROM public.orders
             WHERE payment_status IN (
                 'pending', 'processing'
             )
             AND status <> 'cancelled')
    ),
    'monthlySales',
        COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'month',
                            to_char(month_start, 'Mon YYYY'),
                        'revenue', revenue,
                        'orders', orders
                    )
                    ORDER BY month_start
                )
                FROM monthly_sales
            ),
            '[]'::jsonb
        ),
    'pipeline',
        COALESCE(
            (SELECT jsonb_agg(to_jsonb(p))
             FROM pipeline p),
            '[]'::jsonb
        ),
    'topProducts',
        COALESCE(
            (
                SELECT jsonb_agg(
                    to_jsonb(t)
                    ORDER BY t.revenue DESC
                )
                FROM top_products t
            ),
            '[]'::jsonb
        ),
    'recentOrders',
        COALESCE(
            (
                SELECT jsonb_agg(
                    to_jsonb(r)
                    ORDER BY r.created_at DESC
                )
                FROM recent_orders r
            ),
            '[]'::jsonb
        ),
    'generatedAt', now()
);
$$;

REVOKE ALL ON FUNCTION
    public.get_admin_dashboard()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.get_admin_dashboard()
TO service_role;