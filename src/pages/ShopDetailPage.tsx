import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, ShoppingCart, MapPin, Clock, Star, Plus, Minus, Tag } from 'lucide-react';

export default function ShopDetailPage() {
  const { shopId } = useParams<{ shopId: string }>();
  const navigate = useNavigate();
  const { addItem, items, updateQuantity, itemCount, total } = useCart();
  const [shop, setShop] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    if (!shopId) return;
    const fetchData = async () => {
      const [shopRes, prodsRes, catsRes, reviewsRes, offersRes] = await Promise.all([
        supabase.from('shops').select('*, shop_categories(name, icon)').eq('id', shopId).single(),
        supabase.from('products').select('*').eq('shop_id', shopId).eq('is_available', true),
        supabase.from('product_categories').select('*').eq('shop_id', shopId).order('sort_order'),
        supabase.from('reviews').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }),
        supabase.from('offers').select('*').eq('shop_id', shopId).eq('is_active', true).gte('valid_to', new Date().toISOString()),
      ]);
      setShop(shopRes.data); setProducts(prodsRes.data || []); setCategories(catsRes.data || []);
      
      // Fetch reviewer names separately since there's no FK from reviews to profiles
      const reviewsData = reviewsRes.data || [];
      if (reviewsData.length > 0) {
        const customerIds = [...new Set(reviewsData.map((r: any) => r.customer_id))];
        const { data: profilesData } = await supabase.from('profiles').select('user_id, full_name').in('user_id', customerIds);
        const profileMap = new Map((profilesData || []).map((p: any) => [p.user_id, p.full_name]));
        const enrichedReviews = reviewsData.map((r: any) => ({ ...r, reviewer_name: profileMap.get(r.customer_id) || 'Customer' }));
        setReviews(enrichedReviews);
      } else {
        setReviews([]);
      }
      setOffers(offersRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, [shopId]);

  const filteredProducts = selectedCategory ? products.filter(p => p.category_id === selectedCategory) : products;
  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-center">
          <MapPin className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading shop...</p>
        </div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate('/browse')}><ArrowLeft className="h-4 w-4" /></Button>
          <span className="font-display font-bold text-lg">Shop Not Found</span>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/browse')}><ArrowLeft className="h-4 w-4" /></Button>
          <span className="font-display font-bold text-lg">{shop.name}</span>
        </div>

        {/* Shop Header */}
        <div className="geo-card p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl">{shop.shop_categories?.icon || '🏪'}</span>
                <span className="geo-badge-info">{shop.shop_categories?.name || 'General'}</span>
              </div>
              <h1 className="text-xl font-display font-bold">{shop.name}</h1>
              {shop.description && <p className="text-sm text-muted-foreground mt-1">{shop.description}</p>}
            </div>
            {avgRating && (
              <div className="flex items-center gap-1 bg-primary/10 text-primary px-2.5 py-1 rounded-lg">
                <Star className="h-4 w-4 fill-current" /><span className="font-display font-bold">{avgRating}</span>
                <span className="text-xs text-muted-foreground">({reviews.length})</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {shop.opening_time}–{shop.closing_time}</span>
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {shop.delivery_radius_km} km</span>
          </div>
        </div>

        {/* Offers */}
        {offers.length > 0 && (
          <div className="flex gap-3 overflow-x-auto pb-1 -mx-2 px-2 scrollbar-hide">
            {offers.map(offer => (
              <div key={offer.id} className="flex-shrink-0 rounded-lg p-3 min-w-[200px]" style={{ background: 'var(--gradient-accent)' }}>
                <Tag className="h-3.5 w-3.5 mb-1" style={{ color: 'hsl(0,0%,100%)' }} />
                <p className="font-display font-bold text-sm" style={{ color: 'hsl(0,0%,100%)' }}>{offer.title}</p>
                {offer.code && <p className="text-xs mt-0.5 font-mono" style={{ color: 'hsl(0,0%,100%,0.8)' }}>Code: {offer.code}</p>}
              </div>
            ))}
          </div>
        )}

        {/* Categories */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-2 px-2 scrollbar-hide">
            <button onClick={() => setSelectedCategory(null)}
              className={`text-sm px-3 py-1.5 rounded-full whitespace-nowrap border transition-colors ${!selectedCategory ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border text-muted-foreground'}`}>All</button>
            {categories.map(cat => (
              <button key={cat.id} onClick={() => setSelectedCategory(cat.id)}
                className={`text-sm px-3 py-1.5 rounded-full whitespace-nowrap border transition-colors ${selectedCategory === cat.id ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border text-muted-foreground'}`}>{cat.name}</button>
            ))}
          </div>
        )}

        {/* Products */}
        <div>
          <h2 className="text-lg font-display font-bold mb-3">Products ({filteredProducts.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredProducts.map(product => {
              const cartItem = items.find(i => i.product.id === product.id);
              return (
                <div key={product.id} className="geo-card p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex gap-3 flex-1">
                      {product.image_url ? (
                        <img src={product.image_url} alt={product.name} className="h-16 w-16 rounded-lg object-cover flex-shrink-0" />
                      ) : (
                        <div className="h-16 w-16 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                          <MapPin className="h-5 w-5 text-muted-foreground/30" />
                        </div>
                      )}
                      <div>
                        <h3 className="font-medium">{product.name}</h3>
                        {product.description && <p className="text-sm text-muted-foreground mt-0.5">{product.description}</p>}
                        <p className="text-lg font-display font-bold text-primary mt-1">₹{product.price}</p>
                        {product.stock < 10 && <span className="geo-badge-warning text-xs">Only {product.stock} left</span>}
                      </div>
                    </div>
                    <div className="ml-3">
                      {cartItem ? (
                        <div className="flex items-center gap-1.5">
                          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(product.id, cartItem.quantity - 1)}><Minus className="h-3 w-3" /></Button>
                          <span className="text-sm font-medium w-5 text-center">{cartItem.quantity}</span>
                          <Button variant="default" size="icon" className="h-7 w-7" onClick={() => addItem(product)}><Plus className="h-3 w-3" /></Button>
                        </div>
                      ) : (
                        <Button variant="default" size="sm" onClick={() => addItem(product)}><Plus className="h-3 w-3 mr-1" /> Add</Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredProducts.length === 0 && <p className="text-muted-foreground text-center col-span-full py-8">No products available</p>}
          </div>
        </div>

        {/* Reviews */}
        <div>
          <h2 className="text-lg font-display font-bold mb-3 flex items-center gap-2"><Star className="h-4 w-4 text-primary" /> Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-muted-foreground">No reviews yet</p>
          ) : (
            <div className="space-y-3">
              {reviews.map(review => (
                <div key={review.id} className="geo-card p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-sm">{review.profiles?.full_name || 'Customer'}</span>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-3 w-3 ${i < review.rating ? 'text-accent fill-accent' : 'text-muted-foreground/30'}`} />
                      ))}
                    </div>
                  </div>
                  {review.comment && <p className="text-sm text-muted-foreground">{review.comment}</p>}
                  <p className="text-xs text-muted-foreground mt-1">{new Date(review.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {itemCount > 0 && (
        <div className="fixed bottom-0 right-0 left-0 md:left-[--sidebar-width] bg-card border-t p-4 z-30">
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <div>
              <span className="font-medium">{itemCount} items</span>
              <span className="text-muted-foreground mx-2">·</span>
              <span className="font-display font-bold text-primary">₹{total}</span>
            </div>
            <Button variant="hero" onClick={() => navigate('/cart')}>View Cart <ShoppingCart className="h-4 w-4 ml-1" /></Button>
          </div>
        </div>
      )}
    </div>
  );
}
