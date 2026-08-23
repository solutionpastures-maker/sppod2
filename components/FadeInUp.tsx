import React, { useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
  Easing,
} from 'react-native-reanimated';

interface FadeInUpProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  index?: number;
  staggerMs?: number;
}

export function FadeInUp({
  children,
  delay = 0,
  duration = 400,
  index = 0,
  staggerMs = 50,
}: FadeInUpProps) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    const totalDelay = delay + index * staggerMs;
    opacity.value = withDelay(
      totalDelay,
      withTiming(1, { duration, easing: Easing.out(Easing.cubic) })
    );
    translateY.value = withDelay(
      totalDelay,
      withTiming(0, { duration, easing: Easing.out(Easing.cubic) })
    );
  }, [delay, duration, index, staggerMs, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}
