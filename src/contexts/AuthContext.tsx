import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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

// Quick user from metadata (no DB call)
function quickAuthUser(supaUser: User): AuthUser {
  const meta = supaUser.user_metadata || {};
  return {
    id: supaUser.id,
    email: supaUser.email || '',
    name: meta.full_name || supaUser.email?.split('@')[0] || '',
    role: (meta.role as UserRole) || 'customer',
  };
}

// Full user with DB role (more accurate, but async)
async function fullAuthUser(supaUser: User): Promise<AuthUser> {
  const quick = quickAuthUser(supaUser);
  try {
    const [roleRes, profileRes] = await Promise.all([
      supabase.from('user_roles').select('role').eq('user_id', supaUser.id).limit(1).single(),
      supabase.from('profiles').select('full_name').eq('user_id', supaUser.id).single(),
    ]);
    return {
      ...quick,
      role: (roleRes.data?.role as UserRole) || quick.role,
      name: profileRes.data?.full_name || quick.name,
    };
  } catch {
    return quick;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const handleSession = useCallback(async (newSession: Session | null) => {
    setSession(newSession);
    if (newSession?.user) {
      // Set quick user immediately so UI unblocks
      const quick = quickAuthUser(newSession.user);
      setUser(quick);
      setLoading(false);
      // Then enhance with DB data
      const full = await fullAuthUser(newSession.user);
      setUser(full);
    } else {
      setUser(null);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // IMPORTANT: Set up listener BEFORE checking session
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        await handleSession(session);
      }
    );

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      await handleSession(session);
    });

    return () => subscription.unsubscribe();
  }, [handleSession]);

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
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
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
