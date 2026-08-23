import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import TrackPlayer, { usePlaybackState, useTrackPlayerEvents, Event, State } from 'react-native-track-player';
import { Play, Pause, BookOpen } from 'lucide-react-native';
import { colors, borderRadius, spacing, shadows, gradients, typography } from '../constants/theme';

export function MiniPlayer() {
  const navigation = useNavigation<any>();
  const playbackState = usePlaybackState();
  const [currentTrack, setCurrentTrack] = useState<any>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useTrackPlayerEvents([Event.PlaybackTrackChanged, Event.PlaybackState], async (event) => {
    if (event.type === Event.PlaybackTrackChanged) {
      const track = await TrackPlayer.getActiveTrack();
      setCurrentTrack(track);
    }
    if (event.type === Event.PlaybackState) {
      setIsPlaying(playbackState.state === State.Playing);
    }
  });

  useEffect(() => {
    (async () => {
      try {
        const track = await TrackPlayer.getActiveTrack();
        setCurrentTrack(track);
      } catch {
        setCurrentTrack(null);
      }
    })();
  }, []);

  useEffect(() => {
    setIsPlaying(playbackState.state === State.Playing);
  }, [playbackState.state]);

  const handlePress = () => {
    if (!currentTrack) return;
    if (currentTrack.id === 'live-teaching') {
      navigation.navigate('HomeTab', { screen: 'Live' });
      return;
    }
    navigation.navigate('HomeTab', {
      screen: 'Player',
      params: { messageId: currentTrack.id?.split('-part-')[0] },
    });
  };

  const handlePlayPause = async (e: any) => {
    e?.stopPropagation?.();
    try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch (_) {}
    if (playbackState.state === State.Playing) {
      await TrackPlayer.pause();
    } else {
      await TrackPlayer.play();
    }
  };

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(40);
  useEffect(() => {
    if (currentTrack) {
      opacity.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) });
      translateY.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) });
    }
  }, [currentTrack, opacity, translateY]);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!currentTrack) return null;

  return (
    <Animated.View style={[styles.miniPlayer, shadows.lg, animatedStyle]}>
    <TouchableOpacity
      style={styles.miniPlayerTouch}
      onPress={handlePress}
      activeOpacity={0.95}>
      <LinearGradient
        colors={gradients.dark}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.miniPlayerGradient}>
        {currentTrack.artwork ? (
          <Image
            source={{ uri: currentTrack.artwork }}
            style={styles.miniPlayerImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.miniPlayerImagePlaceholder}>
            <BookOpen size={20} color={colors.gray[400]} />
          </View>
        )}
        <View style={styles.miniPlayerInfo}>
          <Text style={styles.miniPlayerTitle} numberOfLines={1}>
            {currentTrack.title || 'Unknown'}
          </Text>
          <Text style={styles.miniPlayerArtist} numberOfLines={1}>
            {currentTrack.artist || 'Unknown'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.miniPlayerPlayButton}
          onPress={handlePlayPause}>
          {isPlaying ? (
            <Pause size={20} color={colors.background.primary} fill={colors.background.primary} />
          ) : (
            <Play size={20} color={colors.background.primary} fill={colors.background.primary} />
          )}
        </TouchableOpacity>
      </LinearGradient>
    </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  miniPlayer: {
    position: 'absolute',
    bottom: 68,
    left: spacing.md,
    right: spacing.md,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  miniPlayerTouch: {
    flex: 1,
  },
  miniPlayerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  miniPlayerImage: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
  },
  miniPlayerImagePlaceholder: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.gray[700],
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniPlayerInfo: {
    flex: 1,
  },
  miniPlayerTitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: colors.background.primary,
    marginBottom: 2,
  },
  miniPlayerArtist: {
    fontSize: typography.fontSize.xs,
    color: colors.gray[300],
  },
  miniPlayerPlayButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
