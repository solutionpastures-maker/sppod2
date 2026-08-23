-- Solution Pastures Podcast App - Complete Database Schema
-- PostgreSQL/Supabase compatible SQL
-- All data stored in Supabase (using Firebase Auth for authentication only)

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- SERIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS series (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    image_url TEXT,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_series_created_at ON series(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_series_tags ON series USING GIN(tags);

-- ============================================
-- EPISODES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS episodes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    series_id UUID REFERENCES series(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    speaker VARCHAR(255) NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE NOT NULL,
    image_url TEXT,
    transcript_url TEXT,
    parts JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of {title, fileId, duration}
    chapters JSONB DEFAULT '[]'::jsonb, -- Array of {title, start}
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_episodes_series_id ON episodes(series_id);
CREATE INDEX IF NOT EXISTS idx_episodes_published_at ON episodes(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_episodes_speaker ON episodes(speaker);

-- ============================================
-- USER PROFILES TABLE
-- ============================================
-- Stores user profile data (Firebase Auth handles authentication)
-- firebase_uid is the Firebase Auth UID
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    firebase_uid VARCHAR(255) UNIQUE NOT NULL, -- Firebase Auth UID
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    avatar TEXT,
    role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    prefs JSONB DEFAULT '{"notifications": true, "downloadQuality": "medium"}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_firebase_uid ON user_profiles(firebase_uid);
CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);

-- ============================================
-- ANNOUNCEMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
    pinned BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_announcements_scheduled_at ON announcements(scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_pinned ON announcements(pinned);
-- Note: Partial index with CURRENT_TIMESTAMP not allowed (must be IMMUTABLE)
-- The idx_announcements_scheduled_at index is sufficient for queries

-- ============================================
-- COMMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    episode_id UUID REFERENCES episodes(id) ON DELETE CASCADE,
    user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
    firebase_uid VARCHAR(255) NOT NULL, -- Firebase Auth UID for quick lookups
    parent_id UUID REFERENCES comments(id) ON DELETE CASCADE, -- For threaded replies
    text TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'visible' CHECK (status IN ('visible', 'flagged', 'removed')),
    likes_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add missing columns to comments table if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='comments' AND column_name='firebase_uid') THEN
        ALTER TABLE comments ADD COLUMN firebase_uid VARCHAR(255);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='comments' AND column_name='likes_count') THEN
        ALTER TABLE comments ADD COLUMN likes_count INTEGER DEFAULT 0;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_comments_episode_id ON comments(episode_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_status ON comments(status);

-- ============================================
-- COMMENT LIKES TABLE (for tracking who liked what)
-- ============================================
CREATE TABLE IF NOT EXISTS comment_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
    user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
    firebase_uid VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(comment_id, firebase_uid)
);

-- Add missing columns to comment_likes table if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='comment_likes' AND column_name='firebase_uid') THEN
        ALTER TABLE comment_likes ADD COLUMN firebase_uid VARCHAR(255);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_comment_likes_comment_id ON comment_likes(comment_id);
-- Only create index if firebase_uid column exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name='comment_likes' AND column_name='firebase_uid') THEN
        CREATE INDEX IF NOT EXISTS idx_comment_likes_user_id ON comment_likes(firebase_uid);
    END IF;
END $$;

-- ============================================
-- DEVOTIONALS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS devotionals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    verse TEXT,
    author VARCHAR(255),
    published_at TIMESTAMP WITH TIME ZONE NOT NULL,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add missing columns if they don't exist (for existing tables)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='devotionals' AND column_name='published_at') THEN
        ALTER TABLE devotionals ADD COLUMN published_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='devotionals' AND column_name='image_url') THEN
        ALTER TABLE devotionals ADD COLUMN image_url TEXT;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_devotionals_published_at ON devotionals(published_at DESC);

-- ============================================
-- PLAYBACK HISTORY TABLE (for Continue Listening)
-- ============================================
CREATE TABLE IF NOT EXISTS playback_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
    firebase_uid VARCHAR(255) NOT NULL,
    episode_id UUID REFERENCES episodes(id) ON DELETE CASCADE,
    position_seconds INTEGER DEFAULT 0,
    duration_seconds INTEGER DEFAULT 0,
    completed BOOLEAN DEFAULT false,
    last_played_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(firebase_uid, episode_id)
);

