import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { Fixxer } from '@/constants/theme';

const B = Fixxer.bauhaus;

interface PermItem {
  key: string;
  emoji: string;
  title: string;
  body: string;
  color: string;
}

const PERMISSIONS: PermItem[] = [
  {
    key: 'location',
    emoji: '📍',
    title: 'Location Services',
    body: 'Required to discover relevant jobs near your current location and optimize routing.',
    color: B.blue,
  },
  {
    key: 'camera',
    emoji: '📷',
    title: 'Camera Access',
    body: 'Necessary to capture and upload verifiable proof of work upon job completion.',
    color: B.yellow,
  },
  {
    key: 'notifications',
    emoji: '🔔',
    title: 'Push Notifications',
    body: 'Get instant alerts for high-priority tasks, job assignments, and critical updates.',
    color: B.red,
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
        // We can request a real permission for media/camera in Expo Go.
        const res = await ImagePicker.requestMediaLibraryPermissionsAsync();
        setGranted((p) => ({ ...p, camera: res.granted }));
      } else {
        // location / notifications modules aren't bundled; acknowledge for now.
        setGranted((p) => ({ ...p, [key]: true }));
      }
    } finally {
      setLoading(null);
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.brand}>FIXXER</Text>
        <View style={styles.stepBadge}>
          <Text style={styles.stepText}>STEP 2 OF 3</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>ENABLE{'\n'}ACCESS</Text>
        <Text style={styles.lead}>
          To connect you with local opportunities and provide a seamless workflow,
          FIXXER requires specific device permissions. We respect your privacy.
        </Text>

        {PERMISSIONS.map((perm) => {
          const on = granted[perm.key];
          return (
            <View key={perm.key} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={[styles.iconBox, { backgroundColor: perm.color }]}>
                  <Text style={styles.icon}>{perm.emoji}</Text>
                </View>
                <Pressable
                  onPress={() => enable(perm.key)}
                  disabled={on || loading === perm.key}
                  style={[styles.toggle, on && styles.toggleOn]}>
                  <Text style={[styles.toggleText, on && styles.toggleTextOn]}>
                    {on ? 'ENABLED' : loading === perm.key ? '…' : 'ENABLE'}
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
          style={styles.cta}
        />
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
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
  card: {
    borderWidth: 2,
    borderColor: B.ink,
    borderRadius: 4,
    backgroundColor: B.surface,
    padding: 16,
    gap: 8,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: B.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 20 },
  toggle: {
    borderWidth: 2,
    borderColor: B.ink,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: B.surface,
  },
  toggleOn: { backgroundColor: B.ink },
  toggleText: { fontWeight: '800', fontSize: 12, color: B.ink, letterSpacing: 0.5 },
  toggleTextOn: { color: B.yellow },
  cardTitle: { fontSize: 17, fontWeight: '900', color: B.ink, marginTop: 4 },
  cardBody: { fontSize: 14, lineHeight: 20, color: B.textMuted },
  cta: { marginTop: 8, backgroundColor: B.ink },
});
