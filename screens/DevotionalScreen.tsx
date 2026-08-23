import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, BookOpen, Heart, ChevronRight } from 'lucide-react-native';
import { useDevotionals, useDevotionalById } from '../hooks/useDevotionals';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { DevotionalTabParamList } from '../types/navigation';
import { colors, spacing } from '../constants/theme';
import { SkeletonPlaceholder } from '../components/SkeletonPlaceholder';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';

const { width } = Dimensions.get('window');

type DevotionalScreenNavigationProp = NativeStackNavigationProp<DevotionalTabParamList, 'DevotionalMain'>;

export function DevotionalScreen() {
  const navigation = useNavigation<DevotionalScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const { data: devotionals = [], isLoading, isError, refetch } = useDevotionals();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (isError) {
    return (
      <View style={styles.container}>
        <ErrorState onRetry={() => refetch()} message="Failed to load devotionals." />
      </View>
    );
  }

  // Get today's devotional (most recent)
  const currentDevotional = useMemo(() => {
    if (devotionals.length === 0) return null;
    // Get the most recent devotional (closest to today)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return devotionals
      .filter(d => new Date(d.publishedAt) <= today)
      .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())[0] || devotionals[0];
  }, [devotionals]);

  // Get previous devotionals (excluding today's)
  const previousDevotionals = useMemo(() => {
    if (!currentDevotional) return devotionals;
    return devotionals.filter(d => d.id !== currentDevotional.id);
  }, [devotionals, currentDevotional]);

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <View style={styles.skeletonHeader}>
            <SkeletonPlaceholder width={160} height={24} style={{ marginBottom: 4 }} />
            <SkeletonPlaceholder width={200} height={18} />
          </View>
          <SkeletonPlaceholder height={120} style={{ marginTop: 24, marginBottom: 16 }} borderRadius={12} />
          {[1, 2, 3].map((i) => (
            <SkeletonPlaceholder key={i} height={80} style={{ marginBottom: 12 }} borderRadius={12} />
          ))}
        </View>
      </View>
    );
  }

  if (!currentDevotional) {
    return (
      <View style={styles.container}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary[500]} />
          }>
          <View style={[styles.header, { paddingTop: insets.top }]}>
            <View>
              <Text style={styles.title}>Daily Devotional</Text>
              <Text style={styles.subtitle}>Nourish your soul daily</Text>
            </View>
            <View style={styles.calendarIcon}>
              <Calendar size={24} color={colors.primary[500]} />
            </View>
          </View>
          <EmptyState
            icon={<BookOpen size={64} color={colors.text.tertiary} />}
            title="No devotionals available"
            subtitle="Check back soon for daily devotionals"
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary[500]} />
        }>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <View>
            <Text style={styles.title}>Daily Devotional</Text>
            <Text style={styles.subtitle}>Nourish your soul daily</Text>
          </View>
          <View style={styles.calendarIcon}>
            <Calendar size={24} color={colors.primary[500]} />
          </View>
        </View>

        {/* Today's Devotional Card */}
        <View style={styles.heroCard}>
          {currentDevotional.imageUrl && (
            <Image
              source={{ uri: currentDevotional.imageUrl }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          )}
          <View style={styles.heroHeader}>
            <View style={styles.dateBadge}>
              <Calendar size={14} color={colors.primary[500]} />
              <Text style={styles.dateText}>{formatDate(currentDevotional.publishedAt)}</Text>
            </View>
            <Text style={styles.heroTitle}>{currentDevotional.title}</Text>
          </View>

          {currentDevotional.verse && (
            <View style={styles.verseContainer}>
              <View style={styles.verseHeader}>
                <BookOpen size={16} color={colors.primary[500]} />
                <Text style={styles.verseReference}>{currentDevotional.verse}</Text>
              </View>
            </View>
          )}

          <View style={styles.contentSection}>
            <Text style={styles.contentText}>{currentDevotional.content}</Text>
          </View>

          {currentDevotional.author && (
            <View style={styles.authorSection}>
              <Text style={styles.authorText}>— {currentDevotional.author}</Text>
            </View>
          )}
        </View>

        {/* Previous Devotionals */}
        {previousDevotionals.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Previous Devotionals</Text>
            {previousDevotionals.map((devotional) => (
              <TouchableOpacity
                key={devotional.id}
                style={styles.devotionalCard}
                activeOpacity={0.7}
                onPress={() => {
                  navigation.navigate('DevotionalDetail' as any, { devotionalId: devotional.id });
                }}>
                <View style={styles.devotionalHeader}>
                  <View style={styles.devotionalDate}>
                    <Calendar size={12} color={colors.text.tertiary} />
                    <Text style={styles.devotionalDateText}>{formatDate(devotional.publishedAt)}</Text>
                  </View>
                  <ChevronRight size={16} color={colors.text.tertiary} />
                </View>
                <Text style={styles.devotionalTitle}>{devotional.title}</Text>
                {devotional.verse && (
                  <Text style={styles.devotionalVerse}>{devotional.verse}</Text>
                )}
                {devotional.author && (
                  <Text style={styles.devotionalAuthor}>{devotional.author}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text.primary,
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray[600],
    marginTop: 2,
  },
  calendarIcon: {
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
    backgroundColor: '#fff',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  heroHeader: {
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
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary[500],
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text.primary,
    lineHeight: 28,
  },
  verseContainer: {
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary[500],
  },
  verseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  verseReference: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary[500],
  },
  verseText: {
    fontSize: 15,
    lineHeight: 24,
    color: colors.text.primary,
    fontStyle: 'italic',
  },
  contentSection: {
    marginBottom: 20,
  },
  contentText: {
    fontSize: 15,
    lineHeight: 24,
    color: colors.gray[600],
  },
  prayerSection: {
    backgroundColor: colors.accent[100],
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  prayerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  prayerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.error,
  },
  prayerText: {
    fontSize: 15,
    lineHeight: 24,
    color: colors.accent[800],
  },
  authorSection: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
  },
  authorText: {
    fontSize: 13,
    color: colors.gray[500],
    fontStyle: 'italic',
  },
  section: {
    paddingHorizontal: 24,
    marginTop: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 16,
  },
  devotionalCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  devotionalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  devotionalDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  devotionalDateText: {
    fontSize: 12,
    color: colors.text.tertiary,
  },
  devotionalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  devotionalVerse: {
    fontSize: 13,
    color: colors.primary[500],
    fontWeight: '500',
    marginTop: 4,
  },
  devotionalAuthor: {
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 4,
    fontStyle: 'italic',
  },
  heroImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
  loadingContainer: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: 60,
  },
  skeletonHeader: {
    marginBottom: 8,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.gray[600],
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.gray[600],
    textAlign: 'center',
  },
});

