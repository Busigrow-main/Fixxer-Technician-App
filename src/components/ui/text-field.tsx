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

import { Fixxer, FixxerFonts } from '@/constants/theme';

interface TextFieldProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string;
  prefix?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

/** High-contrast input with a persistent uppercase micro-label (website pattern). */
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
      ? Fixxer.color.brand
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
    fontFamily: FixxerFonts.body.black,
    fontSize: 10,
    letterSpacing: 2,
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
  prefix: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 16,
    color: Fixxer.color.text,
  },
  input: {
    flex: 1,
    fontFamily: FixxerFonts.body.medium,
    fontSize: 16,
    color: Fixxer.color.text,
    paddingVertical: 14,
  },
  hint: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 13,
    color: Fixxer.color.textFaint,
  },
  error: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 13,
    color: Fixxer.color.danger,
  },
});
