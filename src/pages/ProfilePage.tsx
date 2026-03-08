import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
  ArrowLeft, User, MapPin, Plus, Trash2, Star, Save, Phone, Mail,
} from 'lucide-react';

interface SavedAddress {
  id: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
  is_default: boolean;
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // New address form
  const [newAddr, setNewAddr] = useState({ label: 'Home', address: '', lat: '', lng: '' });
  const [showAddrForm, setShowAddrForm] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      const [profileRes, addrRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).single(),
        supabase.from('saved_addresses').select('*').eq('user_id', user.id).order('created_at'),
      ]);
      if (profileRes.data) {
        setFullName(profileRes.data.full_name || '');
        setPhone(profileRes.data.phone || '');
      }
      setAddresses((addrRes.data as SavedAddress[]) || []);
      setLoading(false);
    };
    fetchProfile();
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, phone })
      .eq('user_id', user.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success('Profile updated!');
  };

  const addAddress = async () => {
    if (!user || !newAddr.address) return;
    const { data, error } = await supabase
      .from('saved_addresses')
      .insert({
        user_id: user.id,
        label: newAddr.label,
        address: newAddr.address,
        lat: parseFloat(newAddr.lat) || 0,
        lng: parseFloat(newAddr.lng) || 0,
      })
      .select()
      .single();
    if (error) { toast.error(error.message); return; }
    setAddresses(prev => [...prev, data as SavedAddress]);
    setNewAddr({ label: 'Home', address: '', lat: '', lng: '' });
    setShowAddrForm(false);
    toast.success('Address saved!');
  };

  const deleteAddress = async (id: string) => {
    await supabase.from('saved_addresses').delete().eq('id', id);
    setAddresses(prev => prev.filter(a => a.id !== id));
    toast.success('Address removed');
  };

  const setDefault = async (id: string) => {
    if (!user) return;
    await supabase.from('saved_addresses').update({ is_default: false }).eq('user_id', user.id);
    await supabase.from('saved_addresses').update({ is_default: true }).eq('id', id);
    setAddresses(prev => prev.map(a => ({ ...a, is_default: a.id === id })));
    toast.success('Default address updated');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-center">
          <User className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center gap-3 h-14">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-display font-bold text-lg">My Profile</span>
        </div>
      </header>

      <div className="container py-6 max-w-lg space-y-6">
        {/* Profile Info */}
        <div className="geo-card p-5 space-y-4">
          <h3 className="font-display font-semibold flex items-center gap-2">
            <User className="h-4 w-4 text-primary" /> Personal Info
          </h3>
          <div>
            <label className="text-sm font-medium mb-1 block">Full Name</label>
            <Input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block flex items-center gap-1">
              <Phone className="h-3 w-3" /> Phone
            </label>
            <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 9876543210" />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block flex items-center gap-1">
              <Mail className="h-3 w-3" /> Email
            </label>
            <Input value={user?.email || ''} disabled className="opacity-60" />
          </div>
          <Button variant="hero" onClick={saveProfile} disabled={saving} className="w-full">
            <Save className="h-4 w-4 mr-1" /> {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>

        {/* Saved Addresses */}
        <div className="geo-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" /> Saved Addresses
            </h3>
            <Button variant="outline" size="sm" onClick={() => setShowAddrForm(!showAddrForm)}>
              <Plus className="h-3 w-3 mr-1" /> Add
            </Button>
          </div>

          {showAddrForm && (
            <div className="p-4 rounded-lg bg-secondary/30 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium mb-1 block">Label</label>
                  <Input value={newAddr.label} onChange={e => setNewAddr(p => ({ ...p, label: e.target.value }))} placeholder="Home" />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-medium mb-1 block">Address</label>
                  <Input value={newAddr.address} onChange={e => setNewAddr(p => ({ ...p, address: e.target.value }))} placeholder="Full address" />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block">Latitude</label>
                  <Input value={newAddr.lat} onChange={e => setNewAddr(p => ({ ...p, lat: e.target.value }))} placeholder="17.385" type="number" step="any" />
                </div>
                <div>
                  <label className="text-xs font-medium mb-1 block">Longitude</label>
                  <Input value={newAddr.lng} onChange={e => setNewAddr(p => ({ ...p, lng: e.target.value }))} placeholder="78.486" type="number" step="any" />
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="hero" size="sm" onClick={addAddress}>Save Address</Button>
                <Button variant="ghost" size="sm" onClick={() => setShowAddrForm(false)}>Cancel</Button>
              </div>
            </div>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No saved addresses</p>
          ) : (
            <div className="space-y-2">
              {addresses.map(addr => (
                <div key={addr.id} className="flex items-start justify-between p-3 rounded-lg border">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{addr.label}</span>
                      {addr.is_default && <span className="geo-badge-success">Default</span>}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{addr.address}</p>
                    <p className="text-xs text-muted-foreground">{addr.lat.toFixed(4)}, {addr.lng.toFixed(4)}</p>
                  </div>
                  <div className="flex gap-1">
                    {!addr.is_default && (
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDefault(addr.id)}>
                        <Star className="h-3 w-3" />
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteAddress(addr.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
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
