import React, { createContext, useContext, useState } from 'react';
import { LatLng } from '@/lib/location';

interface LocationContextType {
  location: LatLng | null;
  setLocation: (loc: LatLng | null) => void;
  address: string;
  setAddress: (addr: string) => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useState<LatLng | null>(null);
  const [address, setAddress] = useState('');

  return (
    <LocationContext.Provider value={{ location, setLocation, address, setAddress }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationCtx() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationCtx must be used within LocationProvider');
  return ctx;
}
