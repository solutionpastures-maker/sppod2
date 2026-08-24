/**
 * Authentication Context for managing user authentication state
 */

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  onAuthStateChange,
  getCurrentUser,
  getUserProfile,
  UserProfile,
} from '../services/authService';
import { setCachedAuthUid } from '../config/supabase';

interface AuthContextType {
  user: (User & { uid: string }) | null;
  userProfile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function withUid(user: User | null): (User & { uid: string }) | null {
  if (!user) return null;
  return Object.assign(user, { uid: user.id });
}

function fallbackProfile(user: User): UserProfile {
  const meta = user.user_metadata as { name?: string } | undefined;
  return {
    uid: user.id,
    name: meta?.name || user.email?.split('@')[0] || 'Member',
    email: user.email || '',
    role: 'user',
    prefs: {
      notifications: true,
      downloadQuality: 'medium',
    },
  };
}

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<(User & { uid: string }) | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserProfile = async (nextUser: User) => {
    try {
      let profile = await getUserProfile(nextUser.id);
      for (let attempt = 0; !profile && attempt < 4; attempt += 1) {
        await delay(350);
        profile = await getUserProfile(nextUser.id);
      }
      setUserProfile(profile ?? fallbackProfile(nextUser));
    } catch (error) {
      console.error('Error loading user profile:', error);
      setUserProfile(fallbackProfile(nextUser));
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await loadUserProfile(user);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const applyUser = (nextUser: User | null) => {
      if (cancelled) return;
      const mapped = withUid(nextUser);
      setUser(mapped);
      setCachedAuthUid(nextUser?.id ?? null);
      setLoading(false);

      if (nextUser) {
        setTimeout(() => {
          if (!cancelled) void loadUserProfile(nextUser);
        }, 0);
      } else {
        setUserProfile(null);
      }
    };

    const unsubscribe = onAuthStateChange(applyUser);

    getCurrentUser()
      .then((currentUser) => {
        if (cancelled) return;
        if (currentUser) applyUser(currentUser);
        else setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const value: AuthContextType = {
    user,
    userProfile,
    loading,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
