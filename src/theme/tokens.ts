/**
 * SMART-TIME AI — Mobile Global Design System Tokens (Android-first)
 * Restrained academic palette, typography scale, spacing, and shape tokens.
 */

export const Colors = {
  primary: '#3B4CCA',        // Restrained academic indigo-blue
  primaryDark: '#2F3DA8',
  primarySoft: '#EEF0FC',
  background: '#F8FAFC',     // Clean light neutral
  surface: '#FFFFFF',
  textPrimary: '#0F172A',    // Dark navy
  textSecondary: '#475569',  // Slate
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderFocus: '#3B4CCA',
  success: '#059669',
  successSoft: '#ECFDF5',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  error: '#DC2626',
  errorSoft: '#FEF2F2',
  info: '#2563EB',
  infoSoft: '#EFF6FF',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  screenHorizontal: 20,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const Typography = {
  heading: {
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  sectionHeading: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  title: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '600' as const,
    color: Colors.textPrimary,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
    color: Colors.textPrimary,
  },
  label: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  helper: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as const,
    color: Colors.textSecondary,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
    color: Colors.textMuted,
  },
  button: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
  },
} as const;

export const Sizes = {
  inputHeight: 54,
  buttonHeight: 54,
  touchTarget: 44,
  iconSize: 22,
  iconStroke: 2,
  borderWidth: 1,
} as const;
