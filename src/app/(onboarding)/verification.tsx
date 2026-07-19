import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Wordmark } from '@/components/ui';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { ApiError } from '@/lib/api/client';
import * as onboardingApi from '@/lib/api/onboarding';
import * as verificationApi from '@/lib/api/verification';
import { pickImage } from '@/lib/media';
import { JOINING_FEE } from '@/constants/config';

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
        <Wordmark size={22} align="left" />
        <View style={styles.stepBadge}>
          <Text style={styles.stepText}>STEP 3 OF 3</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>
          Get{'\n'}
          <Text style={styles.titleAccent}>verified</Text>
        </Text>
        <Text style={styles.lead}>
          Pay the one-time joining fee and verify your identity. Our team reviews
          your documents before activating your account.
        </Text>
        <View style={styles.underline} />

        <Stepper feePaid={feePaid} underReview={underReview} idVerified={idVerified} />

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
            <Button
              label={`Pay ₹${JOINING_FEE.toLocaleString('en-IN')}`}
              onPress={payFee}
              loading={busy}
            />
          )}
        </View>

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
            />
          </View>
        ) : null}

        {underReview && !idVerified ? (
          <View style={[styles.card, styles.reviewCard]}>
            <ActivityIndicator color={Fixxer.color.brand} />
            <Text style={styles.reviewTitle}>Under Review</Text>
            <Text style={[styles.cardBody, styles.reviewBody]}>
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
  root: { flex: 1, backgroundColor: Fixxer.color.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Fixxer.layout.screenPadding,
    paddingVertical: 12,
  },
  stepBadge: {
    backgroundColor: Fixxer.color.brandTint,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Fixxer.radius.pill,
  },
  stepText: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 10,
    color: Fixxer.color.brand,
    letterSpacing: 1,
  },
  content: {
    paddingHorizontal: Fixxer.layout.screenPadding,
    paddingBottom: 20,
    gap: 16,
  },
  title: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 34,
    color: Fixxer.color.text,
    letterSpacing: -0.6,
    lineHeight: 40,
  },
  titleAccent: {
    fontFamily: FixxerFonts.headline.boldItalic,
    color: Fixxer.color.brand,
  },
  underline: {
    width: 48,
    height: 3,
    borderRadius: Fixxer.radius.pill,
    backgroundColor: Fixxer.color.brand,
    marginTop: -8,
  },
  lead: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 15,
    lineHeight: 22,
    color: Fixxer.color.textMuted,
  },
  stepper: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
  stepperItem: { alignItems: 'center', gap: 6 },
  stepDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Fixxer.color.borderStrong,
    backgroundColor: Fixxer.color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotDone: {
    backgroundColor: Fixxer.color.brand,
    borderColor: Fixxer.color.brand,
  },
  stepDotText: {
    fontFamily: FixxerFonts.body.extrabold,
    color: Fixxer.color.text,
  },
  stepDotTextDone: { color: Fixxer.color.onBrand },
  stepLabel: {
    fontFamily: FixxerFonts.body.bold,
    fontSize: 12,
    color: Fixxer.color.textMuted,
  },
  card: {
    borderWidth: 1,
    borderColor: Fixxer.color.border,
    borderRadius: Fixxer.radius.xl,
    backgroundColor: Fixxer.color.surface,
    padding: 16,
    gap: 10,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 18,
    color: Fixxer.color.text,
  },
  amount: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 20,
    color: Fixxer.color.brand,
  },
  cardBody: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Fixxer.color.textMuted,
  },
  paidPill: {
    alignSelf: 'flex-start',
    backgroundColor: Fixxer.color.successBg,
    borderRadius: Fixxer.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  paidText: {
    fontFamily: FixxerFonts.body.extrabold,
    color: Fixxer.color.success,
    fontSize: 12,
    letterSpacing: 0.5,
  },
  docRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  docChip: {
    borderWidth: 1.5,
    borderColor: Fixxer.color.borderStrong,
    borderRadius: Fixxer.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Fixxer.color.surface,
  },
  docChipActive: {
    backgroundColor: Fixxer.color.brandTint,
    borderColor: Fixxer.color.brand,
  },
  docChipText: {
    fontFamily: FixxerFonts.body.bold,
    color: Fixxer.color.text,
    fontSize: 13,
  },
  docChipTextActive: {
    fontFamily: FixxerFonts.body.extrabold,
    color: Fixxer.color.brand,
  },
  reviewCard: {
    alignItems: 'center',
    gap: 12,
    backgroundColor: Fixxer.color.brandTint,
    borderColor: Fixxer.color.brand,
  },
  reviewTitle: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 18,
    color: Fixxer.color.text,
  },
  reviewBody: { textAlign: 'center' },
  error: {
    fontFamily: FixxerFonts.body.bold,
    color: Fixxer.color.danger,
    fontSize: 14,
  },
  signout: { alignSelf: 'center', marginTop: 8 },
  signoutText: {
    fontFamily: FixxerFonts.body.bold,
    color: Fixxer.color.textMuted,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});
