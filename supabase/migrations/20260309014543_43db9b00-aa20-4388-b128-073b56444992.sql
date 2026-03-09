
-- Add payment fields to orders table
ALTER TABLE public.orders 
  ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'cod',
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS payment_reference text;

-- Add contact & payment fields to shops table
ALTER TABLE public.shops 
  ADD COLUMN IF NOT EXISTS upi_id text,
  ADD COLUMN IF NOT EXISTS upi_qr_url text,
  ADD COLUMN IF NOT EXISTS phone text;

-- Add agent_phone and customer_phone to deliveries table (for contact sharing)
ALTER TABLE public.deliveries 
  ADD COLUMN IF NOT EXISTS agent_phone text,
  ADD COLUMN IF NOT EXISTS customer_phone text;

-- Add admin phone config table (for storing admin contact)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'app_settings' AND policyname = 'Anyone can read app settings') THEN
    CREATE POLICY "Anyone can read app settings"
      ON public.app_settings FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'app_settings' AND policyname = 'Admins can manage app settings') THEN
    CREATE POLICY "Admins can manage app settings"
      ON public.app_settings FOR ALL
      USING (has_role(auth.uid(), 'admin'::app_role))
      WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
  END IF;
END $$;

INSERT INTO public.app_settings (id, value) 
VALUES ('admin_phone', '+91 9876543210')
ON CONFLICT (id) DO NOTHING;

-- Fix orders RLS: shop owner update with proper WITH CHECK
DROP POLICY IF EXISTS "Shop owners can update order status" ON public.orders;
CREATE POLICY "Shop owners can update order status"
  ON public.orders FOR UPDATE
  USING (EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()));

-- Allow delivery agents to view assigned orders
DROP POLICY IF EXISTS "Delivery agents can view assigned orders" ON public.orders;
CREATE POLICY "Delivery agents can view assigned orders"
  ON public.orders FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.deliveries 
    WHERE deliveries.order_id = orders.id AND deliveries.agent_id = auth.uid()
  ));

-- Allow delivery agents to update order status
DROP POLICY IF EXISTS "Delivery agents can update order status" ON public.orders;
CREATE POLICY "Delivery agents can update order status"
  ON public.orders FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.deliveries 
    WHERE deliveries.order_id = orders.id AND deliveries.agent_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.deliveries 
    WHERE deliveries.order_id = orders.id AND deliveries.agent_id = auth.uid()
  ));
