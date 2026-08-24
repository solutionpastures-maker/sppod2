import React, { useState, useEffect, useCallback, useRef } from 'react';
import * as Haptics from 'expo-haptics';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Linking,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronLeft, Video, Clock, HandHeart, MessageCircle, Send, Bell, Calendar } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import {
  usePrayerLineConfig,
  usePrayerRequests,
  usePrayerLineComments,
  useCreatePrayerRequest,
  useCreatePrayerLineComment,
  prayerLineKeys,
} from '../hooks/usePrayerLine';
import { subscribePrayerLineConfig } from '../services/prayerLineService';
import { notifyPrayerDesignUpdated, requestNotificationPermissions } from '../services/notificationService';
import { PrayerDesignHero } from '../components/PrayerDesignHero';
import { FadeInUp } from '../components/FadeInUp';
import { EmptyState } from '../components/EmptyState';
import { SkeletonPlaceholder } from '../components/SkeletonPlaceholder';
import { colors, spacing, borderRadius, gradients } from '../constants/theme';
import type { PrayerLineComment, PrayerRequest } from '../types/models';

type TabKey = 'requests' | 'comments';

function formatCountdown(ms: number): string {
  if (ms <= 0) return 'Live now';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

function formatTimestamp(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function PrayerLineScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('requests');
  const [inputText, setInputText] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [notificationsReady, setNotificationsReady] = useState(false);
  const lastDesignKey = useRef<string | null>(null);

  const {
    data: config,
    isLoading: configLoading,
    isError: configError,
    refetch: refetchConfig,
  } = usePrayerLineConfig();
  const {
    data: requests = [],
    isLoading: requestsLoading,
    isError: requestsError,
    refetch: refetchRequests,
  } = usePrayerRequests();
  const {
    data: comments = [],
    isLoading: commentsLoading,
    isError: commentsError,
    refetch: refetchComments,
  } = usePrayerLineComments();

  const createRequest = useCreatePrayerRequest();
  const createComment = useCreatePrayerLineComment();

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    requestNotificationPermissions().then(setNotificationsReady);
  }, []);

  useEffect(() => {
    const unsub = subscribePrayerLineConfig((next) => {
      queryClient.setQueryData(prayerLineKeys.config(), next);
      const designKey = next?.designImageUrl
        ? `${next.designImageUrl}-${next.updatedAt.getTime()}`
        : null;
      if (designKey && lastDesignKey.current && lastDesignKey.current !== designKey) {
        notifyPrayerDesignUpdated(next?.title || 'Night prayer design updated');
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (_) {}
      }
      if (designKey) lastDesignKey.current = designKey;
    });
    return unsub;
  }, [queryClient]);

  useEffect(() => {
    if (!config) return;
    const designKey = config.designImageUrl
      ? `${config.designImageUrl}-${config.updatedAt.getTime()}`
      : 'default';
    lastDesignKey.current = designKey;
  }, [config]);

  const sessionMs = config ? config.sessionStartsAt.getTime() - now : 0;
  const canJoin = config ? sessionMs <= 0 : false;

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchConfig(), refetchRequests(), refetchComments()]);
    setRefreshing(false);
  };

  const promptSignIn = useCallback(() => {
    Alert.alert('Sign In Required', 'Please sign in to post a prayer request or comment.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'OK' },
    ]);
  }, []);

  const handleJoinMeet = async () => {
    if (!config?.googleMeetUrl) return;
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (_) {}
    const url = config.googleMeetUrl.startsWith('http')
      ? config.googleMeetUrl
      : `https://${config.googleMeetUrl}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Unable to open link', 'Please check the meeting URL.');
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      promptSignIn();
      return;
    }
    if (!inputText.trim()) return;

    try {
      if (activeTab === 'requests') {
        await createRequest.mutateAsync({ text: inputText.trim(), isAnonymous, isPublic: true });
      } else {
        await createComment.mutateAsync(inputText.trim());
      }
      setInputText('');
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (_) {}
    } catch {
      Alert.alert('Error', 'Could not submit. Please try again.');
    }
  };

  const isSubmitting = createRequest.isPending || createComment.isPending;
  const listLoading = activeTab === 'requests' ? requestsLoading : commentsLoading;
  const listError = activeTab === 'requests' ? requestsError : commentsError;

  const designAnimateKey = config?.designImageUrl
    ? `${config.designImageUrl}-${config.updatedAt.getTime()}`
    : 'placeholder';

  if (configLoading && !config) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.loadingContainer}>
          <View style={styles.skeletonHeader}>
            <SkeletonPlaceholder width={160} height={24} style={{ marginBottom: 4 }} />
            <SkeletonPlaceholder width={200} height={18} />
          </View>
          <SkeletonPlaceholder height={200} style={{ marginTop: 24, marginBottom: 16 }} borderRadius={12} />
          <SkeletonPlaceholder height={120} style={{ marginBottom: 16 }} borderRadius={12} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary[500]}
            colors={[colors.primary[500]]}
          />
        }>
        <LinearGradient
          colors={[colors.primary[50], colors.background.secondary]}
          style={[styles.headerGradient, { paddingTop: insets.top }]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} style={{ marginRight: 8 }}>
              <ChevronLeft size={24} color={colors.text.primary} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerSubtitle}>Pray together</Text>
              <Text style={styles.title}>Prayer Line</Text>
            </View>
            <View style={styles.headerIcon}>
              <Bell size={22} color={notificationsReady ? colors.primary[600] : colors.gray[400]} />
            </View>
          </View>
        </LinearGradient>

        <View style={styles.heroCard}>
          <PrayerDesignHero
            imageUrl={config?.designImageUrl}
            animateKey={designAnimateKey}
            embedded
          />

          {config?.title ? <Text style={styles.heroTitle}>{config.title}</Text> : null}

          {configError ? (
            <View style={styles.setupBanner}>
              <Text style={styles.setupBannerText}>
                Prayer line is not configured yet. Check back soon.
              </Text>
            </View>
          ) : config ? (
            <>
              <View style={styles.dateBadge}>
                <Clock size={14} color={colors.primary[500]} />
                <Text style={styles.dateBadgeText}>
                  {canJoin ? 'Session is live' : `Starts in ${formatCountdown(sessionMs)}`}
                </Text>
              </View>

              {config.description ? (
                <Text style={styles.heroDescription}>{config.description}</Text>
              ) : null}

              <View style={styles.sessionMeta}>
                <Calendar size={14} color={colors.text.tertiary} />
                <Text style={styles.sessionTime}>
                  {config.sessionStartsAt.toLocaleString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.joinButton, (!canJoin || !config.googleMeetUrl) && styles.joinButtonDisabled]}
                onPress={handleJoinMeet}
                disabled={!canJoin || !config.googleMeetUrl}
                activeOpacity={0.85}>
                <LinearGradient
                  colors={
                    canJoin && config.googleMeetUrl
                      ? (gradients.primary as [string, string])
                      : [colors.gray[300], colors.gray[400]]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.joinButtonGradient}>
                  <Video size={20} color={colors.text.inverse} />
                  <Text style={styles.joinButtonText}>
                    {canJoin ? 'Join Prayer Line' : 'Join opens when live'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={styles.heroDescription}>
              No active prayer session scheduled. Pull to refresh when one is available.
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.tabsContainer}>
            {(
              [
                { key: 'requests' as TabKey, label: 'Requests' },
                { key: 'comments' as TabKey, label: 'Comments' },
              ] as const
            ).map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                onPress={() => {
                  try {
                    Haptics.selectionAsync();
                  } catch (_) {}
                  setActiveTab(key);
                }}
                style={[styles.tab, activeTab === key && styles.activeTab]}>
                <Text style={[styles.tabText, activeTab === key && styles.activeTabText]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {listError ? (
            <View style={styles.setupBanner}>
              <Text style={styles.setupBannerText}>
                Could not load {activeTab === 'requests' ? 'prayer requests' : 'comments'} right now.
              </Text>
            </View>
          ) : listLoading ? (
            <ActivityIndicator color={colors.primary[500]} style={styles.listLoader} />
          ) : activeTab === 'requests' ? (
            <PrayerRequestList items={requests} />
          ) : (
            <PrayerCommentList items={comments} />
          )}
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

      <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {!user ? (
          <TouchableOpacity style={styles.signInPrompt} onPress={promptSignIn}>
            <Text style={styles.signInText}>
              Sign in to {activeTab === 'requests' ? 'share a prayer request' : 'post a comment'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ flex: 1 }}>
            {activeTab === 'requests' && (
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}
                onPress={() => setIsAnonymous((value) => !value)}>
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: colors.gray[400],
                    backgroundColor: isAnonymous ? colors.primary[500] : 'transparent',
                  }}
                />
                <Text style={{ fontSize: 13, color: colors.text.secondary, flex: 1 }}>
                  Keep this request anonymous
                </Text>
              </TouchableOpacity>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder={
                activeTab === 'requests'
                  ? 'Share a prayer request...'
                  : 'Encourage the prayer line...'
              }
              placeholderTextColor={colors.text.tertiary}
              style={styles.textInput}
              multiline
              maxLength={500}
              editable={!isSubmitting}
            />
            <TouchableOpacity
              style={[styles.sendButton, (!inputText.trim() || isSubmitting) && styles.sendButtonDisabled]}
              disabled={!inputText.trim() || isSubmitting}
              onPress={handleSubmit}>
              {isSubmitting ? (
                <ActivityIndicator size="small" color={colors.text.inverse} />
              ) : (
                <Send size={18} color={colors.text.inverse} />
              )}
            </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function PrayerRequestList({ items }: { items: PrayerRequest[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<HandHeart size={64} color={colors.text.tertiary} />}
        title="No prayer requests yet"
        subtitle="Be the first to share a request"
      />
    );
  }
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <FadeInUp key={item.id} index={index}>
          <PrayerCard
            text={item.text}
            name={item.isAnonymous ? 'Anonymous' : item.userProfile?.name || 'Member'}
            createdAt={item.createdAt}
          />
        </FadeInUp>
      ))}
    </View>
  );
}

function PrayerCommentList({ items }: { items: PrayerLineComment[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<MessageCircle size={64} color={colors.text.tertiary} />}
        title="No comments yet"
        subtitle="Share encouragement with the community"
      />
    );
  }
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <FadeInUp key={item.id} index={index}>
          <PrayerCard
            text={item.text}
            name={item.userProfile?.name || 'Member'}
            createdAt={item.createdAt}
          />
        </FadeInUp>
      ))}
    </View>
  );
}

function PrayerCard({
  text,
  name,
  createdAt,
}: {
  text: string;
  name: string;
  createdAt: Date;
}) {
  return (
    <View style={styles.commentCard}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{getInitials(name)}</Text>
      </View>
      <View style={styles.commentContent}>
        <View style={styles.commentHeader}>
          <Text style={styles.authorName}>{name}</Text>
          <Text style={styles.timestamp}>{formatTimestamp(createdAt)}</Text>
        </View>
        <Text style={styles.commentText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.secondary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  headerGradient: {
    paddingBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.gray[600],
    marginTop: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text.primary,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    marginHorizontal: 24,
    marginTop: 8,
    borderRadius: 16,
    backgroundColor: colors.background.primary,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text.primary,
    lineHeight: 28,
    marginBottom: 12,
  },
  heroDescription: {
    fontSize: 15,
    lineHeight: 24,
    color: colors.gray[600],
    marginBottom: 16,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
    gap: 6,
  },
  dateBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary[500],
  },
  sessionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  sessionTime: {
    fontSize: 13,
    color: colors.text.tertiary,
  },
  joinButton: {
    borderRadius: 30,
    overflow: 'hidden',
  },
  joinButtonDisabled: {
    opacity: 0.85,
  },
  joinButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  joinButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text.inverse,
  },
  setupBanner: {
    backgroundColor: colors.background.secondary,
    borderRadius: borderRadius.md,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary[500],
    marginBottom: 8,
  },
  setupBannerText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.gray[600],
  },
  section: {
    marginTop: 28,
    paddingHorizontal: 24,
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[200],
    gap: 24,
    marginBottom: 8,
  },
  tab: {
    paddingBottom: 12,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary[500],
  },
  tabText: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.text.tertiary,
  },
  activeTabText: {
    color: colors.primary[500],
  },
  listLoader: {
    marginTop: 24,
  },
  list: {
    paddingTop: 8,
  },
  commentCard: {
    flexDirection: 'row',
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius.md,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary[100],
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
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.background.primary,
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
  loadingContainer: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: 60,
  },
  skeletonHeader: {
    marginBottom: 8,
  },
});
