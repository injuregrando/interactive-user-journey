import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import {
  PHASE_ORDER,
  type Category,
  type GeneratedJourney,
  type Item,
  type Journey,
  type Phase,
  type PhaseName,
} from './types';

const STORAGE_KEY = 'journey-studio:v1';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'actions', label: 'Actions' },
  { id: 'touchpoints', label: 'Touchpoints' },
  { id: 'painpoints', label: 'Painpoints' },
];

function emptyPhase(name: PhaseName, categories: Category[]): Phase {
  const cells: Record<string, Item[]> = {};
  for (const cat of categories) cells[cat.id] = [];
  return { name, emotion: 0, cells };
}

export function blankJourney(useCase = 'Untitled journey'): Journey {
  const categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  return {
    id: nanoid(8),
    useCase,
    categories,
    phases: PHASE_ORDER.map((n) => emptyPhase(n, categories)),
    updatedAt: Date.now(),
  };
}

function clampEmotion(n: unknown): number {
  const x = typeof n === 'number' && Number.isFinite(n) ? n : 0;
  return Math.max(-2, Math.min(2, Math.round(x)));
}

export function generatedToJourney(
  useCase: string,
  data: GeneratedJourney,
): Journey {
  const j = blankJourney(useCase);
  for (const p of j.phases) {
    const src = data.phases.find((x) => x.name === p.name);
    if (!src) continue;
    p.emotion = clampEmotion(src.emotion);
    p.summary = src.summary?.trim() || undefined;
    p.cells['actions'] = (src.actions ?? []).map((t) => ({
      id: nanoid(8),
      text: t,
    }));
    p.cells['touchpoints'] = (src.touchpoints ?? []).map((t) => ({
      id: nanoid(8),
      text: t,
    }));
    p.cells['painpoints'] = (src.painpoints ?? []).map((t) => ({
      id: nanoid(8),
      text: t,
    }));
  }
  return j;
}

type State = {
  journeys: Record<string, Journey>;
  activeId: string | null;
};

type Actions = {
  // journey lifecycle
  createBlank: (useCase?: string) => string;
  setActive: (id: string) => void;
  deleteJourney: (id: string) => void;
  setUseCase: (id: string, useCase: string) => void;
  replaceJourney: (j: Journey) => void;

  // categories
  addCategory: (id: string, label: string) => void;
  renameCategory: (id: string, catId: string, label: string) => void;
  removeCategory: (id: string, catId: string) => void;
  moveCategory: (id: string, catId: string, dir: -1 | 1) => void;

  // cells
  addItem: (id: string, phase: PhaseName, catId: string, text: string) => void;
  editItem: (
    id: string,
    phase: PhaseName,
    catId: string,
    itemId: string,
    text: string,
  ) => void;
  removeItem: (
    id: string,
    phase: PhaseName,
    catId: string,
    itemId: string,
  ) => void;

  // emotion
  setEmotion: (id: string, phase: PhaseName, value: number) => void;
};

function touch(j: Journey): Journey {
  j.updatedAt = Date.now();
  return j;
}

function withJourney(
  state: State,
  id: string,
  fn: (j: Journey) => void,
): State {
  const j = state.journeys[id];
  if (!j) return state;
  const next: Journey = JSON.parse(JSON.stringify(j));
  fn(next);
  touch(next);
  return {
    ...state,
    journeys: { ...state.journeys, [id]: next },
  };
}

export const useStore = create<State & Actions>()(
  persist(
    (set) => ({
      journeys: {},
      activeId: null,

      createBlank: (useCase = '') => {
        const j = blankJourney(useCase || 'Untitled journey');
        set((s) => ({
          journeys: { ...s.journeys, [j.id]: j },
          activeId: j.id,
        }));
        return j.id;
      },

      setActive: (id) => set({ activeId: id }),

      deleteJourney: (id) =>
        set((s) => {
          const { [id]: _, ...rest } = s.journeys;
          void _;
          const ids = Object.keys(rest);
          return {
            journeys: rest,
            activeId: s.activeId === id ? (ids[0] ?? null) : s.activeId,
          };
        }),

      setUseCase: (id, useCase) =>
        set((s) =>
          withJourney(s, id, (j) => {
            j.useCase = useCase;
          }),
        ),

      replaceJourney: (j) =>
        set((s) => ({
          journeys: { ...s.journeys, [j.id]: { ...j, updatedAt: Date.now() } },
          activeId: j.id,
        })),

      addCategory: (id, label) =>
        set((s) =>
          withJourney(s, id, (j) => {
            const catId = nanoid(6);
            j.categories.push({ id: catId, label });
            for (const p of j.phases) p.cells[catId] = [];
          }),
        ),

      renameCategory: (id, catId, label) =>
        set((s) =>
          withJourney(s, id, (j) => {
            const c = j.categories.find((x) => x.id === catId);
            if (c) c.label = label;
          }),
        ),

      removeCategory: (id, catId) =>
        set((s) =>
          withJourney(s, id, (j) => {
            j.categories = j.categories.filter((x) => x.id !== catId);
            for (const p of j.phases) delete p.cells[catId];
          }),
        ),

      moveCategory: (id, catId, dir) =>
        set((s) =>
          withJourney(s, id, (j) => {
            const idx = j.categories.findIndex((c) => c.id === catId);
            const target = idx + dir;
            if (idx < 0 || target < 0 || target >= j.categories.length) return;
            const [item] = j.categories.splice(idx, 1);
            j.categories.splice(target, 0, item);
          }),
        ),

      addItem: (id, phase, catId, text) =>
        set((s) =>
          withJourney(s, id, (j) => {
            const p = j.phases.find((x) => x.name === phase);
            if (!p) return;
            p.cells[catId] = p.cells[catId] ?? [];
            p.cells[catId].push({ id: nanoid(8), text });
          }),
        ),

      editItem: (id, phase, catId, itemId, text) =>
        set((s) =>
          withJourney(s, id, (j) => {
            const p = j.phases.find((x) => x.name === phase);
            const it = p?.cells[catId]?.find((i) => i.id === itemId);
            if (it) it.text = text;
          }),
        ),

      removeItem: (id, phase, catId, itemId) =>
        set((s) =>
          withJourney(s, id, (j) => {
            const p = j.phases.find((x) => x.name === phase);
            if (!p) return;
            p.cells[catId] = (p.cells[catId] ?? []).filter(
              (i) => i.id !== itemId,
            );
          }),
        ),

      setEmotion: (id, phase, value) =>
        set((s) =>
          withJourney(s, id, (j) => {
            const p = j.phases.find((x) => x.name === phase);
            if (p) p.emotion = clampEmotion(value);
          }),
        ),
    }),
    {
      name: STORAGE_KEY,
      partialize: (s) => ({ journeys: s.journeys, activeId: s.activeId }),
      version: 1,
    },
  ),
);

export function getActiveJourney(): Journey | null {
  const { activeId, journeys } = useStore.getState();
  return activeId ? (journeys[activeId] ?? null) : null;
}