-- Add missing columns to playback_history table if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='playback_history' AND column_name='firebase_uid') THEN
        ALTER TABLE playback_history ADD COLUMN firebase_uid VARCHAR(255);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_playback_history_episode_id ON playback_history(episode_id);
CREATE INDEX IF NOT EXISTS idx_playback_history_last_played ON playback_history(last_played_at DESC);
-- Only create index if firebase_uid column exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name='playback_history' AND column_name='firebase_uid') THEN
        CREATE INDEX IF NOT EXISTS idx_playback_history_user_id ON playback_history(firebase_uid);
    END IF;
END $$;

-- ============================================
-- DOWNLOADS TABLE (track offline downloads)
-- ============================================
CREATE TABLE IF NOT EXISTS downloads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES user_profiles(id) ON DELETE CASCADE,
    firebase_uid VARCHAR(255) NOT NULL,
    episode_id UUID REFERENCES episodes(id) ON DELETE CASCADE,
    quality VARCHAR(50) DEFAULT 'medium' CHECK (quality IN ('low', 'medium', 'high')),
    file_path TEXT, -- Local file path (client-side only, not synced)
    file_size_bytes BIGINT,
    downloaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(firebase_uid, episode_id, quality)
);

-- Add missing columns to downloads table if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='downloads' AND column_name='firebase_uid') THEN
        ALTER TABLE downloads ADD COLUMN firebase_uid VARCHAR(255);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_downloads_episode_id ON downloads(episode_id);
-- Only create index if firebase_uid column exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name='downloads' AND column_name='firebase_uid') THEN
        CREATE INDEX IF NOT EXISTS idx_downloads_user_id ON downloads(firebase_uid);
    END IF;
END $$;

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to all tables (drop first if exists)
DROP TRIGGER IF EXISTS update_series_updated_at ON series;
CREATE TRIGGER update_series_updated_at BEFORE UPDATE ON series
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_episodes_updated_at ON episodes;
CREATE TRIGGER update_episodes_updated_at BEFORE UPDATE ON episodes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_announcements_updated_at ON announcements;
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON announcements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_comments_updated_at ON comments;
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_devotionals_updated_at ON devotionals;
CREATE TRIGGER update_devotionals_updated_at BEFORE UPDATE ON devotionals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_playback_history_updated_at ON playback_history;
CREATE TRIGGER update_playback_history_updated_at BEFORE UPDATE ON playback_history
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- FUNCTION TO UPDATE COMMENT LIKES COUNT
-- ============================================
CREATE OR REPLACE FUNCTION update_comment_likes_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE comments SET likes_count = likes_count + 1 WHERE id = NEW.comment_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE comments SET likes_count = GREATEST(0, likes_count - 1) WHERE id = OLD.comment_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_comment_likes_count_trigger ON comment_likes;
CREATE TRIGGER update_comment_likes_count_trigger
    AFTER INSERT OR DELETE ON comment_likes
    FOR EACH ROW EXECUTE FUNCTION update_comment_likes_count();

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================
-- Enable RLS on all tables
ALTER TABLE series ENABLE ROW LEVEL SECURITY;
ALTER TABLE episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE comment_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE devotionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE playback_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE downloads ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PUBLIC READ POLICIES (No auth required)
-- ============================================
-- Series: Public read (drop if exists first)
DROP POLICY IF EXISTS "Public read series" ON series;
CREATE POLICY "Public read series" ON series FOR SELECT USING (true);

-- Episodes: Public read
DROP POLICY IF EXISTS "Public read episodes" ON episodes;
CREATE POLICY "Public read episodes" ON episodes FOR SELECT USING (true);

-- Announcements: Public read (only active/future ones)
DROP POLICY IF EXISTS "Public read announcements" ON announcements;
CREATE POLICY "Public read announcements" ON announcements 
    FOR SELECT USING (scheduled_at >= CURRENT_TIMESTAMP);

-- Comments: Public read (only visible ones)
DROP POLICY IF EXISTS "Public read comments" ON comments;
CREATE POLICY "Public read comments" ON comments 
    FOR SELECT USING (status = 'visible');

-- Devotionals: Public read
DROP POLICY IF EXISTS "Public read devotionals" ON devotionals;
CREATE POLICY "Public read devotionals" ON devotionals FOR SELECT USING (true);

