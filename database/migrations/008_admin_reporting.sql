
BEGIN;

-- ==========================================
-- 1. ADMIN ACTIVITY LOGS
-- ==========================================

CREATE TABLE public.admin_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    admin_id UUID NOT NULL
        REFERENCES public.profiles(id),

    action TEXT NOT NULL,

    entity_type TEXT NOT NULL,

    entity_id UUID,

    description TEXT,

    old_values JSONB,
    new_values JSONB,

    ip_address INET,
    user_agent TEXT,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 2. NOTIFICATIONS
-- ==========================================

CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id),

    order_id UUID
        REFERENCES public.orders(id),

    notification_type TEXT NOT NULL
        CHECK (
            notification_type IN (
                'order_created',
                'payment_success',
                'payment_failed',
                'proof_ready',
                'proof_approved',
                'changes_requested',
                'production_started',
                'order_completed',
                'order_cancelled',
                'system'
            )
        ),

    title TEXT NOT NULL,
    message TEXT NOT NULL,

    action_url TEXT,

    metadata JSONB NOT NULL DEFAULT '{}',

    read_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CHECK (jsonb_typeof(metadata) = 'object')
);

-- ==========================================
-- 3. EMAIL DELIVERY LOGS
-- ==========================================

CREATE TABLE public.email_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID
        REFERENCES public.profiles(id),

    order_id UUID
        REFERENCES public.orders(id),

    notification_id UUID
        REFERENCES public.notifications(id),

    recipient_email TEXT NOT NULL,

    subject TEXT NOT NULL,

    template_name TEXT NOT NULL,

    provider TEXT NOT NULL DEFAULT 'resend',

    provider_message_id TEXT,

    idempotency_key TEXT NOT NULL UNIQUE,

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'processing',
                'sent',
                'delivered',
                'failed',
                'bounced'
            )
        ),

    attempt_count INTEGER NOT NULL DEFAULT 0,

    next_retry_at TIMESTAMPTZ,

    error_message TEXT,

    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    UNIQUE (provider, provider_message_id),

    CHECK (attempt_count >= 0)
);

-- ==========================================
-- 4. GALLERY CATEGORIES
-- ==========================================

CREATE TABLE public.gallery_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name TEXT NOT NULL,

    slug TEXT NOT NULL UNIQUE,

    description TEXT,

    display_order INTEGER NOT NULL DEFAULT 0,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CHECK (display_order >= 0)
);

-- ==========================================
-- 5. GALLERY ITEMS
-- ==========================================

CREATE TABLE public.gallery_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    category_id UUID NOT NULL
        REFERENCES public.gallery_categories(id),

    product_id UUID
        REFERENCES public.products(id),

    title TEXT NOT NULL,

    description TEXT,

    image_path TEXT NOT NULL,

    alt_text TEXT NOT NULL,

    storage_bucket TEXT NOT NULL DEFAULT 'gallery',

    display_order INTEGER NOT NULL DEFAULT 0,

    is_featured BOOLEAN NOT NULL DEFAULT FALSE,

    is_published BOOLEAN NOT NULL DEFAULT FALSE,

    published_at TIMESTAMPTZ,

    created_by UUID
        REFERENCES public.profiles(id),

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    UNIQUE (storage_bucket, image_path),

    CHECK (storage_bucket = 'gallery'),

    CHECK (display_order >= 0),

    CHECK (
        NOT is_published
        OR published_at IS NOT NULL
    )
);

-- ==========================================
-- 6. APPLICATION SETTINGS
-- ==========================================

CREATE TABLE public.application_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    setting_key TEXT NOT NULL UNIQUE,

    setting_value JSONB NOT NULL,

    description TEXT,

    category TEXT NOT NULL DEFAULT 'general',

    is_public BOOLEAN NOT NULL DEFAULT FALSE,

    updated_by UUID
        REFERENCES public.profiles(id),

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 7. INDEXES
-- ==========================================

CREATE INDEX idx_admin_logs_admin
ON public.admin_activity_logs(admin_id);

CREATE INDEX idx_admin_logs_entity
ON public.admin_activity_logs(
    entity_type,
    entity_id
);

CREATE INDEX idx_admin_logs_created
ON public.admin_activity_logs(created_at DESC);

CREATE INDEX idx_notifications_user
ON public.notifications(user_id, created_at DESC);

