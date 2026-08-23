import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeTabParamList } from '../types/navigation';
import { Search as SearchIcon, BookOpen, Layers, ChevronRight } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { searchEpisodesAndSeries, SearchResults } from '../services/searchService';
import { Episode, Series } from '../types/models';
import { colors, typography, spacing, borderRadius } from '../constants/theme';

type SearchScreenNavigationProp = NativeStackNavigationProp<HomeTabParamList, 'Search'>;

export function SearchScreen() {
  const navigation = useNavigation<SearchScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults>({ episodes: [], series: [] });
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const runSearch = useCallback(async () => {
    if (!query.trim()) {
      setResults({ episodes: [], series: [] });
      setSearched(false);
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    setSearched(true);
    try {
      const data = await searchEpisodesAndSeries(query.trim());
      setResults(data);
    } catch (e) {
      console.error(e);
      setResults({ episodes: [], series: [] });
    } finally {
      setLoading(false);
    }
  }, [query]);

  const renderSeriesItem = ({ item }: { item: Series }) => (
    <TouchableOpacity
      style={styles.resultCard}
                      onPress={() =>
                        (navigation.getParent() as any)?.navigate('ExploreTab', {
                          screen: 'SeriesDetail',
                          params: { seriesId: item.id },
                        })
                      }
      activeOpacity={0.7}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.resultImage} resizeMode="cover" />
      ) : (
        <View style={styles.resultImagePlaceholder}>
          <Layers size={24} color={colors.text.tertiary} />
        </View>
      )}
      <View style={styles.resultInfo}>
        <Text style={styles.resultType}>Series</Text>
        <Text style={styles.resultTitle} numberOfLines={2}>{item.title}</Text>
      </View>
      <ChevronRight size={20} color={colors.text.tertiary} />
    </TouchableOpacity>
  );

  const renderEpisodeItem = ({ item }: { item: Episode }) => (
    <TouchableOpacity
      style={styles.resultCard}
      onPress={() => navigation.navigate('MessageDetail', { messageId: item.id })}
      activeOpacity={0.7}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.resultImage} resizeMode="cover" />
      ) : (
        <View style={styles.resultImagePlaceholder}>
          <BookOpen size={24} color={colors.text.tertiary} />
        </View>
      )}
      <View style={styles.resultInfo}>
        <Text style={styles.resultType}>Episode</Text>
        <Text style={styles.resultTitle} numberOfLines={2}>{item.title}</Text>
        {item.speaker ? <Text style={styles.resultMeta} numberOfLines={1}>{item.speaker}</Text> : null}
      </View>
      <ChevronRight size={20} color={colors.text.tertiary} />
    </TouchableOpacity>
  );

  const hasResults = results.episodes.length > 0 || results.series.length > 0;
  const emptySearch = searched && !loading && !hasResults && query.trim().length > 0;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScreenHeader title="Search" onPressBack={() => navigation.goBack()} />
      <View style={styles.searchRow}>
        <View style={styles.inputWrap}>
          <SearchIcon size={20} color={colors.text.tertiary} style={styles.searchIcon} />
          <TextInput
            style={styles.input}
            placeholder="Episodes and series..."
            placeholderTextColor={colors.text.tertiary}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={runSearch}
            returnKeyType="search"
            autoCorrect={false}
          />
        </View>
        <TouchableOpacity style={styles.searchButton} onPress={runSearch}>
          <Text style={styles.searchButtonText}>Search</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary[500]} />
        </View>
      ) : emptySearch ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>No results for "{query}"</Text>
        </View>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {results.series.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Series</Text>
              {results.series.map((s) => renderSeriesItem({ item: s }))}
            </View>
          )}
          {results.episodes.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Episodes</Text>
              {results.episodes.map((e) => renderEpisodeItem({ item: e }))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.secondary,
  },
  searchRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    alignItems: 'center',
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.gray[200],
    paddingHorizontal: spacing.md,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: typography.fontSize.base,
    color: colors.text.primary,
  },
  searchButton: {
    backgroundColor: colors.primary[500],
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
  },
  searchButtonText: {
    color: colors.text.inverse,
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: typography.fontSize.base,
    color: colors.text.tertiary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing['2xl'],
  },
  section: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.tertiary,
    marginBottom: spacing.sm,
  },
  resultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  resultImage: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.sm,
  },
  resultImagePlaceholder: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.gray[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  resultType: {
    fontSize: typography.fontSize.xs,
    color: colors.text.tertiary,
    marginBottom: 2,
  },
  resultTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },
  resultMeta: {
    fontSize: typography.fontSize.sm,
    color: colors.text.secondary,
    marginTop: 2,
  },
});
