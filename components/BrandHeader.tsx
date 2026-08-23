import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Menu, User } from 'lucide-react-native';
import { colors, fonts, spacing } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';

interface BrandHeaderProps {
  showMenu?: boolean;
  onMenuPress?: () => void;
  light?: boolean;
}

export function BrandHeader({ showMenu = false, onMenuPress, light = false }: BrandHeaderProps) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { user, userProfile } = useAuth();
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

      <Text style={[styles.brand, { color: ink }]}>Solution Pastures</Text>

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
  brand: {
    fontFamily: fonts.serif,
    fontSize: 18,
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
