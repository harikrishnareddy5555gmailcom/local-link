import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import {
  Shield, Users, Store, Truck, BarChart3, Package,
  DollarSign, Search, Tag, Trash2, CheckCircle2, XCircle,
  Phone, Mail, Clock, UserCheck, UserX, Grid3X3, Plus, Edit, Loader2,
} from 'lucide-react';

type Tab = 'overview' | 'users' | 'pending' | 'shops' | 'orders' | 'offers' | 'categories';

interface ShopCategory {
  id: string;
  name: string;
  icon: string | null;
  created_at: string;
}

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [shops, setShops] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [shopCategories, setShopCategories] = useState<ShopCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [platformFee, setPlatformFee] = useState('0');

  // Category form state
  const [newCategory, setNewCategory] = useState({ name: '', icon: '' });
  const [editingCategory, setEditingCategory] = useState<ShopCategory | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(false);

  const fetchData = async () => {
    try {
      const [profilesRes, rolesRes, shopsRes, ordersRes, offersRes, deliveriesRes, categoriesRes, platformFeeRes] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('user_roles').select('*'),
        supabase.from('shops').select('*'),
        supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(100),
        supabase.from('offers').select('*'),
        supabase.from('deliveries').select('*'),
        supabase.from('shop_categories').select('*').order('name'),
        supabase.from('app_settings').select('value').eq('id', 'platform_fee').single(),
      ]);
      const roles = rolesRes.data || [];
      const profilesWithRoles = (profilesRes.data || []).map(p => ({
        ...p,
        role: roles.find(r => r.user_id === p.user_id)?.role || 'customer',
      }));
      setUsers(profilesWithRoles);
      setShops(shopsRes.data || []);
      setOrders(ordersRes.data || []);
      setOffers(offersRes.data || []);
      setDeliveries(deliveriesRes.data || []);
      setShopCategories(categoriesRes.data || []);
      if (platformFeeRes.data) setPlatformFee(platformFeeRes.data.value);
    } catch (err) {
      console.error('Admin fetchData error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const toggleShopActive = async (shopId: string, isActive: boolean) => {
    await supabase.from('shops').update({ is_active: !isActive }).eq('id', shopId);
    setShops(prev => prev.map(s => s.id === shopId ? { ...s, is_active: !isActive } : s));
    toast.success(isActive ? 'Shop deactivated' : 'Shop activated');
  };

  const approveUser = async (userId: string) => {
    const { error } = await supabase.from('profiles').update({ is_approved: true }).eq('user_id', userId);
    if (error) { toast.error(error.message); return; }
    setUsers(prev => prev.map(u => u.user_id === userId ? { ...u, is_approved: true } : u));
    toast.success('User approved successfully!');
  };

  const rejectUser = async (userId: string) => {
    const { error } = await supabase.from('profiles').update({ is_approved: false }).eq('user_id', userId);
    if (error) { toast.error(error.message); return; }
    setUsers(prev => prev.map(u => u.user_id === userId ? { ...u, is_approved: false } : u));
    toast.success('User rejected');
  };

  // Category CRUD functions
  const addCategory = async () => {
    if (!newCategory.name.trim()) { toast.error('Category name is required'); return; }
    setCategoryLoading(true);
    const { data, error } = await supabase.from('shop_categories').insert({
      name: newCategory.name.trim(),
      icon: newCategory.icon.trim() || null,
    }).select().single();
    setCategoryLoading(false);
    if (error) { toast.error(error.message); return; }
    setShopCategories(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
    setNewCategory({ name: '', icon: '' });
    toast.success('Category added!');
  };

  const updateCategory = async () => {
    if (!editingCategory) return;
    setCategoryLoading(true);
    const { error } = await supabase.from('shop_categories').update({
      name: editingCategory.name,
      icon: editingCategory.icon || null,
    }).eq('id', editingCategory.id);
    setCategoryLoading(false);
    if (error) { toast.error(error.message); return; }
    setShopCategories(prev => prev.map(c => c.id === editingCategory.id ? editingCategory : c));
    setEditingCategory(null);
    toast.success('Category updated!');
  };

  const deleteCategory = async (id: string) => {
    const { error } = await supabase.from('shop_categories').delete().eq('id', id);
    if (error) { toast.error(error.message); return; }
    setShopCategories(prev => prev.filter(c => c.id !== id));
    toast.success('Category deleted');
  };

  const savePlatformFee = async () => {
    const { error } = await supabase.from('app_settings').upsert({ id: 'platform_fee', value: platformFee });
    if (error) { toast.error(error.message); return; }
    toast.success('Platform fee updated!');
  };


  const pendingUsers = users.filter(u => !u.is_approved && (u.role === 'business_owner' || u.role === 'delivery_agent'));

  const tabs = [
    { id: 'overview' as Tab, label: 'Overview', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'pending' as Tab, label: `Pending (${pendingUsers.length})`, icon: <Clock className="h-4 w-4" /> },
    { id: 'users' as Tab, label: 'Users', icon: <Users className="h-4 w-4" /> },
    { id: 'shops' as Tab, label: 'Shops', icon: <Store className="h-4 w-4" /> },
    { id: 'categories' as Tab, label: 'Categories', icon: <Grid3X3 className="h-4 w-4" /> },
    { id: 'orders' as Tab, label: 'Orders', icon: <Package className="h-4 w-4" /> },
    { id: 'offers' as Tab, label: 'Offers', icon: <Tag className="h-4 w-4" /> },
  ];

  const totalRevenue = orders.reduce((s, o) => s + Number(o.total), 0);
  const completedDeliveries = deliveries.filter(d => d.status === 'delivered').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-center">
          <Shield className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="border-b bg-card">
        <div className="flex gap-1 overflow-x-auto px-4">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {tab === 'overview' && (
          <div className="space-y-6">
            <h2 className="text-xl font-display font-bold">Platform Overview</h2>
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
            {pendingUsers.length > 0 && (
              <div className="geo-card p-4 border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-amber-600" />
                    <div>
                      <p className="font-medium text-amber-900 dark:text-amber-200">{pendingUsers.length} users pending approval</p>
                      <p className="text-sm text-amber-700 dark:text-amber-400">Business owners and delivery agents waiting for activation</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setTab('pending')}>Review</Button>
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div className="geo-card p-4">
                <span className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-2"><Truck className="h-5 w-5" /></span>
                <p className="text-2xl font-display font-bold">{completedDeliveries}</p>
                <p className="text-sm text-muted-foreground">Deliveries Completed</p>
              </div>
              <div className="geo-card p-4">
                <span className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-2"><Tag className="h-5 w-5" /></span>
                <p className="text-2xl font-display font-bold">{offers.length}</p>
                <p className="text-sm text-muted-foreground">Active Offers</p>
              </div>
            </div>

            {/* Platform Fee Management */}
            <div className="geo-card p-5">
              <h3 className="font-display font-semibold mb-3 flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-primary" /> Platform Fee (₹)
              </h3>
              <p className="text-xs text-muted-foreground mb-3">This fee is added to every customer order across all shops</p>
              <div className="flex gap-2 items-center">
                <Input type="number" value={platformFee} onChange={e => setPlatformFee(e.target.value)} className="w-32" placeholder="0" />
                <Button variant="default" size="sm" onClick={savePlatformFee}>Save</Button>
              </div>
            </div>

            <div className="geo-card p-6">
              <h3 className="font-display font-semibold mb-4">Recent Orders</h3>
              {orders.slice(0, 10).map(order => (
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

        {tab === 'pending' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">Pending Approvals ({pendingUsers.length})</h2>
            {pendingUsers.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="h-12 w-12 text-primary/30 mx-auto mb-3" />
                <p className="text-muted-foreground">No pending approvals</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingUsers.map(u => (
                  <div key={u.id} className="geo-card p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <h3 className="font-medium">{u.full_name || 'Unnamed'}</h3>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{u.email || u.user_id?.slice(0, 12) + '...'}</span>
                          <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{u.phone || 'No phone'}</span>
                        </div>
                        <span className="geo-badge-info">{u.role === 'business_owner' ? 'Business Owner' : 'Delivery Agent'}</span>
                        <p className="text-xs text-muted-foreground">Registered: {new Date(u.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="hero" size="sm" onClick={() => approveUser(u.user_id)}>
                          <UserCheck className="h-3 w-3 mr-1" /> Approve
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => rejectUser(u.user_id)} className="text-destructive">
                          <UserX className="h-3 w-3 mr-1" /> Reject
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-bold">All Users ({users.length})</h2>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search users..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-10" />
              </div>
            </div>
            <div className="geo-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-secondary/50">
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Name</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Email</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Phone</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Role</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Status</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Joined</th>
                      <th className="text-left p-3 text-sm font-medium text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users
                      .filter(u => 
                        u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        u.phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        u.role?.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map(u => (
                        <tr key={u.id} className="border-b last:border-0 hover:bg-secondary/30 transition-colors">
                          <td className="p-3">
                            <p className="font-medium text-sm">{u.full_name || 'Unnamed'}</p>
                          </td>
                          <td className="p-3">
                            <p className="text-sm text-muted-foreground">{u.email || '—'}</p>
                          </td>
                          <td className="p-3">
                            {u.phone ? (
                              <a href={`tel:${u.phone}`} className="text-sm text-primary hover:underline flex items-center gap-1">
                                <Phone className="h-3 w-3" />{u.phone}
                              </a>
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="p-3">
                            <span className="geo-badge-info text-xs">{u.role || 'customer'}</span>
                          </td>
                          <td className="p-3">
                            {u.is_approved ? (
                              <span className="geo-badge-success text-xs">Active</span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                                <Clock className="h-3 w-3" /> Pending
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-sm text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                          <td className="p-3">
                            {!u.is_approved && (u.role === 'business_owner' || u.role === 'delivery_agent') && (
                              <div className="flex gap-1">
                                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => approveUser(u.user_id)}>
                                  <CheckCircle2 className="h-3 w-3 mr-1 text-primary" /> Approve
                                </Button>
                              </div>
                            )}
                            {u.is_approved && u.role !== 'admin' && (u.role === 'business_owner' || u.role === 'delivery_agent') && (
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => rejectUser(u.user_id)}>
                                <XCircle className="h-3 w-3 mr-1" /> Deactivate
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'shops' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">Shops ({shops.length})</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {shops.map(shop => (
                <div key={shop.id} className="geo-card p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium">{shop.name}</h3>
                      <p className="text-sm text-muted-foreground">{shop.description}</p>
                      <div className="flex gap-2 mt-2">
                        <span className={shop.is_active ? 'geo-badge-success' : 'geo-badge-error'}>
                          {shop.is_active ? 'Active' : 'Inactive'}
                        </span>
                        <span className="text-xs text-muted-foreground">{shop.delivery_radius_km} km</span>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => toggleShopActive(shop.id, shop.is_active)}>
                      {shop.is_active ? <XCircle className="h-3 w-3 mr-1" /> : <CheckCircle2 className="h-3 w-3 mr-1" />}
                      {shop.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                </div>
              ))}
              {shops.length === 0 && (
                <div className="col-span-full text-center py-8">
                  <Store className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No shops yet</p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">All Orders ({orders.length})</h2>
            {orders.map(order => (
              <div key={order.id} className="geo-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-mono text-sm">#{order.id.slice(0, 8)}</span>
                    <span className="text-xs text-muted-foreground ml-2">{new Date(order.created_at).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="geo-badge-info text-xs">{(order.status as string).replace(/_/g, ' ')}</span>
                    <span className="font-display font-bold">₹{order.total}</span>
                  </div>
                </div>
                {order.order_items?.map((item: any) => (
                  <div key={item.id} className="text-sm text-muted-foreground">{item.product_name} × {item.quantity}</div>
                ))}
              </div>
            ))}
            {orders.length === 0 && (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">No orders yet</p>
              </div>
            )}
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
                <p className="text-sm text-muted-foreground">No offers yet</p>
              </div>
            )}
          </div>
        )}

        {tab === 'categories' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">Shop Categories ({shopCategories.length})</h2>
            
            {/* Add new category form */}
            <div className="geo-card p-4 space-y-3">
              <p className="text-sm font-medium">Add New Category</p>
              <div className="flex gap-3">
                <Input 
                  placeholder="Category name (e.g., Grocery)" 
                  value={newCategory.name} 
                  onChange={e => setNewCategory(p => ({ ...p, name: e.target.value }))} 
                  className="flex-1"
                />
                <Input 
                  placeholder="Icon (emoji, e.g., 🛒)" 
                  value={newCategory.icon} 
                  onChange={e => setNewCategory(p => ({ ...p, icon: e.target.value }))} 
                  className="w-32"
                />
                <Button variant="hero" onClick={addCategory} disabled={categoryLoading}>
                  {categoryLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
                  Add
                </Button>
              </div>
            </div>

            {/* Categories list */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {shopCategories.map(cat => (
                <div key={cat.id} className="geo-card p-4">
                  {editingCategory?.id === cat.id ? (
                    <div className="space-y-2">
                      <Input 
                        value={editingCategory.name} 
                        onChange={e => setEditingCategory(p => p ? { ...p, name: e.target.value } : null)}
                        placeholder="Category name"
                      />
                      <div className="flex gap-2">
                        <Input 
                          value={editingCategory.icon || ''} 
                          onChange={e => setEditingCategory(p => p ? { ...p, icon: e.target.value } : null)}
                          placeholder="Icon"
                          className="w-20"
                        />
                        <Button size="sm" onClick={updateCategory} disabled={categoryLoading}>
                          {categoryLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingCategory(null)}>
                          <XCircle className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{cat.icon || '📦'}</span>
                        <span className="font-medium">{cat.name}</span>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditingCategory(cat)}>
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteCategory(cat.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {shopCategories.length === 0 && (
              <div className="text-center py-12">
                <Grid3X3 className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">No categories yet</p>
                <p className="text-sm text-muted-foreground mt-1">Add categories like Grocery, Restaurant, Pharmacy, etc.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
