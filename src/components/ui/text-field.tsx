import { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Fixxer } from '@/constants/theme';

interface TextFieldProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string;
  prefix?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

/** High-contrast input with a persistent inline label (per DESIGN.md). */
export function TextField({
  label,
  hint,
  error,
  prefix,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? Fixxer.color.danger
    : focused
      ? Fixxer.color.ink
      : Fixxer.color.borderStrong;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.inputWrap, { borderColor }]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          placeholderTextColor={Fixxer.color.textFaint}
          style={[styles.input, style]}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
      </View>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6 },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: Fixxer.color.textMuted,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: Fixxer.layout.touchTarget,
    borderWidth: 1.5,
    borderRadius: Fixxer.radius.md,
    paddingHorizontal: Fixxer.space.lg,
    backgroundColor: Fixxer.color.surface,
    gap: Fixxer.space.sm,
  },
  prefix: { fontSize: 16, fontWeight: '700', color: Fixxer.color.text },
  input: { flex: 1, fontSize: 16, color: Fixxer.color.text, paddingVertical: 14 },
  hint: { fontSize: 13, color: Fixxer.color.textFaint },
  error: { fontSize: 13, color: Fixxer.color.danger, fontWeight: '600' },
});
