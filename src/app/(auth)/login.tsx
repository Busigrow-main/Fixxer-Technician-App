import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import { Button, TextField, Wordmark } from '@/components/ui';
import { Card } from '@/components/ui/card';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { ApiError } from '@/lib/api/client';

const PHONE_LENGTH = 10;

export default function LoginScreen() {
  const router = useRouter();
  const { sendOtp } = useAuth();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const digits = phone.replace(/\D/g, '');
  const valid = digits.length === PHONE_LENGTH;

  async function handleSend() {
    if (!valid || loading) return;
    setLoading(true);
    setError(null);
    try {
      const { devOtp } = await sendOtp(digits);
      router.push({
        pathname: '/(auth)/verify',
        params: { phone: digits, devOtp: devOtp ?? '' },
      } as Href);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send code. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.center}>
        <Card style={styles.card}>
          <Wordmark size={32} subtitle="Technician Portal" />

          <View style={styles.form}>
            <TextField
              label="Phone Number"
              prefix="+91"
              placeholder="98765 43210"
              keyboardType="number-pad"
              textContentType="telephoneNumber"
              maxLength={12}
              value={phone}
              onChangeText={(t) => {
                setError(null);
                setPhone(t);
              }}
              error={error ?? undefined}
              returnKeyType="done"
              onSubmitEditing={handleSend}
            />

            <Button
              label="Send Code"
              icon="arrow.right"
              iconFallback="→"
              onPress={handleSend}
              loading={loading}
              disabled={!valid}
            />
          </View>

          <Text style={styles.footer}>Authorized Personnel Only</Text>
        </Card>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Fixxer.color.background },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: Fixxer.layout.screenPadding },
  card: { padding: Fixxer.space.xxl, gap: Fixxer.space.xxl, borderRadius: Fixxer.radius.xl },
  form: { gap: Fixxer.space.lg },
  footer: {
    fontFamily: FixxerFonts.body.medium,
    textAlign: 'center',
    color: Fixxer.color.textFaint,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
});
