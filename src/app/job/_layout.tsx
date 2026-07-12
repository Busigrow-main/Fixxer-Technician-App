import { Stack } from 'expo-router';

import { Fixxer } from '@/constants/theme';

export default function JobLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Fixxer.color.background },
        headerTintColor: Fixxer.color.ink,
        headerTitleStyle: { fontWeight: '800' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: Fixxer.color.background },
      }}>
      <Stack.Screen name="[id]/index" options={{ title: 'Job Details' }} />
      <Stack.Screen name="[id]/diagnosis" options={{ title: 'Diagnosis & Invoice' }} />
      <Stack.Screen name="[id]/payment" options={{ title: 'Payment' }} />
    </Stack>
  );
}
