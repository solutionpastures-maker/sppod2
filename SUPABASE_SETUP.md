# Supabase Setup for Mobile App

## Environment Variables Required

You need to add these environment variables to your Expo app. Create a `.env` file in the `sppod2` directory:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## How to Get Your Supabase Credentials

1. Go to your Supabase Dashboard: https://app.supabase.com
2. Select your project
3. Go to **Settings** → **API**
4. Copy:
   - **Project URL** → Use for `EXPO_PUBLIC_SUPABASE_URL`
   - **anon/public key** → Use for `EXPO_PUBLIC_SUPABASE_ANON_KEY`

## Important Notes

- The `EXPO_PUBLIC_` prefix is required for Expo to expose these variables to your app
- These are public keys - safe to use in client-side code
- The anon key has read access to public tables (series, episodes) based on your RLS policies

## Testing

After setting up:
1. Restart your Expo dev server
2. The Series screen should now fetch data from Supabase
3. Check the console for any connection errors

## Troubleshooting

### "Supabase configuration missing" warning
- Make sure `.env` file exists in `sppod2` directory
- Variables must start with `EXPO_PUBLIC_`
- Restart Expo dev server after adding variables

### "Failed to load series" error
- Check Supabase URL and key are correct
- Verify RLS policies allow public read access
- Check network connection
- Look at console logs for detailed error messages

