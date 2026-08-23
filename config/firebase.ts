/**
 * Firebase configuration for React Native
 * Replace with your actual Firebase config
 * Get this from Firebase Console > Project Settings > General > Your apps
 *
 * For React Native, we use the web SDK (firebase v9+) which works with Expo
 */

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence, getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// Firebase configuration (same as admin tool)
const firebaseConfig = {
  apiKey: "AIzaSyB27gSaURkTBef5_OK-zWvod0_iGDP7Kxo",
  authDomain: "solutionpastures-b5a20.firebaseapp.com",
  databaseURL: "https://solutionpastures-b5a20-default-rtdb.firebaseio.com",
  projectId: "solutionpastures-b5a20",
  storageBucket: "solutionpastures-b5a20.firebasestorage.app",
  messagingSenderId: "853275865378",
  appId: "1:853275865378:web:5c6d9498b9666a5330757b",
  measurementId: "G-WEP5B0QP5D"
};

// Initialize Firebase (avoid re-initializing if already initialized)
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage)
  });
  db = getFirestore(app);
} else {
  app = getApps()[0];
  // Try to initialize auth with persistence, fall back to getAuth if already initialized
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(ReactNativeAsyncStorage)
    });
  } catch (error) {
    // Auth already initialized, use getAuth
    auth = getAuth(app);
  }
  db = getFirestore(app);
}

// For push notifications, use expo-notifications instead of Firebase Cloud Messaging directly
// FCM will be handled through expo-notifications

export { app, auth, db };
