import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Wordmark } from '@/components/ui';
import { Fixxer, FixxerFonts } from '@/constants/theme';

interface PermItem {
  key: string;
  emoji: string;
  title: string;
  body: string;
  tint: string;
}

const PERMISSIONS: PermItem[] = [
  {
    key: 'location',
    emoji: '📍',
    title: 'Location Services',
    body: 'Required to discover relevant jobs near your current location and optimize routing.',
    tint: Fixxer.color.infoBg,
  },
  {
    key: 'camera',
    emoji: '📷',
    title: 'Camera Access',
    body: 'Necessary to capture and upload verifiable proof of work upon job completion.',
    tint: Fixxer.color.secondaryContainer,
  },
  {
    key: 'notifications',
    emoji: '🔔',
    title: 'Push Notifications',
    body: 'Get instant alerts for high-priority tasks, job assignments, and critical updates.',
    tint: Fixxer.color.brandTint,
  },
];

export default function PermissionsScreen() {
  const router = useRouter();
  const [granted, setGranted] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState<string | null>(null);

  async function enable(key: string) {
    setLoading(key);
    try {
      if (key === 'camera') {
        const res = await ImagePicker.requestMediaLibraryPermissionsAsync();
        setGranted((p) => ({ ...p, camera: res.granted }));
      } else {
        setGranted((p) => ({ ...p, [key]: true }));
      }
    } finally {
      setLoading(null);
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Wordmark size={22} align="left" />
        <View style={styles.stepBadge}>
          <Text style={styles.stepText}>STEP 2 OF 3</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>
          Enable{'\n'}
          <Text style={styles.titleAccent}>access</Text>
        </Text>
        <Text style={styles.lead}>
          To connect you with local opportunities and provide a seamless workflow,
          Fixxer requires specific device permissions. We respect your privacy.
        </Text>
        <View style={styles.underline} />

        {PERMISSIONS.map((perm) => {
          const on = granted[perm.key];
          return (
            <View key={perm.key} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={[styles.iconBox, { backgroundColor: perm.tint }]}>
                  <Text style={styles.icon}>{perm.emoji}</Text>
                </View>
                <Pressable
                  onPress={() => enable(perm.key)}
                  disabled={on || loading === perm.key}
                  style={[styles.toggle, on && styles.toggleOn]}>
                  <Text style={[styles.toggleText, on && styles.toggleTextOn]}>
                    {on ? 'Enabled' : loading === perm.key ? '…' : 'Enable'}
                  </Text>
                </Pressable>
              </View>
              <Text style={styles.cardTitle}>{perm.title}</Text>
              <Text style={styles.cardBody}>{perm.body}</Text>
            </View>
          );
        })}

        <Button
          label="Continue"
          onPress={() => router.push('/(onboarding)/verification' as Href)}
        />
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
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
  card: {
    borderWidth: 1,
    borderColor: Fixxer.color.border,
    borderRadius: Fixxer.radius.xl,
    backgroundColor: Fixxer.color.surface,
    padding: 16,
    gap: 8,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: Fixxer.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 20 },
  toggle: {
    borderWidth: 1.5,
    borderColor: Fixxer.color.borderStrong,
    borderRadius: Fixxer.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Fixxer.color.surface,
  },
  toggleOn: {
    backgroundColor: Fixxer.color.brand,
    borderColor: Fixxer.color.brand,
  },
  toggleText: {
    fontFamily: FixxerFonts.body.extrabold,
    fontSize: 11,
    color: Fixxer.color.text,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  toggleTextOn: { color: Fixxer.color.onBrand },
  cardTitle: {
    fontFamily: FixxerFonts.headline.bold,
    fontSize: 18,
    color: Fixxer.color.text,
    marginTop: 4,
  },
  cardBody: {
    fontFamily: FixxerFonts.body.regular,
    fontSize: 14,
    lineHeight: 20,
    color: Fixxer.color.textMuted,
  },
});
