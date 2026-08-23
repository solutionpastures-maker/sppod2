/**
 * Announcements service using Supabase
 * Migrated from Firestore
 */

import { supabase } from '../config/supabase';
import { Announcement } from '../types/models';
import { scheduleAnnouncementNotifications } from './notificationService';

/**
 * Fetch all active announcements from Supabase
 * Filters out expired announcements and schedules notifications for upcoming ones
 */
export const getAnnouncements = async (): Promise<Announcement[]> => {
  try {
    const now = new Date().toISOString();
    
    // Query only active announcements (scheduled_at >= now)
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .gte('scheduled_at', now)
      .order('scheduled_at', { ascending: false });

    if (error) {
      console.error('Error fetching announcements:', error);
      throw error;
    }

    const announcements: Announcement[] = (data || []).map((item: any) => ({
      id: item.id,
      title: item.title || '',
      body: item.body || '',
      scheduledAt: new Date(item.scheduled_at),
      pinned: item.pinned || false,
    }));

    // Schedule notifications for all upcoming announcements
    for (const announcement of announcements) {
      await scheduleAnnouncementNotifications(announcement);
    }

    return announcements;
  } catch (error) {
    console.error('Error fetching announcements:', error);
    throw error;
  }
};

/**
 * Subscribe to announcements changes (real-time)
 * Filters out expired announcements and schedules notifications for new ones
 */
export const subscribeToAnnouncements = (
  callback: (announcements: Announcement[]) => void
): (() => void) => {
  const now = new Date().toISOString();
  
  const channel = supabase
    .channel('announcements')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'announcements',
        filter: `scheduled_at=gte.${now}`,
      },
      async (payload) => {
        // Fetch all active announcements when changes occur
        const announcements = await getAnnouncements();
        callback(announcements);
      }
    )
    .subscribe();

  // Initial fetch
  getAnnouncements().then(callback).catch(console.error);

  // Return unsubscribe function
  return () => {
    supabase.removeChannel(channel);
  };
};

/**
 * Get a single announcement by ID
 */
export const getAnnouncementById = async (id: string): Promise<Announcement | null> => {
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows returned
        return null;
      }
      console.error('Error fetching announcement:', error);
      throw error;
    }

    if (!data) return null;

    return {
      id: data.id,
      title: data.title || '',
      body: data.body || '',
      scheduledAt: new Date(data.scheduled_at),
      pinned: data.pinned || false,
    };
  } catch (error) {
    console.error('Error fetching announcement:', error);
    throw error;
  }
};

/**
 * Clean up expired announcements
 * Note: This should be called from admin tool or a serverless function
 * Mobile app doesn't have write access to announcements
 */
export const cleanupExpiredAnnouncements = async (): Promise<number> => {
  try {
    const now = new Date().toISOString();
    
    // Get expired announcements
    const { data, error: fetchError } = await supabase
      .from('announcements')
      .select('id')
      .lt('scheduled_at', now);

    if (fetchError) {
      console.error('Error fetching expired announcements:', fetchError);
      return 0;
    }

    if (!data || data.length === 0) {
      return 0;
    }

    // Cancel notifications for expired announcements
    for (const announcement of data) {
      await scheduleAnnouncementNotifications({
        id: announcement.id,
        title: '',
        body: '',
        scheduledAt: new Date(),
        pinned: false,
      });
    }

    // Note: Deletion should be done from admin tool with service role key
    // Mobile app doesn't have delete permissions
    console.log(`Found ${data.length} expired announcement(s) - deletion requires admin tool`);

    return data.length;
  } catch (error) {
    console.error('Error cleaning up expired announcements:', error);
    return 0;
  }
};
