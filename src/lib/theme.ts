import { useColorScheme } from 'react-native';

// Paleta sobria: neutros fríos + un solo color de marca. Los colores de estado
// (ámbar y rojo) se reservan para las alertas y no se usan como decoración.
const light = {
  bg: '#F3F4F6',
  card: '#FFFFFF',
  ink: '#0B1220',
  inkMuted: '#5B6676',
  line: '#E3E6EB',
  brand: '#1D4ED8',
  onBrand: '#FFFFFF',
  brandSoft: '#E6EEFD',
  warn: '#D97706',
  warnSoft: '#FEF3C7',
  onWarnSoft: '#78350F',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  onDangerSoft: '#7F1D1D',
  ok: '#15803D',
  okSoft: '#DCFCE7',
  onOkSoft: '#14532D',
  shadow: '#0B1220',
};

const dark: typeof light = {
  bg: '#0B0F17',
  card: '#151B26',
  ink: '#F1F5F9',
  inkMuted: '#94A3B8',
  line: '#263041',
  brand: '#60A5FA',
  onBrand: '#0B1220',
  brandSoft: '#14233B',
  warn: '#FBBF24',
  warnSoft: '#3B2E0B',
  onWarnSoft: '#FDE68A',
  danger: '#F87171',
  dangerSoft: '#3F1517',
  onDangerSoft: '#FECACA',
  ok: '#4ADE80',
  okSoft: '#12301F',
  onOkSoft: '#BBF7D0',
  shadow: '#000000',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

// Escala tipográfica (tamaño / interlineado). Base de 4 px.
export const type = {
  largeTitle: { fontFamily: font.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  title: { fontFamily: font.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  headline: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24 },
  callout: { fontFamily: font.regular, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: font.medium, fontSize: 13, lineHeight: 18 },
  metric: { fontFamily: font.bold, fontSize: 52, lineHeight: 56, letterSpacing: -1.5, fontVariant: ['tabular-nums'] as const },
  metricSmall: { fontFamily: font.semibold, fontSize: 24, lineHeight: 28, fontVariant: ['tabular-nums'] as const },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { control: 12, card: 16, sheet: 24 } as const;
export const MIN_TOUCH = 48;

export const elevation = (t: Theme, level: 1 | 2 = 1) => ({
  shadowColor: t.shadow,
  shadowOpacity: level === 1 ? 0.06 : 0.14,
  shadowRadius: level === 1 ? 8 : 16,
  shadowOffset: { width: 0, height: level === 1 ? 2 : 6 },
  elevation: level === 1 ? 2 : 6,
});
