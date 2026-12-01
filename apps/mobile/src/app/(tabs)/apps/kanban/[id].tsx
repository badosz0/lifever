import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { AppSymbol } from '@/components/symbol';
import { NavigationToolbar } from '@/components/navigation-toolbar';
import {
  fetchKanbanWorkspace,
  type KanbanWorkspacePayload,
  updateKanbanWorkspace,
} from '@/platform/apps-api';

export default function KanbanCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [payload, setPayload] = useState<KanbanWorkspacePayload | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [columnId, setColumnId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchKanbanWorkspace()
      .then((next) => {
        if (!active) return;
        const card = next.workspace.state.cards.find((item) => item.id === id);
        setPayload(next);
        setTitle(card?.title ?? '');
        setDescription(card?.description ?? '');
        setColumnId(card?.columnId ?? '');
        if (!card) setError('This card is no longer available.');
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : 'The card could not load.');
      });
    return () => {
      active = false;
    };
  }, [id]);

  const card = payload?.workspace.state.cards.find((item) => item.id === id);
  const project = payload?.workspace.state.projects.find((item) => item.id === card?.projectId);
  const columns = useMemo(
    () =>
      [...(payload?.workspace.state.columns ?? [])]
        .filter((column) => column.projectId === card?.projectId)
        .sort((a, b) => a.position - b.position),
    [card?.projectId, payload?.workspace.state.columns],
  );
  const save = async () => {
    if (!payload || !card || saving) return false;
    if (title === card.title && description === card.description && columnId === card.columnId) return true;
    setSaving(true);
    setError(null);
    try {
      const nextState = {
        ...payload.workspace.state,
        cards: payload.workspace.state.cards.map((item) =>
          item.id === card.id
            ? {
                ...item,
                title,
                description,
                columnId,
                position:
                  columnId === item.columnId
                    ? item.position
                    : payload.workspace.state.cards.filter((candidate) => candidate.columnId === columnId).length,
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      };
      const next = await updateKanbanWorkspace(nextState, payload.workspace.projectVersions);
      setPayload(next);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The card could not save.');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <View collapsable={false} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <NavigationToolbar
        action={{
          label: saving ? 'Saving…' : 'Done',
          disabled: !card || saving,
          onPress: () => void save().then((saved) => saved && router.back()),
        }}
        backLabel="Kanban"
        onBack={() => router.back()}
        title={project?.name ?? 'Card'}
      />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="px-5 pb-28 pt-3"
        keyboardDismissMode="interactive">
        {error ? (
          <View className="mb-4 flex-row items-center gap-2 rounded-[16px] bg-red-500/10 px-3.5 py-3">
            <AppSymbol name="exclamationmark.triangle.fill" size={16} color="#FF453A" />
            <Text className="min-w-0 flex-1 text-[13px] font-medium text-red-500">{error}</Text>
          </View>
        ) : null}
        {card ? (
          <>
            <TextInput
              className="p-0 text-[27px] font-bold tracking-[-0.5px] text-ink dark:text-ink-dark"
              onChangeText={setTitle}
              placeholder="Untitled card"
              placeholderTextColor="#8E8E93"
              value={title}
            />
            <Text className="mb-2 mt-6 text-[12px] font-semibold uppercase tracking-[0.7px] text-muted dark:text-muted-dark">Column</Text>
            <ScrollView horizontal contentContainerClassName="gap-2" showsHorizontalScrollIndicator={false}>
              {columns.map((column) => {
                const selected = column.id === columnId;
                return (
                  <Pressable
                        key={column.id}
                    onPress={() => {
                      setColumnId(column.id);
                      void Haptics.selectionAsync();
                    }}
                    className={`flex-row items-center gap-2 rounded-full px-3.5 py-2.5 active:opacity-55 ${
                      selected ? 'bg-ink dark:bg-white' : 'bg-black/[0.05] dark:bg-white/10'
                    }`}>
                    <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: column.color }} />
                    <Text className={`text-[13px] font-semibold ${selected ? 'text-white dark:text-black' : 'text-ink dark:text-ink-dark'}`}>
                      {column.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Text className="mb-2 mt-7 text-[12px] font-semibold uppercase tracking-[0.7px] text-muted dark:text-muted-dark">Description</Text>
            <TextInput
              className="min-h-[220px] rounded-[20px] bg-black/[0.035] p-4 text-[16px] leading-6 text-ink dark:bg-white/[0.07] dark:text-ink-dark"
              multiline
              onChangeText={setDescription}
              placeholder="Add details…"
              placeholderTextColor="#8E8E93"
              textAlignVertical="top"
              value={description}
            />
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
