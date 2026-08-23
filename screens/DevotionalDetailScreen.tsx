import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { DevotionalTabParamList } from '../types/navigation';
import { Calendar, BookOpen } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors } from '../constants/theme';
import { ErrorState } from '../components/ErrorState';
import { useDevotionalById } from '../hooks/useDevotionals';
import { DevotionalEngagePanel } from '../components/DevotionalEngagePanel';

type DevotionalDetailNavigationProp = NativeStackNavigationProp<DevotionalTabParamList, 'DevotionalDetail'>;
type DevotionalDetailRouteProp = {
  key: string;
  name: 'DevotionalDetail';
  params: { devotionalId: string };
};

export function DevotionalDetailScreen() {
  const navigation = useNavigation<DevotionalDetailNavigationProp>();
  const route = useRoute<DevotionalDetailRouteProp>();
  const { devotionalId } = route.params;
  const { data: devotional, isLoading, isError, refetch } = useDevotionalById(devotionalId);

  if (isError) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Devotional" onPressBack={() => navigation.goBack()} />
        <ErrorState onRetry={() => refetch()} message="Failed to load devotional." />
      </View>
    );
  }

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Devotional" onPressBack={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary[500]} />
        </View>
      </View>
    );
  }

  if (!devotional) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Devotional" onPressBack={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>Devotional not found</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Devotional" onPressBack={() => navigation.goBack()} />

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {devotional.imageUrl && (
          <Image source={{ uri: devotional.imageUrl }} style={styles.image} resizeMode="cover" />
        )}

        <View style={styles.dateBadge}>
          <Calendar size={14} color={colors.primary[500]} />
          <Text style={styles.dateText}>{formatDate(devotional.publishedAt)}</Text>
        </View>

        <Text style={styles.title}>{devotional.title}</Text>

        {devotional.verse && (
          <View style={styles.verseContainer}>
            <View style={styles.verseHeader}>
              <BookOpen size={16} color={colors.primary[500]} />
              <Text style={styles.verseReference}>{devotional.verse}</Text>
            </View>
          </View>
        )}

        <View style={styles.contentSection}>
          <Text style={styles.contentText}>{devotional.content}</Text>
        </View>

        {devotional.author && (
          <View style={styles.authorSection}>
            <Text style={styles.authorText}>— {devotional.author}</Text>
          </View>
        )}

        <DevotionalEngagePanel devotionalId={devotional.id} />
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
    padding: 24,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: colors.error,
  },
  image: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    marginBottom: 20,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
    gap: 6,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary[500],
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: colors.text.primary,
    lineHeight: 34,
    marginBottom: 20,
  },
  verseContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary[500],
  },
  verseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  verseReference: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary[500],
  },
  contentSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  contentText: {
    fontSize: 16,
    lineHeight: 26,
    color: colors.gray[600],
  },
  authorSection: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
  },
  authorText: {
    fontSize: 14,
    color: colors.gray[500],
    fontStyle: 'italic',
  },
});
