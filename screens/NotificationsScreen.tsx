import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Bell, CheckCheck } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { EventAttendButtons } from '../components/EventAttendButtons';
import { useMarkNotificationsRead, useNotifications } from '../hooks/useNotifications';
import { colors, fonts, spacing, borderRadius } from '../constants/theme';
import type { AppNotification } from '../types/models';

function timeAgo(date: Date) {
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function isEventNotification(item: AppNotification) {
  const type = item.type || '';
  const data = item.data || {};
  return (
    Boolean(data.announcementId) ||
    type === 'announcement' ||
    type === 'activity_event' ||
    type === 'live'
  );
}

function attendanceDay(item: AppNotification): string {
  const day = item.data?.day;
  return typeof day === 'string' && day ? day : 'special';
}

export function NotificationsScreen() {
  const navigation = useNavigation<any>();
  const { data: items = [], refetch, isRefetching } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const unreadCount = items.filter((item) => !item.read).length;

  const markOne = (id: string) => {
    if (!items.find((item) => item.id === id && !item.read)) return;
    markRead.mutate([id]);
  };

  const markAll = () => {
    const unread = items.filter((item) => !item.read).map((item) => item.id);
    if (unread.length) markRead.mutate(unread);
  };

  const open = (item: AppNotification) => {
    markOne(item.id);
    const data = item.data || {};
    if (data.live || item.type === 'live') {
      navigation.navigate('HomeTab', { screen: 'Live' });
      return;
    }
    if (data.devotionalId) {
      navigation.navigate('SpiritualTab', {
        screen: 'DevotionalDetail',
        params: { devotionalId: data.devotionalId },
      });
      return;
    }
    if (data.testimonyId) {
      navigation.navigate('SpiritualTab', {
        screen: 'TestimonyDetail',
        params: { testimonyId: data.testimonyId },
      });
      return;
    }
    if (data.episodeId) {
      navigation.navigate('HomeTab', {
        screen: 'MessageDetail',
        params: { messageId: data.episodeId },
      });
      return;
    }
    if (data.seriesId) {
      navigation.navigate('ExploreTab', {
        screen: 'SeriesDetail',
        params: { seriesId: data.seriesId },
      });
      return;
    }
    if (data.announcementId) {
      navigation.navigate('HomeTab', {
        screen: 'AnnouncementDetail',
        params: { announcementId: data.announcementId },
      });
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader
        title="Notifications"
        onPressBack={() => navigation.goBack()}
        right={
          unreadCount > 0 ? (
            <TouchableOpacity onPress={markAll} hitSlop={10} style={styles.markAll}>
              <CheckCheck size={18} color={colors.gold} />
              <Text style={styles.markAllText}>Read all</Text>
            </TouchableOpacity>
          ) : null
        }
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} tintColor={colors.gold} />
        }
      >
        {items.map((item) => {
          const announcementId =
            typeof item.data?.announcementId === 'string' ? item.data.announcementId : null;
          const showAttend = Boolean(announcementId) && isEventNotification(item);

          return (
            <View key={item.id} style={[styles.row, !item.read && styles.unread]}>
              <TouchableOpacity style={styles.main} onPress={() => open(item)} activeOpacity={0.85}>
                <View style={styles.icon}>
                  <Bell size={16} color={colors.gold} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.title} numberOfLines={2}>
                      {item.title}
                    </Text>
                    {!item.read ? <View style={styles.dot} /> : null}
                  </View>
                  {item.body ? (
                    <Text style={styles.body} numberOfLines={2}>
                      {item.body}
                    </Text>
                  ) : null}
                  <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.actions}>
                {!item.read ? (
                  <TouchableOpacity onPress={() => markOne(item.id)} hitSlop={8}>
                    <Text style={styles.markRead}>Mark as read</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.readLabel}>Read</Text>
                )}
              </View>

              {showAttend && announcementId ? (
                <EventAttendButtons
                  announcementId={announcementId}
                  day={attendanceDay(item)}
                  compact
                />
              ) : null}
            </View>
          );
        })}
        {items.length === 0 ? (
          <Text style={styles.empty}>
            When teachings go live, new devotionals land, or someone replies to you, it will show up here.
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  content: { padding: spacing.lg, paddingBottom: 120 },
  markAll: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  markAllText: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.gold },
  row: {
    backgroundColor: '#fff',
    borderRadius: borderRadius.lg,
    padding: 14,
    marginBottom: 10,
  },
  unread: { borderWidth: 1, borderColor: colors.goldSoft },
  main: { flexDirection: 'row', gap: 12 },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  title: { flex: 1, fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.text.primary },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.gold,
    marginTop: 4,
  },
  body: { fontFamily: fonts.sans, fontSize: 13, color: colors.text.secondary, marginTop: 4, lineHeight: 18 },
  time: { fontFamily: fonts.sans, fontSize: 11, color: colors.text.tertiary, marginTop: 6 },
  actions: { marginTop: 8, alignItems: 'flex-start' },
  markRead: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.gold },
  readLabel: { fontFamily: fonts.sans, fontSize: 12, color: colors.text.tertiary },
  empty: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 21,
    textAlign: 'center',
    paddingVertical: 40,
  },
});
