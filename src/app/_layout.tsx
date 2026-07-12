import { useEffect } from 'react';
import { Stack, useRouter, useSegments, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/context/auth-context';
import type { OnboardingProgress } from '@/lib/api/types';

SplashScreen.preventAutoHideAsync();

const AUTH_GROUP = '(auth)';
const ONBOARDING_GROUP = '(onboarding)';
const TABS_GROUP = '(tabs)';

/** Where to drop an authenticated-but-not-active technician in onboarding. */
function onboardingEntry(progress: OnboardingProgress | null): Href {
  if (!progress?.profileCompleted) return '/(onboarding)/profile-setup' as Href;
  return '/(onboarding)/verification' as Href;
}

function RouteGuard() {
  const { initializing, isAuthenticated, isReady, onboarding } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (initializing) return;
    void SplashScreen.hideAsync();

    const group = segments[0];
    const inAuth = group === AUTH_GROUP;
    const inOnboarding = group === ONBOARDING_GROUP;
    const inTabs = group === TABS_GROUP;
    const inJob = group === 'job';

    if (!isAuthenticated) {
      if (!inAuth) router.replace('/(auth)/login' as Href);
      return;
    }

    if (!isReady) {
      if (!inOnboarding) router.replace(onboardingEntry(onboarding));
      return;
    }

    // Fully onboarded + active technician.
    if (!inTabs && !inJob) router.replace('/(tabs)/schedule' as Href);
  }, [initializing, isAuthenticated, isReady, onboarding, segments, router]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#faf8ff' } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="job" />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    // Safety net: never let the splash hang if the guard hasn't run yet.
    const t = setTimeout(() => void SplashScreen.hideAsync(), 3000);
    return () => clearTimeout(t);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <RouteGuard />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
