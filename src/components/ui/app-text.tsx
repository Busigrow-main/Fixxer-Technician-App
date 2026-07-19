import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fixxer, FixxerFonts } from '@/constants/theme';

type Variant =
  | 'display'
  | 'headline'
  | 'title'
  | 'body'
  | 'bodyMuted'
  | 'label'
  | 'caption'
  | 'accent';

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
}

export function AppText({ variant = 'body', color, style, ...rest }: AppTextProps) {
  return <Text style={[styles[variant], color ? { color } : null, style]} {...rest} />;
}

const styles = StyleSheet.create({
  display: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: Fixxer.font.display,
    lineHeight: 38,
    letterSpacing: -0.5,
    color: Fixxer.color.text,
  },
  headline: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: Fixxer.font.headlineLg,
    lineHeight: 30,
    letterSpacing: -0.3,
    color: Fixxer.color.text,
  },
  title: {
    fontFamily: FixxerFonts.headline.semibold,
    fontSize: Fixxer.font.headlineMd,
    lineHeight: 26,
    color: Fixxer.color.text,
  },
  body: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: Fixxer.font.bodyMd,
    lineHeight: 24,
    color: Fixxer.color.text,
  },
  bodyMuted: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: Fixxer.font.bodyMd,
    lineHeight: 24,
    color: Fixxer.color.textMuted,
  },
  label: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: Fixxer.font.label,
    lineHeight: 16,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: Fixxer.color.textMuted,
  },
  caption: {
    fontFamily: FixxerFonts.body.medium,
    fontSize: Fixxer.font.caption,
    lineHeight: 18,
    color: Fixxer.color.textFaint,
  },
  /** Italic Newsreader accent — matches website `italic text-primary` emphasis. */
  accent: {
    fontFamily: FixxerFonts.headline.boldItalic,
    fontSize: Fixxer.font.headlineLg,
    lineHeight: 30,
    color: Fixxer.color.brand,
  },
});
