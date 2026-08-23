# Update Firestore Rules - Fix Permission Errors

## The Problem
The admin dashboard is trying to read all users but getting permission denied because the rules only allow reading your own user.

## Quick Fix (2 Options)

### Option 1: Use Development Rules (Easiest - for testing)

1. Go to https://console.firebase.google.com/
2. Select project: **solutionpastures-b5a20**
3. Click **Firestore Database** > **Rules**
4. Copy and paste this (for development/testing):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // DEVELOPMENT RULES - Allow authenticated users to read/write everything
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

5. Click **Publish**
6. Make sure you're logged in to the admin dashboard

### Option 2: Use Updated Production Rules

1. Go to https://console.firebase.google.com/
2. Select project: **solutionpastures-b5a20**
3. Click **Firestore Database** > **Rules**
4. Copy the entire content from `firestore.rules` file
5. Paste it in the Rules editor
6. Click **Publish**

The updated rules now allow:
- Admins to read all users (for admin dashboard)
- Users to read their own user data
- Public read access to series, episodes, announcements, devotionals
- Authenticated users can create comments

## Important Notes

1. **Authentication Required**: The admin dashboard must be logged in to access Firestore
2. **Admin Role**: Make sure your user document in Firestore has `role: 'admin'` field
3. **Wait Time**: Rules can take 10-20 seconds to propagate after publishing

## Check Your User Document

Make sure your user document exists in Firestore at:
- Collection: `users`
- Document ID: Your Firebase Auth UID
- Fields should include: `role: 'admin'` (for admin access)

If the user document doesn't exist, create it manually in Firestore Console or through the admin signup flow.

