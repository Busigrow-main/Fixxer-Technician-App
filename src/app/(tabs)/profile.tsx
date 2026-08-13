import { useState } from 'react';
import { Image } from 'expo-image';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, ErrorView, LoadingView, SectionHeader, StatusChip, TextField } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { categoryLabel } from '@/constants/catalog';
import { useAuth } from '@/context/auth-context';
import { useAsync } from '@/hooks/use-async';
import { ApiError } from '@/lib/api/client';
import * as profileApi from '@/lib/api/profile';
import type { TechnicianProfile } from '@/lib/api/types';

export default function ProfileScreen() {
  const { signOut } = useAuth();
  const state = useAsync<TechnicianProfile>(() => profileApi.getProfile());

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', upiId: '', accountNumber: '', ifsc: '' });
  const [error, setError] = useState<string | null>(null);

  function startEdit(p: TechnicianProfile) {
    setForm({
      name: p.name ?? '',
      upiId: p.upiId ?? '',
      accountNumber: p.bankDetails?.accountNumber ?? '',
      ifsc: p.bankDetails?.ifsc ?? '',
    });
    setError(null);
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const updated = await profileApi.updateProfile({
        name: form.name.trim(),
        upiId: form.upiId.trim() || undefined,
        bankDetails: {
          accountNumber: form.accountNumber.trim() || undefined,
          ifsc: form.ifsc.trim() || undefined,
        },
      });
      state.setData(updated);
      setEditing(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  }

  function confirmSignOut() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);
  }

  if (state.loading && !state.data) return <Screen><LoadingView /></Screen>;
  if (state.error && !state.data)
    return (
      <Screen>
        <ErrorView message={state.error} onRetry={state.reload} />
      </Screen>
    );

  const p = state.data!;

  return (
    <Screen scroll refreshing={state.refreshing} onRefresh={state.refresh}>
      <View style={styles.hero}>
        <View style={styles.avatar}>
          {p.profilePhotoUrl ? (
            <Image source={{ uri: p.profilePhotoUrl }} style={styles.avatarImg} contentFit="cover" />
          ) : (
            <Text style={styles.avatarInitial}>{(p.name?.[0] ?? 'F').toUpperCase()}</Text>
          )}
        </View>
        <Text style={styles.name}>{p.name}</Text>
        <Text style={styles.phone}>+91 {p.phone}</Text>
        <View style={styles.badges}>
          <StatusChip status={p.verificationStatus} />
          <StatusChip
            tone={p.availabilityStatus === 'AVAILABLE' ? 'success' : 'neutral'}
            label={p.availabilityStatus}
          />
        </View>
      </View>

      <View style={styles.statsRow}>
        <Stat label="Jobs Done" value={String(p.totalCompletedJobs ?? 0)} />
        <Stat label="Rating" value={(p.averageRating ?? 0).toFixed(1)} />
        <Stat label="Experience" value={`${p.experienceYears ?? 0}y`} />
      </View>

      <SectionHeader title="Trades" icon="wrench.and.screwdriver.fill" iconFallback="🔧" />
      <Card>
        <View style={styles.chips}>
          {p.serviceCategories?.length ? (
            p.serviceCategories.map((c) => (
              <View key={c} style={styles.chip}>
                <Text style={styles.chipText}>{categoryLabel(c)}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.muted}>No trades selected</Text>
          )}
        </View>
      </Card>

      <SectionHeader
        title="Payout Details"
        icon="creditcard.fill"
        iconFallback="💳"
        right={
          !editing ? (
            <Pressable onPress={() => startEdit(p)} hitSlop={8}>
              <Text style={styles.edit}>Edit</Text>
            </Pressable>
          ) : null
        }
      />
      {editing ? (
        <Card style={styles.form}>
          <TextField label="Full Name" value={form.name} onChangeText={(t) => setForm((f) => ({ ...f, name: t }))} />
          <TextField
            label="UPI ID"
            value={form.upiId}
            autoCapitalize="none"
            placeholder="name@bank"
            onChangeText={(t) => setForm((f) => ({ ...f, upiId: t }))}
          />
          <TextField
            label="Bank Account Number"
            value={form.accountNumber}
            keyboardType="number-pad"
            onChangeText={(t) => setForm((f) => ({ ...f, accountNumber: t }))}
          />
          <TextField
            label="IFSC"
            value={form.ifsc}
            autoCapitalize="characters"
            onChangeText={(t) => setForm((f) => ({ ...f, ifsc: t }))}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.formActions}>
            <Button label="Cancel" variant="outline" onPress={() => setEditing(false)} style={styles.flex1} />
            <Button label="Save" onPress={save} loading={saving} style={styles.flex1} />
          </View>
        </Card>
      ) : (
        <Card style={styles.info}>
          <InfoRow label="UPI ID" value={p.upiId || 'Not set'} />
          <InfoRow label="Bank A/C" value={p.bankDetails?.accountNumber || 'Not set'} />
          <InfoRow label="IFSC" value={p.bankDetails?.ifsc || 'Not set'} />
          <InfoRow label="City" value={p.city || '—'} />
          <InfoRow label="Pincode" value={p.pincode || '—'} />
        </Card>
      )}

      <Button label="Sign Out" variant="danger" onPress={confirmSignOut} style={styles.signout} />
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: Fixxer.color.brandTint,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Fixxer.color.brand,
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarInitial: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 34,
    color: Fixxer.color.brand,
  },
  name: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 22,
    color: Fixxer.color.text,
  },
  phone: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 15,
    color: Fixxer.color.textMuted,
  },
  badges: { flexDirection: 'row', gap: 8, marginTop: 4 },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 22,
    color: Fixxer.color.text,
  },
  statLabel: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 12,
    color: Fixxer.color.textFaint,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: Fixxer.color.surfaceSunken,
    borderRadius: Fixxer.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 13,
    color: Fixxer.color.textMuted,
  },
  muted: {
    fontFamily: FixxerFonts.body.regular,
    color: Fixxer.color.textFaint,
  },
  edit: {
    fontFamily: FixxerFonts.body.bold,
    color: Fixxer.color.brand,
    fontSize: 14,
  },
  form: { gap: 12 },
  formActions: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
  info: { gap: 0 },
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
    maxWidth: '60%',
  },
  error: {
    fontFamily: FixxerFonts.body.semibold,
    color: Fixxer.color.danger,
  },
  signout: { marginTop: 8 },
});
