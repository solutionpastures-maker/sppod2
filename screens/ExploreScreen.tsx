import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ExploreTabParamList } from '../types/navigation';
import { Search, Calendar } from 'lucide-react-native';
import { useSeries, useEpisodes } from '../hooks/useSeries';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { colors, fonts, spacing, borderRadius, shadows } from '../constants/theme';
import { BrandHeader } from '../components/BrandHeader';
import { FadeInUp } from '../components/FadeInUp';
import { ErrorState } from '../components/ErrorState';
import { SkeletonPlaceholder } from '../components/SkeletonPlaceholder';

type Nav = NativeStackNavigationProp<ExploreTabParamList, 'ExploreMain'>;
type Filter = 'All' | 'Series' | 'Episodes' | 'Announcements';

const { width } = Dimensions.get('window');
const GRID = (width - spacing.lg * 2 - 12) / 2;

export function ExploreScreen() {
  const navigation = useNavigation<Nav>();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const [refreshing, setRefreshing] = useState(false);

  const { data: series = [], isLoading: loadingSeries, isError: errSeries, refetch: refetchSeries } = useSeries();
  const { data: episodes = [], isLoading: loadingEpisodes, isError: errEpisodes, refetch: refetchEpisodes } = useEpisodes();
  const { data: announcements = [], isLoading: loadingAnn, isError: errAnn, refetch: refetchAnn } = useAnnouncements();

  const q = query.trim().toLowerCase();

  const filteredSeries = useMemo(
    () => series.filter((s) => !q || s.title.toLowerCase().includes(q) || s.description?.toLowerCase().includes(q)),
    [series, q]
  );
  const filteredEpisodes = useMemo(
    () =>
      episodes.filter(
        (e) => !q || e.title.toLowerCase().includes(q) || e.speaker.toLowerCase().includes(q)
      ),
    [episodes, q]
  );
  const filteredAnnouncements = useMemo(
    () => announcements.filter((a) => !q || a.title.toLowerCase().includes(q) || a.body.toLowerCase().includes(q)),
    [announcements, q]
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchSeries(), refetchEpisodes(), refetchAnn()]);
    setRefreshing(false);
  };

  if (errSeries || errEpisodes || errAnn) {
    return (
      <View style={styles.container}>
        <BrandHeader showMenu />
        <ErrorState onRetry={onRefresh} message="Could not load explore." />
      </View>
    );
  }

  const loading = loadingSeries || loadingEpisodes || loadingAnn;
  const showSeries = filter === 'All' || filter === 'Series';
  const showEpisodes = filter === 'All' || filter === 'Episodes';
  const showAnn = filter === 'All' || filter === 'Announcements';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <BrandHeader showMenu />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.searchWrap}>
          <Search size={18} color={colors.text.tertiary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search teachings, series, themes..."
            placeholderTextColor={colors.text.tertiary}
            style={styles.searchInput}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {(['All', 'Series', 'Episodes', 'Announcements'] as Filter[]).map((chip) => {
            const active = filter === chip;
            return (
              <TouchableOpacity
                key={chip}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setFilter(chip)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{chip}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading ? (
          <View style={styles.grid}>
            {[1, 2, 3, 4].map((i) => (
              <SkeletonPlaceholder key={i} width={GRID} height={GRID + 48} borderRadius={borderRadius.lg} />
            ))}
          </View>
        ) : (
          <>
            {showSeries && filteredSeries.length > 0 ? (
              <>
                <Text style={styles.sectionTitle}>Trending Series</Text>
                <View style={styles.grid}>
                  {filteredSeries.slice(0, 6).map((s, i) => (
                    <FadeInUp key={s.id} index={i}>
                      <TouchableOpacity
                        style={styles.seriesCard}
                        onPress={() => navigation.navigate('SeriesDetail', { seriesId: s.id })}
                      >
                        {s.imageUrl ? (
                          <Image source={{ uri: s.imageUrl }} style={styles.seriesArt} />
                        ) : (
                          <View style={[styles.seriesArt, styles.fallback]} />
                        )}
                        <Text style={styles.seriesTitle} numberOfLines={1}>
                          {s.title}
                        </Text>
                        <Text style={styles.seriesSub} numberOfLines={1}>
                          {s.tags?.[0] || 'Series'}
                        </Text>
                      </TouchableOpacity>
                    </FadeInUp>
                  ))}
                </View>
              </>
            ) : null}

            {showEpisodes && filteredEpisodes.length > 0 && filter !== 'All' ? (
              <>
                <Text style={styles.sectionTitle}>Episodes</Text>
                {filteredEpisodes.slice(0, 12).map((ep, i) => (
                  <FadeInUp key={ep.id} index={i}>
                    <TouchableOpacity
                      style={[styles.listRow, shadows.sm]}
                      onPress={() => navigation.navigate('MessageDetail', { messageId: ep.id })}
                    >
                      {ep.imageUrl ? (
                        <Image source={{ uri: ep.imageUrl }} style={styles.listThumb} />
                      ) : (
                        <View style={[styles.listThumb, styles.fallback]} />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.listTitle} numberOfLines={1}>
                          {ep.title}
                        </Text>
                        <Text style={styles.listSub}>{ep.speaker}</Text>
                      </View>
                    </TouchableOpacity>
                  </FadeInUp>
                ))}
              </>
            ) : null}

            {showAnn ? (
              <>
                <View style={styles.sectionHead}>
                  <Text style={styles.sectionTitle}>Announcements</Text>
                </View>
                {filteredAnnouncements.length === 0 ? (
                  <Text style={styles.empty}>No announcements yet.</Text>
                ) : (
                  filteredAnnouncements.slice(0, 5).map((a, i) => (
                    <FadeInUp key={a.id} index={i}>
                      <TouchableOpacity
                        style={[styles.annRow, shadows.sm]}
                        onPress={() => navigation.navigate('AnnouncementDetail', { announcementId: a.id })}
                      >
                        <View style={styles.annIcon}>
                          <Calendar size={16} color={colors.gold} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.listTitle} numberOfLines={1}>
                            {a.title}
                          </Text>
                          <Text style={styles.listSub} numberOfLines={2}>
                            {a.body}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </FadeInUp>
                  ))
                )}
              </>
            ) : null}
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  scroll: { paddingBottom: spacing.xl },
  searchWrap: {
    marginHorizontal: spacing.lg,
    marginBottom: 14,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.full,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.text.primary,
    padding: 0,
  },
  chips: { paddingHorizontal: spacing.lg, gap: 8, marginBottom: spacing.lg },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  chipActive: {
    backgroundColor: colors.brown,
    borderColor: colors.brown,
  },
  chipText: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.text.secondary },
  chipTextActive: { color: colors.cream },
  sectionHead: {
    marginHorizontal: spacing.lg,
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 22,
    color: colors.text.primary,
    marginHorizontal: spacing.lg,
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    gap: 12,
    marginBottom: spacing.lg,
  },
  seriesCard: { width: GRID },
  seriesArt: { width: GRID, height: GRID, borderRadius: borderRadius.lg, marginBottom: 8 },
  seriesTitle: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.text.primary },
  seriesSub: { fontFamily: fonts.sans, fontSize: 12, color: colors.text.tertiary, marginTop: 2 },
  fallback: { backgroundColor: colors.creamDark },
  listRow: {
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: 12,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  listThumb: { width: 56, height: 56, borderRadius: borderRadius.md },
  listTitle: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.text.primary },
  listSub: { fontFamily: fonts.sans, fontSize: 12, color: colors.text.tertiary, marginTop: 3, lineHeight: 17 },
  annRow: {
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: 14,
    flexDirection: 'row',
    gap: 12,
  },
  annIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    marginHorizontal: spacing.lg,
    fontFamily: fonts.sans,
    color: colors.text.tertiary,
  },
});
