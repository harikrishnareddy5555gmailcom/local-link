
INSERT INTO shop_categories (name, icon) VALUES
  ('Grocery', '🛒'),
  ('Pharmacy', '💊'),
  ('Food & Restaurant', '🍔'),
  ('Dairy & Milk', '🥛'),
  ('Bakery', '🍰'),
  ('Electronics', '📱')
ON CONFLICT DO NOTHING;
