import AsyncStorage from '@react-native-async-storage/async-storage';
import { updatePlaybackHistory } from './playbackHistoryService';
import { getAuthUidAsync } from '../config/supabase';

const PLAYBACK_POSITION_KEY = '@playback_position';
const SYNC_THROTTLE_MS = 15_000;
let lastSyncTime = 0;

export interface PlaybackPosition {
  episodeId: string;
  trackIndex: number;
  position: number;
  timestamp: number;
}

/**
 * Save playback position locally (AsyncStorage) and sync to Supabase.
 * Supabase sync is throttled to avoid excessive writes.
 */
export const savePlaybackPosition = async (
  episodeId: string,
  trackIndex: number,
  position: number
): Promise<void> => {
  try {
    const playbackData: PlaybackPosition = {
      episodeId,
      trackIndex,
      position,
      timestamp: Date.now(),
    };
    await AsyncStorage.setItem(PLAYBACK_POSITION_KEY, JSON.stringify(playbackData));

    const now = Date.now();
    if ((await getAuthUidAsync()) && now - lastSyncTime > SYNC_THROTTLE_MS) {
      lastSyncTime = now;
      updatePlaybackHistory(episodeId, Math.floor(position), 0).catch(() => {});
    }
  } catch (error) {
    console.error('Error saving playback position:', error);
  }
};

/**
 * Force-sync current position to Supabase (call on pause/stop/unmount).
 */
export const flushPlaybackPosition = async (
  episodeId: string,
  position: number,
  duration: number
): Promise<void> => {
  if (!(await getAuthUidAsync())) return;
  try {
    const completed = duration > 0 && position >= duration * 0.95;
    await updatePlaybackHistory(episodeId, Math.floor(position), Math.floor(duration), completed);
    lastSyncTime = Date.now();
  } catch (error) {
    console.error('Error flushing playback position to Supabase:', error);
  }
};

export const getPlaybackPosition = async (
  episodeId: string
): Promise<PlaybackPosition | null> => {
  try {
    const data = await AsyncStorage.getItem(PLAYBACK_POSITION_KEY);
    if (!data) return null;

    const playbackData: PlaybackPosition = JSON.parse(data);

    const maxAge = 24 * 60 * 60 * 1000;
    const age = Date.now() - playbackData.timestamp;

    if (playbackData.episodeId === episodeId && age < maxAge) {
      return playbackData;
    }

    return null;
  } catch (error) {
    console.error('Error getting playback position:', error);
    return null;
  }
};

export const clearPlaybackPosition = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(PLAYBACK_POSITION_KEY);
  } catch (error) {
    console.error('Error clearing playback position:', error);
  }
};

