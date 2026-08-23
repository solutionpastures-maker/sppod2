import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getPlaybackHistory, 
  getEpisodeHistory,
  savePlaybackPosition,
  clearHistory 
} from '../services/playbackHistoryService';
import { PlaybackHistory } from '../services/playbackHistoryService';

// Query keys
export const playbackHistoryKeys = {
  all: ['playbackHistory'] as const,
  lists: () => [...playbackHistoryKeys.all, 'list'] as const,
  episode: (episodeId: string) => [...playbackHistoryKeys.all, 'episode', episodeId] as const,
};

/**
 * Hook to fetch all playback history
 */
export function usePlaybackHistory() {
  return useQuery({
    queryKey: playbackHistoryKeys.lists(),
    queryFn: () => getPlaybackHistory(),
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to fetch playback history for a specific episode
 */
export function useEpisodeHistory(episodeId: string) {
  return useQuery({
    queryKey: playbackHistoryKeys.episode(episodeId),
    queryFn: () => getEpisodeHistory(episodeId),
    enabled: !!episodeId,
    staleTime: 30 * 1000, // 30 seconds (playback position changes frequently)
    gcTime: 2 * 60 * 1000,
  });
}

/**
 * Hook to save playback position
 */
export function useSavePlaybackPosition() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ episodeId, position, duration }: { episodeId: string; position: number; duration: number }) =>
      savePlaybackPosition(episodeId, position, duration),
    onSuccess: (_, variables) => {
      // Invalidate both the list and specific episode
      queryClient.invalidateQueries({ queryKey: playbackHistoryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: playbackHistoryKeys.episode(variables.episodeId) });
    },
  });
}

/**
 * Hook to clear playback history
 */
export function useClearPlaybackHistory() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: clearHistory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: playbackHistoryKeys.all });
    },
  });
}

