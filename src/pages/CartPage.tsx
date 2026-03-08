import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import { useLocationCtx } from '@/contexts/LocationContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MapPin, Minus, Plus, Trash2, ArrowLeft, ShoppingBag, Tag } from 'lucide-react';
import { toast } from 'sonner';

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, total, itemCount } = useCart();
  const { location, address } = useLocationCtx();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(address);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    const { data } = await supabase
      .from('offers')
      .select('*')
      .eq('code', couponCode.trim().toUpperCase())
      .eq('is_active', true)
      .gte('valid_to', new Date().toISOString())
      .single();

    if (!data) {
      toast.error('Invalid or expired coupon');
      return;
    }

    if (total < Number(data.min_order)) {
      toast.error(`Minimum order ₹${data.min_order} required`);
      return;
    }

    let disc = 0;
    if (data.type === 'percentage') disc = Math.round(total * Number(data.value) / 100);
    else if (data.type === 'flat') disc = Number(data.value);
    
    setDiscount(disc);
    toast.success(`Coupon applied! ₹${disc} off`);
  };

  const handleCheckout = async () => {
    if (!user || !location) {
      toast.error('Please set your location first');
      return;
    }
    if (items.length === 0) return;

    setPlacing(true);
    try {
      // Group items by shop
      const shopGroups = items.reduce((acc, item) => {
        const shopId = item.product.shop_id || 'unknown';
        if (!acc[shopId]) acc[shopId] = [];
        acc[shopId].push(item);
        return acc;
      }, {} as Record<string, typeof items>);

      for (const [shopId, shopItems] of Object.entries(shopGroups)) {
        const orderTotal = shopItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
        
        const { data: order, error } = await supabase
          .from('orders')
          .insert({
            customer_id: user.id,
            shop_id: shopId,
            total: orderTotal - discount,
            delivery_lat: location.lat,
            delivery_lng: location.lng,
            delivery_address: deliveryAddress || `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`,
            coupon_code: couponCode || null,
            discount,
          })
          .select()
          .single();

        if (error) throw error;
        if (!order) throw new Error('Failed to create order');

        // Insert order items
        const orderItems = shopItems.map(item => ({
          order_id: order.id,
          product_id: item.product.id,
          product_name: item.product.name,
          quantity: item.quantity,
          price: item.product.price,
        }));

        const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
        if (itemsError) throw itemsError;
      }

      toast.success('Order placed successfully!');
      clearCart();
      setDiscount(0);
      setCouponCode('');
      navigate('/orders');
    } catch (err: any) {
      toast.error(err.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card sticky top-0 z-50">
          <div className="container flex items-center gap-3 h-14">
            <Button variant="ghost" size="icon" onClick={() => navigate('/browse')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="font-display font-bold text-lg">Your Cart</span>
          </div>
        </header>
        <div className="container py-20 text-center">
          <ShoppingBag className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
          <h2 className="text-xl font-display font-semibold mb-2">Cart is empty</h2>
          <p className="text-muted-foreground mb-6">Add items from nearby shops to get started</p>
          <Button variant="hero" onClick={() => navigate('/browse')}>Browse Shops</Button>
        </div>
      </div>
    );
  }

  const finalTotal = Math.max(0, total - discount);

  return (
    <div className="min-h-screen bg-background pb-48">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center gap-3 h-14">
          <Button variant="ghost" size="icon" onClick={() => navigate('/browse')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-display font-bold text-lg">Your Cart ({itemCount})</span>
        </div>
      </header>

      <div className="container py-6 max-w-lg space-y-4">
        {items.map(({ product, quantity }) => (
          <div key={product.id} className="geo-card p-4 flex items-center gap-4">
            <div className="flex-1">
              <h3 className="font-medium">{product.name}</h3>
              <p className="text-sm text-muted-foreground">{product.description}</p>
              <p className="font-display font-bold text-primary mt-1">₹{product.price * quantity}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(product.id, quantity - 1)}>
                <Minus className="h-3 w-3" />
              </Button>
              <span className="w-6 text-center text-sm font-medium">{quantity}</span>
              <Button variant="default" size="icon" className="h-8 w-8" onClick={() => updateQuantity(product.id, quantity + 1)}>
                <Plus className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeItem(product.id)}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}

        {/* Delivery Address */}
        <div className="geo-card p-4">
          <label className="text-sm font-medium mb-2 block flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-primary" /> Delivery Address
          </label>
          <Input
            value={deliveryAddress}
            onChange={e => setDeliveryAddress(e.target.value)}
            placeholder="Enter delivery address..."
          />
          {location && (
            <p className="text-xs text-muted-foreground mt-1">📍 {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</p>
          )}
        </div>

        {/* Coupon */}
        <div className="geo-card p-4">
          <label className="text-sm font-medium mb-2 block flex items-center gap-1">
            <Tag className="h-3.5 w-3.5 text-accent" /> Apply Coupon
          </label>
          <div className="flex gap-2">
            <Input
              value={couponCode}
              onChange={e => setCouponCode(e.target.value.toUpperCase())}
              placeholder="Enter coupon code"
              className="font-mono"
            />
            <Button variant="outline" onClick={applyCoupon}>Apply</Button>
          </div>
          {discount > 0 && (
            <p className="text-sm text-primary mt-2">✅ Discount: -₹{discount}</p>
          )}
        </div>
      </div>

      {/* Checkout bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-4 z-50">
        <div className="container max-w-lg">
          <div className="space-y-1 mb-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>₹{total}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-primary">Discount</span>
                <span className="text-primary">-₹{discount}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 border-t">
              <span className="font-medium">Total</span>
              <span className="text-2xl font-display font-bold">₹{finalTotal}</span>
            </div>
          </div>
          <Button variant="hero" size="lg" className="w-full" onClick={handleCheckout} disabled={placing}>
            {placing ? 'Placing Order...' : 'Place Order'}
          </Button>
        </div>
      </div>
    </div>
  );
}
