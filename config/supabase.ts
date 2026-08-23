/**
 * Supabase client for React Native.
 * Auth is Supabase Auth (persisted). RLS uses auth.uid() / current_profile_id().
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    'Supabase configuration missing! Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  }
);

let cachedAuthUid: string | null = null;

export function setCachedAuthUid(uid: string | null) {
  cachedAuthUid = uid;
}

export function getAuthUid(): string | null {
  return cachedAuthUid;
}

/** @deprecated Use getAuthUid */
export const getFirebaseUid = getAuthUid;

export async function getAuthUidAsync(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  cachedAuthUid = data.session?.user.id ?? null;
  return cachedAuthUid;
}

export async function getCurrentProfileId(): Promise<string | null> {
  const uid = await getAuthUidAsync();
  if (!uid) return null;
  const byAuth = await supabase.from('user_profiles').select('id').eq('auth_user_id', uid).maybeSingle();
  if (byAuth.data?.id) return byAuth.data.id;
  const byLegacy = await supabase.from('user_profiles').select('id').eq('firebase_uid', uid).maybeSingle();
  return byLegacy.data?.id ?? null;
}

export const setFirebaseUidHeader = (_uid: string) => {
  // RLS now uses the Supabase JWT. Header is unused.
};

export const clearFirebaseUidHeader = () => {
  // no-op
};
