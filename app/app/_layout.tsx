'use client';

import { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { Providers } from '@/lib/providers';
import { subscribeToNotificationNavigation } from '@/lib/notifications';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    return subscribeToNotificationNavigation(path => {
      router.push(path as any);
    });
  }, []);

  return (
    <Providers>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="auth" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="item/[id]" />
        <Stack.Screen name="item/[id]/edit" />
        <Stack.Screen name="sohbet/[requestId]" />
        <Stack.Screen name="gorsel-ara" />
        <Stack.Screen name="bildirimler" />
        <Stack.Screen name="yardim" />
        <Stack.Screen name="kvkk" />
      </Stack>
    </Providers>
  );
}
