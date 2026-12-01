import {
  CalendarPlus,
  CalendarRange,
  Clock3,
  MapPin,
} from "lucide-react";
import { type FormEvent, useEffect, useId, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TimePicker } from "@/components/ui/time-picker";
import { CalendarCategorySelect } from "@/features/calendar/components/calendar-category-select";
import { CalendarCollectionSelect } from "@/features/calendar/components/calendar-collection-select";
import { CalendarEventAlertToggle } from "@/features/calendar/components/calendar-event-alert-toggle";
import { CalendarEventColorControl } from "@/features/calendar/components/calendar-event-color-control";
import {
  dateKey,
  getEventRangeFromInputs,
  timeInputValue,
} from "@/features/calendar/lib/dates";
import { getCalendarCategory } from "@/features/calendar/lib/categories";
import { useCalendar } from "@/features/calendar/model/calendar-provider";
import type { CalendarEventPreview } from "@/features/calendar/model/types";
import { useUserPreferences } from "@/features/settings/model/user-preferences-provider";
import { useOnOpen } from "@/hooks/use-on-open";

type NewCalendarEventDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDraftChange: (draft: CalendarEventPreview | null) => void;
  initialStart: Date;
  initialEnd: Date;
};

export function NewCalendarEventDialog({
  open,
  onOpenChange,
  onDraftChange,
  initialStart,
  initialEnd,
}: NewCalendarEventDialogProps) {
  const { activeCalendarId, addEvent, calendars, categories } = useCalendar();
  const { dateFormat, timeFormat } = useUserPreferences();
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(dateKey(initialStart));
  const [startTime, setStartTime] = useState(timeInputValue(initialStart));
  const [endDate, setEndDate] = useState(dateKey(initialEnd));
  const [endTime, setEndTime] = useState(timeInputValue(initialEnd));
  const [categoryId, setCategoryId] = useState(
    getCalendarCategory(
      categories,
      null,
      activeCalendarId,
    ).id,
  );
  const [calendarId, setCalendarId] = useState(
    () =>
      activeCalendarId ??
      calendars.find((calendar) => calendar.writable)?.id ??
      "",
  );
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [eventColor, setEventColor] = useState<string | null>(null);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const titleId = useId();
  const startDateId = useId();
  const startId = useId();
  const endDateId = useId();
  const endId = useId();
  const locationId = useId();
  const notesId = useId();
  const formId = useId();

  const range = useMemo(() => {
    return getEventRangeFromInputs(
      startDate,
      startTime,
      endDate,
      endTime,
    );
  }, [endDate, endTime, startDate, startTime]);
  const selectedCalendar = calendars.find(
    (calendar) => calendar.id === calendarId,
  );
  const selectedCalendarCategory = getCalendarCategory(
    categories,
    categoryId,
    calendarId,
  );

  useOnOpen(open, () => {
    const nextCalendarId =
      activeCalendarId ??
      calendars.find((calendar) => calendar.writable)?.id ??
      "";

    setTitle("");
    setStartDate(dateKey(initialStart));
    setStartTime(timeInputValue(initialStart));
    setEndDate(dateKey(initialEnd));
    setEndTime(timeInputValue(initialEnd));
    setCategoryId(
      getCalendarCategory(categories, null, nextCalendarId).id,
    );
    setEventColor(null);
    setCalendarId(nextCalendarId);
    setLocation("");
    setNotes("");
    setAlertsEnabled(true);
  });

  useEffect(() => {
    if (
      !open ||
      calendars.some(
        (calendar) => calendar.id === calendarId && calendar.writable,
      )
    ) {
      return;
    }

    const nextCalendarId =
      calendars.find(
        (calendar) => calendar.id === activeCalendarId && calendar.writable,
      )?.id ??
      calendars.find((calendar) => calendar.writable)?.id ??
      "";
    setCalendarId(nextCalendarId);
    setCategoryId(
      getCalendarCategory(categories, null, nextCalendarId).id,
    );
    setEventColor(null);
  }, [
    activeCalendarId,
    calendarId,
    calendars,
    categories,
    open,
  ]);

  useEffect(() => {
    if (!open || selectedCalendar?.source !== "lifever") return;
    if (selectedCalendarCategory.calendarId === calendarId) {
      setCategoryId(selectedCalendarCategory.id);
    }
  }, [
    calendarId,
    open,
    selectedCalendar?.source,
    selectedCalendarCategory.calendarId,
    selectedCalendarCategory.id,
  ]);

  useEffect(() => {
    if (!open) return;
    onDraftChange(
      range.valid
        ? {
            calendarId,
            categoryId,
            color: eventColor,
            end: range.end,
            start: range.start,
            title: title.trim(),
          }
        : null,
    );
  }, [
    calendarId,
    categoryId,
    eventColor,
    onDraftChange,
    open,
    range,
    title,
  ]);

  const submit = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || !range.valid) return;
    const event = addEvent({
      title: cleanTitle,
      startAt: range.start.toISOString(),
      endAt: range.end.toISOString(),
      categoryId,
      calendarId,
      location: location.trim(),
      notes: notes.trim(),
      color: eventColor,
      alertsEnabled,
      allDay: false,
    });
    onOpenChange(false);
    toast.success("Event added", { description: event.title });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] max-w-[560px] flex-col overflow-visible p-0">
        <DialogHeader className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
            <CalendarPlus className="size-4" />
          </div>
          <div>
            <DialogTitle>New event</DialogTitle>
            <DialogDescription className="mt-0.5">
              Add an event to your calendar.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form id={formId} onSubmit={submit} className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4">
          <div>
            <label htmlFor={titleId} className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Event name
            </label>
            <Input
              id={titleId}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="What’s happening?"
              autoFocus
              maxLength={160}
            />
          </div>

          <div className="mt-3 border-y border-border/60 py-3">
            <div className="grid items-end gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  Starts
                </p>
                <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2">
                  <div>
                    <label htmlFor={startDateId} className="sr-only">
                      Start date
                    </label>
                    <DatePicker
                      id={startDateId}
                      value={startDate}
                      onValueChange={setStartDate}
                      dateFormat={dateFormat}
                      ariaLabel="Event start date"
                      compact
                      className="text-[11px]"
                    />
                  </div>
                  <div>
                    <label htmlFor={startId} className="sr-only">
                      Start time
                    </label>
                    <TimePicker
                      timeFormat={timeFormat}
                      id={startId}
                      value={startTime}
                      onValueChange={setStartTime}
                      ariaLabel="Event start time"
                      minuteStep={15}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-right text-[11px] text-foreground shadow-xs focus:ring-2"
                    />
                  </div>
                </div>
              </div>

              <div className="min-w-0">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  Ends
                </p>
                <div className="grid grid-cols-[minmax(0,1fr)_92px] gap-2">
                  <div>
                    <label htmlFor={endDateId} className="sr-only">
                      End date
                    </label>
                    <DatePicker
                      id={endDateId}
                      value={endDate}
                      onValueChange={setEndDate}
                      dateFormat={dateFormat}
                      ariaLabel="Event end date"
                      compact
                      className="text-[11px]"
                    />
                  </div>
                  <div>
                    <label htmlFor={endId} className="sr-only">
                      End time
                    </label>
                    <TimePicker
                      timeFormat={timeFormat}
                      id={endId}
                      value={endTime}
                      onValueChange={setEndTime}
                      ariaLabel="Event end time"
                      minuteStep={15}
                      className="h-9 w-full rounded-md border border-input bg-background px-2 text-right text-[11px] text-foreground shadow-xs focus:ring-2"
                    />
                  </div>
                </div>
              </div>
            </div>
            {!range.valid ? (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-destructive">
                <Clock3 className="size-3" /> End must be after start.
              </p>
            ) : range.multiDay ? (
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-muted px-2.5 py-2 text-[11px] font-medium text-foreground">
                <CalendarRange className="size-3.5 text-primary" />
                Spans {range.dayCount} days
                <span className="text-muted-foreground">
                  · each day stays connected in the calendar
                </span>
              </div>
            ) : null}
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Calendar
              </label>
              <CalendarCollectionSelect
                value={calendarId}
                onValueChange={setCalendarId}
                writableOnly
                ariaLabel="New event calendar"
              />
            </div>
            {selectedCalendar?.source === "lifever" ? (
              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Category
                </label>
                <CalendarCategorySelect
                  calendarId={calendarId}
                  value={categoryId}
                  onValueChange={setCategoryId}
                  ariaLabel="New event category"
                />
              </div>
            ) : null}
          </div>

          {selectedCalendar?.source === "lifever" ? (
            <div className="mt-3 grid items-center gap-3 border-b border-border/60 pb-3 sm:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Event color
                </label>
                <CalendarEventColorControl
                  category={selectedCalendarCategory}
                  value={eventColor}
                  onValueChange={setEventColor}
                />
              </div>

              <CalendarEventAlertToggle
                checked={alertsEnabled}
                onCheckedChange={setAlertsEnabled}
                className="min-h-0 rounded-none border-0 bg-transparent p-0 [&>span:first-child]:hidden"
              />
            </div>
          ) : selectedCalendar?.source === "google" ? (
            <p className="mt-3 text-[10px] leading-4 text-muted-foreground">
              This event will be created in Google Calendar and use that
              calendar’s color.
            </p>
          ) : null}

          <div className="mt-3">
            <label htmlFor={locationId} className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Location <span className="font-normal text-muted-foreground/65">optional</span>
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input id={locationId} value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Add location or call link" className="pl-9" />
            </div>
          </div>

          <div className="mt-3">
            <label htmlFor={notesId} className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Notes <span className="font-normal text-muted-foreground/65">optional</span>
            </label>
            <Textarea id={notesId} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add context" className="min-h-16" />
          </div>
        </form>
        <DialogFooter>
          <Button type="button" size="sm" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={formId} size="sm" disabled={!title.trim() || !range.valid}>
            Add event
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
