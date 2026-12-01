import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  CalendarCategory,
  CalendarCollection,
  UpdateCalendarEvent,
  UpdateReminder,
} from '@lifever/contracts';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useNetworkState } from 'expo-network';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import { formatRelativeDay, formatTime } from '@/core/date';
import type {
  CaptureInput,
  LifeverEvent,
  LifeverReminder,
  LifeverSnapshot,
} from '@/core/model';
import { createSampleSnapshot } from '@/core/sample-data';
import { authClient } from '@/lib/auth-client';
import {
  createAppleScheduleItem,
  deleteAppleScheduleItem,
  getApplePermissionState,
  importAppleSchedule,
  refreshAppleSchedule,
  setAppleReminderCompleted,
  updateAppleScheduleItem,
} from '@/platform/apple-calendar';
import {
  createLifeverEvent,
  createLifeverReminder,
  deleteLifeverEvent,
  deleteLifeverReminder,
  fetchLifeverSnapshot,
  setLifeverReminderCompleted,
  type LifeverRemoteSnapshot,
  updateLifeverEvent,
  updateLifeverReminder,
} from '@/platform/lifever-api';
import {
  reconcileEventLiveActivity,
  startEventLiveActivity,
  stopEventLiveActivity,
} from '@/platform/live-activity';
import {
  cancelReminderNotification,
  scheduleReminderNotification,
} from '@/platform/notifications';
import { DayGlanceWidget, type DayGlanceProps } from '@/widgets/day-glance';

const STORAGE_KEY = 'lifever.mobile.snapshot.v2';
const LEGACY_STORAGE_KEY = 'lifever.mobile.snapshot.v1';
const OUTBOX_KEY = 'lifever.mobile.outbox.v1';
const ONBOARDING_KEY = 'lifever.mobile.onboarding.v1';
const APPLE_INTEGRATION_KEY = 'lifever.mobile.apple-integration.v1';

type IntegrationState = {
  isImporting: boolean;
  calendarGranted: boolean | null;
  remindersGranted: boolean | null;
  lastImportedAt: string | null;
};

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline' | 'error';

export type SyncState = {
  status: SyncStatus;
  lastSyncedAt: string | null;
  error: string | null;
  pendingCount: number;
  calendars: CalendarCollection[];
  categories: CalendarCategory[];
};

export type LiveActivityState = {
  status: 'idle' | 'starting' | 'active' | 'error';
  eventId: string | null;
  error: string | null;
};

type PendingMutationBase = {
  id: string;
  userId: string;
};

type PendingMutation =
  | (PendingMutationBase & {
      kind: 'create-reminder';
      payload: {
        id: string;
        title: string;
        notes?: string;
        dueAt: string | null;
        important: boolean;
      };
    })
  | (PendingMutationBase & {
      kind: 'complete-reminder';
      resourceId: string;
      completed: boolean;
    })
  | (PendingMutationBase & {
      kind: 'update-reminder';
      resourceId: string;
      payload: UpdateReminder;
    })
  | (PendingMutationBase & {
      kind: 'delete-reminder';
      resourceId: string;
    })
  | (PendingMutationBase & {
      kind: 'create-event';
      payload: {
        id: string;
        title: string;
        notes?: string;
        location?: string;
        startAt: string;
        endAt: string;
        allDay: boolean;
      };
    })
  | (PendingMutationBase & {
      kind: 'update-event';
      resourceId: string;
      payload: UpdateCalendarEvent;
    })
  | (PendingMutationBase & {
      kind: 'delete-event';
      resourceId: string;
    });

type PersistedSnapshot = {
  ownerId: string | null;
  snapshot: LifeverSnapshot;
};

type LifeverStore = LifeverSnapshot & {
  hydrated: boolean;
  onboardingCompleted: boolean;
  integration: IntegrationState;
  sync: SyncState;
  liveActivity: LiveActivityState;
  capture: (input: CaptureInput) => Promise<void>;
  updateItem: (id: string, input: CaptureInput) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  toggleReminder: (id: string) => void;
  toggleLiveActivity: (event: LifeverEvent) => Promise<void>;
  importFromApple: () => Promise<void>;
  refreshApple: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  refresh: () => Promise<void>;
};

const StoreContext = createContext<LifeverStore | null>(null);

const initialIntegration: IntegrationState = {
  isImporting: false,
  calendarGranted: null,
  remindersGranted: null,
  lastImportedAt: null,
};

