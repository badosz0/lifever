import * as Haptics from 'expo-haptics';
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';

import { NavigationToolbar } from '@/components/navigation-toolbar';
import { AppSymbol } from '@/components/symbol';
import { authClient } from '@/lib/auth-client';
import { createNote, fetchNotes, type NotesPayload } from '@/platform/apps-api';

function friendlyDate(value: string) {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date);
  }
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
}

export default function NotesScreen() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [payload, setPayload] = useState<NotesPayload | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session?.user) return;
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      setPayload(await fetchNotes());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Notes could not sync.');
    } finally {
      setLoading(false);
    }
  }, [session?.user]);

  useEffect(() => {
    if (!session?.user) return;
    let active = true;
    void fetchNotes()
      .then((next) => {
        if (active) setPayload(next);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Notes could not sync.');
      });
    return () => {
      active = false;
    };
  }, [session?.user]);

  const add = async () => {
    if (!payload || creating) return;
    setCreating(true);
    setError(null);
    try {
      const { note } = await createNote(payload.settings.defaultCategoryId);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      router.push(`/(tabs)/apps/notes/${note.id}` as Href);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The note could not be created.');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setCreating(false);
    }
  };

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const visibleNotes = useMemo(() => {
    const notes = payload?.notes ?? [];
    if (!normalizedQuery) return notes;
    return notes.filter((note) =>
      `${note.title}\n${note.body}`.toLocaleLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery, payload?.notes]);
  const categories = new Map(payload?.categories.map((category) => [category.id, category]));

  return (
    <View collapsable={false} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <NavigationToolbar
        action={{
          accessibilityLabel: 'Add note',
          symbol: 'square.and.pencil',
          color: '#FFB000',
          disabled: !payload || creating,
          onPress: () => void add(),
        }}
        backLabel="Apps"
        onBack={() => router.back()}
        title="Notes"
      />
      <View className="mx-4 mb-2 h-11 flex-row items-center gap-2.5 rounded-[14px] bg-black/[0.055] px-3.5 dark:bg-white/10">
        <AppSymbol name="magnifyingglass" size={16} color="#8E8E93" />
        <TextInput
          accessibilityLabel="Search notes"
          className="min-w-0 flex-1 p-0 text-[16px] text-ink dark:text-ink-dark"
          onChangeText={setQuery}
          placeholder="Search notes"
          placeholderTextColor="#8E8E93"
          returnKeyType="search"
          value={query}
        />
      </View>
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-4 pb-44 pt-2"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} />}
        showsVerticalScrollIndicator={false}>
        {!sessionPending && !session?.user ? (
          <View className="items-center px-8 py-20">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-amber-500/10">
              <AppSymbol name="icloud.slash" size={29} color="#FFB000" />
            </View>
            <Text className="mt-5 text-[20px] font-bold text-ink dark:text-ink-dark">Sign in for Notes</Text>
            <Text className="mt-2 text-center text-[14px] leading-5 text-muted dark:text-muted-dark">
              Notes are synced with your Lifever account. Sign in from Settings to see them here.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/settings')}
              className="mt-5 rounded-full bg-lifever px-5 py-2.5 active:opacity-60">
              <Text className="text-[14px] font-semibold text-white">Open Settings</Text>
            </Pressable>
          </View>
        ) : null}

        {error ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void load()}
            className="mb-4 flex-row items-center gap-2 rounded-[18px] bg-red-500/10 px-4 py-3 active:opacity-60">
            <AppSymbol name="exclamationmark.triangle.fill" size={17} color="#FF453A" />
            <Text className="min-w-0 flex-1 text-[13px] font-medium text-red-500">{error}</Text>
            <Text className="text-[13px] font-semibold text-red-500">Retry</Text>
          </Pressable>
        ) : null}

        {session?.user && payload && visibleNotes.length ? (
          <View className="overflow-hidden rounded-[24px] bg-white/75 px-4 dark:bg-white/[0.06]">
            {visibleNotes.map((note, index) => {
              const category = categories.get(note.categoryId);
              return (
                <Pressable
                  accessibilityRole="button"
                  key={note.id}
                  onPress={() => router.push(`/(tabs)/apps/notes/${note.id}` as Href)}
                  className={`py-3.5 active:opacity-45 ${
                    index ? 'border-t border-divider dark:border-divider-dark' : ''
                  }`}>
                  <View className="flex-row items-center gap-2">
                    {note.pinned ? <AppSymbol name="pin.fill" size={12} color="#FFB000" /> : null}
                    <Text numberOfLines={1} className="min-w-0 flex-1 text-[16px] font-semibold text-ink dark:text-ink-dark">
                      {note.title.trim() || 'Untitled note'}
                    </Text>
                    <Text className="text-[12px] text-muted dark:text-muted-dark">{friendlyDate(note.updatedAt)}</Text>
                  </View>
                  {note.body.trim() ? (
                    <Text numberOfLines={2} className="mt-1 text-[13px] leading-[18px] text-muted dark:text-muted-dark">
                      {note.body.trim().replace(/\s+/g, ' ')}
                    </Text>
                  ) : null}
                  {category ? (
                    <View className="mt-2 flex-row items-center gap-1.5">
                      <View className="h-2 w-2 rounded-full" style={{ backgroundColor: category.color }} />
                      <Text className="text-[11px] font-medium text-muted dark:text-muted-dark">{category.name}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {session?.user && payload && !visibleNotes.length ? (
          <View className="items-center px-8 py-20">
            <AppSymbol name={normalizedQuery ? 'magnifyingglass' : 'note.text'} size={39} color="#8E8E93" />
            <Text className="mt-4 text-[18px] font-bold text-ink dark:text-ink-dark">
              {normalizedQuery ? 'No matching notes' : 'Start a note'}
            </Text>
            <Text className="mt-1 text-center text-[14px] leading-5 text-muted dark:text-muted-dark">
              {normalizedQuery ? 'Try a different word or phrase.' : 'Your notes from Lifever will stay in sync here.'}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
