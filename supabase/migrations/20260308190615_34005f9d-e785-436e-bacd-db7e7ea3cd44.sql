
-- Allow customers to cancel their own pending orders
CREATE POLICY "Customers can cancel own orders" ON public.orders
FOR UPDATE TO authenticated
USING (auth.uid() = customer_id AND status IN ('ORDER_PLACED', 'ACCEPTED_BY_BUSINESS'))
WITH CHECK (auth.uid() = customer_id AND status = 'CANCELLED');
