import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/lib/types';
import { MapPin, Store, Truck, Shield } from 'lucide-react';

const roles: { value: UserRole; label: string; icon: React.ReactNode; desc: string }[] = [
  { value: 'CUSTOMER', label: 'Customer', icon: <MapPin className="h-5 w-5" />, desc: 'Order & get delivery' },
  { value: 'BUSINESS_OWNER', label: 'Business Owner', icon: <Store className="h-5 w-5" />, desc: 'Manage your shop' },
  { value: 'DELIVERY_AGENT', label: 'Delivery Agent', icon: <Truck className="h-5 w-5" />, desc: 'Deliver orders' },
  { value: 'ADMIN', label: 'Admin', icon: <Shield className="h-5 w-5" />, desc: 'Platform management' },
];

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('CUSTOMER');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(email, password, selectedRole);
    const routes: Record<UserRole, string> = {
      CUSTOMER: '/browse',
      BUSINESS_OWNER: '/business',
      DELIVERY_AGENT: '/delivery',
      ADMIN: '/admin',
    };
    navigate(routes[selectedRole]);
  };

  return (
    <div className="min-h-screen flex">
      {/* Left — Branding */}
      <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-12" style={{ background: 'var(--gradient-hero)' }}>
        <div className="max-w-md text-center">
          <div className="inline-flex items-center gap-2 mb-8">
            <MapPin className="h-10 w-10 text-primary" style={{ color: 'hsl(152, 58%, 48%)' }} />
            <span className="text-4xl font-display font-bold" style={{ color: 'hsl(0, 0%, 100%)' }}>GeoServe</span>
          </div>
          <p className="text-lg" style={{ color: 'hsl(210, 14%, 83%)' }}>
            Location-based ordering & delivery for local businesses. Connect with shops near you instantly.
          </p>
        </div>
      </div>

      {/* Right — Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center lg:hidden mb-6">
            <div className="inline-flex items-center gap-2 mb-2">
              <MapPin className="h-7 w-7 text-primary" />
              <span className="text-2xl font-display font-bold">GeoServe</span>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-display font-bold">{isLogin ? 'Welcome back' : 'Create account'}</h2>
            <p className="text-muted-foreground mt-1">{isLogin ? 'Sign in to continue' : 'Get started with GeoServe'}</p>
          </div>

          {!isLogin && (
            <div>
              <Label className="text-sm font-medium mb-3 block">I am a</Label>
              <div className="grid grid-cols-2 gap-3">
                {roles.map(r => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setSelectedRole(r.value)}
                    className={`geo-card p-3 text-left transition-all ${
                      selectedRole === r.value
                        ? 'ring-2 ring-primary border-primary'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className={selectedRole === r.value ? 'text-primary' : 'text-muted-foreground'}>{r.icon}</span>
                      <span className="text-sm font-medium">{r.label}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>

            {isLogin && (
              <div>
                <Label className="text-sm font-medium mb-3 block">Login as</Label>
                <div className="grid grid-cols-2 gap-2">
                  {roles.map(r => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setSelectedRole(r.value)}
                      className={`flex items-center gap-2 p-2 rounded-md text-sm border transition-all ${
                        selectedRole === r.value
                          ? 'border-primary bg-primary/5 text-primary font-medium'
                          : 'border-border text-muted-foreground hover:bg-secondary'
                      }`}
                    >
                      {r.icon}
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Button type="submit" variant="hero" size="lg" className="w-full">
              {isLogin ? 'Sign In' : 'Create Account'}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button onClick={() => setIsLogin(!isLogin)} className="text-primary font-medium hover:underline">
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
