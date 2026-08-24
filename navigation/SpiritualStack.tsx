import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { SpiritualTabParamList } from '../types/navigation';
import { SpiritualLifeScreen } from '../screens/SpiritualLifeScreen';
import { DevotionalDetailScreen } from '../screens/DevotionalDetailScreen';
import { PrayerRequestsScreen } from '../screens/PrayerRequestsScreen';
import { PrayerLineScreen } from '../screens/PrayerLineScreen';
import { TestimoniesScreen } from '../screens/TestimoniesScreen';
import { TestimonyDetailScreen } from '../screens/TestimonyDetailScreen';

const Stack = createNativeStackNavigator<SpiritualTabParamList>();

export function SpiritualStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#F5F0E9' },
      }}
    >
      <Stack.Screen name="SpiritualMain" component={SpiritualLifeScreen} />
      <Stack.Screen name="DevotionalDetail" component={DevotionalDetailScreen} />
      <Stack.Screen name="PrayerRequests" component={PrayerRequestsScreen} />
      <Stack.Screen name="PrayerLineMain" component={PrayerLineScreen} />
      <Stack.Screen name="Testimonies" component={TestimoniesScreen} />
      <Stack.Screen name="TestimonyDetail" component={TestimonyDetailScreen} />
    </Stack.Navigator>
  );
}
