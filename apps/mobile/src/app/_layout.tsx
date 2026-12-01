import '@/global.css';

import * as Notifications from 'expo-notifications';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LifeverStoreProvider, useLifeverStore } from '@/state/lifever-store';
import {
  AppearancePreferenceProvider,
  useAppearancePreference,
} from '@/theme/appearance-preference';

void SplashScreen.preventAutoHideAsync();

const lightTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: '#FFFFFF', card: '#FFFFFF', primary: '#007AFF' },
};

const darkTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: '#1C1C1E', card: '#1C1C1E', primary: '#0A84FF' },
};

export default function RootLayout() {
  return (
    <AppearancePreferenceProvider>
      <ThemedRootLayout />
    </AppearancePreferenceProvider>
  );
}

function ThemedRootLayout() {
  const colorScheme = useColorScheme();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === 'dark' ? darkTheme : lightTheme}>
        <LifeverStoreProvider>
          <AppNavigation />
        </LifeverStoreProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function AppNavigation() {
  const { hydrated } = useLifeverStore();
  const { hydrated: appearanceHydrated } = useAppearancePreference();

  useEffect(() => {
    if (hydrated && appearanceHydrated) void SplashScreen.hideAsync();
  }, [appearanceHydrated, hydrated]);

  useEffect(() => {
    const openNotification = (response: Notifications.NotificationResponse | null) => {
      if (response?.notification.request.content.data?.route === '/reminders') {
        router.navigate('/(tabs)/reminders');
      }
      if (response) void Notifications.clearLastNotificationResponseAsync();
    };

    let active = true;
    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (active) openNotification(response);
    });
    const subscription = Notifications.addNotificationResponseReceivedListener(openNotification);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  if (!hydrated || !appearanceHydrated) return null;

  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        fullScreenGestureEnabled: true,
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="onboarding"
        options={{
          headerShown: false,
          animation: 'fade',
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="capture"
        options={{
          title: 'Quick add',
          headerShown: false,
          presentation: 'formSheet',
          sheetAllowedDetents: [0.62, 0.96],
          sheetInitialDetentIndex: 1,
          sheetGrabberVisible: true,
          sheetCornerRadius: 32,
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          title: 'Settings',
          headerShown: false,
          presentation: 'formSheet',
          sheetAllowedDetents: [0.72, 0.96],
          sheetInitialDetentIndex: 0,
          sheetGrabberVisible: true,
          sheetCornerRadius: 32,
        }}
      />
      <Stack.Screen
        name="event/[id]"
        options={{
          title: 'Event',
          headerShown: false,
          presentation: 'formSheet',
          sheetAllowedDetents: [0.62, 0.96],
          sheetInitialDetentIndex: 0,
          sheetGrabberVisible: true,
          sheetCornerRadius: 32,
        }}
      />
      <Stack.Screen
        name="reminder/[id]"
        options={{
          title: 'Reminder',
          headerShown: false,
          presentation: 'formSheet',
          sheetAllowedDetents: [0.58, 0.94],
          sheetInitialDetentIndex: 0,
          sheetGrabberVisible: true,
          sheetCornerRadius: 32,
        }}
      />
    </Stack>
  );
}
