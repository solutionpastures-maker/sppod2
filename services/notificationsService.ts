import { supabase, getCurrentProfileId } from '../config/supabase';
import type { AppNotification } from '../types/models';

function announcementIdFrom(data: Record<string, unknown> | null | undefined): string | null {
  const value = data?.announcementId;
  return typeof value === 'string' && value ? value : null;
}

async function existingAnnouncementIds(ids: string[]): Promise<Set<string>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Set();
  const { data, error } = await supabase.from('announcements').select('id').in('id', unique);
  if (error) {
    console.error('Error checking announcements for notifications:', error);
    return new Set(unique); // fail open — don't wipe the inbox on a network blip
  }
  return new Set((data || []).map((row) => row.id as string));
}

export async function getNotifications(): Promise<AppNotification[]> {
  const profileId = await getCurrentProfileId();
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .or(profileId ? `recipient_id.is.null,recipient_id.eq.${profileId}` : 'recipient_id.is.null')
    .order('created_at', { ascending: false })
    .limit(80);

  if (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }

  const rows = data || [];
  const announcementIds = rows
    .map((row) => announcementIdFrom(row.data as Record<string, unknown>))
    .filter((id): id is string => Boolean(id));
  const alive = await existingAnnouncementIds(announcementIds);

  const filtered = rows.filter((row) => {
    const announcementId = announcementIdFrom(row.data as Record<string, unknown>);
    if (!announcementId) return true;
    return alive.has(announcementId);
  });

  const ids = filtered.map((row) => row.id as string);
  let readIds = new Set<string>();
  if (profileId && ids.length) {
    const reads = await supabase
      .from('notification_reads')
      .select('notification_id')
      .eq('user_id', profileId)
      .in('notification_id', ids);
    readIds = new Set((reads.data || []).map((row) => row.notification_id as string));
  }

  return filtered.map((row) => ({
    id: row.id as string,
    type: row.type as string,
    title: row.title as string,
    body: (row.body as string) || undefined,
    data: (row.data as Record<string, unknown>) || {},
    createdAt: new Date(row.created_at as string),
    read: readIds.has(row.id as string),
  }));
}

export async function markNotificationsRead(ids: string[]): Promise<void> {
  const profileId = await getCurrentProfileId();
  if (!profileId || !ids.length) return;
  const rows = ids.map((id) => ({ notification_id: id, user_id: profileId }));
  const { error } = await supabase.from('notification_reads').upsert(rows, {
    onConflict: 'notification_id,user_id',
  });
  if (error) console.error('Error marking notifications read:', error);
}

export type AttendanceStatus = 'attending' | 'not_attending';

export async function getEventAttendance(
  announcementId: string,
  day = 'special'
): Promise<AttendanceStatus | null> {
  const profileId = await getCurrentProfileId();
  if (!profileId) return null;
  const { data, error } = await supabase
    .from('event_attendances')
    .select('status')
    .eq('user_id', profileId)
    .eq('announcement_id', announcementId)
    .eq('day', day)
    .maybeSingle();
  if (error) {
    console.error('Error fetching attendance:', error);
    return null;
  }
  return (data?.status as AttendanceStatus) || null;
}

export async function setEventAttendance(
  announcementId: string,
  status: AttendanceStatus,
  day = 'special'
): Promise<AttendanceStatus> {
  const profileId = await getCurrentProfileId();
  if (!profileId) throw new Error('Sign in to RSVP');

  const { data, error } = await supabase
    .from('event_attendances')
    .upsert(
      {
        user_id: profileId,
        announcement_id: announcementId,
        day,
        status,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,announcement_id,day' }
    )
    .select('status')
    .single();

  if (error) {
    console.error('Error saving attendance:', error);
    throw new Error(error.message || 'Could not save RSVP');
  }
  return data.status as AttendanceStatus;
}

export function subscribeNotifications(onChange: () => void) {
  const channel = supabase
    .channel('notifications_hub')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => {
      onChange();
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'notifications' }, () => {
      onChange();
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
