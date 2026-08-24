/**
 * Authentication service using Supabase Auth.
 * Existing church profiles without a password use requestPasswordSetup().
 */

import type { User } from '@supabase/supabase-js';
import { supabase, setCachedAuthUid } from '../config/supabase';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  avatar?: string;
  role?: 'user' | 'admin';
  prefs?: {
    notifications: boolean;
    downloadQuality: 'low' | 'medium' | 'high';
  };
  createdAt?: Date;
}

const WEB_API_URL = (process.env.EXPO_PUBLIC_WEB_API_URL || '').replace(/\/$/, '');

function authErrorMessage(message: string, code?: string): string {
  const value = (code || message).toLowerCase();
  if (value.includes('invalid login') || value.includes('invalid_credentials')) {
    return 'Incorrect email or password.';
  }
  if (value.includes('email not confirmed')) return 'Confirm your email before signing in.';
  if (value.includes('already registered')) {
    return 'An account with this email already exists. Sign in or create a password.';
  }
  if (value.includes('password')) return 'Password should be at least 8 characters.';
  if (value.includes('rate')) return 'Too many attempts. Please try again later.';
  if (value.includes('network')) return 'Network error. Please check your connection.';
  return message || 'An error occurred. Please try again.';
}

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(authErrorMessage(error.message, error.code));
  if (data.user) setCachedAuthUid(data.user.id);
  return data;
};

export const signUp = async (email: string, password: string, name: string) => {
  if (WEB_API_URL) {
    const check = await fetch(`${WEB_API_URL}/api/auth/register-check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim() }),
    });
    const checkBody = (await check.json().catch(() => ({}))) as {
      useSetup?: boolean;
      message?: string;
    };
    if (checkBody.useSetup) {
      throw new Error(
        checkBody.message || 'This email already has a church profile. Create a password instead of signing up.'
      );
    }
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: { name } },
  });
  if (error) throw new Error(authErrorMessage(error.message, error.code));
  if (!data.session) {
    throw new Error('Check your email to confirm your account, then sign in.');
  }
  if (data.user) setCachedAuthUid(data.user.id);
  return data;
};

export const signOut = async (): Promise<void> => {
  const { error } = await supabase.auth.signOut();
  setCachedAuthUid(null);
  if (error) throw new Error('Failed to sign out. Please try again.');
};

export const resetPassword = async (email: string): Promise<void> => {
  await requestPasswordSetup(email);
};

export const requestPasswordSetup = async (email: string): Promise<void> => {
  if (!WEB_API_URL) {
    const origin = process.env.EXPO_PUBLIC_SITE_URL || '';
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: origin ? `${origin.replace(/\/$/, '')}/auth/set-password` : undefined,
    });
    if (error) throw new Error(authErrorMessage(error.message, error.code));
    return;
  }

  const res = await fetch(`${WEB_API_URL}/api/auth/setup-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim() }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || 'Could not send setup email');
  }
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const byAuth = await supabase.from('user_profiles').select('*').eq('auth_user_id', uid).maybeSingle();
    if (byAuth.error) {
      console.error('Error getting user profile by auth_user_id:', byAuth.error.message);
    }
    const fallback = byAuth.data
      ? null
      : await supabase.from('user_profiles').select('*').eq('firebase_uid', uid).maybeSingle();
    if (fallback?.error) {
      console.error('Error getting user profile by firebase_uid:', fallback.error.message);
    }
    const data = byAuth.data ?? fallback?.data;
    if (!data) return null;

    return {
      uid: data.auth_user_id || data.firebase_uid || uid,
      name: data.name,
      email: data.email,
      avatar: data.avatar,
      role: data.role || 'user',
      prefs: data.prefs || {
        notifications: true,
        downloadQuality: 'medium',
      },
      createdAt: data.created_at ? new Date(data.created_at) : undefined,
    };
  } catch (error) {
    console.error('Error getting user profile:', error);
    return null;
  }
};

export const updateUserProfile = async (uid: string, updates: Partial<UserProfile>): Promise<void> => {
  const updateData: Record<string, unknown> = {};
  if (updates.name !== undefined) updateData.name = updates.name;
  if (updates.avatar !== undefined) updateData.avatar = updates.avatar;
  if (updates.prefs !== undefined) updateData.prefs = updates.prefs;

  const { error } = await supabase.from('user_profiles').update(updateData).eq('auth_user_id', uid);
  if (error) {
    const fallback = await supabase.from('user_profiles').update(updateData).eq('firebase_uid', uid);
    if (fallback.error) throw new Error('Failed to update profile. Please try again.');
  }

  if (updates.name) {
    await supabase.auth.updateUser({ data: { name: updates.name } });
  }
};

export const onAuthStateChange = (callback: (user: User | null) => void) => {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null;
    setCachedAuthUid(user?.id ?? null);
    callback(user);
  });
  return () => data.subscription.unsubscribe();
};

export const getCurrentUser = async (): Promise<User | null> => {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user ?? null;
  setCachedAuthUid(user?.id ?? null);
  return user;
};
