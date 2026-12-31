// Frame for every visual on a lesson page. No hooks, so usable from server or client components.

import { Children, isValidElement, type ReactNode } from "react";
import { Say } from "@/components/i18n/lang";

/** A drawing placed straight into a figure gets its own box, so only the drawing scrolls sideways on phones. */
function boxed(children: ReactNode): ReactNode {
  return Children.map(children, (c) => (isValidElement(c) && c.type === "svg" ? <div>{c}</div> : c));
}

export function Figure({
  title,
  caption,
  children,
  controls,
  layout = "stack",
  tag = <Say>Interactive</Say>,
  className = "",
}: {
  /** Short name of the visual, e.g. "Drag the vectors". */
  title?: ReactNode;
  /** What to try / what to notice. Shown under the visual. */
  caption?: ReactNode;
  children: ReactNode;
  /** Sliders, buttons and readouts. Rendered in a tinted band below (or beside) the visual. */
  controls?: ReactNode;
  /** "side" puts controls in a right column on wide screens. */
  layout?: "stack" | "side";
  /** Chip in the header. Pass null to hide. */
  tag?: ReactNode;
  className?: string;
}) {
  const side = layout === "side";
  return (
    <figure className={`my-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm max-sm:-mx-2 ${className}`}>
      {(title || tag) && (
        <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-2.5 sm:px-5">
          <div className="text-sm font-semibold text-zinc-900">{title}</div>
          {tag && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">
              <span className="size-1.5 rounded-full bg-indigo-500" />
              {tag}
            </span>
          )}
        </div>
      )}
      <div className={side && controls ? "grid lg:grid-cols-[minmax(0,1fr)_17.5rem]" : ""}>
        <div className="min-w-0 p-2.5 sm:p-5">{boxed(children)}</div>
        {controls && (
          <div className={`border-t border-zinc-100 bg-zinc-50/80 p-3.5 sm:p-4 sm:px-5 ${side ? "lg:border-l lg:border-t-0" : ""}`}>{controls}</div>
        )}
      </div>
      {caption && <figcaption className="border-t border-zinc-100 px-4 py-3 text-[13.5px] leading-relaxed text-zinc-600 sm:px-5">{caption}</figcaption>}
    </figure>
  );
}

/** A live number shown next to a visual (e.g. "det = 1.25"). */
export function Readout({ label, value, color, sub }: { label: ReactNode; value: ReactNode; color?: string; sub?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-zinc-200 bg-white px-3 py-2">
      <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-500">
        {color && <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />}
        <span className="min-w-0 max-sm:leading-tight max-sm:[overflow-wrap:anywhere] sm:truncate">{label}</span>
      </div>
      <div className="mt-auto pt-0.5 font-mono text-[15px] font-semibold tabular-nums text-zinc-900 max-sm:mt-0 max-sm:[overflow-wrap:anywhere]">{value}</div>
      {sub && <div className="text-[11px] text-zinc-500">{sub}</div>}
    </div>
  );
}

export function Readouts({ children, cols = 3 }: { children: ReactNode; cols?: 2 | 3 | 4 | 5 }) {
  const c = { 2: "grid-cols-2", 3: "grid-cols-2 sm:grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4", 5: "grid-cols-2 sm:grid-cols-5" }[cols];
  // An odd one out fills its row on phones instead of leaving a hole.
  return <div className={`pi-gap grid gap-2 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2 ${c}`}>{children}</div>;
}

/** Small status line under a visual: what just happened in a step-through. */
export function Narration({ children }: { children: ReactNode }) {
  return (
    <div aria-live="polite" className="pi-gap min-h-[3rem] rounded-xl bg-indigo-50/60 px-3.5 py-2.5 text-[14.5px] sm:px-4 sm:py-3 leading-relaxed text-zinc-800 ring-1 ring-indigo-100">
      {children}
    </div>
  );
}
