import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fixxer } from '@/constants/theme';

type Variant =
  | 'display'
  | 'headline'
  | 'title'
  | 'body'
  | 'bodyMuted'
  | 'label'
  | 'caption';

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
}

export function AppText({ variant = 'body', color, style, ...rest }: AppTextProps) {
  return <Text style={[styles[variant], color ? { color } : null, style]} {...rest} />;
}

const styles = StyleSheet.create({
  display: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: Fixxer.color.text },
  headline: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: Fixxer.color.text },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: Fixxer.color.text },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400', color: Fixxer.color.text },
  bodyMuted: { fontSize: 16, lineHeight: 24, fontWeight: '400', color: Fixxer.color.textMuted },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Fixxer.color.textMuted,
  },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500', color: Fixxer.color.textFaint },
});
