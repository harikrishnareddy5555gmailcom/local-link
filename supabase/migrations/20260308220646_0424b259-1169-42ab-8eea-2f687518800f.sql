
-- FIX: Convert ALL restrictive policies to permissive and restore triggers

-- user_roles
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- profiles
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- shops
DROP POLICY IF EXISTS "Anyone can view active shops" ON public.shops;
DROP POLICY IF EXISTS "Owners can insert their shops" ON public.shops;
DROP POLICY IF EXISTS "Owners can update their shops" ON public.shops;
DROP POLICY IF EXISTS "Owners can delete their shops" ON public.shops;
DROP POLICY IF EXISTS "Admins can manage shops" ON public.shops;
CREATE POLICY "Anyone can view active shops" ON public.shops FOR SELECT USING (true);
CREATE POLICY "Owners can insert their shops" ON public.shops FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can update their shops" ON public.shops FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can delete their shops" ON public.shops FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "Admins can manage shops" ON public.shops FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- products
DROP POLICY IF EXISTS "Anyone can view products" ON public.products;
DROP POLICY IF EXISTS "Shop owners can manage products" ON public.products;
CREATE POLICY "Anyone can view products" ON public.products FOR SELECT USING (true);
CREATE POLICY "Shop owners can manage products" ON public.products FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM shops WHERE shops.id = products.shop_id AND shops.owner_id = auth.uid()));

-- product_categories
DROP POLICY IF EXISTS "Anyone can view product categories" ON public.product_categories;
DROP POLICY IF EXISTS "Shop owners can manage product categories" ON public.product_categories;
CREATE POLICY "Anyone can view product categories" ON public.product_categories FOR SELECT USING (true);
CREATE POLICY "Shop owners can manage product categories" ON public.product_categories FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM shops WHERE shops.id = product_categories.shop_id AND shops.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM shops WHERE shops.id = product_categories.shop_id AND shops.owner_id = auth.uid()));

-- orders
DROP POLICY IF EXISTS "Admins can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Customers can view own orders" ON public.orders;
DROP POLICY IF EXISTS "Shop owners can view their orders" ON public.orders;
DROP POLICY IF EXISTS "Customers can create orders" ON public.orders;
DROP POLICY IF EXISTS "Customers can cancel own orders" ON public.orders;
DROP POLICY IF EXISTS "Shop owners can update order status" ON public.orders;
DROP POLICY IF EXISTS "Admins can manage all orders" ON public.orders;
CREATE POLICY "Customers can view own orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid() = customer_id);
CREATE POLICY "Shop owners can view their orders" ON public.orders FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()));
CREATE POLICY "Admins can view all orders" ON public.orders FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Customers can create orders" ON public.orders FOR INSERT TO authenticated WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Customers can cancel own orders" ON public.orders FOR UPDATE TO authenticated USING (auth.uid() = customer_id AND status IN ('ORDER_PLACED', 'ACCEPTED_BY_BUSINESS')) WITH CHECK (auth.uid() = customer_id AND status = 'CANCELLED');
CREATE POLICY "Shop owners can update order status" ON public.orders FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()));
CREATE POLICY "Admins can manage all orders" ON public.orders FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- order_items
DROP POLICY IF EXISTS "Admins can view all order items" ON public.order_items;
DROP POLICY IF EXISTS "Users can view order items for their orders" ON public.order_items;
DROP POLICY IF EXISTS "Customers can insert order items" ON public.order_items;
CREATE POLICY "Users can view order items for their orders" ON public.order_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND (orders.customer_id = auth.uid() OR EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()))));
CREATE POLICY "Admins can view all order items" ON public.order_items FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Customers can insert order items" ON public.order_items FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.customer_id = auth.uid()));

