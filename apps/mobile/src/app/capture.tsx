import { DateTimePicker as NativeDateTimePicker } from '@expo/ui/community/datetime-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppSymbol, type AppSymbolName } from '@/components/symbol';
import { SheetToolbar } from '@/components/sheet-toolbar';
import { addDays, atTime } from '@/core/date';
import type { CaptureDestination, CaptureKind } from '@/core/model';
import { useLifeverStore } from '@/state/lifever-store';

function roundToNextHour(date: Date) {
  const next = new Date(date);
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return next;
}

export default function CaptureScreen() {
  const params = useLocalSearchParams<{ id?: string; kind?: string; title?: string }>();
  const { capture, events, integration, reminders, updateItem } = useLifeverStore();
  const editingReminder = params.id
    ? reminders.find((reminder) => reminder.id === params.id)
    : undefined;
  const editingEvent = params.id ? events.find((event) => event.id === params.id) : undefined;
  const editingItem = editingReminder ?? editingEvent;
  const editing = Boolean(editingItem);
  const dateOptions = useMemo(() => {
    const now = new Date();
    return [
      { label: 'Later today', value: roundToNextHour(now) },
      { label: 'Tomorrow', value: atTime(addDays(now, 1), 9) },
      { label: 'Next week', value: atTime(addDays(now, 7), 9) },
    ];
  }, []);
  const [kind, setKind] = useState<CaptureKind>(
    editingEvent || params.kind === 'event' ? 'event' : 'reminder',
  );
  const [destination, setDestination] = useState<CaptureDestination>(
    editingItem?.source ?? 'lifever',
  );
  const [title, setTitle] = useState(
    editingItem?.title ?? (typeof params.title === 'string' ? params.title : ''),
  );
  const [notes, setNotes] = useState(editingItem?.notes ?? '');
  const [location, setLocation] = useState(editingEvent?.location ?? '');
  const [hasDate, setHasDate] = useState(editingReminder ? Boolean(editingReminder.dueAt) : true);
  const [important, setImportant] = useState(editingReminder?.important ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [minimumDate] = useState(() => new Date());
  const [startsAt, setStartsAt] = useState(() => {
    if (editingReminder?.dueAt) return new Date(editingReminder.dueAt);
    if (editingEvent) return new Date(editingEvent.startAt);
    return dateOptions[0].value;
  });
  const [endsAt, setEndsAt] = useState(
    () =>
      editingEvent
        ? new Date(editingEvent.endAt)
        : new Date(dateOptions[0].value.getTime() + 60 * 60 * 1000),
  );
  const minimumEndDate = useMemo(
    () => new Date(startsAt.getTime() + 15 * 60 * 1000),
    [startsAt],
  );
  const appleGranted =
    kind === 'reminder' ? integration.remindersGranted : integration.calendarGranted;

  const save = async () => {
    if (!title.trim() || saving) return;
    setError(null);
    setSaving(true);
    try {
      const input = {
        kind,
        destination,
        title,
        notes,
        location,
        startsAt,
        endsAt,
        hasDate,
        important,
      };
      if (editingItem) await updateItem(editingItem.id, input);
      else await capture(input);
      router.back();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Lifever could not save this item.');
    } finally {
      setSaving(false);
    }
  };

  const chooseStart = (nextStart: Date) => {
    const duration = Math.max(endsAt.getTime() - startsAt.getTime(), 15 * 60 * 1000);
    setStartsAt(nextStart);
    setEndsAt(new Date(nextStart.getTime() + duration));
  };

  return (
    <View collapsable={false} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <SheetToolbar
        closeLabel="Cancel"
        onClose={() => router.back()}
        title={
          editing
            ? kind === 'reminder'
              ? 'Edit Reminder'
              : 'Edit Event'
            : kind === 'reminder'
              ? 'New Reminder'
              : 'New Event'
        }
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        collapsable={false}
        className="flex-1 bg-canvas dark:bg-canvas-dark">
        <ScrollView
          className="flex-1"
          style={{ flex: 1 }}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerClassName="px-4 pb-5 pt-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {!editing ? (
            <View className="flex-row rounded-[16px] bg-black/[0.06] p-1 dark:bg-white/10">
              {(['reminder', 'event'] as const).map((option) => {
                const selected = option === kind;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setKind(option);
                      setError(null);
                    }}
                    className={`h-10 flex-1 items-center justify-center rounded-[13px] will-change-variable ${
                      selected ? 'bg-white shadow-sm dark:bg-zinc-700' : ''
                    }`}>
                    <Text
                      className={`text-[14px] font-semibold ${
                        selected
                          ? 'text-ink dark:text-ink-dark'
                          : 'text-muted dark:text-muted-dark'
                      }`}>
                      {option === 'reminder' ? 'Reminder' : 'Event'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <View
            className={`${editing ? '' : 'mt-5'} rounded-[22px] bg-white/80 px-4 dark:bg-white/[0.07]`}>
            <TextInput
              accessibilityLabel={kind === 'reminder' ? 'Reminder title' : 'Event title'}
              autoFocus={!editing}
              enterKeyHint="done"
              onChangeText={setTitle}
              onSubmitEditing={() => void save()}
              placeholder={kind === 'reminder' ? 'What needs doing?' : 'What’s happening?'}
              placeholderTextColor="#8E929E"
              returnKeyType="done"
              value={title}
              className="min-h-16 text-[20px] font-semibold text-ink dark:text-ink-dark"
            />
            <View className="h-px bg-divider dark:bg-divider-dark" />
            {kind === 'event' ? (
              <>
                <TextInput
                  accessibilityLabel="Location"
                  onChangeText={setLocation}
                  placeholder="Location (optional)"
                  placeholderTextColor="#8E929E"
                  returnKeyType="next"
                  value={location}
                  className="min-h-14 text-[16px] text-ink dark:text-ink-dark"
                />
                <View className="h-px bg-divider dark:bg-divider-dark" />
              </>
            ) : null}
            <TextInput
              accessibilityLabel="Notes"
              multiline
              onChangeText={setNotes}
              placeholder="Notes (optional)"
              placeholderTextColor="#8E929E"
              textAlignVertical="top"
              value={notes}
              className="min-h-24 py-4 text-[16px] leading-5 text-ink dark:text-ink-dark"
            />
          </View>

          <Text className="mb-2 ml-1 mt-6 text-[13px] font-semibold uppercase tracking-[0.8px] text-muted dark:text-muted-dark">
            {kind === 'reminder' ? 'Schedule' : 'Starts'}
          </Text>
          {kind === 'reminder' ? (
            <View className="mb-3 flex-row items-center gap-3 rounded-[18px] bg-white/75 px-4 py-3 dark:bg-white/[0.07]">
              <View className="h-9 w-9 items-center justify-center rounded-[11px] bg-blue-500/10">
                <AppSymbol name="calendar.badge.clock" size={17} color="#007AFF" />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-[15px] font-semibold text-ink dark:text-ink-dark">Date & time</Text>
                <Text className="mt-0.5 text-[12px] text-muted dark:text-muted-dark">
                  {hasDate ? 'Alert at the selected time' : 'Keep this reminder anytime'}
                </Text>
              </View>
              <Switch
                accessibilityLabel="Date and time"
                onValueChange={setHasDate}
                trackColor={{ true: '#007AFF' }}
                value={hasDate}
              />
            </View>
          ) : null}
          {kind === 'event' || hasDate ? (
            <View className="flex-row gap-2">
              {dateOptions.map((option) => {
                const selected = option.value.getTime() === startsAt.getTime();
                return (
                  <Pressable
                    key={option.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => chooseStart(option.value)}
                    className={`flex-1 items-center rounded-[16px] px-2 py-3 ${
                      selected ? 'bg-lifever' : 'bg-white/75 dark:bg-white/[0.07]'
                    } active:scale-[0.97]`}>
                    <Text
                      numberOfLines={1}
                      className={`text-[13px] font-semibold ${
                        selected ? 'text-white' : 'text-ink dark:text-ink-dark'
                      }`}>
                      {option.label}
                    </Text>
                    <Text
                      className={`mt-0.5 text-[11px] ${
                        selected ? 'text-white/70' : 'text-muted dark:text-muted-dark'
                      }`}>
                      {new Intl.DateTimeFormat(undefined, {
                        hour: 'numeric',
                        minute: '2-digit',
                      }).format(option.value)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {kind === 'event' || hasDate ? (
            <View className="mt-3 rounded-[18px] bg-white/75 px-4 dark:bg-white/[0.07]">
              <View className="min-h-[58px] flex-row items-center gap-3 py-2">
                <View className="h-9 w-9 items-center justify-center rounded-[11px] bg-blue-500/10">
                  <AppSymbol name="calendar.badge.clock" size={17} color="#007AFF" />
                </View>
                <Text className="flex-1 text-[15px] font-semibold text-ink dark:text-ink-dark">
                  Exact time
                </Text>
                <NativeDateTimePicker
                  accentColor="#007AFF"
                  display="compact"
                  minimumDate={editing ? undefined : minimumDate}
                  mode="datetime"
                  onValueChange={(_, date) => chooseStart(date)}
                  value={startsAt}
                  style={{ minWidth: 168 }}
                />
              </View>
              {kind === 'event' ? (
                <>
                  <View className="h-px bg-divider dark:bg-divider-dark" />
                  <View className="min-h-[58px] flex-row items-center gap-3 py-2">
                    <View className="h-9 w-9 items-center justify-center rounded-[11px] bg-violet-500/10">
                      <AppSymbol name="clock.badge.checkmark" size={17} color="#7457F5" />
                    </View>
                    <Text className="flex-1 text-[15px] font-semibold text-ink dark:text-ink-dark">
                      Ends
                    </Text>
                    <NativeDateTimePicker
                      accentColor="#7457F5"
                      display="compact"
                      minimumDate={minimumEndDate}
                      mode="datetime"
                      onValueChange={(_, date) => setEndsAt(date)}
                      value={endsAt}
                      style={{ minWidth: 168 }}
                    />
                  </View>
                </>
              ) : null}
            </View>
          ) : null}

          {!editing ? (
            <>
              <Text className="mb-2 ml-1 mt-6 text-[13px] font-semibold uppercase tracking-[0.8px] text-muted dark:text-muted-dark">
                Save to
              </Text>
              <View className="gap-2">
                <DestinationRow
                  selected={destination === 'lifever'}
                  symbol="checkmark.square.fill"
                  color="#007AFF"
                  title="Lifever"
                  detail="Available offline and synced when signed in"
                  onPress={() => {
                    setDestination('lifever');
                    setError(null);
                  }}
                />
                <DestinationRow
                  selected={destination === 'apple'}
                  symbol={kind === 'reminder' ? 'checklist' : 'calendar'}
                  color={kind === 'reminder' ? '#FF9F0A' : '#FF3B30'}
                  title={kind === 'reminder' ? 'Apple Reminders' : 'Apple Calendar'}
                  detail={
                    appleGranted === true
                      ? 'Connected on this iPhone'
                      : appleGranted === false
                        ? 'Access required in Settings'
                        : 'Lifever will ask when you save'
                  }
                  onPress={() => {
                    setDestination('apple');
                    setError(null);
                  }}
                />
              </View>
            </>
          ) : null}

          {kind === 'reminder' && destination === 'lifever' ? (
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: important }}
              onPress={() => setImportant((value) => !value)}
              className="mt-5 flex-row items-center justify-between rounded-[20px] bg-white/75 px-4 py-4 dark:bg-white/[0.07] active:opacity-65">
              <View className="flex-row items-center gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-amber-400/15">
                  <AppSymbol name="star.fill" size={17} color="#E5A900" />
                </View>
                <View>
                  <Text className="text-[16px] font-semibold text-ink dark:text-ink-dark">Important</Text>
                  <Text className="mt-0.5 text-[12px] text-muted dark:text-muted-dark">Keep it near the top</Text>
                </View>
              </View>
              <View
                className={`h-7 w-12 justify-center rounded-full px-0.5 ${important ? 'bg-lifever' : 'bg-zinc-300 dark:bg-zinc-600'}`}>
                <View
                  className={`h-6 w-6 rounded-full bg-white shadow-sm ${important ? 'self-end' : 'self-start'}`}
                />
              </View>
            </Pressable>
          ) : null}

          {destination === 'apple' && appleGranted === false ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => void Linking.openSettings()}
              className="mt-4 flex-row items-center justify-center gap-2 rounded-[16px] bg-orange-500/10 px-4 py-3 active:opacity-60">
              <AppSymbol name="gear" size={15} color="#FF9F0A" />
              <Text className="text-[14px] font-semibold text-orange-600 dark:text-orange-400">
                Review Apple access in Settings
              </Text>
            </Pressable>
          ) : null}

          {error ? (
            <View
              accessibilityLiveRegion="polite"
              className="mt-4 flex-row items-start gap-2.5 rounded-[16px] bg-red-500/10 px-4 py-3">
              <AppSymbol name="exclamationmark.circle.fill" size={17} color="#FF453A" />
              <Text className="flex-1 text-[14px] leading-5 text-red-600 dark:text-red-400">{error}</Text>
            </View>
          ) : null}
        </ScrollView>
        <View className="bg-canvas px-4 pb-4 pt-2 dark:bg-canvas-dark">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              saving
                ? 'Saving'
                : editing
                  ? 'Save changes'
                  : kind === 'reminder'
                    ? 'Add reminder'
                    : 'Add event'
            }
            disabled={!title.trim() || saving}
            onPress={() => void save()}
            className={`h-14 items-center justify-center rounded-[18px] ${
              title.trim() ? 'bg-lifever active:scale-[0.98]' : 'bg-lifever/30'
            }`}>
            <View className="flex-row items-center gap-2">
              <AppSymbol name={saving ? 'clock' : 'checkmark'} size={17} color="#FFFFFF" weight="bold" />
              <Text className="text-[16px] font-bold text-white">
                {saving
                  ? 'Saving…'
                  : editing
                    ? 'Save changes'
                    : kind === 'reminder'
                      ? 'Add reminder'
                      : 'Add event'}
              </Text>
            </View>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

type DestinationRowProps = {
  selected: boolean;
  symbol: AppSymbolName;
  color: string;
  title: string;
  detail: string;
  onPress: () => void;
};

function DestinationRow({
  selected,
  symbol,
  color,
  title,
  detail,
  onPress,
}: DestinationRowProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${title}, ${detail}`}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      className={`min-h-[64px] flex-row items-center gap-3 rounded-[18px] px-4 py-3 active:scale-[0.98] ${
        selected
          ? 'border-2 border-lifever bg-blue-500/[0.06] dark:border-lifever-dark dark:bg-blue-500/10'
          : 'border-2 border-transparent bg-white/75 dark:bg-white/[0.07]'
      }`}>
      <View className="h-9 w-9 items-center justify-center rounded-[11px] bg-black/[0.04] dark:bg-white/10">
        <AppSymbol name={symbol} size={17} color={color} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-[15px] font-semibold text-ink dark:text-ink-dark">{title}</Text>
        <Text className="mt-0.5 text-[12px] text-muted dark:text-muted-dark">{detail}</Text>
      </View>
      <AppSymbol
        name={selected ? 'checkmark.circle.fill' : 'circle'}
        size={21}
        color={selected ? '#007AFF' : '#AEAEB2'}
      />
    </Pressable>
  );
}
