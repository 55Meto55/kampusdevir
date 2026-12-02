/**
 * KampüsDevir design tokens
 * Kampüs yeşili zemin; ücretsiz / takas renkleri sabit.
 */

export const colors = {
  canvas: '#E8F1EC',
  soft: '#F3F7F4',
  white: '#FFFFFF',
  ink: '#1A2E26',
  muted: '#3F5249',
  mutedSoft: '#5C6D64',
  line: '#C9D4CC',
  free: '#2F6F5E',
  freeBg: '#DCEBE4',
  swap: '#B86B2B',
  swapBg: '#F6E8DA',
  reserved: '#5C6D64',
  danger: '#A33B2B',
  dangerBg: '#F6E4E1',
  focus: '#1A2E26',
  overlay: 'rgba(26, 46, 38, 0.4)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
};

export const touch = {
  min: 48,
  icon: 40,
};

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 999,
};

export const elevation = {
  none: {
    shadowColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  card: {
    shadowColor: '#1A2E26',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
};

export const motion = {
  short: 200,
  medium: 300,
  long: 450,
};

export const typography = {
  display: {
    fontFamily: 'SourceSans3_700Bold',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.3,
    color: colors.ink,
  },
  title: {
    fontFamily: 'SourceSans3_700Bold',
    fontSize: 22,
    lineHeight: 28,
    color: colors.ink,
  },
  headline: {
    fontFamily: 'SourceSans3_700Bold',
    fontSize: 17,
    lineHeight: 22,
    color: colors.ink,
  },
  body: {
    fontFamily: 'SourceSans3_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  bodyStrong: {
    fontFamily: 'SourceSans3_600SemiBold',
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  label: {
    fontFamily: 'SourceSans3_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
    color: colors.muted,
    textTransform: 'uppercase' as const,
  },
  caption: {
    fontFamily: 'SourceSans3_400Regular',
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
  tab: {
    fontFamily: 'SourceSans3_600SemiBold',
    fontSize: 12,
    lineHeight: 16,
  },
};
