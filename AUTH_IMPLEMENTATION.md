# Authentication Implementation

## Overview

Authentication has been fully implemented using Firebase Authentication. Users can sign up, sign in, reset passwords, and manage their profiles.

## Features

### Authentication Features
- ✅ Email/Password Sign Up
- ✅ Email/Password Sign In
- ✅ Password Reset (Forgot Password)
- ✅ Sign Out
- ✅ Persistent Sessions (users stay logged in)
- ✅ User Profile Management
- ✅ User Preferences (notifications, download quality)

### User Profile
- Name and email management
- Push notification preferences
- Download quality settings (low, medium, high)
- Profile stored in Firestore

## Architecture

### Services
- **`services/authService.ts`**: Core authentication functions
  - `signIn()` - Sign in with email/password
  - `signUp()` - Create new account
  - `signOut()` - Sign out current user
  - `resetPassword()` - Send password reset email
  - `getUserProfile()` - Get user profile from Firestore
  - `updateUserProfile()` - Update user profile and preferences

### Context
- **`contexts/AuthContext.tsx`**: Global auth state management
  - `AuthProvider` - Wraps app and provides auth state
  - `useAuth()` - Hook to access auth state
  - Automatically loads user profile from Firestore
  - Listens to auth state changes

### Screens
- **`screens/LoginScreen.tsx`**: Sign in screen
- **`screens/SignupScreen.tsx`**: Sign up screen
- **`screens/ForgotPasswordScreen.tsx`**: Password reset screen
- **`screens/ProfileScreen.tsx`**: User profile and settings

### Navigation
- **`navigation/AuthNavigator.tsx`**: Stack navigator for auth screens
- **`navigation/ProfileStack.tsx`**: Stack navigator for profile
- **`navigation/AppNavigator.tsx`**: Conditionally shows auth or main app
- **`navigation/TabNavigator.tsx`**: Added Profile tab

## User Flow

1. **First Launch**: User sees Login screen
2. **Sign Up**: User can create account with name, email, password
3. **Sign In**: User enters email/password to access app
4. **Authenticated**: User sees main app with all tabs including Profile
5. **Profile**: User can update name, preferences, and sign out

## Firebase Setup

### Firestore Structure

The app expects a `users` collection in Firestore with the following structure:

```typescript
{
  uid: string;              // Firebase Auth UID
  name: string;              // User's display name
  email: string;             // User's email
  avatar?: string;           // Optional avatar URL
  role?: 'user' | 'admin';   // User role (default: 'user')
  prefs?: {
    notifications: boolean;   // Push notification preference
    downloadQuality: 'low' | 'medium' | 'high';  // Download quality
  };
  createdAt?: Date;          // Account creation date
}
```

### Firestore Rules

Make sure your Firestore rules allow:
- Users to read/write their own profile
- Admins to read/write any profile (if needed)

Example rules:
```javascript
match /users/{userId} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
  allow read, write: if request.auth != null && 
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
}
```

## Usage

### Accessing Auth State

```typescript
import { useAuth } from '../contexts/AuthContext';

function MyComponent() {
  const { user, userProfile, loading } = useAuth();
  
  if (loading) {
    return <Loading />;
  }
  
  if (!user) {
    return <Text>Please sign in</Text>;
  }
  
  return <Text>Welcome, {userProfile?.name}!</Text>;
}
```

### Signing In

```typescript
import { signIn } from '../services/authService';

try {
  await signIn(email, password);
  // User is now signed in, navigation handled automatically
} catch (error) {
  console.error('Sign in failed:', error.message);
}
```

### Updating Profile

```typescript
import { updateUserProfile } from '../services/authService';
import { useAuth } from '../contexts/AuthContext';

const { user, refreshProfile } = useAuth();

await updateUserProfile(user.uid, {
  name: 'New Name',
  prefs: {
    notifications: true,
    downloadQuality: 'high',
  },
});
await refreshProfile(); // Refresh the profile in context
```

## Security Notes

1. **Firebase Auth**: Handles password hashing and secure token management
2. **Firestore Rules**: Protect user data with proper security rules
3. **Error Messages**: User-friendly error messages without exposing sensitive info
4. **Session Persistence**: Users stay logged in across app restarts

## Testing

### Test Sign Up
1. Open app (should show Login screen)
2. Tap "Sign Up"
3. Enter name, email, password
4. Should navigate to main app

### Test Sign In
1. Sign out from Profile tab
2. Enter email/password
3. Should navigate to main app

### Test Password Reset
1. On Login screen, tap "Forgot Password"
2. Enter email
3. Check email for reset link

### Test Profile
1. Go to Profile tab
2. Update name and preferences
3. Tap "Save Changes"
4. Changes should persist

## Future Enhancements

Possible improvements:
- Social login (Google, Apple)
- Email verification
- Profile picture upload
- Account deletion
- Two-factor authentication
- Remember me option
- Biometric authentication

