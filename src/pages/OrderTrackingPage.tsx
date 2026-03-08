import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { MapView } from '@/components/MapView';
import {
  ArrowLeft, Package, CheckCircle2, Clock, Truck, MapPin, Store,
} from 'lucide-react';

type OrderStatus = 'ORDER_PLACED' | 'ACCEPTED_BY_BUSINESS' | 'PREPARING' | 'READY_FOR_PICKUP' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED';

const statusSteps: { status: OrderStatus; label: string; icon: React.ReactNode }[] = [
  { status: 'ORDER_PLACED', label: 'Placed', icon: <Package className="h-4 w-4" /> },
  { status: 'ACCEPTED_BY_BUSINESS', label: 'Accepted', icon: <CheckCircle2 className="h-4 w-4" /> },
  { status: 'PREPARING', label: 'Preparing', icon: <Clock className="h-4 w-4" /> },
  { status: 'READY_FOR_PICKUP', label: 'Ready', icon: <Store className="h-4 w-4" /> },
  { status: 'OUT_FOR_DELIVERY', label: 'On the way', icon: <Truck className="h-4 w-4" /> },
  { status: 'DELIVERED', label: 'Delivered', icon: <CheckCircle2 className="h-4 w-4" /> },
];

export default function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [order, setOrder] = useState<any>(null);
  const [delivery, setDelivery] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;

    const fetchOrder = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('id', orderId)
        .single();
      setOrder(data);
      
      if (data) {
        const { data: del } = await supabase
          .from('deliveries')
          .select('*')
          .eq('order_id', orderId)
          .single();
        setDelivery(del);
      }
      setLoading(false);
    };

    fetchOrder();

    // Real-time subscription for order status changes
    const orderChannel = supabase
      .channel(`order-${orderId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `id=eq.${orderId}`,
      }, (payload) => {
        setOrder((prev: any) => prev ? { ...prev, ...payload.new } : prev);
      })
      .subscribe();

    // Real-time subscription for delivery updates
    const deliveryChannel = supabase
      .channel(`delivery-${orderId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'deliveries',
        filter: `order_id=eq.${orderId}`,
      }, (payload) => {
        setDelivery(payload.new);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(orderChannel);
      supabase.removeChannel(deliveryChannel);
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-center">
          <Package className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading order...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card sticky top-0 z-50">
          <div className="container flex items-center gap-3 h-14">
            <Button variant="ghost" size="icon" onClick={() => navigate('/orders')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="font-display font-bold text-lg">Order Not Found</span>
          </div>
        </header>
        <div className="container py-20 text-center">
          <p className="text-muted-foreground">This order doesn't exist or you don't have access.</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/orders')}>Back to Orders</Button>
        </div>
      </div>
    );
  }

  const currentStatusIndex = statusSteps.findIndex(s => s.status === order.status);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center gap-3 h-14">
          <Button variant="ghost" size="icon" onClick={() => navigate('/orders')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-display font-bold text-lg">Track Order</span>
        </div>
      </header>

      <div className="container py-6 max-w-lg space-y-6">
        {/* Map */}
        <MapView
          center={{ lat: order.delivery_lat, lng: order.delivery_lng }}
          zoom={14}
          markers={[
            { position: { lat: order.delivery_lat, lng: order.delivery_lng }, label: 'Delivery', color: 'hsl(0,72%,51%)' },
            ...(delivery?.agent_lat && delivery?.agent_lng
              ? [{ position: { lat: delivery.agent_lat, lng: delivery.agent_lng }, label: 'Agent', color: 'hsl(210,92%,54%)' }]
              : []),
          ]}
          className="h-[250px]"
        />

        {/* Status Tracker */}
        <div className="geo-card p-5">
          <h3 className="font-display font-semibold mb-4">Order Status</h3>
          <div className="space-y-0">
            {statusSteps.map((step, i) => {
              const isCompleted = i <= currentStatusIndex;
              const isCurrent = i === currentStatusIndex;
              return (
                <div key={step.status} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm transition-colors ${
                      isCompleted
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-muted-foreground'
                    } ${isCurrent ? 'ring-2 ring-primary ring-offset-2' : ''}`}>
                      {step.icon}
                    </div>
                    {i < statusSteps.length - 1 && (
                      <div className={`w-0.5 h-8 ${isCompleted ? 'bg-primary' : 'bg-border'}`} />
                    )}
                  </div>
                  <div className="pt-1">
                    <p className={`text-sm font-medium ${isCompleted ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {step.label}
                    </p>
                    {isCurrent && order.status !== 'DELIVERED' && (
                      <p className="text-xs text-primary animate-pulse">In progress...</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Details */}
        <div className="geo-card p-5">
          <h3 className="font-display font-semibold mb-3">Order Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Order ID</span>
              <span className="font-mono">#{order.id.slice(0, 8)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total</span>
              <span className="font-display font-bold">₹{order.total}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Discount</span>
                <span className="text-primary">-₹{order.discount}</span>
              </div>
            )}
            <div className="flex items-start justify-between pt-2 border-t">
              <span className="text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" /> Delivery</span>
              <span className="text-right max-w-[200px]">{order.delivery_address || `${order.delivery_lat.toFixed(4)}, ${order.delivery_lng.toFixed(4)}`}</span>
            </div>
          </div>
        </div>

        {/* Items */}
        {order.order_items?.length > 0 && (
          <div className="geo-card p-5">
            <h3 className="font-display font-semibold mb-3">Items</h3>
            <div className="space-y-2">
              {order.order_items.map((item: any) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.product_name} × {item.quantity}</span>
                  <span className="text-muted-foreground">₹{item.price * item.quantity}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Delivery Agent */}
        {delivery && (
          <div className="geo-card p-5">
            <h3 className="font-display font-semibold mb-3 flex items-center gap-2">
              <Truck className="h-4 w-4 text-primary" /> Delivery Agent
            </h3>
            <div className="text-sm space-y-1">
              <p>Status: <span className="geo-badge-info">{delivery.status.replace(/_/g, ' ')}</span></p>
              {delivery.picked_up_at && <p className="text-muted-foreground">Picked up: {new Date(delivery.picked_up_at).toLocaleTimeString()}</p>}
              {delivery.delivered_at && <p className="text-muted-foreground">Delivered: {new Date(delivery.delivered_at).toLocaleTimeString()}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
