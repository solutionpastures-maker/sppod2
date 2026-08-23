import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeTabParamList } from '../types/navigation';
import { Play, Clock, BookOpen, Sparkles, TrendingUp, Headphones, Search, Radio } from 'lucide-react-native';
import TrackPlayer from 'react-native-track-player';
import { useSeries, useEpisodes, useEpisodeById } from '../hooks/useSeries';
import { usePlaybackHistory } from '../hooks/usePlaybackHistory';
import { useCurrentLiveService } from '../hooks/useLive';
import { useAuth } from '../contexts/AuthContext';
import { Episode, Series } from '../types/models';
import { colors, typography, spacing, borderRadius, shadows, gradients } from '../constants/theme';
import { SkeletonPlaceholder } from '../components/SkeletonPlaceholder';
import { ErrorState } from '../components/ErrorState';
import { FadeInUp } from '../components/FadeInUp';

type HomeScreenNavigationProp = NativeStackNavigationProp<HomeTabParamList, 'HomeMain'>;

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - spacing.lg * 3) / 2;

export function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  
  const { data: episodesData = [], isLoading: isLoadingEpisodes, isError: isErrorEpisodes, refetch: refetchEpisodes } = useEpisodes();
  const { data: seriesData = [], isLoading: isLoadingSeries, isError: isErrorSeries, refetch: refetchSeries } = useSeries();
  const { data: playbackHistory = [] } = usePlaybackHistory();
  const { data: liveService } = useCurrentLiveService();
  const isError = isErrorEpisodes || isErrorSeries;
  const refetchAll = () => { refetchEpisodes(); refetchSeries(); };
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchEpisodes(), refetchSeries()]);
    setRefreshing(false);
  };

  const recentEpisodes = episodesData.slice(0, 5);
  const series = seriesData.slice(0, 6);
  const isLoading = isLoadingEpisodes || isLoadingSeries;

  if (isError) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <ErrorState onRetry={refetchAll} message="Failed to load content. Pull to try again." />
      </View>
    );
  }

  const continueListeningItem = playbackHistory
    .filter(item => !item.completed && item.durationSeconds > 0)
    .sort((a, b) => b.lastPlayedAt.getTime() - a.lastPlayedAt.getTime())[0];
  
  const { data: continueEpisode } = useEpisodeById(continueListeningItem?.episodeId || '');

  const calculateDuration = (episode: Episode): string => {
    if (!episode.parts || episode.parts.length === 0) return '0m';
    const totalSeconds = episode.parts.reduce((sum, part) => sum + (part.duration || 0), 0);
    const minutes = Math.floor(totalSeconds / 60);
    return `${minutes}m`;
  };

  const formatDate = (date: Date): string => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    if (diff < 7) return `${diff}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <LinearGradient
          colors={[colors.primary[50], colors.background.secondary] as readonly [string, string, ...string[]]}
          style={styles.loadingGradient}>
          <View style={styles.skeletonHeader}>
            <SkeletonPlaceholder width={160} height={28} style={{ marginBottom: 8 }} />
            <SkeletonPlaceholder width={120} height={20} />
          </View>
          <View style={styles.skeletonCards}>
            <SkeletonPlaceholder width={CARD_WIDTH} height={CARD_WIDTH * 1.2} borderRadius={borderRadius.lg} />
            <SkeletonPlaceholder width={CARD_WIDTH} height={CARD_WIDTH * 1.2} borderRadius={borderRadius.lg} />
          </View>
          <View style={styles.skeletonSection}>
            <SkeletonPlaceholder width={140} height={20} style={{ marginBottom: 12 }} />
            {[1, 2, 3].map((i) => (
              <SkeletonPlaceholder key={i} height={72} style={{ marginBottom: 8 }} />
            ))}
          </View>
        </LinearGradient>
      </View>
    );
  }

  const latestEpisode = recentEpisodes[0];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary[500]} />
        }>
        {/* Gradient Header */}
        <LinearGradient
          colors={[colors.primary[50], colors.background.secondary]}
          style={[styles.header, { paddingTop: insets.top }]}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.greeting}>Welcome back! 👋</Text>
              <Text style={styles.title}>Solution Pastures</Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('Search')}
              style={styles.searchIconButton}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Search size={24} color={colors.primary[600]} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatar}>
              <Headphones size={22} color={colors.primary[600]} />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {liveService?.isLive && (
          <TouchableOpacity
            style={styles.liveBanner}
            onPress={() => navigation.navigate('Live')}
            activeOpacity={0.9}>
            <Radio size={18} color="#fff" />
            <View style={{ flex: 1 }}>
              <Text style={styles.liveBannerKicker}>LIVE NOW</Text>
              <Text style={styles.liveBannerTitle}>{liveService.title}</Text>
            </View>
            <Text style={styles.liveBannerCta}>Listen</Text>
          </TouchableOpacity>
        )}

        {/* Continue Listening */}
        {user && continueEpisode && continueListeningItem && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Sparkles size={20} color={colors.primary[500]} />
              <Text style={styles.sectionTitle}>Continue Listening</Text>
            </View>
            <TouchableOpacity
              style={styles.continueCard}
              onPress={() => navigation.navigate('Player', { messageId: continueEpisode.id })}
              activeOpacity={0.95}>
              <LinearGradient
                colors={gradients.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.continueGradient}>
                <View style={styles.continueContent}>
                  <View style={styles.continueBadge}>
                    <Text style={styles.continueBadgeText}>
                      {Math.round((continueListeningItem.positionSeconds / continueListeningItem.durationSeconds) * 100)}% complete
                    </Text>
                  </View>
                  <Text style={styles.continueTitle} numberOfLines={2}>
                    {continueEpisode.title}
                  </Text>
                  <Text style={styles.continueSpeaker} numberOfLines={1}>
                    {continueEpisode.speaker}
                  </Text>
                  <View style={styles.progressBarContainer}>
                    <View style={styles.progressBarBg}>
                      <View
                        style={[
                          styles.progressBarFill,
                          {
                            width: `${Math.min(
                              (continueListeningItem.positionSeconds / continueListeningItem.durationSeconds) * 100,
                              100
                            )}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                  <View style={styles.resumeButton}>
                    <Play size={16} color={colors.primary[500]} fill={colors.primary[500]} />
                    <Text style={styles.resumeButtonText}>Resume</Text>
                  </View>
                </View>
                {continueEpisode.imageUrl && (
                  <Image
                    source={{ uri: continueEpisode.imageUrl }}
                    style={styles.continueImage}
                    blurRadius={20}
                  />
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Featured Episode */}
        {latestEpisode && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <TrendingUp size={20} color={colors.accent[500]} />
              <Text style={styles.sectionTitle}>Latest Episode</Text>
            </View>
            <TouchableOpacity
              style={styles.heroCard}
              onPress={() => navigation.navigate('Player', { messageId: latestEpisode.id })}
              activeOpacity={0.95}>
              {latestEpisode.imageUrl ? (
                <Image
                  source={{ uri: latestEpisode.imageUrl }}
                  style={styles.heroImage}
                  resizeMode="cover"
                />
              ) : (
                <LinearGradient
                  colors={gradients.accent}
                  style={styles.heroImagePlaceholder}>
                  <BookOpen size={48} color={colors.background.primary} />
                </LinearGradient>
              )}
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.9)']}
                style={styles.heroOverlay}>
                <View style={styles.heroBadge}>
                  <Sparkles size={12} color={colors.accent[400]} />
                  <Text style={styles.heroBadgeText}>NEW EPISODE</Text>
                </View>
                <Text style={styles.heroTitle} numberOfLines={2}>{latestEpisode.title}</Text>
                <Text style={styles.heroSpeaker}>{latestEpisode.speaker}</Text>
                <View style={styles.heroMeta}>
                  <Clock size={14} color={colors.gray[300]} />
                  <Text style={styles.heroMetaText}>{calculateDuration(latestEpisode)}</Text>
                  <Text style={styles.heroMetaDot}>•</Text>
                  <Text style={styles.heroMetaText}>{formatDate(latestEpisode.publishedAt)}</Text>
                </View>
                <View style={styles.heroPlayButton}>
                  <Play size={18} color={colors.text.primary} fill={colors.text.primary} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Recent Episodes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock size={20} color={colors.primary[500]} />
            <Text style={styles.sectionTitle}>Recent Episodes</Text>
          </View>
          {recentEpisodes.slice(1, 4).map((episode, index) => (
            <FadeInUp key={episode.id} index={index} staggerMs={60}>
            <TouchableOpacity
              style={styles.episodeCard}
              onPress={() => navigation.navigate('Player', { messageId: episode.id })}
              activeOpacity={0.95}>
              {episode.imageUrl ? (
                <Image
                  source={{ uri: episode.imageUrl }}
                  style={styles.episodeThumbnail}
                  resizeMode="cover"
                />
              ) : (
                <LinearGradient
                  colors={gradients.ocean}
                  style={styles.episodeThumbnailPlaceholder}>
                  <BookOpen size={24} color={colors.background.primary} />
                </LinearGradient>
              )}
              <View style={styles.episodeInfo}>
                <Text style={styles.episodeTitle} numberOfLines={2}>{episode.title}</Text>
                <Text style={styles.episodeSpeaker} numberOfLines={1}>{episode.speaker}</Text>
                <View style={styles.episodeMeta}>
                  <Clock size={12} color={colors.text.tertiary} />
                  <Text style={styles.episodeMetaText}>{calculateDuration(episode)}</Text>
                  <Text style={styles.episodeMetaDot}>•</Text>
                  <Text style={styles.episodeMetaText}>{formatDate(episode.publishedAt)}</Text>
                </View>
              </View>
              <View style={styles.episodePlayButton}>
                <Play size={16} color={colors.primary[500]} />
              </View>
            </TouchableOpacity>
            </FadeInUp>
          ))}
        </View>

        {/* Series Grid */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <BookOpen size={20} color={colors.primary[500]} />
            <Text style={styles.sectionTitle}>Sermon Series</Text>
          </View>
          <View style={styles.seriesGrid}>
            {series.map((s, index) => (
              <FadeInUp key={s.id} index={index} staggerMs={50}>
              <TouchableOpacity
                style={styles.seriesCard}
                onPress={() => {
                  const rootNavigation = navigation.getParent()?.getParent();
                  if (rootNavigation) {
                    (rootNavigation as any).navigate('SeriesTab', {
                      screen: 'SeriesDetail',
                      params: { seriesId: s.id },
                    });
                  }
                }}
                activeOpacity={0.95}>
                {s.imageUrl ? (
                  <Image
                    source={{ uri: s.imageUrl }}
                    style={styles.seriesImage}
                    resizeMode="cover"
                  />
                ) : (
                  <LinearGradient
                    colors={gradients.dark}
                    style={styles.seriesImagePlaceholder}>
                    <BookOpen size={32} color={colors.gray[400]} />
                  </LinearGradient>
                )}
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.85)']}
                  style={styles.seriesOverlay}>
                  <Text style={styles.seriesTitle} numberOfLines={2}>{s.title}</Text>
                </LinearGradient>
              </TouchableOpacity>
              </FadeInUp>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.secondary,
  },
  loadingGradient: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 60,
  },
  skeletonHeader: {
    marginBottom: spacing.xl,
  },
  skeletonCards: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  skeletonSection: {
    marginTop: spacing.md,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.secondary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  liveBanner: {
    marginHorizontal: spacing.lg,
    marginTop: -8,
    marginBottom: spacing.md,
    backgroundColor: '#dc2626',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  liveBannerKicker: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  liveBannerTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  liveBannerCta: {
    color: '#fff',
    fontWeight: '700',
  },
  searchIconButton: {
    padding: 4,
  },
  greeting: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    marginBottom: 4,
  },
  title: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background.primary,
    ...shadows.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  sectionTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  continueCard: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.lg,
  },
  continueGradient: {
    padding: spacing.lg,
    minHeight: 180,
    justifyContent: 'flex-end',
  },
  continueContent: {
    position: 'relative',
    zIndex: 1,
  },
  continueImage: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.15,
  },
  continueBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    marginBottom: spacing.sm,
  },
  continueBadgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.background.primary,
  },
  continueTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.background.primary,
    marginBottom: 4,
  },
  continueSpeaker: {
    fontSize: typography.fontSize.sm,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: spacing.md,
  },
  progressBarContainer: {
    marginBottom: spacing.md,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius.full,
  },
  resumeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
    alignSelf: 'flex-start',
  },
  resumeButtonText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary[600],
  },
  heroCard: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.xl,
    backgroundColor: colors.background.primary,
  },
  heroImage: {
    width: '100%',
    height: 280,
  },
  heroImagePlaceholder: {
    width: '100%',
    height: 280,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroOverlay: {
    padding: spacing.lg,
    justifyContent: 'flex-end',
    minHeight: 160,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    gap: 4,
    marginBottom: spacing.sm,
  },
  heroBadgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.background.primary,
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.background.primary,
    marginBottom: spacing.xs,
  },
  heroSpeaker: {
    fontSize: typography.fontSize.base,
    color: colors.gray[200],
    marginBottom: spacing.sm,
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  heroMetaText: {
    fontSize: typography.fontSize.sm,
    color: colors.gray[300],
  },
  heroMetaDot: {
    fontSize: typography.fontSize.sm,
    color: colors.gray[400],
  },
  heroPlayButton: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background.primary,
    ...shadows.lg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  episodeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  episodeThumbnail: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.sm,
  },
  episodeThumbnailPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  episodeInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  episodeTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: 4,
  },
  episodeSpeaker: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  episodeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  episodeMetaText: {
    fontSize: typography.fontSize.xs,
    color: colors.text.tertiary,
  },
  episodeMetaDot: {
    fontSize: typography.fontSize.xs,
    color: colors.text.tertiary,
  },
  episodePlayButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  seriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  seriesCard: {
    width: CARD_WIDTH,
    height: CARD_WIDTH,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    ...shadows.md,
  },
  seriesImage: {
    width: '100%',
    height: '100%',
  },
  seriesImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  seriesOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: spacing.md,
  },
  seriesTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
    color: colors.background.primary,
  },
  });
