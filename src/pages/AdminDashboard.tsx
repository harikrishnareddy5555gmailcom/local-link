import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  Shield, Users, Store, Truck, BarChart3, Package,
  TrendingUp, DollarSign, Activity, LogOut, Search, Settings, Tag, Bell,
} from 'lucide-react';

type Tab = 'overview' | 'users' | 'shops' | 'agents' | 'offers' | 'settings';

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [shops, setShops] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const [profilesRes, shopsRes, ordersRes, offersRes] = await Promise.all([
        supabase.from('profiles').select('*, user_roles(role)'),
        supabase.from('shops').select('*'),
        supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('offers').select('*'),
      ]);
      setUsers(profilesRes.data || []);
      setShops(shopsRes.data || []);
      setOrders(ordersRes.data || []);
      setOffers(offersRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const tabs = [
    { id: 'overview' as Tab, label: 'Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'users' as Tab, label: 'Users', icon: <Users className="h-4 w-4" /> },
    { id: 'shops' as Tab, label: 'Shops', icon: <Store className="h-4 w-4" /> },
    { id: 'offers' as Tab, label: 'Offers', icon: <Tag className="h-4 w-4" /> },
  ];

  const totalRevenue = orders.reduce((s, o) => s + Number(o.total), 0);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-center">
          <Shield className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="font-display font-bold text-lg">GeoServe Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate('/notifications')}><Bell className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => { logout(); navigate('/'); }}><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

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
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Orders', value: String(orders.length), icon: <Package className="h-5 w-5" /> },
                { label: 'Revenue', value: `₹${totalRevenue.toLocaleString()}`, icon: <DollarSign className="h-5 w-5" /> },
                { label: 'Users', value: String(users.length), icon: <Users className="h-5 w-5" /> },
                { label: 'Shops', value: String(shops.length), icon: <Store className="h-5 w-5" /> },
              ].map((s, i) => (
                <div key={i} className="geo-card p-4">
                  <span className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-2">{s.icon}</span>
                  <p className="text-2xl font-display font-bold">{s.value}</p>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="geo-card p-6">
              <h3 className="font-display font-semibold mb-4">Recent Orders</h3>
              {orders.slice(0, 5).map(order => (
                <div key={order.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <span className="font-mono text-sm">#{order.id.slice(0, 8)}</span>
                    <p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-display font-bold">₹{order.total}</span>
                    <p className="text-xs geo-badge-info">{(order.status as string).replace(/_/g, ' ')}</p>
                  </div>
                </div>
              ))}
              {orders.length === 0 && <p className="text-sm text-muted-foreground">No orders yet</p>}
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold">Users ({users.length})</h2>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search users..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
              </div>
            </div>
            <div className="geo-card overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-secondary/50">
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Name</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Role</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users
                    .filter(u => u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map(u => (
                      <tr key={u.id} className="border-b last:border-0 hover:bg-secondary/30 transition-colors">
                        <td className="p-3 font-medium text-sm">{u.full_name || 'Unnamed'}</td>
                        <td className="p-3">
                          <span className="geo-badge-info">
                            {u.user_roles?.[0]?.role || 'customer'}
                          </span>
                        </td>
                        <td className="p-3 text-sm text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'shops' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">Shops ({shops.length})</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {shops.map(shop => (
                <div key={shop.id} className="geo-card p-4">
                  <h3 className="font-medium">{shop.name}</h3>
                  <p className="text-sm text-muted-foreground">{shop.description}</p>
                  <div className="flex gap-2 mt-2">
                    <span className={shop.is_active ? 'geo-badge-success' : 'geo-badge-error'}>
                      {shop.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <span className="text-xs text-muted-foreground">{shop.delivery_radius_km} km radius</span>
                  </div>
                </div>
              ))}
              {shops.length === 0 && (
                <div className="col-span-full text-center py-8">
                  <Store className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No shops registered yet</p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'offers' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">All Offers ({offers.length})</h2>
            {offers.map(offer => (
              <div key={offer.id} className="geo-card p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-medium">{offer.title}</h3>
                  <div className="flex gap-2 mt-1">
                    <span className="geo-badge-success">
                      {offer.type === 'percentage' ? `${offer.value}%` : offer.type === 'flat' ? `₹${offer.value}` : 'Free delivery'}
                    </span>
                    {offer.code && <span className="geo-badge-info font-mono">{offer.code}</span>}
                  </div>
                </div>
                <span className={offer.is_active ? 'geo-badge-success' : 'geo-badge-error'}>
                  {offer.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
            {offers.length === 0 && (
              <div className="text-center py-8">
                <Tag className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No offers created yet</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
