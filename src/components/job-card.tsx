import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { customerName, formatTime, inr, jobAddress, serviceName } from '@/lib/format';
import type { Job } from '@/lib/api/types';

interface JobCardProps {
  job: Job;
  onPress?: () => void;
}

export function JobCard({ job, onPress }: JobCardProps) {
  const active = job.status === 'IN_PROGRESS' || job.status === 'EN_ROUTE';
  const isAmc = !!job.isAmc;
  const isOpen = job.dispatchStatus === 'OPEN';
  const accent = isAmc
    ? Fixxer.color.secondary
    : isOpen
      ? Fixxer.color.brand
      : active
        ? Fixxer.color.brand
        : undefined;

  const chipStatus =
    isOpen
      ? 'OPEN'
      : job.assignmentStatus === 'PENDING_ACCEPTANCE'
        ? 'PENDING_ACCEPTANCE'
        : job.status;

  return (
    <Card onPress={onPress} accent={accent} active={active || isOpen}>
      {isAmc ? (
        <View style={styles.amcBar}>
          <Text style={styles.amcText}>AMC / WARRANTY</Text>
        </View>
      ) : null}
      <View style={styles.top}>
        <View style={styles.titleWrap}>
          <Text style={styles.customer} numberOfLines={1}>
            {customerName(job)}
          </Text>
          <Text style={styles.service} numberOfLines={1}>
            {serviceName(job)}
          </Text>
        </View>
        <StatusChip
          status={chipStatus}
          label={isOpen ? 'Open — Claim' : undefined}
          tone={isOpen ? 'brand' : undefined}
        />
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.meta} numberOfLines={1}>
          📍 {jobAddress(job)}
        </Text>
      </View>
      <View style={styles.footer}>
        {job.scheduledSlot || job.assignedAt ? (
          <Text style={styles.time}>🕒 {job.scheduledSlot ?? formatTime(job.assignedAt)}</Text>
        ) : (
          <View />
        )}
        {job.estimatedAmount ? (
          <Text style={styles.amount}>{inr(job.estimatedAmount)}</Text>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  amcBar: {
    backgroundColor: Fixxer.color.secondaryContainer,
    borderRadius: Fixxer.radius.pill,
    paddingVertical: 4,
    paddingHorizontal: 10,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  amcText: {
    fontFamily: FixxerFonts.body.extrabold,
    color: Fixxer.color.onSecondaryContainer,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  titleWrap: { flex: 1, gap: 2 },
  customer: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 18,
    color: Fixxer.color.text,
  },
  service: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 14,
    color: Fixxer.color.textMuted,
  },
  metaRow: { marginTop: 10 },
  meta: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 13,
    color: Fixxer.color.textFaint,
  },
  footer: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  time: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 13,
    color: Fixxer.color.textMuted,
  },
  amount: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 16,
    color: Fixxer.color.text,
  },
});
