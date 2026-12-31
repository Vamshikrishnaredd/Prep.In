"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { tracks } from "@/content/tracks";
import { vastuTe } from "@/content/vastu-te";
import { RateButtons, nextIntervals } from "@/components/lesson/recall-cards";
import { MASTERED_BOX, dueCards, getServerSnapshot, getSnapshot, inDays, rateCard, subscribe, today, type Deck, type Rating } from "@/lib/review-store";

type LessonName = { title: string; track: string; color: string };

const LESSONS = new Map<string, LessonName>(
  [...tracks.map((track) => ({ track, base: `/${track.slug}` })), { track: vastuTe, base: "/te/vastu" }].flatMap(({ track, base }) =>
    track.topics.map((tp): [string, LessonName] => [`${base}/${tp.slug}`, { title: tp.title, track: track.short, color: track.color }]),
  ),
);

function lessonOf(href: string) {
  return LESSONS.get(href) ?? { title: href, track: "", color: "#71717a" };
}

function LessonTag({ href }: { href: string }) {
  const l = lessonOf(href);
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 hover:bg-zinc-200">
      <span className="size-2 rounded-full" style={{ backgroundColor: l.color }} />
      {l.track ? `${l.track} · ` : ""}
      {l.title}
    </Link>
  );
}

function Overview({ deck, day, onStart }: { deck: Deck; day: number; onStart: () => void }) {
  const all = Object.values(deck);
  const due = dueCards(deck, day).length;
  const tomorrow = all.filter((c) => c.due === day + 1).length;
  const week = all.filter((c) => c.due > day && c.due <= day + 7).length;
  const mastered = all.filter((c) => c.box >= MASTERED_BOX).length;

  const byLesson = new Map<string, { n: number; due: number; mastered: number; next: number }>();
  for (const c of all) {
    const e = byLesson.get(c.href) ?? { n: 0, due: 0, mastered: 0, next: Infinity };
    e.n += 1;
    if (c.due <= day) e.due += 1;
    if (c.box >= MASTERED_BOX) e.mastered += 1;
    e.next = Math.min(e.next, c.due);
    byLesson.set(c.href, e);
  }
  const rows = [...byLesson.entries()].sort((a, b) => a[1].next - b[1].next);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Due today" value={due} strong />
        <Stat label="Due tomorrow" value={tomorrow} />
        <Stat label="Next 7 days" value={week} />
        <Stat label="Mastered" value={`${mastered} / ${all.length}`} />
      </div>
      <button
        type="button"
        disabled={due === 0}
        onClick={onStart}
        className="mt-5 w-full rounded-xl bg-violet-600 px-4 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
      >
        {due > 0 ? `Start review (${due} card${due === 1 ? "" : "s"}, about ${Math.max(1, Math.round(due / 4))} min)` : "Nothing due today. Come back tomorrow."}
      </button>
      <h2 className="mt-10 text-sm font-semibold uppercase tracking-wider text-zinc-500">Your cards by lesson</h2>
      <div className="mt-3 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {rows.map(([href, e]) => (
          <div key={href} className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3 last:border-0">
            <LessonTag href={href} />
            <div className="flex gap-4 text-xs text-zinc-500 tabular-nums">
              <span>{e.n} cards</span>
              <span>{e.mastered} mastered</span>
              <span className={e.due > 0 ? "font-semibold text-violet-700" : ""}>{e.due > 0 ? `${e.due} due now` : `next ${inDays(e.next - day)}`}</span>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Stat({ label, value, strong }: { label: string; value: number | string; strong?: boolean }) {
  return (
    <div className={`rounded-2xl border px-4 py-3 ${strong ? "border-violet-200 bg-violet-50" : "border-zinc-200 bg-white"}`}>
      <div className="text-xs font-medium text-zinc-500">{label}</div>
      <div className={`mt-0.5 text-2xl font-semibold tabular-nums ${strong ? "text-violet-700" : "text-zinc-900"}`}>{value}</div>
    </div>
  );
}

export function ReviewSession() {
  const deck = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [queue, setQueue] = useState<string[] | null>(null);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [requeued, setRequeued] = useState<string[]>([]);
  const [tally, setTally] = useState<[number, number, number]>([0, 0, 0]);

  if (deck === null) return <div className="h-64 animate-pulse rounded-2xl bg-zinc-100" />;
  const day = today();

  if (Object.keys(deck).length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="text-lg font-semibold text-zinc-900">Your review deck is empty</div>
        <p className="mt-2 leading-relaxed text-zinc-600">
          Every aptitude lesson ends with <b>Test your memory</b> cards. Answer them from memory and rate yourself; each card then lands here and
          comes back just before you would forget it: tomorrow, then in 2, 4, 8, 16 days. A few minutes a day keeps every formula and shortcut
          fresh until exam day.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/quantitative-aptitude" className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">
            Quantitative Aptitude
          </Link>
          <Link href="/reasoning" className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">
            Reasoning
          </Link>
        </div>
      </div>
    );
  }

  if (queue === null) {
    return (
      <Overview
        deck={deck}
        day={day}
        onStart={() => {
          setQueue(dueCards(deck, day).map((c) => c.key));
          setPos(0);
          setFlipped(false);
          setRequeued([]);
          setTally([0, 0, 0]);
        }}
      />
    );
  }

  const key = queue[pos];
  const card = key ? deck[key] : undefined;

  if (!card) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="text-lg font-semibold text-zinc-900">Done for today</div>
        <p className="mt-2 text-zinc-600">
          Knew it: {tally[2]} · Hard: {tally[1]} · Forgot: {tally[0]}. Your next cards are due{" "}
          {inDays(Math.min(...Object.values(deck).map((c) => c.due)) - day)}.
        </p>
        <button type="button" onClick={() => setQueue(null)} className="mt-4 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700">
          Back to overview
        </button>
      </div>
    );
  }

  function rate(r: Rating) {
    if (!card || !queue) return;
    rateCard(card, r);
    setTally((t) => t.map((v, j) => (j === r ? v + 1 : v)) as [number, number, number]);
    // A forgotten card is shown once more at the end of today's session.
    if (r === 0 && !requeued.includes(card.key)) {
      setQueue([...queue, card.key]);
      setRequeued([...requeued, card.key]);
    }
    setFlipped(false);
    setPos(pos + 1);
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LessonTag href={card.href} />
        <span className="text-xs text-zinc-400 tabular-nums">
          {pos + 1} / {queue.length}
        </span>
      </div>
      <div className="mt-4 whitespace-pre-line text-xl font-semibold leading-snug text-zinc-900">{card.front}</div>
      {flipped ? (
        <>
          <div className="mt-4 whitespace-pre-line rounded-lg bg-emerald-50 px-4 py-3 text-[15px] leading-relaxed text-emerald-950 ring-1 ring-emerald-200">{card.back}</div>
          <RateButtons intervals={nextIntervals(deck, card.key)} onRate={rate} />
        </>
      ) : (
        <button type="button" onClick={() => setFlipped(true)} className="mt-5 w-full rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700">
          I have my answer: show it
        </button>
      )}
      <button type="button" onClick={() => setQueue(null)} className="mt-4 text-xs font-medium text-zinc-500 hover:text-zinc-800 max-sm:-mb-2 max-sm:mt-2 max-sm:py-2.5 max-sm:text-sm">
        Stop and go back
      </button>
    </div>
  );
}
