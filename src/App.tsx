import { useEffect, useRef } from 'react';
import { toPng } from 'html-to-image';
import { Header } from './components/Header';
import { JourneyGrid } from './components/JourneyGrid';
import { useStore } from './store';
import { downloadBlob } from './lib/journeyIO';

export default function App() {
  const journeys = useStore((s) => s.journeys);
  const activeId = useStore((s) => s.activeId);
  const setActive = useStore((s) => s.setActive);
  const createBlank = useStore((s) => s.createBlank);

  const gridRef = useRef<HTMLDivElement>(null);

  // Ensure there's always at least one journey to edit.
  useEffect(() => {
    const ids = Object.keys(journeys);
    if (ids.length === 0) {
      createBlank('Preordering a bicycle through a web shop');
    } else if (!activeId || !journeys[activeId]) {
      setActive(ids[0]);
    }
  }, [journeys, activeId, createBlank, setActive]);

  const journey = activeId ? journeys[activeId] : null;

  async function onExportPng() {
    if (!gridRef.current) return;
    try {
      const node = gridRef.current;
      const dataUrl = await toPng(node, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: getComputedStyle(document.body).backgroundColor,
      });
      const blob = await (await fetch(dataUrl)).blob();
      const slug =
        (journey?.useCase ?? 'journey')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 40) || 'journey';
      downloadBlob(`${slug}.png`, blob);
    } catch (err) {
      console.error('PNG export failed', err);
      alert(
        'PNG export failed: ' +
          (err instanceof Error ? err.message : 'unknown error'),
      );
    }
  }

  if (!journey) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-400">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header journey={journey} onExportPng={onExportPng} />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <JourneyGrid ref={gridRef} journey={journey} />
        <p className="mt-4 text-xs text-slate-400">
          Tip: click any cell to add items, click an item to edit it, drag the
          dots above each column to set the emotion. Everything autosaves to
          your browser.
        </p>
      </main>
    </div>
  );
}
