import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getLocalDownloads,
  getLocalDownload,
  downloadEpisode,
  deleteLocalDownload,
  DownloadProgress,
} from '../services/downloadsService';
import { Episode } from '../types/models';

export const downloadKeys = {
  all: ['downloads'] as const,
  lists: () => [...downloadKeys.all, 'list'] as const,
  episode: (episodeId: string) => [...downloadKeys.all, 'episode', episodeId] as const,
};

export function useDownloads() {
  return useQuery({
    queryKey: downloadKeys.lists(),
    queryFn: getLocalDownloads,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

export function useEpisodeDownload(episodeId: string) {
  return useQuery({
    queryKey: downloadKeys.episode(episodeId),
    queryFn: () => getLocalDownload(episodeId),
    enabled: !!episodeId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });
}

export function useDownloadEpisode() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      episode,
      quality = 'medium',
      onProgress,
    }: {
      episode: Episode;
      quality?: 'low' | 'medium' | 'high';
      onProgress?: (progress: DownloadProgress) => void;
    }) => downloadEpisode(episode, quality, onProgress),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: downloadKeys.all });
      queryClient.setQueryData(downloadKeys.episode(record.episodeId), record);
    },
  });
}

export function useRemoveDownload() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (episodeId: string) => deleteLocalDownload(episodeId),
    onSuccess: (_, episodeId) => {
      queryClient.invalidateQueries({ queryKey: downloadKeys.all });
      queryClient.setQueryData(downloadKeys.episode(episodeId), null);
    },
  });
}
