import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyView, ErrorView, LoadingView } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import * as notificationsApi from '@/lib/api/notifications';
import { formatDate } from '@/lib/format';
import type { AppNotification } from '@/lib/api/types';

export default function NotificationsScreen() {
  const state = useAsync<AppNotification[]>(() => notificationsApi.listNotifications());
  const items = state.data ?? [];
  const unread = items.filter((n) => !n.read).length;

  async function markAll() {
    await notificationsApi.markRead();
    state.refresh();
  }

  return (
    <Screen scroll refreshing={state.refreshing} onRefresh={state.refresh}>
      <View style={styles.header}>
        <Text style={styles.title}>Alerts</Text>
        {unread > 0 ? (
          <Pressable onPress={markAll} hitSlop={8}>
            <Text style={styles.markAll}>Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      {state.loading && !state.data ? (
        <LoadingView />
      ) : state.error && !state.data ? (
        <ErrorView message={state.error} onRetry={state.reload} />
      ) : items.length === 0 ? (
        <EmptyView
          icon="bell.slash"
          iconFallback="🔕"
          title="No notifications"
          message="Job assignments and updates will appear here."
        />
      ) : (
        items.map((n) => (
          <Card key={n._id} style={[styles.card, !n.read && styles.unread]}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {n.title}
              </Text>
              {!n.read ? <View style={styles.dot} /> : null}
            </View>
            <Text style={styles.body}>{n.body}</Text>
            <Text style={styles.time}>{formatDate(n.createdAt)}</Text>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 26, fontWeight: '900', color: Fixxer.color.text },
  markAll: { color: Fixxer.color.brand, fontWeight: '700', fontSize: 14 },
  card: { gap: 6 },
  unread: { borderLeftWidth: 4, borderLeftColor: Fixxer.color.brand },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: Fixxer.color.text },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Fixxer.color.brand },
  body: { fontSize: 14, lineHeight: 20, color: Fixxer.color.textMuted },
  time: { fontSize: 12, color: Fixxer.color.textFaint },
});
