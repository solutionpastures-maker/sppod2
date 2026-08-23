import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { PrayerTabParamList } from '../types/navigation';
import { PrayerLineScreen } from '../screens/PrayerLineScreen';

const Stack = createNativeStackNavigator<PrayerTabParamList>();

export function PrayerStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="PrayerLineMain" component={PrayerLineScreen} />
    </Stack.Navigator>
  );
}
