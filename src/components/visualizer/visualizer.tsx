"use client";

import { useEffect, useMemo, useState } from "react";
import { CodeView } from "./code-view";
import { MemoryDiagram } from "./memory-diagram";
import type { Example } from "./types";

export function Visualizer({ examples }: { examples: Example[] }) {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);

  const example = examples[exampleIdx];
  const step = example.steps[stepIdx];
  const last = example.steps.length - 1;

  // Number objects in the order they first appear, so ids read "#1", "#2", ...
  const labels = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of example.steps) {
      for (const o of s.objects) if (!map.has(o.id)) map.set(o.id, `#${map.size + 1}`);
    }
    return map;
  }, [example]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (e.key === "ArrowRight") setStepIdx((i) => Math.min(i + 1, last));
      if (e.key === "ArrowLeft") setStepIdx((i) => Math.max(i - 1, 0));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  function pickExample(i: number) {
    setExampleIdx(i);
    setStepIdx(0);
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3 sm:p-5">
      <div role="tablist" aria-label="Examples" className="flex flex-wrap gap-2">
        {examples.map((ex, i) => {
          const active = i === exampleIdx;
          return (
            <button
              key={ex.id}
              role="tab"
              aria-selected={active}
              onClick={() => pickExample(i)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-zinc-900 text-white"
                  : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:text-zinc-900 hover:ring-zinc-300"
              }`}
            >
              <span className="mr-1.5 text-xs opacity-60">{i + 1}</span>
              {ex.title}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-zinc-600">{example.summary}</p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="flex flex-col gap-4">
          <CodeView code={example.code} current={step.line} />

          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>
                Step {stepIdx} of {last}
                {step.line > 0 && <> · ran line {step.line}</>}
              </span>
              <span className="hidden sm:inline">Tip: use ← → keys</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-100">
              <div
                className="h-full rounded-full bg-indigo-500 transition-[width] duration-300"
                style={{ width: `${(stepIdx / last) * 100}%` }}
              />
            </div>
            <p aria-live="polite" className="mt-3 min-h-[4.5rem] text-[15px] leading-relaxed text-zinc-800">
              {step.note}
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                onClick={() => setStepIdx(0)}
                disabled={stepIdx === 0}
                className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40 disabled:hover:bg-transparent"
              >
                Reset
              </button>
              <div className="flex-1" />
              <button
                onClick={() => setStepIdx((i) => Math.max(i - 1, 0))}
                disabled={stepIdx === 0}
                className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 disabled:hover:bg-transparent"
              >
                ← Back
              </button>
              <button
                onClick={() => setStepIdx((i) => (i === last ? 0 : i + 1))}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
              >
                {stepIdx === last ? "Replay" : stepIdx === 0 ? "Run line 1 →" : "Next →"}
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-zinc-900 p-4 font-mono text-sm">
            <div className="mb-2 text-xs font-sans font-semibold uppercase tracking-wider text-zinc-500">Output</div>
            {step.output?.length ? (
              step.output.map((line, i) => (
                <div key={i} className="text-emerald-300">
                  {line}
                </div>
              ))
            ) : (
              <div className="text-zinc-600">Nothing printed yet</div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white p-4 sm:p-6">
          <MemoryDiagram step={step} label={(id) => labels.get(id) ?? "?"} />
        </div>
      </div>
    </section>
  );
}
