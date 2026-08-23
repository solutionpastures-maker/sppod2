import React from 'react';
import { View, Pressable } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';
import type { BottomTabParamList } from '../types/navigation';
import { HomeStack } from './HomeStack';
import { SeriesStack } from './SeriesStack';
import { MessagesStack } from './MessagesStack';
import { DevotionalStack } from './DevotionalStack';
import { PrayerStack } from './PrayerStack';
import { ProfileStack } from './ProfileStack';
import { MiniPlayer } from '../components/MiniPlayer';
import { Home, BookOpen, MessageSquare, Heart, User, Moon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

const Tab = createBottomTabNavigator<BottomTabParamList>();

export function TabNavigator() {
  return (
    <View style={styles.container}>
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#6366F1',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarButton: (props) => {
          const { onPress, ...rest } = props;
          return (
            <Pressable
              {...rest}
              onPress={(e) => {
                try { Haptics.selectionAsync(); } catch (_) {}
                onPress?.(e);
              }}
            />
          );
        },
      }}>
      <Tab.Screen
        name="HomeTab"
        component={HomeStack}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="SeriesTab"
        component={SeriesStack}
        options={{
          tabBarLabel: 'Series',
          tabBarIcon: ({ color, size }) => <BookOpen size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="MessagesTab"
        component={MessagesStack}
        options={{
          tabBarLabel: 'Messages',
          tabBarIcon: ({ color, size }) => <MessageSquare size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="PrayerTab"
        component={PrayerStack}
        options={{
          tabBarLabel: 'Prayer',
          tabBarIcon: ({ color, size }) => <Moon size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="DevotionalTab"
        component={DevotionalStack}
        options={{
          tabBarLabel: 'Devotional',
          tabBarIcon: ({ color, size }) => <Heart size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStack}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
    <MiniPlayer />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    height: 60,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabBarLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
});

