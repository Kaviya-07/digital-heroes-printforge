
BEGIN;

-- ==========================================
-- 1. LOCK CART DURING ITEM MODIFICATIONS
-- ==========================================

CREATE OR REPLACE FUNCTION
public.guard_cart_item_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_cart_id UUID;
    v_status TEXT;
BEGIN
    IF TG_OP = 'DELETE' THEN
        v_cart_id := OLD.cart_id;
    ELSE
        v_cart_id := NEW.cart_id;
    END IF;

    IF TG_OP = 'UPDATE'
       AND NEW.cart_id <> OLD.cart_id THEN
        RAISE EXCEPTION
            'Cart item cannot be moved';
    END IF;

    SELECT status
    INTO v_status
    FROM public.carts
    WHERE id = v_cart_id
    FOR UPDATE;

    IF NOT FOUND OR v_status <> 'active' THEN
        RAISE EXCEPTION 'Cart is not active';
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF (
            SELECT COUNT(*)
            FROM public.cart_items
            WHERE cart_id = v_cart_id
        ) >= 50 THEN
            RAISE EXCEPTION 'Cart item limit reached';
        END IF;
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_cart_items
ON public.cart_items;

CREATE TRIGGER guard_cart_items
BEFORE INSERT OR UPDATE OR DELETE
ON public.cart_items
FOR EACH ROW
EXECUTE FUNCTION
public.guard_cart_item_mutation();


-- ==========================================
-- 2. CREATE QUOTATION FROM CART
-- ==========================================

