"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { HeapObject, Step } from "./types";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Draws the arrows between names/slots and the objects they point at.
 * Positions come from the rendered DOM, so the layout stays plain HTML + CSS
 * and the arrows follow it at any screen size.
 */
function drawArrows(root: HTMLElement, svg: SVGSVGElement) {
  const box = root.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  svg.querySelectorAll("path[data-edge]").forEach((p) => p.remove());

  root.querySelectorAll<HTMLElement>("[data-target]").forEach((src) => {
    const tgt = root.querySelector<HTMLElement>(`[data-obj="${src.dataset.target}"]`);
    if (!tgt) return;
    const s = src.getBoundingClientRect();
    const t = tgt.getBoundingClientRect();
    let d: string;

    if (src.dataset.kind === "name") {
      // Name chip (left column) -> object card (right column).
      const x1 = s.right - box.left;
      const y1 = s.top + s.height / 2 - box.top;
      const x2 = t.left - box.left - 3;
      const y2 = t.top + Math.min(t.height / 2, 30) - box.top;
      const dx = Math.max(24, (x2 - x1) / 2);
      d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
    } else {
      // Slot inside a container -> another object below it.
      const x1 = s.left + s.width / 2 - box.left;
      const y1 = s.top + s.height / 2 - box.top;
      const x2 = t.left - box.left + 30;
      const y2 = t.top - box.top - 3;
      const dy = Math.max(18, (y2 - y1) / 2);
      d = `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
    }

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("data-edge", "");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke-width", "2");
    const hot = src.dataset.changed === "true";
    path.setAttribute("stroke", hot ? "#d97706" : "#6366f1");
    path.setAttribute("marker-end", hot ? "url(#pv-head-hot)" : "url(#pv-head)");
    svg.appendChild(path);
  });
}

type Props = {
  step: Step;
  /** Short display label for an object id, e.g. "#1". */
  label: (id: string) => string;
};

export function MemoryDiagram({ step, label }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const changed = new Set(step.changed ?? []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return;
    const draw = () => drawArrows(root, svg);
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(root);
    let alive = true;
    document.fonts?.ready.then(() => alive && draw());
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [step]);

  const isEmpty = step.names.length === 0 && step.objects.length === 0;

  return (
    <div ref={rootRef} className="relative min-h-64">
      <svg ref={svgRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <marker id="pv-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#6366f1" />
          </marker>
          <marker id="pv-head-hot" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#d97706" />
          </marker>
        </defs>
      </svg>

      <div className="relative grid grid-cols-[minmax(4rem,auto)_1fr] gap-x-10 sm:gap-x-20">
        <ColumnTitle>Names</ColumnTitle>
        <ColumnTitle>Objects</ColumnTitle>

        <div className="flex flex-col gap-4 pt-1">
          {step.names.map((b) => {
            const hot = changed.has(b.name);
            return (
              <div
                key={b.name}
                data-kind="name"
                data-target={b.ref}
                data-changed={hot}
                className={`relative z-10 flex h-10 items-center justify-between gap-3 rounded-lg border bg-white pl-3 pr-2 font-mono text-sm font-semibold transition-colors duration-300 ${
                  hot ? "border-amber-400 bg-amber-50 text-amber-900" : "border-zinc-300 text-zinc-900"
                }`}
              >
                {b.name}
                <span className={`size-2 rounded-full ${hot ? "bg-amber-500" : "bg-indigo-500"}`} />
              </div>
            );
          })}
        </div>

        <div className="flex flex-col items-start gap-12 pt-1">
          {step.objects.map((o) => (
            <ObjectCard key={o.id} obj={o} hot={changed.has(o.id)} label={label(o.id)} />
          ))}
        </div>
      </div>

      {isEmpty && (
        <p className="absolute inset-x-0 top-14 text-center text-sm text-zinc-400">
          Memory is empty. Press Next to run the first line.
        </p>
      )}

      <ul className="sr-only">
        {step.names.map((b) => (
          <li key={b.name}>
            {b.name} points to object {label(b.ref)}
          </li>
        ))}
        {step.objects.map((o) => (
          <li key={o.id}>
            Object {label(o.id)}: {o.type}{" "}
            {o.kind === "value"
              ? o.value
              : `[${o.items.map((s) => ("value" in s ? s.value : `object ${label(s.ref)}`)).join(", ")}]`}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ColumnTitle({ children }: { children: ReactNode }) {
  return <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">{children}</div>;
}

function ObjectCard({ obj, hot, label }: { obj: HeapObject; hot: boolean; label: string }) {
  return (
    <div
      data-obj={obj.id}
      className={`pv-appear relative z-10 rounded-xl border bg-white shadow-sm transition-colors duration-300 ${
        hot ? "border-amber-400 ring-4 ring-amber-100" : "border-zinc-200"
      }`}
    >
      <div className="flex items-center justify-between gap-4 border-b border-zinc-100 px-3 py-1.5 text-xs">
        <span className="font-mono font-semibold text-violet-700">{obj.type}</span>
        <span className="font-mono text-zinc-400">id {label}</span>
      </div>
      {obj.kind === "value" ? (
        <div className="px-4 py-2 font-mono text-lg font-semibold text-zinc-900">{obj.value}</div>
      ) : (
        <div className="flex gap-1.5 p-2.5">
          {obj.items.length === 0 && <span className="px-2 font-mono text-sm text-zinc-400">empty</span>}
          {obj.items.map((slot, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              {"value" in slot ? (
                <span className="flex h-9 min-w-9 items-center justify-center rounded-md bg-zinc-100 px-2 font-mono text-sm font-semibold text-zinc-900">
                  {slot.value}
                </span>
              ) : (
                <span
                  data-kind="slot"
                  data-target={slot.ref}
                  className="flex h-9 min-w-9 items-center justify-center rounded-md bg-indigo-50"
                >
                  <span className="size-2 rounded-full bg-indigo-500" />
                </span>
              )}
              <span className="font-mono text-[10px] text-zinc-400">{i}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
