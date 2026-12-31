// Building blocks for lesson pages. No hooks, so these render on the server.
// Plain <p>, <ul>, <ol>, <strong>, <code> written directly inside <Section> are styled
// automatically (see .lesson-prose in globals.css).

import { isValidElement, type ReactNode } from "react";
import { Say } from "@/components/i18n/lang";
import { TexBlock } from "@/components/math/tex";
import { textLength } from "@/lib/i18n";

/** Opening paragraph of a lesson: why this matters, in plain words. */
export function Lead({ children }: { children: ReactNode }) {
  return <div className="lesson-prose lesson-lead">{children}</div>;
}

export function Section({ id, title, eyebrow, children }: { id: string; title: ReactNode; eyebrow?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 pt-10 sm:scroll-mt-24 sm:pt-12">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">{eyebrow}</p>}
      <h2 className="group mt-1 text-[1.45rem] font-semibold leading-snug tracking-tight text-zinc-900">
        <a href={`#${id}`} className="outline-none">
          {title}
          <span aria-hidden className="ml-2 text-zinc-300 opacity-0 transition-opacity group-hover:opacity-100">
            #
          </span>
        </a>
      </h2>
      <div className="lesson-prose mt-3">{children}</div>
    </section>
  );
}

/** Smaller heading inside a section. */
export function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 mt-8 text-[1.08rem] font-semibold tracking-tight text-zinc-900">{children}</h3>;
}

const CALLOUTS = {
  intuition: { title: "Intuition", box: "bg-violet-50/70 ring-violet-200", icon: "text-violet-600", head: "text-violet-900" },
  tip: { title: "Interview tip", box: "bg-indigo-50/70 ring-indigo-200", icon: "text-indigo-600", head: "text-indigo-900" },
  pitfall: { title: "Common pitfall", box: "bg-amber-50/80 ring-amber-200", icon: "text-amber-600", head: "text-amber-900" },
  note: { title: "Note", box: "bg-zinc-50 ring-zinc-200", icon: "text-zinc-500", head: "text-zinc-900" },
  definition: { title: "Definition", box: "bg-sky-50/70 ring-sky-200", icon: "text-sky-600", head: "text-sky-900" },
  example: { title: "Worked example", box: "bg-emerald-50/60 ring-emerald-200", icon: "text-emerald-600", head: "text-emerald-900" },
} as const;

function CalloutIcon({ kind }: { kind: keyof typeof CALLOUTS }) {
  const p = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (kind) {
    case "intuition":
      return (
        <svg {...p}>
          <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2Z" />
        </svg>
      );
    case "tip":
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1" />
        </svg>
      );
    case "pitfall":
      return (
        <svg {...p}>
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01" />
        </svg>
      );
    case "definition":
      return (
        <svg {...p}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14ZM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />
        </svg>
      );
    case "example":
      return (
        <svg {...p}>
          <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
        </svg>
      );
    default:
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4M12 8h.01" />
        </svg>
      );
  }
}

export function Callout({ kind = "note", title, children }: { kind?: keyof typeof CALLOUTS; title?: ReactNode; children: ReactNode }) {
  const c = CALLOUTS[kind];
  return (
    <aside className={`my-6 rounded-xl px-4 py-3.5 ring-1 sm:px-5 ${c.box}`}>
      <div className={`flex items-center gap-2 text-sm font-semibold ${c.head}`}>
        <span className={c.icon}>
          <CalloutIcon kind={kind} />
        </span>
        {title ?? <Say>{c.title}</Say>}
      </div>
      <div className="lesson-prose lesson-tight mt-1.5 text-[15px]">{children}</div>
    </aside>
  );
}

