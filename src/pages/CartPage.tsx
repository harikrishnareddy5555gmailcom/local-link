import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import { useLocationCtx } from '@/contexts/LocationContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MapPin, Minus, Plus, Trash2, ShoppingBag, Tag, CreditCard, QrCode, Banknote } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type PaymentMethod = 'cod' | 'upi';

interface ShopCharges {
  delivery_fee: number;
  packaging_fee: number;
}

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, total, itemCount } = useCart();
  const { location, address } = useLocationCtx();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(address);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [showUpiDialog, setShowUpiDialog] = useState(false);
  const [shopUpiDetails, setShopUpiDetails] = useState<{ upi_id: string | null; upi_qr_url: string | null; name: string } | null>(null);
  const [paymentReference, setPaymentReference] = useState('');
  const [shopCharges, setShopCharges] = useState<ShopCharges>({ delivery_fee: 0, packaging_fee: 0 });
  const [platformFee, setPlatformFee] = useState(0);

  // Fetch charges when cart items change
  useEffect(() => {
    const fetchCharges = async () => {
      const shopId = items[0]?.product?.shop_id;
      if (!shopId) return;
      const [shopRes, settingsRes] = await Promise.all([
        supabase.from('shops').select('delivery_fee, packaging_fee').eq('id', shopId).single(),
        supabase.from('app_settings').select('value').eq('id', 'platform_fee').single(),
      ]);
      if (shopRes.data) {
        setShopCharges({
          delivery_fee: Number((shopRes.data as any).delivery_fee) || 0,
          packaging_fee: Number((shopRes.data as any).packaging_fee) || 0,
        });
      }
      if (settingsRes.data) setPlatformFee(Number(settingsRes.data.value) || 0);
    };
    if (items.length > 0) fetchCharges();
  }, [items]);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    const { data } = await supabase
      .from('offers').select('*')
      .eq('code', couponCode.trim().toUpperCase()).eq('is_active', true)
      .gte('valid_to', new Date().toISOString()).single();
    if (!data) { toast.error('Invalid or expired coupon'); return; }
    if (total < Number(data.min_order)) { toast.error(`Minimum order ₹${data.min_order} required`); return; }
    let disc = 0;
    if (data.type === 'percentage') disc = Math.round(total * Number(data.value) / 100);
    else if (data.type === 'flat') disc = Number(data.value);
    setDiscount(disc);
    toast.success(`Coupon applied! ₹${disc} off`);
  };

  const fetchShopUpiDetails = async () => {
    const shopId = items[0]?.product?.shop_id;
    if (!shopId) return;
    const { data } = await supabase.from('shops').select('name, upi_id, upi_qr_url').eq('id', shopId).single() as { data: any };
    if (data) {
      setShopUpiDetails({ upi_id: data.upi_id, upi_qr_url: data.upi_qr_url, name: data.name });
      if (!data.upi_id && !data.upi_qr_url) {
        toast.error('This shop has not set up UPI payment. Please use Cash on Delivery.');
        setPaymentMethod('cod');
        return;
      }
      setShowUpiDialog(true);
    }
  };

  const extraCharges = shopCharges.delivery_fee + shopCharges.packaging_fee + platformFee;
  const finalTotal = Math.max(0, total - discount + extraCharges);

  const handleCheckout = async () => {
    if (!user || !location) { toast.error('Please set your location first'); return; }
    if (items.length === 0) return;

    if (paymentMethod === 'upi' && !paymentReference) {
      await fetchShopUpiDetails();
      return;
    }

    setPlacing(true);
    try {
      const { data: profile } = await supabase.from('profiles').select('phone').eq('user_id', user.id).single();
      const customerPhone = profile?.phone || '';

      const shopGroups = items.reduce((acc, item) => {
        const shopId = item.product.shop_id || 'unknown';
        if (!acc[shopId]) acc[shopId] = [];
        acc[shopId].push(item);
        return acc;
      }, {} as Record<string, typeof items>);

      for (const [shopId, shopItems] of Object.entries(shopGroups)) {
        const orderTotal = shopItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
        const grandTotal = Math.max(0, orderTotal - discount + extraCharges);
        const { data: order, error } = await supabase.from('orders').insert({
          customer_id: user.id, 
          shop_id: shopId, 
          total: grandTotal,
          delivery_lat: location.lat, 
          delivery_lng: location.lng,
          delivery_address: deliveryAddress || `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`,
          coupon_code: couponCode || null, 
          discount,
          payment_method: paymentMethod,
          payment_status: paymentMethod === 'upi' ? 'paid' : 'pending',
          payment_reference: paymentReference || null,
          notes: `Customer: ${customerPhone} | Delivery: ₹${shopCharges.delivery_fee} | Packaging: ₹${shopCharges.packaging_fee} | Platform: ₹${platformFee}`,
        } as any).select().single();
        if (error) throw error;
        if (!order) throw new Error('Failed to create order');
        const orderItems = shopItems.map(item => ({
          order_id: order.id, product_id: item.product.id,
          product_name: item.product.name, quantity: item.quantity, price: item.product.price,
        }));
        const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
        if (itemsError) throw itemsError;
      }
      toast.success('Order placed successfully!');
      clearCart(); setDiscount(0); setCouponCode(''); setPaymentReference('');
      navigate('/orders');
    } catch (err: any) {
      toast.error(err.message || 'Failed to place order');
    } finally { setPlacing(false); }
  };

  if (items.length === 0) {
    return (
      <div className="p-6 text-center py-20">
        <ShoppingBag className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
        <h2 className="text-xl font-display font-semibold mb-2">Cart is empty</h2>
        <p className="text-muted-foreground mb-6">Add items from nearby shops to get started</p>
        <Button variant="hero" onClick={() => navigate('/browse')}>Browse Shops</Button>
      </div>
    );
  }

  return (
    <div className="pb-48">
      <div className="p-6 max-w-lg mx-auto space-y-4">
        <h1 className="text-xl font-display font-bold">Your Cart ({itemCount})</h1>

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

        <div className="geo-card p-4">
          <label className="text-sm font-medium mb-2 block flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-primary" /> Delivery Address
          </label>
          <Input value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} placeholder="Enter delivery address..." />
          {location && <p className="text-xs text-muted-foreground mt-1">📍 {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</p>}
        </div>

        {/* Payment Method */}
        <div className="geo-card p-4">
          <label className="text-sm font-medium mb-3 block flex items-center gap-1">
            <CreditCard className="h-3.5 w-3.5 text-primary" /> Payment Method
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => { setPaymentMethod('cod'); setPaymentReference(''); }}
              className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                paymentMethod === 'cod'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/40'
              }`}
            >
              <Banknote className="h-5 w-5 text-primary" />
              <div className="text-left">
                <p className="text-sm font-medium">Cash on Delivery</p>
                <p className="text-xs text-muted-foreground">Pay when delivered</p>
              </div>
            </button>
            <button
              onClick={() => setPaymentMethod('upi')}
              className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                paymentMethod === 'upi'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/40'
              }`}
            >
              <QrCode className="h-5 w-5 text-primary" />
              <div className="text-left">
                <p className="text-sm font-medium">UPI Payment</p>
                <p className="text-xs text-muted-foreground">Pay via UPI / QR</p>
              </div>
            </button>
          </div>
          {paymentReference && (
            <div className="mt-3 p-2 rounded-lg bg-primary/5 border border-primary/20">
              <p className="text-xs text-primary font-medium">✅ UPI Payment reference: {paymentReference}</p>
            </div>
          )}
        </div>

        <div className="geo-card p-4">
          <label className="text-sm font-medium mb-2 block flex items-center gap-1">
            <Tag className="h-3.5 w-3.5 text-accent" /> Apply Coupon
          </label>
          <div className="flex gap-2">
            <Input value={couponCode} onChange={e => setCouponCode(e.target.value.toUpperCase())} placeholder="Enter coupon code" className="font-mono" />
            <Button variant="outline" onClick={applyCoupon}>Apply</Button>
          </div>
          {discount > 0 && <p className="text-sm text-primary mt-2">✅ Discount: -₹{discount}</p>}
        </div>
      </div>

      {/* UPI Payment Dialog */}
      <Dialog open={showUpiDialog} onOpenChange={setShowUpiDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-primary" /> Pay via UPI
            </DialogTitle>
          </DialogHeader>
          {shopUpiDetails && (
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-1">Pay to</p>
                <p className="font-display font-bold text-lg">{shopUpiDetails.name}</p>
                <p className="text-2xl font-display font-bold text-primary mt-1">₹{finalTotal}</p>
              </div>

              {shopUpiDetails.upi_qr_url && (
                <div className="flex justify-center">
                  <div className="p-4 bg-background rounded-xl border-2 border-border">
                    <img src={shopUpiDetails.upi_qr_url} alt="UPI QR Code" className="h-48 w-48 object-contain" />
                  </div>
                </div>
              )}

              {shopUpiDetails.upi_id && (
                <div className="text-center p-3 rounded-lg bg-secondary">
                  <p className="text-xs text-muted-foreground mb-1">UPI ID</p>
                  <p className="font-mono font-bold text-foreground select-all">{shopUpiDetails.upi_id}</p>
                  <Button
                    variant="ghost" size="sm" className="mt-1"
                    onClick={() => {
                      navigator.clipboard.writeText(shopUpiDetails.upi_id || '');
                      toast.success('UPI ID copied!');
                    }}
                  >
                    Copy UPI ID
                  </Button>
                </div>
              )}

              <div>
                <label className="text-sm font-medium mb-1 block">Transaction / Reference ID</label>
                <Input
                  value={paymentReference}
                  onChange={e => setPaymentReference(e.target.value)}
                  placeholder="Enter UPI transaction ID after payment"
                />
                <p className="text-xs text-muted-foreground mt-1">Enter the transaction ID from your UPI app after making the payment</p>
              </div>

              <Button
                variant="hero" className="w-full"
                disabled={!paymentReference.trim()}
                onClick={() => {
                  setShowUpiDialog(false);
                  handleCheckout();
                }}
              >
                Confirm Payment & Place Order
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <div className="fixed bottom-0 right-0 left-0 md:left-[--sidebar-width] bg-card border-t p-4 z-30">
        <div className="max-w-lg mx-auto">
          <div className="space-y-1 mb-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span><span>₹{total}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-primary">Discount</span><span className="text-primary">-₹{discount}</span>
              </div>
            )}
            {shopCharges.delivery_fee > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery Fee</span><span>₹{shopCharges.delivery_fee}</span>
              </div>
            )}
            {shopCharges.packaging_fee > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Packaging Fee</span><span>₹{shopCharges.packaging_fee}</span>
              </div>
            )}
            {platformFee > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Platform Fee</span><span>₹{platformFee}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Payment</span>
              <span className="text-xs">{paymentMethod === 'upi' ? '💳 UPI' : '💵 Cash on Delivery'}</span>
            </div>
            <div className="flex justify-between pt-1 border-t">
              <span className="font-medium">Total</span>
              <span className="text-2xl font-display font-bold">₹{finalTotal}</span>
            </div>
          </div>
          <Button variant="hero" size="lg" className="w-full" onClick={handleCheckout} disabled={placing}>
            {placing ? 'Placing Order...' : paymentMethod === 'upi' && !paymentReference ? 'Pay & Place Order' : 'Place Order'}
          </Button>
        </div>
      </div>
    </div>
  );
}
  const { items, updateQuantity, removeItem, clearCart, total, itemCount } = useCart();
  const { location, address } = useLocationCtx();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(address);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [showUpiDialog, setShowUpiDialog] = useState(false);
  const [shopUpiDetails, setShopUpiDetails] = useState<{ upi_id: string | null; upi_qr_url: string | null; name: string } | null>(null);
  const [paymentReference, setPaymentReference] = useState('');

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    const { data } = await supabase
      .from('offers').select('*')
      .eq('code', couponCode.trim().toUpperCase()).eq('is_active', true)
      .gte('valid_to', new Date().toISOString()).single();
    if (!data) { toast.error('Invalid or expired coupon'); return; }
    if (total < Number(data.min_order)) { toast.error(`Minimum order ₹${data.min_order} required`); return; }
    let disc = 0;
    if (data.type === 'percentage') disc = Math.round(total * Number(data.value) / 100);
    else if (data.type === 'flat') disc = Number(data.value);
    setDiscount(disc);
    toast.success(`Coupon applied! ₹${disc} off`);
  };

  const fetchShopUpiDetails = async () => {
    // Get the first shop from cart items
    const shopId = items[0]?.product?.shop_id;
    if (!shopId) return;
    const { data } = await supabase.from('shops').select('name, upi_id, upi_qr_url').eq('id', shopId).single() as { data: any };
    if (data) {
      setShopUpiDetails({ upi_id: data.upi_id, upi_qr_url: data.upi_qr_url, name: data.name });
      if (!data.upi_id && !data.upi_qr_url) {
        toast.error('This shop has not set up UPI payment. Please use Cash on Delivery.');
        setPaymentMethod('cod');
        return;
      }
      setShowUpiDialog(true);
    }
  };

  const handleCheckout = async () => {
    if (!user || !location) { toast.error('Please set your location first'); return; }
    if (items.length === 0) return;

    // If UPI selected, fetch shop UPI details and show dialog
    if (paymentMethod === 'upi' && !paymentReference) {
      await fetchShopUpiDetails();
      return;
    }

    setPlacing(true);
    try {
      // Get user phone for delivery contact
      const { data: profile } = await supabase.from('profiles').select('phone').eq('user_id', user.id).single();
      const customerPhone = profile?.phone || '';

      const shopGroups = items.reduce((acc, item) => {
        const shopId = item.product.shop_id || 'unknown';
        if (!acc[shopId]) acc[shopId] = [];
        acc[shopId].push(item);
        return acc;
      }, {} as Record<string, typeof items>);

      for (const [shopId, shopItems] of Object.entries(shopGroups)) {
        const orderTotal = shopItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
        const { data: order, error } = await supabase.from('orders').insert({
          customer_id: user.id, 
          shop_id: shopId, 
          total: orderTotal - discount,
          delivery_lat: location.lat, 
          delivery_lng: location.lng,
          delivery_address: deliveryAddress || `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`,
          coupon_code: couponCode || null, 
          discount,
          payment_method: paymentMethod,
          payment_status: paymentMethod === 'upi' ? 'paid' : 'pending',
          payment_reference: paymentReference || null,
          notes: customerPhone ? `Customer: ${customerPhone}` : '',
        } as any).select().single();
        if (error) throw error;
        if (!order) throw new Error('Failed to create order');
        const orderItems = shopItems.map(item => ({
          order_id: order.id, product_id: item.product.id,
          product_name: item.product.name, quantity: item.quantity, price: item.product.price,
        }));
        const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
        if (itemsError) throw itemsError;
      }
      toast.success('Order placed successfully!');
      clearCart(); setDiscount(0); setCouponCode(''); setPaymentReference('');
      navigate('/orders');
    } catch (err: any) {
      toast.error(err.message || 'Failed to place order');
    } finally { setPlacing(false); }
  };

  if (items.length === 0) {
    return (
      <div className="p-6 text-center py-20">
        <ShoppingBag className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
        <h2 className="text-xl font-display font-semibold mb-2">Cart is empty</h2>
        <p className="text-muted-foreground mb-6">Add items from nearby shops to get started</p>
        <Button variant="hero" onClick={() => navigate('/browse')}>Browse Shops</Button>
      </div>
    );
  }

  const finalTotal = Math.max(0, total - discount);

  return (
    <div className="pb-48">
      <div className="p-6 max-w-lg mx-auto space-y-4">
        <h1 className="text-xl font-display font-bold">Your Cart ({itemCount})</h1>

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

        <div className="geo-card p-4">
          <label className="text-sm font-medium mb-2 block flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-primary" /> Delivery Address
          </label>
          <Input value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} placeholder="Enter delivery address..." />
          {location && <p className="text-xs text-muted-foreground mt-1">📍 {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</p>}
        </div>

        {/* Payment Method */}
        <div className="geo-card p-4">
          <label className="text-sm font-medium mb-3 block flex items-center gap-1">
            <CreditCard className="h-3.5 w-3.5 text-primary" /> Payment Method
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => { setPaymentMethod('cod'); setPaymentReference(''); }}
              className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                paymentMethod === 'cod'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/40'
              }`}
            >
              <Banknote className="h-5 w-5 text-primary" />
              <div className="text-left">
                <p className="text-sm font-medium">Cash on Delivery</p>
                <p className="text-xs text-muted-foreground">Pay when delivered</p>
              </div>
            </button>
            <button
              onClick={() => setPaymentMethod('upi')}
              className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                paymentMethod === 'upi'
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/40'
              }`}
            >
              <QrCode className="h-5 w-5 text-primary" />
              <div className="text-left">
                <p className="text-sm font-medium">UPI Payment</p>
                <p className="text-xs text-muted-foreground">Pay via UPI / QR</p>
              </div>
            </button>
          </div>
          {paymentReference && (
            <div className="mt-3 p-2 rounded-lg bg-primary/5 border border-primary/20">
              <p className="text-xs text-primary font-medium">✅ UPI Payment reference: {paymentReference}</p>
            </div>
          )}
        </div>

        <div className="geo-card p-4">
          <label className="text-sm font-medium mb-2 block flex items-center gap-1">
            <Tag className="h-3.5 w-3.5 text-accent" /> Apply Coupon
          </label>
          <div className="flex gap-2">
            <Input value={couponCode} onChange={e => setCouponCode(e.target.value.toUpperCase())} placeholder="Enter coupon code" className="font-mono" />
            <Button variant="outline" onClick={applyCoupon}>Apply</Button>
          </div>
          {discount > 0 && <p className="text-sm text-primary mt-2">✅ Discount: -₹{discount}</p>}
        </div>
      </div>

      {/* UPI Payment Dialog */}
      <Dialog open={showUpiDialog} onOpenChange={setShowUpiDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-primary" /> Pay via UPI
            </DialogTitle>
          </DialogHeader>
          {shopUpiDetails && (
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-1">Pay to</p>
                <p className="font-display font-bold text-lg">{shopUpiDetails.name}</p>
                <p className="text-2xl font-display font-bold text-primary mt-1">₹{finalTotal}</p>
              </div>

              {shopUpiDetails.upi_qr_url && (
                <div className="flex justify-center">
                  <div className="p-4 bg-white rounded-xl border-2 border-border">
                    <img src={shopUpiDetails.upi_qr_url} alt="UPI QR Code" className="h-48 w-48 object-contain" />
                  </div>
                </div>
              )}

              {shopUpiDetails.upi_id && (
                <div className="text-center p-3 rounded-lg bg-secondary">
                  <p className="text-xs text-muted-foreground mb-1">UPI ID</p>
                  <p className="font-mono font-bold text-foreground select-all">{shopUpiDetails.upi_id}</p>
                  <Button
                    variant="ghost" size="sm" className="mt-1"
                    onClick={() => {
                      navigator.clipboard.writeText(shopUpiDetails.upi_id || '');
                      toast.success('UPI ID copied!');
                    }}
                  >
                    Copy UPI ID
                  </Button>
                </div>
              )}

              <div>
                <label className="text-sm font-medium mb-1 block">Transaction / Reference ID</label>
                <Input
                  value={paymentReference}
                  onChange={e => setPaymentReference(e.target.value)}
                  placeholder="Enter UPI transaction ID after payment"
                />
                <p className="text-xs text-muted-foreground mt-1">Enter the transaction ID from your UPI app after making the payment</p>
              </div>

              <Button
                variant="hero" className="w-full"
                disabled={!paymentReference.trim()}
                onClick={() => {
                  setShowUpiDialog(false);
                  handleCheckout();
                }}
              >
                Confirm Payment & Place Order
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <div className="fixed bottom-0 right-0 left-0 md:left-[--sidebar-width] bg-card border-t p-4 z-30">
        <div className="max-w-lg mx-auto">
          <div className="space-y-1 mb-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span><span>₹{total}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-primary">Discount</span><span className="text-primary">-₹{discount}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Payment</span>
              <span className="text-xs">{paymentMethod === 'upi' ? '💳 UPI' : '💵 Cash on Delivery'}</span>
            </div>
            <div className="flex justify-between pt-1 border-t">
              <span className="font-medium">Total</span>
              <span className="text-2xl font-display font-bold">₹{finalTotal}</span>
            </div>
          </div>
          <Button variant="hero" size="lg" className="w-full" onClick={handleCheckout} disabled={placing}>
            {placing ? 'Placing Order...' : paymentMethod === 'upi' && !paymentReference ? 'Pay & Place Order' : 'Place Order'}
          </Button>
        </div>
      </div>
    </div>
  );
}
