import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';

import { Button, ErrorView, LoadingView, SectionHeader, TextField } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { ApiError } from '@/lib/api/client';
import * as jobsApi from '@/lib/api/jobs';
import { pickImage } from '@/lib/media';
import { inr } from '@/lib/format';
import type { JobDetail } from '@/lib/api/types';

export default function DiagnosisScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useAsync<JobDetail>(() => jobsApi.getJob(id), [id]);

  const [labour, setLabour] = useState('');
  const [parts, setParts] = useState('');
  const [remarks, setRemarks] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = (Number(labour) || 0) + (Number(parts) || 0);
  const job = state.data;

  async function addPhoto() {
    const uri = await pickImage();
    if (uri) setImages((prev) => [...prev, uri]);
  }

  async function saveDiagnosis() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await jobsApi.submitCompletion(id, {
        labourCharge: Number(labour) || 0,
        partsCharge: Number(parts) || 0,
        remarks: remarks.trim(),
        images,
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save diagnosis.');
    } finally {
      setBusy(false);
    }
  }

  async function sendOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await jobsApi.generateCompletionOtp(id);
      setOtpSent(true);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError(null);
    try {
      await jobsApi.verifyCompletionOtp(id, otp);
      router.replace(`/job/${id}/payment` as Href);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function signInstead() {
    setBusy(true);
    setError(null);
    try {
      const uri = await pickImage();
      if (!uri) return;
      await jobsApi.submitSignature(id, uri);
      await jobsApi.updateStatus(id, 'COMPLETED');
      router.replace(`/job/${id}/payment` as Href);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not capture signature.');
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
    <Screen scroll>
      <Text style={styles.title}>Diagnosis & Execution</Text>
      <Text style={styles.lead}>
        Document the condition, verify necessary components, and submit costs for
        client approval prior to execution.
      </Text>

      <SectionHeader title="Site Visuals" icon="camera.fill" iconFallback="📷" />
      <View style={styles.photoGrid}>
        {images.map((uri, i) => (
          <Image key={i} source={{ uri }} style={styles.photo} contentFit="cover" />
        ))}
        <Pressable style={styles.addPhoto} onPress={addPhoto}>
          <Text style={styles.addPhotoText}>＋</Text>
          <Text style={styles.addPhotoLabel}>Add Photo</Text>
        </Pressable>
      </View>

      <SectionHeader title="Technical Findings" icon="doc.text.fill" iconFallback="📝" />
      <Card>
        <TextInput
          style={styles.textarea}
          value={remarks}
          onChangeText={setRemarks}
          placeholder="Describe the diagnosis, root cause and work performed…"
          placeholderTextColor={Fixxer.color.textFaint}
          multiline
        />
      </Card>

      <SectionHeader title="Component Log" icon="indianrupeesign.circle" iconFallback="₹" />
      <View style={styles.charges}>
        <TextField
          label="Labour (₹)"
          value={labour}
          onChangeText={(t) => setLabour(t.replace(/[^0-9.]/g, ''))}
          keyboardType="decimal-pad"
          placeholder="0"
          containerStyle={styles.flex1}
        />
        <TextField
          label="Parts (₹)"
          value={parts}
          onChangeText={(t) => setParts(t.replace(/[^0-9.]/g, ''))}
          keyboardType="decimal-pad"
          placeholder="0"
          containerStyle={styles.flex1}
        />
      </View>

      <Card style={styles.totalCard}>
        <Text style={styles.totalLabel}>TOTAL</Text>
        <Text style={styles.totalValue}>{inr(total)}</Text>
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!saved ? (
        <Button label="Save Diagnosis" onPress={saveDiagnosis} loading={busy} />
      ) : (
        <>
          <SectionHeader title="Confirm Completion" icon="checkmark.seal.fill" iconFallback="✅" />
          {!otpSent ? (
            <Button label="Send Completion OTP to Client" onPress={sendOtp} loading={busy} />
          ) : (
            <Card style={styles.otpCard}>
              {devOtp ? <Text style={styles.devHint}>Dev OTP: {devOtp}</Text> : null}
              <TextField
                label="Completion OTP"
                value={otp}
                onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                placeholder="6-digit code"
              />
              <Button
                label="Verify & Complete"
                onPress={verify}
                loading={busy}
                disabled={otp.length !== 6}
              />
            </Card>
          )}
          <Button label="Customer Signature Instead" variant="ghost" onPress={signInstead} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 26,
    color: Fixxer.color.text,
  },
  lead: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Fixxer.color.textMuted,
  },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photo: { width: 88, height: 88, borderRadius: Fixxer.radius.md },
  addPhoto: {
    width: 88,
    height: 88,
    borderRadius: Fixxer.radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Fixxer.color.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoText: { fontSize: 26, color: Fixxer.color.textFaint, lineHeight: 28 },
  addPhotoLabel: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 11,
    color: Fixxer.color.textFaint,
  },
  textarea: {
    minHeight: 96,
    fontFamily: FixxerFonts.body.regular,
    fontSize: 15,
    color: Fixxer.color.text,
    textAlignVertical: 'top',
  },
  charges: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
  totalCard: {
    backgroundColor: Fixxer.color.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Fixxer.radius.xl,
  },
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
    fontSize: 26,
  },
  otpCard: { gap: 12 },
  devHint: {
    fontFamily: FixxerFonts.body.bold,
    color: Fixxer.color.info,
    fontSize: 13,
  },
  error: {
    fontFamily: FixxerFonts.body.semibold,
    color: Fixxer.color.danger,
  },
});
