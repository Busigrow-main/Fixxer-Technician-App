import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Fixxer, FixxerFonts } from '@/constants/theme';

interface WordmarkProps {
  size?: number;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
  align?: 'center' | 'left';
}

/**
 * Website lockup: “Fixx” in ink + red “er”.
 * Uses Newsreader for brand presence, matching the consumer site.
 */
export function Wordmark({
  size = 30,
  subtitle,
  style,
  align = 'center',
}: WordmarkProps) {
  return (
    <View style={[{ alignItems: align === 'center' ? 'center' : 'flex-start' }, style]}>
      <Text style={[styles.word, { fontSize: size }]}>
        <Text style={styles.fixx}>Fixx</Text>
        <Text style={styles.er}>er</Text>
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  word: {
    fontFamily: FixxerFonts.headline.bold,
    letterSpacing: -0.8,
  },
  fixx: {
    color: Fixxer.color.text,
  },
  er: {
    color: Fixxer.color.brand,
  },
  subtitle: {
    marginTop: 6,
    fontFamily: FixxerFonts.body.bold,
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: Fixxer.color.textMuted,
  },
});
