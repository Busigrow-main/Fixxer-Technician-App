import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Fixxer, FixxerFonts } from '@/constants/theme';
import { Icon } from './icon';
import type { SymbolViewProps } from 'expo-symbols';

type Variant = 'primary' | 'danger' | 'urgent' | 'outline' | 'ghost' | 'ink';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: SymbolViewProps['name'];
  iconFallback?: string;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

const VARIANTS: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: Fixxer.color.brand, fg: Fixxer.color.onBrand },
  danger: { bg: Fixxer.color.danger, fg: Fixxer.color.onDanger },
  urgent: { bg: Fixxer.color.secondary, fg: Fixxer.color.onSecondary },
  ink: { bg: Fixxer.color.ink, fg: Fixxer.color.onInk },
  outline: { bg: Fixxer.color.surface, fg: Fixxer.color.text, border: Fixxer.color.borderStrong },
  ghost: { bg: 'transparent', fg: Fixxer.color.textMuted },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  iconFallback,
  style,
  fullWidth = true,
}: ButtonProps) {
  const palette = VARIANTS[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.fullWidth,
        {
          backgroundColor: isDisabled ? Fixxer.color.surfaceSunken : palette.bg,
          borderColor: palette.border ?? 'transparent',
          borderWidth: palette.border ? 2 : 0,
          transform: [{ scale: pressed && !isDisabled ? 0.97 : 1 }],
          opacity: pressed && !isDisabled ? 0.94 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={isDisabled ? Fixxer.color.textFaint : palette.fg} />
      ) : (
        <View style={styles.content}>
          <Text
            style={[styles.label, { color: isDisabled ? Fixxer.color.textFaint : palette.fg }]}
            numberOfLines={1}>
            {label}
          </Text>
          {icon ? (
            <Icon
              name={icon}
              size={18}
              color={isDisabled ? Fixxer.color.textFaint : palette.fg}
              fallback={iconFallback}
            />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: Fixxer.layout.touchTarget,
    borderRadius: Fixxer.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Fixxer.space.xl,
  },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: Fixxer.space.sm },
  label: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 15,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
