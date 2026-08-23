-- Fix RLS policies for Firebase Auth
-- Since we use Firebase Auth (not Supabase Auth), auth.jwt() is always null.
-- Instead, we pass the Firebase UID via the x-firebase-uid request header
-- and read it using current_setting('request.header.x-firebase-uid', true).
--
-- Run this in Supabase SQL Editor (Dashboard > SQL Editor > New Query)

-- Helper function to get Firebase UID from request header
CREATE OR REPLACE FUNCTION get_firebase_uid()
RETURNS TEXT AS $$
BEGIN
  RETURN COALESCE(
    current_setting('request.header.x-firebase-uid', true),
    ''
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================
-- DROP ALL OLD POLICIES
-- ============================================

-- User Profiles
DROP POLICY IF EXISTS "Public read basic profile info" ON user_profiles;
DROP POLICY IF EXISTS "Users update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users create own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users read own profile" ON user_profiles;

-- Comments
DROP POLICY IF EXISTS "Public read comments" ON comments;
DROP POLICY IF EXISTS "Users create comments" ON comments;
DROP POLICY IF EXISTS "Users update own comments" ON comments;
DROP POLICY IF EXISTS "Users delete own comments" ON comments;

-- Comment Likes
DROP POLICY IF EXISTS "Users manage comment likes" ON comment_likes;

-- Playback History
DROP POLICY IF EXISTS "Users manage playback history" ON playback_history;

-- Downloads
DROP POLICY IF EXISTS "Users manage downloads" ON downloads;

-- Content tables (keep public read, fix admin write)
DROP POLICY IF EXISTS "Public read series" ON series;
DROP POLICY IF EXISTS "Admin write series" ON series;
DROP POLICY IF EXISTS "Public read episodes" ON episodes;
DROP POLICY IF EXISTS "Admin write episodes" ON episodes;
DROP POLICY IF EXISTS "Public read announcements" ON announcements;
DROP POLICY IF EXISTS "Admin write announcements" ON announcements;
DROP POLICY IF EXISTS "Public read devotionals" ON devotionals;
DROP POLICY IF EXISTS "Admin write devotionals" ON devotionals;

-- ============================================
-- PUBLIC READ POLICIES (unchanged)
-- ============================================

CREATE POLICY "Public read series" ON series
  FOR SELECT USING (true);

CREATE POLICY "Public read episodes" ON episodes
  FOR SELECT USING (true);

CREATE POLICY "Public read announcements" ON announcements
  FOR SELECT USING (true);

CREATE POLICY "Public read comments" ON comments
  FOR SELECT USING (status = 'visible');

CREATE POLICY "Public read devotionals" ON devotionals
  FOR SELECT USING (true);

CREATE POLICY "Public read profiles" ON user_profiles
  FOR SELECT USING (true);

-- ============================================
-- USER PROFILE POLICIES (Firebase Auth via header)
-- ============================================

CREATE POLICY "Users create own profile" ON user_profiles
  FOR INSERT WITH CHECK (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users update own profile" ON user_profiles
  FOR UPDATE USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

-- ============================================
-- COMMENT POLICIES
-- ============================================

CREATE POLICY "Users create comments" ON comments
  FOR INSERT WITH CHECK (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users update own comments" ON comments
  FOR UPDATE USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users delete own comments" ON comments
  FOR DELETE USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

-- ============================================
-- COMMENT LIKES POLICIES
-- ============================================

CREATE POLICY "Users create comment likes" ON comment_likes
  FOR INSERT WITH CHECK (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users delete comment likes" ON comment_likes
  FOR DELETE USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users read comment likes" ON comment_likes
  FOR SELECT USING (true);

-- ============================================
-- PLAYBACK HISTORY POLICIES
-- ============================================

CREATE POLICY "Users read own playback history" ON playback_history
  FOR SELECT USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users create playback history" ON playback_history
  FOR INSERT WITH CHECK (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users update own playback history" ON playback_history
  FOR UPDATE USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users delete own playback history" ON playback_history
  FOR DELETE USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

-- ============================================
-- DOWNLOADS POLICIES
-- ============================================

CREATE POLICY "Users read own downloads" ON downloads
  FOR SELECT USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users create downloads" ON downloads
  FOR INSERT WITH CHECK (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users update own downloads" ON downloads
  FOR UPDATE USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

CREATE POLICY "Users delete own downloads" ON downloads
  FOR DELETE USING (
    get_firebase_uid() != '' AND
    firebase_uid = get_firebase_uid()
  );

-- ============================================
-- ADMIN CONTENT POLICIES
-- Admin operations use service role key which bypasses RLS.
-- These block anon key writes to content tables.
-- ============================================

CREATE POLICY "No anon write series" ON series
  FOR INSERT WITH CHECK (false);
CREATE POLICY "No anon update series" ON series
  FOR UPDATE USING (false);
CREATE POLICY "No anon delete series" ON series
  FOR DELETE USING (false);

CREATE POLICY "No anon write episodes" ON episodes
  FOR INSERT WITH CHECK (false);
CREATE POLICY "No anon update episodes" ON episodes
  FOR UPDATE USING (false);
CREATE POLICY "No anon delete episodes" ON episodes
  FOR DELETE USING (false);

CREATE POLICY "No anon write announcements" ON announcements
  FOR INSERT WITH CHECK (false);
CREATE POLICY "No anon update announcements" ON announcements
  FOR UPDATE USING (false);
CREATE POLICY "No anon delete announcements" ON announcements
  FOR DELETE USING (false);

CREATE POLICY "No anon write devotionals" ON devotionals
  FOR INSERT WITH CHECK (false);
CREATE POLICY "No anon update devotionals" ON devotionals
  FOR UPDATE USING (false);
CREATE POLICY "No anon delete devotionals" ON devotionals
  FOR DELETE USING (false);
