import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  NativeModules,
} from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import { AuthProvider } from './contexts/AuthContext';
import { AppNavigator } from './navigation/AppNavigator';
import { setupTrackPlayer } from './services/trackPlayerService';
import { requestNotificationPermissions } from './services/notificationService';
import { colors } from './constants/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
    },
    mutations: {
      retry: 1,
    },
  },
});

const FONT_MAP = {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
};

async function loadAppFonts() {
  // Older development builds predate expo-font; skip instead of crashing.
  if (!NativeModules.ExpoFontLoader) {
    console.warn(
      'ExpoFontLoader missing — using system fonts. Rebuild the development client to enable Playfair / DM Sans.'
    );
    return;
  }
  // Dynamic import so expo-font is not evaluated when the native module is absent.
  const Font = await import('expo-font');
  await Font.loadAsync(FONT_MAP);
}

export default function App() {
  const [servicesReady, setServicesReady] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await loadAppFonts();
      } catch (error) {
        console.warn('Font load failed; continuing with system fonts.', error);
      } finally {
        if (!cancelled) setFontsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const initializeServices = async () => {
      try {
        await setupTrackPlayer();
        await requestNotificationPermissions();
      } catch (error) {
        console.error('Failed to initialize services:', error);
      } finally {
        setServicesReady(true);
      }
    };
    initializeServices();
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (fontsReady && servicesReady) {
      await SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsReady, servicesReady]);

  if (!fontsReady || !servicesReady) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={colors.gold} />
        <Text style={styles.bootText}>Solution Pastures</Text>
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
        <SafeAreaProvider>
          <AuthProvider>
            <AppNavigator />
            <StatusBar style="dark" />
          </AuthProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  bootText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.gold,
  },
});
