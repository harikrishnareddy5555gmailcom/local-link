
-- 1. Create SECURITY DEFINER function to check delivery agent assignment (breaks RLS recursion)
CREATE OR REPLACE FUNCTION public.is_delivery_agent_for_order(_user_id uuid, _order_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.deliveries
    WHERE agent_id = _user_id AND order_id = _order_id
  )
$$;

-- 2. Drop the problematic circular policies
DROP POLICY IF EXISTS "Delivery agents can view assigned orders" ON public.orders;
DROP POLICY IF EXISTS "Delivery agents can update order status" ON public.orders;

-- 3. Recreate using the SECURITY DEFINER function (no RLS recursion)
CREATE POLICY "Delivery agents can view assigned orders"
  ON public.orders FOR SELECT TO authenticated
  USING (is_delivery_agent_for_order(auth.uid(), id));

CREATE POLICY "Delivery agents can update order status"
  ON public.orders FOR UPDATE TO authenticated
  USING (is_delivery_agent_for_order(auth.uid(), id))
  WITH CHECK (is_delivery_agent_for_order(auth.uid(), id));

-- 4. Add charges columns to shops
ALTER TABLE public.shops ADD COLUMN IF NOT EXISTS delivery_fee numeric NOT NULL DEFAULT 0;
ALTER TABLE public.shops ADD COLUMN IF NOT EXISTS packaging_fee numeric NOT NULL DEFAULT 0;

-- 5. Add platform fee to app_settings
INSERT INTO public.app_settings (id, value) VALUES ('platform_fee', '0')
ON CONFLICT (id) DO NOTHING;

-- 6. Ensure trigger exists for order status tracking
DROP TRIGGER IF EXISTS on_order_status_change ON public.orders;
CREATE TRIGGER on_order_status_change
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION track_order_status_change();
