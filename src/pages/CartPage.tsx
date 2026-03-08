import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { MapPin, Minus, Plus, Trash2, ArrowLeft, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, total, itemCount } = useCart();
  const navigate = useNavigate();

  const handleCheckout = () => {
    toast.success('Order placed successfully!', { description: 'Your order has been sent to the shop.' });
    clearCart();
    navigate('/orders');
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card sticky top-0 z-50">
          <div className="container flex items-center gap-3 h-14">
            <Button variant="ghost" size="icon" onClick={() => navigate('/browse')}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <span className="font-display font-bold text-lg">Your Cart</span>
          </div>
        </header>
        <div className="container py-20 text-center">
          <ShoppingBag className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
          <h2 className="text-xl font-display font-semibold mb-2">Cart is empty</h2>
          <p className="text-muted-foreground mb-6">Add items from nearby shops to get started</p>
          <Button variant="hero" onClick={() => navigate('/browse')}>Browse Shops</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="container flex items-center gap-3 h-14">
          <Button variant="ghost" size="icon" onClick={() => navigate('/browse')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <span className="font-display font-bold text-lg">Your Cart ({itemCount})</span>
        </div>
      </header>

      <div className="container py-6 max-w-lg space-y-4">
        {items.map(({ product, quantity }) => (
          <div key={product.id} className="geo-card p-4 flex items-center gap-4">
            <div className="flex-1">
              <h3 className="font-medium">{product.name}</h3>
              <p className="text-sm text-muted-foreground">{product.description}</p>
              <p className="font-display font-bold text-primary mt-1">₹{product.price * quantity}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQuantity(product.id, quantity - 1)}>
                <Minus className="h-3 w-3" />
              </Button>
              <span className="w-6 text-center text-sm font-medium">{quantity}</span>
              <Button variant="default" size="icon" className="h-8 w-8" onClick={() => updateQuantity(product.id, quantity + 1)}>
                <Plus className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeItem(product.id)}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Checkout bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-4 z-50">
        <div className="container max-w-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-muted-foreground">Total</span>
            <span className="text-2xl font-display font-bold">₹{total}</span>
          </div>
          <Button variant="hero" size="lg" className="w-full" onClick={handleCheckout}>
            Place Order
          </Button>
        </div>
      </div>
    </div>
  );
}
