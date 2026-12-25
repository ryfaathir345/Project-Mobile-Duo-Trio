import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { getStorageItem, getStorageJson, setStorageItem, setStorageJson } from '@/lib/storage';
import type { UserRole } from '@/types/marketplace';

export interface UserProfile {
  name: string;
  phone: string;
  avatarUri?: string;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  role: UserRole;
  isAdmin: boolean;
  profile: UserProfile;
  isLoading: boolean;
  isRoleSimulated: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (
    email: string,
    password: string,
    callsign?: string,
    role?: UserRole
  ) => Promise<{ error: Error | null; data?: any }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  setSimulatedRole: (role: UserRole) => Promise<void>;
}

const ROLE_OVERRIDE_KEY = 'simulated_role_override';
const PROFILE_STORAGE_PREFIX = 'user_profile_';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function extractBackendRole(user: User | null): UserRole | null {
  const metaRole =
    (user?.app_metadata as any)?.role ?? (user?.user_metadata as any)?.role;
  if (metaRole === 'admin') return 'admin';
  if (metaRole === 'customer' || metaRole === 'user' || metaRole === 'hero') {
    return 'customer';
  }
  return null;
}

function buildDefaultProfile(user: User | null): UserProfile {
  const meta = (user?.user_metadata ?? {}) as Record<string, any>;
  return {
    name: meta.callsign || meta.name || user?.email?.split('@')[0] || 'Pelanggan',
    phone: meta.phone || '081234567890',
    avatarUri: meta.avatar_uri || undefined,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [simulatedRole, setSimulatedRoleState] = useState<UserRole | null>(null);
  const [profile, setProfile] = useState<UserProfile>({ name: 'Pelanggan', phone: '' });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const hydrateUserExtras = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setProfile({ name: 'Pelanggan', phone: '' });
      setSimulatedRoleState(null);
      return;
    }

    const base = buildDefaultProfile(currentUser);
    const localProfile = await getStorageJson<Partial<UserProfile>>(
      `${PROFILE_STORAGE_PREFIX}${currentUser.id}`,
      {}
    );
    setProfile({
      name: localProfile.name ?? base.name,
      phone: localProfile.phone ?? base.phone,
      avatarUri: localProfile.avatarUri ?? base.avatarUri,
    });

    const backendRole = extractBackendRole(currentUser);
    if (backendRole === 'admin') {
      setSimulatedRoleState(null);
    } else {
      const override = await getStorageItem(`${ROLE_OVERRIDE_KEY}_${currentUser.id}`);
      if (override === 'admin' || override === 'customer') {
        setSimulatedRoleState(override);
      } else {
        setSimulatedRoleState(null);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data: { session: initialSession } }) => {
        if (!mounted) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        await hydrateUserExtras(initialSession?.user ?? null);
        if (mounted) setIsLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching initial session:', err);
        if (mounted) setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!mounted) return;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      void hydrateUserExtras(currentSession?.user ?? null);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [hydrateUserExtras]);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error };
      setSession(data.session);
      setUser(data.user);
      await hydrateUserExtras(data.user);
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  }, [hydrateUserExtras]);

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      callsign?: string,
      role: UserRole = 'customer'
    ) => {
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
          options: {
            data: {
              callsign: callsign?.trim() || 'Pelanggan Kafe',
              role,
            },
          },
        });
        if (error) return { error };
        return { error: null, data };
      } catch (err: any) {
        return { error: err };
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Error during signOut:', err);
    } finally {
      setSession(null);
      setUser(null);
      setSimulatedRoleState(null);
      setProfile({ name: 'Pelanggan', phone: '' });
    }
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      setProfile((prev) => {
        const next: UserProfile = {
          name: patch.name !== undefined ? patch.name : prev.name,
          phone: patch.phone !== undefined ? patch.phone : prev.phone,
          avatarUri: patch.avatarUri !== undefined ? patch.avatarUri : prev.avatarUri,
        };
        if (user?.id) {
          void setStorageJson(`${PROFILE_STORAGE_PREFIX}${user.id}`, next);
        }
        return next;
      });

      // Best-effort sinkronisasi ke Supabase Auth metadata
      if (user) {
        void supabase.auth
          .updateUser({
            data: {
              callsign: patch.name,
              phone: patch.phone,
              avatar_uri: patch.avatarUri,
            },
          })
          .catch(() => {});
      }
    },
    [user]
  );

  const setSimulatedRole = useCallback(
    async (nextRole: UserRole) => {
      if (!user) return;
      setSimulatedRoleState(nextRole);
      await setStorageItem(`${ROLE_OVERRIDE_KEY}_${user.id}`, nextRole);
    },
    [user]
  );

  const backendRole = extractBackendRole(user);
  const role: UserRole =
    backendRole === 'admin' ? 'admin' : simulatedRole ?? backendRole ?? 'customer';
  const isRoleSimulated = backendRole !== 'admin' && simulatedRole === 'admin';
  const isAdmin = role === 'admin';

  const value = useMemo<AuthContextType>(
    () => ({
      session,
      user,
      role,
      isAdmin,
      profile,
      isLoading,
      isRoleSimulated,
      signIn,
      signUp,
      signOut,
      updateProfile,
      setSimulatedRole,
    }),
    [
      session,
      user,
      role,
      isAdmin,
      profile,
      isLoading,
      isRoleSimulated,
      signIn,
      signUp,
      signOut,
      updateProfile,
      setSimulatedRole,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
