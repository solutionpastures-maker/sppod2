import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSeries, getSeriesById, getEpisodes, getEpisodeById } from '../services/seriesService';
import { Series, Episode } from '../types/models';

// Query keys
export const seriesKeys = {
  all: ['series'] as const,
  lists: () => [...seriesKeys.all, 'list'] as const,
  list: (filters: string) => [...seriesKeys.lists(), { filters }] as const,
  details: () => [...seriesKeys.all, 'detail'] as const,
  detail: (id: string) => [...seriesKeys.details(), id] as const,
  episodes: () => [...seriesKeys.all, 'episodes'] as const,
  episodeList: (seriesId?: string) => [...seriesKeys.episodes(), seriesId] as const,
  episode: (id: string) => [...seriesKeys.episodes(), 'detail', id] as const,
};

/**
 * Hook to fetch all series
 */
export function useSeries() {
  return useQuery({
    queryKey: seriesKeys.lists(),
    queryFn: getSeries,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  });
}

/**
 * Hook to fetch a single series by ID
 */
export function useSeriesById(id: string) {
  return useQuery({
    queryKey: seriesKeys.detail(id),
    queryFn: () => getSeriesById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Hook to fetch episodes (optionally filtered by seriesId)
 */
export function useEpisodes(seriesId?: string) {
  return useQuery({
    queryKey: seriesKeys.episodeList(seriesId),
    queryFn: () => getEpisodes(seriesId),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Hook to fetch a single episode by ID
 */
export function useEpisodeById(id: string) {
  return useQuery({
    queryKey: seriesKeys.episode(id),
    queryFn: () => getEpisodeById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Hook to invalidate series queries
 */
export function useInvalidateSeries() {
  const queryClient = useQueryClient();
  
  return {
    invalidateAll: () => queryClient.invalidateQueries({ queryKey: seriesKeys.all }),
    invalidateList: () => queryClient.invalidateQueries({ queryKey: seriesKeys.lists() }),
    invalidateDetail: (id: string) => queryClient.invalidateQueries({ queryKey: seriesKeys.detail(id) }),
    invalidateEpisodes: (seriesId?: string) => {
      if (seriesId) {
        queryClient.invalidateQueries({ queryKey: seriesKeys.episodeList(seriesId) });
      } else {
        queryClient.invalidateQueries({ queryKey: seriesKeys.episodes() });
      }
    },
  };
}

