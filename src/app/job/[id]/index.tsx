import { useCallback, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';

import { Button, ErrorView, LoadingView, SectionHeader, StatusChip } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer, FixxerFonts } from '@/constants/theme';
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
      return updated;
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.status === 409
            ? 'This job was already claimed by another technician.'
            : err.message
          : 'Action failed. Try again.';
      setActionError(message);
      return null;
    } finally {
      setActing(false);
    }
  }

  async function handleClaim() {
    const updated = await run(() => jobsApi.claimJob(id));
    if (updated) {
      // Claimed — stay on detail so they can start arrival flow.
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
  const openClaim = job.dispatchStatus === 'OPEN';
  const footer = renderFooter();

  return (
    <Screen scroll footer={footer} refreshing={state.refreshing} onRefresh={state.refresh}>
      <View style={styles.titleRow}>
        <StatusChip
          status={
            openClaim
              ? 'PENDING_ACCEPTANCE'
              : pending
                ? 'PENDING_ACCEPTANCE'
                : job.status
          }
          label={openClaim ? 'Open' : undefined}
        />
        {job.isAmc ? <StatusChip tone="warning" label="AMC" /> : null}
        {job.isWarrantyClaim || job.serviceType === 'WARRANTY_CHECK' ? (
          <StatusChip tone="warning" label="Warranty claim" />
        ) : null}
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

      {job.isWarrantyClaim || job.serviceType === 'WARRANTY_CHECK' || (job.originalParts?.length ?? 0) > 0 ? (
        <>
          <SectionHeader title="Previously installed parts" icon="shield.fill" iconFallback="🛡️" />
          <Card style={styles.infoCard}>
            {(job.originalParts?.length ?? 0) > 0 ? (
              job.originalParts!.map((p) => (
                <View key={p.usageId} style={styles.partBlock}>
                  <Text style={styles.partName}>{p.partName}</Text>
                  <Text style={styles.partMeta}>
                    {p.serialNumber ? `Serial ${p.serialNumber}` : 'No serial on file'}
                    {p.covered ? ' · under warranty' : p.warrantyStatus ? ` · ${p.warrantyStatus}` : ''}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={styles.partMeta}>No spare parts recorded on the original job.</Text>
            )}
          </Card>
        </>
      ) : null}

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
            <InfoRow
              label="Labour"
              value={inr(job.invoiceData.serviceTotal ?? job.invoiceData.labourCharge)}
            />
            <InfoRow
              label="Parts"
              value={inr(job.invoiceData.partsTotal ?? job.invoiceData.partsCharge)}
            />
            {(job.invoiceData.additionalCharges || []).map((c, i) => (
              <InfoRow key={`${c.label}-${i}`} label={c.label || 'Additional'} value={inr(c.amount || 0)} />
            ))}
            <InfoRow label="Customer total" value={inr(job.invoiceData.totalAmount)} strong />
            {job.technicianSettlement ? (
              <>
                <InfoRow label="Your share" value={inr(job.technicianSettlement.technicianNet)} />
                <InfoRow label="Due to Fixxer" value={inr(job.technicianSettlement.fixxerNet)} />
              </>
            ) : null}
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

    if (openClaim) {
      return (
        <Button label="Claim Job" loading={acting} onPress={handleClaim} />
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
      case 'IN_PROGRESS':
        return (
          <View style={styles.footerCol}>
            {job.status === 'EN_ROUTE' ? (
              <Button
                label="Start Job"
                variant="urgent"
                loading={acting}
                onPress={() => run(() => jobsApi.updateStatus(id, 'IN_PROGRESS'))}
              />
            ) : null}
            <Button
              label="Continue to Job Sheet"
              icon="arrow.right"
              iconFallback="→"
              onPress={() => router.push(`/job/${id}/diagnosis` as Href)}
            />
          </View>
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
  title: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 26,
    color: Fixxer.color.text,
    marginTop: 4,
  },
  desc: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Fixxer.color.textMuted,
  },
  client: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 18,
    color: Fixxer.color.text,
  },
  clientMeta: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 14,
    color: Fixxer.color.textMuted,
    marginTop: 4,
  },
  callBtn: { marginTop: 12 },
  infoCard: { gap: 0 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Fixxer.color.border,
  },
  infoLabel: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 14,
    color: Fixxer.color.textFaint,
  },
  infoValue: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 14,
    color: Fixxer.color.text,
  },
  infoStrong: { fontSize: 16, color: Fixxer.color.brand },
  partBlock: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Fixxer.color.border,
  },
  partName: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 15,
    color: Fixxer.color.text,
  },
  partMeta: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 13,
    color: Fixxer.color.textMuted,
    marginTop: 2,
  },
  error: {
    fontFamily: FixxerFonts.body.semibold,
    color: Fixxer.color.danger,
    marginTop: 8,
  },
  footerRow: { flexDirection: 'row', gap: 12 },
  footerCol: { gap: 10 },
  flex1: { flex: 1 },
  doneRow: { alignItems: 'center', paddingVertical: 8 },
  doneText: {
    fontFamily: FixxerFonts.body.extrabold,
    color: Fixxer.color.success,
    fontSize: 16,
  },
});
