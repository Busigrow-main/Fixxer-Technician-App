import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { JobCard } from '@/components/job-card';
import { EmptyView, ErrorView, LoadingView, SectionHeader, Wordmark } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import * as dashboardApi from '@/lib/api/dashboard';
import * as jobsApi from '@/lib/api/jobs';
import * as profileApi from '@/lib/api/profile';
import { formatDate, inr } from '@/lib/format';
import type { DashboardSummary, Job } from '@/lib/api/types';

interface ScheduleData {
  dashboard: DashboardSummary | null;
  jobs: Job[];
  available: Job[];
  availabilityStatus: 'AVAILABLE' | 'ON_JOB' | 'UNAVAILABLE';
}

export default function ScheduleScreen() {
  const router = useRouter();
  const [toggling, setToggling] = useState(false);

  const state = useAsync<ScheduleData>(async () => {
    const [dashboard, jobs, available, profile] = await Promise.all([
      dashboardApi.getDashboard().catch(() => null),
      jobsApi.listJobs(),
      jobsApi.listAvailableJobs().catch(() => [] as Job[]),
      profileApi.getProfile().catch(() => null),
    ]);
    return {
      dashboard,
      jobs,
      available,
      availabilityStatus: profile?.availabilityStatus ?? 'AVAILABLE',
    };
  });

  useFocusEffect(
    useCallback(() => {
      state.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const openJob = (id: string) => router.push(`/job/${id}` as Href);

  async function onToggleAvailability(next: boolean) {
    const status = next ? 'AVAILABLE' : 'UNAVAILABLE';
    setToggling(true);
    try {
      await profileApi.setAvailability(status);
      if (state.data) {
        state.setData({ ...state.data, availabilityStatus: status });
      }
    } catch {
      // Keep previous UI state on failure.
    } finally {
      setToggling(false);
    }
  }

  if (state.loading && !state.data) return <Screen><LoadingView /></Screen>;
  if (state.error && !state.data)
    return (
      <Screen>
        <ErrorView message={state.error} onRetry={state.reload} />
      </Screen>
    );

  const jobs = state.data?.jobs ?? [];
  const available = state.data?.available ?? [];
  const dashboard = state.data?.dashboard;
  const accepting = (state.data?.availabilityStatus ?? 'AVAILABLE') === 'AVAILABLE';

  const pendingAssigned = jobs.filter((j) => j.assignmentStatus === 'PENDING_ACCEPTANCE');
  // Dedupe: available open jobs + admin pending
  const requestIds = new Set(pendingAssigned.map((j) => j._id));
  const openOffers = available.filter((j) => !requestIds.has(j._id));
  const requests = [...openOffers, ...pendingAssigned];

  const inProgress = jobs.filter(
    (j) => j.status === 'IN_PROGRESS' || j.status === 'EN_ROUTE',
  );
  const upcoming = jobs.filter(
    (j) => j.status === 'ASSIGNED' && j.assignmentStatus === 'ACCEPTED',
  );
  const isEmpty = jobs.length === 0 && available.length === 0;

  return (
    <Screen scroll refreshing={state.refreshing} onRefresh={state.refresh}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>TODAY'S JOBS</Text>
          <Text style={styles.date}>{formatDate(new Date())}</Text>
        </View>
        <Wordmark size={20} align="left" />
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
          disabled={toggling}
          onValueChange={onToggleAvailability}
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
          message="New jobs in your pincode will appear here. Pull down to refresh."
        />
      ) : (
        <Text style={styles.noUpcoming}>No upcoming jobs right now.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: Fixxer.color.brand,
  },
  date: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 28,
    color: Fixxer.color.text,
    marginTop: 2,
  },
  availabilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  availLabel: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Fixxer.color.textFaint,
  },
  availValue: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 17,
    color: Fixxer.color.text,
    marginTop: 2,
  },
  earningsCard: { backgroundColor: Fixxer.color.ink, borderRadius: Fixxer.radius.xl },
  earningsLabel: {
    fontFamily: FixxerFonts.body.extrabold,
    color: '#c9c9cf',
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  earningsValue: {
    fontFamily: FixxerFonts.headline.bold,
    color: '#fff',
    fontSize: 36,
    marginTop: 4,
  },
  earningsMeta: {
    fontFamily: FixxerFonts.body.semibold,
    color: '#c9c9cf',
    fontSize: 13,
    marginTop: 4,
  },
  noUpcoming: {
    fontFamily: FixxerFonts.body.regular,
    color: Fixxer.color.textFaint,
    fontSize: 14,
    paddingVertical: 8,
  },
});