/** A displayed formula with an optional name and a "where" legend. */
export function Formula({
  tex,
  phoneTex,
  label,
  where,
  children,
}: {
  tex: string;
  /** Narrower layout for phones, for a block of equations that cannot wrap by itself (aligned, cases). */
  phoneTex?: string;
  label?: ReactNode;
  /** [symbol (TeX), meaning] pairs. */
  where?: [string, ReactNode][];
  /** Optional sentence under the formula. */
  children?: ReactNode;
}) {
  return (
    <div className="my-6 min-w-0 rounded-xl bg-zinc-50 px-3.5 py-3 ring-1 ring-zinc-200 sm:px-6">
      {label && <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{label}</div>}
      <TexBlock className={`text-[1.05rem] text-zinc-900 ${phoneTex ? "max-sm:hidden" : ""}`}>{tex}</TexBlock>
      {phoneTex && <TexBlock className="text-[1.05rem] text-zinc-900 sm:hidden">{phoneTex}</TexBlock>}
      {where && (
        <dl className="mt-1 grid gap-x-6 gap-y-1 border-t border-zinc-200 pt-2.5 text-[13.5px] text-zinc-600 sm:grid-cols-2">
          {where.map(([sym, meaning], i) => (
            <div key={i} className="flex items-baseline gap-2">
              <dt className="shrink-0 text-zinc-900">
                <TexInline tex={sym} />
              </dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      )}
      {children && <div className="mt-2 text-[13.5px] leading-relaxed text-zinc-600">{children}</div>}
    </div>
  );
}

// Local import to avoid a cycle in consumers that only need blocks.
import { Tex } from "@/components/math/tex";
function TexInline({ tex }: { tex: string }) {
  return <Tex>{tex}</Tex>;
}

/** "Cheat sheet": the points to remember for the interview. */
export function KeyIdeas({ items, title = <Say>Cheat sheet</Say> }: { items: { title: ReactNode; body: ReactNode }[]; title?: ReactNode }) {
  return (
    <div className="my-6">
      {title && <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{title}</div>}
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((k, i) => (
          <div key={i} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
            <div className="flex items-start gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-indigo-600 font-mono text-xs font-bold text-white">{i + 1}</span>
              <div className="min-w-0">
                <div className="font-semibold leading-snug text-zinc-900">{k.title}</div>
                <div className="mt-1 text-[14px] leading-relaxed text-zinc-600">{k.body}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Rough length of the text inside a node, to choose a table layout. TeX commands count as one character. */
function textLen(n: ReactNode): number {
  if (typeof n === "string") {
    return Math.round(textLength(n.replace(/\\[a-zA-Z]+/g, "x").replace(/[{}^_]/g, "")));
  }
  if (typeof n === "number") return String(n).length;
  if (Array.isArray(n)) return n.reduce((a: number, c: ReactNode) => a + textLen(c), 0);
  return isValidElement<{ children?: ReactNode }>(n) ? textLen(n.props.children) : 0;
}

/**
 * A comparison table. On phones a table of short values stays a table; one with sentences in it becomes
 * a list of cards, one per row, with the column names as labels, so nothing is cut off at the edge.
 */
export function CompareTable({ head, rows, caption }: { head: ReactNode[]; rows: ReactNode[][]; caption?: ReactNode }) {
  const longest = Math.max(0, ...rows.flatMap((r) => r.map(textLen)));
  const cards = head.length > 2 ? longest > 14 : longest > 70;
  // Long cells get their label above the text, short ones beside it.
  const above = Math.max(0, ...rows.flatMap((r) => r.slice(1).map(textLen))) > 42;
  return (
    <div className="my-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-xs">
      <table className={`w-full border-collapse text-left text-[14px] sm:min-w-[32rem] ${cards ? "max-sm:block" : "max-sm:text-[13px]"}`}>
        <thead className={cards ? "max-sm:hidden" : ""}>
          <tr className="border-b border-zinc-200 bg-zinc-50/80">
            {head.map((h, i) => (
              <th key={i} className="px-4 py-2.5 text-[12px] font-semibold uppercase tracking-wide text-zinc-500 max-sm:px-2.5 max-sm:text-[11px] max-sm:tracking-normal">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={cards ? "max-sm:block" : ""}>
          {rows.map((r, i) => (
            <tr key={i} className={`border-b border-zinc-100 last:border-0 ${cards ? "max-sm:block max-sm:border-zinc-200 max-sm:px-4 max-sm:py-3.5" : ""}`}>
              {r.map((c, j) => (
                <td
                  key={j}
                  className={`px-4 py-2.5 align-top leading-relaxed ${j === 0 ? "font-medium text-zinc-900" : "text-zinc-700"} ${
                    !cards
                      ? "max-sm:px-2.5"
                      : j === 0
                        ? "max-sm:block max-sm:p-0 max-sm:text-[15px] max-sm:font-semibold"
                        : `max-sm:p-0 max-sm:pt-2 ${above ? "max-sm:block" : "max-sm:grid max-sm:grid-cols-[6.5rem_minmax(0,1fr)] max-sm:gap-x-3"}`
                  }`}
                >
                  {cards && j > 0 ? (
                    <>
                      <span className={`text-[11px] font-semibold uppercase text-zinc-500 sm:hidden ${above ? "block leading-relaxed" : "pt-[3px] leading-snug"}`}>{head[j]}</span>
                      <div className="min-w-0">{c}</div>
                    </>
                  ) : (
                    c
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {caption && <div className="border-t border-zinc-100 px-4 py-2 text-xs text-zinc-500">{caption}</div>}
    </div>
  );
}

/** A numbered procedure (algorithm steps, a recipe for answering). */
export function StepsList({ items }: { items: { title: ReactNode; body?: ReactNode }[] }) {
  return (
    <ol className="my-6 space-y-0">
      {items.map((it, i) => (
        <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
          {i < items.length - 1 && <span aria-hidden className="absolute left-[13px] top-8 h-[calc(100%-2rem)] w-px bg-zinc-200" />}
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white font-mono text-[13px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
            {i + 1}
          </span>
          <div className="min-w-0 pt-0.5">
            <div className="font-semibold text-zinc-900">{it.title}</div>
            {it.body && <div className="mt-0.5 text-[15px] leading-relaxed text-zinc-600">{it.body}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function TwoCol({ children }: { children: ReactNode }) {
  return <div className="my-6 grid gap-4 md:grid-cols-2">{children}</div>;
}

/** Simple bordered card, e.g. for side-by-side comparisons. */
export function Card({ title, children, accent }: { title?: ReactNode; children: ReactNode; accent?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs" style={accent ? { borderTop: `3px solid ${accent}` } : undefined}>
      {title && <div className="mb-1.5 font-semibold text-zinc-900">{title}</div>}
      <div className="lesson-prose lesson-tight text-[14.5px]">{children}</div>
    </div>
  );
}

const LEVEL_STYLE = {
  Easy: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Medium: "bg-amber-50 text-amber-800 ring-amber-200",
  Hard: "bg-rose-50 text-rose-700 ring-rose-200",
} as const;

export type InterviewQuestion = { q: ReactNode; a: ReactNode; level?: keyof typeof LEVEL_STYLE };

/** Interview questions with model answers, collapsed by default. */
export function InterviewQuestions({ items, title = <Say>Interview questions</Say> }: { items: InterviewQuestion[]; title?: ReactNode }) {
  return (
    <section id="interview-questions" className="scroll-mt-20 pt-10 sm:scroll-mt-24 sm:pt-12">
      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
        <Say>Practice</Say>
      </p>
      <h2 className="mt-1 text-[1.45rem] font-semibold tracking-tight text-zinc-900">{title}</h2>
      <p className="mt-1 text-sm text-zinc-500">
        <Say>Answer out loud first, then open the card to compare with a strong answer.</Say>
      </p>
      <div className="mt-4 divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
        {items.map((it, i) => (
          <details key={i} className="group">
            {/* Phones: number, level and + on the first row, then the question at full width. */}
            <summary className="flex cursor-pointer list-none flex-wrap items-start gap-x-3 gap-y-2 px-4 py-4 hover:bg-zinc-50/80 sm:flex-nowrap sm:px-5 [&::-webkit-details-marker]:hidden">
              <span className="mt-0.5 font-mono text-xs font-semibold text-zinc-400">Q{i + 1}</span>
              <span className="min-w-0 font-medium leading-snug text-zinc-900 max-sm:order-4 max-sm:basis-full sm:flex-1">{it.q}</span>
              {it.level && <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 max-sm:order-2 ${LEVEL_STYLE[it.level]}`}><Say>{it.level}</Say></span>}
              <span aria-hidden className="mt-0.5 text-lg leading-none text-zinc-400 transition-transform group-open:rotate-45 max-sm:order-3 max-sm:ml-auto">
                +
              </span>
            </summary>
            <div className="lesson-prose lesson-tight border-t border-dashed border-zinc-200 bg-zinc-50/50 px-4 py-4 text-[15px] sm:px-5 sm:pl-12">{it.a}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
