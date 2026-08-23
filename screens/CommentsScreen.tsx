import React, { useState } from 'react';
import * as Haptics from 'expo-haptics';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeTabParamList, SeriesTabParamList } from '../types/navigation';
import { Send, Heart, MessageSquare } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { useComments, useCreateComment, useToggleCommentLike } from '../hooks/useComments';
import { useAuth } from '../contexts/AuthContext';
import { Comment } from '../types/models';
import { colors } from '../constants/theme';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';

type CommentsScreenNavigationProp = NativeStackNavigationProp<HomeTabParamList | SeriesTabParamList, 'Comments'>;
type CommentsScreenRouteProp = {
  key: string;
  name: 'Comments';
  params: { messageId: string };
};

export function CommentsScreen() {
  const navigation = useNavigation<CommentsScreenNavigationProp>();
  const route = useRoute<CommentsScreenRouteProp>();
  const { messageId } = route.params;
  const { user, userProfile } = useAuth();
  const [newComment, setNewComment] = useState('');

  // Fetch comments
  const { data: comments = [], isLoading, isError, refetch } = useComments(messageId);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };
  const createCommentMutation = useCreateComment();
  const toggleLikeMutation = useToggleCommentLike();

  if (isError) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Comments" onPressBack={() => navigation.goBack()} />
        <ErrorState onRetry={() => refetch()} message="Failed to load comments." />
      </View>
    );
  }

  const formatTimestamp = (date: Date): string => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
    if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
    if (days < 7) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleSendComment = async () => {
    if (!user || !newComment.trim()) return;

    try {
      await createCommentMutation.mutateAsync({
        episodeId: messageId,
        text: newComment.trim(),
      });
      setNewComment('');
      refetch();
    } catch (error) {
      console.error('Error posting comment:', error);
      Alert.alert('Error', 'Failed to post comment. Please try again.');
    }
  };

  const handleLike = async (commentId: string, isLiked: boolean) => {
    try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch (_) {}
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to like comments.');
      return;
    }

    try {
      await toggleLikeMutation.mutateAsync({ commentId, isLiked });
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleCommentPress = () => {
    if (!user) {
      Alert.alert(
        'Sign In Required',
        'Please sign in to post comments.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Sign In',
            onPress: () => {
              const parent = navigation.getParent();
              if (parent) {
                parent.navigate('ProfileTab', { screen: 'Login' });
              }
            },
          },
        ]
      );
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}>
      <ScreenHeader title="Comments" onPressBack={() => navigation.goBack()} />

      {messageId ? (
        <View style={styles.messageInfo}>
          <Text style={styles.messageInfoText}>Discussion for message #{messageId}</Text>
        </View>
      ) : null}

      {/* Comments List */}
      <ScrollView
        style={styles.commentsList}
        contentContainerStyle={styles.commentsContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary[500]} />
        }>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary[500]} />
            <Text style={styles.loadingText}>Loading comments...</Text>
          </View>
        ) : comments.length === 0 ? (
          <EmptyState
            icon={<MessageSquare size={64} color={colors.text.tertiary} />}
            title="No comments yet"
            subtitle="Be the first to share your thoughts!"
          />
        ) : (
          comments.map((comment: Comment) => {
            const commentUser = comment.userProfile || { name: 'Anonymous', email: '' };
            const isLiked = false; // TODO: Check if current user liked this comment
            return (
              <View key={comment.id} style={styles.commentCard}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(commentUser.name || 'A')}</Text>
                </View>
                <View style={styles.commentContent}>
                  <View style={styles.commentHeader}>
                    <Text style={styles.authorName}>{commentUser.name || 'Anonymous'}</Text>
                    <Text style={styles.timestamp}>{formatTimestamp(comment.createdAt)}</Text>
                  </View>
                  <Text style={styles.commentText}>{comment.text}</Text>
                  <View style={styles.commentActions}>
                    <TouchableOpacity
                      style={styles.likeButton}
                      onPress={() => handleLike(comment.id, isLiked)}>
                      <Heart size={14} color={isLiked ? colors.error : colors.gray[600]} fill={isLiked ? colors.error : 'none'} />
                      <Text style={styles.likeCount}>{comment.likesCount || 0}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Input */}
      <View style={styles.inputContainer}>
        {!user ? (
          <TouchableOpacity
            style={styles.signInPrompt}
            onPress={handleCommentPress}>
            <Text style={styles.signInText}>Sign in to post a comment</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TextInput
              value={newComment}
              onChangeText={setNewComment}
              placeholder="Share your thoughts..."
              placeholderTextColor="#999"
              style={styles.textInput}
              multiline
              editable={!createCommentMutation.isPending}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!newComment.trim() || createCommentMutation.isPending) && styles.sendButtonDisabled,
              ]}
              disabled={!newComment.trim() || createCommentMutation.isPending}
              onPress={handleSendComment}>
              {createCommentMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Send size={18} color="#fff" />
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.secondary,
  },
  messageInfo: {
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  messageInfoText: {
    fontSize: 13,
    color: '#999',
  },
  commentsList: {
    flex: 1,
  },
  commentsContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 100,
  },
  commentCard: {
    flexDirection: 'row',
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[200],
    marginBottom: 20,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#D4E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary[500],
  },
  commentContent: {
    flex: 1,
    marginLeft: 12,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  authorName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text.primary,
  },
  timestamp: {
    fontSize: 12,
    color: colors.text.tertiary,
  },
  commentText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text.primary,
    marginBottom: 10,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  likeCount: {
    fontSize: 13,
    color: colors.gray[600],
  },
  replyText: {
    fontSize: 13,
    color: colors.gray[600],
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
    gap: 12,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.gray[100],
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text.primary,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: colors.gray[600],
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
  },
  signInPrompt: {
    flex: 1,
    backgroundColor: colors.gray[100],
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  signInText: {
    fontSize: 15,
    color: colors.primary[500],
    fontWeight: '500',
  },
});
