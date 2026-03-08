import { useState } from 'react';
import { extractLatLng, LatLng } from '@/lib/location';
import { useLocationCtx, SavedAddress } from '@/contexts/LocationContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MapPin, Navigation, Link2, Plus, Star, Trash2, Home, Briefcase, MapPinned } from 'lucide-react';
import { MapView } from './MapView';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

interface LocationPickerProps {
  onLocationSelect: (location: LatLng, address?: string) => void;
  initialLocation?: LatLng;
}

const LABEL_ICONS: Record<string, React.ReactNode> = {
  Home: <Home className="h-4 w-4" />,
  Work: <Briefcase className="h-4 w-4" />,
  Other: <MapPinned className="h-4 w-4" />,
};

export function LocationPicker({ onLocationSelect, initialLocation }: LocationPickerProps) {
  const {
    savedAddresses, loadingSavedAddresses,
    addSavedAddress, deleteSavedAddress, setDefaultAddress, selectSavedAddress,
  } = useLocationCtx();

  const [linkInput, setLinkInput] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LatLng | null>(initialLocation || null);
  const [error, setError] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newLabel, setNewLabel] = useState('Home');
  const [newAddress, setNewAddress] = useState('');
  const [newIsDefault, setNewIsDefault] = useState(false);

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

  const handleSelectSaved = (addr: SavedAddress) => {
    setSelectedLocation({ lat: addr.lat, lng: addr.lng });
    selectSavedAddress(addr);
    onLocationSelect({ lat: addr.lat, lng: addr.lng }, addr.label + ' — ' + addr.address);
  };

  const handleSaveCurrentLocation = async () => {
    if (!selectedLocation) {
      toast.error('Select a location on the map first');
      return;
    }
    await addSavedAddress({
      label: newLabel,
      address: newAddress || `${selectedLocation.lat.toFixed(4)}, ${selectedLocation.lng.toFixed(4)}`,
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      is_default: newIsDefault,
    });
    setShowAddDialog(false);
    setNewLabel('Home');
    setNewAddress('');
    setNewIsDefault(false);
    toast.success('Address saved!');
  };

  return (
    <div className="space-y-4">
      {/* Saved Addresses */}
      {savedAddresses.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Saved Addresses</h3>
          </div>
          <div className="space-y-2 max-h-[200px] overflow-y-auto">
            {savedAddresses.map(addr => (
              <div
                key={addr.id}
                className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors cursor-pointer group"
                onClick={() => handleSelectSaved(addr)}
              >
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  {LABEL_ICONS[addr.label] || <MapPin className="h-4 w-4" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{addr.label}</span>
                    {addr.is_default && (
                      <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{addr.address}</p>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {!addr.is_default && (
                    <Button
                      variant="ghost" size="icon" className="h-7 w-7"
                      onClick={e => { e.stopPropagation(); setDefaultAddress(addr.id); }}
                      title="Set as default"
                    >
                      <Star className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button
                    variant="ghost" size="icon" className="h-7 w-7 text-destructive"
                    onClick={e => { e.stopPropagation(); deleteSavedAddress(addr.id); }}
                    title="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loadingSavedAddresses && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Loading saved addresses...
        </div>
      )}

      {/* Divider */}
      {savedAddresses.length > 0 && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <div className="flex-1 h-px bg-border" />
          <span>or add a new location</span>
          <div className="flex-1 h-px bg-border" />
        </div>
      )}

      {/* Paste link */}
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
        <div className="flex items-center justify-between gap-2">
          <div className="geo-badge-success text-sm flex-1">
            📍 {selectedLocation.lat.toFixed(4)}, {selectedLocation.lng.toFixed(4)}
          </div>
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Save Address
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Save This Address</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <Label>Label</Label>
                  <div className="flex gap-2 mt-1.5">
                    {['Home', 'Work', 'Other'].map(label => (
                      <Button
                        key={label}
                        variant={newLabel === label ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setNewLabel(label)}
                        className="flex-1"
                      >
                        {LABEL_ICONS[label]}
                        <span className="ml-1">{label}</span>
                      </Button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>Address description</Label>
                  <Input
                    className="mt-1.5"
                    placeholder="e.g. Near XYZ landmark, Varadayapalli"
                    value={newAddress}
                    onChange={e => setNewAddress(e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Set as default address</Label>
                  <Switch checked={newIsDefault} onCheckedChange={setNewIsDefault} />
                </div>
                <Button onClick={handleSaveCurrentLocation} className="w-full">
                  Save Address
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </div>
  );
}
