import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui';
import { Fixxer } from '@/constants/theme';
import { customerName, formatTime, inr, jobAddress, serviceName } from '@/lib/format';
import type { Job } from '@/lib/api/types';

interface JobCardProps {
  job: Job;
  onPress?: () => void;
}

export function JobCard({ job, onPress }: JobCardProps) {
  const active = job.status === 'IN_PROGRESS' || job.status === 'EN_ROUTE';
  const isAmc = !!job.isAmc;
  const accent = isAmc ? Fixxer.color.amber : active ? Fixxer.color.info : undefined;

  return (
    <Card onPress={onPress} accent={accent} active={active}>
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
        <StatusChip status={job.assignmentStatus === 'PENDING_ACCEPTANCE' ? 'PENDING_ACCEPTANCE' : job.status} />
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
    backgroundColor: Fixxer.color.warningBg,
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  amcText: { color: Fixxer.color.warning, fontWeight: '900', fontSize: 11, letterSpacing: 0.6 },
  top: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  titleWrap: { flex: 1, gap: 2 },
  customer: { fontSize: 18, fontWeight: '800', color: Fixxer.color.text },
  service: { fontSize: 14, fontWeight: '600', color: Fixxer.color.textMuted },
  metaRow: { marginTop: 10 },
  meta: { fontSize: 13, color: Fixxer.color.textFaint },
  footer: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  time: { fontSize: 13, fontWeight: '700', color: Fixxer.color.textMuted },
  amount: { fontSize: 16, fontWeight: '800', color: Fixxer.color.text },
});
