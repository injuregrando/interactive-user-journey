export type PhaseName =
  | 'Awareness'
  | 'Consideration'
  | 'Purchase'
  | 'Retention'
  | 'Advocacy';

export const PHASE_ORDER: PhaseName[] = [
  'Awareness',
  'Consideration',
  'Purchase',
  'Retention',
  'Advocacy',
];

export const PHASE_COLORS: Record<PhaseName, string> = {
  Awareness: '#6366f1',
  Consideration: '#0ea5e9',
  Purchase: '#10b981',
  Retention: '#f59e0b',
  Advocacy: '#ec4899',
};

export type Item = { id: string; text: string };

export type Phase = {
  name: PhaseName;
  emotion: number; // -2..2
  summary?: string; // optional one-word label
  cells: Record<string, Item[]>; // keyed by category id
};

export type Category = { id: string; label: string };

export type Journey = {
  id: string;
  useCase: string;
  categories: Category[];
  phases: Phase[]; // length 5, fixed order
  updatedAt: number;
};

export type GeneratedPhase = {
  name: PhaseName;
  emotion: number;
  summary?: string;
  actions: string[];
  touchpoints: string[];
  painpoints: string[];
};

export type GeneratedJourney = {
  phases: GeneratedPhase[];
};
