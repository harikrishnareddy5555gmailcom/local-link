import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
  ArrowLeft, Package, Clock, CheckCircle2, Truck, MapPin, Bell,
  XCircle, RotateCcw, Star, Send,
} from 'lucide-react';

type OrderStatus = 'ORDER_PLACED' | 'ACCEPTED_BY_BUSINESS' | 'PREPARING' | 'READY_FOR_PICKUP' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';

const statusConfig: Record<OrderStatus, { label: string; color: string; icon: React.ReactNode }> = {
  ORDER_PLACED: { label: 'Placed', color: 'geo-badge-info', icon: <Package className="h-3.5 w-3.5" /> },
  ACCEPTED_BY_BUSINESS: { label: 'Accepted', color: 'geo-badge-info', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  PREPARING: { label: 'Preparing', color: 'geo-badge-warning', icon: <Clock className="h-3.5 w-3.5" /> },
  READY_FOR_PICKUP: { label: 'Ready', color: 'geo-badge-success', icon: <Package className="h-3.5 w-3.5" /> },
  OUT_FOR_DELIVERY: { label: 'On the way', color: 'geo-badge-info', icon: <Truck className="h-3.5 w-3.5" /> },
  DELIVERED: { label: 'Delivered', color: 'geo-badge-success', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  CANCELLED: { label: 'Cancelled', color: 'geo-badge-error', icon: <XCircle className="h-3.5 w-3.5" /> },
};

export default function OrdersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem } = useCart();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingOrder, setReviewingOrder] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [existingReviews, setExistingReviews] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;
    
    const fetchOrders = async () => {
      const [ordersRes, reviewsRes] = await Promise.all([
        supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('customer_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('reviews')
          .select('order_id')
          .eq('customer_id', user.id),
      ]);
      setOrders(ordersRes.data || []);
      setExistingReviews(new Set((reviewsRes.data || []).map((r: any) => r.order_id)));
      setLoading(false);
    };
    fetchOrders();

    const channel = supabase
      .channel('my-orders')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `customer_id=eq.${user.id}`,
      }, (payload) => {
        setOrders(prev => prev.map(o => o.id === payload.new.id ? { ...o, ...payload.new } : o));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const cancelOrder = async (orderId: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'CANCELLED' as any })
      .eq('id', orderId);
    if (error) { toast.error(error.message); return; }
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'CANCELLED' } : o));
    toast.success('Order cancelled');
  };

  const reorder = (order: any) => {
    if (!order.order_items) return;
    order.order_items.forEach((item: any) => {
      const product = {
        id: item.product_id,
        shop_id: order.shop_id,
        name: item.product_name,
        description: '',
        price: item.price,
        category: '',
        is_available: true,
        stock: 99,
      };
      for (let i = 0; i < item.quantity; i++) addItem(product);
    });
    toast.success('Items added to cart!');
    navigate('/cart');
  };

  const submitReview = async (orderId: string, shopId: string) => {
    if (!user) return;
    const { error } = await supabase.from('reviews').insert({
      order_id: orderId,
      customer_id: user.id,
      shop_id: shopId,
      rating: reviewRating,
      comment: reviewComment,
    });
    if (error) { toast.error(error.message); return; }
    setExistingReviews(prev => new Set([...prev, orderId]));
    setReviewingOrder(null);
    setReviewComment('');
    setReviewRating(5);
    toast.success('Review submitted!');
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/browse')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="font-display font-bold text-lg">My Orders</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => navigate('/notifications')}>
            <Bell className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="container py-6 max-w-lg space-y-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="geo-card p-5 animate-pulse">
                <div className="h-4 bg-secondary rounded w-1/4 mb-3" />
                <div className="h-3 bg-secondary rounded w-3/4 mb-2" />
                <div className="h-3 bg-secondary rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20">
            <Package className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-display font-semibold mb-1">No orders yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Start browsing shops to place your first order</p>
            <Button variant="hero" onClick={() => navigate('/browse')}>Browse Shops</Button>
          </div>
        ) : (
          orders.map(order => {
            const status = statusConfig[order.status as OrderStatus] || statusConfig.ORDER_PLACED;
            const canCancel = ['ORDER_PLACED', 'ACCEPTED_BY_BUSINESS'].includes(order.status);
            const canReview = order.status === 'DELIVERED' && !existingReviews.has(order.id);

            return (
              <div key={order.id} className="geo-card p-5">
                <button
                  onClick={() => navigate(`/orders/${order.id}`)}
                  className="w-full text-left"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-muted-foreground font-mono">#{order.id.slice(0, 8)}</span>
                    <span className={status.color + ' flex items-center gap-1'}>
                      {status.icon} {status.label}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {order.order_items?.map((item: any) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>{item.product_name} × {item.quantity}</span>
                        <span className="text-muted-foreground">₹{item.price * item.quantity}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t mt-3 pt-3 flex items-center justify-between">
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      <span className="max-w-[150px] truncate">
                        {order.delivery_address || `${order.delivery_lat.toFixed(3)}, ${order.delivery_lng.toFixed(3)}`}
                      </span>
                    </div>
                    <span className="font-display font-bold">₹{order.total}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{new Date(order.created_at).toLocaleString()}</p>
                </button>

                {/* Action buttons */}
                <div className="flex gap-2 mt-3 pt-3 border-t">
                  {canCancel && (
                    <Button variant="destructive" size="sm" onClick={(e) => { e.stopPropagation(); cancelOrder(order.id); }}>
                      <XCircle className="h-3 w-3 mr-1" /> Cancel
                    </Button>
                  )}
                  {order.status === 'DELIVERED' && (
                    <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); reorder(order); }}>
                      <RotateCcw className="h-3 w-3 mr-1" /> Reorder
                    </Button>
                  )}
                  {canReview && (
                    <Button variant="default" size="sm" onClick={(e) => { e.stopPropagation(); setReviewingOrder(order.id); }}>
                      <Star className="h-3 w-3 mr-1" /> Review
                    </Button>
                  )}
                </div>

                {/* Review form */}
                {reviewingOrder === order.id && (
                  <div className="mt-3 pt-3 border-t space-y-3">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          onClick={() => setReviewRating(star)}
                          className="p-0.5"
                        >
                          <Star className={`h-5 w-5 ${star <= reviewRating ? 'text-accent fill-accent' : 'text-muted-foreground/30'}`} />
                        </button>
                      ))}
                    </div>
                    <Input
                      placeholder="Write your review (optional)..."
                      value={reviewComment}
                      onChange={e => setReviewComment(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button variant="hero" size="sm" onClick={() => submitReview(order.id, order.shop_id)}>
                        <Send className="h-3 w-3 mr-1" /> Submit
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setReviewingOrder(null)}>Cancel</Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
