import { supabase, getAuthUid, getCurrentProfileId } from '../config/supabase';
import type { Testimony, TestimonyComment } from '../types/models';

function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || `testimony-${Date.now()}`;
}

function mapTestimony(row: Record<string, unknown>): Testimony {
  return {
    id: row.id as string,
    slug: row.slug as string,
    name: Boolean(row.is_anonymous) ? 'A member' : (row.name as string) || 'A member',
    story: row.story as string,
    excerpt: (row.excerpt as string) || undefined,
    isAnonymous: Boolean(row.is_anonymous),
    createdAt: new Date((row.testimony_date || row.created_at) as string),
  };
}

export async function getTestimonies(): Promise<Testimony[]> {
  const { data, error } = await supabase
    .from('testimonies')
    .select('*')
    .eq('status', 'visible')
    .order('testimony_date', { ascending: false })
    .limit(80);

  if (error) {
    console.error('Error fetching testimonies:', error);
    return [];
  }
  return (data || []).map((row) => mapTestimony(row as Record<string, unknown>));
}

export async function getTestimonyById(id: string): Promise<Testimony | null> {
  const { data, error } = await supabase.from('testimonies').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? mapTestimony(data as Record<string, unknown>) : null;
}

export async function createTestimony(story: string, isAnonymous = false): Promise<Testimony> {
  const profileId = await getCurrentProfileId();
  const authUid = getAuthUid();
  if (!authUid || !profileId) {
    throw new Error('You must be logged in to share a testimony');
  }

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('name')
    .eq('id', profileId)
    .maybeSingle();

  const name = isAnonymous ? 'A member' : profile?.name || 'Member';
  const excerpt = story.trim().slice(0, 160);
  const { data, error } = await supabase
    .from('testimonies')
    .insert({
      slug: `${slugify(name)}-${Date.now()}`,
      name,
      story: story.trim(),
      excerpt,
      category: 'Member',
      testimony_date: new Date().toISOString(),
      featured: false,
      user_id: profileId,
      status: 'visible',
      is_anonymous: isAnonymous,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating testimony:', error);
    throw error;
  }
  return mapTestimony(data as Record<string, unknown>);
}

export async function getTestimonyComments(testimonyId: string): Promise<TestimonyComment[]> {
  const { data, error } = await supabase
    .from('testimony_comments')
    .select(
      `
      *,
      user_profiles:user_id (
        id,
        name,
        avatar
      )
    `
    )
    .eq('testimony_id', testimonyId)
    .eq('status', 'visible')
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching testimony comments:', error);
    throw error;
  }

  return (data || []).map((item: Record<string, unknown>) => {
    const profile = item.user_profiles as { id: string; name?: string; avatar?: string } | null;
    return {
      id: item.id as string,
      testimonyId: item.testimony_id as string,
      userId: (item.user_id as string) || undefined,
      text: item.text as string,
      createdAt: new Date(item.created_at as string),
      userProfile: profile
        ? { id: profile.id, name: profile.name || 'Member', avatar: profile.avatar }
        : null,
    };
  });
}

export async function createTestimonyComment(testimonyId: string, text: string): Promise<TestimonyComment> {
  const profileId = await getCurrentProfileId();
  const authUid = getAuthUid();
  if (!authUid || !profileId) {
    throw new Error('You must be logged in to comment');
  }

  const { data, error } = await supabase
    .from('testimony_comments')
    .insert({
      testimony_id: testimonyId,
      user_id: profileId,
      text: text.trim(),
      status: 'visible',
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating testimony comment:', error);
    throw error;
  }

  return {
    id: data.id,
    testimonyId: data.testimony_id,
    userId: data.user_id,
    text: data.text,
    createdAt: new Date(data.created_at),
    userProfile: null,
  };
}
