import {
  EntityTypes,
  ExpoCalendarEvent,
  ExpoCalendarReminder,
  ReminderStatus,
  getCalendarPermissions,
  getCalendars,
  getDefaultCalendarSync,
  getRemindersPermissions,
  listEvents,
  requestCalendarPermissions,
  requestRemindersPermissions,
} from 'expo-calendar';
import { Platform } from 'react-native';

import { addDays, startOfDay } from '@/core/date';
import type {
  CaptureInput,
  EventColor,
  LifeverEvent,
  LifeverReminder,
} from '@/core/model';

export type AppleImportResult = {
  events: LifeverEvent[];
  reminders: LifeverReminder[];
  calendarGranted: boolean;
  remindersGranted: boolean;
};

export type ApplePermissionState = {
  calendarGranted: boolean | null;
  remindersGranted: boolean | null;
};

const eventColors: EventColor[] = ['blue', 'coral', 'purple', 'green'];

function eventFromApple(
  event: {
    id: string;
    title?: string;
    startDate: Date | string;
    endDate: Date | string;
    location?: string | null;
    notes?: string | null;
    allDay?: boolean;
  },
  color: EventColor = 'blue',
): LifeverEvent {
  return {
    id: `apple:event:${event.id}`,
    title: event.title || 'Untitled event',
    startAt: new Date(event.startDate).toISOString(),
    endAt: new Date(event.endDate).toISOString(),
    location: event.location ?? undefined,
    notes: event.notes || undefined,
    allDay: Boolean(event.allDay),
    color,
    source: 'apple',
  };
}

function reminderFromApple(
  reminder: {
    id?: string;
    title?: string;
    notes?: string;
    dueDate?: Date | string;
    completionDate?: Date | string;
  },
  list = 'Apple Reminders',
): LifeverReminder {
  return {
    id: `apple:reminder:${reminder.id ?? reminder.title ?? 'untitled'}`,
    title: reminder.title || 'Untitled reminder',
    notes: reminder.notes || undefined,
    dueAt: reminder.dueDate ? new Date(reminder.dueDate).toISOString() : null,
    completedAt: reminder.completionDate
      ? new Date(reminder.completionDate).toISOString()
      : null,
    important: false,
    list,
    source: 'apple',
  };
}

function permissionDecision(permission: { granted: boolean; status: string }) {
  if (permission.granted) return true;
  return permission.status === 'undetermined' ? null : false;
}

export async function getApplePermissionState(): Promise<ApplePermissionState> {
  if (Platform.OS !== 'ios') {
    return { calendarGranted: null, remindersGranted: null };
  }

  const [calendarPermission, remindersPermission] = await Promise.all([
    getCalendarPermissions(),
    getRemindersPermissions(),
  ]);

  return {
    calendarGranted: permissionDecision(calendarPermission),
    remindersGranted: permissionDecision(remindersPermission),
  };
}

async function readAppleSchedule(requestAccess: boolean): Promise<AppleImportResult> {
  if (Platform.OS !== 'ios') {
    return { events: [], reminders: [], calendarGranted: false, remindersGranted: false };
  }

  const [calendarPermission, remindersPermission] = await Promise.all([
    requestAccess ? requestCalendarPermissions() : getCalendarPermissions(),
    requestAccess ? requestRemindersPermissions() : getRemindersPermissions(),
  ]);
  const rangeStart = addDays(startOfDay(new Date()), -7);
  const rangeEnd = addDays(rangeStart, 45);

  const eventCalendars = calendarPermission.granted
    ? await getCalendars(EntityTypes.EVENT)
    : [];
  const reminderCalendars = remindersPermission.granted
    ? await getCalendars(EntityTypes.REMINDER)
    : [];

  const nativeEvents = eventCalendars.length
    ? await listEvents(eventCalendars, rangeStart, rangeEnd)
    : [];
  const nativeReminderGroups = await Promise.all(
    reminderCalendars.map(async (calendar) => ({
      list: calendar.title,
      reminders: await calendar.listReminders(null, null, ReminderStatus.INCOMPLETE),
    })),
  );

  return {
    calendarGranted: calendarPermission.granted,
    remindersGranted: remindersPermission.granted,
    events: nativeEvents.map((event, index) => eventFromApple(event, eventColors[index % eventColors.length])),
    reminders: nativeReminderGroups.flatMap(({ list, reminders }) =>
      reminders.map((reminder) => reminderFromApple(reminder, list)),
    ),
  };
}

export function importAppleSchedule(): Promise<AppleImportResult> {
  return readAppleSchedule(true);
}

export function refreshAppleSchedule(): Promise<AppleImportResult> {
  return readAppleSchedule(false);
}

