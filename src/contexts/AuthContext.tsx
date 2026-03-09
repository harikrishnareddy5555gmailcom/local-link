import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Session } from '@supabase/supabase-js';

export type UserRole = 'admin' | 'business_owner' | 'delivery_agent' | 'customer';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isApproved: boolean;
  phone?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  signup: (email: string, password: string, name: string, role: UserRole, phone: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const VALID_ROLES: UserRole[] = ['admin', 'business_owner', 'delivery_agent', 'customer'];

const ROLE_ROUTES: Record<UserRole, string> = {
  customer: '/browse',
  business_owner: '/business',
  delivery_agent: '/delivery',
  admin: '/admin',
};

function parseRole(raw: unknown): UserRole {
  if (typeof raw === 'string' && VALID_ROLES.includes(raw as UserRole)) return raw as UserRole;
  return 'customer';
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timeoutId: number | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = window.setTimeout(() => reject(new Error(`${label}_timeout`)), ms);
  });

  return Promise.race([promise, timeout]).finally(() => {
    if (timeoutId) window.clearTimeout(timeoutId);
  });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const lastHydratedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const hydrateFromSession = async (newSession: Session | null) => {
      if (cancelled) return;

      setSession(newSession);

      if (!newSession?.user) {
        lastHydratedUserIdRef.current = null;
        setUser(null);
        setLoading(false);
        return;
      }

      const supaUser = newSession.user;

      // Avoid refetch loops for the same user on token refresh.
      if (lastHydratedUserIdRef.current === supaUser.id) {
        setLoading(false);
        return;
      }
      lastHydratedUserIdRef.current = supaUser.id;

      try {
        const [roleRes, profileRes] = await withTimeout(
          Promise.all([
            supabase.from('user_roles').select('role').eq('user_id', supaUser.id).limit(1).single(),
            supabase.from('profiles').select('full_name, phone, is_approved').eq('user_id', supaUser.id).single(),
          ]),
          4000,
          'hydrate_profile',
        );

        if (cancelled) return;

        const meta = supaUser.user_metadata || {};
        const dbRole = parseRole(roleRes.data?.role);
        const dbName = profileRes.data?.full_name || meta.full_name || supaUser.email?.split('@')[0] || '';
        const isApproved = profileRes.data?.is_approved ?? true;

        // If user is not approved, sign them out.
        if (!isApproved && (dbRole === 'business_owner' || dbRole === 'delivery_agent')) {
          await supabase.auth.signOut();
          lastHydratedUserIdRef.current = null;
          setUser(null);
          setSession(null);
          setLoading(false);
          return;
        }

        setUser({
          id: supaUser.id,
          email: supaUser.email || '',
          name: dbName,
          role: dbRole,
          isApproved,
          phone: profileRes.data?.phone || '',
        });
      } catch {
        // Fallback to metadata if DB reads fail/time out.
        const meta = supaUser.user_metadata || {};
        setUser({
          id: supaUser.id,
          email: supaUser.email || '',
          name: meta.full_name || supaUser.email?.split('@')[0] || '',
          role: parseRole(meta.role),
          isApproved: true,
        });
      }

      setLoading(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      await hydrateFromSession(newSession);
    });

    // Hydrate immediately from current session (onAuthStateChange won't always fire on initial load).
    supabase.auth
      .getSession()
      .then(({ data: { session: currentSession } }) => hydrateFromSession(currentSession))
      .catch(() => setLoading(false));

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) return { error: signInError.message };

    const supaUser = authData.user;
    if (!supaUser) return { error: 'Login failed. Please try again.' };

    // Best-effort approval check with a hard timeout so the UI never hangs.
    let role: UserRole = parseRole(supaUser.user_metadata?.role);
    try {
      const [profileRes, roleRes] = await withTimeout(
        Promise.all([
          supabase.from('profiles').select('is_approved').eq('user_id', supaUser.id).single(),
          supabase.from('user_roles').select('role').eq('user_id', supaUser.id).single(),
        ]),
        2500,
        'login_approval',
      );

      const dbRole = parseRole(roleRes.data?.role);
      const isApproved = profileRes.data?.is_approved ?? true;

      role = dbRole;

      if ((dbRole === 'business_owner' || dbRole === 'delivery_agent') && !isApproved) {
        await supabase.auth.signOut();
        return { error: 'pending admin approval' };
      }
    } catch {
      // Ignore and proceed: auth succeeded, we'll hydrate on next render.
    }

    // Force navigation so we don't rely on subtle auth listener timing.
    window.location.assign(ROLE_ROUTES[role] || '/browse');
    return {};
  };

  const signup = async (email: string, password: string, name: string, role: UserRole, phone: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, role, phone },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) return { error: error.message };
    return {};
  };

  const logout = async () => {
    lastHydratedUserIdRef.current = null;
    setUser(null);
    setSession(null);
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, login, signup, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

