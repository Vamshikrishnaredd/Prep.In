"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useT, type T } from "@/components/i18n/lang";
import { mix } from "@/lib/i18n";
import { INTERVALS, cardKey, getServerSnapshot, getSnapshot, inDays, rateCard, subscribe, today, type Deck, type Rating } from "@/lib/review-store";

type Card = { front: string; back: string };

/** "today", "tomorrow" or "in 4 days", in the language of the page. */
function when(t: T, days: number): string {
  return days > 1 ? t("in {n} days", { n: days }) : t(inDays(days));
}

/** Days until the card comes back for each rating, given what the deck already knows about it. */
export function nextIntervals(deck: Deck | null, key: string): [number, number, number] {
  const prev = deck?.[key];
  const hard = INTERVALS[prev ? prev.box : 0];
  const knew = INTERVALS[prev ? Math.min(INTERVALS.length - 1, prev.box + 1) : 1];
  return [INTERVALS[0], hard, knew];
}

export function RateButtons({ intervals, onRate }: { intervals: [number, number, number]; onRate: (r: Rating) => void }) {
  const t = useT();
  const opts: { r: Rating; label: string; cls: string }[] = [
    { r: 0, label: t("Forgot"), cls: "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100" },
    { r: 1, label: t("Hard"), cls: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100" },
    { r: 2, label: t("Knew it"), cls: "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100" },
  ];
  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {opts.map((o) => (
        <button key={o.r} type="button" onClick={() => onRate(o.r)} className={`rounded-xl border px-1.5 py-2.5 text-center sm:px-2 sm:py-2 transition-colors ${o.cls}`}>
          <span className="block text-sm font-semibold">{o.label}</span>
          <span className="block text-[11px] opacity-80">{t("back {when}", { when: when(t, intervals[o.r]) })}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Flashcards at the end of a lesson. The reader answers from memory, flips, and rates honestly; the rating
 * schedules the card on the Review page. Cards are plain text so they can be stored and shown anywhere.
 */
export function RecallCards({ cards, title }: { cards: Card[]; title?: string }) {
  const t = useT();
  const href = usePathname() ?? "";
  const deck = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<(Rating | null)[]>(() => cards.map(() => null));
  const [toast, setToast] = useState<string | null>(null);

  const done = i >= cards.length;
  const card = cards[Math.min(i, cards.length - 1)];
  const key = cardKey(href, card.front);
  const known = results.filter((r) => r === 2).length;

  function rate(r: Rating) {
    const saved = rateCard({ href, front: card.front, back: card.back }, r);
    setToast(t("Saved. That card comes back {when}.", { when: when(t, saved.due - today()) }));
    setResults((prev) => prev.map((x, j) => (j === i ? r : x)));
    setFlipped(false);
    setI(i + 1);
  }

  function restart() {
    setI(0);
    setFlipped(false);
    setResults(cards.map(() => null));
    setToast(null);
  }

  return (
    <div className="my-8 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-violet-700">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="6" width="14" height="14" rx="2" />
            <path d="M7 3h12a2 2 0 0 1 2 2v12" />
          </svg>
          {title ?? t("Test your memory")}
        </div>
        <div className="flex gap-1" aria-label={t("Progress")}>
          {cards.map((_, j) => {
            const r = results[j];
            const c = r === 2 ? "bg-emerald-500" : r === 1 ? "bg-amber-400" : r === 0 ? "bg-rose-400" : j === i ? "bg-violet-500" : "bg-zinc-200";
            return <span key={j} className={`h-1.5 w-4 rounded-full ${c}`} />;
          })}
        </div>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600">
        {mix(
          t(
            "Answer each card from memory first (say it out loud or write it down), then flip it and rate yourself honestly. Your rating decides when the card comes back on the {page}, just before you would forget it.",
          ),
          {
            page: (
              <Link href="/review" className="font-medium text-violet-700 underline-offset-2 hover:underline">
                {t("Review page")}
              </Link>
            ),
          },
        )}
      </p>

      {!done ? (
        <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
          <div className="text-xs font-medium text-zinc-400">
            {t("Card {n} of {all}", { n: i + 1, all: cards.length })}
          </div>
          <div className="mt-1 whitespace-pre-line text-lg font-semibold leading-snug text-zinc-900">{card.front}</div>
          {flipped ? (
            <>
              <div className="mt-3 whitespace-pre-line rounded-lg bg-emerald-50 px-3.5 py-2.5 text-[15px] leading-relaxed text-emerald-950 ring-1 ring-emerald-200">
                {card.back}
              </div>
              <RateButtons intervals={nextIntervals(deck, key)} onRate={rate} />
            </>
          ) : (
            <button
              type="button"
              onClick={() => setFlipped(true)}
              className="mt-4 w-full rounded-xl bg-violet-600 px-4 py-3 text-sm sm:py-2.5 font-semibold text-white shadow-sm transition-colors hover:bg-violet-700"
            >
              {t("I have my answer: show it")}
            </button>
          )}
          {toast && <div className="mt-3 text-xs text-zinc-500">{toast}</div>}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
          <div className="text-lg font-semibold text-zinc-900">
            {t("You knew {n} of {all} cards.", { n: known, all: cards.length })}
          </div>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600">
            {t(
              "All {all} are saved on this device. Cards you forgot come back tomorrow; cards you knew come back later and later. A few minutes of review each day is what makes these ideas permanent.",
              { all: cards.length },
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/review" className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-violet-700">
              {t("Open the Review page")}
            </Link>
            <button type="button" onClick={restart} className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">
              {t("Go through again")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
