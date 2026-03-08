import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import {
  Shield, Users, Store, Truck, BarChart3, Package,
  TrendingUp, DollarSign, Activity, LogOut, Search, Settings, Tag,
} from 'lucide-react';

type Tab = 'overview' | 'users' | 'shops' | 'agents' | 'offers' | 'settings';

const mockUsers = [
  { id: '1', name: 'Ravi Kumar', email: 'ravi@example.com', role: 'CUSTOMER', status: 'active' },
  { id: '2', name: 'Priya Sharma', email: 'priya@example.com', role: 'BUSINESS_OWNER', status: 'active' },
  { id: '3', name: 'Ahmed Khan', email: 'ahmed@example.com', role: 'DELIVERY_AGENT', status: 'active' },
  { id: '4', name: 'Sneha Reddy', email: 'sneha@example.com', role: 'CUSTOMER', status: 'inactive' },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const tabs = [
    { id: 'overview' as Tab, label: 'Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'users' as Tab, label: 'Users', icon: <Users className="h-4 w-4" /> },
    { id: 'shops' as Tab, label: 'Shops', icon: <Store className="h-4 w-4" /> },
    { id: 'agents' as Tab, label: 'Agents', icon: <Truck className="h-4 w-4" /> },
    { id: 'offers' as Tab, label: 'Offers', icon: <Tag className="h-4 w-4" /> },
    { id: 'settings' as Tab, label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  const stats = [
    { label: 'Total Orders', value: '1,247', icon: <Package className="h-5 w-5" />, change: '+12%' },
    { label: 'Revenue', value: '₹3.2L', icon: <DollarSign className="h-5 w-5" />, change: '+23%' },
    { label: 'Active Users', value: '856', icon: <Users className="h-5 w-5" />, change: '+8%' },
    { label: 'Active Shops', value: '42', icon: <Store className="h-5 w-5" />, change: '+3' },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="font-display font-bold text-lg">GeoServe Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{user?.name}</span>
            <Button variant="ghost" size="icon" onClick={logout}><LogOut className="h-4 w-4" /></Button>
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
            <h2 className="text-xl font-display font-bold">Platform Analytics</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((s, i) => (
                <div key={i} className="geo-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary">{s.icon}</span>
                    <span className="geo-badge-success text-xs">{s.change}</span>
                  </div>
                  <p className="text-2xl font-display font-bold">{s.value}</p>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="geo-card p-6">
                <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" /> Order Trends
                </h3>
                <div className="space-y-3">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
                    const val = [45, 52, 38, 67, 72, 89, 64][i];
                    return (
                      <div key={day} className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground w-8">{day}</span>
                        <div className="flex-1 h-6 bg-secondary rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${(val / 89) * 100}%` }} />
                        </div>
                        <span className="text-sm font-medium w-8">{val}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="geo-card p-6">
                <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" /> Platform Health
                </h3>
                <div className="space-y-4">
                  {[
                    { label: 'Avg Delivery Time', value: '28 min', status: 'good' },
                    { label: 'Order Completion Rate', value: '94.2%', status: 'good' },
                    { label: 'Customer Satisfaction', value: '4.6/5', status: 'good' },
                    { label: 'Active Delivery Agents', value: '18/25', status: 'warning' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                      <span className="text-sm">{item.label}</span>
                      <span className={`font-display font-bold ${item.status === 'good' ? 'text-primary' : 'text-accent'}`}>
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold">User Management</h2>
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
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Email</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Role</th>
                    <th className="text-left p-3 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-right p-3 text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {mockUsers.filter(u => u.name.toLowerCase().includes(searchQuery.toLowerCase())).map(u => (
                    <tr key={u.id} className="border-b last:border-0 hover:bg-secondary/30 transition-colors">
                      <td className="p-3 font-medium text-sm">{u.name}</td>
                      <td className="p-3 text-sm text-muted-foreground">{u.email}</td>
                      <td className="p-3"><span className="geo-badge-info">{u.role}</span></td>
                      <td className="p-3">
                        <span className={u.status === 'active' ? 'geo-badge-success' : 'geo-badge-error'}>{u.status}</span>
                      </td>
                      <td className="p-3 text-right">
                        <Button variant="ghost" size="sm">Edit</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(tab === 'shops' || tab === 'agents' || tab === 'offers' || tab === 'settings') && (
          <div className="text-center py-20">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              {tab === 'shops' && <Store className="h-8 w-8 text-primary" />}
              {tab === 'agents' && <Truck className="h-8 w-8 text-primary" />}
              {tab === 'offers' && <Tag className="h-8 w-8 text-primary" />}
              {tab === 'settings' && <Settings className="h-8 w-8 text-primary" />}
            </div>
            <h3 className="text-lg font-display font-semibold mb-2 capitalize">{tab} Management</h3>
            <p className="text-muted-foreground">This section will be connected to the database soon.</p>
          </div>
        )}
      </div>
    </div>
  );
}
