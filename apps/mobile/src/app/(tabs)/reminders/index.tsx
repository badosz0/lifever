import { router, Stack } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ReminderRow } from '@/components/reminder-row';
import { SectionHeader } from '@/components/section-header';
import { AppSymbol } from '@/components/symbol';
import { addDays, isSameDay, startOfDay } from '@/core/date';
import type { LifeverReminder } from '@/core/model';
import { useLifeverStore } from '@/state/lifever-store';

function AddButton() {
  return (
    <Pressable
      accessibilityLabel="Add reminder"
      accessibilityRole="button"
      hitSlop={10}
      onPress={() => router.push('/capture')}
      className="active:opacity-45">
      <AppSymbol name="plus" size={21} color="#007AFF" weight="bold" />
    </Pressable>
  );
}

function ReminderGroup({ title, reminders }: { title: string; reminders: LifeverReminder[] }) {
  if (!reminders.length) return null;
  return (
    <View className="mb-6">
      <SectionHeader title={title} detail={String(reminders.length)} />
      <View className="rounded-[22px] bg-white/75 px-4 dark:bg-white/[0.06]">
        {reminders.map((reminder, index) => (
          <View
            key={reminder.id}
            className={index ? 'border-t border-divider dark:border-divider-dark' : ''}>
            <ReminderRow reminder={reminder} />
          </View>
        ))}
      </View>
    </View>
  );
}

export default function RemindersScreen() {
  const { reminders } = useLifeverStore();
  const now = new Date();
  const todayStart = startOfDay(now);
  const tomorrow = addDays(todayStart, 1);
  const open = reminders.filter((reminder) => !reminder.completedAt);
  const byDueAt = (left: LifeverReminder, right: LifeverReminder) =>
    new Date(left.dueAt!).getTime() - new Date(right.dueAt!).getTime();
  const overdue = open
    .filter(
      (reminder) =>
        reminder.dueAt && new Date(reminder.dueAt).getTime() < todayStart.getTime(),
    )
    .sort(byDueAt);
  const today = open
    .filter((reminder) => reminder.dueAt && isSameDay(reminder.dueAt, now))
    .sort(byDueAt);
  const upcoming = open
    .filter(
      (reminder) => reminder.dueAt && new Date(reminder.dueAt).getTime() >= tomorrow.getTime(),
    )
    .sort(byDueAt);
  const anytime = open.filter((reminder) => !reminder.dueAt);
  const completed = reminders
    .filter((reminder) => reminder.completedAt)
    .sort(
      (left, right) =>
        new Date(right.completedAt!).getTime() - new Date(left.completedAt!).getTime(),
    );

  return (
    <>
      <Stack.Screen options={{ title: 'Reminders', headerRight: AddButton }} />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-44 pt-2"
        showsVerticalScrollIndicator={false}>
        <View>
          <ReminderGroup title="Overdue" reminders={overdue} />
          <ReminderGroup title="Today" reminders={today} />
          <ReminderGroup title="Upcoming" reminders={upcoming} />
          <ReminderGroup title="Anytime" reminders={anytime} />
          <ReminderGroup title="Completed" reminders={completed} />
          {!reminders.length ? (
            <View className="items-center px-8 py-16">
              <AppSymbol name="checklist" size={46} color="#8E8E93" />
              <Text className="mt-4 text-[20px] font-bold text-ink dark:text-ink-dark">No reminders yet</Text>
              <Text className="mt-1 text-center text-[15px] leading-5 text-muted dark:text-muted-dark">
                Tap the plus button to add your first one.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </>
  );
}
