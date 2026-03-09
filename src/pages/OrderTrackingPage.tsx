import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { MapView } from '@/components/MapView';
import { ArrowLeft, Package, CheckCircle2, Clock, Truck, MapPin, Store, Phone, CreditCard, QrCode, Banknote } from 'lucide-react';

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
  const [order, setOrder] = useState<any>(null);
  const [delivery, setDelivery] = useState<any>(null);
  const [shop, setShop] = useState<any>(null);
  const [agentProfile, setAgentProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    const fetchOrder = async () => {
      const { data } = await supabase.from('orders').select('*, order_items(*)').eq('id', orderId).single();
      setOrder(data);
      if (data) {
        // Fetch shop info
        const { data: shopData } = await supabase.from('shops').select('name, phone').eq('id', data.shop_id).single() as { data: any };
        setShop(shopData);

        // Fetch delivery info
        const { data: del } = await supabase.from('deliveries').select('*').eq('order_id', orderId).maybeSingle();
        setDelivery(del);

        // Fetch delivery agent profile
        if (del?.agent_id) {
          const { data: agentData } = await supabase.from('profiles').select('full_name, phone').eq('user_id', del.agent_id).single();
          setAgentProfile(agentData);
        }
      }
      setLoading(false);
    };
    fetchOrder();

    const orderChannel = supabase.channel(`order-${orderId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
        (payload) => { setOrder((prev: any) => prev ? { ...prev, ...payload.new } : prev); })
      .subscribe();
    const deliveryChannel = supabase.channel(`delivery-${orderId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deliveries', filter: `order_id=eq.${orderId}` },
        (payload) => { setDelivery(payload.new); })
      .subscribe();
    return () => { supabase.removeChannel(orderChannel); supabase.removeChannel(deliveryChannel); };
  }, [orderId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-center">
          <Package className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading order...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-6 text-center py-20">
        <p className="text-muted-foreground">This order doesn't exist or you don't have access.</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/orders')}>Back to Orders</Button>
      </div>
    );
  }

  const currentStatusIndex = statusSteps.findIndex(s => s.status === order.status);

  // Build map markers
  const markers = [
    { position: { lat: order.delivery_lat, lng: order.delivery_lng }, label: 'Your Location', color: 'hsl(0,72%,51%)' },
  ];
  if (delivery?.agent_lat && delivery?.agent_lng) {
    markers.push({ position: { lat: delivery.agent_lat, lng: delivery.agent_lng }, label: 'Delivery Agent', color: 'hsl(210,92%,54%)' });
  }

  return (
    <div className="p-6 max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/orders')}><ArrowLeft className="h-4 w-4" /></Button>
        <h1 className="text-xl font-display font-bold">Track Order</h1>
      </div>

      <MapView
        center={{ lat: order.delivery_lat, lng: order.delivery_lng }}
        zoom={14}
        markers={markers}
        className="h-[250px]"
      />

      {/* Status Timeline */}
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
                    isCompleted ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground'
                  } ${isCurrent ? 'ring-2 ring-primary ring-offset-2' : ''}`}>
                    {step.icon}
                  </div>
                  {i < statusSteps.length - 1 && <div className={`w-0.5 h-8 ${isCompleted ? 'bg-primary' : 'bg-border'}`} />}
                </div>
                <div className="pt-1">
                  <p className={`text-sm font-medium ${isCompleted ? 'text-foreground' : 'text-muted-foreground'}`}>{step.label}</p>
                  {isCurrent && order.status !== 'DELIVERED' && <p className="text-xs text-primary animate-pulse">In progress...</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment Info */}
      <div className="geo-card p-5">
        <h3 className="font-display font-semibold mb-3 flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-primary" /> Payment
        </h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Method</span>
            <span className="flex items-center gap-1">
              {order.payment_method === 'upi' ? <><QrCode className="h-3 w-3" /> UPI</> : <><Banknote className="h-3 w-3" /> Cash on Delivery</>}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Status</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              order.payment_status === 'paid' ? 'bg-primary/10 text-primary' :
              order.payment_status === 'confirmed' ? 'bg-primary/10 text-primary' :
              'bg-accent/10 text-accent-foreground'
            }`}>
              {order.payment_status === 'confirmed' ? '✅ Confirmed' :
               order.payment_status === 'paid' ? '💳 Paid (Awaiting Confirmation)' :
               '⏳ Pending'}
            </span>
          </div>
          {order.payment_reference && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Reference</span>
              <span className="font-mono text-xs">{order.payment_reference}</span>
            </div>
          )}
        </div>
      </div>

      {/* Order Details */}
      <div className="geo-card p-5">
        <h3 className="font-display font-semibold mb-3">Order Details</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Order ID</span><span className="font-mono">#{order.id.slice(0, 8)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Total</span><span className="font-display font-bold">₹{order.total}</span></div>
          {order.discount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span className="text-primary">-₹{order.discount}</span></div>}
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

      {/* Shop Contact */}
      {shop && (
        <div className="geo-card p-5">
          <h3 className="font-display font-semibold mb-3 flex items-center gap-2">
            <Store className="h-4 w-4 text-primary" /> Shop
          </h3>
          <p className="text-sm font-medium">{shop.name}</p>
          {shop.phone && (
            <a href={`tel:${shop.phone}`} className="flex items-center gap-2 mt-2 text-sm text-primary hover:underline">
              <Phone className="h-4 w-4" /> {shop.phone}
            </a>
          )}
        </div>
      )}

      {/* Delivery Agent Contact */}
      {delivery && (
        <div className="geo-card p-5">
          <h3 className="font-display font-semibold mb-3 flex items-center gap-2"><Truck className="h-4 w-4 text-primary" /> Delivery Agent</h3>
          <div className="text-sm space-y-2">
            {agentProfile && (
              <p className="font-medium">{agentProfile.full_name}</p>
            )}
            <p>Status: <span className="geo-badge-info">{delivery.status.replace(/_/g, ' ')}</span></p>
            
            {/* Agent phone */}
            {(delivery.agent_phone || agentProfile?.phone) && (
              <a
                href={`tel:${delivery.agent_phone || agentProfile?.phone}`}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 text-primary font-medium hover:bg-primary/20 transition-colors w-fit"
              >
                <Phone className="h-4 w-4" />
                Call Agent: {delivery.agent_phone || agentProfile?.phone}
              </a>
            )}

            {delivery.picked_up_at && <p className="text-muted-foreground">Picked up: {new Date(delivery.picked_up_at).toLocaleTimeString()}</p>}
            {delivery.delivered_at && <p className="text-muted-foreground">Delivered: {new Date(delivery.delivered_at).toLocaleTimeString()}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
