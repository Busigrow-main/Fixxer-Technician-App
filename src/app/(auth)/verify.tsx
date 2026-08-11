import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button, Wordmark } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { ApiError } from '@/lib/api/client';

const OTP_LENGTH = 6;

export default function VerifyScreen() {
  const router = useRouter();
  const { verifyOtp, sendOtp } = useAuth();
  const params = useLocalSearchParams<{ phone: string; devOtp?: string }>();
  const phone = params.phone ?? '';

  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState(params.devOtp ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  const valid = otp.length === OTP_LENGTH;

  async function handleVerify() {
    if (!valid || loading) return;
    setLoading(true);
    setError(null);
    try {
      await verifyOtp(phone, otp);
      // The root RouteGuard redirects to onboarding or tabs automatically.
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Verification failed. Try again.');
      setOtp('');
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError(null);
    setOtp('');
    try {
      const res = await sendOtp(phone);
      if (res.devOtp) setDevOtp(res.devOtp);
    } catch {
      setError('Could not resend the code.');
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.center}>
        <Card style={styles.card}>
          <Wordmark size={30} subtitle="Verify Your Number" />

          <Text style={styles.sub}>
            Enter the 6-digit code sent to{'\n'}
            <Text style={styles.phone}>+91 {phone}</Text>
          </Text>

          <Pressable style={styles.otpRow} onPress={() => inputRef.current?.focus()}>
            {Array.from({ length: OTP_LENGTH }).map((_, i) => (
              <View
                key={i}
                style={[styles.otpCell, otp.length === i && styles.otpCellActive]}>
                <Text style={styles.otpDigit}>{otp[i] ?? ''}</Text>
              </View>
            ))}
          </Pressable>

          <TextInput
            ref={inputRef}
            style={styles.hiddenInput}
            value={otp}
            onChangeText={(t) => {
              setError(null);
              setOtp(t.replace(/\D/g, '').slice(0, OTP_LENGTH));
            }}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoFocus
            maxLength={OTP_LENGTH}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {devOtp ? <Text style={styles.devHint}>Dev code: {devOtp}</Text> : null}

          <Button
            label="Verify & Continue"
            onPress={handleVerify}
            loading={loading}
            disabled={!valid}
          />

          <View style={styles.actions}>
            <Pressable onPress={handleResend} hitSlop={8}>
              <Text style={styles.link}>Resend code</Text>
            </Pressable>
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <Text style={styles.link}>Change number</Text>
            </Pressable>
          </View>
        </Card>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Fixxer.color.background },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: Fixxer.layout.screenPadding },
  card: { padding: Fixxer.space.xxl, gap: Fixxer.space.xl, borderRadius: Fixxer.radius.xl },
  sub: {
    fontFamily: FixxerFonts.body.regular,
    textAlign: 'center',
    color: Fixxer.color.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  phone: {
    fontFamily: FixxerFonts.body.extrabold,
    color: Fixxer.color.text,
  },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  otpCell: {
    flex: 1,
    height: 56,
    borderRadius: Fixxer.radius.md,
    borderWidth: 1.5,
    borderColor: Fixxer.color.borderStrong,
    backgroundColor: Fixxer.color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpCellActive: { borderColor: Fixxer.color.brand, borderWidth: 2 },
  otpDigit: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 22,
    color: Fixxer.color.text,
  },
  hiddenInput: { position: 'absolute', opacity: 0, height: 1, width: 1 },
  error: {
    fontFamily: FixxerFonts.body.semibold,
    textAlign: 'center',
    color: Fixxer.color.danger,
  },
  devHint: {
    fontFamily: FixxerFonts.body.bold,
    textAlign: 'center',
    color: Fixxer.color.info,
    fontSize: 13,
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  link: {
    fontFamily: FixxerFonts.body.bold,
    color: Fixxer.color.brand,
    fontSize: 14,
  },
});
