import { useState } from 'react';
import { extractLatLng, LatLng } from '@/lib/location';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MapPin, Navigation, Link2 } from 'lucide-react';
import { MapView } from './MapView';

interface LocationPickerProps {
  onLocationSelect: (location: LatLng, address?: string) => void;
  initialLocation?: LatLng;
}

export function LocationPicker({ onLocationSelect, initialLocation }: LocationPickerProps) {
  const [linkInput, setLinkInput] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LatLng | null>(initialLocation || null);
  const [error, setError] = useState('');

  const handlePasteLink = () => {
    const loc = extractLatLng(linkInput);
    if (loc) {
      setSelectedLocation(loc);
      setError('');
      onLocationSelect(loc, linkInput);
    } else {
      setError('Could not extract location from this link. Try pasting a Google Maps or WhatsApp location link.');
    }
  };

  const handleMapClick = (latlng: LatLng) => {
    setSelectedLocation(latlng);
    onLocationSelect(latlng);
    setError('');
  };

  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setSelectedLocation(loc);
          onLocationSelect(loc, 'Current Location');
          setError('');
        },
        () => setError('Unable to get your location. Please allow location access.')
      );
    } else {
      setError('Geolocation is not supported by your browser.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Paste Google Maps or WhatsApp location link..."
            value={linkInput}
            onChange={e => setLinkInput(e.target.value)}
            className="pl-10"
            onKeyDown={e => e.key === 'Enter' && handlePasteLink()}
          />
        </div>
        <Button onClick={handlePasteLink} variant="default" size="default">
          <MapPin className="h-4 w-4 mr-1" />
          Set
        </Button>
      </div>

      <Button variant="outline" onClick={handleUseCurrentLocation} className="w-full">
        <Navigation className="h-4 w-4 mr-2" />
        Use My Current Location
      </Button>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="text-sm text-muted-foreground">Or click on the map to select location:</div>

      <MapView
        center={selectedLocation || { lat: 17.385, lng: 78.4867 }}
        zoom={selectedLocation ? 15 : 12}
        onClick={handleMapClick}
        className="h-[300px]"
      />

      {selectedLocation && (
        <div className="geo-badge-success text-sm">
          📍 Location: {selectedLocation.lat.toFixed(4)}, {selectedLocation.lng.toFixed(4)}
        </div>
      )}
    </div>
  );
}
