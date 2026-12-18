export const COLORS = {
  primary: '#4F46E5', // Indigo 600
  primaryDark: '#3730A3', // Indigo 800
  primaryLight: '#6366F1', // Indigo 500
  secondary: '#0891B2', // Cyan 600
  accent: '#D97706', // Amber 600
  success: '#059669', // Emerald 600
  danger: '#DC2626', // Red 600
  warning: '#D97706',
  
  // Backgrounds & Surfaces (Light Theme Default)
  background: '#F8FAFC', // Slate 50
  cardBg: '#FFFFFF', // Pure White
  cardBorder: '#E2E8F0', // Slate 200
  cardHighlight: '#F1F5F9', // Slate 100
  inputBg: '#FFFFFF',
  inputBorder: '#CBD5E1', // Slate 300
  
  // Text
  textPrimary: '#0F172A', // Slate 900
  textSecondary: '#475569', // Slate 600
  textMuted: '#64748B', // Slate 500
  textInverse: '#FFFFFF',
  
  // Status badges
  theoryBadgeBg: '#EEF2FF', // Indigo 50
  theoryBadgeText: '#4338CA', // Indigo 700
  practicalBadgeBg: '#ECFEFF', // Cyan 50
  practicalBadgeText: '#0E7490', // Cyan 700
  tutorialBadgeBg: '#FFFBEB', // Amber 50
  tutorialBadgeText: '#B45309', // Amber 700
  
  rescheduledBadgeBg: '#FEF2F2', // Red 50
  rescheduledBadgeText: '#B91C1C', // Red 700
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const TYPOGRAPHY = {
  title: { fontSize: 22, fontWeight: '800' as const, color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textMuted },
  sectionTitle: { fontSize: 13, fontWeight: '700' as const, color: COLORS.textMuted, textTransform: 'uppercase' as const, letterSpacing: 0.6 },
  cardTitle: { fontSize: 15, fontWeight: '700' as const, color: COLORS.textPrimary },
  body: { fontSize: 14, color: COLORS.textSecondary },
  caption: { fontSize: 12, color: COLORS.textMuted },
} as const;

export const API_CONFIG = {
  // Use 10.0.2.2 for default Android emulator connecting to host localhost:8000
  // For physical devices or iOS, change to your machine's LAN IP (e.g. http://192.168.1.x:8000)
  DEFAULT_BASE_URL: 'http://192.168.31.8:8000',
};
