import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Wordmark } from '@/components/ui';
import { Fixxer } from '@/constants/theme';

/**
 * Entry route ('/'). The root layout's RouteGuard immediately redirects based
 * on auth + onboarding state, so this only shows during the brief bootstrap.
 */
export default function Index() {
  return (
    <View style={styles.container}>
      <Wordmark size={40} subtitle="Technician" />
      <ActivityIndicator style={styles.spinner} color={Fixxer.color.brand} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Fixxer.color.background,
    gap: 24,
  },
  spinner: { marginTop: 8 },
});
