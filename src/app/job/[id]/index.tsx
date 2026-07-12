import { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';

import { Button, ErrorView, LoadingView, SectionHeader, StatusChip } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer } from '@/constants/theme';
import { DEFAULT_GPS } from '@/constants/config';
import { useAsync } from '@/hooks/use-async';
import { ApiError } from '@/lib/api/client';
import * as jobsApi from '@/lib/api/jobs';
import { customerName, inr, jobAddress, serviceName } from '@/lib/format';
import type { JobDetail } from '@/lib/api/types';

export default function JobDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync<JobDetail>(() => jobsApi.getJob(id), [id]);

  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      state.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]),
  );

  const job = state.data;

  async function run(fn: () => Promise<JobDetail>) {
    setActing(true);
    setActionError(null);
    try {
      const updated = await fn();
      state.setData(updated);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Action failed. Try again.');
    } finally {
      setActing(false);
    }
  }

  function callCustomer() {
    const phone = job?.customer?.phone ?? job?.userId?.phone;
    if (phone) Linking.openURL(`tel:${phone}`);
  }

  if (state.loading && !job) return <Screen><LoadingView /></Screen>;
  if ((state.error && !job) || !job)
    return (
      <Screen>
        <ErrorView message={state.error ?? 'Job not found.'} onRetry={state.reload} />
      </Screen>
    );

  const pending = job.assignmentStatus === 'PENDING_ACCEPTANCE';
  const footer = renderFooter();

  return (
    <Screen scroll footer={footer} refreshing={state.refreshing} onRefresh={state.refresh}>
      <View style={styles.titleRow}>
        <StatusChip status={pending ? 'PENDING_ACCEPTANCE' : job.status} />
        {job.isAmc ? <StatusChip tone="warning" label="AMC" /> : null}
      </View>
      <Text style={styles.title}>{serviceName(job)}</Text>
      {job.problem || job.description ? (
        <Text style={styles.desc}>{job.problem ?? job.description}</Text>
      ) : null}

      <SectionHeader title="Client Details" icon="person.fill" iconFallback="👤" />
      <Card>
        <Text style={styles.client}>{customerName(job)}</Text>
        <Text style={styles.clientMeta}>📍 {jobAddress(job)}</Text>
        {job.customer?.phone || job.userId?.phone ? (
          <Button
            label="Call Client"
            variant="outline"
            icon="phone.fill"
            iconFallback="📞"
            onPress={callCustomer}
            style={styles.callBtn}
          />
        ) : null}
      </Card>

      <SectionHeader title="Job Info" icon="wrench.and.screwdriver.fill" iconFallback="🔧" />
      <Card style={styles.infoCard}>
        <InfoRow label="Job ID" value={`#${String(job._id).slice(-6).toUpperCase()}`} />
        <InfoRow label="Estimated" value={inr(job.estimatedAmount)} />
        <InfoRow label="Status" value={job.status} />
        {job.otpRequired != null ? (
          <InfoRow label="Completion OTP" value={job.otpRequired ? 'Required' : 'Not required'} />
        ) : null}
      </Card>

      {job.invoiceData?.totalAmount ? (
        <>
          <SectionHeader title="Invoice" icon="doc.text.fill" iconFallback="🧾" />
          <Card style={styles.infoCard}>
            <InfoRow label="Labour" value={inr(job.invoiceData.labourCharge)} />
            <InfoRow label="Parts" value={inr(job.invoiceData.partsCharge)} />
            <InfoRow label="Total" value={inr(job.invoiceData.totalAmount)} strong />
          </Card>
        </>
      ) : null}

      {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
    </Screen>
  );

  function renderFooter() {
    if (!job) return null;
    if (job.jobClosed) {
      return (
        <View style={styles.doneRow}>
          <Text style={styles.doneText}>✓ Job closed</Text>
        </View>
      );
    }

    if (pending) {
      return (
        <View style={styles.footerRow}>
          <Button
            label="Decline"
            variant="outline"
            style={styles.flex1}
            loading={acting}
            onPress={() => run(() => jobsApi.rejectJob(id, 'Not available'))}
          />
          <Button
            label="Accept Job"
            style={styles.flex1}
            loading={acting}
            onPress={() => run(() => jobsApi.acceptJob(id))}
          />
        </View>
      );
    }

    switch (job.status) {
      case 'ASSIGNED':
        return (
          <Button
            label="I've Arrived"
            variant="urgent"
            loading={acting}
            onPress={() => run(() => jobsApi.markArrival(id, DEFAULT_GPS.lat, DEFAULT_GPS.lng))}
          />
        );
      case 'EN_ROUTE':
        return (
          <Button
            label="Start Job"
            variant="urgent"
            loading={acting}
            onPress={() => run(() => jobsApi.updateStatus(id, 'IN_PROGRESS'))}
          />
        );
      case 'IN_PROGRESS':
        return (
          <Button
            label="Continue to Diagnosis"
            icon="arrow.right"
            iconFallback="→"
            onPress={() => router.push(`/job/${id}/diagnosis` as Href)}
          />
        );
      case 'COMPLETED':
        return (
          <Button
            label="Collect Payment"
            onPress={() => router.push(`/job/${id}/payment` as Href)}
          />
        );
      case 'PAYMENT_COLLECTED':
        return (
          <Button
            label="Close Job"
            loading={acting}
            onPress={() => run(() => jobsApi.closeJob(id))}
          />
        );
      default:
        return null;
    }
  }
}

function InfoRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, strong && styles.infoStrong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', gap: 8 },
  title: { fontSize: 26, fontWeight: '900', color: Fixxer.color.text, marginTop: 4 },
  desc: { fontSize: 15, lineHeight: 22, color: Fixxer.color.textMuted },
  client: { fontSize: 18, fontWeight: '800', color: Fixxer.color.text },
  clientMeta: { fontSize: 14, color: Fixxer.color.textMuted, marginTop: 4 },
  callBtn: { marginTop: 12 },
  infoCard: { gap: 0 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Fixxer.color.border,
  },
  infoLabel: { fontSize: 14, color: Fixxer.color.textFaint, fontWeight: '600' },
  infoValue: { fontSize: 14, color: Fixxer.color.text, fontWeight: '700' },
  infoStrong: { fontSize: 16, color: Fixxer.color.brand },
  error: { color: Fixxer.color.danger, fontWeight: '600', marginTop: 8 },
  footerRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
  doneRow: { alignItems: 'center', paddingVertical: 8 },
  doneText: { color: Fixxer.color.success, fontWeight: '800', fontSize: 16 },
});
