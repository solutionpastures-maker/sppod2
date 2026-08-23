/**
 * Comments service using Supabase
 * Handles comments on episodes with threading support
 */

import { supabase, getAuthUid, getCurrentProfileId } from '../config/supabase';
import { Comment } from '../types/models';

async function requireProfileId(): Promise<{ profileId: string; authUid: string }> {
  const profileId = await getCurrentProfileId();
  const authUid = getAuthUid();
  if (!authUid || !profileId) {
    throw new Error('You must be logged in');
  }
  return { profileId, authUid };
}

export const getComments = async (episodeId: string): Promise<Comment[]> => {
  try {
    const { data, error } = await supabase
      .from('comments')
      .select(
        `
        *,
        user_profiles:user_id (
          id,
          name,
          avatar
        )
      `
      )
      .eq('episode_id', episodeId)
      .eq('status', 'visible')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching comments:', error);
      throw error;
    }

    return (data || []).map((item: any) => ({
      id: item.id,
      episodeId: item.episode_id,
      userId: item.user_id,
      parentId: item.parent_id,
      text: item.text,
      createdAt: new Date(item.created_at),
      status: item.status,
      likesCount: item.likes_count || 0,
      userProfile: item.user_profiles
        ? {
            id: item.user_profiles.id,
            name: item.user_profiles.name || 'Anonymous',
            avatar: item.user_profiles.avatar,
          }
        : null,
    }));
  } catch (error) {
    console.error('Error in getComments:', error);
    throw error;
  }
};

export const createComment = async (episodeId: string, text: string, parentId?: string): Promise<Comment> => {
  try {
    const { profileId, authUid } = await requireProfileId();

    const { data, error } = await supabase
      .from('comments')
      .insert({
        episode_id: episodeId,
        user_id: profileId,
        firebase_uid: authUid,
        parent_id: parentId || null,
        text: text.trim(),
        status: 'visible',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating comment:', error);
      throw error;
    }

    return {
      id: data.id,
      episodeId: data.episode_id,
      userId: data.user_id,
      parentId: data.parent_id,
      text: data.text,
      createdAt: new Date(data.created_at),
      status: data.status,
      likes: data.likes_count || 0,
    };
  } catch (error: any) {
    console.error('Error in createComment:', error);
    throw new Error(error.message || 'Failed to create comment');
  }
};

export const updateComment = async (commentId: string, text: string): Promise<void> => {
  try {
    const { profileId } = await requireProfileId();

    const { error } = await supabase
      .from('comments')
      .update({ text: text.trim() })
      .eq('id', commentId)
      .eq('user_id', profileId);

    if (error) {
      console.error('Error updating comment:', error);
      throw error;
    }
  } catch (error: any) {
    console.error('Error in updateComment:', error);
    throw new Error(error.message || 'Failed to update comment');
  }
};

export const deleteComment = async (commentId: string): Promise<void> => {
  try {
    const { profileId } = await requireProfileId();

    const { error } = await supabase.from('comments').delete().eq('id', commentId).eq('user_id', profileId);

    if (error) {
      console.error('Error deleting comment:', error);
      throw error;
    }
  } catch (error: any) {
    console.error('Error in deleteComment:', error);
    throw new Error(error.message || 'Failed to delete comment');
  }
};

export const likeComment = async (commentId: string): Promise<void> => {
  try {
    const { profileId, authUid } = await requireProfileId();

    const { data: existingLike } = await supabase
      .from('comment_likes')
      .select('id')
      .eq('comment_id', commentId)
      .eq('user_id', profileId)
      .maybeSingle();

    if (existingLike) return;

    const { error } = await supabase.from('comment_likes').insert({
      comment_id: commentId,
      user_id: profileId,
      firebase_uid: authUid,
    });

    if (error) throw error;
  } catch (error: any) {
    console.error('Error in likeComment:', error);
    throw new Error(error.message || 'Failed to like comment');
  }
};

export const unlikeComment = async (commentId: string): Promise<void> => {
  try {
    const { profileId } = await requireProfileId();

    const { error } = await supabase.from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', profileId);

    if (error) throw error;
  } catch (error: any) {
    console.error('Error in unlikeComment:', error);
    throw new Error(error.message || 'Failed to unlike comment');
  }
};

export const toggleCommentLike = async (commentId: string): Promise<boolean> => {
  try {
    const { profileId, authUid } = await requireProfileId();

    const { data: existingLike } = await supabase
      .from('comment_likes')
      .select('id')
      .eq('comment_id', commentId)
      .eq('user_id', profileId)
      .maybeSingle();

    if (existingLike) {
      const { error } = await supabase
        .from('comment_likes')
        .delete()
        .eq('comment_id', commentId)
        .eq('user_id', profileId);
      if (error) throw error;
      return false;
    }

    const { error } = await supabase.from('comment_likes').insert({
      comment_id: commentId,
      user_id: profileId,
      firebase_uid: authUid,
    });
    if (error) throw error;
    return true;
  } catch (error: any) {
    console.error('Error in toggleCommentLike:', error);
    throw new Error(error.message || 'Failed to toggle like');
  }
};

export const hasUserLikedComment = async (commentId: string): Promise<boolean> => {
  try {
    const profileId = await getCurrentProfileId();
    if (!profileId) return false;

    const { data } = await supabase
      .from('comment_likes')
      .select('id')
      .eq('comment_id', commentId)
      .eq('user_id', profileId)
      .maybeSingle();

    return !!data;
  } catch {
    return false;
  }
};
