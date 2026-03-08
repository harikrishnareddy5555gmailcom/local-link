import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { MapView } from '@/components/MapView';
import { toast } from 'sonner';
import {
  Truck, Package, MapPin, CheckCircle2, Navigation, DollarSign, Clock, Star, Phone, QrCode, Banknote,
} from 'lucide-react';

type DeliveryStatus = 'assigned' | 'picked_up' | 'on_the_way' | 'delivered';
type ViewTab = 'active' | 'completed' | 'earnings';

export default function DeliveryDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewTab, setViewTab] = useState<ViewTab>('active');

  useEffect(() => {
    if (!user) return;
    const fetchDeliveries = async () => {
      try {
        const { data } = await supabase
          .from('deliveries')
          .select('*, orders(*, order_items(*))')
          .eq('agent_id', user.id)
          .order('created_at', { ascending: false });
        setDeliveries(data || []);
      } catch (err) {
        console.error('Delivery fetchData error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDeliveries();

    const channel = supabase
      .channel('agent-deliveries')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deliveries', filter: `agent_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') { setDeliveries(prev => [payload.new as any, ...prev]); toast.info('New delivery assigned!'); }
          else if (payload.eventType === 'UPDATE') { setDeliveries(prev => prev.map(d => d.id === (payload.new as any).id ? { ...d, ...payload.new } : d)); }
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const updateDeliveryStatus = async (id: string, status: DeliveryStatus) => {
    const updates: any = { status };
    if (status === 'picked_up') updates.picked_up_at = new Date().toISOString();
    if (status === 'delivered') updates.delivered_at = new Date().toISOString();
    const { error } = await supabase.from('deliveries').update(updates).eq('id', id);
    if (error) { toast.error(error.message); return; }
    setDeliveries(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
    const delivery = deliveries.find(d => d.id === id);
    if (delivery) {
      const orderStatus = status === 'picked_up' ? 'OUT_FOR_DELIVERY' : status === 'delivered' ? 'DELIVERED' : null;
      if (orderStatus) await supabase.from('orders').update({ status: orderStatus as any }).eq('id', delivery.order_id);
    }
    toast.success(`Delivery ${status.replace(/_/g, ' ')}!`);
  };

  const completed = deliveries.filter(d => d.status === 'delivered');
  const active = deliveries.filter(d => d.status !== 'delivered');
  const totalEarnings = completed.reduce((s, d) => s + Number(d.earning), 0);
  const todayCompleted = completed.filter(d => new Date(d.delivered_at).toDateString() === new Date().toDateString());
  const todayEarnings = todayCompleted.reduce((s, d) => s + Number(d.earning), 0);

  const tabs = [
    { id: 'active' as ViewTab, label: `Active (${active.length})`, icon: <Truck className="h-4 w-4" /> },
    { id: 'completed' as ViewTab, label: `Completed (${completed.length})`, icon: <CheckCircle2 className="h-4 w-4" /> },
    { id: 'earnings' as ViewTab, label: 'Earnings', icon: <DollarSign className="h-4 w-4" /> },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-center">
          <Truck className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading deliveries...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Stats bar */}
      <div className="p-6 pb-0">
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="geo-card p-4 text-center">
            <Package className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-2xl font-display font-bold">{active.length}</p>
            <p className="text-xs text-muted-foreground">Active</p>
          </div>
          <div className="geo-card p-4 text-center">
            <CheckCircle2 className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-2xl font-display font-bold">{completed.length}</p>
            <p className="text-xs text-muted-foreground">Completed</p>
          </div>
          <div className="geo-card p-4 text-center">
            <DollarSign className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-2xl font-display font-bold">₹{totalEarnings}</p>
            <p className="text-xs text-muted-foreground">Earnings</p>
          </div>
        </div>
      </div>

      {/* Sub tabs */}
      <div className="border-b bg-card">
        <div className="flex gap-1 overflow-x-auto px-4">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setViewTab(t.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                viewTab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-4">
        {viewTab === 'active' && (
          <>
            {active.length > 0 && active[0]?.orders && (
              <MapView
                center={{ lat: active[0].orders.delivery_lat, lng: active[0].orders.delivery_lng }}
                zoom={13}
                markers={active.filter(d => d.orders).map(d => ({
                  position: { lat: d.orders.delivery_lat, lng: d.orders.delivery_lng },
                  label: d.orders.delivery_address || 'Customer',
                  color: 'hsl(0,72%,51%)',
                }))}
                className="h-[250px]"
              />
            )}
            {active.length === 0 ? (
              <div className="text-center py-12">
                <Truck className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">No active deliveries. Waiting for assignment...</p>
              </div>
            ) : (
              active.map(d => (
                <div key={d.id} className="geo-card p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium font-mono text-sm">Order #{d.order_id?.slice(0, 8)}</span>
                    <span className="geo-badge-warning text-xs">{d.status.replace(/_/g, ' ')}</span>
                  </div>
                  {d.orders && (
                    <>
                      <p className="text-sm text-muted-foreground flex items-center gap-1 mb-1">
                        <MapPin className="h-3 w-3 text-destructive" />
                        {d.orders.delivery_address || `${d.orders.delivery_lat?.toFixed(3)}, ${d.orders.delivery_lng?.toFixed(3)}`}
                      </p>
                      {/* Customer phone */}
                      {(d as any).customer_phone && (
                        <a href={`tel:${(d as any).customer_phone}`}
                          className="flex items-center gap-1.5 text-sm text-primary hover:underline mb-2 w-fit">
                          <Phone className="h-3 w-3" /> Call Customer: {(d as any).customer_phone}
                        </a>
                      )}
                      {/* Payment info */}
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                        {(d.orders as any).payment_method === 'upi' ? (
                          <span className="flex items-center gap-1"><QrCode className="h-3 w-3" /> UPI {(d.orders as any).payment_status === 'confirmed' ? '✅' : '⏳'}</span>
                        ) : (
                          <span className="flex items-center gap-1"><Banknote className="h-3 w-3" /> Collect ₹{d.orders.total} Cash</span>
                        )}
                      </div>
                      {d.orders.order_items?.map((item: any) => (
                        <div key={item.id} className="text-sm text-muted-foreground">{item.product_name} × {item.quantity}</div>
                      ))}
                    </>
                  )}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t">
                    <span className="font-display font-bold text-primary">₹{d.earning}</span>
                    <div className="flex gap-2">
                      {d.status === 'assigned' && (
                        <Button variant="hero" size="sm" onClick={() => updateDeliveryStatus(d.id, 'picked_up')}>Pick Up</Button>
                      )}
                      {d.status === 'picked_up' && (
                        <Button variant="hero" size="sm" onClick={() => updateDeliveryStatus(d.id, 'on_the_way')}>On the Way</Button>
                      )}
                      {d.status === 'on_the_way' && (
                        <Button variant="success" size="sm" onClick={() => updateDeliveryStatus(d.id, 'delivered')}>
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Delivered
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {viewTab === 'completed' && (
          completed.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">No completed deliveries yet</p>
            </div>
          ) : (
            completed.map(d => (
              <div key={d.id} className="geo-card p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-sm">#{d.order_id?.slice(0, 8)}</span>
                    <p className="text-xs text-muted-foreground">{d.delivered_at && new Date(d.delivered_at).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-display font-bold text-primary">₹{d.earning}</span>
                    <p className="geo-badge-success text-xs">Delivered</p>
                  </div>
                </div>
              </div>
            ))
          )
        )}

        {viewTab === 'earnings' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="geo-card p-5 text-center">
                <p className="text-sm text-muted-foreground mb-1">Today's Earnings</p>
                <p className="text-3xl font-display font-bold text-primary">₹{todayEarnings}</p>
                <p className="text-xs text-muted-foreground">{todayCompleted.length} deliveries</p>
              </div>
              <div className="geo-card p-5 text-center">
                <p className="text-sm text-muted-foreground mb-1">Total Earnings</p>
                <p className="text-3xl font-display font-bold text-primary">₹{totalEarnings}</p>
                <p className="text-xs text-muted-foreground">{completed.length} deliveries</p>
              </div>
            </div>
            <div className="geo-card p-5">
              <h3 className="font-display font-semibold mb-3">Earning History</h3>
              {completed.length === 0 ? (
                <p className="text-sm text-muted-foreground">No earnings yet</p>
              ) : (
                completed.slice(0, 20).map(d => (
                  <div key={d.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <span className="font-mono text-sm">#{d.order_id?.slice(0, 8)}</span>
                      <p className="text-xs text-muted-foreground">{d.delivered_at && new Date(d.delivered_at).toLocaleString()}</p>
                    </div>
                    <span className="font-display font-bold text-primary">+₹{d.earning}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
