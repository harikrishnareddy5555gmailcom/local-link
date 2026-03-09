import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User, Session } from '@supabase/supabase-js';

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

function parseRole(raw: unknown): UserRole {
  if (typeof raw === 'string' && VALID_ROLES.includes(raw as UserRole)) return raw as UserRole;
  return 'customer';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const lastUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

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
        
        if (lastUserIdRef.current === supaUser.id && user) {
          setLoading(false);
          return;
        }

        lastUserIdRef.current = supaUser.id;

        // Fetch role and profile from DB immediately (no setTimeout)
        try {
          const [roleRes, profileRes] = await Promise.all([
            supabase.from('user_roles').select('role').eq('user_id', supaUser.id).limit(1).single(),
            supabase.from('profiles').select('full_name, phone, is_approved').eq('user_id', supaUser.id).single(),
          ]);
          
          if (cancelled) return;
          
          const meta = supaUser.user_metadata || {};
          const dbRole = parseRole(roleRes.data?.role);
          const dbName = profileRes.data?.full_name || meta.full_name || supaUser.email?.split('@')[0] || '';
          const isApproved = profileRes.data?.is_approved ?? true;
          
          // If user is not approved, sign them out
          if (!isApproved && (dbRole === 'business_owner' || dbRole === 'delivery_agent')) {
            await supabase.auth.signOut();
            setUser(null);
            setSession(null);
            lastUserIdRef.current = null;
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
          // Fallback to metadata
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
      }
    );

    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (cancelled) return;
      if (!currentSession) {
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    // Pre-check approval status before sign-in to avoid auth state flash
    // First, check if the user exists and their approval status using the email
    const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) return { error: signInError.message };
    
    // Check approval status immediately
    if (authData.user) {
      const [profileRes, roleRes] = await Promise.all([
        supabase.from('profiles').select('is_approved').eq('user_id', authData.user.id).single(),
        supabase.from('user_roles').select('role').eq('user_id', authData.user.id).single(),
      ]);
      
      const role = roleRes.data?.role;
      const isApproved = profileRes.data?.is_approved ?? true;
      
      if ((role === 'business_owner' || role === 'delivery_agent') && !isApproved) {
        // Sign out immediately before auth state change propagates
        await supabase.auth.signOut();
        return { error: 'pending admin approval' };
      }
    }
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
