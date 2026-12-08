import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, getSupabaseAuthStorageKey } from '@/integrations/supabase/client';
import {
  clearLocalDemoSession,
  getLocalDemoAccount,
  makeDemoUser,
  setLocalDemoSession,
} from '@/lib/demoSession';
import type { DemoAccount } from '@/lib/brand';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isDemo: boolean;
  signOut: () => Promise<void>;
  clearAuthData: () => void;
  enterDemoMode: (accountId: DemoAccount['id']) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  isDemo: false,
  signOut: async () => {},
  clearAuthData: () => {},
  enterDemoMode: () => {},
});

function applyDemoUser(
  setUser: (u: User | null) => void,
  setSession: (s: Session | null) => void,
  setIsDemo: (v: boolean) => void,
) {
  const account = getLocalDemoAccount();
  if (!account) {
    setIsDemo(false);
    return false;
  }
  setUser(makeDemoUser(account));
  setSession(null);
  setIsDemo(true);
  return true;
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);

  const enterDemoMode = useCallback((accountId: DemoAccount['id']) => {
    setLocalDemoSession(accountId);
    const account = getLocalDemoAccount();
    if (!account) {
      clearLocalDemoSession();
      return;
    }
    setUser(makeDemoUser(account));
    setSession(null);
    setIsDemo(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        console.log('Auth state change:', event, nextSession?.user?.id);
        if (nextSession?.user) {
          clearLocalDemoSession();
          setSession(nextSession);
          setUser(nextSession.user);
          setIsDemo(false);
        } else if (!applyDemoUser(setUser, setSession, setIsDemo)) {
          setSession(null);
          setUser(null);
        }
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session: current }, error }) => {
      if (error) {
        console.error('Auth session error:', error);
        if (!applyDemoUser(setUser, setSession, setIsDemo)) {
          setSession(null);
          setUser(null);
        }
        setLoading(false);
        return;
      }

      if (current?.user) {
        clearLocalDemoSession();
        setSession(current);
        setUser(current.user);
        setIsDemo(false);
      } else if (!applyDemoUser(setUser, setSession, setIsDemo)) {
        setSession(null);
        setUser(null);
      }
      setLoading(false);
    }).catch((error) => {
      console.error('Auth session error:', error);
      if (!applyDemoUser(setUser, setSession, setIsDemo)) {
        setSession(null);
        setUser(null);
      }
      setLoading(false);
    });

    const onDemoLogin = (e: Event) => {
      const detail = (e as CustomEvent<{ accountId: DemoAccount['id'] }>).detail;
      if (detail?.accountId) enterDemoMode(detail.accountId);
    };
    window.addEventListener('bunifu:demo-login', onDemoLogin);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('bunifu:demo-login', onDemoLogin);
    };
  }, [enterDemoMode]);

  const signOut = async () => {
    clearLocalDemoSession();
    setIsDemo(false);
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Sign out error:', error);
    }
    setSession(null);
    setUser(null);
  };

  const clearAuthData = () => {
    console.log('Clearing corrupted auth data...');
    clearLocalDemoSession();
    setIsDemo(false);
    setSession(null);
    setUser(null);
    localStorage.removeItem(getSupabaseAuthStorageKey());
    sessionStorage.clear();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isDemo, signOut, clearAuthData, enterDemoMode }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
