import { supabase } from '../config/supabase';
import { Series, Episode } from '../types/models';

/**
 * Fetch all series from Supabase
 */
export const getSeries = async (): Promise<Series[]> => {
  try {
    const { data, error } = await supabase
      .from('series')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching series:', error);
      // Provide more helpful error messages
      if (error.message?.includes('Network request failed') || error.message?.includes('fetch')) {
        throw new Error('Network error: Please check your internet connection and try again.');
      }
      throw error;
    }

    // Transform Supabase data to match Series type
    return (data || []).map((s: any) => ({
      id: s.id,
      title: s.title,
      description: s.description || '',
      imageUrl: s.image_url,
      tags: s.tags || [],
      createdAt: new Date(s.created_at),
    }));
  } catch (error: any) {
    console.error('Error in getSeries:', error);
    // Handle network errors specifically
    if (error?.message?.includes('Network request failed') || 
        error?.message?.includes('fetch') ||
        error?.code === 'NETWORK_ERROR') {
      throw new Error('Unable to connect to server. Please check your internet connection.');
    }
    // Re-throw with original message if it's already user-friendly
    if (error?.message) {
      throw error;
    }
    // Otherwise wrap in a generic error
    throw new Error(error?.message || 'Failed to load series. Please try again.');
  }
};

/**
 * Get a single series by ID
 */
export const getSeriesById = async (id: string): Promise<Series | null> => {
  try {
    const { data, error } = await supabase
      .from('series')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching series:', error);
      if (error.code === 'PGRST116') {
        // No rows returned
        return null;
      }
      // Handle network errors
      if (error.message?.includes('Network request failed') || error.message?.includes('fetch')) {
        throw new Error('Network error: Please check your internet connection and try again.');
      }
      throw error;
    }

    if (!data) return null;

    return {
      id: data.id,
      title: data.title,
      description: data.description || '',
      imageUrl: data.image_url,
      tags: data.tags || [],
      createdAt: new Date(data.created_at),
    };
  } catch (error: any) {
    console.error('Error in getSeriesById:', error);
    // Handle network errors specifically
    if (error?.message?.includes('Network request failed') || 
        error?.message?.includes('fetch') ||
        error?.code === 'NETWORK_ERROR') {
      throw new Error('Unable to connect to server. Please check your internet connection.');
    }
    if (error?.message) {
      throw error;
    }
    throw new Error(error?.message || 'Failed to load series. Please try again.');
  }
};

/**
 * Fetch episodes for a specific series
 */
export const getEpisodesBySeriesId = async (seriesId: string): Promise<Episode[]> => {
  try {
    const { data, error } = await supabase
      .from('episodes')
      .select('*')
      .eq('series_id', seriesId)
      .order('published_at', { ascending: false });

    if (error) {
      console.error('Error fetching episodes:', error);
      // Handle network errors
      if (error.message?.includes('Network request failed') || error.message?.includes('fetch')) {
        throw new Error('Network error: Please check your internet connection and try again.');
      }
      throw error;
    }

    // Transform Supabase data to match Episode type
    return (data || []).map((e: any) => ({
      id: e.id,
      seriesId: e.series_id,
      title: e.title,
      description: e.description || '',
      speaker: e.speaker,
      publishedAt: new Date(e.published_at),
      parts: e.parts || [],
      chapters: e.chapters || [],
      imageUrl: e.image_url,
      transcriptUrl: e.transcript_url,
    }));
  } catch (error: any) {
    console.error('Error in getEpisodesBySeriesId:', error);
    // Handle network errors specifically
    if (error?.message?.includes('Network request failed') || 
        error?.message?.includes('fetch') ||
        error?.code === 'NETWORK_ERROR') {
      throw new Error('Unable to connect to server. Please check your internet connection.');
    }
    if (error?.message) {
      throw error;
    }
    throw new Error(error?.message || 'Failed to load episodes. Please try again.');
  }
};

/**
 * Fetch all episodes (optionally filtered by series)
 */
export const getEpisodes = async (seriesId?: string): Promise<Episode[]> => {
  try {
    let query = supabase
      .from('episodes')
      .select('*')
      .order('published_at', { ascending: false });

    if (seriesId) {
      query = query.eq('series_id', seriesId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching episodes:', error);
      // Handle network errors
      if (error.message?.includes('Network request failed') || error.message?.includes('fetch')) {
        throw new Error('Network error: Please check your internet connection and try again.');
      }
      throw error;
    }

    return (data || []).map((e: any) => ({
      id: e.id,
      seriesId: e.series_id,
      title: e.title,
      description: e.description || '',
      speaker: e.speaker,
      publishedAt: new Date(e.published_at),
      parts: e.parts || [],
      chapters: e.chapters || [],
      imageUrl: e.image_url,
      transcriptUrl: e.transcript_url,
    }));
  } catch (error: any) {
    console.error('Error in getEpisodes:', error);
    // Handle network errors specifically
    if (error?.message?.includes('Network request failed') || 
        error?.message?.includes('fetch') ||
        error?.code === 'NETWORK_ERROR') {
      throw new Error('Unable to connect to server. Please check your internet connection.');
    }
    if (error?.message) {
      throw error;
    }
    throw new Error(error?.message || 'Failed to load episodes. Please try again.');
  }
};

/**
 * Get a single episode by ID
 */
export const getEpisodeById = async (id: string): Promise<Episode | null> => {
  try {
    const { data, error } = await supabase
      .from('episodes')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching episode:', error);
      if (error.code === 'PGRST116') {
        // No rows returned
        return null;
      }
      // Handle network errors
      if (error.message?.includes('Network request failed') || error.message?.includes('fetch')) {
        throw new Error('Network error: Please check your internet connection and try again.');
      }
      throw error;
    }

    if (!data) return null;

    return {
      id: data.id,
      seriesId: data.series_id,
      title: data.title,
      description: data.description || '',
      speaker: data.speaker,
      publishedAt: new Date(data.published_at),
      parts: data.parts || [],
      chapters: data.chapters || [],
      imageUrl: data.image_url,
      transcriptUrl: data.transcript_url,
    };
  } catch (error: any) {
    console.error('Error in getEpisodeById:', error);
    // Handle network errors specifically
    if (error?.message?.includes('Network request failed') || 
        error?.message?.includes('fetch') ||
        error?.code === 'NETWORK_ERROR') {
      throw new Error('Unable to connect to server. Please check your internet connection.');
    }
    if (error?.message) {
      throw error;
    }
    throw new Error(error?.message || 'Failed to load episode. Please try again.');
  }
};

