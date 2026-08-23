# Fix for Admin Dashboard Permission Errors

## The Issue
Even though you have an admin account (`role: "admin"`), you're getting permission errors when the admin dashboard tries to read all users.

## Solution: Use Admin-Optimized Rules

I've created `firestore.rules.admin` which is optimized for admin tool usage. It allows authenticated users to read all users (needed for the admin dashboard).

### Steps to Fix:

1. **Go to Firebase Console**
   - https://console.firebase.google.com/
   - Select project: **solutionpastures-b5a20**
   - Navigate to **Firestore Database** > **Rules**

2. **Copy the Admin Rules**
   - Open `firestore.rules.admin` file
   - Copy the entire content

3. **Paste and Publish**
   - Paste into the Rules editor
   - Click **Publish**
   - Wait 10-20 seconds

4. **Refresh Admin Dashboard**
   - The permission errors should be resolved

## What These Rules Do:

✅ **Allows authenticated users to read all users** (needed for admin dashboard)  
✅ **Public read access** to series, episodes, announcements, devotionals  
✅ **Admin-only write access** to content collections  
✅ **Users can create/update their own profile**  
✅ **Admins can update any user**  

## Alternative: Development Rules (Even Simpler)

If you want the simplest setup for development, use `firestore.rules.dev`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

This allows any authenticated user to read/write everything. Perfect for development, but **not for production**.

## Your Admin Account

Based on your Firestore data, you have:
- **User ID**: `6PrHoMmo0WVCn2qnDB8dRvPbaCe2`
- **Email**: `leslie@solutionpastures.com`
- **Role**: `admin` ✅
- **Display Name**: `Leslie Osei`

Make sure you're logged in with this account in the admin dashboard!

