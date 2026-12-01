import { z } from 'zod';

export const calendarSourceSchema = z.enum(['lifever', 'google', 'app']);

export const calendarEventSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  startAt: z.iso.datetime(),
  endAt: z.iso.datetime(),
  categoryId: z.string().min(1).max(100),
  calendarId: z.string().min(1).max(140),
  calendarName: z.string().optional(),
  location: z.string().max(240),
  notes: z.string().max(10_000),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional(),
  alertsEnabled: z.boolean(),
  allDay: z.boolean(),
  source: calendarSourceSchema,
  readOnly: z.boolean(),
  externalId: z.string().optional(),
  htmlLink: z.string().nullable().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime().optional(),
});

const calendarEventFields = {
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  startAt: z.iso.datetime(),
  endAt: z.iso.datetime(),
  categoryId: z.string().min(1).max(100),
  calendarId: z.string().min(1).max(140),
  location: z.string().max(240),
  notes: z.string().max(10_000),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional(),
  alertsEnabled: z.boolean().default(true),
  allDay: z.boolean().default(false),
};

const hasValidRange = (value: { startAt: string; endAt: string }) =>
  new Date(value.endAt).getTime() > new Date(value.startAt).getTime();

export const createCalendarEventSchema = z
  .object(calendarEventFields)
  .refine(hasValidRange, {
    message: 'The event must end after it starts.',
    path: ['endAt'],
  });

export const updateCalendarEventSchema = z
  .object({
    title: calendarEventFields.title.optional(),
    startAt: calendarEventFields.startAt.optional(),
    endAt: calendarEventFields.endAt.optional(),
    categoryId: calendarEventFields.categoryId.optional(),
    calendarId: calendarEventFields.calendarId.optional(),
    location: calendarEventFields.location.optional(),
    notes: calendarEventFields.notes.optional(),
    color: calendarEventFields.color,
    alertsEnabled: calendarEventFields.alertsEnabled.optional(),
    allDay: calendarEventFields.allDay.optional(),
    baseUpdatedAt: z.iso.datetime().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required.',
  });

export const calendarEventsResponseSchema = z.object({
  events: z.array(calendarEventSchema),
});

export const calendarEventResponseSchema = z.object({
  event: calendarEventSchema,
});

export const calendarCategorySchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(40),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  position: z.number().int().min(0),
  calendarId: z.string().min(1).max(140),
  createdAt: z.iso.datetime(),
});

export const calendarCollectionSchema = z.object({
  id: z.string().min(1).max(140),
  name: z.string().trim().min(1).max(60),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  position: z.number().int().min(0),
  visible: z.boolean(),
  writable: z.boolean(),
  createdAt: z.iso.datetime().optional(),
});

export const calendarCategoriesResponseSchema = z.object({
  categories: z.array(calendarCategorySchema),
});

export const calendarCollectionsResponseSchema = z.object({
  calendars: z.array(calendarCollectionSchema),
});

export type CalendarSource = z.infer<typeof calendarSourceSchema>;
export type CalendarEvent = z.infer<typeof calendarEventSchema>;
export type CreateCalendarEvent = z.input<typeof createCalendarEventSchema>;
export type UpdateCalendarEvent = z.input<typeof updateCalendarEventSchema>;
export type CalendarEventsResponse = z.infer<typeof calendarEventsResponseSchema>;
export type CalendarEventResponse = z.infer<typeof calendarEventResponseSchema>;
export type CalendarCategory = z.infer<typeof calendarCategorySchema>;
export type CalendarCollection = z.infer<typeof calendarCollectionSchema>;
export type CalendarCategoriesResponse = z.infer<typeof calendarCategoriesResponseSchema>;
export type CalendarCollectionsResponse = z.infer<typeof calendarCollectionsResponseSchema>;
