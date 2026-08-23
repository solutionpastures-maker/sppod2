-- Fix RLS Policies to Prevent Infinite Recursion
-- Run this in Supabase SQL Editor

-- Drop existing policies that might cause recursion
DROP POLICY IF EXISTS "Public read series" ON series;
DROP POLICY IF EXISTS "Admin write series" ON series;
DROP POLICY IF EXISTS "Public read episodes" ON episodes;
DROP POLICY IF EXISTS "Admin write episodes" ON episodes;

-- Recreate policies with simpler logic to avoid recursion
-- Public read access (no auth checks needed)
CREATE POLICY "Public read series" ON series 
    FOR SELECT 
    USING (true);

-- Admin write access (only service role, no auth.role() check to avoid recursion)
CREATE POLICY "Admin write series" ON series 
    FOR ALL 
    USING (false); -- Disable write via anon key, use service role key for admin operations

-- Episodes: Public read access
CREATE POLICY "Public read episodes" ON episodes 
    FOR SELECT 
    USING (true);

-- Episodes: Admin write access
CREATE POLICY "Admin write episodes" ON episodes 
    FOR ALL 
    USING (false); -- Disable write via anon key, use service role key for admin operations

-- Note: Write operations should be done using the service role key from the admin tool
-- The service role key bypasses RLS entirely, so these policies only affect anon key access

