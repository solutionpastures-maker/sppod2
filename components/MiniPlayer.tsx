import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import TrackPlayer, {
  usePlaybackState,
  useProgress,
  useTrackPlayerEvents,
  Event,
  State,
} from 'react-native-track-player';
import { Play, Pause, X, BookOpen } from 'lucide-react-native';
import { colors, fonts, borderRadius, spacing, shadows } from '../constants/theme';

export function MiniPlayer() {
  const navigation = useNavigation<any>();
  const playbackState = usePlaybackState();
  const progress = useProgress();
  const [currentTrack, setCurrentTrack] = useState<any>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useTrackPlayerEvents([Event.PlaybackTrackChanged, Event.PlaybackState], async (event) => {
    if (event.type === Event.PlaybackTrackChanged) {
      const track = await TrackPlayer.getActiveTrack();
      setCurrentTrack(track);
    }
  });

  useEffect(() => {
    (async () => {
      try {
        setCurrentTrack(await TrackPlayer.getActiveTrack());
      } catch {
        setCurrentTrack(null);
      }
    })();
  }, []);

  useEffect(() => {
    setIsPlaying(playbackState.state === State.Playing);
  }, [playbackState.state]);

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(24);

  useEffect(() => {
    if (currentTrack) {
      opacity.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
      translateY.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.cubic) });
    }
  }, [currentTrack, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  if (!currentTrack) return null;

  const fraction =
    progress.duration > 0 ? Math.min(1, Math.max(0, progress.position / progress.duration)) : 0;

  const handlePress = () => {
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
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      /* optional */
    }
    if (playbackState.state === State.Playing) await TrackPlayer.pause();
    else await TrackPlayer.play();
  };

  const handleClose = async (e: any) => {
    e?.stopPropagation?.();
    try {
      await TrackPlayer.reset();
      setCurrentTrack(null);
    } catch {
      /* ignore */
    }
  };

  return (
    <Animated.View style={[styles.wrap, shadows.md, animatedStyle]}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${fraction * 100}%` }]} />
      </View>
      <TouchableOpacity style={styles.row} onPress={handlePress} activeOpacity={0.92}>
        {currentTrack.artwork ? (
          <Image source={{ uri: currentTrack.artwork }} style={styles.art} />
        ) : (
          <View style={styles.artFallback}>
            <BookOpen size={16} color={colors.gold} />
          </View>
        )}
        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={1}>
            {currentTrack.title || 'Now playing'}
          </Text>
          <Text style={styles.sub} numberOfLines={1}>
            {isPlaying ? 'Now Playing' : currentTrack.artist || 'Paused'}
          </Text>
        </View>
        <TouchableOpacity style={styles.playBtn} onPress={handlePlayPause}>
          {isPlaying ? (
            <Pause size={16} color={colors.cream} fill={colors.cream} />
          ) : (
            <Play size={16} color={colors.cream} fill={colors.cream} style={{ marginLeft: 1 }} />
          )}
        </TouchableOpacity>
        <TouchableOpacity style={styles.closeBtn} onPress={handleClose} hitSlop={10}>
          <X size={16} color={colors.text.tertiary} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    bottom: 64,
    left: 0,
    right: 0,
    backgroundColor: colors.cream,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.gray[200],
    overflow: 'hidden',
  },
  progressTrack: {
    height: 2,
    backgroundColor: colors.gray[200],
  },
  progressFill: {
    height: 2,
    backgroundColor: colors.live,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: 12,
  },
  art: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.sm,
  },
  artFallback: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 13,
    color: colors.text.primary,
  },
  sub: {
    fontFamily: fonts.sans,
    fontSize: 11,
    color: colors.text.tertiary,
    marginTop: 2,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    padding: 4,
  },
});
