import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { MapPin, Store, ShoppingBag, Truck, Clock, Tag, ArrowRight } from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const features = [
    { icon: <MapPin className="h-6 w-6" />, title: 'Location-Based', desc: 'Paste Google Maps or WhatsApp links to find nearby shops instantly.' },
    { icon: <Store className="h-6 w-6" />, title: 'Local Businesses', desc: 'Kirana stores, pharmacies, food vendors, dairy — all on one platform.' },
    { icon: <Truck className="h-6 w-6" />, title: 'Fast Delivery', desc: 'Delivery agents bring your orders right to your doorstep.' },
    { icon: <Clock className="h-6 w-6" />, title: 'Time-Based Offers', desc: 'Exclusive deals during special hours — evening offers, morning specials.' },
    { icon: <Tag className="h-6 w-6" />, title: 'Smart Pricing', desc: 'Coupons, discounts, and free delivery offers from your favorite shops.' },
    { icon: <ShoppingBag className="h-6 w-6" />, title: 'Easy Ordering', desc: 'Browse, add to cart, and order in seconds with real-time tracking.' },
  ];

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <nav className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <MapPin className="h-6 w-6 text-primary" />
            <span className="text-xl font-display font-bold">GeoServe</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => navigate('/auth')}>Sign In</Button>
            <Button variant="hero" onClick={() => navigate('/auth')}>Get Started</Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10" style={{ background: 'var(--gradient-hero)' }} />
        <div className="container py-24 md:py-32 text-center">
          <div className="geo-badge-success mb-6 mx-auto w-fit">🚀 Now serving Hyderabad</div>
          <h1 className="text-4xl md:text-6xl font-display font-bold max-w-3xl mx-auto leading-tight" style={{ color: 'hsl(0,0%,100%)' }}>
            Order from local shops,{' '}
            <span style={{ color: 'hsl(152, 58%, 48%)' }}>delivered to your pin</span>
          </h1>
          <p className="mt-6 text-lg md:text-xl max-w-2xl mx-auto" style={{ color: 'hsl(210, 14%, 75%)' }}>
            Share your location — find grocery stores, pharmacies, restaurants, and more that deliver right to you.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="hero" size="lg" onClick={() => navigate('/auth')} className="text-base px-8">
              Start Ordering <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate('/auth')} className="text-base px-8" style={{ color: 'hsl(210, 14%, 83%)', borderColor: 'hsl(220, 18%, 25%)' }}>
              List Your Business
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-background">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-display font-bold">How GeoServe Works</h2>
            <p className="text-muted-foreground mt-3 max-w-lg mx-auto">A smarter way to order from neighborhood businesses</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="geo-card p-6 space-y-3">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                  {f.icon}
                </div>
                <h3 className="font-display font-semibold text-lg">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20" style={{ background: 'var(--gradient-hero)' }}>
        <div className="container text-center">
          <h2 className="text-3xl font-display font-bold" style={{ color: 'hsl(0,0%,100%)' }}>Ready to get started?</h2>
          <p className="mt-3 mb-8" style={{ color: 'hsl(210, 14%, 75%)' }}>Join thousands of customers and businesses on GeoServe.</p>
          <Button variant="hero" size="lg" onClick={() => navigate('/auth')} className="text-base px-10">
            Sign Up Free <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t">
        <div className="container flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            <span className="font-display font-semibold">GeoServe</span>
          </div>
          <p>© 2026 GeoServe. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
