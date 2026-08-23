/**
 * Search episodes and series via Supabase (ilike text search)
 */

import { supabase } from '../config/supabase';
import { Episode, Series } from '../types/models';

export interface SearchResults {
  episodes: Episode[];
  series: Series[];
}

/**
 * Search episodes and series by query string (title/description ilike)
 */
export const searchEpisodesAndSeries = async (query: string): Promise<SearchResults> => {
  if (!query || query.trim().length === 0) {
    return { episodes: [], series: [] };
  }

  const pattern = `%${query.trim()}%`;

  try {
    const [episodesRes, seriesRes] = await Promise.all([
      supabase
        .from('episodes')
        .select('*')
        .ilike('title', pattern)
        .order('published_at', { ascending: false })
        .limit(20),
      supabase
        .from('series')
        .select('*')
        .ilike('title', pattern)
        .order('created_at', { ascending: false })
        .limit(10),
    ]);

    const episodes: Episode[] = (episodesRes.data || []).map((e: any) => ({
      id: e.id,
      seriesId: e.series_id,
      title: e.title,
      description: e.description || '',
      speaker: e.speaker || '',
      publishedAt: new Date(e.published_at),
      parts: e.parts || [],
      chapters: e.chapters || [],
      imageUrl: e.image_url,
      transcriptUrl: e.transcript_url,
    }));

    const series: Series[] = (seriesRes.data || []).map((s: any) => ({
      id: s.id,
      title: s.title,
      description: s.description || '',
      imageUrl: s.image_url,
      tags: s.tags || [],
      createdAt: new Date(s.created_at),
    }));

    return { episodes, series };
  } catch (error) {
    console.error('Search error:', error);
    return { episodes: [], series: [] };
  }
};
