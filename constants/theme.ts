/**
 * Solution Pastures design system
 * Warm cream, muted gold, editorial serif + clean sans
 */

export const colors = {
  cream: '#F5F0E9',
  creamDark: '#EDE6DB',
  gold: '#B8956C',
  goldSoft: '#D4B896',
  goldMuted: '#C4A574',
  brown: '#4A3728',
  brownSoft: '#6B5344',
  ink: '#2C2416',
  live: '#C45C5C',
  liveBg: '#F5E0E0',
  liveDeep: '#8B3A3A',
  player: '#1A1814',
  playerCard: '#25221C',

  primary: {
    50: '#F8F4EE',
    100: '#EDE6DB',
    200: '#D4B896',
    300: '#C4A574',
    400: '#B8956C',
    500: '#A67C52',
    600: '#8B6640',
    700: '#6B4F32',
    800: '#4A3728',
    900: '#2C2416',
  },

  accent: {
    50: '#FBF6EF',
    100: '#F5EBD9',
    200: '#E8D4B0',
    300: '#D4B896',
    400: '#C4A574',
    500: '#B8956C',
    600: '#A67C52',
    700: '#8B6640',
    800: '#6B4F32',
    900: '#4A3728',
  },

  gray: {
    50: '#FAF8F5',
    100: '#F5F0E9',
    200: '#E8E0D4',
    300: '#D4C9B8',
    400: '#B0A090',
    500: '#8A7A6A',
    600: '#6B5D4F',
    700: '#4A4035',
    800: '#2C2416',
    900: '#1A1814',
  },

  success: '#5A8F6B',
  warning: '#C49A3C',
  error: '#C45C5C',
  info: '#6B8A9F',

  background: {
    primary: '#F5F0E9',
    secondary: '#FAF8F5',
    tertiary: '#EDE6DB',
    card: '#FFFFFF',
  },

  text: {
    primary: '#2C2416',
    secondary: '#6B5D4F',
    tertiary: '#8A7A6A',
    inverse: '#FAF8F5',
    gold: '#B8956C',
  },

  overlay: 'rgba(44, 36, 22, 0.55)',
  overlayLight: 'rgba(44, 36, 22, 0.28)',
};

export const fonts = {
  serif: 'PlayfairDisplay_600SemiBold',
  serifBold: 'PlayfairDisplay_700Bold',
  serifRegular: 'PlayfairDisplay_400Regular',
  sans: 'DMSans_400Regular',
  sansMedium: 'DMSans_500Medium',
  sansSemiBold: 'DMSans_600SemiBold',
  sansBold: 'DMSans_700Bold',
};

export const typography = {
  fontSize: {
    xs: 11,
    sm: 13,
    base: 15,
    lg: 17,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 44,
  },
  fontWeight: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.45,
    relaxed: 1.7,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#2C2416',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#2C2416',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  lg: {
    shadowColor: '#2C2416',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 5,
  },
  xl: {
    shadowColor: '#2C2416',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 8,
  },
};

export const gradients = {
  primary: ['#B8956C', '#A67C52'],
  accent: ['#D4B896', '#B8956C'],
  cream: ['#F5F0E9', '#EDE6DB'],
  hero: ['rgba(26,24,20,0.15)', 'rgba(26,24,20,0.72)'],
  dark: ['#2C2416', '#1A1814'],
  live: ['#F5E0E0', '#EDD0D0'],
};

export const motion = {
  easeOut: { duration: 380 },
  fast: { duration: 180 },
  press: 0.97,
};

export const theme = {
  colors,
  fonts,
  typography,
  spacing,
  borderRadius,
  shadows,
  gradients,
  motion,
};

export default theme;
