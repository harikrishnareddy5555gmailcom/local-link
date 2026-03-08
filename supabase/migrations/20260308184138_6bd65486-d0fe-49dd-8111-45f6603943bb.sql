
-- Fix permissive INSERT policies

-- order_status_history: only allow if user is related to the order
DROP POLICY "Authenticated can insert status history" ON public.order_status_history;
CREATE POLICY "Related users can insert status history" ON public.order_status_history FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.orders
    WHERE orders.id = order_status_history.order_id
    AND (orders.customer_id = auth.uid() OR EXISTS (SELECT 1 FROM public.shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()))
  ) OR public.has_role(auth.uid(), 'admin'));

-- notifications: restrict insert to system/triggers (use security definer fn instead)
DROP POLICY "System can insert notifications" ON public.notifications;
CREATE POLICY "Admins can insert notifications" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
