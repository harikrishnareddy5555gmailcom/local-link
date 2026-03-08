import { useState } from 'react';
import { mockProducts, mockOrders } from '@/lib/mock-data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import {
  Store, Package, ShoppingBag, BarChart3, Plus, Check, X, Clock,
  TrendingUp, DollarSign, AlertTriangle, MapPin, LogOut, Settings,
} from 'lucide-react';

type Tab = 'dashboard' | 'products' | 'orders' | 'settings';

export default function BusinessDashboard() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const { user, logout } = useAuth();

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'products' as Tab, label: 'Products', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'orders' as Tab, label: 'Orders', icon: <Package className="h-4 w-4" /> },
    { id: 'settings' as Tab, label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const stats = [
    { label: 'Today\'s Sales', value: '₹12,450', icon: <DollarSign className="h-5 w-5" />, change: '+18%' },
    { label: 'Orders Today', value: '24', icon: <ShoppingBag className="h-5 w-5" />, change: '+5' },
    { label: 'Pending', value: '3', icon: <Clock className="h-5 w-5" />, change: '' },
    { label: 'Low Stock', value: '2', icon: <AlertTriangle className="h-5 w-5" />, change: '' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-primary" />
            <span className="font-display font-bold text-lg">GeoServe Business</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{user?.name}</span>
            <Button variant="ghost" size="icon" onClick={logout}><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b bg-card">
        <div className="container flex gap-1 overflow-x-auto">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="container py-6">
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <h2 className="text-xl font-display font-bold">Overview</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((s, i) => (
                <div key={i} className="geo-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">{s.icon}</span>
                    {s.change && <span className="geo-badge-success text-xs">{s.change}</span>}
                  </div>
                  <p className="text-2xl font-display font-bold">{s.value}</p>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="geo-card p-6">
              <h3 className="font-display font-semibold mb-4">Recent Orders</h3>
              <div className="space-y-3">
                {mockOrders.slice(0, 3).map(order => (
                  <div key={order.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <span className="font-medium text-sm">#{order.id}</span>
                      <p className="text-xs text-muted-foreground">{order.items.length} items · {order.delivery_address}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-display font-bold">₹{order.total}</span>
                      <p className="text-xs geo-badge-warning mt-1">{order.status.replace(/_/g, ' ')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold">Products</h2>
              <Button variant="hero" size="sm"><Plus className="h-4 w-4 mr-1" /> Add Product</Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {mockProducts.slice(0, 4).map(product => (
                <div key={product.id} className="geo-card p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium">{product.name}</h3>
                      <p className="text-sm text-muted-foreground">{product.category}</p>
                      <p className="font-display font-bold text-primary mt-1">₹{product.price}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs ${product.stock < 10 ? 'geo-badge-warning' : 'geo-badge-success'}`}>
                        Stock: {product.stock}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">Orders</h2>
            {mockOrders.map(order => (
              <div key={order.id} className="geo-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="font-medium">#{order.id}</span>
                    <span className="text-sm text-muted-foreground ml-2">{new Date(order.created_at).toLocaleString()}</span>
                  </div>
                  <span className="geo-badge-warning">{order.status.replace(/_/g, ' ')}</span>
                </div>
                {order.items.map(item => (
                  <div key={item.id} className="flex justify-between text-sm py-1">
                    <span>{item.product_name} × {item.quantity}</span>
                    <span>₹{item.price * item.quantity}</span>
                  </div>
                ))}
                <div className="border-t mt-3 pt-3 flex items-center justify-between">
                  <div className="flex gap-2">
                    <Button variant="success" size="sm"><Check className="h-3 w-3 mr-1" /> Accept</Button>
                    <Button variant="destructive" size="sm"><X className="h-3 w-3 mr-1" /> Reject</Button>
                  </div>
                  <span className="font-display font-bold">₹{order.total}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-6 max-w-lg">
            <h2 className="text-xl font-display font-bold">Shop Settings</h2>
            <div className="geo-card p-6 space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Shop Name</label>
                <Input defaultValue="Fresh Mart Kirana" />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Category</label>
                <Input defaultValue="Grocery" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Opening Time</label>
                  <Input type="time" defaultValue="07:00" />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Closing Time</label>
                  <Input type="time" defaultValue="22:00" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Delivery Radius (km)</label>
                <Input type="number" defaultValue="3" />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Postal Codes (comma-separated)</label>
                <Input defaultValue="500001, 500002" />
              </div>
              <Button variant="hero">Save Changes</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
