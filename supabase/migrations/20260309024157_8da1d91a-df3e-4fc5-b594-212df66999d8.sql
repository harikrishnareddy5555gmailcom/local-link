
-- 1. Admin can update any profile (for approvals/rejections)
CREATE POLICY "Admins can update any profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- 2. Backfill email column in profiles from auth.users
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.user_id = u.id AND p.email IS NULL;

-- 3. Ensure admin_phone exists in app_settings
INSERT INTO public.app_settings (id, value)
VALUES ('admin_phone', '+91 9876543210')
ON CONFLICT (id) DO NOTHING;

-- 4. Admin can view all profiles (already exists but adding ALL policy)
CREATE POLICY "Admins can manage all profiles"
  ON public.profiles FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
