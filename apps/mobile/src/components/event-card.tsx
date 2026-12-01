import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AppSymbol } from '@/components/symbol';
import { formatTime } from '@/core/date';
import type { EventColor, LifeverEvent } from '@/core/model';

const palettes: Record<EventColor, { line: string; surface: string; darkSurface: string }> = {
  blue: { line: '#007AFF', surface: 'bg-blue-50', darkSurface: 'dark:bg-blue-950/50' },
  coral: { line: '#FF745E', surface: 'bg-orange-50', darkSurface: 'dark:bg-orange-950/40' },
  purple: { line: '#7457F5', surface: 'bg-violet-50', darkSurface: 'dark:bg-violet-950/40' },
  green: { line: '#28A86B', surface: 'bg-emerald-50', darkSurface: 'dark:bg-emerald-950/40' },
};

type EventCardProps = {
  event: LifeverEvent;
  showDay?: boolean;
};

export function EventCard({ event, showDay = false }: EventCardProps) {
  const palette = palettes[event.color];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${formatTime(event.startAt)}`}
      accessibilityHint="Opens event details"
      onPress={() => router.push({ pathname: '/event/[id]', params: { id: event.id } })}
      className={`mb-2 min-h-[78px] flex-row overflow-hidden rounded-[20px] ${palette.surface} ${palette.darkSurface} active:opacity-65`}>
      <View style={{ width: 4, backgroundColor: palette.line }} />
      <View className="flex-1 px-4 py-3">
        <View className="flex-row items-start justify-between gap-3">
          <Text className="flex-1 text-[16px] font-semibold text-ink dark:text-ink-dark">
            {event.title}
          </Text>
          <Text className="text-[13px] font-semibold" style={{ color: palette.line }}>
            {formatTime(event.startAt)}
          </Text>
        </View>
        <View className="mt-1 flex-row items-center gap-1.5">
          {event.location ? <AppSymbol name="location.fill" size={11} color="#7A7E89" /> : null}
          <Text numberOfLines={1} className="text-[13px] text-muted dark:text-muted-dark">
            {showDay
              ? new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' }).format(
                  new Date(event.startAt),
                )
              : event.location || event.notes || `${formatTime(event.startAt)}–${formatTime(event.endAt)}`}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
