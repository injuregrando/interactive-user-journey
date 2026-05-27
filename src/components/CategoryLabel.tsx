import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import type { Category, Journey } from '../types';

export function CategoryLabel({
  journey,
  category,
  index,
  total,
}: {
  journey: Journey;
  category: Category;
  index: number;
  total: number;
}) {
  const renameCategory = useStore((s) => s.renameCategory);
  const removeCategory = useStore((s) => s.removeCategory);
  const moveCategory = useStore((s) => s.moveCategory);

  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(category.label);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => setLabel(category.label), [category.label]);
  useEffect(() => {
    if (editing) {
      ref.current?.focus();
      ref.current?.select();
    }
  }, [editing]);

  function commit() {
    const next = label.trim();
    if (next && next !== category.label) renameCategory(journey.id, category.id, next);
    else setLabel(category.label);
    setEditing(false);
  }

  function confirmRemove() {
    if (window.confirm(`Remove category "${category.label}"? This deletes all items in this row.`)) {
      removeCategory(journey.id, category.id);
    }
  }

  return (
    <div className="group flex h-full flex-col justify-between gap-2 border-r border-slate-200 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="flex items-start justify-between gap-2">
        {editing ? (
          <input
            ref={ref}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                setLabel(category.label);
                setEditing(false);
              }
            }}
            className="w-full rounded border border-indigo-400 bg-white px-1.5 py-0.5 text-sm font-medium dark:bg-slate-900"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-left text-sm font-semibold uppercase tracking-wide text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            {category.label}
          </button>
        )}
      </div>
      <div className="flex items-center gap-1 text-slate-400 opacity-0 transition group-hover:opacity-100">
        <IconButton
          label="Move up"
          disabled={index === 0}
          onClick={() => moveCategory(journey.id, category.id, -1)}
        >
          ↑
        </IconButton>
        <IconButton
          label="Move down"
          disabled={index === total - 1}
          onClick={() => moveCategory(journey.id, category.id, 1)}
        >
          ↓
        </IconButton>
        <IconButton label="Rename" onClick={() => setEditing(true)}>
          ✎
        </IconButton>
        <IconButton label="Remove" onClick={confirmRemove} danger>
          ×
        </IconButton>
      </div>
    </div>
  );
}

function IconButton({
  children,
  onClick,
  disabled,
  label,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`rounded p-1 text-xs leading-none transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-slate-800 ${
        danger ? 'hover:text-rose-600' : 'hover:text-slate-700 dark:hover:text-slate-200'
      }`}
    >
      {children}
    </button>
  );
}
