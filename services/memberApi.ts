import { supabase } from '../config/supabase';

const API_URL = (process.env.EXPO_PUBLIC_WEB_API_URL || '').replace(/\/$/, '');

export function getWebApiUrl() {
  return API_URL;
}

export async function memberApi<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_URL) {
    throw new Error('Set EXPO_PUBLIC_WEB_API_URL to the website origin (e.g. https://fgcsp.org)');
  }
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || 'Request failed');
  }
  return res.json();
}
