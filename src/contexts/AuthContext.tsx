import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';

export type UserRole = 'admin' | 'business_owner' | 'delivery_agent' | 'customer';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

interface AuthContextType {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  signup: (email: string, password: string, name: string, role: UserRole) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const VALID_ROLES: UserRole[] = ['admin', 'business_owner', 'delivery_agent', 'customer'];

function parseRole(raw: unknown): UserRole {
  if (typeof raw === 'string' && VALID_ROLES.includes(raw as UserRole)) return raw as UserRole;
  return 'customer';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const processingRef = useRef(false);
  const lastUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        if (cancelled) return;
        
        setSession(newSession);
        
        if (!newSession?.user) {
          setUser(null);
          setLoading(false);
          lastUserIdRef.current = null;
          return;
        }

        const supaUser = newSession.user;
        
        // Skip if we already processed this exact user
        if (lastUserIdRef.current === supaUser.id && user) {
          setLoading(false);
          return;
        }

        // Immediately set user from JWT metadata (non-blocking)
        const meta = supaUser.user_metadata || {};
        const quickUser: AuthUser = {
          id: supaUser.id,
          email: supaUser.email || '',
          name: meta.full_name || supaUser.email?.split('@')[0] || '',
          role: parseRole(meta.role),
        };
        setUser(quickUser);
        setLoading(false);
        lastUserIdRef.current = supaUser.id;

        // Don't make DB calls inside onAuthStateChange to avoid deadlocks
        // Instead, enhance asynchronously with setTimeout
        setTimeout(async () => {
          if (cancelled) return;
          try {
            const [roleRes, profileRes] = await Promise.all([
              supabase.from('user_roles').select('role').eq('user_id', supaUser.id).limit(1).single(),
              supabase.from('profiles').select('full_name').eq('user_id', supaUser.id).single(),
            ]);
            if (cancelled) return;
            const dbRole = parseRole(roleRes.data?.role);
            const dbName = profileRes.data?.full_name;
            setUser({
              id: supaUser.id,
              email: supaUser.email || '',
              name: dbName || quickUser.name,
              role: dbRole || quickUser.role,
            });
          } catch {
            // Keep quick user on error
          }
        }, 0);
      }
    );

    // Then get current session
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (cancelled) return;
      if (!currentSession) {
        setLoading(false);
      }
      // onAuthStateChange will handle the session if it exists
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  };

  const signup = async (email: string, password: string, name: string, role: UserRole) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, role },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) return { error: error.message };
    return {};
  };

  const logout = async () => {
    lastUserIdRef.current = null;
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
