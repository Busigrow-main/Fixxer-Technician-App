import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyView, ErrorView, LoadingView, SectionHeader } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import * as earningsApi from '@/lib/api/earnings';
import type { EarningsPeriod } from '@/lib/api/earnings';
import { formatDate, inr } from '@/lib/format';
import type { Earning, EarningsSummary } from '@/lib/api/types';

const PERIODS: EarningsPeriod[] = ['daily', 'weekly', 'monthly'];

export default function EarningsScreen() {
  const [period, setPeriod] = useState<EarningsPeriod>('weekly');

  const state = useAsync<{ summary: EarningsSummary; history: Earning[] }>(async () => {
    const [summary, history] = await Promise.all([
      earningsApi.getEarnings(period),
      earningsApi.getEarningsHistory(),
    ]);
    return { summary, history };
  }, [period]);

  return (
    <Screen scroll refreshing={state.refreshing} onRefresh={state.refresh}>
      <Text style={styles.title}>Earnings</Text>

      <View style={styles.tabs}>
        {PERIODS.map((p) => (
          <Pressable
            key={p}
            onPress={() => setPeriod(p)}
            style={[styles.tab, period === p && styles.tabActive]}>
            <Text style={[styles.tabText, period === p && styles.tabTextActive]}>
              {p.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      {state.loading && !state.data ? (
        <LoadingView />
      ) : state.error && !state.data ? (
        <ErrorView message={state.error} onRetry={state.reload} />
      ) : (
        <>
          <Card style={styles.totalCard}>
            <Text style={styles.totalLabel}>{period.toUpperCase()} TOTAL</Text>
            <Text style={styles.totalValue}>{inr(state.data?.summary.total ?? 0)}</Text>
            <Text style={styles.totalMeta}>
              {state.data?.summary.transactions ?? 0} transactions
            </Text>
            {state.data?.summary.breakdown ? (
              <View style={styles.breakdown}>
                <Text style={styles.totalMeta}>
                  Service {inr(state.data.summary.breakdown.labour)} · Parts{' '}
                  {inr(state.data.summary.breakdown.parts)}
                  {state.data.summary.breakdown.fees
                    ? ` · Fees ${inr(state.data.summary.breakdown.fees)}`
                    : ''}
                </Text>
              </View>
            ) : null}
          </Card>

          <SectionHeader title="Payout History" icon="clock.arrow.circlepath" iconFallback="🧾" />
          {state.data && state.data.history.length > 0 ? (
            state.data.history.map((e) => (
              <Card key={e._id} style={styles.row}>
                <View style={styles.rowLeft}>
                  <Text style={styles.rowType}>
                    {e.label || e.type.replace(/_/g, ' ')}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {formatDate(e.earnedAt)}
                    {e.paymentMethod ? ` · ${e.paymentMethod}` : ''}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.rowAmount,
                    e.amount < 0 ? styles.rowDebit : undefined,
                  ]}>
                  {e.amount < 0 ? `−${inr(Math.abs(e.amount))}` : inr(e.amount)}
                </Text>
              </Card>
            ))
          ) : (
            <EmptyView
              icon="indianrupeesign.circle"
              iconFallback="₹"
              title="No earnings yet"
              message="Completed and paid jobs will show up here."
            />
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 28,
    color: Fixxer.color.text,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: Fixxer.color.surfaceSunken,
    borderRadius: Fixxer.radius.md,
    padding: 4,
    gap: 4,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: Fixxer.radius.sm },
  tabActive: { backgroundColor: Fixxer.color.surface },
  tabText: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 11,
    color: Fixxer.color.textFaint,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  tabTextActive: { color: Fixxer.color.text },
  totalCard: { backgroundColor: Fixxer.color.ink, borderRadius: Fixxer.radius.xl },
  totalLabel: {
    fontFamily: FixxerFonts.body.extrabold,
    color: '#c9c9cf',
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  totalValue: {
    fontFamily: FixxerFonts.headline.bold,
    color: '#fff',
    fontSize: 38,
    marginTop: 4,
  },
  totalMeta: {
    fontFamily: FixxerFonts.body.semibold,
    color: '#c9c9cf',
    fontSize: 13,
    marginTop: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLeft: { flex: 1, gap: 2 },
  rowType: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 15,
    color: Fixxer.color.text,
    textTransform: 'capitalize',
  },
  rowMeta: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 13,
    color: Fixxer.color.textFaint,
  },
  rowAmount: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 16,
    color: Fixxer.color.success,
  },
  rowDebit: {
    color: Fixxer.color.danger,
  },
  breakdown: { marginTop: 8 },
});
