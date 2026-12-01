import {
  calendarCategoriesResponseSchema,
  calendarCollectionsResponseSchema,
  calendarEventResponseSchema,
  calendarEventsResponseSchema,
  reminderResponseSchema,
  remindersResponseSchema,
  type CalendarCategory,
  type CalendarCollection,
  type CalendarEvent,
  type CreateCalendarEvent,
  type CreateReminder,
  type Reminder,
  type UpdateCalendarEvent,
  type UpdateReminder,
} from '@lifever/contracts';

import type {
  EventColor,
  LifeverEvent,
  LifeverReminder,
  LifeverSnapshot,
} from '@/core/model';
import { apiCommand, apiRequest } from '@/lib/api';

export type LifeverRemoteSnapshot = {
  snapshot: LifeverSnapshot;
  calendars: CalendarCollection[];
  categories: CalendarCategory[];
};

const eventPalette: EventColor[] = ['blue', 'coral', 'purple', 'green'];

function colorForEvent(event: CalendarEvent, index: number): EventColor {
  const hex = event.color?.toLowerCase();
  if (!hex) return eventPalette[index % eventPalette.length];
  if (hex.includes('f9') || hex.includes('ff7')) return 'coral';
  if (hex.includes('8b') || hex.includes('7c') || hex.includes('a8')) return 'purple';
  if (hex.includes('10') || hex.includes('22c') || hex.includes('34')) return 'green';
  return 'blue';
}

export function fromRemoteReminder(reminder: Reminder): LifeverReminder {
  return {
    id: reminder.id,
    title: reminder.title,
    notes: reminder.notes || undefined,
    dueAt: reminder.dueAt,
    completedAt: reminder.completedAt,
    important: reminder.important,
    list: 'Inbox',
    source: 'lifever',
  };
}

export function fromRemoteEvent(event: CalendarEvent, index = 0): LifeverEvent {
  return {
    id: event.id,
    title: event.title,
    startAt: event.startAt,
    endAt: event.endAt,
    location: event.location || undefined,
    notes: event.notes || undefined,
    allDay: event.allDay,
    readOnly: event.readOnly,
    updatedAt: event.updatedAt,
    color: colorForEvent(event, index),
    source: 'lifever',
  };
}

export async function fetchLifeverSnapshot(): Promise<LifeverRemoteSnapshot> {
  const [remindersResult, eventsResult, calendarsResult, categoriesResult] = await Promise.all([
    apiRequest('/api/reminders', remindersResponseSchema),
    apiRequest('/api/calendar-events', calendarEventsResponseSchema),
    apiRequest('/api/calendars', calendarCollectionsResponseSchema),
    apiRequest('/api/calendar-categories', calendarCategoriesResponseSchema),
  ]);

  return {
    snapshot: {
      reminders: remindersResult.reminders.map(fromRemoteReminder),
      events: eventsResult.events.map(fromRemoteEvent),
    },
    calendars: calendarsResult.calendars,
    categories: categoriesResult.categories,
  };
}

export async function createLifeverReminder(input: CreateReminder) {
  const result = await apiRequest('/api/reminders', reminderResponseSchema, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return fromRemoteReminder(result.reminder);
}

export async function setLifeverReminderCompleted(id: string, completed: boolean) {
  const result = await apiRequest(`/api/reminders/${id}`, reminderResponseSchema, {
    method: 'PATCH',
    body: JSON.stringify({ completed }),
  });
  return fromRemoteReminder(result.reminder);
}

export async function updateLifeverReminder(id: string, input: UpdateReminder) {
  const result = await apiRequest(`/api/reminders/${id}`, reminderResponseSchema, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return fromRemoteReminder(result.reminder);
}

export function deleteLifeverReminder(id: string) {
  return apiCommand(`/api/reminders/${id}`, { method: 'DELETE' });
}

export async function createLifeverEvent(input: CreateCalendarEvent) {
  const result = await apiRequest('/api/calendar-events', calendarEventResponseSchema, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return fromRemoteEvent(result.event);
}

export async function updateLifeverEvent(id: string, input: UpdateCalendarEvent) {
  const result = await apiRequest(`/api/calendar-events/${id}`, calendarEventResponseSchema, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return fromRemoteEvent(result.event);
}

export function deleteLifeverEvent(id: string) {
  return apiCommand(`/api/calendar-events/${id}`, { method: 'DELETE' });
}
