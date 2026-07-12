import { useState } from 'react';
import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { Fixxer } from '@/constants/theme';
import { SERVICE_CATEGORIES } from '@/constants/catalog';
import { useAuth } from '@/context/auth-context';
import { ApiError } from '@/lib/api/client';
import * as onboardingApi from '@/lib/api/onboarding';
import { pickImage } from '@/lib/media';

const B = Fixxer.bauhaus;

export default function ProfileSetupScreen() {
  const router = useRouter();
  const { user, refreshOnboarding } = useAuth();

  const [name, setName] = useState(user?.fullName ?? '');
  const [pincode, setPincode] = useState('');
  const [experience, setExperience] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [pincodeCity, setPincodeCity] = useState<string | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = name.trim().length > 1 && pincode.length === 6 && selected.length > 0;

  function toggle(slug: string) {
    setSelected((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  }

  async function verifyPincode(value: string) {
    setPincodeCity(null);
    if (value.length !== 6) return;
    setCheckingPin(true);
    try {
      const res = await onboardingApi.checkPincode(value);
      setPincodeCity(res.allowed ? (res.city ?? 'Serviceable') : null);
      if (!res.allowed) setError('We are not live in this pincode yet.');
      else setError(null);
    } catch {
      // Non-blocking; server re-validates on submit.
    } finally {
      setCheckingPin(false);
    }
  }

  async function handlePhoto() {
    const uri = await pickImage();
    if (uri) setPhoto(uri);
  }

  async function handleSubmit() {
    if (!canSubmit || loading) return;
    setLoading(true);
    setError(null);
    try {
      await onboardingApi.saveProfile({
        name: name.trim(),
        pincode,
        experience: experience ? Number(experience) : undefined,
        categories: selected,
      });
      await onboardingApi.setServiceCategories(selected);
      if (photo) {
        try {
          await import('@/lib/api/profile').then((m) => m.setProfilePicture(photo));
        } catch {
          // Photo is best-effort until a real upload endpoint exists.
        }
      }
      await refreshOnboarding();
      router.push('/(onboarding)/permissions' as Href);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your profile.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.brand}>FIXXER</Text>
        <View style={styles.stepBadge}>
          <Text style={styles.stepText}>STEP 1 OF 3</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>SETUP{'\n'}YOUR PROFILE</Text>
        <Text style={styles.lead}>
          Define your expertise and verify your identity to start receiving
          high-paying repair jobs in your area.
        </Text>

        <View style={styles.block}>
          <Text style={styles.blockLabel}>Profile Photo</Text>
          <View style={styles.photoRow}>
            <View style={styles.photoWrap}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" />
              ) : (
                <Text style={styles.photoPlaceholder}>👤</Text>
              )}
            </View>
            <Pressable style={styles.chooseBtn} onPress={handlePhoto}>
              <Text style={styles.chooseText}>{photo ? 'CHANGE FILE' : 'CHOOSE FILE'}</Text>
            </Pressable>
          </View>
        </View>

        <Field label="Full Name" value={name} onChangeText={setName} placeholder="Ravi Kumar" />

        <View style={styles.field}>
          <Text style={styles.blockLabel}>Service Pincode</Text>
          <TextInput
            style={styles.input}
            value={pincode}
            onChangeText={(t) => {
              const v = t.replace(/\D/g, '').slice(0, 6);
              setPincode(v);
              void verifyPincode(v);
            }}
            keyboardType="number-pad"
            placeholder="400001"
            placeholderTextColor="#9a958c"
          />
          {checkingPin ? (
            <Text style={styles.pinHint}>Checking availability…</Text>
          ) : pincodeCity ? (
            <Text style={[styles.pinHint, styles.pinOk]}>✓ Serviceable · {pincodeCity}</Text>
          ) : null}
        </View>

        <Field
          label="Years of Experience"
          value={experience}
          onChangeText={(t) => setExperience(t.replace(/\D/g, '').slice(0, 2))}
          placeholder="5"
          keyboardType="number-pad"
        />

        <Text style={[styles.blockLabel, styles.tradeHeading]}>Select Your Trade</Text>
        <Text style={styles.tradeSub}>Choose the appliances you are certified to service.</Text>
        <View style={styles.trades}>
          {SERVICE_CATEGORIES.map((cat) => {
            const active = selected.includes(cat.slug);
            return (
              <Pressable
                key={cat.slug}
                onPress={() => toggle(cat.slug)}
                style={[styles.trade, active && styles.tradeActive]}>
                <Text style={styles.tradeEmoji}>{cat.emoji}</Text>
                <Text style={[styles.tradeLabel, active && styles.tradeLabelActive]}>
                  {cat.label}
                </Text>
                <View style={[styles.check, active && styles.checkActive]}>
                  {active ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button
          label="Continue"
          onPress={handleSubmit}
          loading={loading}
          disabled={!canSubmit}
          style={styles.cta}
        />
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  ...props
}: { label: string } & React.ComponentProps<typeof TextInput>) {
  return (
    <View style={styles.field}>
      <Text style={styles.blockLabel}>{label}</Text>
      <TextInput style={styles.input} placeholderTextColor="#9a958c" {...props} />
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
  block: { gap: 8 },
  blockLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: B.ink,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderWidth: 2,
    borderColor: B.ink,
    backgroundColor: B.surface,
    padding: 14,
    borderRadius: 4,
  },
  photoWrap: {
    width: 60,
    height: 60,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: B.ink,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: B.paperAlt,
  },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: { fontSize: 26 },
  chooseBtn: { backgroundColor: B.ink, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 4 },
  chooseText: { color: '#fff', fontWeight: '800', fontSize: 12, letterSpacing: 0.5 },
  field: { gap: 8 },
  input: {
    borderWidth: 2,
    borderColor: B.ink,
    borderRadius: 4,
    backgroundColor: B.surface,
    paddingHorizontal: 14,
    minHeight: 52,
    fontSize: 16,
    fontWeight: '600',
    color: B.ink,
  },
  pinHint: { fontSize: 13, color: B.textMuted, fontWeight: '600' },
  pinOk: { color: '#1d8127' },
  tradeHeading: { marginTop: 8, fontSize: 14 },
  tradeSub: { fontSize: 13, color: B.textMuted, marginTop: -8 },
  trades: { gap: 10 },
  trade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: B.ink,
    borderRadius: 4,
    backgroundColor: B.surface,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  tradeActive: { backgroundColor: B.yellow },
  tradeEmoji: { fontSize: 20 },
  tradeLabel: { flex: 1, fontSize: 15, fontWeight: '700', color: B.ink },
  tradeLabelActive: { fontWeight: '900' },
  check: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: B.ink,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkActive: { backgroundColor: B.ink },
  checkMark: { color: B.yellow, fontWeight: '900', fontSize: 13 },
  error: { color: '#cc0000', fontWeight: '700', fontSize: 14 },
  cta: { marginTop: 8, backgroundColor: B.ink },
});
