export const colors = {
  // Background
  background: '#0A0A0A',
  surface: '#1A1A1A',
  surfaceElevated: '#2A2A2A',
  
  // Primary
  primary: '#3B82F6',
  primaryLight: '#60A5FA',
  primaryDark: '#2563EB',
  primaryBg: 'rgba(59, 130, 246, 0.15)',
  
  // Status Colors
  success: '#10B981',
  successLight: '#34D399',
  successBg: 'rgba(16, 185, 129, 0.15)',
  error: '#EF4444',
  errorLight: '#F87171',
  errorBg: 'rgba(239, 68, 68, 0.15)',
  warning: '#F59E0B',
  warningLight: '#FBBF24',
  warningBg: 'rgba(245, 158, 11, 0.15)',
  
  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#9CA3AF',
  textTertiary: '#6B7280',
  
  // Border
  border: '#374151',
  borderLight: '#4B5563',
  
  // Signal Colors
  buy: '#10B981',
  strongBuy: '#059669',
  sell: '#EF4444',
  strongSell: '#DC2626',
  wait: '#F59E0B',
  
  // Chart Colors
  bullish: '#10B981',
  bearish: '#EF4444',
  neutral: '#6B7280',
  
  // Exit Engine Status
  exitSafe: '#10B981',
  exitTrail: '#F59E0B',
  exitNow: '#EF4444',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const typography = {
  h1: {
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 40,
  },
  h2: {
    fontSize: 24,
    fontWeight: '700' as const,
    lineHeight: 32,
  },
  h3: {
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodySmall: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
  },
};
