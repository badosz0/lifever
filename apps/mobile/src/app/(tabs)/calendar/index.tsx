import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useMemo, useState } from 'react';

import { EventCard } from '@/components/event-card';
import { SectionHeader } from '@/components/section-header';
import { AppSymbol } from '@/components/symbol';
import { addDays, formatLongDay, formatShortWeekday, isSameDay, startOfDay } from '@/core/date';
import { useLifeverStore } from '@/state/lifever-store';

function AddEventButton() {
  return (
    <Pressable
      accessibilityLabel="Add event"
      accessibilityRole="button"
      hitSlop={10}
      onPress={() => router.push('/capture?kind=event')}
      className="active:opacity-45">
      <AppSymbol name="plus" size={21} color="#007AFF" weight="bold" />
    </Pressable>
  );
}

const pressSpring = {
  damping: 18,
  mass: 0.7,
  stiffness: 360,
  reduceMotion: ReduceMotion.System,
};

type DayButtonProps = {
  day: Date;
  selected: boolean;
  today: boolean;
  onPress: () => void;
};

function DayButton({ day, selected, today, onPress }: DayButtonProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={formatLongDay(day)}
        onPress={onPress}
        onPressIn={() => {
          scale.set(withSpring(0.95, pressSpring));
        }}
        onPressOut={() => {
          scale.set(withSpring(1, pressSpring));
        }}
        className={`h-[72px] w-[52px] items-center justify-center rounded-[18px] ${
          selected ? 'bg-lifever' : 'bg-white/70 dark:bg-white/[0.06]'
        }`}>
        <Text
          className={`text-[11px] font-semibold uppercase ${
            selected ? 'text-white/75' : 'text-muted dark:text-muted-dark'
          }`}>
          {formatShortWeekday(day)}
        </Text>
        <Text
          className={`mt-1 text-[20px] font-bold ${
            selected ? 'text-white' : today ? 'text-lifever' : 'text-ink dark:text-ink-dark'
          }`}>
          {day.getDate()}
        </Text>
        {today ? (
          <View className={`mt-1 h-1 w-1 rounded-full ${selected ? 'bg-white' : 'bg-lifever'}`} />
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

export default function CalendarScreen() {
  const { events } = useLifeverStore();
  const [selectedDay, setSelectedDay] = useState(() => startOfDay(new Date()));
  const days = useMemo(
    () => Array.from({ length: 11 }, (_, index) => addDays(startOfDay(new Date()), index - 3)),
    [],
  );
  const selectedEvents = events
    .filter((event) => isSameDay(event.startAt, selectedDay))
    .sort((left, right) => +new Date(left.startAt) - +new Date(right.startAt));

  const chooseDay = (day: Date) => {
    setSelectedDay(day);
    void Haptics.selectionAsync();
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Calendar', headerRight: AddEventButton }} />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="pb-44"
        showsVerticalScrollIndicator={false}>
        <ScrollView
          horizontal
          contentContainerClassName="gap-2 px-4 py-2"
          showsHorizontalScrollIndicator={false}>
          {days.map((day) => {
            const selected = isSameDay(day, selectedDay);
            const today = isSameDay(day, new Date());
            return (
              <DayButton
                key={day.toISOString()}
                day={day}
                selected={selected}
                today={today}
                onPress={() => chooseDay(day)}
              />
            );
          })}
        </ScrollView>

        <View className="mt-5 px-4">
          <View className="mb-5 flex-row items-end justify-between px-1">
            <View>
              <Text className="text-[25px] font-bold tracking-[-0.5px] text-ink dark:text-ink-dark">
                {isSameDay(selectedDay, new Date()) ? 'Today' : formatShortWeekday(selectedDay)}
              </Text>
              <Text className="mt-0.5 text-[14px] text-muted dark:text-muted-dark">
                {new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric' }).format(selectedDay)}
              </Text>
            </View>
            <Text className="text-[13px] font-medium text-muted dark:text-muted-dark">
              {selectedEvents.length} {selectedEvents.length === 1 ? 'event' : 'events'}
            </Text>
          </View>

          <SectionHeader title="Agenda" />
          {selectedEvents.map((event) => (
            <EventCard event={event} key={event.id} />
          ))}
          {!selectedEvents.length ? (
            <View className="items-center rounded-[24px] bg-white/70 px-7 py-12 dark:bg-white/[0.06]">
              <AppSymbol name="calendar.badge.checkmark" size={38} color="#28A86B" />
              <Text className="mt-3 text-[18px] font-bold text-ink dark:text-ink-dark">A spacious day</Text>
              <Text className="mt-1 text-center text-[14px] leading-5 text-muted dark:text-muted-dark">
                No events here. Keep the space or add something worth looking forward to.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </>
  );
}