CREATE INDEX idx_unread_notifications
ON public.notifications(user_id)
WHERE read_at IS NULL;

CREATE INDEX idx_email_logs_status
ON public.email_logs(status);

CREATE INDEX idx_email_retry_queue
ON public.email_logs(next_retry_at)
WHERE status = 'failed';

CREATE INDEX idx_gallery_items_category
ON public.gallery_items(category_id);

CREATE INDEX idx_gallery_published
ON public.gallery_items(display_order)
WHERE is_published = TRUE;

CREATE INDEX idx_orders_archived
ON public.orders(archived_at)
WHERE archived_at IS NOT NULL;

-- ==========================================
-- 8. VALIDATE ADMIN ACTIVITY
-- ==========================================

CREATE FUNCTION public.validate_admin_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = NEW.admin_id
        AND role = 'admin'
    ) THEN

        RAISE EXCEPTION
            'Invalid admin activity actor';

    END IF;

    NEW.created_at := NOW();

    RETURN NEW;

END;
$$;

CREATE TRIGGER validate_admin_log_insert
BEFORE INSERT
ON public.admin_activity_logs
FOR EACH ROW
EXECUTE FUNCTION public.validate_admin_activity();

-- Protect historical admin activity.

CREATE FUNCTION public.protect_admin_activity()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    RAISE EXCEPTION
        'Admin activity logs cannot be modified or deleted';

END;
$$;

CREATE TRIGGER protect_admin_logs
BEFORE UPDATE OR DELETE
ON public.admin_activity_logs
FOR EACH ROW
EXECUTE FUNCTION public.protect_admin_activity();

-- ==========================================
-- 9. AUTOMATIC ORDER NOTIFICATIONS
-- ==========================================

CREATE FUNCTION public.notify_order_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    event_type TEXT;
    event_title TEXT;
    event_message TEXT;
BEGIN

    IF TG_OP = 'INSERT' THEN

        event_type := 'order_created';
        event_title := 'Order received';

        event_message :=
            'Your order ' ||
            NEW.order_number ||
            ' has been received.';

    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN

        CASE NEW.status

            WHEN 'production' THEN

                event_type := 'production_started';
                event_title := 'Production started';

                event_message :=
                    'Production has started for order ' ||
                    NEW.order_number;

            WHEN 'completed' THEN

                event_type := 'order_completed';
                event_title := 'Order completed';

                event_message :=
                    'Your order ' ||
                    NEW.order_number ||
                    ' has been completed.';

            WHEN 'cancelled' THEN

                event_type := 'order_cancelled';
                event_title := 'Order cancelled';

                event_message :=
                    'Your order ' ||
                    NEW.order_number ||
                    ' has been cancelled.';

            ELSE
                event_type := NULL;

        END CASE;

    END IF;

    IF event_type IS NOT NULL THEN

        INSERT INTO public.notifications (
            user_id,
            order_id,
            notification_type,
            title,
            message,
            action_url
        )
        VALUES (
            NEW.user_id,
            NEW.id,
            event_type,
            event_title,
            event_message,
            '/account/orders/' || NEW.id::TEXT
        );

    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER notify_order_status_change
AFTER INSERT OR UPDATE OF status
ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.notify_order_status();

-- ==========================================
-- 10. PAYMENT NOTIFICATIONS
-- ==========================================

CREATE FUNCTION public.notify_payment_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    IF OLD.payment_status
        IS NOT DISTINCT FROM NEW.payment_status THEN

        RETURN NEW;

    END IF;

    IF NEW.payment_status = 'paid' THEN

        INSERT INTO public.notifications (
            user_id,
            order_id,
            notification_type,
            title,
            message,
            action_url
        )
        VALUES (
            NEW.user_id,
            NEW.id,
            'payment_success',
            'Payment successful',
            'Payment received for order ' ||
                NEW.order_number,
            '/account/orders/' || NEW.id::TEXT
        );

    ELSIF NEW.payment_status = 'failed' THEN

        INSERT INTO public.notifications (
            user_id,
            order_id,
            notification_type,
            title,
            message,
            action_url
        )
        VALUES (
            NEW.user_id,
            NEW.id,
            'payment_failed',
            'Payment unsuccessful',
            'Please review payment for order ' ||
                NEW.order_number,
            '/account/orders/' || NEW.id::TEXT
        );

    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER notify_payment_status_change
AFTER UPDATE OF payment_status
ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.notify_payment_status();

