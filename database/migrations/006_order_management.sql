
BEGIN;

-- ==========================================
-- 1. ORDER AND PAYMENT STATUS
-- ==========================================

CREATE TYPE public.order_status AS ENUM (
    'order',
    'artwork',
    'proof',
    'production',
    'completed',
    'cancelled'
);

CREATE TYPE public.payment_status AS ENUM (
    'pending',
    'processing',
    'paid',
    'failed',
    'partially_refunded',
    'refunded',
    'cancelled'
);

-- ==========================================
-- 2. NUMBER GENERATION SEQUENCES
-- ==========================================

CREATE SEQUENCE public.quote_number_seq
START WITH 1001;

CREATE SEQUENCE public.order_number_seq
START WITH 1001;

CREATE SEQUENCE public.invoice_number_seq
START WITH 1001;

-- ==========================================
-- 3. SHOPPING CARTS
-- ==========================================

CREATE TABLE public.carts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id),

    status TEXT NOT NULL DEFAULT 'active'
        CHECK (
            status IN (
                'active',
                'converted',
                'abandoned'
            )
        ),

    currency CHAR(3) NOT NULL DEFAULT 'GBP',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_active_customer_cart
ON public.carts(user_id)
WHERE status = 'active';

-- ==========================================
-- 4. CART ITEMS
-- ==========================================

CREATE TABLE public.cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    cart_id UUID NOT NULL
        REFERENCES public.carts(id)
        ON DELETE CASCADE,

    product_id UUID NOT NULL
        REFERENCES public.products(id),

    design_version_id UUID
        REFERENCES public.design_versions(id),

    material_id UUID
        REFERENCES public.materials(id),

    quantity INTEGER NOT NULL,

    width_mm NUMERIC(10,2) NOT NULL,
    height_mm NUMERIC(10,2) NOT NULL,

    configuration JSONB NOT NULL DEFAULT '{}',

    customer_notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (quantity > 0),
    CHECK (width_mm > 0),
    CHECK (height_mm > 0),
    CHECK (jsonb_typeof(configuration) = 'object')
);

-- ==========================================
-- 5. CUSTOMER QUOTES
-- ==========================================

CREATE TABLE public.quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    quote_number TEXT NOT NULL UNIQUE
        DEFAULT (
            'QT-' ||
            nextval('public.quote_number_seq')::TEXT
        ),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id),

    cart_id UUID
        REFERENCES public.carts(id)
        ON DELETE SET NULL,

    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (
            status IN (
                'draft',
                'issued',
                'accepted',
                'expired',
                'converted',
                'cancelled'
            )
        ),

    currency CHAR(3) NOT NULL DEFAULT 'GBP',

    subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    setup_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    minimum_order_adjustment NUMERIC(14,2)
        NOT NULL DEFAULT 0,

    shipping_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,

    valid_until TIMESTAMPTZ
        NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),

    customer_notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (subtotal >= 0),
    CHECK (discount_amount BETWEEN 0 AND subtotal),
    CHECK (setup_amount >= 0),
    CHECK (minimum_order_adjustment >= 0),
    CHECK (shipping_amount >= 0),
    CHECK (tax_amount >= 0),

    CHECK (
        total_amount =
            subtotal
            - discount_amount
            + setup_amount
            + minimum_order_adjustment
            + shipping_amount
            + tax_amount
    ),

    CHECK (valid_until > created_at)
);

-- ==========================================
-- 6. QUOTE ITEMS
-- ==========================================

CREATE TABLE public.quote_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    quote_id UUID NOT NULL
        REFERENCES public.quotes(id),

    product_id UUID NOT NULL
        REFERENCES public.products(id),

    design_version_id UUID
        REFERENCES public.design_versions(id),

    pricing_rule_id UUID NOT NULL
        REFERENCES public.pricing_rules(id),

    product_name TEXT NOT NULL,

    quantity INTEGER NOT NULL,

    width_mm NUMERIC(10,2) NOT NULL,
    height_mm NUMERIC(10,2) NOT NULL,

    configuration JSONB NOT NULL DEFAULT '{}',
    pricing_snapshot JSONB NOT NULL DEFAULT '{}',

    unit_price NUMERIC(14,4) NOT NULL,

    subtotal NUMERIC(14,2) NOT NULL,
    discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    setup_fee NUMERIC(14,2) NOT NULL DEFAULT 0,

    minimum_order_adjustment NUMERIC(14,2)
        NOT NULL DEFAULT 0,

    tax_rate NUMERIC(5,2) NOT NULL,
    tax_amount NUMERIC(14,2) NOT NULL,
    total_amount NUMERIC(14,2) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (quantity > 0),
    CHECK (width_mm > 0),
    CHECK (height_mm > 0),
    CHECK (unit_price >= 0),
    CHECK (subtotal = ROUND(unit_price * quantity, 2)),
    CHECK (discount_amount BETWEEN 0 AND subtotal),
    CHECK (setup_fee >= 0),
    CHECK (minimum_order_adjustment >= 0),
    CHECK (tax_rate BETWEEN 0 AND 100),

    CHECK (
        tax_amount = ROUND(
            (
                subtotal
                - discount_amount
                + setup_fee
                + minimum_order_adjustment
            ) * tax_rate / 100,
            2
        )
    ),

    CHECK (
        total_amount =
            subtotal
            - discount_amount
            + setup_fee
            + minimum_order_adjustment
            + tax_amount
    ),

    CHECK (jsonb_typeof(configuration) = 'object'),
    CHECK (jsonb_typeof(pricing_snapshot) = 'object')
);

