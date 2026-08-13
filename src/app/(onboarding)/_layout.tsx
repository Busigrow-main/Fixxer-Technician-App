import { Stack } from 'expo-router';

import { Fixxer } from '@/constants/theme';

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Fixxer.color.background },
      }}>
      <Stack.Screen name="profile-setup" />
      <Stack.Screen name="permissions" />
      <Stack.Screen name="verification" />
    </Stack>
  );
}
