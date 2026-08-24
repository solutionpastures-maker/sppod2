/**
 * Announcements service using Supabase
 */

import { supabase } from '../config/supabase';
import { Announcement, AnnouncementDay, UpcomingEvent } from '../types/models';
import {
  scheduleAnnouncementNotifications,
  scheduleActivityEventNotifications,
} from './notificationService';

const DAY_ORDER = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;

const DAY_LABEL: Record<string, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

function mapDays(raw: unknown): AnnouncementDay[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const row = item as Record<string, unknown>;
      const day = String(row.day || '');
      if (!DAY_ORDER.includes(day as (typeof DAY_ORDER)[number])) return null;
      return {
        day: day as AnnouncementDay['day'],
        text: String(row.text || '').trim(),
        startsAt: (row.startsAt as string) || null,
        location: (row.location as string) || null,
      };
    })
    .filter((d): d is AnnouncementDay => Boolean(d && d.text));
}

function mapAnnouncement(item: Record<string, unknown>): Announcement {
  const days = mapDays(item.days);
  return {
    id: item.id as string,
    title: (item.title as string) || '',
    body: (item.body as string) || '',
    scheduledAt: new Date(item.scheduled_at as string),
    pinned: Boolean(item.pinned),
    type: item.type === 'weekly' || days.length > 0 ? 'weekly' : 'special',
    weekStart: (item.week_start as string) || null,
    days,
  };
}

async function scheduleForAnnouncement(announcement: Announcement) {
  await scheduleAnnouncementNotifications(announcement);

  // Schedule per-day due reminders whenever day activities exist (weekly packs).
  const days = announcement.days || [];
  if (!days.length) return;

  for (const day of days) {
    if (!day.startsAt) continue;
    const starts = new Date(day.startsAt);
    if (Number.isNaN(starts.getTime())) continue;
    await scheduleActivityEventNotifications({
      announcementId: announcement.id,
      day: day.day,
      title: day.text,
      startsAt: starts,
      location: day.location,
    });
  }
}

/**
 * Active announcements: current week window + future specials + pinned.
 */
export const getAnnouncements = async (): Promise<Announcement[]> => {
  try {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 10);

    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .gte('scheduled_at', cutoff.toISOString())
      .order('scheduled_at', { ascending: false });

    if (error) {
      console.error('Error fetching announcements:', error);
      throw error;
    }

    const announcements = (data || []).map((item: Record<string, unknown>) => mapAnnouncement(item));

    for (const announcement of announcements) {
      await scheduleForAnnouncement(announcement);
    }

    return announcements;
  } catch (error) {
    console.error('Error fetching announcements:', error);
    throw error;
  }
};

export const subscribeToAnnouncements = (
  callback: (announcements: Announcement[]) => void
): (() => void) => {
  const channel = supabase
    .channel('announcements')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'announcements',
      },
      async () => {
        const announcements = await getAnnouncements();
        callback(announcements);
      }
    )
    .subscribe();

  getAnnouncements().then(callback).catch(console.error);

  return () => {
    supabase.removeChannel(channel);
  };
};

export const getAnnouncementById = async (id: string): Promise<Announcement | null> => {
  try {
    const { data, error } = await supabase.from('announcements').select('*').eq('id', id).single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      console.error('Error fetching announcement:', error);
      throw error;
    }

    if (!data) return null;
    return mapAnnouncement(data as Record<string, unknown>);
  } catch (error) {
    console.error('Error fetching announcement:', error);
    throw error;
  }
};

function dateForWeekDay(
  weekStart: string | null | undefined,
  day: string,
  startsAt?: string | null
): { at: Date; hasTime: boolean } | null {
  if (startsAt) {
    const parsed = new Date(startsAt);
    if (!Number.isNaN(parsed.getTime())) return { at: parsed, hasTime: true };
  }
  if (!weekStart) return null;
  const idx = DAY_ORDER.indexOf(day as (typeof DAY_ORDER)[number]);
  if (idx < 0) return null;
  const monday = new Date(`${weekStart}T00:00:00`);
  if (Number.isNaN(monday.getTime())) return null;
  monday.setDate(monday.getDate() + idx);
  monday.setHours(0, 0, 0, 0);
  return { at: monday, hasTime: false };
}

function stillUpcoming(at: Date, hasTime: boolean, now: number): boolean {
  if (hasTime) return at.getTime() >= now - 30 * 60 * 1000;
  const endOfDay = new Date(at);
  endOfDay.setHours(23, 59, 59, 999);
  return endOfDay.getTime() >= now;
}

export function getUpcomingEventsFromAnnouncements(
  announcements: Announcement[],
  limit = 6
): UpcomingEvent[] {
  const now = Date.now();
  const events: UpcomingEvent[] = [];

  for (const item of announcements) {
    if (item.type === 'weekly' && item.days?.length) {
      for (const day of item.days) {
        if (!day.text?.trim()) continue;
        const resolved = dateForWeekDay(item.weekStart, day.day, day.startsAt);
        if (!resolved || !stillUpcoming(resolved.at, resolved.hasTime, now)) continue;
        events.push({
          id: `${item.id}-${day.day}`,
          announcementId: item.id,
          title: day.text,
          subtitle: DAY_LABEL[day.day] || day.day,
          startsAt: resolved.at,
          location: day.location,
          kind: 'weekly',
        });
      }
    } else if (item.type !== 'weekly') {
      const startsAt = item.scheduledAt instanceof Date ? item.scheduledAt : new Date(item.scheduledAt);
      if (!Number.isNaN(startsAt.getTime()) && stillUpcoming(startsAt, true, now)) {
        events.push({
          id: item.id,
          announcementId: item.id,
          title: item.title,
          subtitle: 'Special announcement',
          startsAt,
          kind: 'special',
        });
      }
    }
  }

  return events
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
    .slice(0, limit);
}

/** Single next item: today if present, otherwise the soonest later day. */
export function getNextUpcomingEvent(announcements: Announcement[]): UpcomingEvent | null {
  return getUpcomingEventsFromAnnouncements(announcements, 1)[0] || null;
}

export function dayLabel(day: string): string {
  return DAY_LABEL[day] || day;
}
