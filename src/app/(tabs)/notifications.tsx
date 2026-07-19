import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import { EmptyView, ErrorView, LoadingView } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import * as notificationsApi from '@/lib/api/notifications';
import { formatDate } from '@/lib/format';
import type { AppNotification } from '@/lib/api/types';

function bookingIdFrom(n: AppNotification): string | null {
  const raw = n.data?.bookingId;
  return typeof raw === 'string' && raw.length > 0 ? raw : null;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const state = useAsync<AppNotification[]>(() => notificationsApi.listNotifications());
  const items = state.data ?? [];
  const unread = items.filter((n) => !n.read).length;

  async function markAll() {
    await notificationsApi.markRead();
    state.refresh();
  }

  async function openNotification(n: AppNotification) {
    if (!n.read) {
      try {
        await notificationsApi.markRead([n._id]);
        state.setData(
          (state.data ?? []).map((item) =>
            item._id === n._id ? { ...item, read: true } : item,
          ),
        );
      } catch {
        // Still allow navigation.
      }
    }

    const bookingId = bookingIdFrom(n);
    if (bookingId && (n.type === 'NEW_JOB' || n.type === 'JOB_TAKEN')) {
      router.push(`/job/${bookingId}` as Href);
    }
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
          message="New jobs in your area and updates will appear here."
        />
      ) : (
        items.map((n) => {
          const tappable = !!bookingIdFrom(n);
          return (
            <Card
              key={n._id}
              style={[styles.card, !n.read && styles.unread]}
              onPress={tappable ? () => openNotification(n) : undefined}>
              <View style={styles.cardHead}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {n.title}
                </Text>
                {!n.read ? <View style={styles.dot} /> : null}
              </View>
              <Text style={styles.body}>{n.body}</Text>
              <Text style={styles.time}>{formatDate(n.createdAt)}</Text>
              {tappable ? (
                <Text style={styles.cta}>
                  {n.type === 'NEW_JOB' ? 'Tap to view job →' : 'Tap to open →'}
                </Text>
              ) : null}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 28,
    color: Fixxer.color.text,
  },
  markAll: {
    fontFamily: FixxerFonts.body.bold,
    color: Fixxer.color.brand,
    fontSize: 14,
  },
  card: { gap: 6 },
  unread: { borderLeftWidth: 4, borderLeftColor: Fixxer.color.brand },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: {
    flex: 1,
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 16,
    color: Fixxer.color.text,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Fixxer.color.brand },
  body: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Fixxer.color.textMuted,
  },
  time: {
    fontFamily: FixxerFonts.body.medium,
    fontSize: 12,
    color: Fixxer.color.textFaint,
  },
  cta: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 12,
    color: Fixxer.color.brand,
    marginTop: 2,
  },
});
