
-- 1. Allow shop owners to INSERT deliveries (for assigning delivery agents)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'deliveries' AND policyname = 'Shop owners can insert deliveries') THEN
    CREATE POLICY "Shop owners can insert deliveries"
      ON public.deliveries FOR INSERT
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.orders
          JOIN public.shops ON shops.id = orders.shop_id
          WHERE orders.id = deliveries.order_id AND shops.owner_id = auth.uid()
        )
      );
  END IF;
END $$;

-- 2. Add email column to profiles for admin visibility
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;

-- 3. Update handle_new_user to store email in profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _role app_role;
BEGIN
  _role := COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'customer');
  
  INSERT INTO public.profiles (user_id, full_name, phone, email, is_approved)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    NEW.email,
    CASE WHEN _role = 'customer' THEN true ELSE false END
  );
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, _role);
  
  RETURN NEW;
END;
$$;

-- 4. Enable realtime for live updates
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.deliveries;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
