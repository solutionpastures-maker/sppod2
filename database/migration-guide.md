# Migration Guide: Firestore to Supabase

## Overview
This guide helps you migrate from Firestore to Supabase while keeping Firebase Auth for authentication.

## Step 1: Run the Complete Schema

1. Go to Supabase Dashboard → SQL Editor
2. Copy and paste the entire contents of `schema-complete.sql`
3. Click **Run**
4. Verify all tables are created in the Table Editor

## Step 2: Migrate Existing Data (if any)

If you have existing data in Firestore, you'll need to export and import it.

### Export from Firestore
Use Firebase Console or a script to export:
- `announcements` collection
- `comments` collection  
- `devotionals` collection
- `users` collection (user profiles only, not auth)

### Import to Supabase
Create a migration script or use Supabase Dashboard to import:

```sql
-- Example: Import announcements
INSERT INTO announcements (id, title, body, scheduled_at, pinned, created_at)
SELECT 
    gen_random_uuid(), -- Generate new UUID
    data->>'title',
    data->>'body',
    (data->>'scheduledAt')::timestamp with time zone,
    (data->>'pinned')::boolean,
    (data->>'createdAt')::timestamp with time zone
FROM json_array_elements('[...your exported json...]') AS data;
```

## Step 3: Update Environment Variables

Add to your `.env` file:
```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

## Step 4: Update Supabase Config for Firebase Auth

Since we're using Firebase Auth, we need to set up Supabase to accept Firebase JWT tokens.

### Option A: Use Firebase UID directly (Recommended)
Store Firebase UID in user_profiles and use it for RLS checks.

### Option B: Create Supabase Auth users (Alternative)
Sync Firebase Auth users to Supabase Auth, but this adds complexity.

## Step 5: Update RLS Policies for Firebase Auth

The schema includes policies that check `auth.jwt() ->> 'firebase_uid'`, but Supabase doesn't natively support Firebase tokens.

**Solution**: We'll use a custom approach:
1. Store Firebase UID in user_profiles
2. For RLS, we'll need to pass Firebase UID as a header or use a different approach
3. Or use service role key for authenticated operations (less secure but simpler)

**Recommended**: Use a Supabase Edge Function to validate Firebase tokens and set user context.

## Step 6: Test Migration

1. Test public reads (series, episodes, announcements)
2. Test authenticated operations (comments, profile)
3. Verify RLS policies work correctly

## Important Notes

- **Firebase Auth**: Still used for authentication
- **Supabase**: Used for all data storage
- **RLS**: May need adjustment based on Firebase Auth integration
- **Service Role Key**: Used for admin operations (bypasses RLS)


