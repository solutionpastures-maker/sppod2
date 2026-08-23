/**
 * Offline sermon downloads. Local files + a device manifest are the source of truth.
 * Supabase is only a sync of metadata when the member is signed in.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { supabase, getAuthUid, getCurrentProfileId } from '../config/supabase';
import { Episode, EpisodePart } from '../types/models';
import { getPartDownloadUrl, getPartPlaybackUrl } from '../utils/playbackUtils';

const MANIFEST_KEY = '@sp_offline_downloads';

export interface LocalDownloadPart {
  index: number;
  filePath: string;
  title: string;
  duration: number;
}

export interface LocalDownload {
  episodeId: string;
  quality: 'low' | 'medium' | 'high';
  downloadedAt: string;
  fileSizeBytes: number;
  parts: LocalDownloadPart[];
  episode: Episode;
}

export interface DownloadProgress {
  episodeId: string;
  completedParts: number;
  totalParts: number;
  fraction: number;
}

function downloadsDir() {
  const root = FileSystem.documentDirectory;
  if (!root) throw new Error('File system is not available on this device');
  return `${root}sermon-downloads/`;
}

function episodeDir(episodeId: string) {
  return `${downloadsDir()}${episodeId}/`;
}

async function readManifest(): Promise<Record<string, LocalDownload>> {
  try {
    const raw = await AsyncStorage.getItem(MANIFEST_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, LocalDownload>;
  } catch {
    return {};
  }
}

async function writeManifest(manifest: Record<string, LocalDownload>) {
  await AsyncStorage.setItem(MANIFEST_KEY, JSON.stringify(manifest));
}

async function fileExists(path: string): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(path);
    return info.exists;
  } catch {
    return false;
  }
}

export async function getLocalDownload(episodeId: string): Promise<LocalDownload | null> {
  const manifest = await readManifest();
  const item = manifest[episodeId];
  if (!item) return null;
  const partsOk = await Promise.all(item.parts.map((part) => fileExists(part.filePath)));
  if (partsOk.some((ok) => !ok)) {
    delete manifest[episodeId];
    await writeManifest(manifest);
    return null;
  }
  return item;
}

export async function getLocalDownloads(): Promise<LocalDownload[]> {
  const manifest = await readManifest();
  const items: LocalDownload[] = [];
  for (const item of Object.values(manifest)) {
    const valid = await getLocalDownload(item.episodeId);
    if (valid) items.push(valid);
  }
  return items.sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt));
}

export async function getLocalDownloadSize(): Promise<number> {
  const items = await getLocalDownloads();
  return items.reduce((sum, item) => sum + (item.fileSizeBytes || 0), 0);
}

export function toPlaybackUri(path: string): string {
  if (path.startsWith('file://') || path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `file://${path}`;
}

export function getLocalPartUrl(local: LocalDownload | null, index: number, part: EpisodePart): string | null {
  const path = local?.parts.find((p) => p.index === index)?.filePath;
  if (path) return toPlaybackUri(path);
  return getPartPlaybackUrl(part);
}

export function hydrateEpisode(episode: Episode): Episode {
  return {
    ...episode,
    publishedAt: episode.publishedAt instanceof Date ? episode.publishedAt : new Date(episode.publishedAt),
  };
}

async function assertAudioFile(path: string) {
  const info = await FileSystem.getInfoAsync(path);
  const size = info.exists && 'size' in info ? Number(info.size) || 0 : 0;
  if (size < 2048) {
    throw new Error('Download did not complete. Check your connection and try again.');
  }
  if (size < 80000) {
    try {
      const head = await FileSystem.readAsStringAsync(path, {
        encoding: FileSystem.EncodingType?.UTF8 ?? 'utf8',
        length: 120,
      });
      if (/<html|<!doctype/i.test(head)) {
        throw new Error(
          'This message could not be saved. The audio host blocked the download.'
        );
      }
    } catch (error: any) {
      if (typeof error?.message === 'string' && error.message.includes('blocked')) {
        throw error;
      }
    }
  }
}

export async function downloadEpisode(
  episode: Episode,
  quality: 'low' | 'medium' | 'high' = 'medium',
  onProgress?: (progress: DownloadProgress) => void
): Promise<LocalDownload> {
  if (!episode.parts?.length) {
    throw new Error('This message has no audio to download');
  }

  await FileSystem.makeDirectoryAsync(episodeDir(episode.id), { intermediates: true });

  const savedParts: LocalDownloadPart[] = [];
  let totalBytes = 0;
  const totalParts = episode.parts.length;

  try {
    for (let index = 0; index < episode.parts.length; index++) {
      const part = episode.parts[index];
      const url = getPartDownloadUrl(part) || getPartPlaybackUrl(part);
      if (!url) {
        throw new Error(`No download URL for part ${index + 1}`);
      }

      const dest = `${episodeDir(episode.id)}part-${index}.mp3`;
      const resumable = FileSystem.createDownloadResumable(url, dest, {}, (downloadProgress) => {
        const partFraction =
          downloadProgress.totalBytesExpectedToWrite > 0
            ? downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite
            : 0;
        onProgress?.({
          episodeId: episode.id,
          completedParts: index,
          totalParts,
          fraction: (index + Math.min(partFraction, 0.99)) / totalParts,
        });
      });

      const result = await resumable.downloadAsync();
      if (!result || (result.status !== 200 && result.status !== 204)) {
        throw new Error(`Download failed for part ${index + 1}`);
      }

      await assertAudioFile(dest);

      const info = await FileSystem.getInfoAsync(dest);
      totalBytes += info.exists && 'size' in info ? Number(info.size) || 0 : 0;
      savedParts.push({
        index,
        filePath: dest,
        title: part.title || `Part ${index + 1}`,
        duration: part.duration,
      });
      onProgress?.({
        episodeId: episode.id,
        completedParts: index + 1,
        totalParts,
        fraction: (index + 1) / totalParts,
      });
    }
  } catch (error) {
    await FileSystem.deleteAsync(episodeDir(episode.id), { idempotent: true }).catch(() => undefined);
    throw error;
  }

  const record: LocalDownload = {
    episodeId: episode.id,
    quality,
    downloadedAt: new Date().toISOString(),
    fileSizeBytes: totalBytes,
    parts: savedParts,
    episode,
  };

  const manifest = await readManifest();
  manifest[episode.id] = record;
  await writeManifest(manifest);

  void syncDownloadToCloud(record).catch(() => undefined);
  return record;
}

export async function deleteLocalDownload(episodeId: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(episodeDir(episodeId), { idempotent: true });
  } catch (error) {
    console.error('Error deleting local sermon files:', error);
  }

  const manifest = await readManifest();
  delete manifest[episodeId];
  await writeManifest(manifest);

  const profileId = await getCurrentProfileId();
  if (profileId) {
    await supabase.from('downloads').delete().eq('user_id', profileId).eq('episode_id', episodeId);
  }
}

async function syncDownloadToCloud(record: LocalDownload) {
  const profileId = await getCurrentProfileId();
  const authUid = getAuthUid();
  if (!profileId || !authUid) return;

  const { data: existing } = await supabase
    .from('downloads')
    .select('id')
    .eq('user_id', profileId)
    .eq('episode_id', record.episodeId)
    .maybeSingle();

  const payload = {
    user_id: profileId,
    firebase_uid: authUid,
    episode_id: record.episodeId,
    quality: record.quality,
    file_path: record.parts[0]?.filePath || null,
    file_size_bytes: record.fileSizeBytes,
    downloaded_at: record.downloadedAt,
  };

  if (existing?.id) {
    await supabase.from('downloads').update(payload).eq('id', existing.id);
  } else {
    await supabase.from('downloads').insert(payload);
  }
}

/** @deprecated Use getLocalDownloads */
export const getDownloads = async () => getLocalDownloads();

/** @deprecated Use getLocalDownload */
export const getEpisodeDownload = async (episodeId: string) => getLocalDownload(episodeId);

/** @deprecated Use deleteLocalDownload */
export const deleteDownload = async (episodeId: string) => deleteLocalDownload(episodeId);

export const getTotalDownloadSize = getLocalDownloadSize;