-- order_status_history
DROP POLICY IF EXISTS "Users can view status history for their orders" ON public.order_status_history;
DROP POLICY IF EXISTS "Related users can insert status history" ON public.order_status_history;
CREATE POLICY "Users can view status history for their orders" ON public.order_status_history FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM orders WHERE orders.id = order_status_history.order_id AND (orders.customer_id = auth.uid() OR EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()))));
CREATE POLICY "Related users can insert status history" ON public.order_status_history FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM orders WHERE orders.id = order_status_history.order_id AND (orders.customer_id = auth.uid() OR EXISTS (SELECT 1 FROM shops WHERE shops.id = orders.shop_id AND shops.owner_id = auth.uid()))) OR has_role(auth.uid(), 'admin'::app_role));

-- deliveries
DROP POLICY IF EXISTS "Admins can manage deliveries" ON public.deliveries;
DROP POLICY IF EXISTS "Agents can view their deliveries" ON public.deliveries;
DROP POLICY IF EXISTS "Agents can update their deliveries" ON public.deliveries;
DROP POLICY IF EXISTS "Shop owners can view deliveries for their orders" ON public.deliveries;
DROP POLICY IF EXISTS "Customers can view deliveries for their orders" ON public.deliveries;
CREATE POLICY "Agents can view their deliveries" ON public.deliveries FOR SELECT TO authenticated USING (auth.uid() = agent_id);
CREATE POLICY "Agents can update their deliveries" ON public.deliveries FOR UPDATE TO authenticated USING (auth.uid() = agent_id) WITH CHECK (auth.uid() = agent_id);
CREATE POLICY "Shop owners can view deliveries for their orders" ON public.deliveries FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM orders JOIN shops ON shops.id = orders.shop_id WHERE orders.id = deliveries.order_id AND shops.owner_id = auth.uid()));
CREATE POLICY "Customers can view deliveries for their orders" ON public.deliveries FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM orders WHERE orders.id = deliveries.order_id AND orders.customer_id = auth.uid()));
CREATE POLICY "Admins can manage deliveries" ON public.deliveries FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- notifications
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "System can insert notifications" ON public.notifications FOR INSERT WITH CHECK (true);

-- offers
DROP POLICY IF EXISTS "Anyone can view active offers" ON public.offers;
DROP POLICY IF EXISTS "Admins can manage all offers" ON public.offers;
DROP POLICY IF EXISTS "Shop owners can manage their offers" ON public.offers;
CREATE POLICY "Anyone can view active offers" ON public.offers FOR SELECT USING (true);
CREATE POLICY "Admins can manage all offers" ON public.offers FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Shop owners can manage their offers" ON public.offers FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM shops WHERE shops.id = offers.shop_id AND shops.owner_id = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM shops WHERE shops.id = offers.shop_id AND shops.owner_id = auth.uid()));

-- reviews
DROP POLICY IF EXISTS "Anyone can view reviews" ON public.reviews;
DROP POLICY IF EXISTS "Customers can create reviews for their orders" ON public.reviews;
DROP POLICY IF EXISTS "Customers can update own reviews" ON public.reviews;
CREATE POLICY "Anyone can view reviews" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Customers can create reviews for their orders" ON public.reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = customer_id AND EXISTS (SELECT 1 FROM orders WHERE orders.id = reviews.order_id AND orders.customer_id = auth.uid() AND orders.status = 'DELIVERED'));
CREATE POLICY "Customers can update own reviews" ON public.reviews FOR UPDATE TO authenticated USING (auth.uid() = customer_id) WITH CHECK (auth.uid() = customer_id);

-- saved_addresses
DROP POLICY IF EXISTS "Users can manage own addresses" ON public.saved_addresses;
CREATE POLICY "Users can manage own addresses" ON public.saved_addresses FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- shop_categories
DROP POLICY IF EXISTS "Anyone can view categories" ON public.shop_categories;
DROP POLICY IF EXISTS "Admins can manage categories" ON public.shop_categories;
CREATE POLICY "Anyone can view categories" ON public.shop_categories FOR SELECT USING (true);
CREATE POLICY "Admins can manage categories" ON public.shop_categories FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role)) WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- TRIGGERS
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS on_order_status_change ON public.orders;
CREATE TRIGGER on_order_status_change AFTER UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.track_order_status_change();
