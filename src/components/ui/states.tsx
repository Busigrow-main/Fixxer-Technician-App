import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Fixxer, FixxerFonts } from '@/constants/theme';
import { Button } from './button';
import { Icon } from './icon';
import type { SymbolViewProps } from 'expo-symbols';

export function LoadingView({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={Fixxer.color.brand} size="large" />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function ErrorView({
  message = 'Something went wrong.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.center}>
      <Icon name="exclamationmark.triangle.fill" size={40} color={Fixxer.color.danger} fallback="⚠️" />
      <Text style={styles.title}>Unable to load</Text>
      <Text style={styles.muted}>{message}</Text>
      {onRetry ? (
        <View style={styles.action}>
          <Button label="Try Again" variant="outline" onPress={onRetry} fullWidth={false} />
        </View>
      ) : null}
    </View>
  );
}

export function EmptyView({
  icon = 'tray',
  iconFallback = '📭',
  title = 'Nothing here yet',
  message,
}: {
  icon?: SymbolViewProps['name'];
  iconFallback?: string;
  title?: string;
  message?: string;
}) {
  return (
    <View style={styles.center}>
      <Icon name={icon} size={40} color={Fixxer.color.textFaint} fallback={iconFallback} />
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.muted}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    minHeight: 200,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Fixxer.space.sm,
    padding: Fixxer.space.xxl,
  },
  title: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 20,
    color: Fixxer.color.text,
  },
  muted: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Fixxer.color.textMuted,
    textAlign: 'center',
  },
  action: { marginTop: Fixxer.space.md },
});
