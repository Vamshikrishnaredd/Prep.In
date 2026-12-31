import Link from "next/link";
import type { ReactNode } from "react";
import { Say } from "@/components/i18n/lang";
import { getTopic } from "@/content/tracks";
import { isLive } from "@/lessons/registry";
import { teluguLessons } from "@/lessons/vastu/te";

/**
 * Blocks that make a lesson stick: one idea to remember, the classic mistake next to the right way,
 * and where the idea comes back. Server components (no hooks).
 */

/** The single sentence to remember, with an optional picture, reason and memory trick. Put it right after <Lead>. */
export function BigIdea({
  hook,
  because,
  mnemonic,
  children,
}: {
  hook: ReactNode;
  because?: ReactNode;
  mnemonic?: ReactNode;
  /** A small picture: a tiny SVG or a short visual. */
  children?: ReactNode;
}) {
  return (
    <section className="my-8 overflow-hidden rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-white shadow-sm">
      <div className="flex items-center gap-2 px-5 pt-4 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 max-sm:px-4">
        <svg className="shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2Z" />
        </svg>
        <Say>The one idea to remember</Say>
      </div>
      <p className="px-4 pt-2 text-xl font-semibold sm:px-5 leading-snug text-zinc-900 sm:text-2xl">{hook}</p>
      {because && <p className="px-4 pt-2 text-[15px] sm:px-5 leading-relaxed text-zinc-700">{because}</p>}
      {children && <div className="min-w-0 px-4 pt-4 sm:px-5">{children}</div>}
      {mnemonic && (
        <div className="mx-4 mt-4 rounded-xl bg-amber-50 sm:mx-5 px-4 py-2.5 text-[14.5px] leading-relaxed text-amber-950 ring-1 ring-amber-200">
          <span className="font-semibold">
            <Say>Memory trick</Say>:{" "}
          </span>
          {mnemonic}
        </div>
      )}
      <div className="pb-5" />
    </section>
  );
}

/** The tempting wrong method next to the right one. */
export function Trap({ title, wrong, right, why }: { title: ReactNode; wrong: ReactNode; right: ReactNode; why?: ReactNode }) {
  return (
    <div className="my-7">
      <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
        <svg className="shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01" />
        </svg>
        <span>
          <Say>Common mistake</Say>: {title}
        </span>
      </div>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-rose-700">✗ <Say>The tempting way</Say></div>
          <div className="lesson-prose lesson-tight mt-1.5 text-[15px] text-rose-950">{wrong}</div>
        </div>
        <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">✓ <Say>The right way</Say></div>
          <div className="lesson-prose lesson-tight mt-1.5 text-[15px] text-emerald-950">{right}</div>
        </div>
      </div>
      {why && (
        <p className="mt-2 text-[14.5px] leading-relaxed text-zinc-700">
          <span className="font-semibold text-zinc-900">
            <Say>Why</Say>:{" "}
          </span>
          {why}
        </p>
      )}
    </div>
  );
}

/** A link to a lesson that its track lists but nobody has written yet: shown as "Coming soon", not as a dead link. */
function comingSoon(href: string): boolean {
  const te = /^\/te\/vastu\/([a-z0-9-]+)$/.exec(href);
  if (te) return !Object.hasOwn(teluguLessons, te[1]);
  const m = /^\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(href);
  return Boolean(m && getTopic(m[1], m[2]) && !isLive(m[1], m[2]));
}

/** Where this idea comes back in other lessons. */
export function Connections({ items, title = <Say>Where this idea comes back</Say> }: { items: { href: string; title: string; why: ReactNode }[]; title?: ReactNode }) {
  return (
    <div className="my-8 rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">{title}</div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((it) =>
          comingSoon(it.href) ? (
            <div key={it.href} className="min-w-0 rounded-xl border border-dashed border-zinc-200 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-zinc-500">{it.title}</span>
                <span className="text-xs font-medium text-zinc-400">
                  <Say>Coming soon</Say>
                </span>
              </div>
              <div className="mt-0.5 text-sm leading-relaxed text-zinc-600">{it.why}</div>
            </div>
          ) : (
            <Link key={it.href} href={it.href} className="group min-w-0 rounded-xl border border-zinc-200 px-3.5 py-2.5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40">
              <div className="font-semibold text-zinc-900 group-hover:text-indigo-700">{it.title} →</div>
              <div className="mt-0.5 text-sm leading-relaxed text-zinc-600">{it.why}</div>
            </Link>
          ),
        )}
      </div>
    </div>
  );
}
