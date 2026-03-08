import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { MapView } from '@/components/MapView';
import { toast } from 'sonner';
import {
  Truck, Package, MapPin, CheckCircle2, Navigation, DollarSign, LogOut, Bell,
} from 'lucide-react';

type DeliveryStatus = 'assigned' | 'picked_up' | 'on_the_way' | 'delivered';

export default function DeliveryDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchDeliveries = async () => {
      const { data } = await supabase
        .from('deliveries')
        .select('*, orders(*, order_items(*))')
        .eq('agent_id', user.id)
        .order('created_at', { ascending: false });
      setDeliveries(data || []);
      setLoading(false);
    };
    fetchDeliveries();

    // Real-time delivery updates
    const channel = supabase
      .channel('agent-deliveries')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'deliveries',
        filter: `agent_id=eq.${user.id}`,
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setDeliveries(prev => [payload.new as any, ...prev]);
          toast.info('New delivery assigned!');
        } else if (payload.eventType === 'UPDATE') {
          setDeliveries(prev => prev.map(d => d.id === (payload.new as any).id ? { ...d, ...payload.new } : d));
        }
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

    // Also update order status
    const delivery = deliveries.find(d => d.id === id);
    if (delivery) {
      const orderStatus = status === 'picked_up' ? 'OUT_FOR_DELIVERY' : status === 'delivered' ? 'DELIVERED' : null;
      if (orderStatus) {
        await supabase.from('orders').update({ status: orderStatus as any }).eq('id', delivery.order_id);
      }
    }

    toast.success(`Delivery ${status.replace(/_/g, ' ')}!`);
  };

  const completed = deliveries.filter(d => d.status === 'delivered');
  const active = deliveries.filter(d => d.status !== 'delivered');
  const totalEarnings = completed.reduce((s, d) => s + Number(d.earning), 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-center">
          <Truck className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading deliveries...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            <span className="font-display font-bold text-lg">GeoServe Delivery</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate('/notifications')}><Bell className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => { logout(); navigate('/'); }}><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      <div className="container py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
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

        {/* Map for active deliveries */}
        {active.length > 0 && active[0]?.orders && (
          <MapView
            center={{ lat: active[0].orders.delivery_lat, lng: active[0].orders.delivery_lng }}
            zoom={13}
            markers={active
              .filter(d => d.orders)
              .map(d => ({
                position: { lat: d.orders.delivery_lat, lng: d.orders.delivery_lng },
                label: d.orders.delivery_address || 'Customer',
                color: 'hsl(0,72%,51%)',
              }))}
            className="h-[250px]"
          />
        )}

        <div>
          <h2 className="text-xl font-display font-bold mb-4">
            {active.length > 0 ? 'Active Deliveries' : 'All Deliveries'}
          </h2>
          {deliveries.length === 0 ? (
            <div className="text-center py-12">
              <Truck className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">No deliveries assigned yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {deliveries.map(d => (
                <div key={d.id} className="geo-card p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium font-mono text-sm">Order #{d.order_id?.slice(0, 8)}</span>
                    <span className={`text-xs ${d.status === 'delivered' ? 'geo-badge-success' : 'geo-badge-warning'}`}>
                      {d.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  {d.orders && (
                    <p className="text-sm text-muted-foreground flex items-center gap-1 mb-2">
                      <MapPin className="h-3 w-3 text-destructive" />
                      {d.orders.delivery_address || `${d.orders.delivery_lat?.toFixed(3)}, ${d.orders.delivery_lng?.toFixed(3)}`}
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold text-primary">₹{d.earning}</span>
                    {d.status !== 'delivered' && (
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
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
