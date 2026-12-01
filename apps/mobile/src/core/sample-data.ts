import { addDays, atTime } from '@/core/date';
import type { LifeverSnapshot } from '@/core/model';

export function createSampleSnapshot(today = new Date()): LifeverSnapshot {
  const tomorrow = addDays(today, 1);

  return {
    reminders: [
      {
        id: 'sample-plan-week',
        title: 'Shape the week ahead',
        notes: 'Choose the three outcomes that would make this week feel lighter.',
        dueAt: atTime(today, 10).toISOString(),
        completedAt: null,
        important: true,
        list: 'Personal',
        source: 'lifever',
      },
      {
        id: 'sample-walk',
        title: 'Take a quiet morning walk',
        dueAt: atTime(today, 8, 30).toISOString(),
        completedAt: null,
        important: false,
        list: 'Personal',
        source: 'lifever',
      },
      {
        id: 'sample-dentist',
        title: 'Book a dentist appointment',
        dueAt: atTime(tomorrow, 9).toISOString(),
        completedAt: null,
        important: false,
        list: 'Inbox',
        source: 'lifever',
      },
      {
        id: 'sample-report',
        title: 'Review the launch brief',
        dueAt: atTime(today, 16, 30).toISOString(),
        completedAt: null,
        important: false,
        list: 'Work',
        source: 'lifever',
      },
    ],
    events: [
      {
        id: 'sample-focus',
        title: 'Focus block',
        startAt: atTime(today, 9, 30).toISOString(),
        endAt: atTime(today, 11).toISOString(),
        notes: 'Launch narrative and final decisions',
        allDay: false,
        color: 'blue',
        source: 'lifever',
      },
      {
        id: 'sample-lunch',
        title: 'Lunch with Nora',
        startAt: atTime(today, 12, 30).toISOString(),
        endAt: atTime(today, 13, 30).toISOString(),
        location: 'Bar Pacyfik',
        allDay: false,
        color: 'coral',
        source: 'lifever',
      },
      {
        id: 'sample-sync',
        title: 'Product sync',
        startAt: atTime(today, 15).toISOString(),
        endAt: atTime(today, 15, 45).toISOString(),
        location: 'FaceTime',
        allDay: false,
        color: 'purple',
        source: 'lifever',
      },
      {
        id: 'sample-tomorrow',
        title: 'Design review',
        startAt: atTime(tomorrow, 11).toISOString(),
        endAt: atTime(tomorrow, 12).toISOString(),
        allDay: false,
        color: 'green',
        source: 'lifever',
      },
    ],
  };
}
