import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MessageSquare, Pin, Calendar, ChevronRight, Bell, Megaphone } from 'lucide-react-native';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { colors, typography, spacing, borderRadius, shadows, gradients } from '../constants/theme';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';

type MessagesScreenNavigationProp = NativeStackNavigationProp<{
  MessagesMain: undefined;
  AnnouncementDetail: { announcementId: string };
}, 'MessagesMain'>;

export function MessagesScreen() {
  const navigation = useNavigation<MessagesScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const { data: announcementsData = [], isLoading, isError, refetch, isRefetching } = useAnnouncements();

  if (isError) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <ErrorState onRetry={() => refetch()} message="Failed to load announcements." />
      </View>
    );
  }

  const announcements = useMemo(() => {
    return [...announcementsData].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.scheduledAt.getTime() - a.scheduledAt.getTime();
    });
  }, [announcementsData]);

  const onRefresh = async () => {
    await refetch();
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      if (hours === 0) {
        const minutes = Math.floor(diff / (1000 * 60));
        return minutes <= 1 ? 'Just now' : `${minutes}m ago`;
      }
      return hours === 1 ? '1h ago' : `${hours}h ago`;
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return `${days}d ago`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const pinnedAnnouncements = announcements.filter(a => a.pinned);
  const regularAnnouncements = announcements.filter(a => !a.pinned);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Gradient Header */}
      <LinearGradient
        colors={[colors.accent[50], colors.background.secondary]}
        style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerSubtitle}>Stay Updated</Text>
            <Text style={styles.headerTitle}>Announcements</Text>
          </View>
          <View style={styles.bellIcon}>
            <Bell size={22} color={colors.accent[600]} />
            {announcements.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{announcements.length}</Text>
              </View>
            )}
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.primary[500]}
            colors={[colors.primary[500]]}
          />
        }>
        
        {/* Pinned Announcements */}
        {pinnedAnnouncements.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Pin size={18} color={colors.accent[500]} />
              <Text style={styles.sectionTitle}>Pinned</Text>
            </View>
            {pinnedAnnouncements.map((announcement) => (
              <TouchableOpacity
                key={announcement.id}
                style={[styles.announcementCard, styles.pinnedCard]}
                activeOpacity={0.95}
                onPress={() => {
                  navigation.navigate('AnnouncementDetail', { announcementId: announcement.id });
                }}>
                <LinearGradient
                  colors={[colors.accent[50], colors.accent[100]]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cardGradient}>
                  <View style={styles.cardHeader}>
                    <View style={styles.pinnedBadge}>
                      <Pin size={12} color={colors.accent[600]} fill={colors.accent[600]} />
                      <Text style={styles.pinnedBadgeText}>PINNED</Text>
                    </View>
                    <Text style={styles.cardDate}>{formatDate(announcement.scheduledAt)}</Text>
                  </View>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {announcement.title}
                  </Text>
                  <Text style={styles.cardBody} numberOfLines={3}>
                    {announcement.body}
                  </Text>
                  <View style={styles.cardFooter}>
                    <View style={styles.readMore}>
                      <Text style={styles.readMoreText}>Read more</Text>
                      <ChevronRight size={16} color={colors.accent[600]} />
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Regular Announcements */}
        {regularAnnouncements.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Megaphone size={18} color={colors.primary[500]} />
              <Text style={styles.sectionTitle}>All Announcements</Text>
            </View>
            {regularAnnouncements.map((announcement) => (
              <TouchableOpacity
                key={announcement.id}
                style={styles.announcementCard}
                activeOpacity={0.95}
                onPress={() => {
                  navigation.navigate('AnnouncementDetail', { announcementId: announcement.id });
                }}>
                <View style={styles.cardIconContainer}>
                  <LinearGradient
                    colors={gradients.primary}
                    style={styles.cardIcon}>
                    <MessageSquare size={20} color={colors.background.primary} />
                  </LinearGradient>
                </View>
                <View style={styles.cardContent}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {announcement.title}
                    </Text>
                    <ChevronRight size={18} color={colors.text.tertiary} />
                  </View>
                  <Text style={styles.cardBody} numberOfLines={2}>
                    {announcement.body}
                  </Text>
                  <View style={styles.cardMeta}>
                    <Calendar size={12} color={colors.text.tertiary} />
                    <Text style={styles.cardMetaText}>
                      {formatDate(announcement.scheduledAt)}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Empty State */}
        {announcements.length === 0 && !isLoading && (
          <EmptyState
            icon={
              <LinearGradient
                colors={gradients.primary as readonly [string, string, ...string[]]}
                style={styles.emptyIcon}>
                <Megaphone size={48} color={colors.background.primary} />
              </LinearGradient>
            }
            title="No Announcements"
            subtitle="Check back later for updates and church announcements"
          />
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
  bellIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.background.primary,
    ...shadows.md,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: colors.accent[500],
    width: 20,
    height: 20,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background.primary,
  },
  badgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.background.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing['2xl'],
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
  },
  announcementCard: {
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.background.primary,
    ...shadows.md,
    overflow: 'hidden',
  },
  pinnedCard: {
    borderWidth: 2,
    borderColor: colors.accent[200],
  },
  cardGradient: {
    padding: spacing.lg,
  },
  cardIconContainer: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
  },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    padding: spacing.lg,
    paddingLeft: 70,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  pinnedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  pinnedBadgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
    color: colors.accent[600],
    letterSpacing: 0.5,
  },
  cardDate: {
    fontSize: typography.fontSize.xs,
    color: colors.text.tertiary,
  },
  cardTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  cardBody: {
    fontSize: typography.fontSize.base,
    lineHeight: typography.lineHeight.relaxed * typography.fontSize.base,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray[200],
  },
  readMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  readMoreText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.accent[600],
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  cardMetaText: {
    fontSize: typography.fontSize.xs,
    color: colors.text.tertiary,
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
});
