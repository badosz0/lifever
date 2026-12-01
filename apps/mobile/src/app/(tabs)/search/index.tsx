import { Stack } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { useMemo, useState } from 'react';

import { EventCard } from '@/components/event-card';
import { ReminderRow } from '@/components/reminder-row';
import { SectionHeader } from '@/components/section-header';
import { AppSymbol } from '@/components/symbol';
import { useLifeverStore } from '@/state/lifever-store';

export default function SearchScreen() {
  const { events, reminders } = useLifeverStore();
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matchingReminders = useMemo(
    () =>
      reminders.filter((reminder) =>
        [reminder.title, reminder.notes, reminder.list]
          .filter(Boolean)
          .some((value) => value!.toLocaleLowerCase().includes(normalizedQuery)),
      ),
    [normalizedQuery, reminders],
  );
  const matchingEvents = useMemo(
    () =>
      events.filter((event) =>
        [event.title, event.location, event.notes]
          .filter(Boolean)
          .some((value) => value!.toLocaleLowerCase().includes(normalizedQuery)),
      ),
    [events, normalizedQuery],
  );
  const resultCount = matchingReminders.length + matchingEvents.length;

  return (
    <>
      <Stack.Screen options={{ title: 'Search' }} />
      <Stack.SearchBar
        placement="automatic"
        placeholder="Reminders, events, places"
        hideWhenScrolling={false}
        onChangeText={(event) => setQuery(event.nativeEvent.text)}
      />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-44 pt-3"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}>
        {!normalizedQuery ? (
          <View className="items-center px-8 py-24">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-lifever/10">
              <AppSymbol name="magnifyingglass" size={29} color="#007AFF" />
            </View>
            <Text className="mt-5 text-[21px] font-bold tracking-[-0.3px] text-ink dark:text-ink-dark">
              Find anything
            </Text>
            <Text className="mt-2 text-center text-[15px] leading-5 text-muted dark:text-muted-dark">
              Search across your schedule and reminders without remembering where you put something.
            </Text>
          </View>
        ) : (
          <>
            <Text className="mb-5 px-1 text-[14px] font-medium text-muted dark:text-muted-dark">
              {resultCount} {resultCount === 1 ? 'result' : 'results'} for “{query.trim()}”
            </Text>
            {matchingEvents.length ? (
              <View className="mb-6">
                <SectionHeader title="Events" detail={String(matchingEvents.length)} />
                {matchingEvents.map((event) => (
                  <EventCard event={event} key={event.id} showDay />
                ))}
              </View>
            ) : null}
            {matchingReminders.length ? (
              <View>
                <SectionHeader title="Reminders" detail={String(matchingReminders.length)} />
                <View className="rounded-[22px] bg-white/75 px-4 dark:bg-white/[0.06]">
                  {matchingReminders.map((reminder, index) => (
                    <View
                      key={reminder.id}
                      className={index ? 'border-t border-divider dark:border-divider-dark' : ''}>
                      <ReminderRow reminder={reminder} />
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
            {!resultCount ? (
              <View className="items-center px-8 py-20">
                <AppSymbol name="sparkle.magnifyingglass" size={39} color="#8E8E93" />
                <Text className="mt-4 text-[18px] font-bold text-ink dark:text-ink-dark">No match yet</Text>
                <Text className="mt-1 text-center text-[14px] leading-5 text-muted dark:text-muted-dark">
                  Try a title, list, location, or a word from your notes.
                </Text>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </>
  );
}
