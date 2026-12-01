import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { EventCard } from '@/components/event-card';
import { GlassCard } from '@/components/glass-card';
import { ReminderRow } from '@/components/reminder-row';
import { SectionHeader } from '@/components/section-header';
import { AppSymbol } from '@/components/symbol';
import { formatLongDay, formatTime, isSameDay } from '@/core/date';
import { useLifeverStore } from '@/state/lifever-store';

function SettingsButton() {
  return (
    <Pressable
      accessibilityLabel="Open settings"
      accessibilityRole="button"
      hitSlop={10}
      onPress={() => router.push('/settings')}
      className="active:opacity-45">
      <AppSymbol name="person.crop.circle" size={27} color="#007AFF" weight="regular" />
    </Pressable>
  );
}

function useMinuteNow() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    const delayUntilNextMinute = 60_000 - (Date.now() % 60_000) + 50;
    const timeout = setTimeout(() => {
      setNow(new Date());
      interval = setInterval(() => setNow(new Date()), 60_000);
    }, delayUntilNextMinute);

    return () => {
      clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, []);

  return now;
}

export default function TodayScreen() {
  const { events, liveActivity, reminders, toggleLiveActivity } = useLifeverStore();
  const now = useMinuteNow();
  const todaysEvents = events
    .filter((event) => isSameDay(event.startAt, now))
    .sort((left, right) => +new Date(left.startAt) - +new Date(right.startAt));
  const nextEvent = todaysEvents.find((event) => new Date(event.endAt).getTime() > now.getTime());
  const openReminders = reminders
    .filter((reminder) => !reminder.completedAt)
    .sort((left, right) => {
      if (left.important !== right.important) return left.important ? -1 : 1;
      if (!left.dueAt) return 1;
      if (!right.dueAt) return -1;
      return +new Date(left.dueAt) - +new Date(right.dueAt);
    });
  const happeningNow = nextEvent ? new Date(nextEvent.startAt).getTime() <= now.getTime() : false;
  const minutesUntil = nextEvent
    ? Math.max(0, Math.round((new Date(nextEvent.startAt).getTime() - now.getTime()) / 60_000))
    : 0;
  const trackedLive =
    Boolean(nextEvent) &&
    liveActivity.status === 'active' &&
    liveActivity.eventId === nextEvent?.id;
  const liveActivityBusy = liveActivity.status === 'starting';

  const changeLiveActivity = async () => {
    if (!nextEvent) return;
    try {
      await toggleLiveActivity(nextEvent);
    } catch (reason) {
      Alert.alert(
        'Live Activity unavailable',
        reason instanceof Error ? reason.message : 'Lifever could not update the Live Activity.',
      );
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Today', headerRight: SettingsButton }} />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-44"
        showsVerticalScrollIndicator={false}>
        <View className="pt-2">
          <Text className="mb-4 px-1 text-[15px] font-medium text-muted dark:text-muted-dark">
            {formatLongDay(now)}
          </Text>

          <GlassCard tintColor="rgba(0,122,255,0.08)" style={{ minHeight: 196 }}>
            <View className="flex-1 justify-between p-5">
              <View className="flex-row items-start justify-between">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-lifever">
                  <AppSymbol name={happeningNow ? 'waveform' : 'clock.fill'} size={18} color="#FFFFFF" />
                </View>
                {happeningNow && nextEvent ? (
                  <Pressable
                    accessibilityLabel={trackedLive ? 'End Live Activity' : 'Start Live Activity'}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: liveActivityBusy, busy: liveActivityBusy }}
                    disabled={liveActivityBusy}
                    hitSlop={8}
                    onPress={() => void changeLiveActivity()}
                    className="flex-row items-center gap-1.5 rounded-full bg-lifever px-3 py-2 active:scale-[0.97] disabled:opacity-50 dark:bg-lifever-dark">
                    <AppSymbol
                      name={trackedLive ? 'stop.fill' : 'livephoto'}
                      size={11}
                      color="#FFFFFF"
                    />
                    <Text className="text-[12px] font-bold text-white">
                      {liveActivityBusy ? 'Starting…' : trackedLive ? 'Stop live' : 'Track live'}
                    </Text>
                  </Pressable>
                ) : (
                  <View className="rounded-full bg-white/50 px-3 py-1.5 dark:bg-white/10">
                    <Text className="text-[12px] font-semibold text-muted dark:text-muted-dark">
                      {openReminders.length} open
                    </Text>
                  </View>
                )}
              </View>

              <View className="mt-7">
                <Text className="text-[13px] font-semibold uppercase tracking-[0.9px] text-lifever dark:text-lifever-dark">
                  {nextEvent ? (happeningNow ? 'Happening now' : 'Next up') : 'Your day is clear'}
                </Text>
                <Text className="mt-1 text-[27px] font-bold tracking-[-0.7px] text-ink dark:text-ink-dark">
                  {nextEvent?.title ?? 'Room to breathe'}
                </Text>
                <Text className="mt-1 text-[15px] text-muted dark:text-muted-dark">
                  {nextEvent
                    ? happeningNow
                      ? `Until ${formatTime(nextEvent.endAt)}`
                      : minutesUntil < 60
                        ? `In ${minutesUntil} min · ${formatTime(nextEvent.startAt)}`
                        : `${formatTime(nextEvent.startAt)}${nextEvent.location ? ` · ${nextEvent.location}` : ''}`
                    : 'Nothing else needs your attention right now.'}
                </Text>
              </View>
            </View>
          </GlassCard>

          <View className="mt-7">
            <SectionHeader
              title="Schedule"
              detail={`${todaysEvents.length} ${todaysEvents.length === 1 ? 'event' : 'events'}`}
              onPress={() => router.push('/calendar')}
            />
            {todaysEvents.length ? (
              todaysEvents.slice(0, 3).map((event) => <EventCard event={event} key={event.id} />)
            ) : (
              <View className="items-center rounded-[22px] bg-white/70 px-5 py-8 dark:bg-white/[0.06]">
                <AppSymbol name="calendar.badge.checkmark" size={27} color="#28A86B" />
                <Text className="mt-2 text-[15px] font-semibold text-ink dark:text-ink-dark">
                  No plans on the calendar
                </Text>
              </View>
            )}
          </View>

          <View className="mt-6">
            <SectionHeader
              title="Reminders"
              detail={`${openReminders.length} left`}
              onPress={() => router.push('/reminders')}
            />
            <View className="rounded-[22px] bg-white/75 px-4 dark:bg-white/[0.06]">
              {openReminders.slice(0, 4).map((reminder, index) => (
                <View
                  key={reminder.id}
                  className={index ? 'border-t border-divider dark:border-divider-dark' : ''}>
                  <ReminderRow reminder={reminder} compact />
                </View>
              ))}
              {!openReminders.length ? (
                <View className="items-center py-8">
                  <AppSymbol name="checkmark.circle.fill" size={29} color="#28A86B" />
                  <Text className="mt-2 text-[15px] font-semibold text-ink dark:text-ink-dark">
                    All caught up
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>
    </>
  );
}
