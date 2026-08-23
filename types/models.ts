/**
 * Data models matching the project plan structure
 */

export interface Series {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  tags: string[];
  createdAt: Date;
}

export type EpisodePartSource = 'supabase' | 'drive';

export interface EpisodePart {
  title: string;
  duration: number; // in seconds
  source?: EpisodePartSource;
  /** Path inside sermon-audio bucket */
  storagePath?: string;
  /** Legacy Google Drive file ID or share URL */
  fileId?: string;
}

export interface Chapter {
  title: string;
  start: number; // start time in seconds
}

export interface Episode {
  id: string;
  seriesId: string;
  title: string;
  description: string;
  speaker: string;
  publishedAt: Date;
  parts: EpisodePart[];
  chapters: Chapter[];
  imageUrl?: string;
  transcriptUrl?: string;
}

export interface User {
  uid: string;
  name: string;
  email: string;
  avatar?: string;
  prefs: {
    notifications: boolean;
    downloadQuality: 'low' | 'medium' | 'high';
  };
}

export interface Comment {
  id: string;
  episodeId: string;
  userId: string;
  parentId?: string; // for threaded replies
  text: string;
  createdAt: Date;
  status: 'visible' | 'flagged' | 'removed';
  likesCount?: number;
  userProfile?: {
    id: string;
    name: string;
    avatar?: string;
  } | null;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  scheduledAt: Date;
  pinned: boolean;
}

export interface PrayerLineConfig {
  id: string;
  title: string;
  description?: string;
  googleMeetUrl: string;
  sessionStartsAt: Date;
  designImageUrl?: string;
  isActive: boolean;
  updatedAt: Date;
}

export interface PrayerRequest {
  id: string;
  userId?: string;
  firebaseUid: string;
  text: string;
  isAnonymous: boolean;
  status: 'visible' | 'flagged' | 'removed';
  createdAt: Date;
  userProfile?: {
    id: string;
    name: string;
    avatar?: string;
  } | null;
}

export interface PrayerLineComment {
  id: string;
  userId?: string;
  firebaseUid: string;
  text: string;
  status: 'visible' | 'flagged' | 'removed';
  createdAt: Date;
  userProfile?: {
    id: string;
    name: string;
    avatar?: string;
  } | null;
}
