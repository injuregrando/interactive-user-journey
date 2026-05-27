import { useEffect, useRef, useState } from 'react';
import type { Journey } from '../types';
import { useStore } from '../store';
import { downloadJourneyJson, parseJourneyJson } from '../lib/journeyIO';
import { generateJourney } from '../lib/generate';
import { generatedToJourney } from '../store';

type Props = {
  journey: Journey;
  onExportPng: () => void;
};

export function Header({ journey, onExportPng }: Props) {
  const setUseCase = useStore((s) => s.setUseCase);
  const replaceJourney = useStore((s) => s.replaceJourney);
  const createBlank = useStore((s) => s.createBlank);
  const journeys = useStore((s) => s.journeys);
  const activeId = useStore((s) => s.activeId);
  const setActive = useStore((s) => s.setActive);
  const deleteJourney = useStore((s) => s.deleteJourney);

  const [useCase, setLocalUseCase] = useState(journey.useCase);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => setLocalUseCase(journey.useCase), [journey.id, journey.useCase]);

  async function onGenerate() {
    const trimmed = useCase.trim();
    if (!trimmed) return;
    setUseCase(journey.id, trimmed);
    setLoading(true);
    setError(null);
    try {
      const data = await generateJourney(trimmed);
      const fresh = generatedToJourney(trimmed, data);
      // Reuse the active journey id so we don't pile up empties.
      replaceJourney({ ...fresh, id: journey.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generation failed');
    } finally {
      setLoading(false);
    }
  }

  function onImportClick() {
    fileInput.current?.click();
  }

  async function onImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const j = parseJourneyJson(text);
      replaceJourney(j);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    }
  }

  const otherJourneys = Object.values(journeys).sort(
    (a, b) => b.updatedAt - a.updatedAt,
  );

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/80 backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/80">
      <div className="mx-auto max-w-7xl px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Logo />
            <div className="text-base font-semibold tracking-tight">
              Journey Studio
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button className="btn" onClick={() => createBlank()}>
              <PlusIcon /> New
            </button>
            <SavedSwitcher
              journeys={otherJourneys}
              activeId={activeId}
              onPick={setActive}
              onDelete={(id) => {
                if (
                  window.confirm(
                    `Delete "${journeys[id]?.useCase || 'this journey'}"?`,
                  )
                )
                  deleteJourney(id);
              }}
            />
            <button className="btn" onClick={onImportClick}>
              Import
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json"
              hidden
              onChange={onImportFile}
            />
            <button
              className="btn"
              onClick={() => downloadJourneyJson(journey)}
            >
              Export JSON
            </button>
            <button className="btn" onClick={onExportPng}>
              Export PNG
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[260px]">
            <input
              className="input pr-24"
              placeholder="Describe a use case (e.g. Preordering a bicycle through a web shop)"
              value={useCase}
              onChange={(e) => setLocalUseCase(e.target.value)}
              onBlur={() => setUseCase(journey.id, useCase.trim())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void onGenerate();
                }
              }}
              maxLength={500}
            />
            <button
              className="btn-primary absolute right-1 top-1"
              onClick={onGenerate}
              disabled={loading || !useCase.trim()}
            >
              {loading ? (
                <>
                  <Spinner /> Generating…
                </>
              ) : (
                <>
                  <SparkleIcon /> Generate
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            {error}
          </div>
        )}
      </div>
    </header>
  );
}

function SavedSwitcher({
  journeys,
  activeId,
  onPick,
  onDelete,
}: {
  journeys: Journey[];
  activeId: string | null;
  onPick: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  if (journeys.length <= 1) {
    return (
      <button className="btn" disabled>
        Saved (1)
      </button>
    );
  }
  return (
    <div className="relative">
      <button className="btn" onClick={() => setOpen((x) => !x)}>
        Saved ({journeys.length})
        <ChevronIcon />
      </button>
      {open && (
        <>
          <button
            className="fixed inset-0 z-10 cursor-default"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-20 mt-1 max-h-80 w-80 overflow-y-auto rounded-md border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            {journeys.map((j) => (
              <div
                key={j.id}
                className={`flex items-center gap-2 rounded px-2 py-1.5 text-sm ${
                  j.id === activeId
                    ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <button
                  className="flex-1 truncate text-left"
                  onClick={() => {
                    onPick(j.id);
                    setOpen(false);
                  }}
                  title={j.useCase}
                >
                  {j.useCase || 'Untitled'}
                </button>
                <button
                  className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-600 dark:hover:bg-slate-700"
                  onClick={() => onDelete(j.id)}
                  aria-label={`Delete ${j.useCase}`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Logo() {
  return (
    <span
      aria-hidden
      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-500 text-white shadow-sm"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path
          d="M3 17c3-6 6-2 9-6s6 2 9-4"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function PlusIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
      <path d="M2 4l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path
        d="M6 1l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"
        fill="currentColor"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" className="animate-spin" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" fill="none" />
      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}
