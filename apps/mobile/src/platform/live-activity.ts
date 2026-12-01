import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import type { LifeverEvent } from '@/core/model';
import {
  EventLiveActivityFactory,
  type EventLiveActivityProps,
} from '@/widgets/event-live-activity';

const STORAGE_KEY = 'lifever.mobile.event-live-activity.v1';

type PersistedActivity = {
  activityId: string;
  eventId: string;
};

function activityProps(event: LifeverEvent): EventLiveActivityProps {
  return {
    eventId: event.id,
    title: event.title,
    detail: event.location || event.notes || '',
    startAt: new Date(event.startAt).getTime(),
    endAt: new Date(event.endAt).getTime(),
  };
}

async function readPersistedActivity(): Promise<PersistedActivity | null> {
  try {
    const value = await AsyncStorage.getItem(STORAGE_KEY);
    return value ? (JSON.parse(value) as PersistedActivity) : null;
  } catch {
    return null;
  }
}

async function clearPersistedActivity() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export async function reconcileEventLiveActivity(events: LifeverEvent[]) {
  if (Platform.OS !== 'ios') return null;

  const persisted = await readPersistedActivity();
  const instances = EventLiveActivityFactory.getInstances();
  if (!persisted) {
    await Promise.all(instances.map((instance) => instance.end('immediate')));
    return null;
  }

  const instance = instances.find((item) => item.getId() === persisted.activityId);
  const event = events.find((item) => item.id === persisted.eventId);
  if (!instance || !event || new Date(event.endAt).getTime() <= Date.now()) {
    if (instance) await instance.end('immediate');
    await clearPersistedActivity();
    return null;
  }

  await instance.update(activityProps(event), new Date(event.endAt));
  return event.id;
}

export async function startEventLiveActivity(event: LifeverEvent) {
  if (Platform.OS !== 'ios') {
    throw new Error('Live Activities are available on iPhone.');
  }

  const now = Date.now();
  const startsAt = new Date(event.startAt).getTime();
  const endsAt = new Date(event.endAt).getTime();
  if (startsAt > now || endsAt <= now) {
    throw new Error('Live Activities can track an event while it is happening.');
  }

  await Promise.all(
    EventLiveActivityFactory.getInstances().map((instance) => instance.end('immediate')),
  );
  const instance = EventLiveActivityFactory.start(
    activityProps(event),
    `lifever://today?eventId=${encodeURIComponent(event.id)}`,
    new Date(event.endAt),
  );
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ activityId: instance.getId(), eventId: event.id } satisfies PersistedActivity),
  );
  return event.id;
}

export async function stopEventLiveActivity() {
  if (Platform.OS === 'ios') {
    await Promise.all(
      EventLiveActivityFactory.getInstances().map((instance) => instance.end('immediate')),
    );
  }
  await clearPersistedActivity();
}
