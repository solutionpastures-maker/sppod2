import { Platform, Vibration } from 'react-native';
import { Announcement, PrayerLineConfig } from '../types/models';

// Lazy import — older/dev clients may lack the native module
let Notifications: any = null;
let notificationsAvailable = false;

const ANDROID_CHANNELS = {
  announcements: 'announcements_v2',
  prayerLine: 'prayer_line_v2',
  hub: 'church_hub_v2',
} as const;

try {
  const notificationsModule = require('expo-notifications');

  if (notificationsModule && typeof notificationsModule.setNotificationHandler === 'function') {
    Notifications = notificationsModule;
    notificationsAvailable = true;

    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldShowBanner: true,
          shouldShowList: true,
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
  console.warn(
    'expo-notifications native module not available (requires development build). Error:',
    error?.message || error
  );
  notificationsAvailable = false;
  Notifications = null;
}

function withSound(content: Record<string, unknown>) {
  return {
    ...content,
    sound: 'default',
    ...(Platform.OS === 'android'
      ? { priority: Notifications?.AndroidNotificationPriority?.HIGH }
      : {}),
  };
}

/** Current expo-notifications date trigger shape (Date alone is deprecated). */
function dateTrigger(when: Date, channelId?: string) {
  return {
    type: 'date' as const,
    date: when.getTime(),
    ...(Platform.OS === 'android' ? { channelId: channelId || ANDROID_CHANNELS.hub } : {}),
  };
}

/**
 * Prefer time-interval for events in the next day — Android is more reliable
 * with intervals than distant calendar/date alarms for short tests.
 */
function triggerFor(when: Date, channelId?: string) {
  const ms = when.getTime() - Date.now();
  if (ms <= 0) return null;
  const channel =
    Platform.OS === 'android' ? { channelId: channelId || ANDROID_CHANNELS.hub } : {};

  if (ms <= 24 * 60 * 60 * 1000) {
    return {
      type: 'timeInterval' as const,
      seconds: Math.max(1, Math.ceil(ms / 1000)),
      repeats: false,
      ...channel,
    };
  }

  return dateTrigger(when, channelId);
}

async function scheduleAt(
  identifier: string,
  content: Record<string, unknown>,
  when: Date,
  channelId?: string
): Promise<boolean> {
  if (!notificationsAvailable || !Notifications) return false;
  const trigger = triggerFor(when, channelId);
  if (!trigger) return false;
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: withSound(content),
    trigger,
  });
  return true;
}

async function cancelScheduledIds(ids: string[]): Promise<void> {
  if (!notificationsAvailable || !Notifications) return;
  const cancelOne =
    typeof Notifications.cancelScheduledNotificationAsync === 'function'
      ? Notifications.cancelScheduledNotificationAsync.bind(Notifications)
      : null;
  if (!cancelOne) return;

  await Promise.all(
    ids.map(async (id) => {
      try {
        await cancelOne(id);
      } catch {
        /* missing id is fine */
      }
    })
  );
}

async function ensureAndroidChannels(): Promise<void> {
  if (!notificationsAvailable || !Notifications || Platform.OS !== 'android') return;

  const base = {
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    enableVibrate: true,
    enableLights: true,
    showBadge: true,
    sound: 'default',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC,
  };

  await Notifications.setNotificationChannelAsync(ANDROID_CHANNELS.announcements, {
    ...base,
    name: 'Announcements',
    lightColor: '#FF231F7C',
    description: 'Church announcements and event reminders',
  });
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNELS.prayerLine, {
    ...base,
    name: 'Prayer Line',
    lightColor: '#6366F1',
    description: 'Prayer line reminders and session alerts',
  });
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNELS.hub, {
    ...base,
    name: 'Church updates',
    lightColor: '#B8956C',
    description: 'Live teachings, devotionals, series, and replies',
  });
}

