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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<(User & { uid: string }) | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserProfile = async (uid: string) => {
    try {
      const profile = await getUserProfile(uid);
      setUserProfile(profile);
    } catch (error) {
      console.error('Error loading user profile:', error);
      setUserProfile(null);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await loadUserProfile(user.id);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChange(async (nextUser) => {
      const mapped = withUid(nextUser);
      setUser(mapped);
      setCachedAuthUid(nextUser?.id ?? null);

      if (nextUser) {
        await loadUserProfile(nextUser.id);
      } else {
        setUserProfile(null);
      }

      setLoading(false);
    });

    getCurrentUser().then((currentUser) => {
      if (currentUser) {
        setUser(withUid(currentUser));
        setCachedAuthUid(currentUser.id);
        loadUserProfile(currentUser.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    return unsubscribe;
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
