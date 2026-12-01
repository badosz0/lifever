import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AppSymbol } from '@/components/symbol';
import { formatRelativeDay, formatTime } from '@/core/date';
import type { LifeverReminder } from '@/core/model';
import { useLifeverStore } from '@/state/lifever-store';

type ReminderRowProps = {
  reminder: LifeverReminder;
  compact?: boolean;
};

export function ReminderRow({ reminder, compact = false }: ReminderRowProps) {
  const { toggleReminder } = useLifeverStore();
  const completed = Boolean(reminder.completedAt);

  return (
    <View className="min-h-[48px] flex-row items-center gap-3 py-2">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: completed }}
        accessibilityLabel={`${completed ? 'Mark incomplete' : 'Complete'} ${reminder.title}`}
        hitSlop={10}
        onPress={() => toggleReminder(reminder.id)}
        className={`h-[23px] w-[23px] items-center justify-center rounded-full border-2 ${
          completed
            ? 'border-lifever bg-lifever'
            : reminder.important
              ? 'border-amber-400'
              : 'border-zinc-300 dark:border-zinc-600'
        } active:scale-[0.92]`}>
        {completed ? <AppSymbol name="checkmark" size={12} color="#FFFFFF" weight="bold" /> : null}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={reminder.title}
        accessibilityHint="Opens reminder details"
        onPress={() => router.push({ pathname: '/reminder/[id]', params: { id: reminder.id } })}
        className="min-w-0 flex-1 flex-row items-center py-1 active:opacity-55">
        <View className="min-w-0 flex-1">
        <Text
          numberOfLines={1}
          className={`text-[16px] font-medium text-ink dark:text-ink-dark ${completed ? 'opacity-40 line-through' : ''}`}>
          {reminder.title}
        </Text>
        {!compact && reminder.dueAt ? (
          <Text className="mt-0.5 text-[13px] text-muted dark:text-muted-dark">
            {formatRelativeDay(reminder.dueAt)} · {formatTime(reminder.dueAt)} · {reminder.list}
          </Text>
        ) : null}
        </View>
        {reminder.important && !completed ? (
          <AppSymbol name="star.fill" size={15} color="#F5B800" />
        ) : null}
        {reminder.source === 'apple' && !compact ? (
          <AppSymbol name="apple.logo" size={13} color="#8E8E93" style={{ marginLeft: 8 }} />
        ) : null}
        <AppSymbol name="chevron.right" size={12} color="#AEAEB2" style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );
}
