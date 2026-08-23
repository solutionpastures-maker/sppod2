import { supabase } from '../config/supabase';
import { EpisodePart } from '../types/models';
import { extractDriveFileId } from './driveUtils';

export const SERMON_AUDIO_BUCKET = 'sermon-audio';

export type EpisodePartSource = 'supabase' | 'drive';

export function normalizeEpisodePart(
  part: EpisodePart
): EpisodePart & { source: EpisodePartSource } {
  if (part.source === 'supabase' || part.source === 'drive') {
    return part as EpisodePart & { source: EpisodePartSource };
  }
  if (part.storagePath) {
    return { ...part, source: 'supabase' };
  }
  if (part.fileId) {
    return { ...part, source: 'drive' };
  }
  return { ...part, source: 'drive' };
}

export function getPartPlaybackUrl(part: EpisodePart): string | null {
  const normalized = normalizeEpisodePart(part);

  if (normalized.source === 'supabase' && normalized.storagePath) {
    const { data } = supabase.storage
      .from(SERMON_AUDIO_BUCKET)
      .getPublicUrl(normalized.storagePath);
    return data.publicUrl || null;
  }

  if (normalized.fileId) {
    const id = extractDriveFileId(normalized.fileId) || normalized.fileId;
    return `https://drive.google.com/uc?export=open&id=${id}`;
  }

  return null;
}

export function getPartDownloadUrl(part: EpisodePart): string | null {
  const normalized = normalizeEpisodePart(part);

  if (normalized.source === 'supabase' && normalized.storagePath) {
    const { data } = supabase.storage
      .from(SERMON_AUDIO_BUCKET)
      .getPublicUrl(normalized.storagePath);
    return data.publicUrl || null;
  }

  if (normalized.fileId) {
    const id = extractDriveFileId(normalized.fileId) || normalized.fileId;
    return `https://drive.google.com/uc?export=download&id=${id}&confirm=t`;
  }

  return null;
}