-- ==========================================
-- 11. PROOF READY NOTIFICATIONS
-- ==========================================

CREATE FUNCTION public.notify_proof_ready()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    customer_id UUID;
    current_order_id UUID;
    current_order_number TEXT;
BEGIN

    SELECT
        o.user_id,
        o.id,
        o.order_number
    INTO
        customer_id,
        current_order_id,
        current_order_number
    FROM public.order_items oi
    JOIN public.orders o
        ON o.id = oi.order_id
    WHERE oi.id = NEW.order_item_id;

    INSERT INTO public.notifications (
        user_id,
        order_id,
        notification_type,
        title,
        message,
        action_url,
        metadata
    )
    VALUES (
        customer_id,
        current_order_id,
        'proof_ready',
        'Artwork proof ready',
        'Proof V' ||
            NEW.version_number::TEXT ||
            ' is ready for order ' ||
            current_order_number,
        '/account/orders/' ||
            current_order_id::TEXT,
        jsonb_build_object(
            'proof_id', NEW.id,
            'version', NEW.version_number
        )
    );

    RETURN NEW;

END;
$$;

CREATE TRIGGER notify_new_artwork_proof
AFTER INSERT
ON public.artwork_proofs
FOR EACH ROW
EXECUTE FUNCTION public.notify_proof_ready();

-- ==========================================
-- 12. PROOF REVIEW NOTIFICATIONS
-- ==========================================

CREATE FUNCTION public.notify_proof_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    admin_user_id UUID;
    current_order_id UUID;
    current_order_number TEXT;
    event_type TEXT;
    event_title TEXT;
BEGIN

    SELECT
        ap.created_by,
        o.id,
        o.order_number
    INTO
        admin_user_id,
        current_order_id,
        current_order_number
    FROM public.artwork_proofs ap
    JOIN public.order_items oi
        ON oi.id = ap.order_item_id
    JOIN public.orders o
        ON o.id = oi.order_id
    WHERE ap.id = NEW.proof_id;

    IF NEW.decision = 'approved' THEN

        event_type := 'proof_approved';
        event_title := 'Customer approved proof';

    ELSE

        event_type := 'changes_requested';
        event_title := 'Customer requested changes';

    END IF;

    INSERT INTO public.notifications (
        user_id,
        order_id,
        notification_type,
        title,
        message,
        action_url,
        metadata
    )
    VALUES (
        admin_user_id,
        current_order_id,
        event_type,
        event_title,
        event_title || ' for order ' ||
            current_order_number,
        '/admin/orders/' ||
            current_order_id::TEXT,
        jsonb_build_object(
            'proof_id', NEW.proof_id,
            'review_id', NEW.id
        )
    );

    RETURN NEW;

END;
$$;

CREATE TRIGGER notify_customer_proof_review
AFTER INSERT
ON public.proof_reviews
FOR EACH ROW
EXECUTE FUNCTION public.notify_proof_review();

-- ==========================================
-- 13. ORDER ARCHIVE VALIDATION
-- ==========================================

CREATE FUNCTION public.validate_order_archive()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN

    IF NEW.archived_at IS NOT NULL
       AND NEW.status NOT IN (
           'completed',
           'cancelled'
       ) THEN

        RAISE EXCEPTION
            'Only completed or cancelled orders can be archived';

    END IF;

    RETURN NEW;

END;
$$;

CREATE TRIGGER validate_order_archive_status
BEFORE INSERT OR UPDATE OF archived_at, status
ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.validate_order_archive();

-- ==========================================
-- 14. ADMIN DASHBOARD VIEW
-- ==========================================

CREATE VIEW public.v_admin_dashboard
WITH (security_invoker = true)
AS

SELECT

    (
        SELECT COUNT(*)
        FROM public.profiles
        WHERE role = 'customer'
    ) AS total_customers,

    (
        SELECT COUNT(*)
        FROM public.products
    ) AS total_products,

    (
        SELECT COUNT(*)
        FROM public.orders
    ) AS total_orders,

    (
        SELECT COUNT(*)
        FROM public.orders
        WHERE status NOT IN (
            'completed',
            'cancelled'
        )
    ) AS active_orders,

    (
        SELECT COUNT(*)
        FROM public.orders
        WHERE status = 'proof'
    ) AS orders_in_proof,

    (
        SELECT COUNT(*)
        FROM public.orders
        WHERE status = 'production'
    ) AS orders_in_production,

    (
        SELECT COUNT(*)
        FROM public.orders
        WHERE status = 'completed'
    ) AS completed_orders,

    (
        SELECT COUNT(*)
        FROM public.orders
        WHERE archived_at IS NOT NULL
    ) AS archived_orders,

    (
        SELECT COUNT(*)
        FROM public.production_jobs
        WHERE status = 'failed'
    ) AS failed_production_jobs,

    (
        SELECT COUNT(*)
        FROM public.email_logs
        WHERE status = 'failed'
    ) AS failed_emails;

