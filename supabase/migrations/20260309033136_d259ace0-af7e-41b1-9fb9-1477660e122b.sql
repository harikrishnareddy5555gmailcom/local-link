-- Allow business owners to view delivery_agent roles (needed for assigning delivery agents to orders)
CREATE POLICY "Business owners can view delivery agent roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (
    role = 'delivery_agent' AND 
    has_role(auth.uid(), 'business_owner'::app_role)
  );