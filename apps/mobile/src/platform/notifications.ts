import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const STORAGE_KEY = 'lifever.mobile.reminder-notifications.v1';

type ScheduledReminderNotifications = Record<string, string>;

export type NotificationPermissionState =
  | 'authorized'
  | 'provisional'
  | 'denied'
  | 'undetermined';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function readScheduledNotifications(): Promise<ScheduledReminderNotifications> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEY);
    return value ? (JSON.parse(value) as ScheduledReminderNotifications) : {};
  } catch {
    return {};
  }
}

function permissionState(
  permission: Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>,
): NotificationPermissionState {
  if (Platform.OS === 'ios' && permission.ios) {
    if (permission.ios.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
      return 'provisional';
    }
    if (
      permission.ios.status === Notifications.IosAuthorizationStatus.AUTHORIZED ||
      permission.ios.status === Notifications.IosAuthorizationStatus.EPHEMERAL
    ) {
      return 'authorized';
    }
    if (permission.ios.status === Notifications.IosAuthorizationStatus.DENIED) return 'denied';
    return 'undetermined';
  }
  if (permission.granted) return 'authorized';
  return permission.canAskAgain ? 'undetermined' : 'denied';
}

export async function getNotificationPermissionState() {
  try {
    return permissionState(await Notifications.getPermissionsAsync());
  } catch {
    return 'undetermined' as const;
  }
}

export async function requestNotificationPermission() {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (permissionState(current) !== 'undetermined') return permissionState(current);
    return permissionState(await Notifications.requestPermissionsAsync());
  } catch {
    return 'undetermined' as const;
  }
}

export async function cancelReminderNotification(reminderId: string) {
  try {
    const scheduled = await readScheduledNotifications();
    const notificationId = scheduled[reminderId];
    if (!notificationId) return;
    await Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => undefined);
    delete scheduled[reminderId];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(scheduled));
  } catch {
    // Notification cleanup should never block the reminder action itself.
  }
}

export async function scheduleReminderNotification(
  reminderId: string,
  title: string,
  dueAt: Date,
) {
  await cancelReminderNotification(reminderId);
  if (dueAt.getTime() <= Date.now()) return null;

  const state = await requestNotificationPermission();
  if (state !== 'authorized' && state !== 'provisional') return null;

  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body: 'Due now in Lifever',
        sound: Platform.OS === 'ios' ? 'default' : undefined,
        data: { route: '/reminders' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: dueAt,
      },
    });
    const scheduled = await readScheduledNotifications();
    scheduled[reminderId] = notificationId;
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(scheduled)).catch(() => undefined);
    return notificationId;
  } catch {
    return null;
  }
}
