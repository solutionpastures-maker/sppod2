/**
 * Devotionals service using Supabase
 */

import { supabase } from '../config/supabase';

export interface Devotional {
  id: string;
  title: string;
  content: string;
  verse?: string;
  author?: string;
  publishedAt: Date;
  imageUrl?: string;
}

/**
 * Get all devotionals, ordered by published date
 */
export const getDevotionals = async (): Promise<Devotional[]> => {
  try {
    const { data, error } = await supabase
      .from('devotionals')
      .select('*')
      .order('published_at', { ascending: false });

    if (error) {
      console.error('Error fetching devotionals:', error);
      throw error;
    }

    return (data || []).map((item: any) => ({
      id: item.id,
      title: item.title,
      content: item.content,
      verse: item.verse,
      author: item.author,
      publishedAt: new Date(item.published_at),
      imageUrl: item.image_url,
    }));
  } catch (error) {
    console.error('Error in getDevotionals:', error);
    throw error;
  }
};

/**
 * Get today's devotional (most recent)
 */
export const getTodaysDevotional = async (): Promise<Devotional | null> => {
  try {
    const { data, error } = await supabase
      .from('devotionals')
      .select('*')
      .lte('published_at', new Date().toISOString())
      .order('published_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      console.error('Error fetching today\'s devotional:', error);
      throw error;
    }

    if (!data) return null;

    return {
      id: data.id,
      title: data.title,
      content: data.content,
      verse: data.verse,
      author: data.author,
      publishedAt: new Date(data.published_at),
      imageUrl: data.image_url,
    };
  } catch (error) {
    console.error('Error in getTodaysDevotional:', error);
    throw error;
  }
};

/**
 * Get a single devotional by ID
 */
export const getDevotionalById = async (id: string): Promise<Devotional | null> => {
  try {
    const { data, error } = await supabase
      .from('devotionals')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      console.error('Error fetching devotional:', error);
      throw error;
    }

    if (!data) return null;

    return {
      id: data.id,
      title: data.title,
      content: data.content,
      verse: data.verse,
      author: data.author,
      publishedAt: new Date(data.published_at),
      imageUrl: data.image_url,
    };
  } catch (error) {
    console.error('Error in getDevotionalById:', error);
    throw error;
  }
};


