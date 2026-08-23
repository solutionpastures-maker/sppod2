# Firestore Security Rules Setup

## Problem
You're getting permission errors when trying to access Firestore collections:
```
FirebaseError: [code=permission-denied]: Missing or insufficient permissions.
```

## Solution

### Step 1: Update Firebase Config
Make sure your `config/firebase.ts` has the correct Firebase configuration (same as admin tool).

### Step 2: Deploy Security Rules

1. **Install Firebase CLI** (if not already installed):
   ```bash
   npm install -g firebase-tools
   ```

2. **Login to Firebase**:
   ```bash
   firebase login
   ```

3. **Initialize Firebase in your project** (if not already done):
   ```bash
   firebase init firestore
   ```
   - Select your Firebase project
   - Use the existing `firestore.rules` file

4. **Deploy the security rules**:
   ```bash
   firebase deploy --only firestore:rules
   ```

### Step 3: Alternative - Update Rules in Firebase Console

If you prefer using the Firebase Console:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `solutionpastures-b5a20`
3. Navigate to **Firestore Database** > **Rules**
4. Copy and paste the rules from `firestore.rules` file
5. Click **Publish**

### Step 4: Test the Rules

The rules allow:
- **Public Read Access**: Anyone can read `series`, `episodes`, `announcements`, `devotionals`, and `comments`
- **Authenticated Write**: Only authenticated users can create comments
- **Admin Write**: Only admins can create/update/delete content (series, episodes, announcements, devotionals)

### Important Notes

1. **For Development/Testing**: You can temporarily use more permissive rules:
   ```javascript
   // TEMPORARY - For development only
   match /{document=**} {
     allow read, write: if true;
   }
   ```
   ⚠️ **Never use this in production!**

2. **User Roles**: Make sure user documents in the `users` collection have a `role` field set to `'admin'` for admin users.

3. **Authentication**: The mobile app needs to authenticate users before they can write comments. Make sure Firebase Auth is properly configured.

### Collections Structure

The rules expect these collections:
- `users` - User profiles with `role` field
- `series` - Sermon series
- `episodes` - Individual episodes/sermons
- `announcements` - Church announcements
- `devotionals` - Daily devotionals
- `comments` - Comments on episodes
- `sermons` - Legacy sermons (for backward compatibility)

### Troubleshooting

If you still get permission errors after deploying rules:

1. **Check Firebase Console**: Verify rules were deployed successfully
2. **Check User Authentication**: Make sure users are authenticated for write operations
3. **Check User Role**: For admin operations, verify the user document has `role: 'admin'`
4. **Check Collection Names**: Ensure collection names match exactly (case-sensitive)
5. **Wait a few seconds**: Rules can take a moment to propagate

