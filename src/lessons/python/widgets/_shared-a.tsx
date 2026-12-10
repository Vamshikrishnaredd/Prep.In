"use client";

// Helpers shared by the part-a Python lessons (data structures, generators, closures, OOP, gotchas).

import { useMemo, type ReactNode } from "react";
import { MemoryDiagram } from "@/components/visualizer/memory-diagram";
import type { Step } from "@/components/visualizer/types";
import { Narration } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";

const PY =
  /(#.*$)|((?:[rbfu]|rb|br|fr|rf)?(?:"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'))|(@[\w.]+)|\b(\d+(?:\.\d+)?(?:e-?\d+)?j?)\b|\b(def|return|for|in|if|elif|else|while|import|from|as|class|lambda|and|or|not|is|None|True|False|yield|with|pass|break|continue|try|except|finally|raise|global|nonlocal|assert|del|async|await)\b|\b(print|len|range|id|list|dict|tuple|set|str|int|float|bool|sum|min|max|abs|sorted|enumerate|zip|map|filter|any|all|isinstance|type|iter|next|super|self|object|frozenset|round|hash|repr|getattr|setattr|property|dataclass|lru_cache|wraps|deepcopy|copy)\b/g;

/** Syntax-highlight one line of Python. */
export function pyTokens(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(PY)) {
    const i = m.index ?? 0;
    if (i > last) out.push(line.slice(last, i));
    const cls = m[1]
      ? "text-zinc-400 italic"
      : m[2]
        ? "text-emerald-700"
        : m[3]
          ? "text-amber-700"
          : m[4]
            ? "text-orange-700"
            : m[5]
              ? "text-violet-700 font-medium"
              : "text-sky-700";
    out.push(
      <span key={i} className={cls}>
        {m[0]}
      </span>,
    );
    last = i + m[0].length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

const TONE = {
  indigo: { row: "bg-indigo-50", mark: "text-indigo-600" },
  rose: { row: "bg-rose-50", mark: "text-rose-600" },
  emerald: { row: "bg-emerald-50", mark: "text-emerald-600" },
  amber: { row: "bg-amber-50", mark: "text-amber-600" },
} as const;

export type Tone = keyof typeof TONE;

/**
 * Line-numbered Python with one active line (1-based). `done` lines get a faint tint,
 * `notes` are shown at the end of a line (e.g. "# -> 3").
 */
export function CodePane({
  lines,
  active,
  tone = "indigo",
  done,
  paused,
  notes,
  title,
  className = "",
}: {
  lines: readonly string[];
  active?: number | null;
  tone?: Tone;
  done?: readonly number[];
  /** Lines where a suspended frame is waiting (amber, with a pause mark). */
  paused?: readonly number[];
  notes?: Record<number, ReactNode>;
  title?: ReactNode;
  className?: string;
}) {
  const doneSet = new Set(done ?? []);
  const pausedSet = new Set(paused ?? []);
  const t = TONE[tone];
  return (
    <div className={`overflow-hidden rounded-xl border border-zinc-200 bg-white ${className}`}>
      {title && <div className="border-b border-zinc-100 bg-zinc-50/80 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{title}</div>}
      <pre className="overflow-x-auto py-2 font-mono text-[12.5px] leading-6">
        <code className="grid min-w-max grid-cols-[auto_auto_1fr]">
          {lines.map((line, idx) => {
            const n = idx + 1;
            const on = n === active;
            const wait = !on && pausedSet.has(n);
            const bg = on ? t.row : wait ? "bg-amber-50" : doneSet.has(n) ? "bg-zinc-50" : "";
            return (
              <span key={idx} className="contents">
                <span aria-hidden className={`w-5 pl-1.5 text-center text-[10px] ${on ? t.mark : wait ? "text-amber-600" : "text-transparent"} ${bg}`}>
                  {wait ? "⏸" : "▶"}
                </span>
                <span className={`select-none pr-3 text-right text-zinc-300 ${bg}`}>{n}</span>
                <span className={`pr-4 text-zinc-800 transition-colors duration-200 ${bg}`}>
                  {line ? pyTokens(line) : " "}
                  {notes?.[n] !== undefined && <span className="ml-3 text-zinc-400">{notes[n]}</span>}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}

/** Dark console panel. */
export function OutputPane({ lines, error, label = "Output" }: { lines: readonly ReactNode[]; error?: ReactNode; label?: string }) {
  return (
    <div className="rounded-xl bg-zinc-900 px-3.5 py-2.5 font-mono text-[12.5px] leading-6">
      <div className="mb-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{label}</div>
      {lines.length === 0 && !error && <div className="text-zinc-600">nothing printed yet</div>}
      {lines.map((l, i) => (
        <div key={i} className="whitespace-pre-wrap text-emerald-300">
          {l}
        </div>
      ))}
      {error && <div className="whitespace-pre-wrap text-rose-300">{error}</div>}
    </div>
  );
}

/** Code + names-and-objects memory picture, stepped line by line. Data format: src/components/visualizer/types.ts. */
export function MemorySteps({ code, steps, interval = 1500 }: { code: readonly string[]; steps: readonly Step[]; interval?: number }) {
  const st = useStepper(steps.length, { interval });
  const step = steps[st.i];
  const labels = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of steps) for (const o of s.objects) if (!map.has(o.id)) map.set(o.id, `#${map.size + 1}`);
    return map;
  }, [steps]);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="min-w-0 space-y-3">
        <CodePane lines={code} active={step.line || null} />
        <Narration>{step.note}</Narration>
        <OutputPane lines={step.output ?? []} />
        <StepControls stepper={st} label={`Step ${st.i} of ${steps.length - 1}${step.line ? ` · ran line ${step.line}` : ""}`} />
      </div>
      <div className="min-w-0 overflow-x-auto rounded-xl border border-zinc-200 bg-white p-4">
        <MemoryDiagram step={step as Step} label={(id) => labels.get(id) ?? "?"} />
      </div>
    </div>
  );
}

/** Small inline badge. */
export function Pill({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span
      className="inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[11.5px] font-semibold ring-1 ring-inset"
      style={color ? { color, background: `${color}14`, boxShadow: `inset 0 0 0 1px ${color}55` } : undefined}
    >
      {children}
    </span>
  );
}