-- ==========================================
-- 7. ORDERS
-- ==========================================

CREATE TABLE public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_number TEXT NOT NULL UNIQUE
        DEFAULT (
            'PF-' ||
            nextval('public.order_number_seq')::TEXT
        ),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id),

    quote_id UUID UNIQUE
        REFERENCES public.quotes(id),

    cart_id UUID
        REFERENCES public.carts(id)
        ON DELETE SET NULL,

    reordered_from_id UUID
        REFERENCES public.orders(id),

    status public.order_status
        NOT NULL DEFAULT 'order',

    payment_status public.payment_status
        NOT NULL DEFAULT 'pending',

    currency CHAR(3) NOT NULL DEFAULT 'GBP',

    subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
    discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    setup_amount NUMERIC(14,2) NOT NULL DEFAULT 0,

    minimum_order_adjustment NUMERIC(14,2)
        NOT NULL DEFAULT 0,

    shipping_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,

    customer_notes TEXT,
    internal_notes TEXT,

    estimated_completion_date DATE,

    completed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,

    archived_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (subtotal >= 0),
    CHECK (discount_amount BETWEEN 0 AND subtotal),
    CHECK (setup_amount >= 0),
    CHECK (minimum_order_adjustment >= 0),
    CHECK (shipping_amount >= 0),
    CHECK (tax_amount >= 0),

    CHECK (
        total_amount =
            subtotal
            - discount_amount
            + setup_amount
            + minimum_order_adjustment
            + shipping_amount
            + tax_amount
    ),

    CHECK (
        reordered_from_id IS NULL
        OR reordered_from_id <> id
    )
);

-- ==========================================
-- 8. ORDER ITEMS
-- ==========================================

CREATE TABLE public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES public.orders(id),

    product_id UUID NOT NULL
        REFERENCES public.products(id),

    design_version_id UUID
        REFERENCES public.design_versions(id),

    pricing_rule_id UUID NOT NULL
        REFERENCES public.pricing_rules(id),

    product_name TEXT NOT NULL,
    product_code TEXT NOT NULL,

    quantity INTEGER NOT NULL,

    width_mm NUMERIC(10,2) NOT NULL,
    height_mm NUMERIC(10,2) NOT NULL,

    material_name TEXT,

    configuration JSONB NOT NULL DEFAULT '{}',
    pricing_snapshot JSONB NOT NULL DEFAULT '{}',

    requires_proof BOOLEAN NOT NULL DEFAULT TRUE,
    supports_variable_data BOOLEAN
        NOT NULL DEFAULT FALSE,

    unit_price NUMERIC(14,4) NOT NULL,

    subtotal NUMERIC(14,2) NOT NULL,
    discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    setup_fee NUMERIC(14,2) NOT NULL DEFAULT 0,

    minimum_order_adjustment NUMERIC(14,2)
        NOT NULL DEFAULT 0,

    tax_rate NUMERIC(5,2) NOT NULL,
    tax_amount NUMERIC(14,2) NOT NULL,
    total_amount NUMERIC(14,2) NOT NULL,

    customer_notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (quantity > 0),
    CHECK (width_mm > 0),
    CHECK (height_mm > 0),
    CHECK (unit_price >= 0),
    CHECK (subtotal = ROUND(unit_price * quantity, 2)),
    CHECK (discount_amount BETWEEN 0 AND subtotal),
    CHECK (setup_fee >= 0),
    CHECK (minimum_order_adjustment >= 0),
    CHECK (tax_rate BETWEEN 0 AND 100),

    CHECK (
        tax_amount = ROUND(
            (
                subtotal
                - discount_amount
                + setup_fee
                + minimum_order_adjustment
            ) * tax_rate / 100,
            2
        )
    ),

    CHECK (
        total_amount =
            subtotal
            - discount_amount
            + setup_fee
            + minimum_order_adjustment
            + tax_amount
    ),

    CHECK (jsonb_typeof(configuration) = 'object'),
    CHECK (jsonb_typeof(pricing_snapshot) = 'object')
);