CREATE OR REPLACE FUNCTION
public.create_cart_quote(
    p_user_id UUID,
    p_cart_id UUID,
    p_items JSONB,
    p_customer_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_cart public.carts%ROWTYPE;
    v_quote public.quotes%ROWTYPE;
    v_item public.cart_items%ROWTYPE;
    v_line JSONB;
    v_count INTEGER;
BEGIN

    SELECT *
    INTO v_cart
    FROM public.carts
    WHERE id = p_cart_id
      AND user_id = p_user_id
      AND status = 'active'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Active cart not found';
    END IF;

    IF p_items IS NULL
       OR jsonb_typeof(p_items) <> 'array'
       OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Cart is empty';
    END IF;

    SELECT COUNT(*)
    INTO v_count
    FROM public.cart_items
    WHERE cart_id = p_cart_id;

    IF v_count <> jsonb_array_length(p_items) THEN
        RAISE EXCEPTION 'Cart has changed';
    END IF;

    IF (
        SELECT COUNT(DISTINCT x->>'cartItemId')
        FROM jsonb_array_elements(p_items) AS x
    ) <> v_count THEN
        RAISE EXCEPTION 'Duplicate cart items';
    END IF;

    -- Verify that cart contents have not changed
    -- since the backend calculated their prices.

    FOR v_line IN
        SELECT value
        FROM jsonb_array_elements(p_items)
    LOOP

        SELECT *
        INTO v_item
        FROM public.cart_items
        WHERE id = (v_line->>'cartItemId')::UUID
          AND cart_id = p_cart_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Cart item not found';
        END IF;

        IF v_item.updated_at IS DISTINCT FROM
           (v_line->>'cartItemUpdatedAt')::TIMESTAMPTZ
        THEN
            RAISE EXCEPTION 'Cart item has changed';
        END IF;

        IF v_item.design_version_id IS NULL THEN
            RAISE EXCEPTION 'Artwork is required';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM public.design_versions dv
            JOIN public.customer_designs cd
              ON cd.id = dv.design_id
            WHERE dv.id = v_item.design_version_id
              AND cd.user_id = p_user_id
              AND cd.product_id = v_item.product_id
              AND cd.status <> 'archived'
              AND dv.validation_status <> 'invalid'
              AND dv.width_mm = v_item.width_mm
              AND dv.height_mm = v_item.height_mm
        ) THEN
            RAISE EXCEPTION 'Invalid artwork';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM public.products p
            JOIN public.categories c
              ON c.id = p.category_id
            JOIN public.divisions d
              ON d.id = c.division_id
            WHERE p.id = v_item.product_id
              AND p.is_active
              AND c.is_active
              AND d.is_active
        ) THEN
            RAISE EXCEPTION 'Product unavailable';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM public.pricing_rules pr
            JOIN public.tax_rates tr
              ON tr.id = pr.tax_rate_id
            WHERE pr.id =
                (v_line->>'pricingRuleId')::UUID
              AND pr.product_id = v_item.product_id
              AND pr.currency = v_cart.currency
              AND pr.is_active
              AND pr.effective_from <= NOW()
              AND (
                  pr.effective_to IS NULL
                  OR pr.effective_to > NOW()
              )
              AND tr.is_active
              AND tr.effective_from <= NOW()
              AND (
                  tr.effective_to IS NULL
                  OR tr.effective_to > NOW()
              )
        ) THEN
            RAISE EXCEPTION 'Pricing rule unavailable';
        END IF;

    END LOOP;

    -- Expire previous outstanding quotations
    -- for the same active cart.

    UPDATE public.quotes
    SET status = 'cancelled'
    WHERE cart_id = p_cart_id
      AND user_id = p_user_id
      AND status IN ('draft', 'issued', 'accepted');

    -- Create quotation header.

    INSERT INTO public.quotes (
        user_id,
        cart_id,
        status,
        currency,
        valid_until,
        customer_notes
    )
    VALUES (
        p_user_id,
        p_cart_id,
        'issued',
        v_cart.currency,
        NOW() + INTERVAL '7 days',
        p_customer_notes
    )
    RETURNING * INTO v_quote;

    -- Insert quotation line items.

    FOR v_line IN
        SELECT value
        FROM jsonb_array_elements(p_items)
    LOOP

        SELECT *
        INTO v_item
        FROM public.cart_items
        WHERE id = (v_line->>'cartItemId')::UUID
          AND cart_id = p_cart_id;

        INSERT INTO public.quote_items (
            quote_id,
            product_id,
            design_version_id,
            pricing_rule_id,
            product_name,
            quantity,
            width_mm,
            height_mm,
            configuration,
            pricing_snapshot,
            unit_price,
            subtotal,
            discount_amount,
            setup_fee,
            minimum_order_adjustment,
            tax_rate,
            tax_amount,
            total_amount
        )
        VALUES (
            v_quote.id,
            v_item.product_id,
            v_item.design_version_id,
            (v_line->>'pricingRuleId')::UUID,
            v_line->>'productName',
            v_item.quantity,
            v_item.width_mm,
            v_item.height_mm,
            v_item.configuration
                || jsonb_build_object(
                    'materialId',
                    v_item.material_id,
                    'materialName',
                    v_line->>'materialName',
                    'selectedOptions',
                    v_line->'selectedOptions',
                    'customerNotes',
                    v_item.customer_notes
                ),
            v_line->'pricing'
                || jsonb_build_object(
                    'cartItemId',
                    v_item.id,
                    'cartItemUpdatedAt',
                    v_item.updated_at
                ),
            (v_line->'pricing'->>'unitPrice')::NUMERIC,
            (v_line->'pricing'->>'subtotal')::NUMERIC,
            (v_line->'pricing'->>'discountAmount')::NUMERIC,
            (v_line->'pricing'->>'setupFee')::NUMERIC,
            (v_line->'pricing'->>'minimumOrderAdjustment')::NUMERIC,
            (v_line->'pricing'->>'taxPercentage')::NUMERIC,
            (v_line->'pricing'->>'taxAmount')::NUMERIC,
            (v_line->'pricing'->>'totalAmount')::NUMERIC
        );

    END LOOP;

    -- Calculate quotation totals from saved lines.

    UPDATE public.quotes q
    SET
        subtotal = totals.subtotal,
        discount_amount = totals.discount_amount,
        setup_amount = totals.setup_amount,
        minimum_order_adjustment =
            totals.minimum_order_adjustment,
        shipping_amount = 0,
        tax_amount = totals.tax_amount,
        total_amount = totals.total_amount
    FROM (
        SELECT
            SUM(subtotal) AS subtotal,
            SUM(discount_amount) AS discount_amount,
            SUM(setup_fee) AS setup_amount,
            SUM(minimum_order_adjustment)
                AS minimum_order_adjustment,
            SUM(tax_amount) AS tax_amount,
            SUM(total_amount) AS total_amount
        FROM public.quote_items
        WHERE quote_id = v_quote.id
    ) AS totals
    WHERE q.id = v_quote.id
    RETURNING q.* INTO v_quote;

    RETURN to_jsonb(v_quote);

