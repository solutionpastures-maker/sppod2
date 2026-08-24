import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Pin, Calendar, MapPin, Clock, Sparkles } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { getAnnouncementById, dayLabel } from '../services/announcementsService';
import { Announcement } from '../types/models';
import { colors, fonts, spacing, borderRadius, shadows } from '../constants/theme';
import { EventAttendButtons } from '../components/EventAttendButtons';

type AnnouncementDetailRouteProp = {
  key: string;
  name: 'AnnouncementDetail';
  params: { announcementId: string };
};

function formatWhen(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AnnouncementDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute<AnnouncementDetailRouteProp>();
  const { announcementId } = route.params;
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAnnouncement();
  }, [announcementId]);

  const loadAnnouncement = async () => {
    try {
      const data = await getAnnouncementById(announcementId);
      setAnnouncement(data);
    } catch (error) {
      console.error('Error loading announcement:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Announcement" onPressBack={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </View>
    );
  }

  if (!announcement) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Announcement" onPressBack={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <Text style={styles.errorText}>Announcement not found</Text>
        </View>
      </View>
    );
  }

  const isWeekly = announcement.type === 'weekly' && (announcement.days?.length || 0) > 0;

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={isWeekly ? 'This week' : 'Announcement'}
        onPressBack={() => navigation.goBack()}
      />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.badgeRow}>
            {announcement.pinned ? (
              <View style={styles.pinnedBadge}>
                <Pin size={12} color={colors.warning} fill={colors.warning} />
                <Text style={styles.pinnedText}>Pinned</Text>
              </View>
            ) : null}
            <View style={[styles.typeBadge, isWeekly ? styles.typeWeekly : styles.typeSpecial]}>
              <Sparkles size={12} color={isWeekly ? colors.brown : colors.liveDeep} />
              <Text style={[styles.typeText, isWeekly ? styles.typeTextWeekly : styles.typeTextSpecial]}>
                {isWeekly ? 'Weekly activities' : 'Special'}
              </Text>
            </View>
          </View>
          <Text style={styles.title}>{announcement.title}</Text>
          <View style={styles.dateContainer}>
            <Calendar size={16} color={colors.text.tertiary} />
            <Text style={styles.date}>
              {announcement.weekStart
                ? `Week of ${new Date(announcement.weekStart + 'T12:00:00').toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}`
                : announcement.scheduledAt.toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
            </Text>
          </View>
        </View>

        {isWeekly ? (
          <View style={styles.daysList}>
            {announcement.days!.map((day) => {
              const when = formatWhen(day.startsAt);
              return (
                <View key={day.day} style={[styles.dayCard, shadows.sm]}>
                  <Text style={styles.dayName}>{dayLabel(day.day)}</Text>
                  <Text style={styles.dayText}>{day.text}</Text>
                  {when || day.location ? (
                    <View style={styles.metaRow}>
                      {when ? (
                        <View style={styles.metaChip}>
                          <Clock size={12} color={colors.gold} />
                          <Text style={styles.metaText}>{when}</Text>
                        </View>
                      ) : null}
                      {day.location ? (
                        <View style={styles.metaChip}>
                          <MapPin size={12} color={colors.gold} />
                          <Text style={styles.metaText}>{day.location}</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                  <EventAttendButtons announcementId={announcement.id} day={day.day} />
                </View>
              );
            })}
          </View>
        ) : (
          <View style={[styles.specialCard, shadows.sm]}>
            <Text style={styles.specialBody}>{announcement.body}</Text>
            <EventAttendButtons announcementId={announcement.id} day="special" />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  scrollView: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontFamily: fonts.sans, fontSize: 16, color: colors.text.tertiary },
  errorText: { fontFamily: fonts.sans, fontSize: 16, color: colors.error },
  content: { padding: spacing.lg, paddingBottom: 100 },
  header: { marginBottom: spacing.lg },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  pinnedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fffbeb',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 5,
  },
  pinnedText: { fontFamily: fonts.sansSemiBold, fontSize: 11, color: colors.warning },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 5,
  },
  typeWeekly: { backgroundColor: colors.creamDark },
  typeSpecial: { backgroundColor: colors.liveBg },
  typeText: { fontFamily: fonts.sansSemiBold, fontSize: 11 },
  typeTextWeekly: { color: colors.brown },
  typeTextSpecial: { color: colors.liveDeep },
  title: {
    fontFamily: fonts.serif,
    fontSize: 28,
    color: colors.text.primary,
    marginBottom: 12,
    lineHeight: 34,
  },
  dateContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  date: { fontFamily: fonts.sans, fontSize: 14, color: colors.text.tertiary },
  daysList: { gap: 10 },
  dayCard: {
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: 16,
  },
  dayName: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
    letterSpacing: 0.6,
    color: colors.gold,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  dayText: {
    fontFamily: fonts.serif,
    fontSize: 18,
    color: colors.text.primary,
    lineHeight: 24,
  },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.creamDark,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  metaText: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.brown },
  specialCard: {
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.xl,
    padding: 20,
  },
  specialBody: {
    fontFamily: fonts.sans,
    fontSize: 16,
    lineHeight: 26,
    color: colors.text.secondary,
  },
});
