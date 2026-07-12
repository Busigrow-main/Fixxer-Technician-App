import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Fixxer } from '@/constants/theme';

interface WordmarkProps {
  size?: number;
  color?: string;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
  align?: 'center' | 'left';
}

/** The FIXXER wordmark used across auth + onboarding headers. */
export function Wordmark({
  size = 30,
  color = Fixxer.color.brand,
  subtitle,
  style,
  align = 'center',
}: WordmarkProps) {
  return (
    <View style={[{ alignItems: align === 'center' ? 'center' : 'flex-start' }, style]}>
      <Text style={[styles.word, { fontSize: size, color }]}>FIXXER</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  word: {
    fontWeight: '900',
    letterSpacing: 2,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: Fixxer.color.textMuted,
  },
});
