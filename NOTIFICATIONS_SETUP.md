# Announcement Notifications & Auto-Cleanup Setup

## Overview

The app now automatically:
1. **Schedules push notifications** for announcements based on their scheduled dates
2. **Sends reminders** 1 day before and 1 hour before the event
3. **Sends notification** at the scheduled time
4. **Auto-deletes** expired announcements from the database

## Features

### Notification Scheduling
- **1 Day Before**: "Upcoming Event Tomorrow" reminder
- **1 Hour Before**: "Event Starting Soon" reminder  
- **At Scheduled Time**: Full announcement notification

### Auto-Cleanup
- Expired announcements (scheduled date has passed) are automatically deleted
- Cleanup runs:
  - On app startup
  - Every 24 hours while app is running
  - When fetching announcements

## Setup Requirements

### 1. Install Dependencies
Already installed:
- `expo-notifications` - For push notifications
- `expo-task-manager` - For background tasks (if needed)

### 2. Rebuild Dev Client
Since `expo-notifications` is a native module, you need to rebuild:

```bash
npm run build:dev:android
```

### 3. Notification Permissions
The app will automatically request notification permissions on first launch.

### 4. Firebase Firestore Index (Optional)
If you want to optimize queries, create a composite index in Firestore:
- Collection: `announcements`
- Fields: `scheduledAt` (Ascending)

However, the current implementation filters client-side to avoid index requirements.

## How It Works

### When Admin Creates Announcement
1. Admin tool creates announcement with `scheduledAt` date
2. Announcement is stored in Firestore

### When Mobile App Fetches Announcements
1. App checks for expired announcements and deletes them
2. App fetches all upcoming announcements
3. For each announcement, schedules 3 notifications:
   - 1 day before
   - 1 hour before
   - At scheduled time

### Notification Flow
```
Announcement scheduled for: Dec 10, 2025 at 2:00 PM

Notifications scheduled:
- Dec 9, 2025 at 2:00 PM: "Upcoming Event Tomorrow"
- Dec 10, 2025 at 1:00 PM: "Event Starting Soon"
- Dec 10, 2025 at 2:00 PM: Full announcement
```

### Cleanup Flow
```
Daily cleanup checks:
- Find all announcements where scheduledAt < now
- Cancel any scheduled notifications for those announcements
- Delete the announcement documents from Firestore
```

## Testing

### Test Notifications
1. Create an announcement in admin tool with scheduled date in the future
2. Open the mobile app
3. Check that notifications are scheduled (check logs)
4. Wait for notification times or adjust system time to test

### Test Cleanup
1. Create an announcement with scheduled date in the past
2. Open the mobile app
3. Check that the announcement is deleted
4. Verify no notifications are scheduled for it

## Configuration

### Notification Channel (Android)
The app creates a notification channel called "Announcements" with:
- High importance
- Vibration pattern
- Default sound

### Cleanup Interval
Currently set to run every 24 hours. To change, edit `App.tsx`:

```typescript
const cleanupInterval = setInterval(() => {
  cleanupExpiredAnnouncements().catch(console.error);
}, 24 * 60 * 60 * 1000); // Change this value
```

## Troubleshooting

### Notifications Not Showing
1. Check notification permissions are granted
2. Verify the announcement's scheduled date is in the future
3. Check device notification settings
4. Rebuild dev client if using native modules

### Announcements Not Deleting
1. Check Firestore permissions allow deletion
2. Verify the scheduled date is actually in the past
3. Check console logs for errors

### Too Many Notifications
- The app schedules notifications for ALL announcements when fetched
- If you have many announcements, consider limiting the number scheduled
- Or add a filter to only schedule for pinned/important announcements

## Future Enhancements

Possible improvements:
1. User preferences to enable/disable notifications
2. Custom notification times (e.g., 2 days before, 30 minutes before)
3. Notification categories/types
4. Background sync for cleanup (using expo-task-manager)
5. Notification history/log

