import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { SpiritualTabParamList } from '../types/navigation';
import { SpiritualLifeScreen } from '../screens/SpiritualLifeScreen';
import { DevotionalDetailScreen } from '../screens/DevotionalDetailScreen';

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
    </Stack.Navigator>
  );
}
