import { supabase } from '../config/supabase';
import { memberApi } from './memberApi';

export type LiveService = {
  id: string;
  title: string;
  speaker?: string;
  description?: string;
  scheduledStart?: Date | null;
  isLive: boolean;
  whepUrl?: string;
  hlsUrl?: string;
  recordingUrl?: string;
};

export type LiveQuestion = {
  id: string;
  serviceId: string;
  text: string;
  isAnonymous: boolean;
  status: 'pending' | 'answered' | 'dismissed';
  createdAt: Date;
};

type ServiceRow = {
  id: string;
  title: string;
  speaker: string | null;
  description: string | null;
  scheduled_start: string | null;
  is_live: boolean | null;
  whep_url: string | null;
  hls_url: string | null;
  recording_url: string | null;
};

function mapService(row: ServiceRow): LiveService {
  return {
    id: row.id,
    title: row.title,
    speaker: row.speaker || undefined,
    description: row.description || undefined,
    scheduledStart: row.scheduled_start ? new Date(row.scheduled_start) : null,
    isLive: Boolean(row.is_live),
    whepUrl: row.whep_url || process.env.EXPO_PUBLIC_LIVE_WHEP_URL || undefined,
    hlsUrl: row.hls_url || process.env.EXPO_PUBLIC_LIVE_HLS_URL || undefined,
    recordingUrl: row.recording_url || undefined,
  };
}

export async function getCurrentLiveService(): Promise<LiveService | null> {
  const live = await supabase
    .from('live_services')
    .select('*')
    .eq('is_live', true)
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (live.data) return mapService(live.data as ServiceRow);

  const upcoming = await supabase
    .from('live_services')
    .select('*')
    .gt('scheduled_start', new Date().toISOString())
    .order('scheduled_start', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (upcoming.data) return mapService(upcoming.data as ServiceRow);

  const latest = await supabase
    .from('live_services')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return latest.data ? mapService(latest.data as ServiceRow) : null;
}

export async function getMyLiveQuestions(serviceId: string): Promise<LiveQuestion[]> {
  const rows = await memberApi<Array<{
    id: string;
    serviceId: string;
    text: string;
    isAnonymous: boolean;
    status: LiveQuestion['status'];
    createdAt: string;
  }>>(`/api/live/questions?service_id=${encodeURIComponent(serviceId)}`);
  return rows.map((row) => ({ ...row, createdAt: new Date(row.createdAt) }));
}

export async function submitLiveQuestion(text: string, isAnonymous: boolean): Promise<LiveQuestion> {
  const row = await memberApi<{
    id: string;
    serviceId: string;
    text: string;
    isAnonymous: boolean;
    status: LiveQuestion['status'];
    createdAt: string;
  }>('/api/live/questions', {
    method: 'POST',
    body: JSON.stringify({ text, isAnonymous }),
  });
  return { ...row, createdAt: new Date(row.createdAt) };
}
