import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getEventAttendance,
  getNotifications,
  markNotificationsRead,
  setEventAttendance,
  type AttendanceStatus,
} from '../services/notificationsService';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: () => [...notificationKeys.all, 'list'] as const,
  attendance: (announcementId: string, day: string) =>
    [...notificationKeys.all, 'attendance', announcementId, day] as const,
};

export function useNotifications() {
  return useQuery({
    queryKey: notificationKeys.list(),
    queryFn: getNotifications,
    staleTime: 20 * 1000,
    refetchInterval: 45 * 1000,
    retry: false,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}

export function useEventAttendance(announcementId?: string, day = 'special') {
  return useQuery({
    queryKey: notificationKeys.attendance(announcementId || '', day),
    queryFn: () => getEventAttendance(announcementId!, day),
    enabled: Boolean(announcementId),
    staleTime: 30 * 1000,
    retry: false,
  });
}

export function useSetEventAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      announcementId,
      status,
      day = 'special',
    }: {
      announcementId: string;
      status: AttendanceStatus;
      day?: string;
    }) => setEventAttendance(announcementId, status, day),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: notificationKeys.attendance(vars.announcementId, vars.day || 'special'),
      });
    },
  });
}
