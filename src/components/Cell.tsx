import { useEffect, useRef, useState } from 'react';
import type { Item, PhaseName } from '../types';
import { useStore } from '../store';

type Props = {
  journeyId: string;
  phase: PhaseName;
  catId: string;
  items: Item[];
  accent: string;
};

export function Cell({ journeyId, phase, catId, items, accent }: Props) {
  const addItem = useStore((s) => s.addItem);
  const editItem = useStore((s) => s.editItem);
  const removeItem = useStore((s) => s.removeItem);

  const [drafting, setDrafting] = useState(false);
  const [draft, setDraft] = useState('');
  const draftRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (drafting) draftRef.current?.focus();
  }, [drafting]);

  function commitDraft() {
    const text = draft.trim();
    if (text) addItem(journeyId, phase, catId, text);
    setDraft('');
    setDrafting(false);
  }

  return (
    <div className="flex h-full flex-col gap-1.5 p-2">
      {items.map((it) => (
        <Chip
          key={it.id}
          item={it}
          accent={accent}
          onChange={(text) => editItem(journeyId, phase, catId, it.id, text)}
          onRemove={() => removeItem(journeyId, phase, catId, it.id)}
        />
      ))}
      {drafting ? (
        <textarea
          ref={draftRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              commitDraft();
            } else if (e.key === 'Escape') {
              setDraft('');
              setDrafting(false);
            }
          }}
          rows={2}
          className="resize-none rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          placeholder="New item…"
        />
      ) : (
        <button
          type="button"
          onClick={() => setDrafting(true)}
          className="group flex items-center gap-1 self-start rounded-md border border-dashed border-slate-300 px-1.5 py-0.5 text-xs text-slate-400 transition hover:border-slate-400 hover:text-slate-600 dark:border-slate-700 dark:hover:border-slate-600 dark:hover:text-slate-300"
          aria-label="Add item"
        >
          <span aria-hidden>+</span>
          <span>add</span>
        </button>
      )}
    </div>
  );
}

function Chip({
  item,
  accent,
  onChange,
  onRemove,
}: {
  item: Item;
  accent: string;
  onChange: (text: string) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.text);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => setText(item.text), [item.text]);
  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function commit() {
    const next = text.trim();
    if (next && next !== item.text) onChange(next);
    if (!next) onRemove();
    setEditing(false);
  }

  if (editing) {
    return (
      <textarea
        ref={inputRef}
        value={text}
        rows={2}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            setText(item.text);
            setEditing(false);
          }
        }}
        className="resize-none rounded-md border border-indigo-400 bg-white px-2 py-1 text-xs text-slate-900 shadow-sm focus:ring-1 focus:ring-indigo-500 dark:bg-slate-900 dark:text-slate-100"
      />
    );
  }

  return (
    <div
      className="group relative flex items-start gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      style={{ borderLeftWidth: 3, borderLeftColor: accent }}
    >
      <button
        type="button"
        className="flex-1 cursor-text whitespace-pre-wrap break-words text-left"
        onClick={() => setEditing(true)}
        aria-label={`Edit: ${item.text}`}
      >
        {item.text}
      </button>
      <button
        type="button"
        onClick={onRemove}
        className="invisible -mt-0.5 -mr-1 shrink-0 rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-rose-600 focus-visible:visible group-hover:visible dark:hover:bg-slate-800"
        aria-label="Delete item"
        title="Delete"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
          <path
            d="M3 3l6 6M9 3l-6 6"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}
