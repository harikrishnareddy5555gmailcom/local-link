import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth, UserRole } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { MapPin, Store, Truck, ArrowLeft, Eye, EyeOff, Phone, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';

const DEFAULT_ADMIN_PHONE = '+91 9876543210'; // Fallback admin contact number

const roles: { value: UserRole; label: string; icon: React.ReactNode; desc: string }[] = [
  { value: 'customer', label: 'Customer', icon: <MapPin className="h-5 w-5" />, desc: 'Order & get delivery' },
  { value: 'business_owner', label: 'Business Owner', icon: <Store className="h-5 w-5" />, desc: 'Manage your shop' },
  { value: 'delivery_agent', label: 'Delivery Agent', icon: <Truck className="h-5 w-5" />, desc: 'Deliver orders' },
];

const roleRoutes: Record<UserRole, string> = {
  customer: '/browse',
  business_owner: '/business',
  delivery_agent: '/delivery',
  admin: '/admin',
};

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showPendingApproval, setShowPendingApproval] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('customer');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [adminPhone, setAdminPhone] = useState(DEFAULT_ADMIN_PHONE);
  const { login, signup, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch admin phone from settings
    supabase.from('app_settings').select('value').eq('id', 'admin_phone').single()
      .then(({ data }) => { if (data?.value) setAdminPhone(data.value); });
  }, []);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(roleRoutes[user.role], { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Normalize common copy/paste issues
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (cleanEmail !== email) setEmail(cleanEmail);
    if (cleanPassword !== password) setPassword(cleanPassword);
    if (cleanName !== name) setName(cleanName);
    if (cleanPhone !== phone) setPhone(cleanPhone);

    if (!cleanPhone && !isLogin) {
      toast.error('Please enter your mobile number');
      return;
    }

    setSubmitting(true);
    try {
      if (isLogin) {
        const { error } = await login(cleanEmail, cleanPassword);
        if (error) {
          if (error.includes('pending admin approval')) {
            setShowPendingApproval(true);
          } else {
            toast.error(error);
          }
        }
      } else {
        const { error } = await signup(cleanEmail, cleanPassword, cleanName, selectedRole, cleanPhone);
        if (error) {
          toast.error(error);
        } else {
          if (selectedRole === 'business_owner' || selectedRole === 'delivery_agent') {
            setShowPendingApproval(true);
            toast.success('Account created! Admin approval is required before you can login.');
          } else {
            toast.success('Account created successfully! You can now sign in.');
            setIsLogin(true);
          }
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast.error('Please enter your email');
      return;
    }
    if (cleanEmail !== email) setEmail(cleanEmail);

    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success('Password reset link sent! Check your email.');
    setShowForgotPassword(false);
  };

  if (isAuthenticated && user) return null;

  return (
    <div className="min-h-screen flex">
      {/* Left — Branding */}
      <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-12" style={{ background: 'var(--gradient-hero)' }}>
        <div className="max-w-md text-center">
          <div className="inline-flex items-center gap-2 mb-8">
            <MapPin className="h-10 w-10" style={{ color: 'hsl(152, 58%, 48%)' }} />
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

          {showPendingApproval ? (
            <div className="text-center space-y-6">
              <div className="h-16 w-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto">
                <Clock className="h-8 w-8 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h2 className="text-2xl font-display font-bold">Approval Pending</h2>
                <p className="text-muted-foreground mt-2">
                  Your account has been registered successfully. An admin needs to approve your account before you can login.
                </p>
              </div>
              <div className="geo-card p-4 space-y-2">
                <p className="text-sm font-medium">Contact Admin for Activation</p>
                <a href={`tel:${adminPhone}`} className="inline-flex items-center gap-2 text-primary font-bold text-lg hover:underline">
                  <Phone className="h-5 w-5" />
                  {adminPhone}
                </a>
                <p className="text-xs text-muted-foreground">Call the admin to get your account activated faster</p>
              </div>
              <Button variant="outline" onClick={() => { setShowPendingApproval(false); setIsLogin(true); }} className="w-full">
                Back to Login
              </Button>
            </div>
          ) : showForgotPassword ? (
            <>
              <div>
                <button onClick={() => setShowForgotPassword(false)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
                  <ArrowLeft className="h-3 w-3" /> Back to login
                </button>
                <h2 className="text-2xl font-display font-bold">Reset Password</h2>
                <p className="text-muted-foreground mt-1">Enter your email and we'll send you a reset link</p>
              </div>
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <Label htmlFor="reset-email">Email</Label>
                  <Input id="reset-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
                </div>
                <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? 'Sending...' : 'Send Reset Link'}
                </Button>
              </form>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-display font-bold">{isLogin ? 'Welcome back' : 'Create account'}</h2>
                <p className="text-muted-foreground mt-1">{isLogin ? 'Sign in to continue' : 'Get started with GeoServe'}</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {!isLogin && (
                  <>
                    <div>
                      <Label htmlFor="name">Full Name</Label>
                      <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" required />
                    </div>
                    <div>
                      <Label htmlFor="phone">Mobile Number</Label>
                      <Input id="phone" type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 9876543210" required />
                    </div>
                    <div>
                      <Label className="text-sm font-medium mb-3 block">I am a</Label>
                      <div className="grid grid-cols-3 gap-3">
                        {roles.map(r => (
                          <button
                            key={r.value}
                            type="button"
                            onClick={() => setSelectedRole(r.value)}
                            className={`geo-card p-3 text-center transition-all ${
                              selectedRole === r.value ? 'ring-2 ring-primary border-primary' : ''
                            }`}
                          >
                            <span className={`block mx-auto mb-1 ${selectedRole === r.value ? 'text-primary' : 'text-muted-foreground'}`}>{r.icon}</span>
                            <span className="text-xs font-medium block">{r.label}</span>
                          </button>
                        ))}
                      </div>
                      {(selectedRole === 'business_owner' || selectedRole === 'delivery_agent') && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          This role requires admin approval after signup
                        </p>
                      )}
                    </div>
                  </>
                )}

                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    {isLogin && (
                      <button type="button" onClick={() => setShowForgotPassword(true)} className="text-xs text-primary hover:underline">
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} className="pr-10" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
                </Button>
              </form>

              <p className="text-center text-sm text-muted-foreground">
                {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
                <button onClick={() => setIsLogin(!isLogin)} className="text-primary font-medium hover:underline">
                  {isLogin ? 'Sign up' : 'Sign in'}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
