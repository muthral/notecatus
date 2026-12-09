// src/contexts/AuthContext.tsx
// Satu sumber kebenaran untuk sesi + status premium. Sebelumnya setiap komponen yang
// memanggil useAuth() membuat langganan Supabase dan query profil sendiri-sendiri.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import * as authService from '@/services/auth';
import { supabase } from '@/lib/supabase';
import type { User } from '@/types';

interface AuthValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (p: authService.SignUpParams) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  /** Dibuka dari mana saja: openAuth('pesan opsional') */
  openAuth: (message?: string) => void;
  authRequest: { open: boolean; message?: string };
  closeAuth: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

async function buildUser(session: Session): Promise<User> {
  const { data: profile } = await supabase.from('profiles').select('is_premium').eq('id', session.user.id).maybeSingle();
  return {
    id: session.user.id,
    email: session.user.email ?? '',
    full_name: session.user.user_metadata?.full_name ?? '',
    avatar_url: session.user.user_metadata?.avatar_url ?? '',
    is_premium: profile?.is_premium ?? false,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authRequest, setAuthRequest] = useState<{ open: boolean; message?: string }>({ open: false });
  const lastId = useRef<string | null>(null);

  const apply = useCallback(async (session: Session | null) => {
    if (!session?.user) {
      lastId.current = null;
      setUser(null);
      return;
    }
    // Hindari query ganda untuk event token refresh pada user yang sama.
    if (lastId.current === session.user.id) return;
    lastId.current = session.user.id;
    try {
      setUser(await buildUser(session));
    } catch {
      lastId.current = null;
    }
  }, []);

  useEffect(() => {
    let alive = true;
    authService
      .getSession()
      .then(async (s) => { if (alive) await apply(s); })
      .catch(() => {})
      .finally(() => alive && setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((_evt, session) => {
      // Jangan await Supabase di dalam callback ini (bisa deadlock) — jadwalkan di luar.
      setTimeout(() => alive && apply(session), 0);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [apply]);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      lastId.current = null;
      await apply(data.session);
    }
  }, [apply]);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      loading,
      signIn: async (e, p) => { await authService.signIn(e, p); },
      signUp: async (p) => { await authService.signUp(p); },
      signInWithGoogle: async () => { await authService.signInWithGoogle(); },
      signOut: async () => { await authService.signOut(); setUser(null); lastId.current = null; },
      refreshProfile,
      openAuth: (message) => setAuthRequest({ open: true, message }),
      authRequest,
      closeAuth: () => setAuthRequest({ open: false }),
    }),
    [user, loading, authRequest, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}
