import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LatLng } from '@/lib/location';

// Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface MapViewProps {
  center: LatLng;
  zoom?: number;
  markers?: Array<{ position: LatLng; label?: string; color?: string }>;
  onClick?: (latlng: LatLng) => void;
  className?: string;
  radiusKm?: number;
}

export function MapView({ center, zoom = 14, markers = [], onClick, className = '', radiusKm }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current).setView([center.lat, center.lng], zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    if (onClick) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onClick({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
    }

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    map.setView([center.lat, center.lng], zoom);
  }, [center.lat, center.lng, zoom]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing markers and circles
    map.eachLayer(layer => {
      if (layer instanceof L.Marker || layer instanceof L.Circle) {
        map.removeLayer(layer);
      }
    });

    // Add center marker
    L.marker([center.lat, center.lng]).addTo(map);

    // Add radius circle
    if (radiusKm) {
      L.circle([center.lat, center.lng], {
        radius: radiusKm * 1000,
        color: 'hsl(152, 58%, 38%)',
        fillColor: 'hsl(152, 58%, 38%)',
        fillOpacity: 0.1,
        weight: 2,
      }).addTo(map);
    }

    // Add additional markers
    markers.forEach(m => {
      const icon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="background:${m.color || 'hsl(152,58%,38%)'};width:12px;height:12px;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3)"></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6],
      });
      const marker = L.marker([m.position.lat, m.position.lng], { icon }).addTo(map);
      if (m.label) marker.bindPopup(m.label);
    });
  }, [center, markers, radiusKm]);

  return <div ref={mapRef} className={`rounded-lg border ${className}`} style={{ minHeight: 300 }} />;
}
