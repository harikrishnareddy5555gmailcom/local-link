import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { mockShops, mockProducts, mockOffers } from '@/lib/mock-data';
import { haversineDistance } from '@/lib/location';
import { useLocation as useLocationCtx } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { LocationPicker } from '@/components/LocationPicker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MapPin, Search, ShoppingCart, Star, Clock, Tag, Plus, Minus } from 'lucide-react';
import { LatLng } from '@/lib/location';

export default function BrowsePage() {
  const { location, setLocation, setAddress } = useLocationCtx();
  const { addItem, items, itemCount, total, updateQuantity } = useCart();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedShop, setSelectedShop] = useState<string | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(!location);

  const nearbyShops = useMemo(() => {
    if (!location) return [];
    return mockShops
      .filter(shop => {
        const dist = haversineDistance(location, { lat: shop.lat, lng: shop.lng });
        return dist <= shop.delivery_radius_km && shop.is_active;
      })
      .map(shop => ({
        ...shop,
        distance: haversineDistance(location, { lat: shop.lat, lng: shop.lng }),
      }))
      .sort((a, b) => a.distance - b.distance);
  }, [location]);

  const shopProducts = useMemo(() => {
    if (!selectedShop) return [];
    return mockProducts.filter(p => p.shop_id === selectedShop && p.is_available);
  }, [selectedShop]);

  const filteredShops = nearbyShops.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleLocationSelect = (loc: LatLng, addr?: string) => {
    setLocation(loc);
    if (addr) setAddress(addr);
    setShowLocationPicker(false);
  };

  const activeOffers = mockOffers.filter(o => o.is_active);

  if (showLocationPicker) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card sticky top-0 z-50">
          <div className="container flex items-center h-14 gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            <span className="font-display font-bold text-lg">GeoServe</span>
          </div>
        </header>
        <div className="container max-w-lg py-8">
          <h1 className="text-2xl font-display font-bold mb-2">Set Your Location</h1>
          <p className="text-muted-foreground mb-6">We'll find shops that deliver to you</p>
          <LocationPicker onLocationSelect={handleLocationSelect} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            <span className="font-display font-bold text-lg">GeoServe</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowLocationPicker(true)}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <MapPin className="h-3.5 w-3.5 text-primary" />
              <span className="max-w-[120px] truncate">{location ? `${location.lat.toFixed(3)}, ${location.lng.toFixed(3)}` : 'Set location'}</span>
            </button>
            <Button variant="outline" size="sm" onClick={() => navigate('/cart')} className="relative">
              <ShoppingCart className="h-4 w-4" />
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </Button>
          </div>
        </div>
      </header>

      <div className="container py-6">
        {/* Offers */}
        {activeOffers.length > 0 && (
          <div className="flex gap-3 overflow-x-auto pb-4 mb-6 -mx-4 px-4 scrollbar-hide">
            {activeOffers.map(offer => (
              <div key={offer.id} className="flex-shrink-0 rounded-lg p-4 min-w-[220px]" style={{ background: 'var(--gradient-accent)' }}>
                <Tag className="h-4 w-4 mb-2" style={{ color: 'hsl(0,0%,100%)' }} />
                <p className="font-display font-bold text-sm" style={{ color: 'hsl(0,0%,100%)' }}>{offer.title}</p>
                {offer.min_order > 0 && (
                  <p className="text-xs mt-1" style={{ color: 'hsl(0,0%,100%,0.8)' }}>Min ₹{offer.min_order}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search shops or categories..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {selectedShop ? (
          /* Products view */
          <div>
            <button
              onClick={() => setSelectedShop(null)}
              className="text-sm text-primary hover:underline mb-4 block"
            >
              ← Back to shops
            </button>
            <h2 className="text-xl font-display font-bold mb-4">
              {mockShops.find(s => s.id === selectedShop)?.name}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {shopProducts.map(product => {
                const cartItem = items.find(i => i.product.id === product.id);
                return (
                  <div key={product.id} className="geo-card p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-medium">{product.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{product.description}</p>
                        <p className="text-lg font-display font-bold text-primary mt-2">₹{product.price}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        {cartItem ? (
                          <div className="flex items-center gap-2">
                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => {
                              const { updateQuantity } = useCart();
                            }}>
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="text-sm font-medium w-6 text-center">{cartItem.quantity}</span>
                            <Button variant="default" size="icon" className="h-8 w-8" onClick={() => addItem(product)}>
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <Button variant="default" size="sm" onClick={() => addItem(product)}>
                            <Plus className="h-3 w-3 mr-1" /> Add
                          </Button>
                        )}
                      </div>
                    </div>
                    {product.stock < 10 && (
                      <p className="geo-badge-warning text-xs mt-2">Only {product.stock} left</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Shops view */
          <div>
            <h2 className="text-xl font-display font-bold mb-4">
              {filteredShops.length} shops near you
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredShops.map(shop => (
                <button
                  key={shop.id}
                  onClick={() => setSelectedShop(shop.id)}
                  className="geo-card p-5 text-left w-full"
                >
                  <div className="flex items-start justify-between">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-display font-bold">
                      {shop.name.charAt(0)}
                    </div>
                    <span className="geo-badge-info">{shop.category}</span>
                  </div>
                  <h3 className="font-display font-semibold mt-3">{shop.name}</h3>
                  <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {shop.distance.toFixed(1)} km
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {shop.opening_time}–{shop.closing_time}
                    </span>
                  </div>
                </button>
              ))}
              {filteredShops.length === 0 && (
                <div className="col-span-full text-center py-12">
                  <MapPin className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-muted-foreground">No shops found near your location</p>
                  <Button variant="outline" onClick={() => setShowLocationPicker(true)} className="mt-4">
                    Change Location
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating cart bar */}
      {itemCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-4 z-50">
          <div className="container flex items-center justify-between">
            <div>
              <span className="font-medium">{itemCount} items</span>
              <span className="text-muted-foreground mx-2">·</span>
              <span className="font-display font-bold text-primary">₹{total}</span>
            </div>
            <Button variant="hero" onClick={() => navigate('/cart')}>
              View Cart <ShoppingCart className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