const initialSync: SyncState = {
  status: 'local',
  lastSyncedAt: null,
  error: null,
  pendingCount: 0,
  calendars: [],
  categories: [],
};

const initialLiveActivity: LiveActivityState = {
  status: 'idle',
  eventId: null,
  error: null,
};

function widgetPropsAt(snapshot: LifeverSnapshot, date: Date): DayGlanceProps {
  const nextEvent = [...snapshot.events]
    .filter((event) => new Date(event.endAt).getTime() > date.getTime())
    .sort((left, right) => +new Date(left.startAt) - +new Date(right.startAt))[0];
  const openReminders = snapshot.reminders
    .filter((reminder) => !reminder.completedAt)
    .sort((left, right) => {
      if (!left.dueAt) return 1;
      if (!right.dueAt) return -1;
      return +new Date(left.dueAt) - +new Date(right.dueAt);
    });
  const happeningNow = nextEvent
    ? new Date(nextEvent.startAt).getTime() <= date.getTime()
    : false;

  return {
    dateLabel: formatRelativeDay(date, date),
    nextEvent: nextEvent?.title ?? 'A clear horizon',
    nextEventTime: nextEvent
      ? happeningNow
        ? `Until ${formatTime(nextEvent.endAt)}`
        : formatTime(nextEvent.startAt)
      : 'All clear',
    openCount: openReminders.length,
    topReminder: openReminders[0]?.title ?? 'Nothing waiting',
  };
}

function updateWidget(snapshot: LifeverSnapshot) {
  const now = new Date();
  const horizon = now.getTime() + 36 * 60 * 60 * 1000;
  const boundaryTimes = snapshot.events
    .flatMap((event) => [new Date(event.startAt).getTime(), new Date(event.endAt).getTime()])
    .filter((time) => time > now.getTime() && time <= horizon);
  const entryDates = [
    now,
    ...[...new Set(boundaryTimes)]
      .sort((left, right) => left - right)
      .slice(0, 12)
      .map((time) => new Date(time)),
  ];

  DayGlanceWidget.updateTimeline(
    entryDates.map((date) => ({ date, props: widgetPropsAt(snapshot, date) })),
  );
}

function mergeRemote(current: LifeverSnapshot, remote: LifeverSnapshot): LifeverSnapshot {
  return {
    events: [...current.events.filter((event) => event.source === 'apple'), ...remote.events],
    reminders: [
      ...current.reminders.filter((reminder) => reminder.source === 'apple'),
      ...remote.reminders,
    ],
  };
}

function localSnapshotAfterSignOut(current: LifeverSnapshot) {
  const sample = createSampleSnapshot();
  return {
    events: [...current.events.filter((event) => event.source === 'apple'), ...sample.events],
    reminders: [
      ...current.reminders.filter((reminder) => reminder.source === 'apple'),
      ...sample.reminders,
    ],
  };
}

function syncErrorMessage(reason: unknown) {
  if (reason instanceof Error && reason.message) return reason.message;
  return 'Lifever could not sync right now.';
}

