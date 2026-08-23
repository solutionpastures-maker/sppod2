import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAnnouncements, getAnnouncementById } from '../services/announcementsService';
import { Announcement } from '../types/models';

// Query keys
export const announcementKeys = {
  all: ['announcements'] as const,
  lists: () => [...announcementKeys.all, 'list'] as const,
  list: (filters: string) => [...announcementKeys.lists(), { filters }] as const,
  details: () => [...announcementKeys.all, 'detail'] as const,
  detail: (id: string) => [...announcementKeys.details(), id] as const,
};

/**
 * Hook to fetch all announcements
 */
export function useAnnouncements() {
  return useQuery({
    queryKey: announcementKeys.lists(),
    queryFn: getAnnouncements,
    staleTime: 2 * 60 * 1000, // 2 minutes (announcements change more frequently)
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: true, // Refetch when app comes to foreground
  });
}

/**
 * Hook to fetch a single announcement by ID
 */
export function useAnnouncementById(id: string) {
  return useQuery({
    queryKey: announcementKeys.detail(id),
    queryFn: () => getAnnouncementById(id),
    enabled: !!id,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to invalidate announcement queries
 */
export function useInvalidateAnnouncements() {
  const queryClient = useQueryClient();
  
  return {
    invalidateAll: () => queryClient.invalidateQueries({ queryKey: announcementKeys.all }),
    invalidateList: () => queryClient.invalidateQueries({ queryKey: announcementKeys.lists() }),
    invalidateDetail: (id: string) => queryClient.invalidateQueries({ queryKey: announcementKeys.detail(id) }),
  };
}

