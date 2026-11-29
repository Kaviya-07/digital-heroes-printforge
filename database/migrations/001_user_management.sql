
BEGIN;

-- ==========================================
-- 1. USER ROLE ENUM
-- ==========================================

CREATE TYPE public.user_role AS ENUM (
    'customer',
    'admin'
);

-- ==========================================
-- 2. USER PROFILES TABLE
-- ==========================================

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    full_name TEXT,
    phone VARCHAR(30),
    company_name TEXT,

    role public.user_role
        NOT NULL DEFAULT 'customer',

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 3. CUSTOMER ADDRESSES TABLE
-- ==========================================

CREATE TABLE public.addresses (
    id UUID PRIMARY KEY
        DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    address_type VARCHAR(20) NOT NULL
        CHECK (
            address_type IN ('billing', 'shipping')
        ),

    recipient_name TEXT NOT NULL,
    company_name TEXT,
    phone VARCHAR(30),

    address_line_1 TEXT NOT NULL,
    address_line_2 TEXT,

    city TEXT NOT NULL,
    state TEXT,
    postal_code VARCHAR(20) NOT NULL,
    country TEXT NOT NULL,

    is_default BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 4. INDEXES
-- ==========================================

CREATE INDEX idx_profiles_role
ON public.profiles(role);

CREATE INDEX idx_addresses_user_id
ON public.addresses(user_id);

CREATE UNIQUE INDEX idx_default_address
ON public.addresses(user_id, address_type)
WHERE is_default = TRUE;

-- ==========================================
-- 5. AUTOMATIC UPDATED_AT FUNCTION
-- ==========================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER addresses_updated_at
BEFORE UPDATE ON public.addresses
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ==========================================
-- 6. AUTOMATIC PROFILE CREATION
-- ==========================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        full_name,
        role
    )
    VALUES (
        NEW.id,
        COALESCE(
            NEW.raw_user_meta_data ->> 'full_name',
            ''
        ),
        'customer'
    );

    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- Backfill profiles for existing auth users

INSERT INTO public.profiles (
    id,
    full_name,
    role
)
SELECT
    id,
    COALESCE(
        raw_user_meta_data ->> 'full_name',
        ''
    ),
    'customer'
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- ==========================================
-- 7. ADMIN ROLE CHECK FUNCTION
-- ==========================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    );
$$;

REVOKE ALL ON FUNCTION public.is_admin()
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_admin()
TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.handle_new_user()
FROM PUBLIC, anon, authenticated;

-- ==========================================
-- 8. ENABLE ROW LEVEL SECURITY
-- ==========================================

ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.addresses
ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- 9. EXPLICIT TABLE PERMISSIONS
-- ==========================================

GRANT USAGE ON SCHEMA public
TO authenticated, service_role;

REVOKE ALL ON public.profiles
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON public.addresses
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.profiles
TO authenticated;

-- Customers cannot modify their role or ID.

GRANT UPDATE (
    full_name,
    phone,
    company_name
)
ON public.profiles
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.addresses
TO authenticated;

GRANT ALL ON public.profiles
TO service_role;

GRANT ALL ON public.addresses
TO service_role;

-- ==========================================
-- 10. PROFILE SECURITY POLICIES
-- ==========================================

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.is_admin());

-- ==========================================
-- 11. ADDRESS SECURITY POLICIES
-- ==========================================

CREATE POLICY "Users can view own addresses"
ON public.addresses
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can create own addresses"
ON public.addresses
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own addresses"
ON public.addresses
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own addresses"
ON public.addresses
FOR DELETE
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all addresses"
ON public.addresses
FOR SELECT
TO authenticated
USING (public.is_admin());

-- Refresh PostgREST schema cache

NOTIFY pgrst, 'reload schema';

COMMIT;
 