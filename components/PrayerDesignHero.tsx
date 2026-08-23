import React, { useEffect } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Moon } from 'lucide-react-native';
import { colors, borderRadius, gradients } from '../constants/theme';

const HERO_HEIGHT = 200;

interface PrayerDesignHeroProps {
  imageUrl?: string;
  animateKey?: string;
  embedded?: boolean;
}

export function PrayerDesignHero({ imageUrl, animateKey, embedded = true }: PrayerDesignHeroProps) {
  const pulse = useSharedValue(0);
  const reveal = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [pulse]);

  useEffect(() => {
    reveal.value = 0;
    reveal.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) });
  }, [animateKey, imageUrl, reveal]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 1.008]) }],
  }));

  return (
    <Animated.View style={[embedded ? styles.embeddedWrap : styles.standaloneWrap, containerStyle]}>
      <View style={styles.card}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <LinearGradient
            colors={gradients.primary as [string, string]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.placeholder}>
            <Moon size={40} color={colors.text.inverse} />
          </LinearGradient>
        )}
        <LinearGradient
          colors={['transparent', 'rgba(15, 23, 42, 0.35)']}
          style={styles.bottomFade}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  embeddedWrap: {
    marginBottom: 16,
  },
  standaloneWrap: {
    marginHorizontal: 24,
    marginBottom: 16,
  },
  card: {
    height: HERO_HEIGHT,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    backgroundColor: colors.primary[100],
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 48,
  },
});
