import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createDevotionComment,
  createDevotionPrayer,
  getDevotionComments,
  getDevotionPrayers,
} from '../services/devotionEngagementService';

export const devotionEngageKeys = {
  comments: (id: string) => ['devotion-comments', id] as const,
  prayers: (id: string) => ['devotion-prayers', id] as const,
};

export function useDevotionComments(devotionalId: string) {
  return useQuery({
    queryKey: devotionEngageKeys.comments(devotionalId),
    queryFn: () => getDevotionComments(devotionalId),
    enabled: Boolean(devotionalId),
    retry: false,
  });
}

export function useDevotionPrayers(devotionalId: string) {
  return useQuery({
    queryKey: devotionEngageKeys.prayers(devotionalId),
    queryFn: () => getDevotionPrayers(devotionalId),
    enabled: Boolean(devotionalId),
    retry: false,
  });
}

export function useCreateDevotionComment(devotionalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => createDevotionComment(devotionalId, text),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: devotionEngageKeys.comments(devotionalId) }),
  });
}

export function useCreateDevotionPrayer(devotionalId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ text, isAnonymous }: { text: string; isAnonymous: boolean }) =>
      createDevotionPrayer(devotionalId, text, isAnonymous),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: devotionEngageKeys.prayers(devotionalId) }),
  });
}
