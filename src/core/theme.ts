export const colors = {
  primary: '#0F294A', // Deep executive navy
  primaryBright: '#1D4ED8',
  primaryLight: '#EFF6FF',
  primaryMuted: '#3B82F6',
  secondary: '#0F766E', // Academic teal
  secondaryLight: '#F0FDFA',
  accentGold: '#D97706',
  accentGoldBg: '#FEF3C7',
  background: '#F1F5F9',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  success: '#047857',
  successBg: '#D1FAE5',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  danger: '#B91C1C',
  dangerBg: '#FEE2E2',
  info: '#1D4ED8',
  infoBg: '#DBEAFE',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  full: 999,
} as const;
