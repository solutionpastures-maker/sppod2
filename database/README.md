# Database Schema Setup

## Overview
This SQL schema creates **only Series and Episodes tables** in Supabase. All other data (users, announcements, comments, devotionals) remains in Firebase/Firestore.

## Quick Start

### Supabase Dashboard (Easiest)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the entire contents of `schema.sql`
4. Click **Run**
5. Tables will be created with all indexes and policies

### Using psql Command Line

```bash
psql -h your-db-host -U postgres -d postgres -f schema.sql
```

## Tables Created

### Supabase Tables (PostgreSQL)
- **series** - Sermon series
- **episodes** - Individual episodes/sermons within series

### Firestore Collections (Firebase)
- **users** - User accounts and profiles
- **announcements** - Church announcements
- **comments** - Comments on episodes
- **devotionals** - Daily devotionals
- **messages** - Chat messages (if used)
- **chats** - Chat rooms/groups (if used)
- **sermons** - Legacy sermons (if used)

## Features

### Indexes
- All foreign keys are indexed
- Common query fields are indexed (dates, series_id, etc.)
- Array fields use GIN indexes for efficient searching

### Row Level Security (RLS)
- All tables have RLS enabled
- **Public read access** - Anyone can read series and episodes
- **Admin write access** - Use service role key for admin operations

### Automatic Timestamps
- `created_at` - Set automatically on insert
- `updated_at` - Updated automatically via triggers

## Data Types

- **UUID** - Primary keys (using uuid-ossp extension)
- **TEXT** - For long text fields
- **VARCHAR** - For limited length strings
- **JSONB** - For structured data (parts, chapters)
- **TEXT[]** - For arrays (tags)
- **TIMESTAMP WITH TIME ZONE** - For all timestamps

## Integration Notes

### Admin Tool (Next.js)
- Use Supabase client with **service role key** for admin operations
- This bypasses RLS and allows full CRUD operations
- Store service role key in environment variables (server-side only!)

### Mobile App (React Native)
- Use Supabase client with **anon/public key** for reading
- Public read policies allow mobile app to fetch series and episodes
- No authentication needed for reading content

### Example: Admin Tool Setup

```typescript
// lib/supabase-admin.ts (server-side only!)
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // Server-side only!
);
```

### Example: Mobile App Setup

```typescript
// config/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY! // Public key is fine
);
```

## Next Steps

1. Run the SQL schema in Supabase
2. Set up Supabase Storage buckets (for series images)
3. Configure environment variables:
   - Admin tool: `SUPABASE_SERVICE_ROLE_KEY` (server-side)
   - Mobile app: `EXPO_PUBLIC_SUPABASE_ANON_KEY` (public)
4. Update admin tool to use Supabase for series/episodes
5. Update mobile app to read from Supabase for series/episodes
6. Keep Firebase/Firestore for all other data
