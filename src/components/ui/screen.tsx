import type { PropsWithChildren, ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Fixxer } from '@/constants/theme';

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  padded?: boolean;
  background?: string;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  /** Sticky footer rendered outside the scroll area (e.g. primary CTA). */
  footer?: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}

/** Standard safe-area screen wrapper with 20px margins (per DESIGN.md). */
export function Screen({
  children,
  scroll = false,
  padded = true,
  background = Fixxer.color.background,
  edges = ['top', 'bottom'],
  contentStyle,
  footer,
  refreshing,
  onRefresh,
}: ScreenProps) {
  const paddingStyle = padded ? styles.padded : undefined;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: background }]} edges={edges}>
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scrollContent, paddingStyle, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={!!refreshing}
                onRefresh={onRefresh}
                tintColor={Fixxer.color.brand}
              />
            ) : undefined
          }>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, paddingStyle, contentStyle]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  padded: { paddingHorizontal: Fixxer.layout.screenPadding },
  scrollContent: { paddingVertical: Fixxer.space.xl, gap: Fixxer.layout.stackGap },
  footer: {
    paddingHorizontal: Fixxer.layout.screenPadding,
    paddingTop: Fixxer.space.md,
    paddingBottom: Fixxer.space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Fixxer.color.border,
    backgroundColor: Fixxer.color.surface,
  },
});
