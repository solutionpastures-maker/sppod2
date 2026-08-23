import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, View, StyleSheet } from 'react-native';
import type { TouchableOpacityProps, ViewStyle, TextStyle } from 'react-native';
import { colors, fonts } from '../../constants/theme';

interface ButtonProps extends Omit<TouchableOpacityProps, 'children'> {
  children: React.ReactNode;
  variant?: 'default' | 'ghost' | 'outline' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  children,
  variant = 'default',
  size = 'md',
  loading = false,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const buttonStyle: ViewStyle[] = [
    styles.base,
    styles[variant],
    styles[`size_${size}`],
    (disabled || loading) ? styles.disabled : null,
    style as ViewStyle,
  ].filter(Boolean) as ViewStyle[];

  const textStyle: TextStyle[] = [
    styles[`text_${size}`],
    styles[`text_${variant}`],
  ];

  return (
    <TouchableOpacity
      style={buttonStyle}
      disabled={disabled || loading}
      activeOpacity={0.7}
      {...props}>
      {loading ? (
        <ActivityIndicator size="small" color={variant === 'default' ? colors.text.inverse : variant === 'destructive' ? colors.error : colors.text.primary} />
      ) : (
        <View style={styles.content}>
          {typeof children === 'string' ? (
            <Text style={textStyle}>{children}</Text>
          ) : (
            children
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
  },
  default: {
    backgroundColor: colors.brown,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.gray[300],
  },
  destructive: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.error,
  },
  size_sm: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  size_md: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  size_lg: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  text_sm: {
    fontSize: 14,
    fontFamily: fonts.sansMedium,
  },
  text_md: {
    fontSize: 16,
    fontFamily: fonts.sansMedium,
  },
  text_lg: {
    fontSize: 18,
    fontFamily: fonts.sansMedium,
  },
  text_default: {
    color: colors.cream,
    fontWeight: '500',
  },
  text_ghost: {
    color: colors.gold,
    fontWeight: '500',
  },
  text_outline: {
    color: colors.text.primary,
    fontWeight: '500',
  },
  text_destructive: {
    color: colors.error,
    fontWeight: '500',
  },
});
