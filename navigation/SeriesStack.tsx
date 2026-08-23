import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { SeriesTabParamList } from '../types/navigation';
import { SeriesScreen } from '../screens/SeriesScreen';
import { MessageDetailScreen } from '../screens/MessageDetailScreen';
import { PlayerScreen } from '../screens/PlayerScreen';
import { CommentsScreen } from '../screens/CommentsScreen';

const Stack = createNativeStackNavigator<SeriesTabParamList>();

export function SeriesStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="SeriesMain" component={SeriesScreen} />
      <Stack.Screen name="SeriesDetail" component={SeriesScreen} />
      <Stack.Screen name="MessageDetail" component={MessageDetailScreen} />
      <Stack.Screen name="Player" component={PlayerScreen} />
      <Stack.Screen name="Comments" component={CommentsScreen} />
    </Stack.Navigator>
  );
}

