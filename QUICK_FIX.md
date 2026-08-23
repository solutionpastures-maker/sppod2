# Quick Fix for Firestore Permission Errors

## The Problem
You're seeing this error:
```
FirebaseError: [code=permission-denied]: Missing or insufficient permissions.
Error loading series: FirebaseError: Missing or insufficient permissions.
```

## Quick Solution (2 Options)

### Option 1: Use Firebase Console (Easiest - 2 minutes)

1. Go to https://console.firebase.google.com/
2. Select project: **solutionpastures-b5a20**
3. Click **Firestore Database** in the left menu
4. Click the **Rules** tab
5. Replace the existing rules with this (for development):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // TEMPORARY: Allow all reads for development
    // TODO: Replace with proper security rules before production
    match /{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

6. Click **Publish**
7. Wait 10-20 seconds for rules to propagate
8. Refresh your app

### Option 2: Use Firebase CLI (If you have it installed)

1. Open terminal in the `sppod2` directory
2. Run:
   ```bash
   firebase deploy --only firestore:rules --project solutionpastures-b5a20
   ```

## For Production

Use the proper security rules from `firestore.rules` file which:
- Allows public read access to series, episodes, announcements, devotionals
- Requires authentication for comments
- Requires admin role for content creation/editing

See `FIRESTORE_SETUP.md` for detailed instructions.

