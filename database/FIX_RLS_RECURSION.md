# Fix: Infinite Recursion in RLS Policies

## Problem
The error `infinite recursion detected in policy for relation "users"` occurs when RLS policies reference `auth.role()` or check authentication, which triggers checks on Supabase's built-in `auth.users` table, creating a circular dependency.

## Solution

Run the SQL in `fix-rls-policies.sql` in your Supabase SQL Editor to fix the policies.

### Quick Fix Steps:

1. Go to Supabase Dashboard → SQL Editor
2. Copy and paste the contents of `fix-rls-policies.sql`
3. Click **Run**
4. Restart your mobile app

## What Changed

### Before (Causing Recursion):
```sql
CREATE POLICY "Admin write series" ON series FOR ALL
    USING (auth.role() = 'service_role' OR auth.role() = 'authenticated');
```

The `auth.role()` function triggers checks on `auth.users`, causing recursion.

### After (Fixed):
```sql
CREATE POLICY "Admin write series" ON series FOR ALL
    USING (false); -- Disable write via anon key
```

- **Read operations**: `USING (true)` - Anyone can read (no auth check needed)
- **Write operations**: `USING (false)` - Disabled for anon key (use service role key instead)

## Why This Works

1. **Public reads** work with `USING (true)` - no auth checks, no recursion
2. **Admin writes** use the **service role key** which bypasses RLS entirely
3. No `auth.role()` calls = no recursion

## Verification

After running the fix:
1. Mobile app should be able to read series/episodes
2. Admin tool can still write using service role key
3. No more recursion errors

## Important Notes

- The service role key **bypasses RLS**, so write operations from the admin tool will work regardless of these policies
- These policies only control access when using the **anon key** (mobile app)
- The mobile app only needs **read access**, which is now `USING (true)` - no recursion

