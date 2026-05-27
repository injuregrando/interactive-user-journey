import { useMemo, useRef } from 'react';
import { PHASE_COLORS, type Journey } from '../types';
import { useStore } from '../store';

const HEIGHT = 110;
const PAD_Y = 14;

export function EmotionCurve({ journey }: { journey: Journey }) {
  const setEmotion = useStore((s) => s.setEmotion);
  const svgRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef<number | null>(null);

  const cols = journey.phases.length;
  const points = useMemo(() => {
    return journey.phases.map((p, i) => ({
      x: (i + 0.5) / cols, // 0..1
      y: emotionToY(p.emotion),
      emotion: p.emotion,
      name: p.name,
    }));
  }, [journey.phases, cols]);

  function emotionToY(e: number) {
    // emotion -2..+2 → y HEIGHT-PAD_Y..PAD_Y
    const t = (e + 2) / 4;
    return PAD_Y + (1 - t) * (HEIGHT - PAD_Y * 2);
  }
  function yToEmotion(y: number) {
    const usable = HEIGHT - PAD_Y * 2;
    const t = 1 - (y - PAD_Y) / usable;
    const raw = t * 4 - 2;
    return Math.max(-2, Math.min(2, Math.round(raw)));
  }

  function setFromPointer(idx: number, clientY: number) {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const y = ((clientY - rect.top) / rect.height) * HEIGHT;
    setEmotion(journey.id, journey.phases[idx].name, yToEmotion(y));
  }

  return (
    <div className="relative" style={{ height: HEIGHT }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 100 ${HEIGHT}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        onPointerMove={(e) => {
          if (draggingRef.current === null) return;
          setFromPointer(draggingRef.current, e.clientY);
        }}
        onPointerUp={() => (draggingRef.current = null)}
        onPointerLeave={() => (draggingRef.current = null)}
      >
        {/* Gridlines */}
        {[-2, -1, 0, 1, 2].map((e) => {
          const y = emotionToY(e);
          return (
            <line
              key={e}
              x1={0}
              x2={100}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity={e === 0 ? 0.18 : 0.07}
              strokeDasharray={e === 0 ? '' : '0.6 0.8'}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
        {/* Curve */}
        <polyline
          points={points.map((p) => `${p.x * 100},${p.y}`).join(' ')}
          fill="none"
          stroke="url(#emotion-gradient)"
          strokeWidth={2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <defs>
          <linearGradient id="emotion-gradient" x1="0" x2="1" y1="0" y2="0">
            {points.map((p, i) => (
              <stop
                key={i}
                offset={`${(i / Math.max(1, points.length - 1)) * 100}%`}
                stopColor={PHASE_COLORS[p.name]}
              />
            ))}
          </linearGradient>
        </defs>
        {/* Points */}
        {points.map((p, i) => (
          <g key={i} transform={`translate(${p.x * 100} ${p.y})`}>
            <circle
              r={2.2}
              fill={PHASE_COLORS[p.name]}
              stroke="white"
              strokeWidth={0.6}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}
      </svg>

      {/* Overlay invisible thumbs for pointer/keyboard control. Positioned with %
          width so they line up with the SVG no matter how wide the column is. */}
      <div className="pointer-events-none absolute inset-0 grid grid-cols-5">
        {journey.phases.map((p, i) => (
          <div
            key={p.name}
            className="pointer-events-auto relative flex justify-center"
          >
            <button
              type="button"
              role="slider"
              aria-label={`${p.name} emotion`}
              aria-valuemin={-2}
              aria-valuemax={2}
              aria-valuenow={p.emotion}
              aria-valuetext={`${p.emotion}`}
              onPointerDown={(e) => {
                draggingRef.current = i;
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                setFromPointer(i, e.clientY);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setEmotion(journey.id, p.name, p.emotion + 1);
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setEmotion(journey.id, p.name, p.emotion - 1);
                }
              }}
              className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border border-white bg-white shadow ring-1 ring-slate-300 transition active:cursor-grabbing dark:bg-slate-100"
              style={{
                top: `${(emotionToY(p.emotion) / HEIGHT) * 100}%`,
                left: '50%',
                borderColor: PHASE_COLORS[p.name],
                boxShadow: `0 0 0 2px ${PHASE_COLORS[p.name]}33`,
              }}
            >
              <span
                className="block h-full w-full rounded-full"
                style={{ backgroundColor: PHASE_COLORS[p.name] }}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
