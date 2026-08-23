-- Fix for user_profiles RLS policy infinite recursion
-- Run this in Supabase SQL Editor

-- Drop the old policy if it exists
DROP POLICY IF EXISTS "Users read own profile" ON user_profiles;

-- Create new public read policy (no recursion)
DROP POLICY IF EXISTS "Public read basic profile info" ON user_profiles;
CREATE POLICY "Public read basic profile info" ON user_profiles 
    FOR SELECT USING (true);

-- Keep the update and insert policies as they are
-- (These should already exist, but included for completeness)
DROP POLICY IF EXISTS "Users update own profile" ON user_profiles;
CREATE POLICY "Users update own profile" ON user_profiles 
    FOR UPDATE USING (auth.jwt() ->> 'firebase_uid' = firebase_uid);

DROP POLICY IF EXISTS "Users create own profile" ON user_profiles;
CREATE POLICY "Users create own profile" ON user_profiles 
    FOR INSERT WITH CHECK (auth.jwt() ->> 'firebase_uid' = firebase_uid);

