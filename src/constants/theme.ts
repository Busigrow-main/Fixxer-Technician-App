/**
 * Fixxer design system — aligned with the consumer website
 * (`fixxer/app/globals.css`). Newsreader for display, Inter for UI/body,
 * primary red `#C8102E`, gold secondary `#D48F0E`.
 */

import '@/global.css';

import { Platform, type TextStyle } from 'react-native';

export const Colors = {
  light: {
    text: '#1A1A1C',
    background: '#FAFAFA',
    backgroundElement: '#F4F4F6',
    backgroundSelected: '#E8E8EA',
    textSecondary: '#64646B',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/** Expo Google Fonts family names (loaded in root layout). */
export const FixxerFonts = {
  body: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    extrabold: 'Inter_800ExtraBold',
    black: 'Inter_900Black',
  },
  headline: {
    regular: 'Newsreader_400Regular',
    medium: 'Newsreader_500Medium',
    semibold: 'Newsreader_600SemiBold',
    bold: 'Newsreader_700Bold',
    regularItalic: 'Newsreader_400Regular_Italic',
    boldItalic: 'Newsreader_700Bold_Italic',
  },
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: FixxerFonts.body.regular,
    serif: FixxerFonts.headline.regular,
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: FixxerFonts.body.regular,
    serif: FixxerFonts.headline.regular,
    rounded: FixxerFonts.body.regular,
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-body)',
    serif: 'var(--font-headline)',
    rounded: 'var(--font-body)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

export const Fixxer = {
  color: {
    // Brand — matches website `--color-primary`
    brand: '#C8102E',
    brandDark: '#9E0C24',
    brandTint: '#FDE7E9',
    onBrand: '#FFFFFF',
    onBrandContainer: '#410007',

    // Secondary gold — website `--color-secondary`
    secondary: '#D48F0E',
    secondaryContainer: '#FFDDB3',
    onSecondary: '#FFFFFF',
    onSecondaryContainer: '#291800',

    // Near-black tertiary / ink CTAs
    ink: '#1A1A1C',
    inkSoft: '#64646B',

    // Surfaces — website surface tokens
    background: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceMuted: '#F4F4F6',
    surfaceSunken: '#EEEEF0',
    surfaceHigh: '#E8E8EA',

    // Lines — soft outlines like the web
    border: 'rgba(0,0,0,0.08)',
    borderStrong: 'rgba(0,0,0,0.16)',

    // Text
    text: '#1A1A1C',
    textMuted: '#64646B',
    textFaint: '#8A8A93',
    onInk: '#FFFFFF',

    // Time-sensitive CTAs (kept distinct from brand gold)
    secondaryUrgent: '#D48F0E',

    // Feedback / status
    success: '#1d8127',
    successBg: '#e3fcef',
    warning: '#8a6d00',
    warningBg: '#FFDDB3',
    amber: '#D48F0E',
    info: '#0052cc',
    infoBg: '#deebff',
    danger: '#BA1A1A',
    dangerBg: '#FFDAD6',
    onDanger: '#FFFFFF',
  },

  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    pill: 999,
  },

  space: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },

  layout: {
    screenPadding: 20,
    gutter: 16,
    stackGap: 12,
    touchTarget: 56,
  },

  font: {
    display: 32,
    headlineLg: 24,
    headlineMd: 20,
    bodyLg: 18,
    bodyMd: 16,
    label: 12,
    pill: 11,
    caption: 13,
  },

  type: FixxerFonts,
} as const;

export type FixxerColor = keyof typeof Fixxer.color;

/** Inter body text style helpers. */
export function bodyFont(
  weight: keyof typeof FixxerFonts.body = 'regular',
): Pick<TextStyle, 'fontFamily'> {
  return { fontFamily: FixxerFonts.body[weight] };
}

/** Newsreader display/headline style helpers. */
export function headlineFont(
  weight: keyof typeof FixxerFonts.headline = 'bold',
): Pick<TextStyle, 'fontFamily'> {
  return { fontFamily: FixxerFonts.headline[weight] };
}
