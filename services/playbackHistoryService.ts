/**
 * Playback History service using Supabase
 * Tracks user's listening progress for "Continue Listening" feature
 */

import { supabase, getAuthUid, getCurrentProfileId } from '../config/supabase';

export interface PlaybackHistory {
  id: string;
  episodeId: string;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
  lastPlayedAt: Date;
}

/**
 * Get playback history for current user
 */
export const getPlaybackHistory = async (limit: number = 10): Promise<PlaybackHistory[]> => {
  try {
    const profileId = await getCurrentProfileId();
    if (!profileId) {
      return []; // Guest mode - no history
    }

    const { data, error } = await supabase
      .from('playback_history')
      .select('*')
      .eq('user_id', profileId)
      .order('last_played_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching playback history:', error);
      return [];
    }

    return (data || []).map((item: any) => ({
      id: item.id,
      episodeId: item.episode_id,
      positionSeconds: item.position_seconds || 0,
      durationSeconds: item.duration_seconds || 0,
      completed: item.completed || false,
      lastPlayedAt: new Date(item.last_played_at),
    }));
  } catch (error) {
    console.error('Error in getPlaybackHistory:', error);
    return [];
  }
};

/**
 * Get playback history for a specific episode
 */
export const getEpisodePlaybackHistory = async (episodeId: string): Promise<PlaybackHistory | null> => {
  try {
    const profileId = await getCurrentProfileId();
    if (!profileId) {
      return null;
    }

    const { data, error } = await supabase
      .from('playback_history')
      .select('*')
      .eq('user_id', profileId)
      .eq('episode_id', episodeId)
      .maybeSingle();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      console.error('Error fetching episode playback history:', error);
      return null;
    }

    if (!data) return null;

    return {
      id: data.id,
      episodeId: data.episode_id,
      positionSeconds: data.position_seconds || 0,
      durationSeconds: data.duration_seconds || 0,
      completed: data.completed || false,
      lastPlayedAt: new Date(data.last_played_at),
    };
  } catch (error) {
    console.error('Error in getEpisodePlaybackHistory:', error);
    return null;
  }
};

/**
 * Update or create playback history for an episode
 */
export const updatePlaybackHistory = async (
  episodeId: string,
  positionSeconds: number,
  durationSeconds: number,
  completed: boolean = false
): Promise<void> => {
  try {
    const profileId = await getCurrentProfileId();
    const authUid = getAuthUid();
    if (!authUid || !profileId) {
      return; // Guest mode - don't save history
    }

    const existing = await getEpisodePlaybackHistory(episodeId);

    if (existing) {
      const { error } = await supabase
        .from('playback_history')
        .update({
          position_seconds: positionSeconds,
          duration_seconds: durationSeconds,
          completed: completed,
          last_played_at: new Date().toISOString(),
        })
        .eq('id', existing.id);

      if (error) {
        console.error('Error updating playback history:', error);
      }
    } else {
      const { error } = await supabase
        .from('playback_history')
        .insert({
          user_id: profileId,
          firebase_uid: authUid,
          episode_id: episodeId,
          position_seconds: positionSeconds,
          duration_seconds: durationSeconds,
          completed: completed,
        });

      if (error) {
        console.error('Error creating playback history:', error);
      }
    }
  } catch (error) {
    console.error('Error in updatePlaybackHistory:', error);
  }
};

/**
 * Mark episode as completed
 */
export const markEpisodeCompleted = async (episodeId: string): Promise<void> => {
  try {
    const firebaseUid = getAuthUid();
    if (!firebaseUid) {
      return;
    }

    const existing = await getEpisodePlaybackHistory(episodeId);
    if (existing) {
      await updatePlaybackHistory(
        episodeId,
        existing.durationSeconds,
        existing.durationSeconds,
        true
      );
    }
  } catch (error) {
    console.error('Error marking episode as completed:', error);
  }
};

/**
 * Alias for getEpisodePlaybackHistory (for hook compatibility)
 */
export const getEpisodeHistory = getEpisodePlaybackHistory;

/**
 * Alias for updatePlaybackHistory (for hook compatibility)
 */
export const savePlaybackPosition = async (
  episodeId: string,
  position: number,
  duration: number
): Promise<void> => {
  const completed = position >= duration * 0.95; // 95% = completed
  await updatePlaybackHistory(episodeId, position, duration, completed);
};

/**
 * Clear all playback history for current user
 */
export const clearHistory = async (): Promise<void> => {
  try {
    const profileId = await getCurrentProfileId();
    if (!profileId) {
      return;
    }

    const { error } = await supabase
      .from('playback_history')
      .delete()
      .eq('user_id', profileId);

    if (error) {
      console.error('Error clearing playback history:', error);
    }
  } catch (error) {
    console.error('Error in clearHistory:', error);
  }
};


