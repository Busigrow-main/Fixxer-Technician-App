import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';

import { Button, ErrorView, Icon, LoadingView, SectionHeader } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { ApiError } from '@/lib/api/client';
import * as jobsApi from '@/lib/api/jobs';
import { inr } from '@/lib/format';
import type { JobDetail } from '@/lib/api/types';
import type { SymbolViewProps } from 'expo-symbols';

type Method = 'CASH' | 'UPI' | 'CARD';
const METHODS: { value: Method; label: string; icon: SymbolViewProps['name']; emoji: string }[] = [
  { value: 'CASH', label: 'Cash', icon: 'indianrupeesign', emoji: '💵' },
  { value: 'UPI', label: 'UPI', icon: 'qrcode', emoji: '📱' },
  { value: 'CARD', label: 'Card', icon: 'creditcard.fill', emoji: '💳' },
];

export default function PaymentScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync<JobDetail>(() => jobsApi.getJob(id), [id]);

  const [method, setMethod] = useState<Method>('CASH');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const job = state.data;
  const invoice = job?.invoiceData;
  const labour = invoice?.serviceTotal ?? invoice?.labourCharge ?? 0;
  const parts = invoice?.partsTotal ?? invoice?.partsCharge ?? 0;
  const extras = invoice?.additionalCharges ?? [];
  const extrasTotal = extras.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const total = invoice?.totalAmount ?? labour + parts + extrasTotal;

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await jobsApi.collectPayment(id, method);
      try {
        await jobsApi.closeJob(id);
      } catch {
        // Close may require signature/OTP; payment itself succeeded.
      }
      router.replace('/(tabs)/schedule' as Href);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Payment failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  if (state.loading && !job) return <Screen><LoadingView /></Screen>;
  if (state.error && !job)
    return (
      <Screen>
        <ErrorView message={state.error} onRetry={state.reload} />
      </Screen>
    );

  return (
    <Screen
      scroll
      footer={<Button label={`Confirm & Collect ${inr(total)}`} onPress={confirm} loading={busy} />}>
      <Text style={styles.title}>Sign-off & Payment</Text>

      <SectionHeader title="Service Summary" icon="doc.text.fill" iconFallback="🧾" />
      <Card style={styles.summary}>
        <Row label="Labour" value={inr(labour)} />
        <Row label="Parts & Materials" value={inr(parts)} />
        {extras.map((c, i) => (
          <Row key={`${c.label}-${i}`} label={c.label || 'Additional charge'} value={inr(c.amount || 0)} />
        ))}
        <View style={styles.divider} />
        <Row label="Collect from customer" value={inr(total)} strong />
      </Card>

      {job?.technicianSettlement ? (
        <>
          <SectionHeader title="Your earnings" icon="indianrupeesign.circle.fill" iconFallback="₹" />
          <Card style={styles.summary}>
            <Row label="Service charges (100%)" value={inr(job.technicianSettlement.labour)} />
            {job.technicianSettlement.inventoryPartsTotal > 0 ? (
              <Row
                label={`Inventory parts commission (${Math.round(job.technicianSettlement.inventoryCommissionRate * 100)}%)`}
                value={inr(job.technicianSettlement.inventoryCommission)}
              />
            ) : null}
            {job.technicianSettlement.selfPartsTotal > 0 ? (
              <Row label="Self-sourced parts" value={inr(job.technicianSettlement.selfPartsTotal)} />
            ) : null}
            {job.technicianSettlement.selfPartFee > 0 ? (
              <Row
                label={`Outside-parts fee (₹100 × ${job.technicianSettlement.selfPartCount})`}
                value={`−${inr(job.technicianSettlement.selfPartFee)}`}
              />
            ) : null}
            <View style={styles.divider} />
            <Row label="You keep" value={inr(job.technicianSettlement.technicianNet)} strong />
            <Row label="Due to Fixxer" value={inr(job.technicianSettlement.fixxerNet)} />
          </Card>
        </>
      ) : null}

      <SectionHeader title="Payment Method" icon="creditcard.fill" iconFallback="💳" />
      <View style={styles.methods}>
        {METHODS.map((m) => {
          const active = method === m.value;
          return (
            <Pressable
              key={m.value}
              onPress={() => setMethod(m.value)}
              style={[styles.method, active && styles.methodActive]}>
              <Icon
                name={m.icon}
                size={22}
                color={active ? Fixxer.color.brand : Fixxer.color.textMuted}
                fallback={m.emoji}
              />
              <Text style={[styles.methodLabel, active && styles.methodLabelActive]}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </Screen>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, strong && styles.rowStrong]}>{label}</Text>
      <Text style={[styles.rowValue, strong && styles.rowStrongValue]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 26,
    color: Fixxer.color.text,
  },
  summary: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  rowLabel: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 15,
    color: Fixxer.color.textMuted,
  },
  rowValue: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 15,
    color: Fixxer.color.text,
  },
  rowStrong: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 17,
    color: Fixxer.color.text,
  },
  rowStrongValue: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 20,
    color: Fixxer.color.brand,
  },
  divider: { height: 1, backgroundColor: Fixxer.color.border, marginVertical: 6 },
  methods: { flexDirection: 'row', gap: 10 },
  method: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 18,
    borderRadius: Fixxer.radius.md,
    borderWidth: 1.5,
    borderColor: Fixxer.color.border,
    backgroundColor: Fixxer.color.surface,
  },
  methodActive: {
    borderColor: Fixxer.color.brand,
    borderWidth: 2,
    backgroundColor: Fixxer.color.brandTint,
  },
  methodLabel: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 14,
    color: Fixxer.color.textMuted,
  },
  methodLabelActive: { color: Fixxer.color.brand },
  error: {
    fontFamily: FixxerFonts.body.semibold,
    color: Fixxer.color.danger,
  },
});
