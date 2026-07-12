import { StyleSheet, Text, View } from 'react-native';

import { Fixxer } from '@/constants/theme';
import { Icon } from './icon';
import type { SymbolViewProps } from 'expo-symbols';

interface SectionHeaderProps {
  title: string;
  icon?: SymbolViewProps['name'];
  iconFallback?: string;
  right?: React.ReactNode;
}

export function SectionHeader({ title, icon, iconFallback, right }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.left}>
        {icon ? <Icon name={icon} size={16} color={Fixxer.color.brand} fallback={iconFallback} /> : null}
        <Text style={styles.title}>{title}</Text>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Fixxer.space.sm,
    marginBottom: 2,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: Fixxer.color.textMuted,
  },
});
