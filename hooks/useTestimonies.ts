import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createTestimony,
  createTestimonyComment,
  getTestimonies,
  getTestimonyById,
  getTestimonyComments,
} from '../services/testimoniesService';

export const testimonyKeys = {
  all: ['testimonies'] as const,
  list: () => [...testimonyKeys.all, 'list'] as const,
  detail: (id: string) => [...testimonyKeys.all, 'detail', id] as const,
  comments: (id: string) => [...testimonyKeys.all, 'comments', id] as const,
};

export function useTestimonies() {
  return useQuery({
    queryKey: testimonyKeys.list(),
    queryFn: getTestimonies,
    staleTime: 2 * 60 * 1000,
    retry: false,
  });
}

export function useTestimonyById(id: string) {
  return useQuery({
    queryKey: testimonyKeys.detail(id),
    queryFn: () => getTestimonyById(id),
    enabled: Boolean(id),
  });
}

export function useTestimonyComments(id: string) {
  return useQuery({
    queryKey: testimonyKeys.comments(id),
    queryFn: () => getTestimonyComments(id),
    enabled: Boolean(id),
  });
}

export function useCreateTestimony() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ story, isAnonymous }: { story: string; isAnonymous?: boolean }) =>
      createTestimony(story, isAnonymous),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: testimonyKeys.all }),
  });
}

export function useCreateTestimonyComment(testimonyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => createTestimonyComment(testimonyId, text),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: testimonyKeys.comments(testimonyId) }),
  });
}
