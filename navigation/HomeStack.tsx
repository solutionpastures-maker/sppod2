import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { HomeTabParamList } from '../types/navigation';
import { HomeScreen } from '../screens/HomeScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { MessageDetailScreen } from '../screens/MessageDetailScreen';
import { PlayerScreen } from '../screens/PlayerScreen';
import { CommentsScreen } from '../screens/CommentsScreen';
import { LiveScreen } from '../screens/LiveScreen';
import { SeriesScreen } from '../screens/SeriesScreen';
import { AnnouncementDetailScreen } from '../screens/AnnouncementDetailScreen';

const Stack = createNativeStackNavigator<HomeTabParamList>();

export function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade_from_bottom',
        contentStyle: { backgroundColor: '#F5F0E9' },
      }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="MessageDetail" component={MessageDetailScreen} />
      <Stack.Screen name="Player" component={PlayerScreen} />
      <Stack.Screen name="Comments" component={CommentsScreen} />
      <Stack.Screen name="Live" component={LiveScreen} />
      <Stack.Screen name="SeriesDetail" component={SeriesScreen} />
      <Stack.Screen name="AnnouncementDetail" component={AnnouncementDetailScreen} />
    </Stack.Navigator>
  );
}

