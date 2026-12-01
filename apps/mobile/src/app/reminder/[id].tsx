import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { GlassCard } from '@/components/glass-card';
import { SheetToolbar } from '@/components/sheet-toolbar';
import { AppSymbol } from '@/components/symbol';
import { formatLongDay, formatTime } from '@/core/date';
import { useLifeverStore } from '@/state/lifever-store';

export default function ReminderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { deleteItem, reminders, toggleReminder } = useLifeverStore();
  const reminder = reminders.find((item) => item.id === id);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!reminder) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-8 dark:bg-canvas-dark">
        <View className="absolute left-0 right-0 top-0">
          <SheetToolbar onClose={() => router.back()} title="Reminder" />
        </View>
        <AppSymbol name="checklist" size={38} color="#8E8E93" />
        <Text className="mt-4 text-[20px] font-bold text-ink dark:text-ink-dark">Reminder unavailable</Text>
        <Text className="mt-1 text-center text-[14px] leading-5 text-muted dark:text-muted-dark">
          It may have been changed or removed from its list.
        </Text>
      </View>
    );
  }

  const completed = Boolean(reminder.completedAt);
  const dueAt = reminder.dueAt ? new Date(reminder.dueAt) : null;

  const confirmDelete = () => {
    Alert.alert(
      'Delete Reminder?',
      reminder.source === 'apple'
        ? 'This also removes the reminder from Apple Reminders.'
        : 'This removes the reminder from Lifever on every synced device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setDeleting(true);
            setError(null);
            void deleteItem(reminder.id)
              .then(() => router.back())
              .catch((reason: unknown) => {
                setError(
                  reason instanceof Error ? reason.message : 'This reminder could not be deleted.',
                );
                setDeleting(false);
              });
          },
        },
      ],
    );
  };

  return (
    <View collapsable={false} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <SheetToolbar
        action={{
          label: 'Edit',
          disabled: deleting,
          onPress: () =>
            router.push({ pathname: '/capture', params: { id: reminder.id, kind: 'reminder' } }),
        }}
        onClose={() => router.back()}
        title="Reminder"
      />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-12 pt-3"
        showsVerticalScrollIndicator={false}>
        <View className="px-1">
          <View className="flex-row items-center gap-2">
            <View className="rounded-[9px] bg-emerald-500/10 px-2.5 py-1.5">
              <Text className="text-[12px] font-bold text-emerald-600 dark:text-emerald-400">
                {reminder.source === 'apple' ? 'APPLE REMINDERS' : 'LIFEVER'}
              </Text>
            </View>
            {reminder.important ? (
              <View className="flex-row items-center gap-1">
                <AppSymbol name="star.fill" size={12} color="#F5B800" />
                <Text className="text-[12px] font-semibold text-amber-600 dark:text-amber-400">IMPORTANT</Text>
              </View>
            ) : null}
          </View>
          <Text
            className={`mt-4 text-[32px] font-bold leading-[37px] tracking-[-0.8px] text-ink dark:text-ink-dark ${
              completed ? 'opacity-45 line-through' : ''
            }`}>
            {reminder.title}
          </Text>
        </View>

        <GlassCard tintColor="rgba(40,168,107,0.07)" style={{ marginTop: 24 }}>
          <View className="px-5 py-4">
            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-emerald-500/12">
                <AppSymbol name="calendar.badge.clock" size={18} color="#28A86B" />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[13px] text-muted dark:text-muted-dark">Due</Text>
                <Text className="mt-0.5 text-[16px] font-semibold text-ink dark:text-ink-dark">
                  {dueAt ? `${formatLongDay(dueAt)} at ${formatTime(dueAt)}` : 'Anytime'}
                </Text>
              </View>
            </View>
            <View className="my-4 h-px bg-divider dark:bg-divider-dark" />
            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-blue-500/10">
                <AppSymbol name={reminder.source === 'apple' ? 'apple.logo' : 'tray.fill'} size={17} color="#007AFF" />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[13px] text-muted dark:text-muted-dark">List</Text>
                <Text className="mt-0.5 text-[16px] font-semibold text-ink dark:text-ink-dark">
                  {reminder.source === 'apple' ? 'Apple Reminders' : reminder.list}
                </Text>
              </View>
            </View>
          </View>
        </GlassCard>

        {reminder.notes ? (
          <View className="mt-5 rounded-[22px] bg-white/75 px-5 py-4 dark:bg-white/[0.07]">
            <Text className="text-[12px] font-bold uppercase tracking-[0.7px] text-muted dark:text-muted-dark">
              Notes
            </Text>
            <Text className="mt-2 text-[15px] leading-6 text-ink dark:text-ink-dark">{reminder.notes}</Text>
          </View>
        ) : null}

        {reminder.source === 'apple' ? (
          <View className="mt-5 flex-row items-start gap-3 rounded-[18px] bg-blue-500/[0.07] px-4 py-3.5">
            <AppSymbol name="arrow.triangle.2.circlepath" size={16} color="#007AFF" />
            <Text className="flex-1 text-[13px] leading-5 text-muted dark:text-muted-dark">
              Changes are written directly to Apple Reminders and stay in step when Lifever becomes active.
            </Text>
          </View>
        ) : null}

        {error ? (
          <View accessibilityLiveRegion="polite" className="mt-4 flex-row gap-2.5 rounded-[16px] bg-red-500/10 px-4 py-3">
            <AppSymbol name="exclamationmark.circle.fill" size={17} color="#FF453A" />
            <Text className="flex-1 text-[14px] leading-5 text-red-600 dark:text-red-400">{error}</Text>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={completed ? 'Mark reminder incomplete' : 'Complete reminder'}
          disabled={deleting}
          onPress={() => toggleReminder(reminder.id)}
          className={`mt-7 h-14 flex-row items-center justify-center gap-2 rounded-[18px] active:scale-[0.98] ${
            completed ? 'bg-black/[0.06] dark:bg-white/10' : 'bg-lifever'
          }`}>
          <AppSymbol
            name={completed ? 'arrow.uturn.backward' : 'checkmark'}
            size={17}
            color={completed ? '#007AFF' : '#FFFFFF'}
            weight="bold"
          />
          <Text
            className={`text-[16px] font-bold ${
              completed ? 'text-lifever dark:text-lifever-dark' : 'text-white'
            }`}>
            {completed ? 'Mark incomplete' : 'Complete reminder'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={deleting}
          onPress={confirmDelete}
          className="mt-5 h-12 items-center justify-center rounded-[16px] active:opacity-55 disabled:opacity-40">
          <Text className="text-[15px] font-semibold text-red-500">
            {deleting ? 'Deleting…' : 'Delete Reminder'}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
