import { Platform } from 'react-native';
import { Announcement, PrayerLineConfig } from '../types/models';

// Lazy import to avoid errors if native module isn't available
let Notifications: any = null;
let notificationsAvailable = false;

// Try to import and initialize notifications
// This will fail gracefully if the native module isn't available
try {
  // Use require to handle missing native module gracefully
  // The error might be thrown during module evaluation or when accessing native methods
  const notificationsModule = require('expo-notifications');
  
  // Check if the module has the expected methods
  if (notificationsModule && typeof notificationsModule.setNotificationHandler === 'function') {
    Notifications = notificationsModule;
    notificationsAvailable = true;

    // Configure notification behavior
    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
        }),
      });
    } catch (error) {
      console.warn('Failed to set notification handler:', error);
      notificationsAvailable = false;
      Notifications = null;
    }
  } else {
    console.warn('expo-notifications module loaded but methods not available');
    notificationsAvailable = false;
  }
} catch (error: any) {
  // Catch any errors during module loading or initialization
  console.warn('expo-notifications native module not available (requires development build). Error:', error?.message || error);
  notificationsAvailable = false;
  Notifications = null;
}

/**
 * Request notification permissions
 */
export const requestNotificationPermissions = async (): Promise<boolean> => {
  if (!notificationsAvailable || !Notifications) {
    console.log('Notifications not available (requires development build)');
    return false;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Notification permissions not granted');
      return false;
    }

    // Configure notification channel for Android
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('announcements', {
        name: 'Announcements',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
        sound: 'default',
      });
      await Notifications.setNotificationChannelAsync('prayer_line', {
        name: 'Prayer Line',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#6366F1',
        sound: 'default',
      });
    }

    return true;
  } catch (error) {
    console.error('Error requesting notification permissions:', error);
    notificationsAvailable = false;
    return false;
  }
};

/**
 * Schedule a notification for an announcement
 * Schedules notifications 1 day before, 1 hour before, and at the scheduled time
 */
export const scheduleAnnouncementNotifications = async (
  announcement: Announcement
): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    const scheduledDate = new Date(announcement.scheduledAt);
    const now = new Date();

    // Don't schedule if the date has already passed
    if (scheduledDate <= now) {
      console.log(`Announcement ${announcement.id} scheduled date has passed, skipping notification`);
      return;
    }

    // Cancel any existing notifications for this announcement
    await cancelAnnouncementNotifications(announcement.id);

    const notificationId = `announcement_${announcement.id}`;

    // Schedule notification 1 day before
    const oneDayBefore = new Date(scheduledDate);
    oneDayBefore.setDate(oneDayBefore.getDate() - 1);
    if (oneDayBefore > now) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${notificationId}_1day`,
        content: {
          title: 'Upcoming Event Tomorrow',
          body: announcement.title,
          data: { announcementId: announcement.id, type: 'reminder' },
          sound: true,
        },
        trigger: oneDayBefore,
      });
    }

    // Schedule notification 1 hour before
    const oneHourBefore = new Date(scheduledDate);
    oneHourBefore.setHours(oneHourBefore.getHours() - 1);
    if (oneHourBefore > now) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${notificationId}_1hour`,
        content: {
          title: 'Event Starting Soon',
          body: announcement.title,
          data: { announcementId: announcement.id, type: 'reminder' },
          sound: true,
        },
        trigger: oneHourBefore,
      });
    }

    // Schedule notification at the scheduled time
    await Notifications.scheduleNotificationAsync({
      identifier: `${notificationId}_on_time`,
      content: {
        title: announcement.title,
        body: announcement.body,
        data: { announcementId: announcement.id, type: 'announcement' },
        sound: true,
      },
      trigger: scheduledDate,
    });

    console.log(`Scheduled notifications for announcement ${announcement.id}`);
  } catch (error) {
    console.error('Error scheduling announcement notifications:', error);
  }
};

/**
 * Cancel all notifications for an announcement
 */
export const cancelAnnouncementNotifications = async (announcementId: string): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    const notificationId = `announcement_${announcementId}`;
    const identifiers = [
      `${notificationId}_1day`,
      `${notificationId}_1hour`,
      `${notificationId}_on_time`,
    ];

    await Notifications.cancelScheduledNotificationsAsync(identifiers);
  } catch (error) {
    console.error('Error canceling announcement notifications:', error);
  }
};

/**
 * Cancel all scheduled notifications
 */
export const cancelAllNotifications = async (): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error canceling all notifications:', error);
  }
};

/**
 * Get all scheduled notifications
 */
export const getScheduledNotifications = async (): Promise<any[]> => {
  if (!notificationsAvailable || !Notifications) return [];

  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error getting scheduled notifications:', error);
    return [];
  }
};

/**
 * Schedule reminders for an upcoming prayer line session
 */
export const schedulePrayerLineNotifications = async (
  config: PrayerLineConfig
): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    const sessionAt = new Date(config.sessionStartsAt);
    const now = new Date();

    if (sessionAt <= now) return;

    await cancelPrayerLineNotifications(config.id);

    const baseId = `prayer_line_${config.id}`;

    const oneHourBefore = new Date(sessionAt);
    oneHourBefore.setHours(oneHourBefore.getHours() - 1);
    if (oneHourBefore > now) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${baseId}_1hour`,
        content: {
          title: 'Prayer Line Starting Soon',
          body: `${config.title} begins in one hour. Get ready to join.`,
          data: { prayerLineConfigId: config.id, type: 'prayer_line_reminder' },
          sound: true,
          ...(Platform.OS === 'android' ? { channelId: 'prayer_line' } : {}),
        },
        trigger: oneHourBefore,
      });
    }

    const fifteenMinBefore = new Date(sessionAt);
    fifteenMinBefore.setMinutes(fifteenMinBefore.getMinutes() - 15);
    if (fifteenMinBefore > now) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${baseId}_15min`,
        content: {
          title: 'Prayer Line Almost Live',
          body: 'Join the prayer line in 15 minutes.',
          data: { prayerLineConfigId: config.id, type: 'prayer_line_reminder' },
          sound: true,
          ...(Platform.OS === 'android' ? { channelId: 'prayer_line' } : {}),
        },
        trigger: fifteenMinBefore,
      });
    }

    await Notifications.scheduleNotificationAsync({
      identifier: `${baseId}_live`,
      content: {
        title: 'Prayer Line Is Live',
        body: `Tap to join ${config.title} now.`,
        data: { prayerLineConfigId: config.id, type: 'prayer_line_live' },
        sound: true,
        ...(Platform.OS === 'android' ? { channelId: 'prayer_line' } : {}),
      },
      trigger: sessionAt,
    });
  } catch (error) {
    console.error('Error scheduling prayer line notifications:', error);
  }
};

export const cancelPrayerLineNotifications = async (configId: string): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    const baseId = `prayer_line_${configId}`;
    await Notifications.cancelScheduledNotificationsAsync([
      `${baseId}_1hour`,
      `${baseId}_15min`,
      `${baseId}_live`,
    ]);
  } catch (error) {
    console.error('Error canceling prayer line notifications:', error);
  }
};

/**
 * Immediate local notification when night prayer design is updated
 */
export const notifyPrayerDesignUpdated = async (title: string): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'New Night Prayer Design',
        body: title,
        data: { type: 'prayer_line_design' },
        sound: true,
        ...(Platform.OS === 'android' ? { channelId: 'prayer_line' } : {}),
      },
      trigger: null,
    });
  } catch (error) {
    console.error('Error sending prayer design notification:', error);
  }
};

