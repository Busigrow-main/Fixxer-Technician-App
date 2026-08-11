import { useState } from 'react';
import { Image } from 'expo-image';
import { useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Wordmark } from '@/components/ui';
import { Fixxer, FixxerFonts } from '@/constants/theme';
import { SERVICE_CATEGORIES } from '@/constants/catalog';
import { useAuth } from '@/context/auth-context';
import { ApiError } from '@/lib/api/client';
import * as onboardingApi from '@/lib/api/onboarding';
import { pickImage } from '@/lib/media';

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
        <Wordmark size={22} align="left" />
        <View style={styles.stepBadge}>
          <Text style={styles.stepText}>STEP 1 OF 3</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>
          Setup{'\n'}
          <Text style={styles.titleAccent}>your profile</Text>
        </Text>
        <Text style={styles.lead}>
          Define your expertise and verify your identity to start receiving
          high-paying repair jobs in your area.
        </Text>
        <View style={styles.underline} />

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
              <Text style={styles.chooseText}>{photo ? 'Change file' : 'Choose file'}</Text>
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
            placeholderTextColor={Fixxer.color.textFaint}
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

        <Button label="Continue" onPress={handleSubmit} loading={loading} disabled={!canSubmit} />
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
      <TextInput
        style={styles.input}
        placeholderTextColor={Fixxer.color.textFaint}
        {...props}
      />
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
  block: { gap: 8 },
  blockLabel: {
    fontFamily: FixxerFonts.body.black,
    fontSize: 10,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: Fixxer.color.textMuted,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderWidth: 1,
    borderColor: Fixxer.color.border,
    backgroundColor: Fixxer.color.surface,
    padding: 14,
    borderRadius: Fixxer.radius.xl,
  },
  photoWrap: {
    width: 60,
    height: 60,
    borderRadius: Fixxer.radius.md,
    borderWidth: 1,
    borderColor: Fixxer.color.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: Fixxer.color.surfaceMuted,
  },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: { fontSize: 26 },
  chooseBtn: {
    backgroundColor: Fixxer.color.ink,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Fixxer.radius.md,
  },
  chooseText: {
    fontFamily: FixxerFonts.body.extrabold,
    color: Fixxer.color.onInk,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  field: { gap: 8 },
  input: {
    borderWidth: 1.5,
    borderColor: Fixxer.color.borderStrong,
    borderRadius: Fixxer.radius.md,
    backgroundColor: Fixxer.color.surface,
    paddingHorizontal: 14,
    minHeight: 52,
    fontFamily: FixxerFonts.body.medium,
    fontSize: 16,
    color: Fixxer.color.text,
  },
  pinHint: {
    fontFamily: FixxerFonts.body.semibold,
    fontSize: 13,
    color: Fixxer.color.textMuted,
  },
  pinOk: { color: Fixxer.color.success },
  tradeHeading: { marginTop: 8, fontSize: 11 },
  tradeSub: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 13,
    color: Fixxer.color.textMuted,
    marginTop: -8,
  },
  trades: { gap: 10 },
  trade: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Fixxer.color.border,
    borderRadius: Fixxer.radius.xl,
    backgroundColor: Fixxer.color.surface,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  tradeActive: {
    backgroundColor: Fixxer.color.brandTint,
    borderColor: Fixxer.color.brand,
  },
  tradeEmoji: { fontSize: 20 },
  tradeLabel: {
    flex: 1,
    fontFamily: FixxerFonts.body.bold,
    fontSize: 15,
    color: Fixxer.color.text,
  },
  tradeLabelActive: {
    fontFamily: FixxerFonts.body.extrabold,
    color: Fixxer.color.brand,
  },
  check: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderColor: Fixxer.color.borderStrong,
    borderRadius: Fixxer.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkActive: {
    backgroundColor: Fixxer.color.brand,
    borderColor: Fixxer.color.brand,
  },
  checkMark: {
    color: Fixxer.color.onBrand,
    fontFamily: FixxerFonts.body.black,
    fontSize: 13,
  },
  error: {
    fontFamily: FixxerFonts.body.bold,
    color: Fixxer.color.danger,
    fontSize: 14,
  },
});
