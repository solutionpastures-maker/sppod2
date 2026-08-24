import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Menu, User, Bell } from 'lucide-react-native';
import { colors, fonts, spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../hooks/useNotifications';

interface BrandHeaderProps {
  showMenu?: boolean;
  onMenuPress?: () => void;
  light?: boolean;
}

export function BrandHeader({ showMenu = false, onMenuPress, light = false }: BrandHeaderProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { user, userProfile } = useAuth();
  const { data: notifications = [] } = useNotifications();
  const unread = notifications.filter((item) => !item.read).length;
  const ink = light ? colors.text.inverse : colors.gold;

  return (
    <View style={[styles.row, { paddingTop: insets.top + 8 }]}>
      {showMenu ? (
        <TouchableOpacity onPress={onMenuPress} style={styles.side} hitSlop={12}>
          <Menu size={22} color={ink} />
        </TouchableOpacity>
      ) : (
        <View style={styles.side} />
      )}

      <View style={styles.brandWrap}>
        <Image source={require('../assets/logo.png')} style={styles.logo} resizeMode="contain" />
        <Text style={[styles.brand, { color: ink }]}>Solution Pastures</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.side}
          onPress={() => navigation.navigate('ProfileTab', { screen: 'Notifications' })}
          hitSlop={8}
        >
          <Bell size={20} color={ink} />
          {unread > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unread > 9 ? '9+' : String(unread)}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.side}
          onPress={() => navigation.navigate('ProfileTab')}
          hitSlop={8}
        >
          {userProfile?.avatar ? (
            <Image source={{ uri: userProfile.avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarFallback, light && styles.avatarFallbackLight]}>
              {user ? (
                <Text style={styles.avatarLetter}>
                  {(userProfile?.name || user.email || 'U').charAt(0).toUpperCase()}
                </Text>
              ) : (
                <User size={16} color={colors.gold} />
              )}
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: 12,
  },
  side: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.live,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 9,
    color: '#fff',
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  logo: {
    width: 28,
    height: 28,
  },
  brand: {
    fontFamily: fonts.serif,
    fontSize: 17,
    letterSpacing: 0.2,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.creamDark,
    borderWidth: 1,
    borderColor: colors.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackLight: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderColor: 'rgba(255,255,255,0.35)',
  },
  avatarLetter: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 14,
    color: colors.gold,
  },
});
