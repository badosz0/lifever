import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { GlassCard } from '@/components/glass-card';
import { SheetToolbar } from '@/components/sheet-toolbar';
import { AppSymbol, type AppSymbolName } from '@/components/symbol';
import { formatLongDay, formatTime } from '@/core/date';
import { openAppleEvent } from '@/platform/apple-calendar';
import { useLifeverStore } from '@/state/lifever-store';

function DetailRow({
  symbol,
  color,
  title,
  detail,
  onPress,
}: {
  symbol: AppSymbolName;
  color: string;
  title: string;
  detail: string;
  onPress?: () => void;
}) {
  const content = (
    <>
      <View className="h-9 w-9 items-center justify-center rounded-[11px] bg-black/[0.04] dark:bg-white/10">
        <AppSymbol name={symbol} size={16} color={color} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-[13px] text-muted dark:text-muted-dark">{title}</Text>
        <Text className="mt-0.5 text-[15px] font-medium text-ink dark:text-ink-dark">{detail}</Text>
      </View>
      {onPress ? <AppSymbol name="chevron.right" size={12} color="#AEAEB2" /> : null}
    </>
  );

  return onPress ? (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3 py-3 active:opacity-55">
      {content}
    </Pressable>
  ) : (
    <View className="flex-row items-center gap-3 py-3">{content}</View>
  );
}

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { deleteItem, events, liveActivity, refreshApple, toggleLiveActivity } = useLifeverStore();
  const event = events.find((item) => item.id === id);
  const [working, setWorking] = useState<'open' | 'edit' | 'activity' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [screenOpenedAt] = useState(() => Date.now());

  if (!event) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-8 dark:bg-canvas-dark">
        <View className="absolute left-0 right-0 top-0">
          <SheetToolbar onClose={() => router.back()} title="Event" />
        </View>
        <AppSymbol name="calendar.badge.exclamationmark" size={38} color="#8E8E93" />
        <Text className="mt-4 text-[20px] font-bold text-ink dark:text-ink-dark">Event unavailable</Text>
        <Text className="mt-1 text-center text-[14px] leading-5 text-muted dark:text-muted-dark">
          It may have been changed or removed from its calendar.
        </Text>
      </View>
    );
  }

  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  const active = liveActivity.status === 'active' && liveActivity.eventId === event.id;
  const canStartActivity = end.getTime() > screenOpenedAt;

  const run = async (action: 'open' | 'edit' | 'activity') => {
    if (working) return;
    setWorking(action);
    setError(null);
    try {
      if (action === 'activity') await toggleLiveActivity(event);
      else {
        await openAppleEvent(event.id, action === 'edit');
        if (action === 'edit') await refreshApple();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This event could not be opened.');
    } finally {
      setWorking(null);
    }
  };

  const edit = () => {
    if (event.source === 'apple') {
      void run('edit');
      return;
    }
    router.push({ pathname: '/capture', params: { id: event.id, kind: 'event' } });
  };

  const confirmDelete = () => {
    Alert.alert(
      'Delete Event?',
      'This removes the event from Lifever on every synced device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setWorking('delete');
            setError(null);
            void deleteItem(event.id)
              .then(() => router.back())
              .catch((reason: unknown) => {
                setError(reason instanceof Error ? reason.message : 'This event could not be deleted.');
                setWorking(null);
              });
          },
        },
      ],
    );
  };

  const openMaps = event.location
    ? () =>
        void Linking.openURL(
          `https://maps.apple.com/?q=${encodeURIComponent(event.location ?? '')}`,
        )
    : undefined;

  return (
    <View collapsable={false} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <SheetToolbar
        action={
          event.readOnly
            ? undefined
            : { label: 'Edit', onPress: edit, disabled: Boolean(working) }
        }
        onClose={() => router.back()}
        title="Event"
      />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-12 pt-3"
        showsVerticalScrollIndicator={false}>
        <View className="px-1">
          <View className="flex-row items-center gap-2">
            <View className="rounded-[9px] bg-lifever/10 px-2.5 py-1.5 dark:bg-lifever-dark/15">
              <Text className="text-[12px] font-bold text-lifever dark:text-lifever-dark">
                {event.source === 'apple' ? 'APPLE CALENDAR' : 'LIFEVER'}
              </Text>
            </View>
            {event.allDay ? (
              <Text className="text-[12px] font-semibold text-muted dark:text-muted-dark">ALL DAY</Text>
            ) : null}
          </View>
          <Text className="mt-4 text-[32px] font-bold leading-[37px] tracking-[-0.8px] text-ink dark:text-ink-dark">
            {event.title}
          </Text>
        </View>

        <GlassCard tintColor="rgba(0,122,255,0.07)" style={{ marginTop: 24 }}>
          <View className="px-5 py-3">
            <DetailRow
              symbol="calendar"
              color="#007AFF"
              title="Date"
              detail={formatLongDay(start)}
            />
            <View className="h-px bg-divider dark:bg-divider-dark" />
            <DetailRow
              symbol="clock.fill"
              color="#7457F5"
              title="Time"
              detail={event.allDay ? 'All day' : `${formatTime(start)}–${formatTime(end)}`}
            />
            {event.location ? (
              <>
                <View className="h-px bg-divider dark:bg-divider-dark" />
                <DetailRow
                  symbol="location.fill"
                  color="#FF745E"
                  title="Location"
                  detail={event.location}
                  onPress={openMaps}
                />
              </>
            ) : null}
          </View>
        </GlassCard>

        {event.notes ? (
          <View className="mt-5 rounded-[22px] bg-white/75 px-5 py-4 dark:bg-white/[0.07]">
            <Text className="text-[12px] font-bold uppercase tracking-[0.7px] text-muted dark:text-muted-dark">
              Notes
            </Text>
            <Text className="mt-2 text-[15px] leading-6 text-ink dark:text-ink-dark">{event.notes}</Text>
          </View>
        ) : null}

        {event.readOnly ? (
          <View className="mt-5 flex-row items-start gap-3 rounded-[18px] bg-blue-500/[0.07] px-4 py-3.5">
            <AppSymbol name="lock.fill" size={15} color="#007AFF" />
            <Text className="flex-1 text-[13px] leading-5 text-muted dark:text-muted-dark">
              This calendar is read-only. Make changes in the source calendar.
            </Text>
          </View>
        ) : null}

        {error ? (
          <View accessibilityLiveRegion="polite" className="mt-4 flex-row gap-2.5 rounded-[16px] bg-red-500/10 px-4 py-3">
            <AppSymbol name="exclamationmark.circle.fill" size={17} color="#FF453A" />
            <Text className="flex-1 text-[14px] leading-5 text-red-600 dark:text-red-400">{error}</Text>
          </View>
        ) : null}

        <View className="mt-6 gap-2.5">
          {event.source === 'apple' ? (
            <Pressable
              accessibilityRole="button"
              disabled={Boolean(working)}
              onPress={() => void run('open')}
              className="h-14 flex-row items-center justify-center gap-2 rounded-[18px] bg-lifever active:scale-[0.98] disabled:opacity-50">
              <AppSymbol name="calendar" size={17} color="#FFFFFF" />
              <Text className="text-[16px] font-bold text-white">
                {working === 'open' ? 'Opening…' : 'Open in Calendar'}
              </Text>
            </Pressable>
          ) : (
            canStartActivity ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={active ? 'Stop Live Activity' : 'Follow as Live Activity'}
                disabled={Boolean(working)}
                onPress={() => void run('activity')}
                className={`h-14 flex-row items-center justify-center gap-2 rounded-[18px] active:scale-[0.98] disabled:opacity-40 ${
                  active ? 'bg-red-500' : 'bg-lifever'
                }`}>
                <AppSymbol name={active ? 'stop.fill' : 'livephoto'} size={17} color="#FFFFFF" />
                <Text className="text-[16px] font-bold text-white">
                  {working === 'activity'
                    ? 'Updating…'
                    : active
                      ? 'Stop Live Activity'
                      : 'Follow as Live Activity'}
                </Text>
              </Pressable>
            ) : (
              <View className="h-14 flex-row items-center justify-center gap-2 rounded-[18px] bg-black/[0.05] dark:bg-white/10">
                <AppSymbol name="checkmark.circle.fill" size={17} color="#8E8E93" />
                <Text className="text-[15px] font-semibold text-muted dark:text-muted-dark">
                  Event ended at {formatTime(end)}
                </Text>
              </View>
            )
          )}
        </View>

        {event.source === 'lifever' && !event.readOnly ? (
          <Pressable
            accessibilityRole="button"
            disabled={Boolean(working)}
            onPress={confirmDelete}
            className="mt-5 h-12 items-center justify-center rounded-[16px] active:opacity-55 disabled:opacity-40">
            <Text className="text-[15px] font-semibold text-red-500">
              {working === 'delete' ? 'Deleting…' : 'Delete Event'}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}
