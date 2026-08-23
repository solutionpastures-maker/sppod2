import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import type { ViewProps } from 'react-native';

interface GradientViewProps extends ViewProps {
  colors: readonly [string, string, ...string[]];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  children?: React.ReactNode;
}

export function GradientView({
  colors,
  start = { x: 0, y: 0 },
  end = { x: 0, y: 1 },
  children,
  style,
  ...props
}: GradientViewProps) {
  return (
    <LinearGradient colors={colors} start={start} end={end} style={style} {...props}>
      {children}
    </LinearGradient>
  );
}
