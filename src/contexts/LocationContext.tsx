import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { LatLng } from '@/lib/location';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
  is_default: boolean | null;
}

interface LocationContextType {
  location: LatLng | null;
  setLocation: (loc: LatLng | null) => void;
  address: string;
  setAddress: (addr: string) => void;
  savedAddresses: SavedAddress[];
  loadingSavedAddresses: boolean;
  addSavedAddress: (addr: Omit<SavedAddress, 'id'>) => Promise<void>;
  deleteSavedAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
  selectSavedAddress: (addr: SavedAddress) => void;
  refreshSavedAddresses: () => Promise<void>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [location, setLocation] = useState<LatLng | null>(null);
  const [address, setAddress] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [loadingSavedAddresses, setLoadingSavedAddresses] = useState(false);
  const [autoSelected, setAutoSelected] = useState(false);

  const fetchSavedAddresses = useCallback(async () => {
    if (!user) {
      setSavedAddresses([]);
      setAutoSelected(false);
      return;
    }
    setLoadingSavedAddresses(true);
    try {
      const { data } = await supabase
        .from('saved_addresses')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false });
      const addresses: SavedAddress[] = (data || []).map((a: any) => ({
        id: a.id,
        label: a.label,
        address: a.address,
        lat: a.lat,
        lng: a.lng,
        is_default: a.is_default,
      }));
      setSavedAddresses(addresses);

      // Auto-select default or first address if no location set yet
      if (!autoSelected && addresses.length > 0) {
        const defaultAddr = addresses.find(a => a.is_default);
        const pick = defaultAddr || addresses[0];
        setLocation({ lat: pick.lat, lng: pick.lng });
        setAddress(pick.label + ' — ' + pick.address);
        setAutoSelected(true);
      }
    } catch {
      // silent
    } finally {
      setLoadingSavedAddresses(false);
    }
  }, [user?.id, autoSelected]);

  useEffect(() => {
    fetchSavedAddresses();
  }, [fetchSavedAddresses]);

  const addSavedAddress = async (addr: Omit<SavedAddress, 'id'>) => {
    if (!user) return;
    if (addr.is_default) {
      await supabase
        .from('saved_addresses')
        .update({ is_default: false })
        .eq('user_id', user.id);
    }
    await supabase.from('saved_addresses').insert({
      user_id: user.id,
      label: addr.label,
      address: addr.address,
      lat: addr.lat,
      lng: addr.lng,
      is_default: addr.is_default ?? false,
    });
    await fetchSavedAddresses();
  };

  const deleteSavedAddress = async (id: string) => {
    await supabase.from('saved_addresses').delete().eq('id', id);
    await fetchSavedAddresses();
  };

  const setDefaultAddress = async (id: string) => {
    if (!user) return;
    await supabase
      .from('saved_addresses')
      .update({ is_default: false })
      .eq('user_id', user.id);
    await supabase
      .from('saved_addresses')
      .update({ is_default: true })
      .eq('id', id);
    await fetchSavedAddresses();
  };

  const selectSavedAddress = (addr: SavedAddress) => {
    setLocation({ lat: addr.lat, lng: addr.lng });
    setAddress(addr.label + ' — ' + addr.address);
  };

  return (
    <LocationContext.Provider
      value={{
        location, setLocation,
        address, setAddress,
        savedAddresses, loadingSavedAddresses,
        addSavedAddress, deleteSavedAddress,
        setDefaultAddress, selectSavedAddress,
        refreshSavedAddresses: fetchSavedAddresses,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationCtx() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationCtx must be used within LocationProvider');
  return ctx;
}