-- ==========================================
-- 15. ORDER PIPELINE VIEW
-- ==========================================

CREATE VIEW public.v_order_pipeline
WITH (security_invoker = true)
AS

SELECT
    status::TEXT AS stage,
    COUNT(*) AS total_orders

FROM public.orders

WHERE archived_at IS NULL

GROUP BY status

UNION ALL

SELECT
    'quote' AS stage,
    COUNT(*) AS total_orders

FROM public.quotes

WHERE status IN ('draft', 'issued', 'accepted')
AND valid_until > NOW();

-- ==========================================
-- 16. MONTHLY ORDER SALES REPORT
-- ==========================================

CREATE VIEW public.v_monthly_sales
WITH (security_invoker = true)
AS

SELECT

    DATE_TRUNC(
        'month',
        created_at AT TIME ZONE 'UTC'
    )::DATE AS sales_month,

    currency,

    COUNT(*) AS total_orders,

    COUNT(*) FILTER (
        WHERE payment_status = 'paid'
    ) AS paid_orders,

    COUNT(*) FILTER (
        WHERE status = 'completed'
    ) AS completed_orders,

    COALESCE(
        SUM(total_amount) FILTER (
            WHERE payment_status = 'paid'
            AND status <> 'cancelled'
        ),
        0
    ) AS paid_order_value,

    COALESCE(
        SUM(tax_amount) FILTER (
            WHERE payment_status = 'paid'
            AND status <> 'cancelled'
        ),
        0
    ) AS paid_order_tax,

    COALESCE(
        SUM(discount_amount) FILTER (
            WHERE payment_status = 'paid'
            AND status <> 'cancelled'
        ),
        0
    ) AS total_discounts

FROM public.orders

GROUP BY
    DATE_TRUNC(
        'month',
        created_at AT TIME ZONE 'UTC'
    )::DATE,
    currency;

-- ==========================================
-- 17. PRODUCT SALES REPORT
-- ==========================================

CREATE VIEW public.v_product_sales
WITH (security_invoker = true)
AS

SELECT

    oi.product_id,

    oi.product_name,

    o.currency,

    COUNT(DISTINCT oi.order_id)
        AS total_orders,

    SUM(oi.quantity)
        AS total_quantity,

    SUM(oi.subtotal)
        AS subtotal,

    SUM(oi.discount_amount)
        AS total_discount,

    SUM(oi.tax_amount)
        AS total_tax,

    SUM(oi.total_amount)
        AS total_sales

FROM public.order_items oi

JOIN public.orders o
    ON o.id = oi.order_id

WHERE o.payment_status = 'paid'
AND o.status <> 'cancelled'

GROUP BY
    oi.product_id,
    oi.product_name,
    o.currency;

-- ==========================================
-- 18. PRODUCTION REPORT
-- ==========================================

CREATE VIEW public.v_production_report
WITH (security_invoker = true)
AS

SELECT

    pj.status,

    COUNT(*) AS total_jobs,

    SUM(pj.total_units)
        AS total_units,

    SUM(pj.processed_units)
        AS processed_units,

    SUM(pj.failed_units)
        AS failed_units,

    ROUND(
        AVG(
            EXTRACT(
                EPOCH FROM (
                    pj.completed_at -
                    pj.started_at
                )
            ) / 60
        ) FILTER (
            WHERE pj.status = 'completed'
            AND pj.started_at IS NOT NULL
            AND pj.completed_at >= pj.started_at
        ),
        2
    ) AS avg_processing_minutes

FROM public.production_jobs pj

GROUP BY pj.status;

-- ==========================================
-- 19. ARCHIVED ORDERS VIEW
-- ==========================================

CREATE VIEW public.v_archived_orders
WITH (security_invoker = true)
AS

