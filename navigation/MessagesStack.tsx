import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MessageDetailScreen } from '../screens/MessageDetailScreen';
import { PlayerScreen } from '../screens/PlayerScreen';
import { CommentsScreen } from '../screens/CommentsScreen';
import { MessagesScreen } from '../screens/MessagesScreen';
import { AnnouncementDetailScreen } from '../screens/AnnouncementDetailScreen';

type MessagesStackParamList = {
  MessagesMain: undefined;
  AnnouncementDetail: { announcementId: string };
  MessageDetail: { messageId: string };
  Player: { messageId?: string };
  Comments: { messageId: string };
};

const Stack = createNativeStackNavigator<MessagesStackParamList>();

export function MessagesStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="MessagesMain" component={MessagesScreen} />
      <Stack.Screen name="AnnouncementDetail" component={AnnouncementDetailScreen} />
      <Stack.Screen name="MessageDetail" component={MessageDetailScreen} />
      <Stack.Screen name="Player" component={PlayerScreen} />
      <Stack.Screen name="Comments" component={CommentsScreen} />
    </Stack.Navigator>
  );
}

