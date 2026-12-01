import * as Haptics from 'expo-haptics';
import * as ExpoLinking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { GlassCard } from '@/components/glass-card';
import { SectionHeader } from '@/components/section-header';
import { SheetToolbar } from '@/components/sheet-toolbar';
import { AppSymbol } from '@/components/symbol';
import { formatRelativeDay, formatTime } from '@/core/date';
import { authClient } from '@/lib/auth-client';
import {
  getNotificationPermissionState,
  type NotificationPermissionState,
  requestNotificationPermission,
} from '@/platform/notifications';
import { useLifeverStore } from '@/state/lifever-store';
import {
  type AppearancePreference,
  useAppearancePreference,
} from '@/theme/appearance-preference';

const appearanceOptions: { label: string; value: AppearancePreference }[] = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

function StatusRow({ label, granted }: { label: string; granted: boolean | null }) {
  return (
    <View className="flex-row items-center justify-between py-2.5">
      <Text className="text-[14px] font-medium text-ink dark:text-ink-dark">{label}</Text>
      <View className="flex-row items-center gap-1.5">
        <AppSymbol
          name={granted ? 'checkmark.circle.fill' : granted === false ? 'exclamationmark.circle.fill' : 'circle.dashed'}
          size={15}
          color={granted ? '#28A86B' : granted === false ? '#FF745E' : '#8E8E93'}
        />
        <Text className="text-[13px] text-muted dark:text-muted-dark">
          {granted ? 'Connected' : granted === false ? 'Not allowed' : 'Not requested'}
        </Text>
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const { integration, importFromApple, sync, refresh } = useLifeverStore();
  const { preference: appearancePreference, setPreference: setAppearancePreference } =
    useAppearancePreference();
  const [appleError, setAppleError] = useState<string | null>(null);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountBusy, setAccountBusy] = useState(false);
  const [notificationState, setNotificationState] =
    useState<NotificationPermissionState | null>(null);
  const [notificationBusy, setNotificationBusy] = useState(false);
  const appleAccessDenied =
    integration.calendarGranted === false || integration.remindersGranted === false;

  useEffect(() => {
    let active = true;
    const refreshNotificationPermission = () => {
      void getNotificationPermissionState().then((state) => {
        if (active) setNotificationState(state);
      });
    };
    refreshNotificationPermission();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshNotificationPermission();
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const manageNotifications = async () => {
    if (notificationBusy) return;
    if (notificationState && notificationState !== 'undetermined') {
      await Linking.openSettings();
      return;
    }
    setNotificationBusy(true);
    try {
      setNotificationState(await requestNotificationPermission());
    } finally {
      setNotificationBusy(false);
    }
  };

  const connect = async () => {
    setAppleError(null);
    try {
      if (appleAccessDenied) {
        await Linking.openSettings();
        return;
      }
      await importFromApple();
    } catch (reason) {
      setAppleError(reason instanceof Error ? reason.message : 'Could not connect to Apple services.');
    }
  };

  const selectAppearance = (preference: AppearancePreference) => {
    if (preference === appearancePreference) return;
    setAppearancePreference(preference);
    void Haptics.selectionAsync();
  };

  const signIn = async () => {
    setAccountError(null);
    setAccountBusy(true);
    try {
      const result = await authClient.signIn.social({
        provider: 'discord',
        callbackURL: ExpoLinking.createURL('/settings', { scheme: 'lifever' }),
      });
      if (result.error) throw new Error(result.error.message ?? 'Sign in did not finish.');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refresh();
    } catch (reason) {
      setAccountError(reason instanceof Error ? reason.message : 'Lifever could not sign in.');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setAccountBusy(false);
    }
  };

  const signOut = async () => {
    setAccountError(null);
    setAccountBusy(true);
    try {
      await authClient.signOut();
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (reason) {
      setAccountError(reason instanceof Error ? reason.message : 'Lifever could not sign out.');
    } finally {
      setAccountBusy(false);
    }
  };

  const syncLabel =
    sync.status === 'syncing'
      ? 'Syncing…'
      : sync.status === 'offline'
        ? `${sync.pendingCount ? `${sync.pendingCount} waiting · ` : ''}Offline`
        : sync.status === 'error'
          ? 'Needs attention'
          : sync.status === 'synced'
            ? sync.pendingCount
              ? `${sync.pendingCount} waiting`
              : 'Up to date'
            : 'On this iPhone';

  const syncSymbol =
    sync.status === 'offline'
      ? 'wifi.slash'
      : sync.status === 'error'
        ? 'exclamationmark.circle.fill'
        : sync.status === 'syncing'
          ? 'arrow.triangle.2.circlepath'
          : 'checkmark.circle.fill';

  const syncColor =
    sync.status === 'error' ? '#FF453A' : sync.status === 'offline' ? '#8E8E93' : '#28A86B';

  const notificationLabel =
    notificationState === 'authorized'
      ? 'On'
      : notificationState === 'provisional'
        ? 'Delivered quietly'
        : notificationState === 'denied'
          ? 'Off · Review in Settings'
          : notificationState === 'undetermined'
            ? 'Tap to allow alerts'
            : 'Checking access…';
  const notificationEnabled =
    notificationState === 'authorized' || notificationState === 'provisional';

  return (
    <View collapsable={false} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <SheetToolbar onClose={() => router.back()} title="Settings" />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-12 pt-3"
        showsVerticalScrollIndicator={false}>
        <SectionHeader title="Lifever account" />
        <GlassCard tintColor="rgba(0,122,255,0.06)">
          <View className="p-5">
            {session?.user ? (
              <>
                <View className="flex-row items-center gap-3.5">
                  <View className="h-12 w-12 items-center justify-center rounded-full bg-lifever">
                    <Text className="text-[18px] font-bold text-white">
                      {(session.user.name || session.user.email || 'L').slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} className="text-[18px] font-bold text-ink dark:text-ink-dark">
                      {session.user.name || 'Lifever account'}
                    </Text>
                    <Text numberOfLines={1} className="mt-0.5 text-[13px] text-muted dark:text-muted-dark">
                      {session.user.email}
                    </Text>
                  </View>
                </View>
                <View className="mt-4 flex-row items-center justify-between border-t border-divider pt-4 dark:border-divider-dark">
                  <View className="flex-row items-center gap-2">
                    <AppSymbol name={syncSymbol} size={16} color={syncColor} />
                    <Text className="text-[14px] font-medium text-ink dark:text-ink-dark">{syncLabel}</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    disabled={sync.status === 'syncing'}
                    hitSlop={8}
                    onPress={() => void refresh()}
                    className="active:opacity-45 disabled:opacity-45">
                    <Text className="text-[14px] font-semibold text-lifever dark:text-lifever-dark">Sync now</Text>
                  </Pressable>
                </View>
                {sync.lastSyncedAt ? (
                  <Text className="mt-2 text-[12px] text-muted dark:text-muted-dark">
                    Last synced {formatRelativeDay(sync.lastSyncedAt).toLocaleLowerCase()} at {formatTime(sync.lastSyncedAt)}
                  </Text>
                ) : null}
                {sync.error ? <Text className="mt-2 text-[12px] font-medium text-red-500">{sync.error}</Text> : null}
                <Pressable
                  accessibilityRole="button"
                  disabled={accountBusy}
                  onPress={() => void signOut()}
                  className="mt-4 h-11 items-center justify-center rounded-[15px] bg-black/[0.05] active:opacity-55 disabled:opacity-45 dark:bg-white/10">
                  <Text className="text-[14px] font-semibold text-ink dark:text-ink-dark">Sign out</Text>
                </Pressable>
              </>
            ) : (
              <>
                <View className="flex-row items-start gap-3.5">
                  <View className="h-11 w-11 items-center justify-center rounded-[14px] bg-lifever">
                    <AppSymbol name="arrow.triangle.2.circlepath.icloud.fill" size={21} color="#FFFFFF" />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="text-[18px] font-bold text-ink dark:text-ink-dark">Lifever everywhere</Text>
                    <Text className="mt-1 text-[14px] leading-5 text-muted dark:text-muted-dark">
                      Sign in to keep reminders and calendars in step with Lifever on desktop.
                    </Text>
                  </View>
                </View>
                {accountError ? <Text className="mt-3 text-[13px] font-medium text-red-500">{accountError}</Text> : null}
                <Pressable
                  accessibilityRole="button"
                  disabled={accountBusy || sessionPending}
                  onPress={() => void signIn()}
                  className="mt-4 h-12 items-center justify-center rounded-[16px] bg-lifever active:scale-[0.98] disabled:opacity-45">
                  <Text className="text-[15px] font-bold text-white">
                    {accountBusy || sessionPending ? 'Opening…' : 'Continue with Discord'}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </GlassCard>

        {accountError && session?.user ? (
          <Text className="mt-3 text-[13px] font-medium text-red-500">{accountError}</Text>
        ) : null}

        <View className="mt-7">
        <SectionHeader title="Apple services" />
        <GlassCard tintColor="rgba(0,122,255,0.07)">
          <View className="p-5">
            <View className="flex-row items-start gap-3.5">
              <View className="h-11 w-11 items-center justify-center rounded-[14px] bg-lifever">
                <AppSymbol name="apple.logo" size={22} color="#FFFFFF" />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[18px] font-bold text-ink dark:text-ink-dark">Your complete day</Text>
                <Text className="mt-1 text-[14px] leading-5 text-muted dark:text-muted-dark">
                  Bring Apple Calendar and Reminders into Lifever. Data stays on this device unless you sync it to your Lifever account.
                </Text>
              </View>
            </View>
            <View className="mt-4 border-t border-divider pt-2 dark:border-divider-dark">
              <StatusRow label="Calendar" granted={integration.calendarGranted} />
              <StatusRow label="Reminders" granted={integration.remindersGranted} />
            </View>
            {integration.lastImportedAt ? (
              <Text className="mt-2 text-[12px] text-muted dark:text-muted-dark">
                Last refreshed {formatRelativeDay(integration.lastImportedAt).toLocaleLowerCase()} at{' '}
                {formatTime(integration.lastImportedAt)}
              </Text>
            ) : null}
            {appleError ? <Text className="mt-3 text-[13px] font-medium text-red-500">{appleError}</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={integration.isImporting}
              onPress={() => void connect()}
              className="mt-4 h-12 items-center justify-center rounded-[16px] bg-lifever active:scale-[0.98] disabled:opacity-50">
              <Text className="text-[15px] font-bold text-white">
                {integration.isImporting
                  ? 'Refreshing…'
                  : appleAccessDenied
                    ? 'Review System Access'
                  : integration.lastImportedAt
                    ? 'Refresh Apple data'
                    : 'Connect Calendar & Reminders'}
              </Text>
            </Pressable>
          </View>
        </GlassCard>
        </View>

        <View className="mt-7">
          <SectionHeader title="Appearance" />
          <View className="overflow-hidden rounded-[22px] bg-white/75 p-4 dark:bg-white/[0.07]">
            <View className="flex-row items-center gap-3">
              <View className="h-9 w-9 items-center justify-center rounded-[12px] bg-blue-500/15">
                <AppSymbol name="circle.lefthalf.filled" size={18} color="#007AFF" />
              </View>
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-ink dark:text-ink-dark">Theme</Text>
                <Text className="mt-0.5 text-[12px] text-muted dark:text-muted-dark">
                  Follow iPhone or choose an appearance
                </Text>
              </View>
            </View>
            <View
              accessibilityRole="radiogroup"
              className="mt-4 flex-row rounded-[14px] bg-black/[0.05] p-1 dark:bg-black/25">
              {appearanceOptions.map((option) => {
                const selected = option.value === appearancePreference;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => selectAppearance(option.value)}
                    className={`h-9 flex-1 items-center justify-center rounded-[11px] active:opacity-60 ${
                      selected ? 'bg-white dark:bg-white/15' : ''
                    }`}>
                    <Text
                      className={`text-[13px] ${
                        selected
                          ? 'font-semibold text-ink dark:text-ink-dark'
                          : 'font-medium text-muted dark:text-muted-dark'
                      }`}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View className="mt-7">
          <SectionHeader title="Notifications" />
          <View className="overflow-hidden rounded-[22px] bg-white/75 px-4 dark:bg-white/[0.07]">
            <Pressable
              accessibilityRole="button"
              disabled={notificationBusy || notificationState === null}
              onPress={() => void manageNotifications()}
              className="flex-row items-center gap-3 py-4 active:opacity-55 disabled:opacity-50">
              <View className="h-9 w-9 items-center justify-center rounded-[12px] bg-red-500/15">
                <AppSymbol name="bell.badge.fill" size={17} color="#FF3B30" />
              </View>
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-ink dark:text-ink-dark">Reminder alerts</Text>
                <Text className="mt-0.5 text-[12px] text-muted dark:text-muted-dark">
                  {notificationBusy ? 'Requesting access…' : notificationLabel}
                </Text>
              </View>
              <AppSymbol
                name={
                  notificationEnabled
                    ? 'checkmark.circle.fill'
                    : notificationState === 'undetermined'
                      ? 'chevron.right'
                      : 'arrow.up.forward.app'
                }
                size={notificationEnabled ? 17 : 14}
                color={notificationEnabled ? '#28A86B' : '#8E8E93'}
              />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
