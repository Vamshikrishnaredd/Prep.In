"use client";

// "Practice by level": a bank of question types graded Easy / Medium / Hard. Each round draws different types with
// fresh numbers, remembers the types you miss, and can build a round from only those.

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { mulberry32, newSeed } from "@/lib/rng";
import { shuffle, type PracticeLevel, type Template } from "@/lib/practice";
import { readPractice, savePracticeRound, serverPractice, subscribePractice, type PracticeMode } from "@/lib/practice-store";
import { Figure } from "./figure";
import { Button, Segmented } from "./controls";
import { useInterval } from "./stepper";
import { C } from "./colors";

const LEVEL: Record<PracticeLevel, { name: string; like: string; chip: string }> = {
  1: { name: "Easy", like: "One step. Like Group 4 and Railway Group D.", chip: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  2: { name: "Medium", like: "Two or three steps. Like Group 2, SSC CGL Tier 1 and RRB NTPC.", chip: "bg-sky-50 text-sky-700 ring-sky-200" },
  3: { name: "Hard", like: "Several ideas together. Like SSC CGL Tier 2, bank PO and UPSC CSAT.", chip: "bg-violet-50 text-violet-700 ring-violet-200" },
};
const LETTERS = ["A", "B", "C", "D", "E"];

type Item = { t: Template; seed: number };
type Result = { ok: boolean; ms: number };

type TopicScore = { title: string; href: string; right: number; total: number };

const topicOf = (t: Template) => t.topic?.href ?? "";

/**
 * Draws `n` questions, using every type once before any type repeats. In a mixed bank the topic used least so far
 * goes next, so a round covers as many topics as it can. `seen` counts the questions drawn from each topic.
 */
function draw(bank: Template[], n: number, seed: number, seen: Record<string, number> = {}): Item[] {
  const rng = mulberry32(seed);
  const out: Item[] = [];
  while (out.length < n && bank.length > 0) {
    const pool = shuffle(rng, bank);
    while (pool.length > 0 && out.length < n) {
      let at = 0;
      for (let i = 1; i < pool.length; i++) if ((seen[topicOf(pool[i])] ?? 0) < (seen[topicOf(pool[at])] ?? 0)) at = i;
      const [t] = pool.splice(at, 1);
      seen[topicOf(t)] = (seen[topicOf(t)] ?? 0) + 1;
      out.push({ t, seed: Math.floor(rng() * 2 ** 31) });
    }
  }
  return out;
}

/** The score for each topic of a mixed round, weakest first. Empty when the bank has no topics. */
function topicScores(items: Item[], results: Result[]): TopicScore[] {
  const by = new Map<string, TopicScore>();
  items.forEach((x, k) => {
    const topic = x.t.topic;
    if (!topic || !results[k]) return;
    const s = by.get(topic.href) ?? { ...topic, right: 0, total: 0 };
    by.set(topic.href, { ...s, right: s.right + (results[k].ok ? 1 : 0), total: s.total + 1 });
  });
  return [...by.values()].sort((a, b) => a.right / a.total - b.right / b.total || b.total - a.total);
}

/** The questions of one round. Exported so that scripts/check-practice.cjs can test how a mixed round is spread. */
export function buildRound(bank: Template[], mode: PracticeMode, n: number, seed: number, weak: string[]): Item[] {
  if (mode === "weak") return draw(bank.filter((t) => weak.includes(t.id)), n, seed).sort((a, b) => a.t.level - b.t.level);
  if (mode === "mix") {
    const easy = Math.round(n * 0.3);
    const hard = Math.round(n * 0.3);
    const by = (l: PracticeLevel) => bank.filter((t) => t.level === l);
    const seen: Record<string, number> = {};
    return [...draw(by(1), easy, seed, seen), ...draw(by(2), n - easy - hard, seed + 1, seen), ...draw(by(3), hard, seed + 2, seen)];
  }
  return draw(bank.filter((t) => String(t.level) === mode), n, seed);
}

export function LevelDrill({
  id,
  bank,
  targets = [35, 50, 80],
  title = "Practice by level",
  counts = [10, 20, 30],
  startMode = "1",
}: {
  /** "track/lesson": the key progress is saved under. */
  id: string;
  bank: Template[];
  /** Seconds per question to aim for at Easy, Medium and Hard. */
  targets?: [number, number, number];
  /** Heading of the figure. */
  title?: string;
  /** Round lengths to offer. The first one is selected at the start. */
  counts?: [number, number, number];
  /** The card selected at the start. */
  startMode?: PracticeMode;
}) {
  const log = useSyncExternalStore(subscribePractice, readPractice, serverPractice)[id];
  const weak = useMemo(() => bank.filter((t) => (log?.miss[t.id] ?? 0) > 0).map((t) => t.id), [bank, log]);

  const [mode, setMode] = useState<PracticeMode>(startMode);
  const [count, setCount] = useState(counts[0]);
  const [items, setItems] = useState<Item[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(0);

  const item = items?.[idx] ?? null;
  const q = useMemo(() => (item ? item.t.make(mulberry32(item.seed)) : null), [item]);
  const done = items !== null && results.length === items.length;
  useInterval(items !== null && picked === null, 250, () => setNow(performance.now()));

  // `t` is the event's own timestamp, on the same clock as performance.now().
  function start(m: PracticeMode, t: number) {
    const size = m === "weak" ? Math.min(count, Math.max(5, weak.length * 2)) : count;
    setMode(m);
    setItems(buildRound(bank, m, size, newSeed(), weak));
    setIdx(0);
    setPicked(null);
    setResults([]);
    setT0(t);
    setNow(t);
  }
  function answer(i: number, t: number) {
    if (!items || !q || picked !== null) return;
    const next = [...results, { ok: i === q.answer, ms: Math.max(0, t - t0) }];
    setPicked(i);
    setResults(next);
    if (next.length === items.length) savePracticeRound(id, mode, next.map((r, k) => ({ id: items[k].t.id, ok: r.ok })));
  }
  function next(t: number) {
    if (!items || picked === null || idx >= items.length - 1) return;
    setIdx(idx + 1);
    setPicked(null);
    setT0(t);
    setNow(t);
  }
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (!q) return;
    const k = e.key.toLowerCase();
    const n = k.length === 1 ? ("12345".indexOf(k) >= 0 ? "12345".indexOf(k) : "abcde".indexOf(k)) : -1;
    if (n >= 0 && n < q.options.length && picked === null) {
      e.preventDefault();
      answer(n, e.timeStamp);
    } else if ((k === "enter" || k === "arrowright") && picked !== null && !done) {
      e.preventDefault();
      next(e.timeStamp);
    }
  }

  // ----- Choose a level -----
  if (!items || !item || !q) {
    const cards: { m: PracticeMode; name: string; like: string; types: number }[] = [
      ...([1, 2, 3] as const).map((l) => ({
        m: String(l) as PracticeMode,
        name: LEVEL[l].name,
        like: LEVEL[l].like,
        types: bank.filter((t) => t.level === l).length,
      })),
      { m: "mix", name: "Easy to hard", like: "Starts easy and climbs, like a full paper.", types: bank.length },
    ];
    return (
      <Figure title={title} tag="Exam practice" caption="New numbers every round. Your best scores and the types you miss are saved in this browser.">
        <div className="p-1.5 sm:p-5">
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Level">
            {cards.map((c) => {
              const on = mode === c.m || (mode === "weak" && c.m === "1");
              const best = log?.best[c.m];
              return (
                <button
                  key={c.m}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setMode(c.m)}
                  className={`rounded-xl border px-4 py-3 text-left transition-colors ${on ? "border-indigo-400 bg-indigo-50 ring-2 ring-indigo-200" : "border-zinc-200 bg-white hover:border-indigo-300"}`}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-zinc-900">{c.name}</span>
                    <span className="text-xs text-zinc-500">{best === undefined ? `${c.types} question types` : `Best ${best}%`}</span>
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-zinc-600">{c.like}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <Segmented
              label="Questions"
              value={count}
              onChange={setCount}
              options={counts.map((c) => ({ value: c, label: String(c) }))}
            />
            <Button variant="primary" onClick={(e) => start(mode === "weak" ? "1" : mode, e.timeStamp)}>
              Start practice
            </Button>
            {weak.length > 0 && <Button onClick={(e) => start("weak", e.timeStamp)}>Practise the {weak.length === 1 ? "type" : `${weak.length} types`} I missed</Button>}
          </div>
          {log && <p className="mt-3 text-[13px] text-zinc-500">You have practised {log.tried} questions here.</p>}
        </div>
      </Figure>
    );
  }

  const target = item.t.target ?? targets[item.t.level - 1];
  const secs = (picked === null ? Math.max(0, now - t0) : (results[idx]?.ms ?? 0)) / 1000;
  const late = secs > target;
  const right = results.filter((r) => r.ok).length;
  const missed = [...new Set(items.filter((_, k) => results[k] && !results[k].ok).map((x) => x.t.skill))];
  const share = results.length ? right / results.length : 0;
  const up = mode === "1" ? "2" : mode === "2" ? "3" : null;
  const topics = done ? topicScores(items, results) : [];

  // ----- Question, then the summary under the last one -----
  return (
    <Figure title={title} tag="Exam practice" caption={<><span className="pointer-coarse:hidden">Keys: 1–4 to answer, Enter for the next question.</span><span className="hidden pointer-coarse:inline">Your score is saved when you finish the round.</span></>}>
      <div onKeyDown={onKey} className="p-1.5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="flex items-center gap-2">
            <span className="font-semibold text-zinc-700">
              Question {idx + 1} / {items.length}
            </span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${LEVEL[item.t.level].chip}`}>{LEVEL[item.t.level].name}</span>
          </span>
          <span className="flex items-center gap-3 tabular-nums text-zinc-600">
            <span>
              Score <strong className="text-zinc-900">{right}</strong>/{results.length}
            </span>
            <span className={late ? "font-semibold text-orange-700" : ""}>
              {Math.floor(secs)} s <span className="text-zinc-400">of {target}</span>
            </span>
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100" aria-hidden>
          <div
            className="h-full rounded-full transition-[width] duration-200"
            style={{ width: `${(Math.min(1, secs / target) * 100).toFixed(1)}%`, backgroundColor: late ? C.orange : C.green }}
          />
        </div>

        <div className="mt-4 whitespace-pre-line text-[1.05rem] leading-relaxed text-zinc-900">{q.prompt}</div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {q.options.map((o, i) => {
            const isAns = i === q.answer;
            const cls =
              picked === null
                ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/50"
                : isAns
                  ? "border-emerald-400 bg-emerald-50 ring-2 ring-emerald-300"
                  : i === picked
                    ? "border-rose-400 bg-rose-50 ring-2 ring-rose-300"
                    : "border-zinc-200 bg-white opacity-50";
            return (
              <button
                key={i}
                type="button"
                onClick={(e) => answer(i, e.timeStamp)}
                disabled={picked !== null}
                aria-label={`Option ${LETTERS[i]}: ${o}`}
                className={`flex min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:cursor-default ${cls}`}
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-zinc-100 font-mono text-xs font-semibold text-zinc-600">{LETTERS[i]}</span>
                <span className="min-w-0 font-medium text-zinc-900">{o}</span>
                {picked !== null && isAns && <span className="ml-auto text-sm font-semibold text-emerald-700">✓</span>}
                {picked === i && !isAns && <span className="ml-auto text-sm font-semibold text-rose-700">✗</span>}
              </button>
            );
          })}
        </div>

        {picked !== null && (
          <div className="mt-4 space-y-3">
            <div className="whitespace-pre-line rounded-xl bg-zinc-50 px-4 py-3 text-[15px] leading-relaxed text-zinc-700 ring-1 ring-zinc-200">
              <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                {picked === q.answer ? "Correct. Solution" : `Answer: ${LETTERS[q.answer]}. Solution`}
              </div>
              {q.solution}
            </div>
            {q.shortcut && (
              <div className="whitespace-pre-line rounded-xl bg-amber-50 px-4 py-3 text-[15px] leading-relaxed text-amber-950 ring-1 ring-amber-200">
                <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-amber-700">Shortcut</div>
                {q.shortcut}
              </div>
            )}
            {item.t.topic && (
              <p className="text-[13px] text-zinc-500">
                Topic: <span className="font-semibold text-zinc-700">{item.t.topic.title}</span>. Question type: {item.t.skill}.
              </p>
            )}
            {!done ? (
              <Button variant="primary" onClick={(e) => next(e.timeStamp)}>
                Next question →
              </Button>
            ) : (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-4">
                <div className="text-lg font-semibold text-zinc-900">
                  {right} of {items.length} right ({Math.round(share * 100)}%)
                </div>
                <p className="mt-1 text-sm text-zinc-700">
                  Average {Math.round(results.reduce((a, r) => a + r.ms, 0) / results.length / 1000)} s a question.{" "}
                  {missed.length === 0 ? (
                    "Nothing missed."
                  ) : topics.length > 0 ? (
                    "Open a topic below to revise it."
                  ) : (
                    <>
                      To repeat: <strong>{missed.join("; ")}</strong>.
                    </>
                  )}
                </p>
                {topics.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Score by topic">
                    {topics.map((t) => (
                      <li key={t.href}>
                        <Link
                          href={t.href}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium no-underline ring-1 hover:ring-2 ${t.right === t.total ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-rose-50 text-rose-800 ring-rose-200"}`}
                        >
                          {t.title}
                          <span className="font-semibold tabular-nums">
                            {t.right}/{t.total}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {up && share >= 0.8 && (
                    <Button variant="primary" onClick={(e) => start(up, e.timeStamp)}>
                      Move up to {up === "2" ? "Medium" : "Hard"}
                    </Button>
                  )}
                  {missed.length > 0 && weak.length > 0 && (
                    <Button variant={share < 0.8 ? "primary" : "secondary"} onClick={(e) => start("weak", e.timeStamp)}>
                      Practise what I missed
                    </Button>
                  )}
                  {mode !== "weak" && <Button onClick={(e) => start(mode, e.timeStamp)}>Another round</Button>}
                  <Button onClick={() => setItems(null)}>Change level</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Figure>
  );
}
