import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ExploreTabParamList } from '../types/navigation';
import { ExploreScreen } from '../screens/ExploreScreen';
import { SeriesScreen } from '../screens/SeriesScreen';
import { MessageDetailScreen } from '../screens/MessageDetailScreen';
import { PlayerScreen } from '../screens/PlayerScreen';
import { CommentsScreen } from '../screens/CommentsScreen';
import { AnnouncementDetailScreen } from '../screens/AnnouncementDetailScreen';
import { SearchScreen } from '../screens/SearchScreen';

const Stack = createNativeStackNavigator<ExploreTabParamList>();

export function ExploreStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#F5F0E9' },
      }}
    >
      <Stack.Screen name="ExploreMain" component={ExploreScreen} />
      <Stack.Screen name="SeriesDetail" component={SeriesScreen} />
      <Stack.Screen name="MessageDetail" component={MessageDetailScreen} />
      <Stack.Screen name="Player" component={PlayerScreen} />
      <Stack.Screen name="Comments" component={CommentsScreen} />
      <Stack.Screen name="AnnouncementDetail" component={AnnouncementDetailScreen} />
      <Stack.Screen name="Search" component={SearchScreen} />
    </Stack.Navigator>
  );
}