-- ==========================================
-- 9. ORDER ADDRESS SNAPSHOTS
-- ==========================================

CREATE TABLE public.order_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES public.orders(id),

    address_type TEXT NOT NULL
        CHECK (
            address_type IN ('billing', 'shipping')
        ),

    recipient_name TEXT NOT NULL,
    company_name TEXT,
    email TEXT,
    phone VARCHAR(30),

    address_line_1 TEXT NOT NULL,
    address_line_2 TEXT,

    city TEXT NOT NULL,
    state TEXT,
    postal_code VARCHAR(20) NOT NULL,
    country TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (order_id, address_type)
);

-- ==========================================
-- 10. PAYMENT TRANSACTIONS
-- ==========================================

CREATE TABLE public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES public.orders(id),

    provider TEXT NOT NULL DEFAULT 'stripe',

    provider_payment_id TEXT,

    checkout_session_id TEXT,

    idempotency_key TEXT NOT NULL UNIQUE,

    status public.payment_status
        NOT NULL DEFAULT 'pending',

    currency CHAR(3) NOT NULL DEFAULT 'GBP',

    amount NUMERIC(14,2) NOT NULL,

    refunded_amount NUMERIC(14,2)
        NOT NULL DEFAULT 0,

    payment_method TEXT,

    failure_code TEXT,
    failure_message TEXT,

    paid_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (provider, provider_payment_id),
    UNIQUE (provider, checkout_session_id),

    CHECK (amount > 0),

    CHECK (
        refunded_amount BETWEEN 0 AND amount
    )
);

-- ==========================================
-- 11. PAYMENT WEBHOOK EVENTS
-- ==========================================

CREATE TABLE public.payment_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    payment_id UUID
        REFERENCES public.payments(id),

    provider TEXT NOT NULL DEFAULT 'stripe',

    provider_event_id TEXT NOT NULL,

    event_type TEXT NOT NULL,

    processing_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            processing_status IN (
                'pending',
                'processed',
                'failed',
                'ignored'
            )
        ),

    event_data JSONB NOT NULL DEFAULT '{}',

    error_message TEXT,

    processed_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (provider, provider_event_id),

    CHECK (jsonb_typeof(event_data) = 'object')
);

-- ==========================================
-- 12. CUSTOMER INVOICES
-- ==========================================

CREATE TABLE public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL UNIQUE
        REFERENCES public.orders(id),

    invoice_number TEXT NOT NULL UNIQUE
        DEFAULT (
            'INV-' ||
            nextval('public.invoice_number_seq')::TEXT
        ),

    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (
            status IN (
                'draft',
                'issued',
                'paid',
                'void'
            )
        ),

    currency CHAR(3) NOT NULL DEFAULT 'GBP',

    net_amount NUMERIC(14,2) NOT NULL,
    tax_amount NUMERIC(14,2) NOT NULL,
    total_amount NUMERIC(14,2) NOT NULL,

    billing_snapshot JSONB NOT NULL DEFAULT '{}',

    storage_bucket TEXT NOT NULL DEFAULT 'invoices',
    storage_path TEXT,

    issued_at TIMESTAMPTZ,
    due_date DATE,
    paid_at TIMESTAMPTZ,

    -- Accounting integration references

    accounting_provider TEXT,
    external_invoice_id TEXT,
    external_contact_id TEXT,

    accounting_sync_status TEXT
        NOT NULL DEFAULT 'not_synced'
        CHECK (
            accounting_sync_status IN (
                'not_synced',
                'pending',
                'synced',
                'failed'
            )
        ),

    accounting_synced_at TIMESTAMPTZ,
    accounting_error TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (accounting_provider, external_invoice_id),

    CHECK (net_amount >= 0),
    CHECK (tax_amount >= 0),
    CHECK (total_amount = net_amount + tax_amount),
    CHECK (jsonb_typeof(billing_snapshot) = 'object')
);

-- ==========================================
-- 13. ORDER STATUS HISTORY
-- ==========================================

CREATE TABLE public.order_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES public.orders(id),

    previous_status public.order_status,

    new_status public.order_status NOT NULL,

    changed_by UUID
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 14. INDEXES
-- ==========================================

CREATE INDEX idx_carts_user
ON public.carts(user_id);

CREATE INDEX idx_cart_items_cart
ON public.cart_items(cart_id);

CREATE INDEX idx_quotes_user
ON public.quotes(user_id);

