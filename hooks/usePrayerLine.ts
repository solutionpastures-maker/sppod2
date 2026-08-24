import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getPrayerLineConfig,
  getPrayerRequests,
  getPrayerLineComments,
  createPrayerRequest,
  createPrayerLineComment,
} from '../services/prayerLineService';

export const prayerLineKeys = {
  all: ['prayerLine'] as const,
  config: () => [...prayerLineKeys.all, 'config'] as const,
  requests: () => [...prayerLineKeys.all, 'requests'] as const,
  comments: () => [...prayerLineKeys.all, 'comments'] as const,
};

export function usePrayerLineConfig() {
  return useQuery({
    queryKey: prayerLineKeys.config(),
    queryFn: getPrayerLineConfig,
    staleTime: 2 * 60 * 1000,
    refetchInterval: 60 * 1000,
    retry: false,
  });
}

export function usePrayerRequests() {
  return useQuery({
    queryKey: prayerLineKeys.requests(),
    queryFn: getPrayerRequests,
    staleTime: 1 * 60 * 1000,
    retry: false,
  });
}

export function usePrayerLineComments() {
  return useQuery({
    queryKey: prayerLineKeys.comments(),
    queryFn: getPrayerLineComments,
    staleTime: 1 * 60 * 1000,
    retry: false,
  });
}

export function useCreatePrayerRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      text,
      isAnonymous,
      isPublic,
    }: {
      text: string;
      isAnonymous?: boolean;
      isPublic?: boolean;
    }) => createPrayerRequest(text, isAnonymous, isPublic),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: prayerLineKeys.requests() });
    },
  });
}

export function useCreatePrayerLineComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => createPrayerLineComment(text),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: prayerLineKeys.comments() });
    },
  });
}
