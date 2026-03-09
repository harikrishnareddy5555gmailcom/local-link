import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Store, Package, ShoppingBag, BarChart3, Plus, Check, X, Clock,
  TrendingUp, DollarSign, AlertTriangle, Settings, Tag, Bell, Percent, Trash2, Image, Upload,
  Phone, QrCode, CreditCard, Banknote, CheckCircle2, Truck, User, Navigation, MapPin,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Tab = 'dashboard' | 'products' | 'orders' | 'offers' | 'settings';

interface DeliveryAgent {
  user_id: string;
  full_name: string;
  phone: string | null;
}

export default function BusinessDashboard() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shop, setShop] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [deliveryAgents, setDeliveryAgents] = useState<DeliveryAgent[]>([]);
  const [loading, setLoading] = useState(true);

  const [newProduct, setNewProduct] = useState({ name: '', description: '', price: '', stock: '10' });
  const [productImage, setProductImage] = useState<File | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newOffer, setNewOffer] = useState({ title: '', code: '', type: 'percentage' as string, value: '', min_order: '0', valid_days: '30' });
  const [shopForm, setShopForm] = useState({ name: '', description: '', delivery_radius_km: '3', opening_time: '08:00', closing_time: '22:00', postal_codes: '', upi_id: '', upi_qr_url: '', phone: '', delivery_fee: '0', packaging_fee: '0', category_id: '' });
  const [shopCategories, setShopCategories] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      try {
        // Fetch shop categories
        const { data: catData } = await supabase.from('shop_categories').select('*').order('name');
        setShopCategories(catData || []);

        const { data: shopData } = await supabase
          .from('shops').select('*').eq('owner_id', user.id).limit(1).single();
        
        if (shopData) {
          setShop(shopData);
          const sd = shopData as any;
          setShopForm({
            name: sd.name, description: sd.description || '',
            delivery_radius_km: String(sd.delivery_radius_km),
            opening_time: sd.opening_time, closing_time: sd.closing_time,
            postal_codes: (sd.postal_codes || []).join(', '),
            upi_id: sd.upi_id || '', upi_qr_url: sd.upi_qr_url || '', phone: sd.phone || '',
            delivery_fee: String(sd.delivery_fee || 0), packaging_fee: String(sd.packaging_fee || 0),
            category_id: sd.category_id || '',
          });
          const [prodsRes, ordsRes, offsRes] = await Promise.all([
            supabase.from('products').select('*').eq('shop_id', shopData.id),
            supabase.from('orders').select('*, order_items(*)').eq('shop_id', shopData.id).order('created_at', { ascending: false }),
            supabase.from('offers').select('*').eq('shop_id', shopData.id),
          ]);
          setProducts(prodsRes.data || []);
          setOrders(ordsRes.data || []);
          setOffers(offsRes.data || []);
        }

        // Fetch approved delivery agents
        const { data: agentsData } = await supabase
          .from('profiles')
          .select('user_id, full_name, phone')
          .eq('is_approved', true);
        
        if (agentsData) {
          // Filter to only delivery agents by checking user_roles
          const { data: rolesData } = await supabase
            .from('user_roles')
            .select('user_id')
            .eq('role', 'delivery_agent');
          
          const agentUserIds = new Set((rolesData || []).map(r => r.user_id));
          const agents = agentsData.filter(a => agentUserIds.has(a.user_id));
          setDeliveryAgents(agents);
        }
      } catch (err) {
        console.error('Business fetchData error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  // Realtime orders
  useEffect(() => {
    if (!shop) return;
    const channel = supabase
      .channel('business-orders')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders', filter: `shop_id=eq.${shop.id}` },
        (payload) => { setOrders(prev => [payload.new as any, ...prev]); toast.info('New order received!'); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [shop?.id]);

  const [shopLocation, setShopLocation] = useState<{ lat: number; lng: number } | null>(null);

  const createShop = async () => {
    if (!user) return;
    if (!shopLocation) { toast.error('Please set your shop location using GPS or map'); return; }
    const { data, error } = await supabase.from('shops').insert({
      owner_id: user.id, name: shopForm.name || 'My Shop', description: shopForm.description,
      lat: shopLocation.lat, lng: shopLocation.lng, 
      delivery_radius_km: parseFloat(shopForm.delivery_radius_km) || 3,
      opening_time: shopForm.opening_time, closing_time: shopForm.closing_time,
      category_id: shopForm.category_id || null,
    }).select().single();
    if (error) { toast.error(error.message); return; }
    setShop(data);
    toast.success('Shop created!');
  };

  const uploadProductImage = async (file: File): Promise<string | null> => {
    const ext = file.name.split('.').pop();
    const path = `${shop.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('product-images').upload(path, file);
    if (error) { toast.error('Image upload failed: ' + error.message); return null; }
    const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(path);
    return urlData.publicUrl;
  };

  const addProduct = async () => {
    if (!shop || !newProduct.name || !newProduct.price) return;
    setUploadingImage(true);
    let imageUrl: string | null = null;
    if (productImage) imageUrl = await uploadProductImage(productImage);
    const { data, error } = await supabase.from('products').insert({
      shop_id: shop.id, name: newProduct.name, description: newProduct.description,
      price: parseFloat(newProduct.price), stock: parseInt(newProduct.stock) || 10, image_url: imageUrl,
    }).select().single();
    setUploadingImage(false);
    if (error) { toast.error(error.message); return; }
    setProducts(prev => [...prev, data]);
    setNewProduct({ name: '', description: '', price: '', stock: '10' });
    setProductImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.success('Product added!');
  };

  const deleteProduct = async (id: string) => {
    await supabase.from('products').delete().eq('id', id);
    setProducts(prev => prev.filter(p => p.id !== id));
    toast.success('Product removed');
  };

  const toggleProductAvailability = async (id: string, available: boolean) => {
    await supabase.from('products').update({ is_available: !available }).eq('id', id);
    setProducts(prev => prev.map(p => p.id === id ? { ...p, is_available: !available } : p));
    toast.success(available ? 'Product hidden' : 'Product visible');
  };

  const confirmPayment = async (orderId: string) => {
    const { error } = await supabase.from('orders').update({ payment_status: 'confirmed' } as any).eq('id', orderId);
    if (error) { toast.error(error.message); return; }
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, payment_status: 'confirmed' } : o));
    toast.success('Payment confirmed!');
  };
  const updateOrderStatus = async (orderId: string, status: string) => {
    const { error } = await supabase.from('orders').update({ status: status as any }).eq('id', orderId);
    if (error) { toast.error(error.message); return; }
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    toast.success('Order updated');
  };

  const assignDeliveryAgent = async (orderId: string, agentId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    // Get customer phone from profile
    const { data: customerProfile } = await supabase
      .from('profiles')
      .select('phone')
      .eq('user_id', order.customer_id)
      .single();

    // Get agent phone
    const agent = deliveryAgents.find(a => a.user_id === agentId);

    // Create delivery record
    const { error } = await supabase.from('deliveries').insert({
      order_id: orderId,
      agent_id: agentId,
      earning: Math.round(Number(order.total) * 0.1), // 10% delivery fee
      customer_phone: customerProfile?.phone || null,
      agent_phone: agent?.phone || null,
    });

    if (error) { toast.error(error.message); return; }
    
    // Update order status
    await updateOrderStatus(orderId, 'OUT_FOR_DELIVERY');
    toast.success('Delivery agent assigned!');
  };

  const addOffer = async () => {
    if (!shop || !newOffer.title || !newOffer.value) return;
    const validTo = new Date();
    validTo.setDate(validTo.getDate() + parseInt(newOffer.valid_days));
    const { data, error } = await supabase.from('offers').insert({
      shop_id: shop.id, title: newOffer.title, code: newOffer.code || null,
      type: newOffer.type as any, value: parseFloat(newOffer.value),
      min_order: parseFloat(newOffer.min_order) || 0, valid_to: validTo.toISOString(),
    }).select().single();
    if (error) { toast.error(error.message); return; }
    setOffers(prev => [...prev, data]);
    setNewOffer({ title: '', code: '', type: 'percentage', value: '', min_order: '0', valid_days: '30' });
    toast.success('Offer created!');
  };

  const deleteOffer = async (id: string) => {
    await supabase.from('offers').delete().eq('id', id);
    setOffers(prev => prev.filter(o => o.id !== id));
    toast.success('Offer removed');
  };

  const saveShopSettings = async () => {
    if (!shop) return;
    const { error } = await supabase.from('shops').update({
      name: shopForm.name, description: shopForm.description,
      delivery_radius_km: parseFloat(shopForm.delivery_radius_km),
      opening_time: shopForm.opening_time, closing_time: shopForm.closing_time,
      postal_codes: shopForm.postal_codes.split(',').map(s => s.trim()).filter(Boolean),
      upi_id: shopForm.upi_id || null,
      upi_qr_url: shopForm.upi_qr_url || null,
      phone: shopForm.phone || null,
      delivery_fee: parseFloat(shopForm.delivery_fee) || 0,
      packaging_fee: parseFloat(shopForm.packaging_fee) || 0,
      category_id: shopForm.category_id || null,
    } as any).eq('id', shop.id);
    if (error) { toast.error(error.message); return; }
    toast.success('Settings saved!');
  };

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'products' as Tab, label: 'Products', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'orders' as Tab, label: 'Orders', icon: <Package className="h-4 w-4" /> },
    { id: 'offers' as Tab, label: 'Offers', icon: <Tag className="h-4 w-4" /> },
    { id: 'settings' as Tab, label: 'Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-center">
          <Store className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!shop) {
    const handleGetLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setShopLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            toast.success('Location set!');
          },
          () => toast.error('Unable to get location. Please allow location access.')
        );
      }
    };

    return (
      <div className="p-6 max-w-md mx-auto">
        <h2 className="text-2xl font-display font-bold mb-2">Create Your Shop</h2>
        <p className="text-muted-foreground mb-6">Set up your business to start receiving orders</p>
        <div className="geo-card p-6 space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Shop Name</label>
            <Input value={shopForm.name} onChange={e => setShopForm(p => ({ ...p, name: e.target.value }))} placeholder="My Kirana Store" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Description</label>
            <Input value={shopForm.description} onChange={e => setShopForm(p => ({ ...p, description: e.target.value }))} placeholder="Fresh groceries delivered fast" />
          </div>
          {shopCategories.length > 0 && (
            <div>
              <label className="text-sm font-medium block mb-1">Category</label>
              <Select value={shopForm.category_id} onValueChange={(val) => setShopForm(p => ({ ...p, category_id: val }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {shopCategories.map((cat: any) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      <span className="flex items-center gap-2">{cat.icon || '📦'} {cat.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div>
            <label className="text-sm font-medium block mb-1">Shop Location</label>
            <Button variant="outline" className="w-full" onClick={handleGetLocation}>
              <Navigation className="h-4 w-4 mr-2" />
              {shopLocation ? `📍 ${shopLocation.lat.toFixed(4)}, ${shopLocation.lng.toFixed(4)}` : 'Use Current Location'}
            </Button>
            {!shopLocation && <p className="text-xs text-muted-foreground mt-1">Required — customers will find you based on this location</p>}
          </div>
          <Button variant="hero" className="w-full" onClick={createShop} disabled={!shopForm.name}>Create Shop</Button>
        </div>
      </div>
    );
  }

  const pendingOrders = orders.filter(o => o.status === 'ORDER_PLACED');
  const todayOrders = orders.filter(o => new Date(o.created_at).toDateString() === new Date().toDateString());
  const todayRevenue = todayOrders.reduce((s, o) => s + Number(o.total), 0);

  return (
    <div>
      {/* Sub-tabs */}
      <div className="border-b bg-card">
        <div className="flex gap-1 overflow-x-auto px-4">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.icon} {t.label}
              {t.id === 'orders' && pendingOrders.length > 0 && (
                <span className="h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center">
                  {pendingOrders.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <h2 className="text-xl font-display font-bold">{shop.name} Dashboard</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Today's Sales", value: `₹${todayRevenue}`, icon: <DollarSign className="h-5 w-5" /> },
                { label: 'Orders Today', value: String(todayOrders.length), icon: <ShoppingBag className="h-5 w-5" /> },
                { label: 'Pending', value: String(pendingOrders.length), icon: <Clock className="h-5 w-5" /> },
                { label: 'Products', value: String(products.length), icon: <Package className="h-5 w-5" /> },
              ].map((s, i) => (
                <div key={i} className="geo-card p-4">
                  <span className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-2">{s.icon}</span>
                  <p className="text-2xl font-display font-bold">{s.value}</p>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Recent orders quick view */}
            {orders.length > 0 && (
              <div className="geo-card p-5">
                <h3 className="font-display font-semibold mb-3">Recent Orders</h3>
                {orders.slice(0, 5).map(o => (
                  <div key={o.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <span className="font-mono text-sm">#{o.id.slice(0, 8)}</span>
                      <span className="text-xs text-muted-foreground ml-2">{new Date(o.created_at).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="geo-badge-info text-xs">{(o.status as string).replace(/_/g, ' ')}</span>
                      <span className="font-display font-bold">₹{o.total}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">Products ({products.length})</h2>
            <div className="geo-card p-4 space-y-3">
              <p className="text-sm font-medium">Add New Product</p>
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Product name" value={newProduct.name} onChange={e => setNewProduct(p => ({ ...p, name: e.target.value }))} />
                <Input placeholder="Price" type="number" value={newProduct.price} onChange={e => setNewProduct(p => ({ ...p, price: e.target.value }))} />
              </div>
              <Input placeholder="Description" value={newProduct.description} onChange={e => setNewProduct(p => ({ ...p, description: e.target.value }))} />
              <div className="flex gap-3 items-center">
                <Input placeholder="Stock" type="number" value={newProduct.stock} onChange={e => setNewProduct(p => ({ ...p, stock: e.target.value }))} className="w-24" />
                <div className="flex-1">
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={e => setProductImage(e.target.files?.[0] || null)} />
                  <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="w-full">
                    <Image className="h-3.5 w-3.5 mr-1" />
                    {productImage ? productImage.name.slice(0, 20) : 'Add Image'}
                  </Button>
                </div>
                <Button variant="hero" onClick={addProduct} disabled={uploadingImage}>
                  {uploadingImage ? <Upload className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
                  {uploadingImage ? 'Uploading...' : 'Add'}
                </Button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {products.map(p => (
                <div key={p.id} className={`geo-card p-4 flex justify-between items-start ${!p.is_available ? 'opacity-60' : ''}`}>
                  <div className="flex gap-3">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} className="h-16 w-16 rounded-lg object-cover flex-shrink-0" />
                    ) : (
                      <div className="h-16 w-16 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                        <Package className="h-6 w-6 text-muted-foreground/40" />
                      </div>
                    )}
                    <div>
                      <h3 className="font-medium">{p.name}</h3>
                      <p className="text-sm text-muted-foreground">{p.description}</p>
                      <p className="font-display font-bold text-primary mt-1">₹{p.price}</p>
                      <span className={`text-xs ${p.stock < 10 ? 'geo-badge-warning' : 'geo-badge-success'}`}>Stock: {p.stock}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleProductAvailability(p.id, p.is_available)}>
                      {p.is_available ? <Check className="h-4 w-4 text-primary" /> : <X className="h-4 w-4 text-muted-foreground" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteProduct(p.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">Orders ({orders.length})</h2>
            {orders.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground">No orders yet</p>
              </div>
            ) : (
              orders.map(order => (
                <div key={order.id} className="geo-card p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-medium font-mono text-sm">#{order.id.slice(0, 8)}</span>
                      <span className="text-xs text-muted-foreground ml-2">{new Date(order.created_at).toLocaleString()}</span>
                    </div>
                    <span className="geo-badge-warning text-xs">{(order.status as string).replace(/_/g, ' ')}</span>
                  </div>
                  {/* Payment info */}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                    <span className="flex items-center gap-1">
                      {(order as any).payment_method === 'upi' ? <><QrCode className="h-3 w-3" /> UPI</> : <><Banknote className="h-3 w-3" /> COD</>}
                    </span>
                    {(order as any).payment_method === 'upi' && (
                      <span className={`px-1.5 py-0.5 rounded text-xs ${(order as any).payment_status === 'confirmed' ? 'bg-primary/10 text-primary' : 'bg-accent/10 text-accent-foreground'}`}>
                        {(order as any).payment_status === 'confirmed' ? '✅ Confirmed' : '⏳ Pending confirmation'}
                      </span>
                    )}
                    {(order as any).payment_reference && (
                      <span className="font-mono">Ref: {(order as any).payment_reference}</span>
                    )}
                  </div>
                  {order.order_items?.map((item: any) => (
                    <div key={item.id} className="flex justify-between text-sm py-0.5">
                      <span>{item.product_name} × {item.quantity}</span>
                      <span>₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                  <div className="border-t mt-3 pt-3 flex items-center justify-between">
                    <div className="flex gap-2">
                      {order.status === 'ORDER_PLACED' && (
                        <>
                          <Button variant="success" size="sm" onClick={() => updateOrderStatus(order.id, 'ACCEPTED_BY_BUSINESS')}>
                            <Check className="h-3 w-3 mr-1" /> Accept
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => updateOrderStatus(order.id, 'CANCELLED')}>
                            <X className="h-3 w-3 mr-1" /> Reject
                          </Button>
                        </>
                      )}
                      {order.status === 'ACCEPTED_BY_BUSINESS' && (
                        <Button variant="default" size="sm" onClick={() => updateOrderStatus(order.id, 'PREPARING')}>Start Preparing</Button>
                      )}
                      {order.status === 'PREPARING' && (
                        <Button variant="default" size="sm" onClick={() => updateOrderStatus(order.id, 'READY_FOR_PICKUP')}>Ready for Pickup</Button>
                      )}
                      {order.status === 'READY_FOR_PICKUP' && deliveryAgents.length > 0 && (
                        <div className="flex items-center gap-2">
                          <Truck className="h-4 w-4 text-primary" />
                          <Select onValueChange={(agentId) => assignDeliveryAgent(order.id, agentId)}>
                            <SelectTrigger className="w-[180px] h-8 text-xs">
                              <SelectValue placeholder="Assign delivery agent" />
                            </SelectTrigger>
                            <SelectContent>
                              {deliveryAgents.map(agent => (
                                <SelectItem key={agent.user_id} value={agent.user_id}>
                                  <div className="flex items-center gap-2">
                                    <User className="h-3 w-3" />
                                    <span>{agent.full_name}</span>
                                    {agent.phone && <span className="text-muted-foreground">({agent.phone})</span>}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      {order.status === 'READY_FOR_PICKUP' && deliveryAgents.length === 0 && (
                        <span className="text-xs text-muted-foreground">No delivery agents available</span>
                      )}
                      {(order as any).payment_method === 'upi' && (order as any).payment_status !== 'confirmed' && (
                        <Button variant="outline" size="sm" className="text-primary border-primary" onClick={() => confirmPayment(order.id)}>
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Confirm Payment
                        </Button>
                      )}
                    </div>
                    <span className="font-display font-bold">₹{order.total}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'offers' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold">Offers & Promotions</h2>
            <div className="geo-card p-4 space-y-3">
              <p className="text-sm font-medium">Create New Offer</p>
              <Input placeholder="Offer title" value={newOffer.title} onChange={e => setNewOffer(p => ({ ...p, title: e.target.value }))} />
              <div className="grid grid-cols-2 gap-3">
                <Input placeholder="Coupon code (optional)" value={newOffer.code} onChange={e => setNewOffer(p => ({ ...p, code: e.target.value.toUpperCase() }))} className="font-mono" />
                <select className="border rounded-md px-3 py-2 text-sm bg-background" value={newOffer.type} onChange={e => setNewOffer(p => ({ ...p, type: e.target.value }))}>
                  <option value="percentage">Percentage %</option>
                  <option value="flat">Flat ₹</option>
                  <option value="free_delivery">Free Delivery</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input placeholder="Value" type="number" value={newOffer.value} onChange={e => setNewOffer(p => ({ ...p, value: e.target.value }))} />
                <Input placeholder="Min order ₹" type="number" value={newOffer.min_order} onChange={e => setNewOffer(p => ({ ...p, min_order: e.target.value }))} />
                <Input placeholder="Valid days" type="number" value={newOffer.valid_days} onChange={e => setNewOffer(p => ({ ...p, valid_days: e.target.value }))} />
              </div>
              <Button variant="hero" onClick={addOffer}><Plus className="h-4 w-4 mr-1" /> Create Offer</Button>
            </div>
            <div className="space-y-3">
              {offers.map(offer => (
                <div key={offer.id} className="geo-card p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{offer.title}</h3>
                      <div className="flex gap-2 mt-1">
                        <span className="geo-badge-success">
                          {offer.type === 'percentage' ? `${offer.value}% off` : offer.type === 'flat' ? `₹${offer.value} off` : 'Free delivery'}
                        </span>
                        {offer.code && <span className="geo-badge-info font-mono">{offer.code}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={offer.is_active ? 'geo-badge-success' : 'geo-badge-error'}>
                        {offer.is_active ? 'Active' : 'Inactive'}
                      </span>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteOffer(offer.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
              {offers.length === 0 && (
                <div className="text-center py-8">
                  <Tag className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No offers yet. Create one above!</p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-6 max-w-lg">
            <h2 className="text-xl font-display font-bold">Shop Settings</h2>
            <div className="geo-card p-6 space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1">Shop Name</label>
                <Input value={shopForm.name} onChange={e => setShopForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Description</label>
                <Input value={shopForm.description} onChange={e => setShopForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              {shopCategories.length > 0 && (
                <div>
                  <label className="text-sm font-medium block mb-1">Shop Category</label>
                  <Select value={shopForm.category_id} onValueChange={(val) => setShopForm(p => ({ ...p, category_id: val }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {shopCategories.map((cat: any) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          <span className="flex items-center gap-2">{cat.icon || '📦'} {cat.name}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium block mb-1">Opening Time</label>
                  <Input type="time" value={shopForm.opening_time} onChange={e => setShopForm(p => ({ ...p, opening_time: e.target.value }))} />
                </div>
                <div>
                  <label className="text-sm font-medium block mb-1">Closing Time</label>
                  <Input type="time" value={shopForm.closing_time} onChange={e => setShopForm(p => ({ ...p, closing_time: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Delivery Radius (km)</label>
                <Input type="number" value={shopForm.delivery_radius_km} onChange={e => setShopForm(p => ({ ...p, delivery_radius_km: e.target.value }))} />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1">Postal Codes (comma-separated)</label>
                <Input value={shopForm.postal_codes} onChange={e => setShopForm(p => ({ ...p, postal_codes: e.target.value }))} placeholder="500001, 500002" />
              </div>

              {/* Charges */}
              <div className="border-t pt-4 mt-2">
                <h4 className="text-sm font-semibold flex items-center gap-2 mb-3"><DollarSign className="h-4 w-4 text-primary" /> Charges & Fees</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium block mb-1">Delivery Fee (₹)</label>
                    <Input type="number" value={shopForm.delivery_fee} onChange={e => setShopForm(p => ({ ...p, delivery_fee: e.target.value }))} placeholder="0" />
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-1">Packaging Fee (₹)</label>
                    <Input type="number" value={shopForm.packaging_fee} onChange={e => setShopForm(p => ({ ...p, packaging_fee: e.target.value }))} placeholder="0" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-1">These charges will be added to customer orders</p>
              </div>

              {/* Contact & Payment */}
              <div className="border-t pt-4 mt-2">
                <h4 className="text-sm font-semibold flex items-center gap-2 mb-3"><Phone className="h-4 w-4 text-primary" /> Contact & Payment</h4>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium block mb-1">Shop Phone Number</label>
                    <Input value={shopForm.phone} onChange={e => setShopForm(p => ({ ...p, phone: e.target.value }))} placeholder="+91 9876543210" />
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-1 flex items-center gap-1"><QrCode className="h-3 w-3" /> UPI ID</label>
                    <Input value={shopForm.upi_id} onChange={e => setShopForm(p => ({ ...p, upi_id: e.target.value }))} placeholder="shopname@upi" />
                    <p className="text-xs text-muted-foreground mt-0.5">Customers can pay using this UPI ID</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-1 flex items-center gap-1"><QrCode className="h-3 w-3" /> UPI QR Code URL</label>
                    <Input value={shopForm.upi_qr_url} onChange={e => setShopForm(p => ({ ...p, upi_qr_url: e.target.value }))} placeholder="https://... (link to your QR code image)" />
                    <p className="text-xs text-muted-foreground mt-0.5">Upload your QR code image and paste the link here</p>
                  </div>
                </div>
              </div>

              <Button variant="hero" onClick={saveShopSettings}>Save Changes</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
