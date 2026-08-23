import { supabase } from '../config/supabase';
import { memberApi } from './memberApi';

export type DevotionComment = {
  id: string;
  text: string;
  createdAt: Date;
  authorName: string;
};

export type DevotionPrayer = {
  id: string;
  text: string;
  createdAt: Date;
  authorName: string;
  isAnonymous: boolean;
};

export async function getDevotionComments(devotionalId: string): Promise<DevotionComment[]> {
  const { data, error } = await supabase
    .from('devotional_comments')
    .select('id, text, created_at, user_profiles:user_id (name)')
    .eq('devotional_id', devotionalId)
    .eq('status', 'visible')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map((row) => ({
    id: row.id,
    text: row.text,
    createdAt: new Date(row.created_at),
    authorName: (row.user_profiles as { name?: string } | null)?.name || 'Member',
  }));
}

export async function createDevotionComment(devotionalId: string, text: string): Promise<DevotionComment> {
  const row = await memberApi<{ id: string; text: string; createdAt: string; authorName: string }>(
    `/api/devotionals/${devotionalId}/comments`,
    { method: 'POST', body: JSON.stringify({ text }) }
  );
  return { ...row, createdAt: new Date(row.createdAt) };
}

export async function getDevotionPrayers(devotionalId: string): Promise<DevotionPrayer[]> {
  const { data, error } = await supabase
    .from('devotional_prayer_requests')
    .select('id, text, is_anonymous, created_at, user_profiles:user_id (name)')
    .eq('devotional_id', devotionalId)
    .eq('status', 'visible')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map((row) => ({
    id: row.id,
    text: row.text,
    createdAt: new Date(row.created_at),
    isAnonymous: Boolean(row.is_anonymous),
    authorName: row.is_anonymous
      ? 'Anonymous'
      : (row.user_profiles as { name?: string } | null)?.name || 'Member',
  }));
}

export async function createDevotionPrayer(
  devotionalId: string,
  text: string,
  isAnonymous: boolean
): Promise<DevotionPrayer> {
  const row = await memberApi<{
    id: string;
    text: string;
    createdAt: string;
    authorName: string;
    isAnonymous: boolean;
  }>(`/api/devotionals/${devotionalId}/prayer-requests`, {
    method: 'POST',
    body: JSON.stringify({ text, isAnonymous }),
  });
  return { ...row, createdAt: new Date(row.createdAt) };
}