export function LifeverStoreProvider({ children }: PropsWithChildren) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const networkState = useNetworkState();
  const userId = session?.user.id ?? null;
  const [snapshot, setSnapshot] = useState<LifeverSnapshot>(() => createSampleSnapshot());
  const [hydrated, setHydrated] = useState(false);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);
  const [integration, setIntegration] = useState<IntegrationState>(initialIntegration);
  const [sync, setSync] = useState<SyncState>(initialSync);
  const [liveActivity, setLiveActivity] = useState<LiveActivityState>(initialLiveActivity);
  const [outbox, setOutbox] = useState<PendingMutation[]>([]);
  const snapshotRef = useRef(snapshot);
  const outboxRef = useRef(outbox);
  const cacheOwnerRef = useRef<string | null>(null);
  const previousUserRef = useRef<string | null | undefined>(undefined);
  const syncInFlightRef = useRef<Promise<void> | null>(null);
  const syncRequestedRef = useRef(false);
  const runSyncRef = useRef<(() => Promise<void> | void) | null>(null);
  const appleRefreshInFlightRef = useRef<Promise<void> | null>(null);
  const appleHydrationRefreshStartedRef = useRef(false);

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  const replaceOutbox = useCallback((next: PendingMutation[]) => {
    outboxRef.current = next;
    setOutbox(next);
  }, []);

  const enqueueMutation = useCallback(
    (mutation: PendingMutation) => {
      let next = outboxRef.current;
      if (
        mutation.kind === 'complete-reminder' ||
        mutation.kind === 'update-reminder' ||
        mutation.kind === 'update-event'
      ) {
        next = next.filter(
          (item) =>
            !(
              item.kind === mutation.kind &&
              item.userId === mutation.userId &&
              'resourceId' in item &&
              item.resourceId === mutation.resourceId
            ),
        );
      }
      replaceOutbox([...next, mutation]);
    },
    [replaceOutbox],
  );

  useEffect(() => {
    let active = true;
    void Promise.all([
      AsyncStorage.getItem(STORAGE_KEY),
      AsyncStorage.getItem(LEGACY_STORAGE_KEY),
      AsyncStorage.getItem(OUTBOX_KEY),
      AsyncStorage.getItem(ONBOARDING_KEY),
      AsyncStorage.getItem(APPLE_INTEGRATION_KEY),
    ]).then(([stored, legacy, storedOutbox, storedOnboarding, storedIntegration]) => {
      if (!active) return;
      try {
        if (stored) {
          const persisted = JSON.parse(stored) as PersistedSnapshot;
          cacheOwnerRef.current = persisted.ownerId;
          setSnapshot(persisted.snapshot);
        } else if (legacy) {
          setSnapshot(JSON.parse(legacy) as LifeverSnapshot);
        }
      } catch {
        // A corrupt local cache should never keep the app from opening.
      }
      try {
        if (storedOutbox) replaceOutbox(JSON.parse(storedOutbox) as PendingMutation[]);
      } catch {
        replaceOutbox([]);
      }
      setOnboardingCompleted(storedOnboarding === 'complete');
      try {
        if (storedIntegration) {
          const persistedIntegration = JSON.parse(storedIntegration) as {
            lastImportedAt?: string | null;
          };
          setIntegration((current) => ({
            ...current,
            lastImportedAt: persistedIntegration.lastImportedAt ?? null,
          }));
        }
      } catch {
        // Permission state is read from iOS below; stale metadata can be ignored.
      }
      setHydrated(true);
    });

    return () => {
      active = false;
    };
  }, [replaceOutbox]);

  const refreshApplePermissionState = useCallback(async () => {
    try {
      const permissions = await getApplePermissionState();
      setIntegration((current) => ({ ...current, ...permissions }));
    } catch {
      // EventKit can be temporarily unavailable while the app is backgrounded.
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void refreshApplePermissionState();
  }, [hydrated, refreshApplePermissionState]);

  const applyAppleSchedule = useCallback(
    (result: Awaited<ReturnType<typeof refreshAppleSchedule>>) => {
      setSnapshot((current) => ({
        events: [
          ...current.events.filter((event) => event.source !== 'apple'),
          ...result.events,
        ],
        reminders: [
          ...current.reminders.filter((reminder) => reminder.source !== 'apple'),
          ...result.reminders,
        ],
      }));
      setIntegration((current) => ({
        ...current,
        calendarGranted: result.calendarGranted,
        remindersGranted: result.remindersGranted,
        lastImportedAt: new Date().toISOString(),
      }));
    },
    [],
  );

  const refreshFromApple = useCallback(async () => {
    if (appleRefreshInFlightRef.current) return appleRefreshInFlightRef.current;
    const task = refreshAppleSchedule()
      .then(applyAppleSchedule)
      .catch(() => {
        // Keep the last useful snapshot if EventKit is briefly unavailable.
      })
      .finally(() => {
        appleRefreshInFlightRef.current = null;
      });
    appleRefreshInFlightRef.current = task;
    return task;
  }, [applyAppleSchedule]);

  useEffect(() => {
    if (
      !hydrated ||
      !integration.lastImportedAt ||
      appleHydrationRefreshStartedRef.current
    ) {
      return;
    }
    appleHydrationRefreshStartedRef.current = true;
    void refreshFromApple();
  }, [hydrated, integration.lastImportedAt, refreshFromApple]);

  useEffect(() => {
    if (!hydrated || !integration.lastImportedAt) return;
    void AsyncStorage.setItem(
      APPLE_INTEGRATION_KEY,
      JSON.stringify({ lastImportedAt: integration.lastImportedAt }),
    );
  }, [hydrated, integration.lastImportedAt]);

  useEffect(() => {
    if (!hydrated || sessionPending) return;
    cacheOwnerRef.current = userId;
    void AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ownerId: userId, snapshot } satisfies PersistedSnapshot),
    );
    updateWidget(snapshot);
  }, [hydrated, sessionPending, snapshot, userId]);

  useEffect(() => {
    if (!hydrated) return;
    void AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(outbox));
    setSync((current) => ({
      ...current,
      pendingCount: userId ? outbox.filter((item) => item.userId === userId).length : 0,
    }));
  }, [hydrated, outbox, userId]);

  const refreshLiveActivity = useCallback(async () => {
    if (!hydrated) return;
    try {
      const eventId = await reconcileEventLiveActivity(snapshotRef.current.events);
      setLiveActivity({
        status: eventId ? 'active' : 'idle',
        eventId,
        error: null,
      });
    } catch (reason) {
      setLiveActivity({
        status: 'error',
        eventId: null,
        error: syncErrorMessage(reason),
      });
    }
  }, [hydrated]);

  useEffect(() => {
    void refreshLiveActivity();
  }, [refreshLiveActivity, snapshot.events]);

  useEffect(() => {
    if (liveActivity.status !== 'active' || !liveActivity.eventId) return;
    const event = snapshot.events.find((item) => item.id === liveActivity.eventId);
    if (!event) {
      void refreshLiveActivity();
      return;
    }
    const delay = new Date(event.endAt).getTime() - Date.now() + 1_000;
    if (delay <= 0) {
      void refreshLiveActivity();
      return;
    }
    const timer = setTimeout(() => void refreshLiveActivity(), Math.min(delay, 2_147_483_647));
    return () => clearTimeout(timer);
  }, [liveActivity.eventId, liveActivity.status, refreshLiveActivity, snapshot.events]);

  const flushMutation = useCallback(
    async (mutation: PendingMutation, remote: LifeverRemoteSnapshot) => {
      if (mutation.kind === 'create-reminder') {
        await createLifeverReminder(mutation.payload);
        return;
      }
      if (mutation.kind === 'complete-reminder') {
        await setLifeverReminderCompleted(mutation.resourceId, mutation.completed);
        return;
      }
      if (mutation.kind === 'update-reminder') {
        await updateLifeverReminder(mutation.resourceId, mutation.payload);
        return;
      }
      if (mutation.kind === 'delete-reminder') {
        await deleteLifeverReminder(mutation.resourceId);
        return;
      }

      if (mutation.kind === 'update-event') {
        const currentEvent = remote.snapshot.events.find(
          (event) => event.id === mutation.resourceId,
        );
        await updateLifeverEvent(mutation.resourceId, {
          ...mutation.payload,
          ...(currentEvent?.updatedAt ? { baseUpdatedAt: currentEvent.updatedAt } : {}),
        });
        return;
      }
      if (mutation.kind === 'delete-event') {
        await deleteLifeverEvent(mutation.resourceId);
        return;
      }

      const calendar =
        remote.calendars.find((item) => item.writable && item.visible) ??
        remote.calendars.find((item) => item.writable);
      const category = calendar
        ? remote.categories.find((item) => item.calendarId === calendar.id)
        : undefined;
      if (!calendar || !category) {
        throw new Error('A writable Lifever calendar is required before events can sync.');
      }
      await createLifeverEvent({
        ...mutation.payload,
        calendarId: calendar.id,
        categoryId: category.id,
        location: mutation.payload.location ?? '',
        notes: mutation.payload.notes ?? '',
        color: calendar.color,
        alertsEnabled: true,
      });
    },
    [],
  );

  const runSync = useCallback(async () => {
    if (!hydrated || !userId) return;
    if (networkState.isConnected === false || networkState.isInternetReachable === false) {
      setSync((current) => ({ ...current, status: 'offline', error: null }));
      return;
    }
    if (syncInFlightRef.current) {
      syncRequestedRef.current = true;
      return syncInFlightRef.current;
    }

    const task = (async () => {
      setSync((current) => ({ ...current, status: 'syncing', error: null }));
      try {
        let remote = await fetchLifeverSnapshot();
        const pending = outboxRef.current.filter((item) => item.userId === userId);
        for (const mutation of pending) {
          await flushMutation(mutation, remote);
          replaceOutbox(outboxRef.current.filter((item) => item.id !== mutation.id));
        }
        if (pending.length) remote = await fetchLifeverSnapshot();

        const remaining = outboxRef.current.filter((item) => item.userId === userId);
        if (remaining.length) {
          syncRequestedRef.current = true;
          setSync((current) => ({
            ...current,
            status: 'syncing',
            error: null,
            pendingCount: remaining.length,
            calendars: remote.calendars,
            categories: remote.categories,
          }));
        } else {
          setSnapshot((current) => mergeRemote(current, remote.snapshot));
          const syncedAt = new Date().toISOString();
          setSync({
            status: 'synced',
            lastSyncedAt: syncedAt,
            error: null,
            pendingCount: 0,
            calendars: remote.calendars,
            categories: remote.categories,
          });
        }
      } catch (reason) {
        const offline =
          networkState.isConnected === false || networkState.isInternetReachable === false;
        setSync((current) => ({
          ...current,
          status: offline ? 'offline' : 'error',
          error: offline ? null : syncErrorMessage(reason),
          pendingCount: outboxRef.current.filter((item) => item.userId === userId).length,
        }));
      }
    })().finally(() => {
      syncInFlightRef.current = null;
      if (syncRequestedRef.current) {
        syncRequestedRef.current = false;
        setTimeout(() => void runSyncRef.current?.(), 0);
      }
    });
    syncInFlightRef.current = task;
    return task;
  }, [flushMutation, hydrated, networkState.isConnected, networkState.isInternetReachable, replaceOutbox, userId]);
  runSyncRef.current = runSync;

  useEffect(() => {
    if (!hydrated || sessionPending) return;
    const previousUser = previousUserRef.current;
    previousUserRef.current = userId;

    if (!userId) {
      if (cacheOwnerRef.current || previousUser) {
        setSnapshot((current) => localSnapshotAfterSignOut(current));
        cacheOwnerRef.current = null;
      }
      setSync((current) => ({
        ...initialSync,
        pendingCount: 0,
        lastSyncedAt: current.lastSyncedAt,
      }));
      return;
    }

    if (cacheOwnerRef.current && cacheOwnerRef.current !== userId) {
      setSnapshot((current) => ({
        events: current.events.filter((event) => event.source === 'apple'),
        reminders: current.reminders.filter((reminder) => reminder.source === 'apple'),
      }));
    }
    cacheOwnerRef.current = userId;
    void runSync();
  }, [hydrated, runSync, sessionPending, userId]);

  useEffect(() => {
    if (!userId || !networkState.isConnected || networkState.isInternetReachable === false) return;
    void runSync();
  }, [networkState.isConnected, networkState.isInternetReachable, runSync, userId]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      if (userId) void runSync();
      void refreshLiveActivity();
      void refreshApplePermissionState();
      if (integration.lastImportedAt) void refreshFromApple();
    });
    return () => subscription.remove();
  }, [
    integration.lastImportedAt,
    refreshApplePermissionState,
    refreshFromApple,
    refreshLiveActivity,
    runSync,
    userId,
  ]);

  const capture = useCallback(
    async (input: CaptureInput) => {
      const startsAt = input.startsAt;
      if (input.destination === 'apple') {
        const item = await createAppleScheduleItem(input);
        setSnapshot((current) =>
          input.kind === 'reminder'
            ? { ...current, reminders: [item as LifeverReminder, ...current.reminders] }
            : { ...current, events: [...current.events, item as LifeverEvent] },
        );
        setIntegration((current) => ({
          ...current,
          calendarGranted: input.kind === 'event' ? true : current.calendarGranted,
          remindersGranted: input.kind === 'reminder' ? true : current.remindersGranted,
          lastImportedAt: new Date().toISOString(),
        }));
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return;
      }

      if (input.kind === 'reminder') {
        const reminder: LifeverReminder = {
          id: randomUUID(),
          title: input.title.trim(),
          notes: input.notes?.trim() || undefined,
          dueAt: input.hasDate === false ? null : startsAt.toISOString(),
          completedAt: null,
          important: Boolean(input.important),
          list: 'Inbox',
          source: 'lifever',
        };
        setSnapshot((current) => ({
          ...current,
          reminders: [reminder, ...current.reminders],
        }));
        if (userId) {
          enqueueMutation({
            id: randomUUID(),
            userId,
            kind: 'create-reminder',
            payload: {
              id: reminder.id,
              title: reminder.title,
              notes: reminder.notes,
              dueAt: reminder.dueAt,
              important: reminder.important,
            },
          });
          void runSync();
        }
        if (reminder.dueAt) {
          await scheduleReminderNotification(reminder.id, reminder.title, startsAt);
        }
      } else {
        const event: LifeverEvent = {
          id: randomUUID(),
          title: input.title.trim(),
          notes: input.notes?.trim() || undefined,
          location: input.location?.trim() || undefined,
          startAt: startsAt.toISOString(),
          endAt: (input.endsAt ?? new Date(startsAt.getTime() + 60 * 60 * 1000)).toISOString(),
          allDay: false,
          color: 'blue',
          source: 'lifever',
        };
        setSnapshot((current) => ({
          ...current,
          events: [...current.events, event],
        }));
        if (userId) {
          enqueueMutation({
            id: randomUUID(),
            userId,
            kind: 'create-event',
            payload: {
              id: event.id,
              title: event.title,
              notes: event.notes,
              location: event.location,
              startAt: event.startAt,
              endAt: event.endAt,
              allDay: event.allDay,
            },
          });
          void runSync();
        }
      }

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    [enqueueMutation, runSync, userId],
  );

  const updateItem = useCallback(
    async (id: string, input: CaptureInput) => {
      const reminder = snapshotRef.current.reminders.find((item) => item.id === id);
      if (reminder) {
        if (input.kind !== 'reminder') throw new Error('This item is a reminder.');
        const dueAt = input.hasDate === false ? null : input.startsAt.toISOString();
        const updated: LifeverReminder = {
          ...reminder,
          title: input.title.trim(),
          notes: input.notes?.trim() || undefined,
          dueAt,
          important: reminder.source === 'lifever' ? Boolean(input.important) : reminder.important,
        };

        if (reminder.source === 'apple') {
          await updateAppleScheduleItem(id, input);
          setIntegration((current) => ({
            ...current,
            remindersGranted: true,
            lastImportedAt: new Date().toISOString(),
          }));
        }
        setSnapshot((current) => ({
          ...current,
          reminders: current.reminders.map((item) => (item.id === id ? updated : item)),
        }));

        if (reminder.source === 'lifever') {
          if (userId) {
            enqueueMutation({
              id: randomUUID(),
              userId,
              kind: 'update-reminder',
              resourceId: id,
              payload: {
                title: updated.title,
                notes: updated.notes ?? null,
                dueAt: updated.dueAt,
                important: updated.important,
              },
            });
            void runSync();
          }
          if (!updated.dueAt || updated.completedAt) {
            await cancelReminderNotification(id);
          } else {
            await scheduleReminderNotification(id, updated.title, new Date(updated.dueAt));
          }
        }

        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return;
      }

      const event = snapshotRef.current.events.find((item) => item.id === id);
      if (!event) throw new Error('This item is no longer available.');
      if (input.kind !== 'event') throw new Error('This item is an event.');
      if (event.readOnly) throw new Error('You only have read access to this event.');
      const updated: LifeverEvent = {
        ...event,
        title: input.title.trim(),
        notes: input.notes?.trim() || undefined,
        location: input.location?.trim() || undefined,
        startAt: input.startsAt.toISOString(),
        endAt: (input.endsAt ?? new Date(input.startsAt.getTime() + 60 * 60 * 1000)).toISOString(),
      };

      if (event.source === 'apple') {
        await updateAppleScheduleItem(id, input);
        setIntegration((current) => ({
          ...current,
          calendarGranted: true,
          lastImportedAt: new Date().toISOString(),
        }));
      }
      setSnapshot((current) => ({
        ...current,
        events: current.events.map((item) => (item.id === id ? updated : item)),
      }));
      if (event.source === 'lifever' && userId) {
        enqueueMutation({
          id: randomUUID(),
          userId,
          kind: 'update-event',
          resourceId: id,
          payload: {
            title: updated.title,
            notes: updated.notes ?? '',
            location: updated.location ?? '',
            startAt: updated.startAt,
            endAt: updated.endAt,
            allDay: updated.allDay,
          },
        });
        void runSync();
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    [enqueueMutation, runSync, userId],
  );

  const deleteItem = useCallback(
    async (id: string) => {
      const reminder = snapshotRef.current.reminders.find((item) => item.id === id);
      if (reminder) {
        if (reminder.source === 'apple') {
          await deleteAppleScheduleItem(id);
          setIntegration((current) => ({
            ...current,
            remindersGranted: true,
            lastImportedAt: new Date().toISOString(),
          }));
        }
        setSnapshot((current) => ({
          ...current,
          reminders: current.reminders.filter((item) => item.id !== id),
        }));
        await cancelReminderNotification(id);
        if (reminder.source === 'lifever' && userId) {
          enqueueMutation({
            id: randomUUID(),
            userId,
            kind: 'delete-reminder',
            resourceId: id,
          });
          void runSync();
        }
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return;
      }

      const event = snapshotRef.current.events.find((item) => item.id === id);
      if (!event) throw new Error('This item is no longer available.');
      if (event.readOnly) throw new Error('You only have read access to this event.');
      if (event.source === 'apple') {
        await deleteAppleScheduleItem(id);
        setIntegration((current) => ({
          ...current,
          calendarGranted: true,
          lastImportedAt: new Date().toISOString(),
        }));
      }
      if (liveActivity.eventId === id) {
        await stopEventLiveActivity();
        setLiveActivity(initialLiveActivity);
      }
      setSnapshot((current) => ({
        ...current,
        events: current.events.filter((item) => item.id !== id),
      }));
      if (event.source === 'lifever' && userId) {
        enqueueMutation({
          id: randomUUID(),
          userId,
          kind: 'delete-event',
          resourceId: id,
        });
        void runSync();
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    [enqueueMutation, liveActivity.eventId, runSync, userId],
  );

  const toggleReminder = useCallback(
    (id: string) => {
      const reminder = snapshotRef.current.reminders.find((item) => item.id === id);
      if (!reminder) return;
      const completed = !reminder.completedAt;
      setSnapshot((current) => ({
        ...current,
        reminders: current.reminders.map((item) =>
          item.id === id
            ? { ...item, completedAt: completed ? new Date().toISOString() : null }
            : item,
        ),
      }));
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (reminder.source === 'apple') {
        void setAppleReminderCompleted(id, completed).catch(() => {
          // The local state remains responsive if EventKit changes underneath us.
        });
      } else if (userId) {
        enqueueMutation({
          id: randomUUID(),
          userId,
          kind: 'complete-reminder',
          resourceId: id,
          completed,
        });
        void runSync();
      }
      if (reminder.source === 'lifever') {
        if (completed || !reminder.dueAt) {
          void cancelReminderNotification(id);
        } else {
          void scheduleReminderNotification(id, reminder.title, new Date(reminder.dueAt));
        }
      }
    },
    [enqueueMutation, runSync, userId],
  );

  const toggleLiveActivity = useCallback(
    async (event: LifeverEvent) => {
      setLiveActivity((current) => ({ ...current, status: 'starting', error: null }));
      try {
        if (liveActivity.status === 'active' && liveActivity.eventId === event.id) {
          await stopEventLiveActivity();
          setLiveActivity(initialLiveActivity);
        } else {
          const eventId = await startEventLiveActivity(event);
          setLiveActivity({ status: 'active', eventId, error: null });
        }
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (reason) {
        const error = syncErrorMessage(reason);
        setLiveActivity({ status: 'error', eventId: null, error });
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        throw new Error(error);
      }
    },
    [liveActivity.eventId, liveActivity.status],
  );

  const importFromApple = useCallback(async () => {
    setIntegration((current) => ({ ...current, isImporting: true }));
    try {
      const result = await importAppleSchedule();
      applyAppleSchedule(result);
      setIntegration((current) => ({ ...current, isImporting: false }));
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setIntegration((current) => ({ ...current, isImporting: false }));
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      throw new Error('Lifever could not import your Apple schedule.');
    }
  }, [applyAppleSchedule]);

  const completeOnboarding = useCallback(async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'complete');
    setOnboardingCompleted(true);
  }, []);

  const value = useMemo<LifeverStore>(
    () => ({
      ...snapshot,
      hydrated,
      onboardingCompleted,
      integration,
      sync,
      liveActivity,
      capture,
      updateItem,
      deleteItem,
      toggleReminder,
      toggleLiveActivity,
      importFromApple,
      refreshApple: refreshFromApple,
      completeOnboarding,
      refresh: runSync,
    }),
    [
      capture,
      completeOnboarding,
      deleteItem,
      hydrated,
      importFromApple,
      integration,
      liveActivity,
      onboardingCompleted,
      runSync,
      refreshFromApple,
      snapshot,
      sync,
      toggleLiveActivity,
      toggleReminder,
      updateItem,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useLifeverStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useLifeverStore must be used inside LifeverStoreProvider');
  return value;
}
