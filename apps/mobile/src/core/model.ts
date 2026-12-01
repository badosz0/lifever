import type {
  CalendarEvent as ContractCalendarEvent,
  Reminder as ContractReminder,
} from '@lifever/contracts';

export type ItemSource = 'lifever' | 'apple';

export type ReminderList = string;

export type LifeverReminder = Pick<
  ContractReminder,
  'id' | 'title' | 'dueAt' | 'completedAt' | 'important'
> & {
  notes?: string;
  list: ReminderList;
  source: ItemSource;
};

export type EventColor = 'blue' | 'coral' | 'purple' | 'green';

export type LifeverEvent = Pick<
  ContractCalendarEvent,
  'id' | 'title' | 'startAt' | 'endAt' | 'allDay'
> & {
  location?: string;
  notes?: string;
  readOnly?: boolean;
  updatedAt?: string;
  color: EventColor;
  source: ItemSource;
};

export type LifeverSnapshot = {
  reminders: LifeverReminder[];
  events: LifeverEvent[];
};

export type CaptureKind = 'reminder' | 'event';

export type CaptureDestination = 'lifever' | 'apple';

export type CaptureInput = {
  kind: CaptureKind;
  destination: CaptureDestination;
  title: string;
  notes?: string;
  location?: string;
  startsAt: Date;
  endsAt?: Date;
  hasDate?: boolean;
  important?: boolean;
};
