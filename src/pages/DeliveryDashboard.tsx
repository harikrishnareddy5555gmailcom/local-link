import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { MapView } from '@/components/MapView';
import {
  Truck, Package, MapPin, CheckCircle2, Navigation, DollarSign, LogOut,
} from 'lucide-react';

type DeliveryStatus = 'assigned' | 'picked_up' | 'on_the_way' | 'delivered';

interface MockDelivery {
  id: string;
  orderId: string;
  shopName: string;
  customerAddress: string;
  customerLat: number;
  customerLng: number;
  shopLat: number;
  shopLng: number;
  status: DeliveryStatus;
  earning: number;
}

const mockDeliveries: MockDelivery[] = [
  {
    id: 'd1', orderId: 'ord1', shopName: 'Fresh Mart Kirana',
    customerAddress: '123 MG Road, Hyderabad',
    customerLat: 17.386, customerLng: 78.488,
    shopLat: 17.385, shopLng: 78.4867,
    status: 'picked_up' as const, earning: 35,
  },
  {
    id: 'd2', orderId: 'ord3', shopName: 'Desi Bites Kitchen',
    customerAddress: '456 Tank Bund Road',
    customerLat: 17.392, customerLng: 78.491,
    shopLat: 17.388, shopLng: 78.485,
    status: 'assigned' as const, earning: 45,
  },
];

type DeliveryStatus = 'assigned' | 'picked_up' | 'on_the_way' | 'delivered';

export default function DeliveryDashboard() {
  const { user, logout } = useAuth();
  const [deliveries, setDeliveries] = useState(mockDeliveries);

  const totalEarnings = deliveries.filter(d => d.status === 'delivered').reduce((s, d) => s + d.earning, 0);
  const activeDeliveries = deliveries.filter(d => d.status !== 'delivered');

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-primary" />
            <span className="font-display font-bold text-lg">GeoServe Delivery</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{user?.name}</span>
            <Button variant="ghost" size="icon" onClick={logout}><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      <div className="container py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="geo-card p-4 text-center">
            <Package className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-2xl font-display font-bold">{activeDeliveries.length}</p>
            <p className="text-xs text-muted-foreground">Active</p>
          </div>
          <div className="geo-card p-4 text-center">
            <CheckCircle2 className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-2xl font-display font-bold">{deliveries.filter(d => d.status === 'delivered').length}</p>
            <p className="text-xs text-muted-foreground">Completed</p>
          </div>
          <div className="geo-card p-4 text-center">
            <DollarSign className="h-5 w-5 text-primary mx-auto mb-1" />
            <p className="text-2xl font-display font-bold">₹{totalEarnings}</p>
            <p className="text-xs text-muted-foreground">Earnings</p>
          </div>
        </div>

        {/* Map */}
        {activeDeliveries.length > 0 && (
          <MapView
            center={{ lat: activeDeliveries[0].customerLat, lng: activeDeliveries[0].customerLng }}
            zoom={13}
            markers={activeDeliveries.flatMap(d => [
              { position: { lat: d.shopLat, lng: d.shopLng }, label: d.shopName, color: 'hsl(152,58%,38%)' },
              { position: { lat: d.customerLat, lng: d.customerLng }, label: d.customerAddress, color: 'hsl(0,72%,51%)' },
            ])}
            className="h-[250px]"
          />
        )}

        {/* Deliveries */}
        <div>
          <h2 className="text-xl font-display font-bold mb-4">Active Deliveries</h2>
          <div className="space-y-4">
            {deliveries.map(d => (
              <div key={d.id} className="geo-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium">Order #{d.orderId}</span>
                  <span className={`text-xs ${d.status === 'delivered' ? 'geo-badge-success' : 'geo-badge-warning'}`}>
                    {d.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground flex items-center gap-1 mb-1">
                  <MapPin className="h-3 w-3 text-primary" /> From: {d.shopName}
                </p>
                <p className="text-sm text-muted-foreground flex items-center gap-1 mb-3">
                  <Navigation className="h-3 w-3 text-destructive" /> To: {d.customerAddress}
                </p>
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-primary">₹{d.earning}</span>
                  {d.status !== 'delivered' && (
                    <div className="flex gap-2">
                      {d.status === 'assigned' && (
                        <Button variant="hero" size="sm" onClick={() => {
                          setDeliveries(prev => prev.map(dd => dd.id === d.id ? { ...dd, status: 'picked_up' as DeliveryStatus } : dd));
                        }}>Pick Up</Button>
                      )}
                      {d.status === 'picked_up' && (
                        <Button variant="hero" size="sm" onClick={() => {
                          setDeliveries(prev => prev.map(dd => dd.id === d.id ? { ...dd, status: 'on_the_way' as DeliveryStatus } : dd));
                        }}>On the Way</Button>
                      )}
                      {d.status === 'on_the_way' && (
                        <Button variant="success" size="sm" onClick={() => {
                          setDeliveries(prev => prev.map(dd => dd.id === d.id ? { ...dd, status: 'delivered' as DeliveryStatus } : dd));
                        }}>
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Delivered
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