-- ============================================
-- AUTHENTICATED USER POLICIES
-- ============================================
-- User Profiles: Public read for displaying user info in comments
-- Note: Admin operations use service role key which bypasses RLS
-- Security: While this allows public read, the app should only SELECT basic fields (id, name, avatar)
-- when joining with comments. Sensitive fields (email, prefs) should only be selected for own profile.
DROP POLICY IF EXISTS "Public read basic profile info" ON user_profiles;
CREATE POLICY "Public read basic profile info" ON user_profiles 
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users update own profile" ON user_profiles;
CREATE POLICY "Users update own profile" ON user_profiles 
    FOR UPDATE USING (auth.jwt() ->> 'firebase_uid' = firebase_uid);

DROP POLICY IF EXISTS "Users create own profile" ON user_profiles;
CREATE POLICY "Users create own profile" ON user_profiles 
    FOR INSERT WITH CHECK (auth.jwt() ->> 'firebase_uid' = firebase_uid);

-- Comments: Authenticated users can create, update own, delete own
DROP POLICY IF EXISTS "Users create comments" ON comments;
CREATE POLICY "Users create comments" ON comments 
    FOR INSERT WITH CHECK (
        auth.jwt() ->> 'firebase_uid' IS NOT NULL AND
        auth.jwt() ->> 'firebase_uid' = firebase_uid
    );

DROP POLICY IF EXISTS "Users update own comments" ON comments;
CREATE POLICY "Users update own comments" ON comments 
    FOR UPDATE USING (auth.jwt() ->> 'firebase_uid' = firebase_uid);

DROP POLICY IF EXISTS "Users delete own comments" ON comments;
CREATE POLICY "Users delete own comments" ON comments 
    FOR DELETE USING (auth.jwt() ->> 'firebase_uid' = firebase_uid);

-- Comment Likes: Authenticated users can like/unlike
DROP POLICY IF EXISTS "Users manage comment likes" ON comment_likes;
CREATE POLICY "Users manage comment likes" ON comment_likes 
    FOR ALL USING (auth.jwt() ->> 'firebase_uid' = firebase_uid);

-- Playback History: Users can manage their own
DROP POLICY IF EXISTS "Users manage playback history" ON playback_history;
CREATE POLICY "Users manage playback history" ON playback_history 
    FOR ALL USING (auth.jwt() ->> 'firebase_uid' = firebase_uid);

-- Downloads: Users can manage their own
DROP POLICY IF EXISTS "Users manage downloads" ON downloads;
CREATE POLICY "Users manage downloads" ON downloads 
    FOR ALL USING (auth.jwt() ->> 'firebase_uid' = firebase_uid);

-- ============================================
-- ADMIN POLICIES (using service role key)
-- ============================================
-- Note: Admin write operations use service role key which bypasses RLS
-- These policies are for anon key - service role key has full access

-- Series: Admin write (disabled for anon key)
DROP POLICY IF EXISTS "Admin write series" ON series;
CREATE POLICY "Admin write series" ON series FOR ALL USING (false);

-- Episodes: Admin write (disabled for anon key)
DROP POLICY IF EXISTS "Admin write episodes" ON episodes;
CREATE POLICY "Admin write episodes" ON episodes FOR ALL USING (false);

-- Announcements: Admin write (disabled for anon key)
DROP POLICY IF EXISTS "Admin write announcements" ON announcements;
CREATE POLICY "Admin write announcements" ON announcements FOR ALL USING (false);

-- Devotionals: Admin write (disabled for anon key)
DROP POLICY IF EXISTS "Admin write devotionals" ON devotionals;
CREATE POLICY "Admin write devotionals" ON devotionals FOR ALL USING (false);

-- Comments: Admins can moderate (update/delete any)
-- Note: This requires checking user role, which may need a function
-- For now, admins use service role key for moderation

-- ============================================
-- NOTES
-- ============================================
-- 1. Firebase Auth is used for authentication
-- 2. Firebase UID is stored in user_profiles.firebase_uid
-- 3. For RLS policies, we use auth.jwt() ->> 'firebase_uid' to check user
-- 4. Admin operations use Supabase service role key (bypasses RLS)
-- 5. Public read access for content (series, episodes, announcements, devotionals)
-- 6. Authenticated users can create comments, manage playback history, downloads
-- 7. Users can only modify their own data


