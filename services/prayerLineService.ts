/**
 * Prayer Line service — config, requests, and community comments via Supabase
 */

import { supabase, getAuthUid, getCurrentProfileId } from '../config/supabase';
import {
  PrayerLineConfig,
  PrayerRequest,
  PrayerLineComment,
} from '../types/models';
import {
  schedulePrayerLineNotifications,
  cancelPrayerLineNotifications,
} from './notificationService';

const mapConfig = (item: Record<string, unknown>): PrayerLineConfig => ({
  id: item.id as string,
  title: item.title as string,
  description: (item.description as string) || undefined,
  googleMeetUrl: item.google_meet_url as string,
  sessionStartsAt: new Date(item.session_starts_at as string),
  designImageUrl: (item.design_image_url as string) || undefined,
  isActive: Boolean(item.is_active),
  updatedAt: new Date(item.updated_at as string),
});

const mapRequest = (item: Record<string, unknown>): PrayerRequest => ({
  id: item.id as string,
  userId: (item.user_id as string) || undefined,
  firebaseUid: item.firebase_uid as string,
  text: item.text as string,
  isAnonymous: Boolean(item.is_anonymous),
  isPublic: item.is_public !== false,
  status: item.status as PrayerRequest['status'],
  createdAt: new Date(item.created_at as string),
  userProfile: item.user_profiles
    ? {
        id: (item.user_profiles as { id: string }).id,
        name: (item.user_profiles as { name?: string }).name || 'Anonymous',
        avatar: (item.user_profiles as { avatar?: string }).avatar,
      }
    : null,
});

const mapComment = (item: Record<string, unknown>): PrayerLineComment => ({
  id: item.id as string,
  userId: (item.user_id as string) || undefined,
  firebaseUid: item.firebase_uid as string,
  text: item.text as string,
  status: item.status as PrayerLineComment['status'],
  createdAt: new Date(item.created_at as string),
  userProfile: item.user_profiles
    ? {
        id: (item.user_profiles as { id: string }).id,
        name: (item.user_profiles as { name?: string }).name || 'Anonymous',
        avatar: (item.user_profiles as { avatar?: string }).avatar,
      }
    : null,
});

export const getPrayerLineConfig = async (): Promise<PrayerLineConfig | null> => {
  const { data, error } = await supabase
    .from('prayer_line_config')
    .select('*')
    .eq('is_active', true)
    .order('session_starts_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Error fetching prayer line config:', error);
    throw error;
  }

  if (!data) return null;

  const config = mapConfig(data);
  await schedulePrayerLineNotifications(config);
  return config;
};

export const getPrayerRequests = async (): Promise<PrayerRequest[]> => {
  const { data, error } = await supabase
    .from('prayer_requests')
    .select(`
      *,
      user_profiles:user_id (
        id,
        name,
        avatar
      )
    `)
    .eq('status', 'visible')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    console.error('Error fetching prayer requests:', error);
    throw error;
  }

  return (data || []).map((item) => mapRequest(item as Record<string, unknown>));
};

export const getPrayerLineComments = async (): Promise<PrayerLineComment[]> => {
  const { data, error } = await supabase
    .from('prayer_line_comments')
    .select(`
      *,
      user_profiles:user_id (
        id,
        name,
        avatar
      )
    `)
    .eq('status', 'visible')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    console.error('Error fetching prayer line comments:', error);
    throw error;
  }

  return (data || []).map((item) => mapComment(item as Record<string, unknown>));
};

export const createPrayerRequest = async (
  text: string,
  isAnonymous = false,
  isPublic = true
): Promise<PrayerRequest> => {
  const profileId = await getCurrentProfileId();
  const authUid = getAuthUid();
  if (!authUid || !profileId) {
    throw new Error('You must be logged in to submit a prayer request');
  }

  const { data, error } = await supabase
    .from('prayer_requests')
    .insert({
      user_id: profileId,
      firebase_uid: authUid,
      text: text.trim(),
      is_anonymous: isAnonymous,
      is_public: isPublic,
      status: 'visible',
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating prayer request:', error);
    throw error;
  }

  return mapRequest(data as Record<string, unknown>);
};

export const createPrayerLineComment = async (text: string): Promise<PrayerLineComment> => {
  const profileId = await getCurrentProfileId();
  const authUid = getAuthUid();
  if (!authUid || !profileId) {
    throw new Error('You must be logged in to comment');
  }

  const { data, error } = await supabase
    .from('prayer_line_comments')
    .insert({
      user_id: profileId,
      firebase_uid: authUid,
      text: text.trim(),
      status: 'visible',
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating prayer line comment:', error);
    throw error;
  }

  return mapComment(data as Record<string, unknown>);
};

export const subscribePrayerLineConfig = (
  onConfigChange: (config: PrayerLineConfig | null) => void
) => {
  const channel = supabase
    .channel('prayer_line_config_changes')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'prayer_line_config' },
      async () => {
        try {
          const config = await getPrayerLineConfig();
          onConfigChange(config);
        } catch (e) {
          console.error('Prayer line realtime refresh failed:', e);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

export { cancelPrayerLineNotifications };
