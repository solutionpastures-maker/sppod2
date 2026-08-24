import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeTabParamList } from '../types/navigation';
import { Play, Radio, Bookmark } from 'lucide-react-native';
import { useSeries, useEpisodes, useEpisodeById } from '../hooks/useSeries';
import { usePlaybackHistory } from '../hooks/usePlaybackHistory';
import { useCurrentLiveService } from '../hooks/useLive';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { useAuth } from '../contexts/AuthContext';
import { Episode, Series } from '../types/models';
import { getNextUpcomingEvent } from '../services/announcementsService';
import { colors, fonts, spacing, borderRadius, shadows } from '../constants/theme';
import { BrandHeader } from '../components/BrandHeader';
import { FadeInUp } from '../components/FadeInUp';
import { ErrorState } from '../components/ErrorState';
import { SkeletonPlaceholder } from '../components/SkeletonPlaceholder';

type Nav = NativeStackNavigationProp<HomeTabParamList, 'HomeMain'>;

const { width } = Dimensions.get('window');
const EPISODE_CARD = 148;

function greetingForHour(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function episodeMinutes(episode: Episode) {
  const total = episode.parts?.reduce((s, p) => s + (p.duration || 0), 0) || 0;
  return Math.max(1, Math.floor(total / 60));
}

function isSameCalendarDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatEventWhen(date: Date) {
  const today = new Date();
  if (isSameCalendarDay(date, today)) {
    const hasClock = date.getHours() !== 0 || date.getMinutes() !== 0;
    return hasClock
      ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
      : 'Today';
  }
  const hasClock = date.getHours() !== 0 || date.getMinutes() !== 0;
  return date.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(hasClock ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
}

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { user, userProfile } = useAuth();
  const { data: episodes = [], isLoading: loadingEpisodes, isError: errEpisodes, refetch: refetchEpisodes } = useEpisodes();
  const { data: seriesList = [], isLoading: loadingSeries, isError: errSeries, refetch: refetchSeries } = useSeries();
  const { data: playbackHistory = [] } = usePlaybackHistory();
  const { data: liveService } = useCurrentLiveService();
  const { data: announcements = [], refetch: refetchAnnouncements } = useAnnouncements();
  const [refreshing, setRefreshing] = useState(false);

  const nextEvent = useMemo(() => getNextUpcomingEvent(announcements), [announcements]);

  const continueItem = useMemo(
    () =>
      playbackHistory
        .filter((item) => !item.completed && item.durationSeconds > 0)
        .sort((a, b) => b.lastPlayedAt.getTime() - a.lastPlayedAt.getTime())[0],
    [playbackHistory]
  );
  const { data: continueEpisode } = useEpisodeById(continueItem?.episodeId || '');

  const latest = episodes[0];
  const recent = episodes.slice(1, 8);
  const featuredSeries = seriesList[0];
  const otherSeries = seriesList.slice(1, 3);
  const firstName = (userProfile?.name || '').split(' ')[0];
  const greeting = `${greetingForHour(new Date().getHours())}${firstName ? `, ${firstName}` : ''}.`;

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchEpisodes(), refetchSeries(), refetchAnnouncements()]);
    setRefreshing(false);
  };

  if (errEpisodes || errSeries) {
    return (
      <View style={styles.container}>
        <BrandHeader />
        <ErrorState onRetry={onRefresh} message="Could not load home." />
      </View>
    );
  }

  if (loadingEpisodes || loadingSeries) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <BrandHeader />
        <View style={{ padding: spacing.lg, gap: 16 }}>
          <SkeletonPlaceholder height={28} width="70%" />
          <SkeletonPlaceholder height={64} borderRadius={borderRadius.lg} />
          <SkeletonPlaceholder height={220} borderRadius={borderRadius.xl} />
        </View>
      </View>
    );
  }

  const continuePct =
    continueItem && continueItem.durationSeconds > 0
      ? Math.min(100, (continueItem.positionSeconds / continueItem.durationSeconds) * 100)
      : 0;
  const continueLeft =
    continueItem && continueItem.durationSeconds > continueItem.positionSeconds
      ? Math.ceil((continueItem.durationSeconds - continueItem.positionSeconds) / 60)
      : 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <BrandHeader />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
      >
        <FadeInUp>
          <Text style={styles.greeting}>{greeting}</Text>
        </FadeInUp>

        {liveService ? (
          <FadeInUp index={1}>
            <TouchableOpacity
              style={[styles.liveBanner, liveService.isLive ? undefined : styles.liveBannerIdle]}
              onPress={() => navigation.navigate('Live')}
              activeOpacity={0.9}
            >
              <Radio size={18} color={liveService.isLive ? colors.live : colors.gold} />
              <Text style={[styles.liveText, !liveService.isLive && styles.liveTextIdle]} numberOfLines={1}>
                {liveService.isLive
                  ? `LIVE: ${liveService.title}`
                  : liveService.scheduledStart
                    ? `${liveService.title} · ${liveService.scheduledStart.toLocaleString('en-US', {
                        weekday: 'short',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}`
                    : 'Tuesday Teaching'}
              </Text>
              <View style={[styles.joinBtn, !liveService.isLive && styles.joinBtnIdle]}>
                <Text style={styles.joinBtnText}>{liveService.isLive ? 'Join Now' : 'Open'}</Text>
              </View>
            </TouchableOpacity>
          </FadeInUp>
        ) : null}

        {nextEvent ? (
          <FadeInUp index={2}>
            <TouchableOpacity
              style={[styles.nextEventBanner, shadows.sm]}
              onPress={() =>
                navigation.navigate('AnnouncementDetail', {
                  announcementId: nextEvent.announcementId,
                })
              }
              activeOpacity={0.9}
            >
              <View style={styles.nextEventTop}>
                <Text style={styles.nextEventKicker}>
                  {isSameCalendarDay(nextEvent.startsAt, new Date()) ? 'Today' : 'Up next'}
                </Text>
                <Text style={styles.nextEventWhen}>
                  {formatEventWhen(nextEvent.startsAt)}
                </Text>
              </View>
              <Text style={styles.nextEventTitle} numberOfLines={2}>
                {nextEvent.title}
              </Text>
              <Text style={styles.nextEventMeta} numberOfLines={1}>
                {nextEvent.subtitle}
                {nextEvent.location ? ` · ${nextEvent.location}` : ''}
              </Text>
            </TouchableOpacity>
          </FadeInUp>
        ) : null}

        {user && continueEpisode && continueItem ? (
          <FadeInUp index={2}>
            <TouchableOpacity
              style={[styles.continueCard, shadows.sm]}
              onPress={() => navigation.navigate('Player', { messageId: continueEpisode.id })}
              activeOpacity={0.92}
            >
              {continueEpisode.imageUrl ? (
                <Image source={{ uri: continueEpisode.imageUrl }} style={styles.continueArt} />
              ) : (
                <View style={[styles.continueArt, styles.artFallback]} />
              )}
              <View style={styles.continueMeta}>
                <Text style={styles.continueTitle} numberOfLines={1}>
                  {continueEpisode.title}
                </Text>
                <Text style={styles.continueSpeaker} numberOfLines={1}>
                  {continueEpisode.speaker}
                </Text>
                <View style={styles.continueTrack}>
                  <View style={[styles.continueFill, { width: `${continuePct}%` }]} />
                </View>
                <Text style={styles.continueLeft}>{continueLeft}m left</Text>
              </View>
              <View style={styles.continuePlay}>
                <Play size={16} color={colors.cream} fill={colors.cream} />
              </View>
            </TouchableOpacity>
          </FadeInUp>
        ) : null}

        {latest ? (
          <FadeInUp index={3}>
            <TouchableOpacity
              style={styles.hero}
              onPress={() => navigation.navigate('MessageDetail', { messageId: latest.id })}
              activeOpacity={0.95}
            >
              {latest.imageUrl ? (
                <Image source={{ uri: latest.imageUrl }} style={styles.heroImage} />
              ) : (
                <LinearGradient colors={['#6B5344', '#2C2416']} style={styles.heroImage} />
              )}
              <LinearGradient colors={['transparent', 'rgba(26,24,20,0.85)']} style={styles.heroOverlay}>
                <Text style={styles.heroKicker}>LATEST SUNDAY SERMON</Text>
                <Text style={styles.heroTitle}>{latest.title}</Text>
                <Text style={styles.heroSpeaker}>{latest.speaker}</Text>
                <View style={styles.heroActions}>
                  <TouchableOpacity
                    style={styles.listenBtn}
                    onPress={() => navigation.navigate('Player', { messageId: latest.id })}
                  >
                    <Play size={14} color={colors.brown} fill={colors.brown} />
                    <Text style={styles.listenBtnText}>Listen Now</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.bookmarkBtn}>
                    <Bookmark size={18} color={colors.cream} />
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </FadeInUp>
        ) : null}

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Recent Episodes</Text>
          <TouchableOpacity onPress={() => navigation.getParent()?.navigate('ExploreTab')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.hScroll}
          contentContainerStyle={styles.hRow}
        >
          {recent.map((ep) => (
            <TouchableOpacity
              key={ep.id}
              style={styles.epCard}
              onPress={() => navigation.navigate('MessageDetail', { messageId: ep.id })}
              activeOpacity={0.9}
            >
              {ep.imageUrl ? (
                <Image source={{ uri: ep.imageUrl }} style={styles.epArt} />
              ) : (
                <View style={[styles.epArt, styles.artFallback]}>
                  <Play size={28} color={colors.gold} fill={colors.gold} />
                </View>
              )}
              <Text style={styles.epTitle} numberOfLines={2}>
                {ep.title}
              </Text>
              <Text style={styles.epMeta}>{episodeMinutes(ep)} min</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {featuredSeries ? (
          <>
            <Text style={[styles.sectionTitle, { marginHorizontal: spacing.lg, marginTop: spacing.lg }]}>
              Sermon Series
            </Text>
            <FadeInUp>
              <TouchableOpacity
                style={styles.seriesHero}
                onPress={() => navigation.navigate('SeriesDetail', { seriesId: featuredSeries.id })}
                activeOpacity={0.95}
              >
                {featuredSeries.imageUrl ? (
                  <Image source={{ uri: featuredSeries.imageUrl }} style={styles.seriesHeroImage} />
                ) : (
                  <LinearGradient colors={['#6B5344', '#2C2416']} style={styles.seriesHeroImage} />
                )}
                <LinearGradient colors={['transparent', 'rgba(26,24,20,0.8)']} style={styles.seriesHeroOverlay}>
                  <View style={styles.partsBadge}>
                    <Text style={styles.partsBadgeText}>SERIES</Text>
                  </View>
                  <Text style={styles.seriesHeroTitle}>{featuredSeries.title}</Text>
                  <Text style={styles.seriesHeroDesc} numberOfLines={2}>
                    {featuredSeries.description}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </FadeInUp>
            {otherSeries.map((s: Series, i) => (
              <FadeInUp key={s.id} index={i}>
                <TouchableOpacity
                  style={[styles.seriesRow, shadows.sm]}
                  onPress={() => navigation.navigate('SeriesDetail', { seriesId: s.id })}
                >
                  {s.imageUrl ? (
                    <Image source={{ uri: s.imageUrl }} style={styles.seriesThumb} />
                  ) : (
                    <View style={[styles.seriesThumb, styles.artFallback]} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.seriesRowTitle} numberOfLines={1}>
                      {s.title}
                    </Text>
                    <Text style={styles.seriesRowDesc} numberOfLines={2}>
                      {s.description}
                    </Text>
                  </View>
                </TouchableOpacity>
              </FadeInUp>
            ))}
          </>
        ) : null}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  scroll: { paddingBottom: spacing.xl },
  greeting: {
    fontFamily: fonts.serif,
    fontSize: 28,
    color: colors.text.primary,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
  liveBanner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.liveBg,
    borderRadius: borderRadius.lg,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  liveBannerIdle: {
    backgroundColor: colors.creamDark,
  },
  liveText: {
    flex: 1,
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.liveDeep,
  },
  liveTextIdle: {
    color: colors.brown,
  },
  joinBtn: {
    backgroundColor: colors.liveDeep,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
  },
  joinBtnIdle: {
    backgroundColor: colors.gold,
  },
  joinBtnText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    color: colors.cream,
  },
  nextEventBanner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.goldSoft,
  },
  nextEventTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  nextEventKicker: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.gold,
  },
  nextEventWhen: {
    fontFamily: fonts.sansMedium,
    fontSize: 12,
    color: colors.text.tertiary,
  },
  nextEventTitle: {
    fontFamily: fonts.serif,
    fontSize: 18,
    color: colors.text.primary,
    lineHeight: 24,
  },
  nextEventMeta: {
    fontFamily: fonts.sans,
    fontSize: 12,
    color: colors.text.secondary,
    marginTop: 4,
  },
  continueCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  continueArt: { width: 56, height: 56, borderRadius: borderRadius.sm },
  continueMeta: { flex: 1 },
  continueTitle: { fontFamily: fonts.serif, fontSize: 16, color: colors.text.primary },
  continueSpeaker: { fontFamily: fonts.sans, fontSize: 12, color: colors.text.tertiary, marginTop: 2 },
  continueTrack: {
    height: 3,
    backgroundColor: colors.gray[200],
    borderRadius: 2,
    marginTop: 8,
    overflow: 'hidden',
  },
  continueFill: { height: '100%', backgroundColor: colors.gold },
  continueLeft: { fontFamily: fonts.sans, fontSize: 11, color: colors.text.tertiary, marginTop: 4 },
  continuePlay: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    height: 360,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  heroImage: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  heroOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  heroKicker: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.goldSoft,
    marginBottom: 8,
  },
  heroTitle: {
    fontFamily: fonts.serifBold,
    fontSize: 30,
    color: colors.cream,
    marginBottom: 4,
  },
  heroSpeaker: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: 'rgba(245,240,233,0.8)',
    marginBottom: 16,
  },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: borderRadius.full,
  },
  listenBtnText: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.brown },
  bookmarkBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245,240,233,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    marginTop: 4,
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 22,
    color: colors.text.primary,
  },
  seeAll: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.gold },
  hScroll: {
    // Cap nested horizontal ScrollView height — otherwise it can stretch and leave a tall empty band
    height: EPISODE_CARD + 60,
    flexGrow: 0,
    marginBottom: spacing.md,
  },
  hRow: {
    paddingHorizontal: spacing.lg,
    gap: 14,
    alignItems: 'flex-start',
  },
  epCard: { width: EPISODE_CARD },
  epArt: {
    width: EPISODE_CARD,
    height: EPISODE_CARD,
    borderRadius: borderRadius.md,
    marginBottom: 8,
    backgroundColor: colors.creamDark,
  },
  epTitle: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: colors.text.primary, lineHeight: 18 },
  epMeta: { fontFamily: fonts.sans, fontSize: 12, color: colors.text.tertiary, marginTop: 2 },
  artFallback: {
    backgroundColor: colors.creamDark,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seriesHero: {
    marginHorizontal: spacing.lg,
    marginTop: 12,
    height: 180,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    marginBottom: 12,
  },
  seriesHeroImage: { ...StyleSheet.absoluteFillObject },
  seriesHeroOverlay: { flex: 1, justifyContent: 'flex-end', padding: spacing.md },
  partsBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  partsBadgeText: { fontFamily: fonts.sansSemiBold, fontSize: 10, color: colors.cream, letterSpacing: 1 },
  seriesHeroTitle: { fontFamily: fonts.serifBold, fontSize: 24, color: colors.cream },
  seriesHeroDesc: { fontFamily: fonts.sans, fontSize: 13, color: 'rgba(245,240,233,0.8)', marginTop: 4 },
  seriesRow: {
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: 12,
    flexDirection: 'row',
    gap: 12,
  },
  seriesThumb: { width: 72, height: 72, borderRadius: borderRadius.md },
  seriesRowTitle: { fontFamily: fonts.serif, fontSize: 16, color: colors.text.primary },
  seriesRowDesc: { fontFamily: fonts.sans, fontSize: 12, color: colors.text.secondary, marginTop: 4, lineHeight: 17 },
});
