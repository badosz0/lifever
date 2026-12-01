import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { AppSymbol } from '@/components/symbol';
import { NavigationToolbar } from '@/components/navigation-toolbar';
import { authClient } from '@/lib/auth-client';
import {
  fetchKanbanWorkspace,
  type KanbanCard,
  type KanbanWorkspacePayload,
} from '@/platform/apps-api';

const priorityColor: Record<KanbanCard['priority'], string> = {
  none: '#8E8E93',
  low: '#34C759',
  medium: '#FFB000',
  high: '#FF745E',
  urgent: '#FF3B30',
};

export default function KanbanScreen() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [payload, setPayload] = useState<KanbanWorkspacePayload | null>(null);
  const [activeProjectId, setActiveProjectId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!session?.user) return;
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const next = await fetchKanbanWorkspace();
      setPayload(next);
      setActiveProjectId((current) =>
        next.workspace.state.projects.some((project) => project.id === current)
          ? current
          : [...next.workspace.state.projects].sort((a, b) => a.position - b.position)[0]?.id ?? '',
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Kanban could not sync.');
    } finally {
      setLoading(false);
    }
  }, [session?.user]);

  useEffect(() => {
    if (!session?.user) return;
    let active = true;
    void fetchKanbanWorkspace()
      .then((next) => {
        if (!active) return;
        setPayload(next);
        setActiveProjectId(
          [...next.workspace.state.projects].sort((a, b) => a.position - b.position)[0]?.id ?? '',
        );
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Kanban could not sync.');
      });
    return () => {
      active = false;
    };
  }, [session?.user]);

  const state = payload?.workspace.state;
  const projects = useMemo(
    () => [...(state?.projects ?? [])].sort((a, b) => a.position - b.position),
    [state?.projects],
  );
  const activeProject = projects.find((project) => project.id === activeProjectId);
  const columns = useMemo(
    () =>
      [...(state?.columns ?? [])]
        .filter((column) => column.projectId === activeProjectId)
        .sort((a, b) => a.position - b.position),
    [activeProjectId, state?.columns],
  );

  return (
    <View collapsable={false} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <NavigationToolbar backLabel="Apps" onBack={() => router.back()} title="Kanban" />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="pb-44 pt-2"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} />}
        showsVerticalScrollIndicator={false}>
        {!sessionPending && !session?.user ? (
          <View className="items-center px-12 py-20">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-purple-500/10">
              <AppSymbol name="icloud.slash" size={29} color="#AF52DE" />
            </View>
            <Text className="mt-5 text-[20px] font-bold text-ink dark:text-ink-dark">Sign in for Kanban</Text>
            <Text className="mt-2 text-center text-[14px] leading-5 text-muted dark:text-muted-dark">
              Projects sync through your Lifever account. Sign in from Settings to open your boards.
            </Text>
            <Pressable
              onPress={() => router.push('/settings')}
              className="mt-5 rounded-full bg-lifever px-5 py-2.5 active:opacity-60">
              <Text className="text-[14px] font-semibold text-white">Open Settings</Text>
            </Pressable>
          </View>
        ) : null}

        {error ? (
          <Pressable
            onPress={() => void load()}
            className="mx-4 mb-4 flex-row items-center gap-2 rounded-[18px] bg-red-500/10 px-4 py-3 active:opacity-60">
            <AppSymbol name="exclamationmark.triangle.fill" size={17} color="#FF453A" />
            <Text className="min-w-0 flex-1 text-[13px] font-medium text-red-500">{error}</Text>
            <Text className="text-[13px] font-semibold text-red-500">Retry</Text>
          </Pressable>
        ) : null}

        {session?.user && payload ? (
          <>
            <ScrollView
              horizontal
              contentContainerClassName="gap-2 px-4 pb-4"
              showsHorizontalScrollIndicator={false}>
              {projects.map((project) => {
                const selected = project.id === activeProjectId;
                return (
                  <Pressable
                    accessibilityRole="button"
                    key={project.id}
                    onPress={() => setActiveProjectId(project.id)}
                    className={`flex-row items-center gap-2 rounded-full px-3.5 py-2.5 active:opacity-55 ${
                      selected ? 'bg-ink dark:bg-white' : 'bg-black/[0.05] dark:bg-white/10'
                    }`}>
                    <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: project.color }} />
                    <Text
                      className={`text-[13px] font-semibold ${
                        selected ? 'text-white dark:text-black' : 'text-ink dark:text-ink-dark'
                      }`}>
                      {project.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {activeProject?.description ? (
              <Text className="mb-5 px-5 text-[14px] leading-5 text-muted dark:text-muted-dark">
                {activeProject.description}
              </Text>
            ) : null}

            <View className="gap-6 px-4">
              {columns.map((column) => {
                const cards = [...(state?.cards ?? [])]
                  .filter((card) => card.columnId === column.id && card.projectId === activeProjectId)
                  .sort((a, b) => a.position - b.position);
                return (
                  <View key={column.id}>
                    <View className="mb-2.5 flex-row items-center gap-2 px-1">
                      <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: column.color }} />
                      <Text className="text-[13px] font-semibold uppercase tracking-[0.7px] text-muted dark:text-muted-dark">
                        {column.name}
                      </Text>
                      <Text className="text-[12px] font-semibold text-muted/70 dark:text-muted-dark/70">{cards.length}</Text>
                    </View>
                    <View className="overflow-hidden rounded-[22px] bg-white/75 px-4 dark:bg-white/[0.06]">
                      {cards.length ? (
                        cards.map((card, index) => (
                          <Pressable
                            accessibilityRole="button"
                            key={card.id}
                            onPress={() => router.push(`/(tabs)/apps/kanban/${card.id}` as Href)}
                            className={`py-3.5 active:opacity-45 ${
                              index ? 'border-t border-divider dark:border-divider-dark' : ''
                            }`}>
                            <View className="flex-row items-center gap-2.5">
                              {card.priority !== 'none' ? (
                                <View className="h-2 w-2 rounded-full" style={{ backgroundColor: priorityColor[card.priority] }} />
                              ) : null}
                              <Text numberOfLines={2} className="min-w-0 flex-1 text-[15px] font-semibold leading-5 text-ink dark:text-ink-dark">
                                {card.title || 'Untitled card'}
                              </Text>
                              <AppSymbol name="chevron.right" size={13} color="#8E8E93" />
                            </View>
                            {card.dueDate ? (
                              <Text className="mt-1.5 text-[12px] font-medium text-muted dark:text-muted-dark">
                                Due {new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(`${card.dueDate}T12:00:00`))}
                              </Text>
                            ) : null}
                          </Pressable>
                        ))
                      ) : (
                        <Text className="py-4 text-[13px] text-muted dark:text-muted-dark">No cards in this column</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
