import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { Fixxer } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { ApiError } from '@/lib/api/client';
import * as onboardingApi from '@/lib/api/onboarding';
import * as verificationApi from '@/lib/api/verification';
import { pickImage } from '@/lib/media';
import { JOINING_FEE } from '@/constants/config';

const B = Fixxer.bauhaus;

const DOC_TYPES: { value: verificationApi.DocumentType; label: string }[] = [
  { value: 'AADHAAR', label: 'Aadhaar' },
  { value: 'PAN', label: 'PAN' },
  { value: 'DRIVING_LICENSE', label: 'Driving License' },
];

export default function VerificationScreen() {
  const { onboarding, refreshOnboarding, signOut } = useAuth();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [docType, setDocType] = useState<verificationApi.DocumentType>('AADHAAR');
  const [docUploaded, setDocUploaded] = useState(false);

  const feePaid = !!onboarding?.joiningFeePaid;
  const idVerified = !!onboarding?.idVerified;
  const vStatus = onboarding?.verificationStatus ?? 'NOT_REQUESTED';
  const underReview = docUploaded || vStatus === 'PENDING' || vStatus === 'REQUESTED';

  useEffect(() => {
    void refreshOnboarding();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function payFee() {
    setBusy(true);
    setError(null);
    try {
      const order = await onboardingApi.createJoiningFeeOrder();
      // Dev-only: self-confirm via the webhook since no gateway callback exists.
      await onboardingApi.confirmPaymentMock(String(order.orderId));
      await refreshOnboarding();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Payment could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  async function uploadId() {
    setError(null);
    const uri = await pickImage();
    if (!uri) return;
    setBusy(true);
    try {
      await verificationApi.uploadDocument(docType, uri);
      setDocUploaded(true);
      await refreshOnboarding();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.brand}>FIXXER</Text>
        <View style={styles.stepBadge}>
          <Text style={styles.stepText}>STEP 3 OF 3</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>GET{'\n'}VERIFIED</Text>
        <Text style={styles.lead}>
          Pay the one-time joining fee and verify your identity. Our team reviews
          your documents before activating your account.
        </Text>

        <Stepper feePaid={feePaid} underReview={underReview} idVerified={idVerified} />

        {/* Step 1 — Joining fee */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Joining Fee</Text>
            <Text style={styles.amount}>₹{JOINING_FEE.toLocaleString('en-IN')}</Text>
          </View>
          <Text style={styles.cardBody}>
            One-time refundable security deposit that unlocks job assignments.
          </Text>
          {feePaid ? (
            <View style={styles.paidPill}>
              <Text style={styles.paidText}>✓ PAID</Text>
            </View>
          ) : (
            <Button label={`Pay ₹${JOINING_FEE.toLocaleString('en-IN')}`} onPress={payFee} loading={busy} style={styles.blk} />
          )}
        </View>

        {/* Step 2 — ID verification */}
        {feePaid && !idVerified ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Identity Document</Text>
            <Text style={styles.cardBody}>Upload a clear photo of your government ID.</Text>
            <View style={styles.docRow}>
              {DOC_TYPES.map((d) => (
                <Pressable
                  key={d.value}
                  onPress={() => setDocType(d.value)}
                  style={[styles.docChip, docType === d.value && styles.docChipActive]}>
                  <Text
                    style={[styles.docChipText, docType === d.value && styles.docChipTextActive]}>
                    {d.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Button
              label={docUploaded ? 'Uploaded ✓' : 'Upload Document'}
              onPress={uploadId}
              loading={busy}
              disabled={docUploaded}
              style={styles.blk}
            />
          </View>
        ) : null}

        {/* Waiting / approved */}
        {underReview && !idVerified ? (
          <View style={[styles.card, styles.reviewCard]}>
            <ActivityIndicator color={B.ink} />
            <Text style={styles.reviewTitle}>Under Review</Text>
            <Text style={styles.cardBody}>
              Your documents are being verified. This usually takes a few hours. You
              will be activated automatically once approved.
            </Text>
            <Button label="Check Status" variant="outline" onPress={() => refreshOnboarding()} />
          </View>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable onPress={signOut} style={styles.signout} hitSlop={8}>
          <Text style={styles.signoutText}>Sign out</Text>
        </Pressable>
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Stepper({
  feePaid,
  underReview,
  idVerified,
}: {
  feePaid: boolean;
  underReview: boolean;
  idVerified: boolean;
}) {
  const steps = [
    { label: 'Fee', done: feePaid },
    { label: 'ID', done: underReview || idVerified },
    { label: 'Active', done: idVerified },
  ];
  return (
    <View style={styles.stepper}>
      {steps.map((s, i) => (
        <View key={s.label} style={styles.stepperItem}>
          <View style={[styles.stepDot, s.done && styles.stepDotDone]}>
            <Text style={[styles.stepDotText, s.done && styles.stepDotTextDone]}>
              {s.done ? '✓' : i + 1}
            </Text>
          </View>
          <Text style={styles.stepLabel}>{s.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: B.paper },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  brand: { fontSize: 20, fontWeight: '900', letterSpacing: 1, color: B.ink },
  stepBadge: { backgroundColor: B.yellow, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4 },
  stepText: { fontSize: 11, fontWeight: '800', color: B.ink, letterSpacing: 0.5 },
  content: { paddingHorizontal: 20, paddingBottom: 20, gap: 16 },
  title: { fontSize: 34, fontWeight: '900', color: B.ink, letterSpacing: -0.5, lineHeight: 38 },
  lead: { fontSize: 15, lineHeight: 22, color: B.textMuted },
  stepper: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
  stepperItem: { alignItems: 'center', gap: 6 },
  stepDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: B.ink,
    backgroundColor: B.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: { backgroundColor: B.yellow },
  stepDotText: { fontWeight: '900', color: B.ink },
  stepDotTextDone: { color: B.ink },
  stepLabel: { fontSize: 12, fontWeight: '700', color: B.ink },
  card: {
    borderWidth: 2,
    borderColor: B.ink,
    borderRadius: 4,
    backgroundColor: B.surface,
    padding: 16,
    gap: 10,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 18, fontWeight: '900', color: B.ink },
  amount: { fontSize: 20, fontWeight: '900', color: B.ink },
  cardBody: { fontSize: 14, lineHeight: 20, color: B.textMuted },
  blk: { backgroundColor: B.ink },
  paidPill: { alignSelf: 'flex-start', backgroundColor: '#e3fcef', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  paidText: { color: '#1d8127', fontWeight: '900', fontSize: 12, letterSpacing: 0.5 },
  docRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  docChip: {
    borderWidth: 2,
    borderColor: B.ink,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: B.surface,
  },
  docChipActive: { backgroundColor: B.yellow },
  docChipText: { fontWeight: '700', color: B.ink, fontSize: 13 },
  docChipTextActive: { fontWeight: '900' },
  reviewCard: { alignItems: 'center', gap: 12, backgroundColor: B.blueBg },
  reviewTitle: { fontSize: 18, fontWeight: '900', color: B.ink },
  error: { color: '#cc0000', fontWeight: '700', fontSize: 14 },
  signout: { alignSelf: 'center', marginTop: 8 },
  signoutText: { color: B.textMuted, fontWeight: '700', fontSize: 14, textDecorationLine: 'underline' },
});
