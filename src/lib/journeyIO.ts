import { nanoid } from 'nanoid';
import { PHASE_ORDER, type Journey, type PhaseName } from '../types';

function isPhaseName(x: unknown): x is PhaseName {
  return typeof x === 'string' && (PHASE_ORDER as string[]).includes(x);
}

export function parseJourneyJson(text: string): Journey {
  const data = JSON.parse(text);
  if (!data || typeof data !== 'object') throw new Error('Not a journey object');
  const j = data as Partial<Journey>;
  if (!Array.isArray(j.categories)) throw new Error('Missing categories');
  if (!Array.isArray(j.phases) || j.phases.length !== 5)
    throw new Error('Phases must be an array of 5');
  for (const p of j.phases) {
    if (!isPhaseName(p?.name)) throw new Error(`Bad phase name: ${p?.name}`);
  }
  // Normalize: assign a fresh id if missing, ensure cells exist for every category.
  const categories = j.categories.map((c) => ({
    id: typeof c.id === 'string' && c.id ? c.id : nanoid(6),
    label: String(c.label ?? 'Untitled'),
  }));
  const phases = PHASE_ORDER.map((name) => {
    const src = j.phases!.find((p) => p.name === name)!;
    const cells: Record<string, { id: string; text: string }[]> = {};
    for (const cat of categories) {
      const items = (src.cells?.[cat.id] ?? []) as Array<{
        id?: string;
        text?: string;
      }>;
      cells[cat.id] = items
        .filter((i) => typeof i?.text === 'string')
        .map((i) => ({ id: i.id ?? nanoid(8), text: String(i.text) }));
    }
    const e = typeof src.emotion === 'number' ? src.emotion : 0;
    return {
      name,
      emotion: Math.max(-2, Math.min(2, Math.round(e))),
      summary:
        typeof src.summary === 'string' && src.summary.trim()
          ? src.summary.trim()
          : undefined,
      cells,
    };
  });
  return {
    id: typeof j.id === 'string' && j.id ? j.id : nanoid(8),
    useCase: String(j.useCase ?? 'Imported journey'),
    categories,
    phases,
    updatedAt: Date.now(),
  };
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJourneyJson(j: Journey) {
  const blob = new Blob([JSON.stringify(j, null, 2)], {
    type: 'application/json',
  });
  const slug = j.useCase
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'journey';
  downloadBlob(`${slug}.json`, blob);
}
