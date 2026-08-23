# Solution Pastures Podcast App

A mobile-first React Native app for streaming, downloading, and engaging with sermon series and episodes. Built with Expo, Firebase Auth, and Supabase.

## 🚀 Features

- **Content Browsing**: Browse series and episodes with rich metadata
- **Audio Playback**: Background playback with lock-screen controls using react-native-track-player
- **Offline Downloads**: Download episodes for offline listening
- **Continue Listening**: Resume where you left off across devices
- **Comments**: Engage with community through threaded comments
- **Announcements**: Push notifications for church events
- **Devotionals**: Daily devotional content
- **Guest Mode**: Browse content without signing in (login required for comments, downloads, profile)

## 📋 Prerequisites

- Node.js 18+ and npm/yarn
- Expo CLI (`npm install -g expo-cli`)
- Firebase project with Authentication enabled
- Supabase project
- iOS Simulator / Android Emulator or physical device

## 🛠️ Setup

### 1. Clone and Install

```bash
git clone <repository-url>
cd sppod2
npm install
```

### 2. Environment Variables

Create a `.env` file in the root directory:

```env
# Supabase Configuration
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Firebase Configuration (already in config/firebase.ts)
# Update if needed
```

Get your Supabase credentials from: Supabase Dashboard → Settings → API

### 3. Database Setup

1. Go to Supabase Dashboard → SQL Editor
2. Run the complete schema: Copy and paste `database/schema-complete.sql`
3. Click **Run**
4. Verify tables are created in Table Editor

### 4. Firebase Setup

1. Enable Authentication in Firebase Console
2. Enable Email/Password authentication method
3. Update `config/firebase.ts` with your Firebase config (already configured)

### 5. Run the App

```bash
# Start Expo dev server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

## 📁 Project Structure

```
sppod2/
├── config/           # Configuration files (Firebase, Supabase)
├── contexts/         # React contexts (Auth)
├── database/         # Database schemas and migrations
├── navigation/       # Navigation setup
├── screens/          # App screens
├── services/         # Business logic and API calls
├── types/            # TypeScript types
└── utils/            # Utility functions
```

## 🏗️ Architecture

### Authentication
- **Firebase Auth**: Handles user authentication (email/password)
- **Supabase**: Stores user profiles and all app data
- **Guest Mode**: Users can browse without login; login required for comments, downloads, profile

### Data Storage
- **Supabase (PostgreSQL)**: All data storage
  - `series` - Sermon series
  - `episodes` - Individual episodes
  - `user_profiles` - User data (linked to Firebase UID)
  - `announcements` - Church announcements
  - `comments` - Episode comments
  - `devotionals` - Daily devotionals
  - `playback_history` - Listening progress
  - `downloads` - Offline download tracking

### Audio Playback
- **react-native-track-player**: Native audio engine for background playback
- **expo-av**: Removed (using track player only)

## 🔑 Key Services

- `authService.ts` - Authentication (Firebase Auth + Supabase profiles)
- `seriesService.ts` - Series and episodes (Supabase)
- `announcementsService.ts` - Announcements (Supabase)
- `commentsService.ts` - Comments with threading (Supabase)
- `devotionalsService.ts` - Devotionals (Supabase)
- `playbackHistoryService.ts` - Continue Listening feature
- `downloadsService.ts` - Offline downloads management
- `trackPlayerService.ts` - Audio playback
- `notificationService.ts` - Push notifications

## 🎯 Development

### Adding a New Feature

1. Create service in `services/`
2. Add screen in `screens/`
3. Update navigation in `navigation/`
4. Add types in `types/`

### Database Changes

1. Update `database/schema-complete.sql`
2. Create migration script if needed
3. Update services to use new schema
4. Test thoroughly

## 📱 Building for Production

```bash
# Android
npm run build:prod:android

# iOS
npm run build:prod:ios
```

## 🔒 Security Notes

- Supabase RLS policies control data access
- Public read access for content (series, episodes, announcements, devotionals)
- Authenticated users can create comments, manage downloads, sync playback history
- Admin operations use service role key (bypasses RLS)

## 🐛 Troubleshooting

### "Cannot find native module" errors
- Rebuild the app: `npm run android` or `npm run ios`
- Native modules require a development build (not Expo Go)

### Network request failed
- Check Supabase URL and keys in `.env`
- Verify Supabase project is active
- Check network connectivity

### Authentication issues
- Verify Firebase Auth is enabled
- Check Firebase config in `config/firebase.ts`
- Ensure user profile is created in Supabase after signup

## 📚 Documentation

- `AUTH_IMPLEMENTATION.md` - Authentication setup
- `database/migration-guide.md` - Database migration guide
- `NOTIFICATIONS_SETUP.md` - Push notifications setup

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## 📄 License

[Your License Here]

## 🙏 Acknowledgments

Built with:
- React Native & Expo
- Firebase Authentication
- Supabase (PostgreSQL)
- react-native-track-player
- React Navigation

