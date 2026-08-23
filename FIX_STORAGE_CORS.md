# Fix Firebase Storage CORS Error

## The Problem
You're getting CORS errors when trying to upload images to Firebase Storage from the admin dashboard:
```
Access to XMLHttpRequest at 'https://firebasestorage.googleapis.com/...' 
from origin 'http://localhost:3000' has been blocked by CORS policy
```

## Solution: Configure Firebase Storage CORS

Firebase Storage needs CORS rules to allow uploads from your local development server.

### Option 1: Using gsutil (Recommended)

1. **Install Google Cloud SDK** (if not installed):
   - Download from: https://cloud.google.com/sdk/docs/install
   - Or use: `npm install -g gsutil` (if available)

2. **Authenticate**:
   ```bash
   gcloud auth login
   ```

3. **Set your project**:
   ```bash
   gcloud config set project solutionpastures-b5a20
   ```

4. **Create CORS configuration file**:
   - Use the `firebase-storage-cors.json` file I created
   - Or create a file with this content:
   ```json
   [
     {
       "origin": ["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000"],
       "method": ["GET", "POST", "PUT", "DELETE", "HEAD"],
       "maxAgeSeconds": 3600,
       "responseHeader": ["Content-Type", "Authorization", "x-goog-resumable"]
     }
   ]
   ```

5. **Apply CORS configuration**:
   ```bash
   gsutil cors set firebase-storage-cors.json gs://solutionpastures-b5a20.firebasestorage.app
   ```

### Option 2: Using Firebase Console (Easier but Limited)

Firebase Console doesn't directly support CORS configuration, but you can:

1. **Use Firebase Storage Rules** to allow uploads
2. Go to Firebase Console → Storage → Rules
3. Make sure rules allow authenticated uploads:
   ```javascript
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       match /{allPaths=**} {
         allow read: if true;
         allow write: if request.auth != null;
       }
     }
   }
   ```

### Option 3: Use Supabase Storage Instead (Already Configured)

Since you already have Supabase configured in the admin tool, you can use Supabase Storage for image uploads instead of Firebase Storage. This avoids CORS issues.

**Update the Series creation to use Supabase:**

In `app/series/new/page.tsx`, change the image upload to use Supabase:

```typescript
import { uploadToSupabase } from '../../../lib/supabase';

// Instead of:
// thumbnailURL = await uploadFile(formData.imageFile, thumbnailPath);

// Use:
if (formData.imageFile) {
  const thumbnailPath = `series/${Date.now()}_${formData.imageFile.name}`;
  imageUrl = await uploadToSupabase(formData.imageFile, 'series', thumbnailPath);
}
```

### Quick Fix: Update Storage Rules

1. Go to https://console.firebase.google.com/
2. Select project: **solutionpastures-b5a20**
3. Navigate to **Storage** → **Rules**
4. Paste this:
   ```javascript
   rules_version = '2';
   service firebase.storage {
     match /b/{bucket}/o {
       match /{allPaths=**} {
         allow read: if true;
         allow write: if request.auth != null;
       }
     }
   }
   ```
5. Click **Publish**

This allows authenticated users to upload files, but you still need to configure CORS for browser uploads.

## Recommended: Use Supabase for File Uploads

Since you're already using Supabase for audio files, I recommend using Supabase Storage for images too. It handles CORS automatically and is easier to configure.

Would you like me to update the admin tool to use Supabase Storage for image uploads instead?

