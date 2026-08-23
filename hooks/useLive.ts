import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getCurrentLiveService,
  getMyLiveQuestions,
  submitLiveQuestion,
} from '../services/liveService';

export const liveKeys = {
  all: ['live'] as const,
  current: () => [...liveKeys.all, 'current'] as const,
  questions: (serviceId: string) => [...liveKeys.all, 'questions', serviceId] as const,
};

export function useCurrentLiveService() {
  return useQuery({
    queryKey: liveKeys.current(),
    queryFn: getCurrentLiveService,
    staleTime: 10 * 1000,
    refetchInterval: 15 * 1000,
  });
}

export function useMyLiveQuestions(serviceId?: string) {
  return useQuery({
    queryKey: liveKeys.questions(serviceId || ''),
    queryFn: () => getMyLiveQuestions(serviceId!),
    enabled: Boolean(serviceId),
    staleTime: 8 * 1000,
    refetchInterval: 12 * 1000,
    retry: false,
  });
}

export function useSubmitLiveQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ text, isAnonymous }: { text: string; isAnonymous: boolean }) =>
      submitLiveQuestion(text, isAnonymous),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: liveKeys.all }),
  });
}