SELECT

    o.id,
    o.order_number,
    o.user_id,
    o.status,
    o.payment_status,
    o.currency,
    o.total_amount,
    o.created_at,
    o.completed_at,
    o.archived_at,

    (
        SELECT COUNT(*)
        FROM public.order_items oi
        WHERE oi.order_id = o.id
    ) AS total_items,

    (
        SELECT COUNT(*)
        FROM public.production_files pf
        JOIN public.production_jobs pj
            ON pj.id = pf.production_job_id
        JOIN public.order_items oi
            ON oi.id = pj.order_item_id
        WHERE oi.order_id = o.id
    ) AS total_production_files

FROM public.orders o

WHERE o.archived_at IS NOT NULL;

-- ==========================================
-- 20. UPDATED_AT TRIGGERS
-- ==========================================

DO $$
DECLARE
    table_name TEXT;
BEGIN

    FOREACH table_name IN ARRAY ARRAY[
        'email_logs',
        'gallery_categories',
        'gallery_items',
        'application_settings'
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
-- 21. SEED GALLERY CATEGORIES
-- ==========================================

INSERT INTO public.gallery_categories (
    name,
    slug,
    display_order
)
VALUES
    ('Labels & Stickers', 'labels-stickers', 1),
    ('Race & Event Numbers', 'race-event-numbers', 2),
    ('MTB Boards', 'mtb-boards', 3),
    ('Stamps', 'stamps', 4),
    ('Trophies', 'trophies', 5),
    ('Laser Cutting', 'laser-cutting', 6)

ON CONFLICT (slug) DO NOTHING;

-- ==========================================
-- 22. SEED APPLICATION SETTINGS
-- ==========================================

INSERT INTO public.application_settings (
    setting_key,
    setting_value,
    description,
    category,
    is_public
)
VALUES

    (
        'business_name',
        '"PrintForge"'::JSONB,
        'Application business name',
        'general',
        TRUE
    ),

    (
        'default_currency',
        '"GBP"'::JSONB,
        'Default display currency',
        'pricing',
        TRUE
    ),

    (
        'default_vat_rate',
        '20'::JSONB,
        'Default VAT percentage',
        'pricing',
        TRUE
    ),

    (
        'default_print_dpi',
        '300'::JSONB,
        'Default print resolution',
        'production',
        FALSE
    ),

    (
        'default_bleed_mm',
        '3'::JSONB,
        'Default bleed on each side',
        'production',
        FALSE
    ),

    (
        'quote_validity_days',
        '7'::JSONB,
        'Default quotation validity',
        'pricing',
        FALSE
    ),

    (
        'email_notifications_enabled',
        'true'::JSONB,
        'Enable email notifications',
        'notifications',
        FALSE
    ),

    (
        'max_artwork_upload_mb',
        '25'::JSONB,
        'Maximum artwork upload size',
        'uploads',
        TRUE
    ),

    (
        'max_csv_rows',
        '1000'::JSONB,
        'Maximum CSV records per batch',
        'production',
        FALSE
    ),

    (
        'maintenance_mode',
        'false'::JSONB,
        'Application maintenance mode',
        'general',
        TRUE
    )

ON CONFLICT (setting_key) DO NOTHING;

-- ==========================================
-- 23. ROW LEVEL SECURITY
-- ==========================================

DO $$
DECLARE
    table_name TEXT;
BEGIN

    FOREACH table_name IN ARRAY ARRAY[
        'admin_activity_logs',
        'notifications',
        'email_logs',
        'gallery_categories',
        'gallery_items',
        'application_settings'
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

-- ==========================================
-- 24. PROTECT ADMIN AUDIT HISTORY
-- ==========================================

REVOKE UPDATE, DELETE, TRUNCATE
ON public.admin_activity_logs
FROM service_role;

-- ==========================================
-- 25. REPORT VIEW PERMISSIONS
-- ==========================================

DO $$
DECLARE
    view_name TEXT;
BEGIN

    FOREACH view_name IN ARRAY ARRAY[
        'v_admin_dashboard',
        'v_order_pipeline',
        'v_monthly_sales',
        'v_product_sales',
        'v_production_report',
        'v_archived_orders'
    ]
    LOOP

        EXECUTE format(
            'REVOKE ALL ON public.%I
             FROM PUBLIC, anon, authenticated',
            view_name
        );

        EXECUTE format(
            'GRANT SELECT ON public.%I
             TO service_role',
            view_name
        );

    END LOOP;

END;
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
