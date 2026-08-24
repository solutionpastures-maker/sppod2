import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { TabNavigator } from './TabNavigator';
import { OfflineBanner } from '../components/OfflineBanner';
import { NotificationListener } from '../components/NotificationListener';

export function AppNavigator() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  // Guest mode: Allow browsing without login
  // Users can access all content, but need to login for:
  // - Comments
  // - Profile/Preferences
  // - Downloads sync
  // - Playback history sync
  return (
    <NavigationContainer>
      <View style={styles.container}>
        <OfflineBanner />
        <NotificationListener />
        <TabNavigator />
      </View>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
});
