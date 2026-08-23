import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';
import type { BottomTabParamList } from '../types/navigation';
import { HomeStack } from './HomeStack';
import { ExploreStack } from './ExploreStack';
import { SpiritualStack } from './SpiritualStack';
import { ProfileStack } from './ProfileStack';
import { MiniPlayer } from '../components/MiniPlayer';
import { Home, Compass, BookOpen, User } from 'lucide-react-native';
import { colors, fonts } from '../constants/theme';

const Tab = createBottomTabNavigator<BottomTabParamList>();

export function TabNavigator() {
  return (
    <View style={styles.container}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.gold,
          tabBarInactiveTintColor: colors.gray[400],
          tabBarStyle: styles.tabBar,
          tabBarLabelStyle: styles.tabBarLabel,
          tabBarButton: (props) => {
            const { onPress, ...rest } = props;
            return (
              <Pressable
                {...rest}
                onPress={(e) => {
                  try {
                    Haptics.selectionAsync();
                  } catch {
                    /* optional */
                  }
                  onPress?.(e);
                }}
              />
            );
          },
        }}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeStack}
          options={{
            tabBarLabel: 'Home',
            tabBarIcon: ({ color, size, focused }) => (
              <View style={focused ? styles.activeIcon : undefined}>
                <Home size={size} color={color} strokeWidth={focused ? 2.4 : 1.8} />
              </View>
            ),
          }}
        />
        <Tab.Screen
          name="ExploreTab"
          component={ExploreStack}
          options={{
            tabBarLabel: 'Explore',
            tabBarIcon: ({ color, size, focused }) => (
              <View style={focused ? styles.activeIcon : undefined}>
                <Compass size={size} color={color} strokeWidth={focused ? 2.4 : 1.8} />
              </View>
            ),
          }}
        />
        <Tab.Screen
          name="SpiritualTab"
          component={SpiritualStack}
          options={{
            tabBarLabel: 'Spiritual Life',
            tabBarIcon: ({ color, size, focused }) => (
              <View style={focused ? styles.activeIcon : undefined}>
                <BookOpen size={size} color={color} strokeWidth={focused ? 2.4 : 1.8} />
              </View>
            ),
          }}
        />
        <Tab.Screen
          name="ProfileTab"
          component={ProfileStack}
          options={{
            tabBarLabel: 'Profile',
            tabBarIcon: ({ color, size, focused }) => (
              <View style={focused ? styles.activeIcon : undefined}>
                <User size={size} color={color} strokeWidth={focused ? 2.4 : 1.8} />
              </View>
            ),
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
    backgroundColor: colors.cream,
  },
  tabBar: {
    backgroundColor: colors.background.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray[200],
    height: 64,
    paddingBottom: 10,
    paddingTop: 8,
  },
  tabBarLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 10,
  },
  activeIcon: {
    backgroundColor: 'rgba(184,149,108,0.12)',
    borderRadius: 20,
    padding: 6,
  },
});
