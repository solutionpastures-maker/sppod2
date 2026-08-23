import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getDevotionals, getDevotionalById } from '../services/devotionalsService';
import { Devotional } from '../services/devotionalsService';

// Query keys
export const devotionalKeys = {
  all: ['devotionals'] as const,
  lists: () => [...devotionalKeys.all, 'list'] as const,
  list: (filters: string) => [...devotionalKeys.lists(), { filters }] as const,
  details: () => [...devotionalKeys.all, 'detail'] as const,
  detail: (id: string) => [...devotionalKeys.details(), id] as const,
};

/**
 * Hook to fetch all devotionals
 */
export function useDevotionals() {
  return useQuery({
    queryKey: devotionalKeys.lists(),
    queryFn: getDevotionals,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Hook to fetch a single devotional by ID
 */
export function useDevotionalById(id: string) {
  return useQuery({
    queryKey: devotionalKeys.detail(id),
    queryFn: () => getDevotionalById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
}

/**
 * Hook to invalidate devotional queries
 */
export function useInvalidateDevotionals() {
  const queryClient = useQueryClient();
  
  return {
    invalidateAll: () => queryClient.invalidateQueries({ queryKey: devotionalKeys.all }),
    invalidateList: () => queryClient.invalidateQueries({ queryKey: devotionalKeys.lists() }),
    invalidateDetail: (id: string) => queryClient.invalidateQueries({ queryKey: devotionalKeys.detail(id) }),
  };
}

