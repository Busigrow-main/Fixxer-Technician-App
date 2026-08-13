import type { PropsWithChildren } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Fixxer } from '@/constants/theme';

interface CardProps extends PropsWithChildren {
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  /** Colored accent left border (e.g. amber for AMC, blue for in-progress). */
  accent?: string;
  active?: boolean;
}

export function Card({ children, onPress, style, accent, active }: CardProps) {
  const base = [
    styles.card,
    active && styles.active,
    accent ? { borderLeftWidth: 4, borderLeftColor: accent } : null,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [...base, pressed && styles.pressed]}>
        {children}
      </Pressable>
    );
  }
  return <View style={base}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Fixxer.color.surface,
    borderRadius: Fixxer.radius.xl,
    borderWidth: 1,
    borderColor: Fixxer.color.border,
    padding: Fixxer.space.lg,
  },
  active: { borderWidth: 1.5, borderColor: Fixxer.color.brand },
  pressed: { opacity: 0.92, transform: [{ scale: 0.98 }] },
});
