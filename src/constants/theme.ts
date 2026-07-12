/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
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

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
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

/**
 * ──────────────────────────────────────────────────────────────
 * Fixxer Technician design system
 * Tokens derived from stitch/DESIGN.md + the "Premium Red" and
 * "Bauhaus" Stitch screens. This is the source of truth for the
 * technician app UI (the `Colors` export above is only kept for the
 * Expo starter components).
 * ──────────────────────────────────────────────────────────────
 */
export const Fixxer = {
  color: {
    // Brand — Premium Red
    brand: '#d32f2f',
    brandDark: '#af101a',
    brandTint: '#fff2f0',

    // Near-black used for primary CTAs & headings (Premium Red screens)
    ink: '#1b1c1c',
    inkSoft: '#434654',

    // Surfaces
    background: '#faf8ff',
    surface: '#ffffff',
    surfaceMuted: '#fbf9f9',
    surfaceSunken: '#f2f0f0',

    // Lines
    border: '#e3e2e2',
    borderStrong: '#7a869a',

    // Text
    text: '#191b23',
    textMuted: '#434654',
    textFaint: '#737685',
    onInk: '#ffffff',

    // Service Orange — time-sensitive / urgent CTAs
    secondaryUrgent: '#fb7800',

    // Feedback / status
    success: '#1d8127',
    successBg: '#e3fcef',
    warning: '#8a6d00',
    warningBg: '#fff0b3',
    amber: '#ffb800',
    info: '#0052cc',
    infoBg: '#deebff',
    danger: '#ba1a1a',
    dangerBg: '#ffdad6',
    onDanger: '#ffffff',
  },

  // Bauhaus palette — used by the onboarding stack
  bauhaus: {
    ink: '#1a1a1a',
    paper: '#f5f0e8',
    paperAlt: '#faf7f2',
    yellow: '#ffcc00',
    yellowDark: '#e6b800',
    blue: '#0055ff',
    blueBg: '#d6e3ff',
    red: '#e63b2e',
    border: '#1a1a1a',
    surface: '#ffffff',
    textMuted: '#5a564f',
  },

  radius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 20,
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
    // Inter is the design font; we fall back to the system stack since
    // no custom font is bundled. Weights below match DESIGN.md.
    display: 28,
    headlineLg: 24,
    headlineMd: 20,
    bodyLg: 18,
    bodyMd: 16,
    label: 14,
    pill: 12,
  },
} as const;

export type FixxerColor = keyof typeof Fixxer.color;
