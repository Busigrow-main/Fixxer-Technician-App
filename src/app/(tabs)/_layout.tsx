import { Tabs } from 'expo-router';

import { Icon } from '@/components/ui';
import { Fixxer } from '@/constants/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Fixxer.color.brand,
        tabBarInactiveTintColor: Fixxer.color.textFaint,
        tabBarStyle: {
          backgroundColor: Fixxer.color.surface,
          borderTopColor: Fixxer.color.border,
        },
        tabBarLabelStyle: {
          fontFamily: 'Inter_700Bold',
          fontSize: 11,
          letterSpacing: 0.3,
        },
      }}>
      <Tabs.Screen
        name="schedule"
        options={{
          title: 'Jobs',
          tabBarIcon: ({ color }) => (
            <Icon name="calendar" size={22} color={color} fallback="🗓️" />
          ),
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: 'Earnings',
          tabBarIcon: ({ color }) => (
            <Icon name="indianrupeesign.circle" size={22} color={color} fallback="₹" />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color }) => (
            <Icon name="bell.fill" size={22} color={color} fallback="🔔" />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => (
            <Icon name="person.fill" size={22} color={color} fallback="👤" />
          ),
        }}
      />
    </Tabs>
  );
}
