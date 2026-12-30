import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchOrCreateOwnProfile, supabase } from '../services/supabase';
import type { UserProfile } from '../types';

interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
}

interface AuthResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  profileError: string | null;
  /** True when a signed-in client has is_active === false (paused/suspended) */
  isPaused: boolean;
  /** True only for authenticated users with role === 'coach' or 'admin' */
  canAccessCoachDashboard: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (params: SignUpParams) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadUserProfile = useCallback(async (authUser: User | null) => {
    if (!authUser) {
      setProfile(null);
      setProfileError(null);
      return;
    }

    try {
      setProfileError(null);
      const loaded = await fetchOrCreateOwnProfile(authUser);
      setProfile(loaded);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err && 'message' in err
          ? String((err as { message: unknown }).message)
          : 'Failed to load profile';
      setProfileError(msg);
      setProfile({
        id: authUser.id,
        email: authUser.email || '',
        full_name:
          typeof authUser.user_metadata?.full_name === 'string'
            ? authUser.user_metadata.full_name
            : null,
        role: 'client',
        is_active: true,
        coach_id: null,
        created_at: new Date().toISOString(),
      });
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        await loadUserProfile(data.session?.user ?? null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      void loadUserProfile(nextSession?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { error: error.message };
    return { error: null };
  }, []);

  const signUp = useCallback(
    async ({ email, password, fullName }: SignUpParams): Promise<AuthResult> => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });
      if (error) return { error: error.message };
      if (data.user && !data.session) {
        return { error: null, needsEmailConfirmation: true };
      }
      return { error: null, needsEmailConfirmation: false };
    },
    []
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadUserProfile(user);
  }, [loadUserProfile, user]);

  const isPaused = Boolean(profile && profile.role === 'client' && profile.is_active === false);
  const canAccessCoachDashboard = Boolean(
    profile && (profile.role === 'coach' || profile.role === 'admin')
  );

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        profileError,
        isPaused,
        canAccessCoachDashboard,
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
