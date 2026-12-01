import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { AppSymbol } from '@/components/symbol';
import { NavigationToolbar } from '@/components/navigation-toolbar';
import { deleteNote, fetchNotes, type Note, updateNote } from '@/platform/apps-api';

export default function NoteEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [remoteNote, setRemoteNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchNotes()
      .then((payload) => {
        const note = payload.notes.find((item) => item.id === id) ?? null;
        if (!active) return;
        setRemoteNote(note);
        setTitle(note?.title ?? '');
        setBody(note?.body ?? '');
        setPinned(note?.pinned ?? false);
        setError(note ? null : 'This note is no longer available.');
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : 'The note could not load.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const save = useCallback(async () => {
    if (!remoteNote || saving) return true;
    if (title === remoteNote.title && body === remoteNote.body && pinned === remoteNote.pinned) return true;
    setSaving(true);
    setError(null);
    try {
      const result = await updateNote(remoteNote.id, {
        title,
        body,
        pinned,
        baseUpdatedAt: remoteNote.updatedAt,
      });
      setRemoteNote(result.note);
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The note could not save.');
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return false;
    } finally {
      setSaving(false);
    }
  }, [body, pinned, remoteNote, saving, title]);

  const done = async () => {
    if (await save()) router.back();
  };

  const remove = () => {
    if (!remoteNote) return;
    Alert.alert('Delete note?', 'This removes the note from every device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void deleteNote(remoteNote.id)
            .then(async () => {
              await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              router.back();
            })
            .catch((reason) => {
              setError(reason instanceof Error ? reason.message : 'The note could not be deleted.');
            });
        },
      },
    ]);
  };


  return (
    <View collapsable={false} className="flex-1 bg-canvas dark:bg-canvas-dark">
      <NavigationToolbar
        action={{
          label: saving ? 'Saving…' : 'Done',
          disabled: loading || saving,
          onPress: () => void done(),
        }}
        backLabel="Notes"
        onBack={() => router.back()}
        title={remoteNote?.title.trim() || 'Note'}
      />
      <ScrollView
        className="flex-1 bg-canvas dark:bg-canvas-dark"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="min-h-full px-5 pb-24 pt-3"
        keyboardDismissMode="interactive">
        {error ? (
          <View className="mb-3 flex-row items-center gap-2 rounded-[16px] bg-red-500/10 px-3.5 py-3">
            <AppSymbol name="exclamationmark.triangle.fill" size={16} color="#FF453A" />
            <Text className="min-w-0 flex-1 text-[13px] font-medium text-red-500">{error}</Text>
          </View>
        ) : null}
        {remoteNote ? (
          <>
            <View className="mb-3 flex-row items-center justify-between">
              <Pressable
                accessibilityLabel={pinned ? 'Unpin note' : 'Pin note'}
                onPress={() => {
                  setPinned((current) => !current);
                  void Haptics.selectionAsync();
                }}
                className="flex-row items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-2 active:opacity-50 disabled:opacity-40 dark:bg-white/10">
                <AppSymbol name={pinned ? 'pin.fill' : 'pin'} size={13} color={pinned ? '#FFB000' : '#8E8E93'} />
                <Text className="text-[12px] font-semibold text-muted dark:text-muted-dark">{pinned ? 'Pinned' : 'Pin'}</Text>
              </Pressable>
                <Pressable accessibilityLabel="Delete note" hitSlop={8} onPress={remove} className="active:opacity-45">
                  <AppSymbol name="trash" size={17} color="#FF453A" />
                </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Note title"
              className="p-0 text-[28px] font-bold tracking-[-0.6px] text-ink dark:text-ink-dark"
              onChangeText={setTitle}
              onEndEditing={() => void save()}
              placeholder="Untitled note"
              placeholderTextColor="#8E8E93"
              value={title}
            />
            <TextInput
              accessibilityLabel="Note body"
              className="mt-4 min-h-[420px] p-0 text-[17px] leading-6 text-ink dark:text-ink-dark"
              multiline
              onChangeText={setBody}
              onEndEditing={() => void save()}
              placeholder="Start writing…"
              placeholderTextColor="#8E8E93"
              scrollEnabled={false}
              textAlignVertical="top"
              value={body}
            />
          </>
        ) : loading ? (
          <Text className="py-10 text-center text-[14px] text-muted dark:text-muted-dark">Loading note…</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}
