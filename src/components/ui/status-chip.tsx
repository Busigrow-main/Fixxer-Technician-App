import { StyleSheet, Text, View } from 'react-native';

import { Fixxer, FixxerFonts } from '@/constants/theme';

type Tone = 'success' | 'warning' | 'info' | 'danger' | 'neutral' | 'brand';

const TONES: Record<Tone, { bg: string; fg: string }> = {
  success: { bg: Fixxer.color.successBg, fg: Fixxer.color.success },
  warning: { bg: Fixxer.color.warningBg, fg: Fixxer.color.onSecondaryContainer },
  info: { bg: Fixxer.color.infoBg, fg: Fixxer.color.info },
  danger: { bg: Fixxer.color.dangerBg, fg: Fixxer.color.danger },
  brand: { bg: Fixxer.color.brandTint, fg: Fixxer.color.brand },
  neutral: { bg: Fixxer.color.surfaceSunken, fg: Fixxer.color.textMuted },
};

/** Maps a backend job/verification status to a chip tone + label. */
const STATUS_MAP: Record<string, { tone: Tone; label: string }> = {
  OPEN: { tone: 'brand', label: 'Open' },
  ASSIGNED: { tone: 'info', label: 'Assigned' },
  PENDING_ACCEPTANCE: { tone: 'warning', label: 'New Request' },
  EN_ROUTE: { tone: 'info', label: 'En Route' },
  IN_PROGRESS: { tone: 'brand', label: 'In Progress' },
  COMPLETED: { tone: 'success', label: 'Completed' },
  PAYMENT_COLLECTED: { tone: 'success', label: 'Paid' },
  CANCELLED: { tone: 'danger', label: 'Cancelled' },
  CONFIRMED: { tone: 'neutral', label: 'Confirmed' },
  PENDING: { tone: 'warning', label: 'Pending' },
  // verification
  NOT_REQUESTED: { tone: 'neutral', label: 'Not Started' },
  REQUESTED: { tone: 'warning', label: 'Requested' },
  VERIFIED: { tone: 'success', label: 'Verified' },
  REJECTED: { tone: 'danger', label: 'Rejected' },
};

interface StatusChipProps {
  status?: string;
  label?: string;
  tone?: Tone;
}

export function StatusChip({ status, label, tone }: StatusChipProps) {
  const mapped = status ? STATUS_MAP[status] : undefined;
  const finalTone = tone ?? mapped?.tone ?? 'neutral';
  const finalLabel = label ?? mapped?.label ?? status ?? '';
  const palette = TONES[finalTone];

  return (
    <View style={[styles.chip, { backgroundColor: palette.bg }]}>
      <Text style={[styles.text, { color: palette.fg }]} numberOfLines={1}>
        {finalLabel.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderRadius: Fixxer.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  text: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
});