/**
 * Request notification permissions (includes sound on iOS).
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
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
          allowDisplayInCarPlay: false,
        },
      });
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Notification permissions not granted');
      return false;
    }

    await ensureAndroidChannels();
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
  // Weekly packs (or any row with day activities) use per-day reminders.
  if (announcement.type === 'weekly' || (announcement.days?.length ?? 0) > 0) return;

  try {
    await ensureAndroidChannels();
    const scheduledDate = new Date(announcement.scheduledAt);
    const now = new Date();

    if (scheduledDate <= now) {
      console.log(
        `Announcement ${announcement.id} scheduled date has passed (${scheduledDate.toISOString()}), skipping due reminder`
      );
      return;
    }

    await cancelAnnouncementNotifications(announcement.id);

    const notificationId = `announcement_${announcement.id}`;
    const channel = ANDROID_CHANNELS.announcements;
    const eventName = announcement.title.trim() || 'Event';
    const whenLine = formatEventClock(scheduledDate);
    const data = { announcementId: announcement.id, type: 'reminder' as const };

    const oneDayBefore = new Date(scheduledDate);
    oneDayBefore.setDate(oneDayBefore.getDate() - 1);
    if (oneDayBefore > now) {
      await scheduleAt(
        `${notificationId}_1day`,
        {
          title: `${eventName} tomorrow`,
          body: whenLine,
          data,
        },
        oneDayBefore,
        channel
      );
    }

    const oneHourBefore = new Date(scheduledDate);
    oneHourBefore.setHours(oneHourBefore.getHours() - 1);
    if (oneHourBefore > now) {
      await scheduleAt(
        `${notificationId}_1hour`,
        {
          title: `${eventName} in 1 hour`,
          body: whenLine,
          data,
        },
        oneHourBefore,
        channel
      );
    }

    const fifteenMinBefore = new Date(scheduledDate.getTime() - 15 * 60 * 1000);
    if (fifteenMinBefore > now) {
      await scheduleAt(
        `${notificationId}_15min`,
        {
          title: `${eventName} in 15 minutes`,
          body: whenLine,
          data,
        },
        fifteenMinBefore,
        channel
      );
    }

    const scheduled = await scheduleAt(
      `${notificationId}_on_time`,
      {
        title: `It's time — ${eventName}`,
        body: whenLine,
        data: { announcementId: announcement.id, type: 'announcement' },
      },
      scheduledDate,
      channel
    );

    console.log(
      scheduled
        ? `Scheduled due reminder for announcement ${announcement.id} at ${scheduledDate.toISOString()}`
        : `Could not schedule due reminder for announcement ${announcement.id}`
    );
  } catch (error) {
    console.error('Error scheduling announcement notifications:', error);
  }
};

export const cancelAnnouncementNotifications = async (announcementId: string): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    const notificationId = `announcement_${announcementId}`;
    await cancelScheduledIds([
      `${notificationId}_1day`,
      `${notificationId}_1hour`,
      `${notificationId}_15min`,
      `${notificationId}_on_time`,
    ]);
  } catch (error) {
    console.error('Error canceling announcement notifications:', error);
  }
};

export const cancelAllNotifications = async (): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error canceling all notifications:', error);
  }
};

export const getScheduledNotifications = async (): Promise<any[]> => {
  if (!notificationsAvailable || !Notifications) return [];

  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error getting scheduled notifications:', error);
    return [];
  }
};

export const schedulePrayerLineNotifications = async (
  config: PrayerLineConfig
): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    await ensureAndroidChannels();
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
        content: withSound({
          title: 'Prayer Line Starting Soon',
          body: `${config.title} begins in one hour. Get ready to join.`,
          data: { prayerLineConfigId: config.id, type: 'prayer_line_reminder' },
        }),
        trigger: dateTrigger(oneHourBefore, ANDROID_CHANNELS.prayerLine),
      });
    }

    const fifteenMinBefore = new Date(sessionAt);
    fifteenMinBefore.setMinutes(fifteenMinBefore.getMinutes() - 15);
    if (fifteenMinBefore > now) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${baseId}_15min`,
        content: withSound({
          title: 'Prayer Line Almost Live',
          body: 'Join the prayer line in 15 minutes.',
          data: { prayerLineConfigId: config.id, type: 'prayer_line_reminder' },
        }),
        trigger: dateTrigger(fifteenMinBefore, ANDROID_CHANNELS.prayerLine),
      });
    }

    await Notifications.scheduleNotificationAsync({
      identifier: `${baseId}_live`,
      content: withSound({
        title: 'Prayer Line Is Live',
        body: `Tap to join ${config.title} now.`,
        data: { prayerLineConfigId: config.id, type: 'prayer_line_live' },
      }),
      trigger: dateTrigger(sessionAt, ANDROID_CHANNELS.prayerLine),
    });
  } catch (error) {
    console.error('Error scheduling prayer line notifications:', error);
  }
};

export const cancelPrayerLineNotifications = async (configId: string): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    const baseId = `prayer_line_${configId}`;
    await cancelScheduledIds([`${baseId}_1hour`, `${baseId}_15min`, `${baseId}_live`]);
  } catch (error) {
    console.error('Error canceling prayer line notifications:', error);
  }
};

export const notifyPrayerDesignUpdated = async (title: string): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    await ensureAndroidChannels();
    await Notifications.scheduleNotificationAsync({
      content: withSound({
        title: 'New Night Prayer Design',
        body: title,
        data: { type: 'prayer_line_design' },
      }),
      trigger: null,
    });
  } catch (error) {
    console.error('Error sending prayer design notification:', error);
  }
};

export const presentHubNotification = async (
  title: string,
  body?: string,
  data?: Record<string, unknown>
) => {
  if (!notificationsAvailable || !Notifications) return;
  try {
    await ensureAndroidChannels();
    await Notifications.scheduleNotificationAsync({
      content: withSound({
        title,
        body: body || '',
        data: data || {},
      }),
      trigger: null,
    });
    try {
      Vibration.vibrate(Platform.OS === 'android' ? [0, 180, 80, 180] : 120);
    } catch {
      /* optional */
    }
  } catch (error) {
    console.error('Error presenting hub notification:', error);
  }
};

