import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { DevotionalTabParamList } from '../types/navigation';
import { DevotionalScreen } from '../screens/DevotionalScreen';
import { DevotionalDetailScreen } from '../screens/DevotionalDetailScreen';

const Stack = createNativeStackNavigator<DevotionalTabParamList>();

export function DevotionalStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="DevotionalMain" component={DevotionalScreen} />
      <Stack.Screen name="DevotionalDetail" component={DevotionalDetailScreen} />
    </Stack.Navigator>
  );
}

