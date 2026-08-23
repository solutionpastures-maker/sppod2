import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getComments, 
  createComment, 
  updateComment, 
  deleteComment,
  likeComment,
  unlikeComment 
} from '../services/commentsService';
import { Comment } from '../types/models';

// Query keys
export const commentKeys = {
  all: ['comments'] as const,
  lists: () => [...commentKeys.all, 'list'] as const,
  list: (episodeId: string) => [...commentKeys.lists(), episodeId] as const,
};

/**
 * Hook to fetch comments for an episode
 */
export function useComments(episodeId: string) {
  return useQuery({
    queryKey: commentKeys.list(episodeId),
    queryFn: () => getComments(episodeId),
    enabled: !!episodeId,
    staleTime: 1 * 60 * 1000, // 1 minute (comments change frequently)
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

/**
 * Hook to create a comment
 */
export function useCreateComment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ episodeId, text, parentId }: { episodeId: string; text: string; parentId?: string }) =>
      createComment(episodeId, text, parentId),
    onSuccess: (_, variables) => {
      // Invalidate comments for this episode
      queryClient.invalidateQueries({ queryKey: commentKeys.list(variables.episodeId) });
    },
  });
}

/**
 * Hook to update a comment
 */
export function useUpdateComment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, text }: { id: string; text: string }) => updateComment(id, text),
    onSuccess: (data) => {
      // Invalidate comments for the episode
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
}

/**
 * Hook to delete a comment
 */
export function useDeleteComment() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: deleteComment,
    onSuccess: () => {
      // Invalidate all comments
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
}

/**
 * Hook to like/unlike a comment
 */
export function useToggleCommentLike() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ commentId, isLiked }: { commentId: string; isLiked: boolean }) =>
      isLiked ? unlikeComment(commentId) : likeComment(commentId),
    onSuccess: () => {
      // Invalidate all comments to refresh like counts
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
}

