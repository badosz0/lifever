import { randomUUID } from 'expo-crypto';

import { apiCommand, apiJson } from '@/lib/api';

export type Note = {
  id: string;
  title: string;
  body: string;
  categoryId: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
};

export type NoteCategory = {
  id: string;
  name: string;
  color: string;
};

export type NotesPayload = {
  notes: Note[];
  categories: NoteCategory[];
  settings: {
    sort: 'updated' | 'created' | 'title';
    previewLines: 1 | 2 | 3;
    defaultCategoryId: string;
    openInPreview: boolean;
    spellcheck: boolean;
  };
};

export type KanbanPriority = 'none' | 'low' | 'medium' | 'high' | 'urgent';

export type KanbanProject = {
  id: string;
  name: string;
  description: string;
  color: string;
  position: number;
  createdAt: string;
  updatedAt: string;
};

export type KanbanColumn = {
  id: string;
  projectId: string;
  name: string;
  color: string;
  position: number;
  wipLimit: number | null;
  isDone: boolean;
};

export type KanbanLabel = {
  id: string;
  projectId: string;
  name: string;
  color: string;
  position: number;
};

export type KanbanCard = {
  id: string;
  projectId: string;
  columnId: string;
  title: string;
  description: string;
  priority: KanbanPriority;
  dueDate: string | null;
  labelIds: string[];
  position: number;
  createdAt: string;
  updatedAt: string;
};

export type KanbanState = {
  projects: KanbanProject[];
  columns: KanbanColumn[];
  labels: KanbanLabel[];
  cards: KanbanCard[];
};

export type KanbanWorkspacePayload = {
  workspace: {
    state: KanbanState;
    updatedAt: string;
    projectVersions: Record<string, string>;
  };
};

export function fetchNotes() {
  return apiJson<NotesPayload>('/api/notes');
}

export function createNote(categoryId: string) {
  return apiJson<{ note: Note }>('/api/notes', {
    method: 'POST',
    body: JSON.stringify({
      id: randomUUID(),
      title: '',
      body: '',
      categoryId,
      pinned: false,
    }),
  });
}

export function updateNote(
  id: string,
  patch: Partial<Pick<Note, 'title' | 'body' | 'categoryId' | 'pinned'>> & {
    baseUpdatedAt?: string;
  },
) {
  return apiJson<{ note: Note }>(`/api/notes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteNote(id: string) {
  return apiCommand(`/api/notes/${id}`, { method: 'DELETE' });
}

export function fetchKanbanWorkspace() {
  return apiJson<KanbanWorkspacePayload>('/api/kanban');
}

export function updateKanbanWorkspace(
  state: KanbanState,
  baseProjectVersions: Record<string, string>,
) {
  return apiJson<KanbanWorkspacePayload>('/api/kanban', {
    method: 'PUT',
    body: JSON.stringify({
      state,
      baseProjectVersions,
      deletedProjectIds: [],
    }),
  });
}