CREATE INDEX idx_quotes_status
ON public.quotes(status);

CREATE INDEX idx_quote_items_quote
ON public.quote_items(quote_id);

CREATE INDEX idx_orders_user
ON public.orders(user_id);

CREATE INDEX idx_orders_status
ON public.orders(status);

CREATE INDEX idx_orders_payment_status
ON public.orders(payment_status);

CREATE INDEX idx_orders_created_at
ON public.orders(created_at DESC);

CREATE INDEX idx_order_items_order
ON public.order_items(order_id);

CREATE INDEX idx_order_items_product
ON public.order_items(product_id);

CREATE INDEX idx_order_items_design
ON public.order_items(design_version_id);

CREATE INDEX idx_payments_order
ON public.payments(order_id);

CREATE INDEX idx_payment_events_status
ON public.payment_events(processing_status);

CREATE INDEX idx_order_history_order
ON public.order_status_history(order_id, created_at);

-- ==========================================
-- 15. VERIFY DESIGN AND PRODUCT OWNERSHIP
-- ==========================================

CREATE FUNCTION public.check_item_design()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    owner_id UUID;
BEGIN
    IF NEW.design_version_id IS NULL THEN
        RETURN NEW;
    END IF;

    IF TG_TABLE_NAME = 'cart_items' THEN

        SELECT user_id INTO owner_id
        FROM public.carts
        WHERE id = NEW.cart_id;

    ELSIF TG_TABLE_NAME = 'quote_items' THEN

        SELECT user_id INTO owner_id
        FROM public.quotes
        WHERE id = NEW.quote_id;

    ELSE

        SELECT user_id INTO owner_id
        FROM public.orders
        WHERE id = NEW.order_id;

    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.design_versions dv
        JOIN public.customer_designs cd
            ON cd.id = dv.design_id
        WHERE dv.id = NEW.design_version_id
        AND cd.user_id = owner_id
        AND cd.product_id = NEW.product_id
        AND dv.width_mm = NEW.width_mm
        AND dv.height_mm = NEW.height_mm
    ) THEN

        RAISE EXCEPTION
            'Invalid design ownership, product or dimensions';

    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER validate_cart_item_design
BEFORE INSERT OR UPDATE ON public.cart_items
FOR EACH ROW
EXECUTE FUNCTION public.check_item_design();

CREATE TRIGGER validate_quote_item_design
BEFORE INSERT OR UPDATE ON public.quote_items
FOR EACH ROW
EXECUTE FUNCTION public.check_item_design();

CREATE TRIGGER validate_order_item_design
BEFORE INSERT OR UPDATE ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.check_item_design();

-- ==========================================
-- 16. AUTOMATIC ORDER STATUS HISTORY
-- ==========================================

CREATE FUNCTION public.record_order_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN

        INSERT INTO public.order_status_history (
            order_id,
            previous_status,
            new_status,
            changed_by
        )
        VALUES (
            NEW.id,
            NULL,
            NEW.status,
            auth.uid()
        );

    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN

        INSERT INTO public.order_status_history (
            order_id,
            previous_status,
            new_status,
            changed_by
        )
        VALUES (
            NEW.id,
            OLD.status,
            NEW.status,
            auth.uid()
        );

    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER track_order_status
AFTER INSERT OR UPDATE OF status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.record_order_status();

-- ==========================================
-- 17. TEMPORARY PRODUCTION SAFETY GATE
-- ==========================================

-- Production remains blocked until the
-- proof approval module is implemented.

CREATE FUNCTION public.block_unverified_production()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NEW.status IN ('production', 'completed') THEN
        RAISE EXCEPTION
            'Proof approval module must be implemented first';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_production_gate
BEFORE INSERT OR UPDATE OF status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.block_unverified_production();

-- ==========================================
-- 18. UPDATED_AT TRIGGERS
-- ==========================================

DO $$
DECLARE
    table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        'carts',
        'cart_items',
        'quotes',
        'orders',
        'payments',
        'invoices'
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
-- 19. RLS AND TABLE PERMISSIONS
-- ==========================================

DO $$
DECLARE
    table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        'carts',
        'cart_items',
        'quotes',
        'quote_items',
        'orders',
        'order_items',
        'order_addresses',
        'payments',
        'payment_events',
        'invoices',
        'order_status_history'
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
-- 20. SEQUENCE PERMISSIONS
-- ==========================================

REVOKE ALL ON SEQUENCE
    public.quote_number_seq,
    public.order_number_seq,
    public.invoice_number_seq
FROM PUBLIC, anon, authenticated;

GRANT USAGE, SELECT ON SEQUENCE
    public.quote_number_seq,
    public.order_number_seq,
    public.invoice_number_seq
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