function appleNativeId(id: string, prefix: string) {
  if (!id.startsWith(prefix)) throw new Error('This item is not stored in Apple services.');
  return id.slice(prefix.length);
}

export async function createAppleScheduleItem(input: CaptureInput) {
  if (Platform.OS !== 'ios') throw new Error('Apple Calendar and Reminders require an iPhone.');

  if (input.kind === 'event') {
    const permission = await requestCalendarPermissions();
    if (!permission.granted) throw new Error('Allow Calendar access in Settings to save this event.');

    const calendars = await getCalendars(EntityTypes.EVENT);
    let defaultCalendar: ReturnType<typeof getDefaultCalendarSync> | null = null;
    try {
      defaultCalendar = getDefaultCalendarSync();
    } catch {
      // Some managed accounts do not expose an iOS default calendar.
    }
    const calendar =
      (defaultCalendar?.allowsModifications ? defaultCalendar : null) ??
      calendars.find((item) => item.allowsModifications);
    if (!calendar) throw new Error('No writable Apple calendar is available.');

    const event = await calendar.createEvent({
      title: input.title.trim(),
      notes: input.notes?.trim() || '',
      location: input.location?.trim() || '',
      startDate: input.startsAt,
      endDate: input.endsAt ?? new Date(input.startsAt.getTime() + 60 * 60 * 1000),
      allDay: false,
      alarms: [{ relativeOffset: -15 }],
    });
    return eventFromApple(event);
  }

  const permission = await requestRemindersPermissions();
  if (!permission.granted) throw new Error('Allow Reminders access in Settings to save this reminder.');

  const calendars = await getCalendars(EntityTypes.REMINDER);
  const calendar = calendars.find((item) => item.allowsModifications);
  if (!calendar) throw new Error('No writable Apple reminders list is available.');

  const reminder = await calendar.createReminder({
    title: input.title.trim(),
    notes: input.notes?.trim() || undefined,
    ...(input.hasDate === false
      ? {}
      : {
          startDate: input.startsAt,
          dueDate: input.startsAt,
          alarms: [{ absoluteDate: input.startsAt.toISOString() }],
        }),
    completed: false,
  });
  return reminderFromApple(reminder, calendar.title);
}

export async function openAppleEvent(eventId: string, edit = false) {
  if (Platform.OS !== 'ios') return;
  const nativeId = appleNativeId(eventId, 'apple:event:');
  const event = await ExpoCalendarEvent.get(nativeId);
  if (edit) await event.editInCalendar(null);
  else await event.openInCalendar(null);
}

export async function setAppleReminderCompleted(reminderId: string, completed: boolean) {
  if (Platform.OS !== 'ios' || !reminderId.startsWith('apple:reminder:')) return;
  const nativeId = appleNativeId(reminderId, 'apple:reminder:');
  const reminder = await ExpoCalendarReminder.get(nativeId);
  await reminder.update(
    completed ? { completed: true, completionDate: new Date() } : { completed: false },
  );
}

export async function updateAppleScheduleItem(id: string, input: CaptureInput) {
  if (Platform.OS !== 'ios') throw new Error('Apple Calendar and Reminders require an iPhone.');

  if (id.startsWith('apple:event:')) {
    const event = await ExpoCalendarEvent.get(appleNativeId(id, 'apple:event:'));
    await event.update({
      title: input.title.trim(),
      notes: input.notes?.trim() || '',
      location: input.location?.trim() || '',
      startDate: input.startsAt,
      endDate: input.endsAt ?? new Date(input.startsAt.getTime() + 60 * 60 * 1000),
      allDay: false,
    });
    return;
  }

  const reminder = await ExpoCalendarReminder.get(appleNativeId(id, 'apple:reminder:'));
  if (input.hasDate === false) {
    await (reminder.update as (details: Record<string, unknown>) => Promise<void>)({
      title: input.title.trim(),
      notes: input.notes?.trim() || '',
      startDate: null,
      dueDate: null,
      alarms: [],
    });
    return;
  }
  await reminder.update({
    title: input.title.trim(),
    notes: input.notes?.trim() || '',
    startDate: input.startsAt,
    dueDate: input.startsAt,
    alarms: [{ absoluteDate: input.startsAt.toISOString() }],
  });
}

export async function deleteAppleScheduleItem(id: string) {
  if (Platform.OS !== 'ios') throw new Error('Apple Calendar and Reminders require an iPhone.');
  if (id.startsWith('apple:event:')) {
    const event = await ExpoCalendarEvent.get(appleNativeId(id, 'apple:event:'));
    await event.delete();
    return;
  }
  const reminder = await ExpoCalendarReminder.get(appleNativeId(id, 'apple:reminder:'));
  await reminder.delete();
}
