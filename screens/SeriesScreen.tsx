import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SeriesTabParamList } from '../types/navigation';
import { ChevronLeft, Play, Calendar, User, BookOpen, Layers, Clock } from 'lucide-react-native';
import { useSeries, useSeriesById, useEpisodes } from '../hooks/useSeries';
import { colors, typography, spacing, borderRadius, shadows, gradients } from '../constants/theme';
import { SkeletonPlaceholder } from '../components/SkeletonPlaceholder';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';

type SeriesScreenNavigationProp = NativeStackNavigationProp<SeriesTabParamList>;
type SeriesScreenRouteProp = {
  key: string;
  name: 'SeriesMain' | 'SeriesDetail';
  params?: { seriesId?: string };
};

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - spacing.lg * 3) / 2;

export function SeriesScreen() {
  const navigation = useNavigation<SeriesScreenNavigationProp>();
  const route = useRoute<SeriesScreenRouteProp>();
  const insets = useSafeAreaInsets();
  const seriesId = route.params?.seriesId;

  const { data: allSeries = [], isLoading: isLoadingAllSeries, isError: isErrorSeries, refetch: refetchSeries } = useSeries();
  const { data: currentSeries, isLoading: isLoadingSeries, isError: isErrorSeriesById, refetch: refetchSeriesById } = useSeriesById(seriesId || '');
  const { data: episodes = [], isLoading: isLoadingEpisodes, isError: isErrorEpisodes, refetch: refetchEpisodes } = useEpisodes(seriesId);
  const isError = seriesId ? (isErrorSeriesById || isErrorEpisodes) : isErrorSeries;
  const refetchAll = () => { if (seriesId) { refetchSeriesById(); refetchEpisodes(); } else { refetchSeries(); } };
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    if (seriesId) {
      await Promise.all([refetchSeriesById(), refetchEpisodes()]);
    } else {
      await refetchSeries();
    }
    setRefreshing(false);
  };

  const isLoading = seriesId ? (isLoadingSeries || isLoadingEpisodes) : isLoadingAllSeries;

  if (isError) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <ErrorState onRetry={refetchAll} message="Failed to load series. Tap to try again." />
      </View>
    );
  }

  const calculateDuration = (episode: any): string => {
    if (!episode.parts || episode.parts.length === 0) return '0m';
    const totalSeconds = episode.parts.reduce((sum: number, part: any) => sum + (part.duration || 0), 0);
    const minutes = Math.floor(totalSeconds / 60);
    return `${minutes}m`;
  };

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Series List View
  if (!seriesId) {
    if (isLoading) {
      return (
        <View style={styles.container}>
          <StatusBar barStyle="dark-content" />
          <LinearGradient
            colors={[colors.primary[50], colors.background.secondary] as readonly [string, string, ...string[]]}
            style={styles.loadingContainer}>
            <View style={styles.skeletonHeader}>
              <SkeletonPlaceholder width={100} height={16} style={{ marginBottom: 4 }} />
              <SkeletonPlaceholder width={180} height={28} />
            </View>
            <View style={styles.skeletonGrid}>
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <SkeletonPlaceholder key={i} width={CARD_WIDTH} height={CARD_WIDTH * 1.2} borderRadius={borderRadius.lg} />
              ))}
            </View>
          </LinearGradient>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        
        {/* Gradient Header */}
        <LinearGradient
          colors={[colors.primary[50], colors.background.secondary]}
          style={[styles.header, { paddingTop: insets.top }]}>
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerSubtitle}>Explore</Text>
              <Text style={styles.headerTitle}>Sermon Series</Text>
            </View>
            <View style={styles.headerIcon}>
              <Layers size={22} color={colors.primary[600]} />
            </View>
          </View>
        </LinearGradient>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary[500]} />
          }>
          {allSeries.length > 0 ? (
            <View style={styles.seriesGrid}>
              {allSeries.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={styles.seriesCard}
                  onPress={() => navigation.navigate('SeriesDetail', { seriesId: s.id })}
                  activeOpacity={0.95}>
                  {s.imageUrl ? (
                    <Image
                      source={{ uri: s.imageUrl }}
                      style={styles.seriesImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <LinearGradient
                      colors={gradients.primary}
                      style={styles.seriesImagePlaceholder}>
                      <BookOpen size={40} color={colors.background.primary} />
                    </LinearGradient>
                  )}
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.85)']}
                    style={styles.seriesOverlay}>
                    <Text style={styles.seriesTitle} numberOfLines={2}>{s.title}</Text>
                    {s.description && (
                      <Text style={styles.seriesSubtitle} numberOfLines={1}>
                        {s.description}
                      </Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <EmptyState
              icon={
                <LinearGradient
                  colors={gradients.primary as readonly [string, string, ...string[]]}
                  style={styles.emptyIcon}>
                  <Layers size={48} color={colors.background.primary} />
                </LinearGradient>
              }
              title="No Series Available"
              subtitle="Check back later for new sermon series"
            />
          )}
        </ScrollView>
      </View>
    );
  }

  // Series Detail View
  if (isLoading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <LinearGradient
          colors={gradients.primary}
          style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.background.primary} />
          <Text style={[styles.loadingText, { color: colors.background.primary }]}>
            Loading series...
          </Text>
        </LinearGradient>
      </View>
    );
  }

  if (!currentSeries) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Series not found</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.95}>
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.detailScrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary[500]} />
        }>
        
        {/* Hero Banner */}
        <View style={styles.heroBanner}>
          {currentSeries.imageUrl ? (
            <Image
              source={{ uri: currentSeries.imageUrl }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          ) : (
            <LinearGradient
              colors={gradients.primary}
              style={styles.heroImagePlaceholder}>
              <BookOpen size={64} color={colors.background.primary} />
            </LinearGradient>
          )}
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.95)']}
            style={styles.heroOverlay}>
            <TouchableOpacity
              style={[styles.backButton, { top: insets.top }]}
              onPress={() => navigation.goBack()}
              activeOpacity={0.95}>
              <ChevronLeft size={24} color={colors.background.primary} />
            </TouchableOpacity>
            <View style={styles.heroContent}>
              <View style={styles.seriesBadge}>
                <Layers size={12} color={colors.primary[400]} />
                <Text style={styles.seriesBadgeText}>SERIES</Text>
              </View>
              <Text style={styles.heroTitle}>{currentSeries.title}</Text>
              {currentSeries.description && (
                <Text style={styles.heroDescription} numberOfLines={3}>
                  {currentSeries.description}
                </Text>
              )}
              <View style={styles.heroMeta}>
                <View style={styles.metaBadge}>
                  <BookOpen size={14} color={colors.primary[300]} />
                  <Text style={styles.metaBadgeText}>{episodes.length} Episodes</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Episodes Section */}
        <View style={styles.episodesSection}>
          <View style={styles.episodesHeader}>
            <Text style={styles.episodesTitle}>Episodes</Text>
            <View style={styles.episodeCount}>
              <Text style={styles.episodeCountText}>{episodes.length}</Text>
            </View>
          </View>

          {episodes.length > 0 ? (
            episodes.map((episode, index) => (
              <TouchableOpacity
                key={episode.id}
                style={styles.episodeCard}
                onPress={() => (navigation as any).navigate('Player', { messageId: episode.id })}
                activeOpacity={0.95}>
                <View style={styles.episodeNumber}>
                  <Text style={styles.episodeNumberText}>{String(index + 1).padStart(2, '0')}</Text>
                </View>
                <View style={styles.episodeContent}>
                  <Text style={styles.episodeTitle} numberOfLines={2}>
                    {episode.title}
                  </Text>
                  <Text style={styles.episodeSpeaker} numberOfLines={1}>
                    {episode.speaker}
                  </Text>
                  <View style={styles.episodeMeta}>
                    <Clock size={12} color={colors.text.tertiary} />
                    <Text style={styles.episodeMetaText}>{calculateDuration(episode)}</Text>
                    <Text style={styles.episodeMetaDot}>•</Text>
                    <Calendar size={12} color={colors.text.tertiary} />
                    <Text style={styles.episodeMetaText}>{formatDate(episode.publishedAt)}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.episodePlayButton}
                  onPress={() => (navigation as any).navigate('Player', { messageId: episode.id })}>
                  <LinearGradient
                    colors={gradients.primary}
                    style={styles.playButtonGradient}>
                    <Play size={16} color={colors.background.primary} fill={colors.background.primary} />
                  </LinearGradient>
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          ) : (
            <EmptyState
              compact
              icon={<BookOpen size={48} color={colors.text.tertiary} />}
              title="No Episodes Yet"
              subtitle="Episodes will appear here when added to this series"
            />
          )}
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
  loadingContainer: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 60,
  },
  skeletonHeader: {
    marginBottom: spacing.xl,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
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
    padding: spacing.lg,
    paddingBottom: spacing['2xl'],
  },
  detailScrollContent: {
    paddingBottom: spacing['2xl'],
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
  headerSubtitle: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background.primary,
    ...shadows.md,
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
    height: 200,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.lg,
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
    marginBottom: 4,
  },
  seriesSubtitle: {
    fontSize: typography.fontSize.xs,
    color: colors.gray[300],
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing['3xl'],
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadows.lg,
  },
  emptyTitle: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    fontSize: typography.fontSize.base,
    color: colors.text.secondary,
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.base,
  },
  heroBanner: {
    width: width,
    height: 420,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    paddingBottom: spacing.xl,
  },
  backButton: {
    position: 'absolute',
    left: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroContent: {
    paddingHorizontal: spacing.lg,
  },
  seriesBadge: {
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
  seriesBadgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.background.primary,
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: typography.fontSize['4xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.background.primary,
    marginBottom: spacing.sm,
  },
  heroDescription: {
    fontSize: typography.fontSize.base,
    color: colors.gray[200],
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.base,
    marginBottom: spacing.md,
  },
  heroMeta: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
  },
  metaBadgeText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.background.primary,
  },
  episodesSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  episodesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  episodesTitle: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  episodeCount: {
    backgroundColor: colors.primary[500],
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    minWidth: 36,
    alignItems: 'center',
  },
  episodeCountText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    color: colors.background.primary,
  },
  episodeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  episodeNumber: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  episodeNumberText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary[600],
  },
  episodeContent: {
    flex: 1,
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
    marginLeft: spacing.sm,
  },
  playButtonGradient: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  emptyEpisodes: {
    alignItems: 'center',
    paddingVertical: spacing['3xl'],
  },
  emptyEpisodesTitle: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  emptyEpisodesText: {
    fontSize: typography.fontSize.base,
    color: colors.text.secondary,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.base,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  errorText: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
    marginBottom: spacing.lg,
  },
  retryButton: {
    backgroundColor: colors.primary[500],
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.full,
    ...shadows.md,
  },
  retryButtonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.background.primary,
  },
});
