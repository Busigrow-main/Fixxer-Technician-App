import { Stack } from 'expo-router';

import { Fixxer } from '@/constants/theme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Fixxer.color.background },
      }}
    />
  );
}

