'use client';

import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { Colors } from '@/constants/Colors';

const TAB_ITEMS = [
  { route: 'index', title: 'Keşfet', activeIcon: 'compass' as const, inactiveIcon: 'compass-outline' as const },
  { route: 'paylas', title: 'Paylaş', activeIcon: 'add-circle' as const, inactiveIcon: 'add-circle-outline' as const },
  { route: 'mesajlar', title: 'Mesajlar', activeIcon: 'chatbubbles' as const, inactiveIcon: 'chatbubbles-outline' as const },
  { route: 'hareketler', title: 'Hareketler', activeIcon: 'swap-horizontal' as const, inactiveIcon: 'swap-horizontal-outline' as const },
  { route: 'profil', title: 'Profil', activeIcon: 'person' as const, inactiveIcon: 'person-outline' as const },
];

export default function TabLayout() {
  const { isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();

  if (!isAuthenticated) return null;

  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: '#78909c',
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopWidth: 1,
          borderTopColor: '#eef2f6',
          height: 58 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
          elevation: 12,
          shadowColor: '#0f172a',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.06,
          shadowRadius: 12,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          fontFamily: 'SourceSans3_600SemiBold',
        },
        headerShown: false,
      }}
    >
      {TAB_ITEMS.map(tab => (
        <Tabs.Screen
          key={tab.route}
          name={tab.route}
          options={{
            title: tab.title,
            tabBarIcon: ({ focused, color }) => (
              <Ionicons
                name={focused ? tab.activeIcon : tab.inactiveIcon}
                size={24}
                color={color}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
