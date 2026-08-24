import React, { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications, notificationKeys } from '../hooks/useNotifications';
import { announcementKeys } from '../hooks/useAnnouncements';
import { subscribeNotifications } from '../services/notificationsService';
import { presentHubNotification } from '../services/notificationService';
import { getAnnouncements } from '../services/announcementsService';

export function NotificationListener() {
  const { user, userProfile } = useAuth();
  const queryClient = useQueryClient();
  const { data: items = [] } = useNotifications();
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    const unsub = subscribeNotifications(() => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      // New announcement hub rows should also refresh local due-time schedules.
      queryClient.invalidateQueries({ queryKey: announcementKeys.all });
      void getAnnouncements().catch(() => undefined);
    });
    return unsub;
  }, [queryClient]);

  useEffect(() => {
    // Keep due-time schedules fresh while the app is open.
    void getAnnouncements().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!items.length) return;
    const newest = items[0];
    if (seen.current.has(newest.id)) return;
    if (seen.current.size === 0) {
      items.forEach((item) => seen.current.add(item.id));
      return;
    }
    seen.current.add(newest.id);
    if (user && userProfile?.prefs?.notifications !== false) {
      void presentHubNotification(newest.title, newest.body, newest.data);
    }
    // When a new announcement lands in the hub, reschedule its due reminders.
    if (newest.data?.announcementId || newest.type === 'announcement') {
      void getAnnouncements().catch(() => undefined);
    }
  }, [items, user, userProfile?.prefs?.notifications]);

  return null;
}
