import { forwardRef, useState } from 'react';
import { PHASE_COLORS, type Journey } from '../types';
import { useStore } from '../store';
import { Cell } from './Cell';
import { CategoryLabel } from './CategoryLabel';
import { EmotionCurve } from './EmotionCurve';

type Props = { journey: Journey };

export const JourneyGrid = forwardRef<HTMLDivElement, Props>(function JourneyGrid(
  { journey },
  ref,
) {
  const addCategory = useStore((s) => s.addCategory);
  const [newCat, setNewCat] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  // Layout columns: row-label column + 5 phase columns.
  const gridCols = 'minmax(160px, 200px) repeat(5, minmax(180px, 1fr))';

  return (
    <div
      ref={ref}
      className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="min-w-[960px]">
        {/* Phase headers */}
        <div className="grid" style={{ gridTemplateColumns: gridCols }}>
          <div className="border-b border-r border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Journey
            </div>
            <div className="mt-1 line-clamp-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              {journey.useCase || 'Untitled'}
            </div>
          </div>
          {journey.phases.map((p) => (
            <div
              key={p.name}
              className="border-b border-r border-slate-200 p-3 dark:border-slate-800"
              style={{
                background: `linear-gradient(180deg, ${PHASE_COLORS[p.name]}1f, transparent 70%)`,
              }}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
                style={{ color: PHASE_COLORS[p.name] }}>
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: PHASE_COLORS[p.name] }}
                />
                {p.name}
              </div>
              <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {p.summary ?? '—'}
              </div>
            </div>
          ))}
        </div>

        {/* Emotion curve row */}
        <div className="grid" style={{ gridTemplateColumns: gridCols }}>
          <div className="flex flex-col justify-center border-b border-r border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Emotion
            </div>
            <div className="mt-0.5 text-xs text-slate-400">−2 to +2 · drag</div>
          </div>
          <div className="col-span-5 border-b border-slate-200 px-2 dark:border-slate-800">
            <EmotionCurve journey={journey} />
          </div>
        </div>

        {/* Category rows */}
        {journey.categories.map((cat, idx) => (
          <div
            key={cat.id}
            className="grid border-b border-slate-200 last:border-b-0 dark:border-slate-800"
            style={{ gridTemplateColumns: gridCols }}
          >
            <CategoryLabel
              journey={journey}
              category={cat}
              index={idx}
              total={journey.categories.length}
            />
            {journey.phases.map((p) => (
              <div
                key={p.name}
                className="min-h-[110px] border-r border-slate-200 last:border-r-0 dark:border-slate-800"
              >
                <Cell
                  journeyId={journey.id}
                  phase={p.name}
                  catId={cat.id}
                  items={p.cells[cat.id] ?? []}
                  accent={PHASE_COLORS[p.name]}
                />
              </div>
            ))}
          </div>
        ))}

        {/* Add category */}
        <div className="grid" style={{ gridTemplateColumns: gridCols }}>
          <div className="border-r border-slate-200 p-2 dark:border-slate-800">
            {addingCat ? (
              <div className="flex items-center gap-1">
                <input
                  autoFocus
                  className="input text-xs"
                  placeholder="New row…"
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const v = newCat.trim();
                      if (v) addCategory(journey.id, v);
                      setNewCat('');
                      setAddingCat(false);
                    } else if (e.key === 'Escape') {
                      setNewCat('');
                      setAddingCat(false);
                    }
                  }}
                  onBlur={() => {
                    const v = newCat.trim();
                    if (v) addCategory(journey.id, v);
                    setNewCat('');
                    setAddingCat(false);
                  }}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddingCat(true)}
                className="w-full rounded-md border border-dashed border-slate-300 px-2 py-1.5 text-xs text-slate-400 transition hover:border-slate-400 hover:text-slate-600 dark:border-slate-700 dark:hover:text-slate-300"
              >
                + add row
              </button>
            )}
          </div>
          <div className="col-span-5" />
        </div>
      </div>
    </div>
  );
});
