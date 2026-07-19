import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
} from '@expo-google-fonts/inter';
import {
  Newsreader_400Regular,
  Newsreader_400Regular_Italic,
  Newsreader_500Medium,
  Newsreader_600SemiBold,
  Newsreader_700Bold,
  Newsreader_700Bold_Italic,
} from '@expo-google-fonts/newsreader';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/context/auth-context';
import { Fixxer } from '@/constants/theme';
import { registerForPushNotifications } from '@/lib/push';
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

  useEffect(() => {
    if (!isReady) return;
    void registerForPushNotifications();
  }, [isReady]);

  // Deep-link from a push tap into the related job.
  const responseSub = useRef<Notifications.EventSubscription | null>(null);
  useEffect(() => {
    if (!isReady) return;
    responseSub.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as { bookingId?: string };
      if (data?.bookingId) {
        router.push(`/job/${data.bookingId}` as Href);
      }
    });
    return () => {
      responseSub.current?.remove();
    };
  }, [isReady, router]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Fixxer.color.background },
      }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="job" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
    Newsreader_400Regular,
    Newsreader_400Regular_Italic,
    Newsreader_500Medium,
    Newsreader_600SemiBold,
    Newsreader_700Bold,
    Newsreader_700Bold_Italic,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    // Safety net: never let the splash hang if the guard hasn't run yet.
    const t = setTimeout(() => void SplashScreen.hideAsync(), 3000);
    return () => clearTimeout(t);
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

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
