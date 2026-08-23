# Google Drive File Configuration Guide

## Overview
For the mobile app to stream and download audio files from Google Drive, the files need to be properly configured with sharing permissions.

## Required Google Drive Settings

### 1. File Sharing Settings

For each audio file in Google Drive:

1. **Right-click the file** → **Share**
2. **Change access level**:
   - Click "Restricted" dropdown
   - Select **"Anyone with the link"**
   - **Role**: "Viewer" (read-only access)
   - Click **"Done"**

### 2. Get the Share Link

After setting sharing:
- Copy the share link (it will look like):
  ```
  https://drive.google.com/file/d/FILE_ID/view?usp=sharing
  ```
  or
  ```
  https://drive.google.com/open?id=FILE_ID
  ```

### 3. Link Formats Supported

The app supports these Google Drive link formats:
- `https://drive.google.com/file/d/FILE_ID/view`
- `https://drive.google.com/open?id=FILE_ID`
- `https://drive.google.com/uc?id=FILE_ID`

## Important Notes

### ⚠️ File Size Limits
- Google Drive has download limits for large files
- For files > 100MB, you may need to use the download link format
- Consider splitting very large audio files into parts

### 🔒 Privacy Settings
- **"Anyone with the link"** = Public access (required for streaming)
- **"Restricted"** = Won't work for the app
- Files must be accessible without authentication

### 📱 Mobile App Access
The mobile app will:
1. Extract the file ID from your share link
2. Convert it to a direct download/stream URL
3. Use it for audio playback

## Testing Your Drive Links

### Test in Browser
1. Open the share link in an incognito/private browser window
2. You should be able to view/download without signing in
3. If it asks for permission, the sharing isn't set correctly

### Test Direct Download
Try accessing:
```
https://drive.google.com/uc?export=download&id=YOUR_FILE_ID
```

If this works, your file is properly configured.

## Common Issues

### Issue: "Access Denied" or "Permission Required"
**Solution**: 
- Make sure file is set to "Anyone with the link"
- Check that "Viewer" role is selected
- Try copying the share link again

### Issue: File Won't Stream
**Solution**:
- Use the direct download format: `https://drive.google.com/uc?export=download&id=FILE_ID`
- For streaming, you may need to use: `https://drive.google.com/uc?export=download&id=FILE_ID&confirm=t`
- Consider using a CDN or hosting service for better streaming performance

### Issue: Large Files Timeout
**Solution**:
- Split large files into smaller parts (the app supports multiple parts per episode)
- Use a dedicated audio hosting service for better performance
- Consider using Firebase Storage or Supabase Storage instead

## Best Practices

1. **Organize Files**:
   - Create a dedicated Google Drive folder for sermon audio
   - Set folder to "Anyone with the link" for easier management

2. **File Naming**:
   - Use descriptive names: `SeriesName_Episode01_Part1.mp3`
   - Makes it easier to manage in admin tool

3. **File Format**:
   - Use MP3 for best compatibility
   - Keep file sizes reasonable (50-100MB per part)

4. **Backup Strategy**:
   - Keep original files in a private folder
   - Share copies from a public folder

## Alternative: Use Firebase/Supabase Storage

If Google Drive becomes problematic:
- Upload files directly to Firebase Storage or Supabase Storage
- Better control over access and streaming
- No sharing permission issues
- Better performance for mobile apps

## Quick Checklist

Before adding a Drive link to an episode:
- [ ] File is set to "Anyone with the link"
- [ ] Role is "Viewer" (read-only)
- [ ] Link copied correctly
- [ ] Test link in incognito browser
- [ ] File ID can be extracted from link

