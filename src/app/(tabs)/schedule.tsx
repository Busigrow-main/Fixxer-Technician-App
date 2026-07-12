import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { JobCard } from '@/components/job-card';
import { EmptyView, ErrorView, LoadingView, SectionHeader } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useAsync } from '@/hooks/use-async';
import * as dashboardApi from '@/lib/api/dashboard';
import * as jobsApi from '@/lib/api/jobs';
import { formatDate, inr } from '@/lib/format';
import type { DashboardSummary, Job } from '@/lib/api/types';

interface ScheduleData {
  dashboard: DashboardSummary | null;
  jobs: Job[];
}

export default function ScheduleScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [accepting, setAccepting] = useState(true);

  const state = useAsync<ScheduleData>(async () => {
    const [dashboard, jobs] = await Promise.all([
      dashboardApi.getDashboard().catch(() => null),
      jobsApi.listJobs(),
    ]);
    return { dashboard, jobs };
  });

  // Refresh when returning to the tab (e.g. after completing a job).
  useFocusEffect(
    useCallback(() => {
      state.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const openJob = (id: string) => router.push(`/job/${id}` as Href);

  if (state.loading && !state.data) return <Screen><LoadingView /></Screen>;
  if (state.error && !state.data)
    return (
      <Screen>
        <ErrorView message={state.error} onRetry={state.reload} />
      </Screen>
    );

  const jobs = state.data?.jobs ?? [];
  const dashboard = state.data?.dashboard;

  const requests = jobs.filter((j) => j.assignmentStatus === 'PENDING_ACCEPTANCE');
  const inProgress = jobs.filter(
    (j) => j.status === 'IN_PROGRESS' || j.status === 'EN_ROUTE',
  );
  const upcoming = jobs.filter(
    (j) => j.status === 'ASSIGNED' && j.assignmentStatus === 'ACCEPTED',
  );
  const isEmpty = jobs.length === 0;

  return (
    <Screen scroll refreshing={state.refreshing} onRefresh={state.refresh}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>TODAY'S JOBS</Text>
          <Text style={styles.date}>{formatDate(new Date())}</Text>
        </View>
        <Text style={styles.brand}>FIXXER</Text>
      </View>

      <Card style={styles.availabilityCard}>
        <View>
          <Text style={styles.availLabel}>Availability</Text>
          <Text style={styles.availValue}>
            {accepting ? 'Accepting Jobs' : 'Not Accepting'}
          </Text>
        </View>
        <Switch
          value={accepting}
          onValueChange={setAccepting}
          trackColor={{ true: Fixxer.color.brand }}
        />
      </Card>

      <Card style={styles.earningsCard}>
        <Text style={styles.earningsLabel}>TODAY'S EARNINGS</Text>
        <Text style={styles.earningsValue}>{inr(dashboard?.earnings ?? 0)}</Text>
        <Text style={styles.earningsMeta}>
          {dashboard?.completedJobs ?? 0} Completed · {dashboard?.pendingJobs ?? 0} Pending
        </Text>
      </Card>

      {requests.length > 0 ? (
        <>
          <SectionHeader title="New Requests" icon="bell.badge.fill" iconFallback="🔔" />
          {requests.map((job) => (
            <JobCard key={job._id} job={job} onPress={() => openJob(job._id)} />
          ))}
        </>
      ) : null}

      {inProgress.length > 0 ? (
        <>
          <SectionHeader title="In Progress" icon="bolt.fill" iconFallback="⚡" />
          {inProgress.map((job) => (
            <JobCard key={job._id} job={job} onPress={() => openJob(job._id)} />
          ))}
        </>
      ) : null}

      <SectionHeader title="Upcoming" icon="calendar" iconFallback="🗓️" />
      {upcoming.length > 0 ? (
        upcoming.map((job) => (
          <JobCard key={job._id} job={job} onPress={() => openJob(job._id)} />
        ))
      ) : isEmpty ? (
        <EmptyView
          icon="calendar"
          iconFallback="🗓️"
          title="No jobs yet"
          message="New assignments will appear here as they come in. Pull down to refresh."
        />
      ) : (
        <Text style={styles.noUpcoming}>No upcoming jobs right now.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: Fixxer.color.brand },
  date: { fontSize: 26, fontWeight: '900', color: Fixxer.color.text, marginTop: 2 },
  brand: { fontSize: 16, fontWeight: '900', letterSpacing: 1, color: Fixxer.color.brand },
  availabilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  availLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.5, color: Fixxer.color.textFaint },
  availValue: { fontSize: 17, fontWeight: '800', color: Fixxer.color.text, marginTop: 2 },
  earningsCard: { backgroundColor: Fixxer.color.ink },
  earningsLabel: { color: '#c9c9cf', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  earningsValue: { color: '#fff', fontSize: 36, fontWeight: '900', marginTop: 4 },
  earningsMeta: { color: '#c9c9cf', fontSize: 13, fontWeight: '600', marginTop: 4 },
  noUpcoming: { color: Fixxer.color.textFaint, fontSize: 14, paddingVertical: 8 },
});
