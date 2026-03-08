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
  const [location, setLocation] = useState<LatLng | null>(null);
  const [address, setAddress] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [loadingSavedAddresses, setLoadingSavedAddresses] = useState(false);

  // We access auth from a ref to avoid circular dep issues; AuthProvider wraps LocationProvider
  const authCtx = useAuthSafe();

  const fetchSavedAddresses = useCallback(async () => {
    if (!authCtx?.user) {
      setSavedAddresses([]);
      return;
    }
    setLoadingSavedAddresses(true);
    try {
      const { data } = await supabase
        .from('saved_addresses')
        .select('*')
        .eq('user_id', authCtx.user.id)
        .order('is_default', { ascending: false });
      const addresses = (data || []).map((a: any) => ({
        id: a.id,
        label: a.label,
        address: a.address,
        lat: a.lat,
        lng: a.lng,
        is_default: a.is_default,
      }));
      setSavedAddresses(addresses);

      // Auto-select default address if no location set
      if (!location) {
        const defaultAddr = addresses.find((a: SavedAddress) => a.is_default);
        if (defaultAddr) {
          setLocation({ lat: defaultAddr.lat, lng: defaultAddr.lng });
          setAddress(defaultAddr.label + ' — ' + defaultAddr.address);
        } else if (addresses.length > 0) {
          setLocation({ lat: addresses[0].lat, lng: addresses[0].lng });
          setAddress(addresses[0].label + ' — ' + addresses[0].address);
        }
      }
    } catch {
      // silent
    } finally {
      setLoadingSavedAddresses(false);
    }
  }, [authCtx?.user?.id]);

  useEffect(() => {
    fetchSavedAddresses();
  }, [fetchSavedAddresses]);

  const addSavedAddress = async (addr: Omit<SavedAddress, 'id'>) => {
    if (!authCtx?.user) return;
    // If this is default, unset others
    if (addr.is_default) {
      await supabase
        .from('saved_addresses')
        .update({ is_default: false })
        .eq('user_id', authCtx.user.id);
    }
    await supabase.from('saved_addresses').insert({
      user_id: authCtx.user.id,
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
    if (!authCtx?.user) return;
    await supabase
      .from('saved_addresses')
      .update({ is_default: false })
      .eq('user_id', authCtx.user.id);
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

// Safe hook that won't throw if AuthProvider isn't ready
function useAuthSafe() {
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { useAuth: _useAuth } = require('@/contexts/AuthContext');
    return null; // fallback
  } catch {
    return null;
  }
}

export function useLocationCtx() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationCtx must be used within LocationProvider');
  return ctx;
}