function formatEventClock(when: Date): string {
  try {
    return when.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    const h = when.getHours();
    const m = String(when.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${m} ${ampm}`;
  }
}

function activityReminderCopy(
  eventName: string,
  startsAt: Date,
  location?: string | null
): { title: string; whenLine: string } {
  const name = eventName.trim() || 'Event';
  const time = formatEventClock(startsAt);
  const where = location?.trim() ? ` · ${location.trim()}` : '';
  return {
    title: name,
    whenLine: `${time}${where}`,
  };
}

export const scheduleActivityEventNotifications = async (activity: {
  announcementId: string;
  day: string;
  title: string;
  startsAt: Date;
  location?: string | null;
}): Promise<void> => {
  if (!notificationsAvailable || !Notifications) return;

  try {
    await ensureAndroidChannels();
    const startsAt = new Date(activity.startsAt);
    const now = new Date();
    if (startsAt <= now) {
      console.log(
        `Activity ${activity.day} for ${activity.announcementId} already started (${startsAt.toISOString()}), skip due reminder`
      );
      return;
    }

    const baseId = `activity_${activity.announcementId}_${activity.day}`;
    await cancelScheduledIds([
      `${baseId}_1day`,
      `${baseId}_1hour`,
      `${baseId}_15min`,
      `${baseId}_on_time`,
    ]);

    const { title: eventName, whenLine } = activityReminderCopy(
      activity.title,
      startsAt,
      activity.location
    );
    const data = {
      announcementId: activity.announcementId,
      type: 'activity_event',
      day: activity.day,
    };
    const channel = ANDROID_CHANNELS.announcements;

    const oneDayBefore = new Date(startsAt);
    oneDayBefore.setDate(oneDayBefore.getDate() - 1);
    if (oneDayBefore > now) {
      await scheduleAt(
        `${baseId}_1day`,
        {
          title: `${eventName} tomorrow`,
          body: whenLine,
          data,
        },
        oneDayBefore,
        channel
      );
    }

    const oneHourBefore = new Date(startsAt);
    oneHourBefore.setHours(oneHourBefore.getHours() - 1);
    if (oneHourBefore > now) {
      await scheduleAt(
        `${baseId}_1hour`,
        {
          title: `${eventName} in 1 hour`,
          body: whenLine,
          data,
        },
        oneHourBefore,
        channel
      );
    }

    const fifteenMinBefore = new Date(startsAt.getTime() - 15 * 60 * 1000);
    if (fifteenMinBefore > now) {
      await scheduleAt(
        `${baseId}_15min`,
        {
          title: `${eventName} in 15 minutes`,
          body: whenLine,
          data,
        },
        fifteenMinBefore,
        channel
      );
    }

    const scheduled = await scheduleAt(
      `${baseId}_on_time`,
      {
        title: `It's time — ${eventName}`,
        body: whenLine,
        data,
      },
      startsAt,
      channel
    );

    console.log(
      scheduled
        ? `Scheduled due reminder for ${eventName} (${activity.day}) at ${startsAt.toISOString()} (${Math.round((startsAt.getTime() - now.getTime()) / 1000)}s)`
        : `Failed to schedule due reminder for ${activity.day}`
    );
  } catch (error) {
    console.error('Error scheduling activity event notifications:', error);
  }
};
