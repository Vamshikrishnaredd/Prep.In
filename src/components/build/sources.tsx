// Source labels for the house-construction lessons: every Vastu rule and every engineering figure says what it rests on.
// Plain components without hooks: usable in lesson files and in widgets.

import type { ReactNode } from "react";
import { SRC_COLOR, SRC_LABEL, VASTU_AT_STAGE, VSRC_COLOR, VSRC_LABEL, VSRC_LONG, type LessonSlug, type Src, type VRule, type VSrc } from "@/lib/build/rules";

function Chip({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-4 text-white" style={{ backgroundColor: color }}>
      {children}
    </span>
  );
}

/** A chip naming the kind of source behind a Vastu rule. */
export function VSrcChip({ src }: { src: VSrc }) {
  return <Chip color={VSRC_COLOR[src]}>{VSRC_LABEL[src]}</Chip>;
}

/** A chip naming the kind of source behind an engineering figure. */
export function SrcChip({ src }: { src: Src }) {
  return <Chip color={SRC_COLOR[src]}>{SRC_LABEL[src]}</Chip>;
}

function Frame({ title, children, foot }: { title?: ReactNode; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="my-6 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
      {title && <div className="border-b border-zinc-200 bg-zinc-50/80 px-4 py-2.5 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">{title}</div>}
      <ul className="divide-y divide-zinc-100">{children}</ul>
      {foot && <div className="border-t border-zinc-100 px-4 py-2 text-xs leading-5 text-zinc-500">{foot}</div>}
    </div>
  );
}

/**
 * The Vastu rules of one building stage, each with its source kind, its text and verse, and any disagreement.
 * `only` keeps some source kinds; `rules` replaces the list with your own selection.
 */
export function VastuRules({
  lesson,
  only,
  rules,
  title = "What Vastu says at this stage",
  foot,
}: {
  lesson?: LessonSlug;
  only?: VSrc[];
  rules?: VRule[];
  title?: ReactNode;
  foot?: ReactNode;
}) {
  const list = (rules ?? (lesson ? VASTU_AT_STAGE[lesson] : [])).filter((r) => !only || only.includes(r.src));
  return (
    <Frame title={title} foot={foot}>
      {list.map((r, i) => (
        <li key={i} className="px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <VSrcChip src={r.src} />
            <span className="text-xs text-zinc-500">{r.cite}</span>
          </div>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-zinc-800">{r.rule}</p>
          {r.note && <p className="mt-1 text-[13px] leading-relaxed text-zinc-500">{r.note}</p>}
        </li>
      ))}
    </Frame>
  );
}

/**
 * A list of engineering rules, each with its source chip and clause.
 * `src` is used for entries that carry none; `standard` is put before an entry's bare clause ("cl. 10").
 */
export function EngRules({
  rules,
  title = "What the engineer's rule book says",
  src,
  standard,
  foot,
}: {
  rules: { rule: string; cite?: string; src?: Src }[];
  title?: ReactNode;
  src?: Src;
  standard?: string;
  foot?: ReactNode;
}) {
  return (
    <Frame title={title} foot={foot}>
      {rules.map((r, i) => {
        const kind = r.src ?? src;
        const cite = r.cite ? (standard && r.cite.startsWith("cl.") ? `${standard} ${r.cite}` : r.cite) : undefined;
        return (
          <li key={i} className="px-4 py-3">
            {(kind || cite) && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {kind && <SrcChip src={kind} />}
                {cite && <span className="text-xs text-zinc-500">{cite}</span>}
              </div>
            )}
            <p className={`text-[14.5px] leading-relaxed text-zinc-800 ${kind || cite ? "mt-1.5" : ""}`}>{r.rule}</p>
          </li>
        );
      })}
    </Frame>
  );
}

/** A key to the source chips. `kind` picks the Vastu chips, the engineering chips, or both. */
export function SourceKey({ kind = "both" }: { kind?: "vastu" | "eng" | "both" }) {
  const vastu: VSrc[] = ["old", "common", "two", "telugu", "one", "none"];
  const eng: Src[] = ["IS", "IS2", "guides", "one", "calc", "sample", "ours"];
  return (
    <div className="my-5 grid gap-x-6 gap-y-2 text-[13px] leading-relaxed text-zinc-600 sm:grid-cols-2">
      {kind !== "eng" &&
        vastu.map((v) => (
          <div key={v} className="flex items-start gap-2">
            <VSrcChip src={v} />
            <span>{VSRC_LONG[v]}</span>
          </div>
        ))}
      {kind !== "vastu" &&
        eng.map((e) => (
          <div key={e} className="flex items-start gap-2">
            <SrcChip src={e} />
            <span>{ENG_LONG[e]}</span>
          </div>
        ))}
    </div>
  );
}

const ENG_LONG: Record<Src, string> = {
  IS: "a figure read in the text of the Indian Standard that is named",
  IS2: "a figure that one or more guides attribute to a standard; the standard itself was not read for it",
  guides: "two or more builders' guides agree",
  one: "a single guide says so",
  calc: "plain arithmetic or geometry",
  sample: "a choice made for the sample house, not a rule",
  ours: "a site check these lessons add themselves; no source was read for it",
};
