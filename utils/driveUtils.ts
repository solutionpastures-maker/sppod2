/**
 * Google Drive utility functions for the mobile app
 * Handles conversion of Drive share links to streamable URLs
 */

/**
 * Extract file ID from Google Drive share URL
 * Supports multiple Google Drive URL formats
 */
export function extractDriveFileId(url: string): string | null {
  if (!url) return null;

  // Pattern 1: /file/d/FILE_ID/ or /file/d/FILE_ID/view
  const match1 = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match1) return match1[1];

  // Pattern 2: ?id=FILE_ID or &id=FILE_ID
  const match2 = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (match2) return match2[1];

  // Pattern 3: /uc?id=FILE_ID
  const match3 = url.match(/\/uc\?id=([a-zA-Z0-9_-]+)/);
  if (match3) return match3[1];

  return null;
}

/**
 * Convert Google Drive share link to direct download URL
 * This format works best for streaming audio files
 * 
 * @param shareUrl - Google Drive share URL
 * @returns Direct download URL for audio playback
 */
export function convertDriveToStreamUrl(shareUrl: string): string {
  const fileId = extractDriveFileId(shareUrl);
  if (!fileId) {
    throw new Error('Invalid Google Drive URL format');
  }

  // Use the open format that better supports HTTP range requests for seeking
  // This requires the file to be set to "Anyone with the link"
  // The 'open' format is better for streaming with seeking support
  return `https://drive.google.com/uc?export=open&id=${fileId}`;
}

/**
 * Alternative: Get direct download URL with confirmation
 * Use this if the standard format doesn't work
 */
export function convertDriveToDownloadUrl(shareUrl: string): string {
  const fileId = extractDriveFileId(shareUrl);
  if (!fileId) {
    throw new Error('Invalid Google Drive URL format');
  }

  // This format forces download but may work better for large files
  return `https://drive.google.com/uc?export=download&id=${fileId}&confirm=t`;
}

/**
 * Get Google Drive file preview URL (for thumbnails/images)
 */
export function getDrivePreviewUrl(shareUrl: string): string {
  const fileId = extractDriveFileId(shareUrl);
  if (!fileId) {
    throw new Error('Invalid Google Drive URL format');
  }

  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
}

/**
 * Validate Google Drive URL format
 */
export function isValidDriveUrl(url: string): boolean {
  if (!url) return false;
  return extractDriveFileId(url) !== null;
}

/**
 * Check if a Drive URL is properly configured for public access
 * Note: This is a client-side check - actual access depends on Drive sharing settings
 */
export async function testDriveAccess(fileId: string): Promise<boolean> {
  try {
    const testUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
    const response = await fetch(testUrl, { method: 'HEAD' });
    
    // If we get a response (even if redirected), the file is accessible
    return response.ok || response.status === 302 || response.status === 303;
  } catch (error) {
    return false;
  }
}