END;
$$;


-- ==========================================
-- 3. CONVERT QUOTATION TO ORDER
-- ==========================================

CREATE OR REPLACE FUNCTION
public.create_order_from_quote(
    p_user_id UUID,
    p_quote_id UUID,
    p_billing_address JSONB,
    p_shipping_address JSONB,
    p_customer_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_quote public.quotes%ROWTYPE;
    v_order public.orders%ROWTYPE;
    v_cart_id UUID;
    v_cart_status TEXT;
    v_address JSONB;
    v_address_type TEXT;
BEGIN

    -- Find cart and lock it before the quote.
    -- This follows the same lock order used
    -- during quotation creation.

    SELECT cart_id
    INTO v_cart_id
    FROM public.quotes
    WHERE id = p_quote_id
      AND user_id = p_user_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Quotation not found';
    END IF;

    SELECT status
    INTO v_cart_status
    FROM public.carts
    WHERE id = v_cart_id
      AND user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Cart not found';
    END IF;

    SELECT *
    INTO v_quote
    FROM public.quotes
    WHERE id = p_quote_id
      AND user_id = p_user_id
    FOR UPDATE;

    -- Return existing order for repeated requests.

    SELECT *
    INTO v_order
    FROM public.orders
    WHERE quote_id = p_quote_id
      AND user_id = p_user_id;

    IF FOUND THEN
        RETURN to_jsonb(v_order);
    END IF;

    IF v_cart_status <> 'active' THEN
        RAISE EXCEPTION 'Cart is not active';
    END IF;

    IF v_quote.status NOT IN ('issued', 'accepted') THEN
        RAISE EXCEPTION 'Quotation is not available';
    END IF;

    IF v_quote.valid_until <= NOW() THEN
        RAISE EXCEPTION 'Quotation has expired';
    END IF;

    IF v_quote.total_amount <= 0 THEN
        RAISE EXCEPTION 'Invalid order amount';
    END IF;

    -- Verify quotation still matches the cart.

    IF (
        SELECT COUNT(*)
        FROM public.cart_items
        WHERE cart_id = v_cart_id
    ) <> (
        SELECT COUNT(*)
        FROM public.quote_items
        WHERE quote_id = p_quote_id
    ) THEN
        RAISE EXCEPTION 'Cart has changed';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.quote_items qi
        LEFT JOIN public.cart_items ci
          ON ci.id =
             (qi.pricing_snapshot->>'cartItemId')::UUID
         AND ci.cart_id = v_cart_id
        WHERE qi.quote_id = p_quote_id
          AND (
              ci.id IS NULL
              OR ci.updated_at IS DISTINCT FROM
                 (
                   qi.pricing_snapshot
                     ->>'cartItemUpdatedAt'
                 )::TIMESTAMPTZ
          )
    ) THEN
        RAISE EXCEPTION 'Cart has changed';
    END IF;

    -- Verify product and artwork availability.

    IF EXISTS (
        SELECT 1
        FROM public.quote_items qi
        JOIN public.products p
          ON p.id = qi.product_id
        JOIN public.categories c
          ON c.id = p.category_id
        JOIN public.divisions d
          ON d.id = c.division_id
        LEFT JOIN public.design_versions dv
          ON dv.id = qi.design_version_id
        LEFT JOIN public.customer_designs cd
          ON cd.id = dv.design_id
        WHERE qi.quote_id = p_quote_id
          AND (
              NOT p.is_active
              OR NOT c.is_active
              OR NOT d.is_active
              OR dv.id IS NULL
              OR cd.id IS NULL
              OR cd.user_id <> p_user_id
              OR cd.status = 'archived'
              OR dv.validation_status = 'invalid'
          )
    ) THEN
        RAISE EXCEPTION
            'Product or artwork is unavailable';
    END IF;

    -- Create order header.

    INSERT INTO public.orders (
        user_id,
        quote_id,
        cart_id,
        status,
        payment_status,
        currency,
        subtotal,
        discount_amount,
        setup_amount,
        minimum_order_adjustment,
        shipping_amount,
        tax_amount,
        total_amount,
        customer_notes
    )
    VALUES (
        p_user_id,
        v_quote.id,
        v_quote.cart_id,
        'order',
        'pending',
        v_quote.currency,
        v_quote.subtotal,
        v_quote.discount_amount,
        v_quote.setup_amount,
        v_quote.minimum_order_adjustment,
        v_quote.shipping_amount,
        v_quote.tax_amount,
        v_quote.total_amount,
        COALESCE(
            p_customer_notes,
            v_quote.customer_notes
        )
    )
    RETURNING * INTO v_order;

    -- Copy quotation lines into order snapshots.

    INSERT INTO public.order_items (
        order_id,
        product_id,
        design_version_id,
        pricing_rule_id,
        product_name,
        product_code,
        quantity,
        width_mm,
        height_mm,
        material_name,
        configuration,
        pricing_snapshot,
        requires_proof,
        supports_variable_data,
        unit_price,
        subtotal,
        discount_amount,
        setup_fee,
        minimum_order_adjustment,
        tax_rate,
        tax_amount,
        total_amount,
        customer_notes
    )
    SELECT
        v_order.id,
        qi.product_id,
        qi.design_version_id,
        qi.pricing_rule_id,
        qi.product_name,
        p.product_code,
        qi.quantity,
        qi.width_mm,
        qi.height_mm,
        qi.configuration->>'materialName',
        qi.configuration,
        qi.pricing_snapshot,
        p.requires_proof,
        p.supports_variable_data,
        qi.unit_price,
        qi.subtotal,
        qi.discount_amount,
        qi.setup_fee,
        qi.minimum_order_adjustment,
        qi.tax_rate,
        qi.tax_amount,
        qi.total_amount,
        qi.configuration->>'customerNotes'
    FROM public.quote_items qi
    JOIN public.products p
      ON p.id = qi.product_id
    WHERE qi.quote_id = p_quote_id;

    -- Save billing and shipping snapshots.

    FOR v_address_type, v_address IN
        SELECT *
        FROM (
            VALUES
            ('billing', p_billing_address),
            ('shipping', p_shipping_address)
        ) AS addresses(address_type, address_data)
    LOOP

        INSERT INTO public.order_addresses (
            order_id,
            address_type,
            recipient_name,
            company_name,
            email,
            phone,
            address_line_1,
            address_line_2,
            city,
            state,
            postal_code,
            country
        )
        VALUES (
            v_order.id,
            v_address_type,
            v_address->>'recipientName',
            v_address->>'companyName',
            v_address->>'email',
            v_address->>'phone',
            v_address->>'addressLine1',
            v_address->>'addressLine2',
            v_address->>'city',
            v_address->>'state',
            v_address->>'postalCode',
            v_address->>'country'
        );

    END LOOP;

    -- Convert quotation and cart.

    UPDATE public.quotes
    SET status = 'converted'
    WHERE id = p_quote_id;

    UPDATE public.carts
    SET status = 'converted'
    WHERE id = v_cart_id;

    RETURN to_jsonb(v_order);

END;
$$;


-- ==========================================
-- 4. FUNCTION SECURITY
-- ==========================================

REVOKE ALL ON FUNCTION
public.create_cart_quote(
    UUID, UUID, JSONB, TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.create_cart_quote(
    UUID, UUID, JSONB, TEXT
)
TO service_role;

REVOKE ALL ON FUNCTION
public.create_order_from_quote(
    UUID, UUID, JSONB, JSONB, TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.create_order_from_quote(
    UUID, UUID, JSONB, JSONB, TEXT
)
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
