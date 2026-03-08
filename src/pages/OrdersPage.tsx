import { mockOrders } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, Clock, CheckCircle2, Truck, MapPin } from 'lucide-react';
import { OrderStatus } from '@/lib/types';

const statusConfig: Record<OrderStatus, { label: string; color: string; icon: React.ReactNode }> = {
  ORDER_PLACED: { label: 'Placed', color: 'geo-badge-info', icon: <Package className="h-3.5 w-3.5" /> },
  ACCEPTED_BY_BUSINESS: { label: 'Accepted', color: 'geo-badge-info', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  PREPARING: { label: 'Preparing', color: 'geo-badge-warning', icon: <Clock className="h-3.5 w-3.5" /> },
  READY_FOR_PICKUP: { label: 'Ready', color: 'geo-badge-success', icon: <Package className="h-3.5 w-3.5" /> },
  OUT_FOR_DELIVERY: { label: 'On the way', color: 'geo-badge-info', icon: <Truck className="h-3.5 w-3.5" /> },
  DELIVERED: { label: 'Delivered', color: 'geo-badge-success', icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
  CANCELLED: { label: 'Cancelled', color: 'geo-badge-error', icon: <Package className="h-3.5 w-3.5" /> },
};

export default function OrdersPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center gap-3 h-14">
          <Button variant="ghost" size="icon" onClick={() => navigate('/browse')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-display font-bold text-lg">My Orders</span>
        </div>
      </header>

      <div className="container py-6 max-w-lg space-y-4">
        {mockOrders.map(order => {
          const status = statusConfig[order.status];
          return (
            <div key={order.id} className="geo-card p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">#{order.id}</span>
                <span className={status.color + ' flex items-center gap-1'}>
                  {status.icon} {status.label}
                </span>
              </div>
              <div className="space-y-1.5">
                {order.items.map(item => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.product_name} × {item.quantity}</span>
                    <span className="text-muted-foreground">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>
              <div className="border-t mt-3 pt-3 flex items-center justify-between">
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  {order.delivery_address}
                </div>
                <span className="font-display font-bold">₹{order.total}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
