import { Platform, Text, type ColorValue } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { Fixxer } from '@/constants/theme';

type IconName = SymbolViewProps['name'];

interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorValue;
  /** Emoji shown on platforms without SF Symbols (Android/web). */
  fallback?: string;
}

/**
 * Thin wrapper over SF Symbols (iOS). On other platforms it renders an emoji
 * fallback so the UI stays legible during web/Android preview.
 */
export function Icon({ name, size = 22, color = Fixxer.color.ink, fallback = '•' }: IconProps) {
  if (Platform.OS === 'ios') {
    return <SymbolView name={name} size={size} tintColor={color} resizeMode="scaleAspectFit" />;
  }
  return <Text style={{ fontSize: size * 0.9, color }}>{fallback}</Text>;
}
