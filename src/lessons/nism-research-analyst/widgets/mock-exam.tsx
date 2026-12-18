"use client";

// Full-length NISM-Series-XV mock exam: 80 multiple-choice questions + 5 case-lets of 4, weighted like the syllabus,
// a 2-hour clock, +1 / −0.25 / 0 marking and a chapter-by-chapter report. Questions come from every lesson's drill
// generator (genNism) and case-let generator (caseNism), so each paper is new; a paper code rebuilds the same paper.

import Link from "next/link";
import { isValidElement, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Toggle } from "@/components/viz/controls";
import { useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import type { DrillQuestion, Rng } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";
import { genNism as gRa, caseNism as cRa } from "./ra-profession-markets";
import { genNism as gTerms, caseNism as cTerms } from "./equity-debt-terms";
import { genNism as gAppr, caseNism as cAppr } from "./research-approaches";
import { genNism as gEcon, caseNism as cEcon } from "./economic-analysis";
import { genNism as gInd, caseNism as cInd } from "./industry-analysis";
import { genNism as gCo, caseNism as cCo } from "./company-analysis";
import { genNism as gFs, caseNism as cFs } from "./financial-statements";
import { genNism as gRatio, caseNism as cRatio } from "./ratio-analysis";
import { genNism as gCa, caseNism as cCa } from "./corporate-actions";
import { genNism as gDcf, caseNism as cDcf } from "./dcf-valuation";
import { genNism as gRel, caseNism as cRel } from "./relative-valuation";
import { genNism as gComm, caseNism as cComm } from "./commodities-analysis";
import { genNism as gRisk, caseNism as cRisk } from "./risk-return";
import { genNism as gRep, caseNism as cRep } from "./research-reports";
import { genNism as gReg, caseNism as cReg } from "./ra-regulations";
import { genNism as gCh, caseNism as cCh } from "./technical-charts";
import { genNism as gTi, caseNism as cTi } from "./technical-indicators";

const T = "/nism-research-analyst";
const LETTERS = ["A", "B", "C", "D", "E"];
const TOTAL = 100;
const MCQ = 80;
const CASES = 5;
const NEG = 0.25;
const PASS = 60;
const MINUTES = 120;

type LessonRef = { slug: string; title: string; gen: (rng: Rng) => DrillQuestion; cases: (rng: Rng) => DrillQuestion[] };
type Chapter = { id: string; name: string; marks: number; lessons: LessonRef[] };

/** The workbook's chapters with their syllabus marks (they add up to 100) and the lessons that teach them. */
const CHAPTERS: Chapter[] = [
  { id: "1–2", name: "The research analyst profession and the securities market", marks: 3, lessons: [{ slug: "ra-profession-markets", title: "The RA & the securities market", gen: gRa, cases: cRa }] },
  { id: "3", name: "Terminology in equity and debt markets", marks: 2, lessons: [{ slug: "equity-debt-terms", title: "Equity, debt & commodity terms", gen: gTerms, cases: cTerms }] },
  { id: "4", name: "Fundamentals of research", marks: 5, lessons: [{ slug: "research-approaches", title: "Approaches to research", gen: gAppr, cases: cAppr }] },
  { id: "5", name: "Economic analysis", marks: 5, lessons: [{ slug: "economic-analysis", title: "Economic analysis", gen: gEcon, cases: cEcon }] },
  { id: "6", name: "Industry analysis", marks: 8, lessons: [{ slug: "industry-analysis", title: "Industry analysis", gen: gInd, cases: cInd }] },
  { id: "7", name: "Company analysis: business and governance", marks: 6, lessons: [{ slug: "company-analysis", title: "Company analysis", gen: gCo, cases: cCo }] },
  {
    id: "8",
    name: "Company analysis: financial analysis",
    marks: 12,
    lessons: [
      { slug: "financial-statements", title: "Reading financial statements", gen: gFs, cases: cFs },
      { slug: "ratio-analysis", title: "Ratios, DuPont & forecasting", gen: gRatio, cases: cRatio },
    ],
  },
  { id: "9", name: "Corporate actions", marks: 5, lessons: [{ slug: "corporate-actions", title: "Corporate actions", gen: gCa, cases: cCa }] },
  {
    id: "10",
    name: "Valuation principles",
    marks: 12,
    lessons: [
      { slug: "dcf-valuation", title: "Valuation: price, value & DCF", gen: gDcf, cases: cDcf },
      { slug: "relative-valuation", title: "Relative valuation", gen: gRel, cases: cRel },
    ],
  },
  { id: "11", name: "Fundamental analysis of commodities", marks: 5, lessons: [{ slug: "commodities-analysis", title: "Commodities", gen: gComm, cases: cComm }] },
  { id: "12", name: "Fundamentals of risk and return", marks: 7, lessons: [{ slug: "risk-return", title: "Risk & return", gen: gRisk, cases: cRisk }] },
  { id: "13", name: "Qualities of a good research report", marks: 5, lessons: [{ slug: "research-reports", title: "Writing a good research report", gen: gRep, cases: cRep }] },
  { id: "14", name: "Legal and regulatory environment", marks: 10, lessons: [{ slug: "ra-regulations", title: "SEBI rules for research analysts", gen: gReg, cases: cReg }] },
  {
    id: "15",
    name: "Technical analysis",
    marks: 15,
    lessons: [
      { slug: "technical-charts", title: "Charts, trends & patterns", gen: gCh, cases: cCh },
      { slug: "technical-indicators", title: "Technical indicators", gen: gTi, cases: cTi },
    ],
  },
];

/** Chapters that always get a case-let (the numeric heart of the paper): financial analysis and valuation. */
const FIXED_CASES = [6, 8];
/** The other chapters big enough (5+ marks) to carry a case-let; three are drawn per paper. */
const CASE_POOL = [2, 3, 4, 5, 7, 9, 10, 11, 12, 13];

type Item = { q: DrillQuestion; ch: number; lesson: number; caseNo: number | null };

/** Plain text of a prompt, for spotting duplicate questions. */
function textOf(n: ReactNode): string {
  if (n == null || typeof n === "boolean") return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(textOf).join("");
  if (isValidElement(n)) return textOf((n.props as { children?: ReactNode }).children);
  return "";
}

function questionKey(q: DrillQuestion): string {
  const p = textOf(q.prompt).replace(/\s+/g, " ").trim();
  // Short prompts ("Which of these…?") are told apart by their options; option order is shuffled, so sort them.
  return p.length >= 30 ? p : `${p}|${q.options.map(textOf).sort().join("|")}`;
}

function shuffle<X>(arr: X[], rng: Rng): X[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** "Chapter 8", or "Chapters 1–2" for the combined first two chapters. */
const chapterLabel = (id: string) => `${id.includes("–") ? "Chapters" : "Chapter"} ${id}`;

const subSeed = (rng: Rng) => Math.floor(rng() * 2147483647);

/** Builds a whole paper from one seed: the same seed always gives the same 100 questions in the same order. */
function buildPaper(seed: number): Item[] {
  const rng = mulberry32(seed);
  const caseChs = [...FIXED_CASES, ...shuffle([...CASE_POOL], rng).slice(0, CASES - FIXED_CASES.length)].sort((a, b) => a - b);
  const seen = new Set<string>();
  const caseItems: Item[] = [];
  caseChs.forEach((ci, caseNo) => {
    const li = Math.floor(rng() * CHAPTERS[ci].lessons.length);
    for (const q of CHAPTERS[ci].lessons[li].cases(mulberry32(subSeed(rng)))) {
      seen.add(questionKey(q));
      caseItems.push({ q, ch: ci, lesson: li, caseNo });
    }
  });
  const mcq: Item[] = [];
  CHAPTERS.forEach((chp, ci) => {
    const n = chp.marks - (caseChs.includes(ci) ? 4 : 0);
    let li = Math.floor(rng() * chp.lessons.length);
    for (let k = 0; k < n; k++) {
      const gen = chp.lessons[li].gen;
      let pickQ: DrillQuestion | null = null;
      let fallback: DrillQuestion | null = null;
      for (let tries = 0; tries < 120 && !pickQ; tries++) {
        const cand = gen(mulberry32(subSeed(rng)));
        if (cand.caselet) continue; // a lone part of a case-let reads oddly among the MCQs
        fallback = cand;
        if (!seen.has(questionKey(cand))) pickQ = cand;
      }
      const q = pickQ ?? fallback;
      if (!q) continue;
      seen.add(questionKey(q));
      mcq.push({ q, ch: ci, lesson: li, caseNo: null });
      li = (li + 1) % chp.lessons.length;
    }
  });
  return [...shuffle(mcq, rng), ...caseItems];
}

// ---------- Saved state: this browser only ----------

type Attempt = {
  v: 1;
  seed: number;
  timed: boolean;
  startedAt: number;
  deadline: number | null;
  answers: (number | null)[];
  marked: boolean[];
  visited: boolean[];
  cur: number;
  submittedAt?: number;
};
type HistoryRow = { at: number; code: string; marks: number; right: number; wrong: number; blank: number; secs: number };

const ATTEMPT_KEY = "prepin.nism-mock.attempt.v1";
const HISTORY_KEY = "prepin.nism-mock.history.v1";
const EVT = "prepin-nism-mock";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage full or blocked: the exam still works, it just can't be resumed after a reload.
  }
  window.dispatchEvent(new Event(EVT));
}
function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}
function parse<X>(raw: string | null, fallback: X): X {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as X;
  } catch {
    return fallback;
  }
}

const code = (seed: number) => seed.toString(36).toUpperCase().padStart(6, "0");
const fmtMarks = (v: number) => String(Math.round(v * 100) / 100).replace("-", "−");
function clock(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h > 0 ? `${h}:` : ""}${String(m).padStart(h > 0 ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
}

function score(paper: Item[], a: Attempt) {
  let right = 0;
  let wrong = 0;
  const byCh = CHAPTERS.map(() => ({ n: 0, right: 0, wrong: 0 }));
  paper.forEach((it, i) => {
    const ans = a.answers[i];
    byCh[it.ch].n++;
    if (ans === null || ans === undefined) return;
    if (ans === it.q.answer) {
      right++;
      byCh[it.ch].right++;
    } else {
      wrong++;
      byCh[it.ch].wrong++;
    }
  });
  return { right, wrong, blank: paper.length - right - wrong, marks: right - NEG * wrong, byCh };
}

// ---------- The exam ----------

type Phase = "intro" | "exam" | "confirm" | "result";

export function MockExam() {
  const attemptRaw = useSyncExternalStore(subscribe, () => read(ATTEMPT_KEY), () => null);
  const historyRaw = useSyncExternalStore(subscribe, () => read(HISTORY_KEY), () => null);
  const saved = useMemo(() => parse<Attempt | null>(attemptRaw, null), [attemptRaw]);
  const history = useMemo(() => parse<HistoryRow[]>(historyRaw, []), [historyRaw]);

  const [phase, setPhase] = useState<Phase>("intro");
  const [att, setAtt] = useState<Attempt | null>(null);
  // Handlers read the latest attempt from here, so two quick clicks never act on a stale copy.
  const attRef = useRef<Attempt | null>(null);
  const [timed, setTimed] = useState(true);
  const [now, setNow] = useState(0);
  const [filter, setFilter] = useState<"wrong" | "blank" | "marked" | "all">("wrong");

  const paperSeed = att ? att.seed : null;
  const paper = useMemo(() => (paperSeed === null ? null : buildPaper(paperSeed)), [paperSeed]);

  function save(next: Attempt) {
    attRef.current = next;
    setAtt(next);
    write(ATTEMPT_KEY, JSON.stringify(next));
  }

  function begin(seed: number) {
    const t = Date.now();
    const next: Attempt = {
      v: 1,
      seed,
      timed,
      startedAt: t,
      deadline: timed ? t + MINUTES * 60 * 1000 : null,
      answers: Array(TOTAL).fill(null),
      marked: Array(TOTAL).fill(false),
      visited: Array.from({ length: TOTAL }, (_, i) => i === 0),
      cur: 0,
    };
    setNow(t);
    save(next);
    setPhase("exam");
  }

  function finish(a: Attempt, t: number) {
    const done: Attempt = { ...a, submittedAt: a.deadline ? Math.min(t, a.deadline) : t };
    const s = score(buildPaper(a.seed), done);
    const row: HistoryRow = { at: t, code: code(a.seed), marks: s.marks, right: s.right, wrong: s.wrong, blank: s.blank, secs: Math.round((done.submittedAt! - a.startedAt) / 1000) };
    write(HISTORY_KEY, JSON.stringify([row, ...history].slice(0, 20)));
    save(done);
    setFilter(s.wrong > 0 ? "wrong" : "all");
    setPhase("result");
  }

  function resume() {
    if (!saved) return;
    const t = Date.now();
    attRef.current = saved;
    setAtt(saved);
    setNow(t);
    if (saved.submittedAt) {
      setPhase("result");
    } else if (saved.deadline && t >= saved.deadline) {
      finish(saved, t);
    } else {
      setPhase("exam");
    }
  }

  useInterval(phase === "exam" || phase === "confirm", 1000, () => {
    const t = Date.now();
    setNow(t);
    const a = attRef.current;
    if (a && a.deadline && t >= a.deadline && !a.submittedAt) finish(a, t);
  });

  function go(i: number) {
    const a = attRef.current;
    if (!a) return;
    const visited = a.visited.slice();
    visited[i] = true;
    save({ ...a, cur: i, visited });
  }
  function choose(i: number) {
    const a = attRef.current;
    if (!a || a.submittedAt) return;
    const answers = a.answers.slice();
    answers[a.cur] = i;
    save({ ...a, answers });
  }
  function clearAnswer() {
    const a = attRef.current;
    if (!a || a.submittedAt) return;
    const answers = a.answers.slice();
    answers[a.cur] = null;
    save({ ...a, answers });
  }
  function toggleMark() {
    const a = attRef.current;
    if (!a || a.submittedAt) return;
    const marked = a.marked.slice();
    marked[a.cur] = !marked[a.cur];
    save({ ...a, marked });
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const a = attRef.current;
    if (phase !== "exam" || !a || !paper) return;
    const k = e.key.toLowerCase();
    const n = k.length === 1 ? ("1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k)) : -1;
    if (n >= 0 && n < paper[a.cur].q.options.length) {
      e.preventDefault();
      choose(n);
    } else if (k === "arrowright" || k === "enter") {
      e.preventDefault();
      if (a.cur < TOTAL - 1) go(a.cur + 1);
    } else if (k === "arrowleft") {
      e.preventDefault();
      if (a.cur > 0) go(a.cur - 1);
    } else if (k === "m") {
      e.preventDefault();
      toggleMark();
    }
  }

  // ----- Intro -----
  if (phase === "intro" || !att || !paper) {
    const unfinished = saved && !saved.submittedAt;
    return (
      <Figure title="NISM-Series-XV mock exam" tag="Mock exam">
        <div className="flex flex-col items-center gap-4 px-2 py-8 text-center">
          <div className="text-lg font-semibold text-zinc-900">100 questions · 2 hours · +1 right, −0.25 wrong, 0 blank · pass at 60</div>
          <p className="max-w-xl text-sm leading-relaxed text-zinc-600">
            80 multiple-choice questions, then 5 case-lets of 4 questions each. Nothing is checked until you submit, as in the real exam. Your progress is saved in this
            browser, so a reload does not lose the paper, but the clock keeps running.
          </p>
          <Toggle label="Timed: 2-hour clock, submits itself at zero" checked={timed} onChange={setTimed} />
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="primary" onClick={() => begin(Math.floor(Math.random() * 2147483647))}>
              Start a new paper
            </Button>
            {unfinished && (
              <Button onClick={resume}>
                Resume paper {code(saved.seed)} ({saved.answers.filter((x) => x !== null).length} answered
                {saved.deadline ? `, clock ends ${new Date(saved.deadline).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}` : ""})
              </Button>
            )}
            {saved && saved.submittedAt && <Button onClick={resume}>See your last result (paper {code(saved.seed)})</Button>}
          </div>
          {history.length > 0 && <HistoryTable rows={history} />}
        </div>
      </Figure>
    );
  }

  const cur = att.cur;
  const it = paper[cur];
  const remaining = att.deadline ? att.deadline - now : null;
  const elapsed = (att.submittedAt ?? now) - att.startedAt;
  const answered = att.answers.filter((x) => x !== null).length;
  const markedCount = att.marked.filter(Boolean).length;

  // ----- Result -----
  if (phase === "result") {
    const s = score(paper, att);
    const pass = s.marks >= PASS;
    const weak = CHAPTERS.map((chp, ci) => ({ chp, ci, pct: s.byCh[ci].n ? (s.byCh[ci].right - NEG * s.byCh[ci].wrong) / s.byCh[ci].n : 1 }))
      .filter((w) => w.pct < 0.6)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 3);
    const shown = paper
      .map((p, i) => ({ p, i }))
      .filter(({ p, i }) => {
        const a = att.answers[i];
        if (filter === "wrong") return a !== null && a !== p.q.answer;
        if (filter === "blank") return a === null;
        if (filter === "marked") return att.marked[i];
        return true;
      });
    return (
      <Figure title={`Result: paper ${code(att.seed)}`} tag="Mock exam">
        <div className="space-y-6 p-1 sm:p-2">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[13px] font-medium text-zinc-500">Your score</div>
              <div className="text-4xl font-bold tabular-nums text-zinc-900">
                {fmtMarks(s.marks)} <span className="text-xl font-semibold text-zinc-400">/ 100</span>
              </div>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${pass ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-rose-50 text-rose-700 ring-rose-200"}`}
            >
              {pass ? "Pass" : "Below the pass mark"} (pass mark {PASS})
            </span>
          </div>
          <Readouts cols={4}>
            <Readout label="Right" value={s.right} color={C.green} sub={`+${s.right} marks`} />
            <Readout label="Wrong" value={s.wrong} color={C.red} sub={`−${fmtMarks(NEG * s.wrong)} marks`} />
            <Readout label="Left blank" value={s.blank} sub="0 marks" />
            <Readout label="Time used" value={clock(elapsed)} sub={`of ${MINUTES / 60}:00:00`} />
          </Readouts>

          <div>
            <div className="mb-2 text-sm font-semibold text-zinc-900">By chapter</div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500">
                    <th className="py-1.5 pr-2 font-medium">Ch.</th>
                    <th className="py-1.5 pr-2 font-medium">Topic and lesson</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Qs</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Right</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Wrong</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Marks</th>
                    <th className="w-28 py-1.5 font-medium">Share of marks</th>
                  </tr>
                </thead>
                <tbody>
                  {CHAPTERS.map((chp, ci) => {
                    const b = s.byCh[ci];
                    const m = b.right - NEG * b.wrong;
                    const pct = b.n ? Math.max(0, m / b.n) : 0;
                    return (
                      <tr key={chp.id} className="border-b border-zinc-100 align-top">
                        <td className="py-1.5 pr-2 tabular-nums text-zinc-500">{chp.id}</td>
                        <td className="py-1.5 pr-2">
                          <div className="text-zinc-900">{chp.name}</div>
                          <div className="text-xs">
                            {chp.lessons.map((l, k) => (
                              <span key={l.slug}>
                                {k > 0 && " · "}
                                <Link href={`${T}/${l.slug}`} className="text-indigo-700 hover:underline">
                                  {l.title}
                                </Link>
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-1.5 pr-2 text-right tabular-nums">{b.n}</td>
                        <td className="py-1.5 pr-2 text-right tabular-nums text-emerald-700">{b.right}</td>
                        <td className="py-1.5 pr-2 text-right tabular-nums text-rose-700">{b.wrong}</td>
                        <td className="py-1.5 pr-2 text-right font-semibold tabular-nums">{fmtMarks(m)}</td>
                        <td className="py-2">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-zinc-100" title={`${Math.round(pct * 100)}%`}>
                            <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, backgroundColor: pct >= 0.6 ? C.green : C.orange }} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {weak.length > 0 && (
              <p className="mt-3 text-[13.5px] leading-relaxed text-zinc-700">
                <strong>Revise first:</strong>{" "}
                {weak.map((w, k) => (
                  <span key={w.chp.id}>
                    {k > 0 && "; "}
                    {chapterLabel(w.chp.id).toLowerCase()} ({Math.max(0, Math.round(w.pct * 100))}%):{" "}
                    {w.chp.lessons.map((l, j) => (
                      <span key={l.slug}>
                        {j > 0 && " and "}
                        <Link href={`${T}/${l.slug}`} className="text-indigo-700 hover:underline">
                          {l.title}
                        </Link>
                      </span>
                    ))}
                  </span>
                ))}
                . Each lesson&apos;s exam drill gives unlimited practice on that chapter.
              </p>
            )}
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-zinc-900">Review the paper</div>
              <Segmented
                size="sm"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "wrong", label: `Wrong (${s.wrong})` },
                  { value: "blank", label: `Blank (${s.blank})` },
                  { value: "marked", label: `Marked (${markedCount})` },
                  { value: "all", label: "All 100" },
                ]}
              />
            </div>
            {shown.length === 0 ? (
              <p className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-600">Nothing in this list.</p>
            ) : (
              <ol className="space-y-4">
                {shown.map(({ p, i }) => (
                  <li key={i} className="rounded-xl border border-zinc-200 p-3 sm:p-4">
                    <ReviewItem item={p} n={i} picked={att.answers[i]} />
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => begin(Math.floor(Math.random() * 2147483647))}>
              New paper
            </Button>
            <Button onClick={() => begin(att.seed)}>Retake this paper</Button>
          </div>
          {history.length > 0 && <HistoryTable rows={history} />}
        </div>
      </Figure>
    );
  }

  // ----- Exam and confirm -----
  const low = remaining !== null && remaining < 10 * 60 * 1000;
  const veryLow = remaining !== null && remaining < 5 * 60 * 1000;
  return (
    <Figure title={`Mock exam · paper ${code(att.seed)}`} tag="Mock exam">
      <div onKeyDown={onKey}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-4 text-[13px] text-zinc-600">
            <span>
              Answered <strong className="tabular-nums text-zinc-900">{answered}</strong>/{TOTAL}
            </span>
            <span
              className={`rounded-lg px-2 py-0.5 font-mono text-sm font-semibold tabular-nums ${veryLow ? "bg-rose-50 text-rose-700" : low ? "bg-orange-50 text-orange-700" : "bg-zinc-100 text-zinc-800"}`}
              aria-live="off"
            >
              {remaining !== null ? `${clock(remaining)} left` : `${clock(elapsed)} (untimed)`}
            </span>
          </div>
          <Button variant="primary" size="sm" onClick={() => setPhase(phase === "confirm" ? "exam" : "confirm")}>
            {phase === "confirm" ? "Back to the paper" : "Submit paper"}
          </Button>
        </div>

        <div className="grid gap-5 pt-4 lg:grid-cols-[minmax(0,1fr)_15.5rem]">
          <div className="min-w-0">
            {phase === "confirm" ? (
              <div className="rounded-xl bg-zinc-50 p-5 text-center">
                <div className="text-lg font-semibold text-zinc-900">Submit the paper?</div>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-zinc-600">
                  You have answered {answered} of {TOTAL}. {TOTAL - answered} unanswered question{TOTAL - answered === 1 ? "" : "s"} will score 0
                  {markedCount > 0 ? `, and ${markedCount} ${markedCount === 1 ? "is" : "are"} still marked for review` : ""}. You cannot change answers after this.
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <Button onClick={() => setPhase("exam")}>Back to the paper</Button>
                  <Button variant="primary" onClick={() => finish(att, Date.now())}>
                    Submit and see my score
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <span className="font-semibold text-zinc-800">
                    Question {cur + 1} of {TOTAL}
                  </span>
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600">
                    {it.caseNo === null ? "Multiple choice" : `Case-let ${it.caseNo + 1} of ${CASES} · part ${((cur - MCQ) % 4) + 1} of 4`}
                  </span>
                </div>
                <div className="mt-1.5 text-xs text-zinc-500">
                  <span className="font-semibold text-zinc-700">{chapterLabel(CHAPTERS[it.ch].id)}</span> · {CHAPTERS[it.ch].name}
                </div>
                <div className="mt-3 text-[1.05rem] leading-relaxed text-zinc-900">{it.q.prompt}</div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={`Answer for question ${cur + 1}`}>
                  {it.q.options.map((o, i) => {
                    const on = att.answers[cur] === i;
                    return (
                      <button
                        key={i}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={`Option ${LETTERS[i]}`}
                        onClick={() => choose(i)}
                        className={`flex min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          on ? "border-indigo-400 bg-indigo-50 ring-2 ring-indigo-300" : "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/50"
                        }`}
                      >
                        <span
                          className={`flex size-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${on ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-600"}`}
                        >
                          {LETTERS[i]}
                        </span>
                        <span className="min-w-0 font-medium text-zinc-900">{o}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button size="sm" onClick={() => go(cur - 1)} disabled={cur === 0}>
                    ← Previous
                  </Button>
                  <Button size="sm" variant="ghost" onClick={clearAnswer} disabled={att.answers[cur] === null}>
                    Clear answer
                  </Button>
                  <Button size="sm" onClick={toggleMark}>
                    {att.marked[cur] ? "Unmark" : "Mark for review"}
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => (cur < TOTAL - 1 ? go(cur + 1) : setPhase("confirm"))} className="ml-auto">
                    {cur < TOTAL - 1 ? "Next →" : "Finish"}
                  </Button>
                </div>
                <p className="mt-3 text-xs text-zinc-500">Keys: 1–4 or A–D to answer, ← → to move, M to mark for review.</p>
              </>
            )}
          </div>
          <Palette att={att} onJump={(i) => {
            setPhase("exam");
            go(i);
          }} />
        </div>
      </div>
    </Figure>
  );
}

function Palette({ att, onJump }: { att: Attempt; onJump: (i: number) => void }) {
  const cell = (i: number) => {
    const a = att.answers[i] !== null;
    const m = att.marked[i];
    const v = att.visited[i];
    const cls = m
      ? a
        ? "bg-violet-600 text-white border-violet-600"
        : "bg-violet-100 text-violet-800 border-violet-300"
      : a
        ? "bg-emerald-600 text-white border-emerald-600"
        : v
          ? "bg-rose-50 text-rose-700 border-rose-300"
          : "bg-white text-zinc-600 border-zinc-200";
    const state = `${a ? "answered" : v ? "not answered" : "not visited"}${m ? ", marked for review" : ""}`;
    return (
      <button
        key={i}
        type="button"
        onClick={() => onJump(i)}
        aria-label={`Question ${i + 1}: ${state}`}
        aria-current={i === att.cur ? "true" : undefined}
        className={`flex h-7 items-center justify-center rounded-md border text-[11px] font-semibold tabular-nums ${cls} ${i === att.cur ? "ring-2 ring-indigo-500 ring-offset-1" : ""}`}
      >
        {i + 1}
      </button>
    );
  };
  const count = (f: (i: number) => boolean) => Array.from({ length: TOTAL }, (_, i) => i).filter(f).length;
  return (
    <div className="min-w-0 rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
      <div className="mb-1.5 text-xs font-semibold text-zinc-700">Multiple choice 1–{MCQ}</div>
      <div className="grid grid-cols-8 gap-1 sm:grid-cols-10 lg:grid-cols-8">{Array.from({ length: MCQ }, (_, i) => cell(i))}</div>
      <div className="mb-1.5 mt-3 text-xs font-semibold text-zinc-700">Case-lets {MCQ + 1}–{TOTAL}</div>
      <div className="space-y-1">
        {Array.from({ length: CASES }, (_, c) => (
          <div key={c} className="grid grid-cols-[3.2rem_repeat(4,minmax(0,1fr))] items-center gap-1">
            <span className="text-[11px] text-zinc-500">Case {c + 1}</span>
            {[0, 1, 2, 3].map((k) => cell(MCQ + c * 4 + k))}
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-zinc-600">
        <Legend cls="bg-emerald-600 border-emerald-600" label={`Answered ${count((i) => att.answers[i] !== null && !att.marked[i])}`} />
        <Legend cls="bg-rose-50 border-rose-300" label={`Not answered ${count((i) => att.visited[i] && att.answers[i] === null && !att.marked[i])}`} />
        <Legend cls="bg-violet-100 border-violet-300" label={`Marked ${count((i) => att.marked[i] && att.answers[i] === null)}`} />
        <Legend cls="bg-violet-600 border-violet-600" label={`Answered + marked ${count((i) => att.marked[i] && att.answers[i] !== null)}`} />
        <Legend cls="bg-white border-zinc-200" label={`Not visited ${count((i) => !att.visited[i])}`} />
      </div>
    </div>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`size-3 shrink-0 rounded-sm border ${cls}`} />
      {label}
    </span>
  );
}

function ReviewItem({ item, n, picked }: { item: Item; n: number; picked: number | null }) {
  const chp = CHAPTERS[item.ch];
  const lesson = chp.lessons[item.lesson];
  const verdict = picked === null ? "Left blank: 0" : picked === item.q.answer ? "Right: +1" : `Wrong: −${NEG}`;
  const color = picked === null ? "text-zinc-500" : picked === item.q.answer ? "text-emerald-700" : "text-rose-700";
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-zinc-700">
          Q{n + 1} · {chapterLabel(chp.id)}
          {item.caseNo !== null ? ` · case-let ${item.caseNo + 1}` : ""} ·{" "}
          <Link href={`${T}/${lesson.slug}`} className="font-medium text-indigo-700 hover:underline">
            {lesson.title}
          </Link>
        </span>
        <span className={`font-semibold ${color}`}>{verdict}</span>
      </div>
      <div className="mt-2 text-[15px] leading-relaxed text-zinc-900">{item.q.prompt}</div>
      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {item.q.options.map((o, i) => {
          const isAns = i === item.q.answer;
          const isPick = i === picked;
          const cls = isAns ? "border-emerald-400 bg-emerald-50" : isPick ? "border-rose-400 bg-rose-50" : "border-zinc-200 bg-white opacity-70";
          return (
            <div key={i} className={`flex min-w-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm ${cls}`}>
              <span className="font-mono text-xs font-semibold text-zinc-500">{LETTERS[i]}</span>
              <span className="min-w-0 text-zinc-900">{o}</span>
              {isAns && <span className="ml-auto text-xs font-semibold text-emerald-700">answer</span>}
              {isPick && !isAns && <span className="ml-auto text-xs font-semibold text-rose-700">yours</span>}
            </div>
          );
        })}
      </div>
      <div className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-[13.5px] leading-relaxed text-zinc-700">
        <span className="font-semibold text-zinc-900">Solution. </span>
        {item.q.solution}
        {item.q.shortcut && (
          <div className="mt-1 text-zinc-600">
            <span className="font-semibold">Shortcut. </span>
            {item.q.shortcut}
          </div>
        )}
      </div>
    </div>
  );
}

function HistoryTable({ rows }: { rows: HistoryRow[] }) {
  return (
    <div className="w-full max-w-xl text-left">
      <div className="mb-1.5 text-xs font-semibold text-zinc-700">Your papers in this browser</div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[26rem] text-[13px]">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500">
              <th className="py-1 pr-2 font-medium">Date</th>
              <th className="py-1 pr-2 font-medium">Paper</th>
              <th className="py-1 pr-2 text-right font-medium">Marks</th>
              <th className="py-1 pr-2 text-right font-medium">Right / wrong / blank</th>
              <th className="py-1 text-right font-medium">Time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.at} className="border-b border-zinc-100">
                <td className="py-1 pr-2 text-zinc-600">{new Date(r.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</td>
                <td className="py-1 pr-2 font-mono text-xs">{r.code}</td>
                <td className={`py-1 pr-2 text-right font-semibold tabular-nums ${r.marks >= PASS ? "text-emerald-700" : "text-rose-700"}`}>{fmtMarks(r.marks)}</td>
                <td className="py-1 pr-2 text-right tabular-nums text-zinc-600">
                  {r.right} / {r.wrong} / {r.blank}
                </td>
                <td className="py-1 text-right tabular-nums text-zinc-600">{clock(r.secs * 1000)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Teaching figures for the page ----------

/** How the 100 questions are spread over the chapters. */
export function Blueprint() {
  return (
    <Figure
      title="How each paper is built"
      tag={null}
      caption="Every chapter gets as many questions as its syllabus marks. Financial analysis and valuation always carry a case-let; three other chapters are drawn for the remaining three case-lets, and their multiple-choice count drops by 4 to make room."
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[30rem] text-left text-[13px]">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500">
              <th className="py-1.5 pr-2 font-medium">Chapter</th>
              <th className="py-1.5 pr-2 font-medium">Topic</th>
              <th className="py-1.5 pr-2 text-right font-medium">Marks</th>
              <th className="py-1.5 font-medium">Case-let</th>
            </tr>
          </thead>
          <tbody>
            {CHAPTERS.map((chp, ci) => (
              <tr key={chp.id} className="border-b border-zinc-100">
                <td className="py-1.5 pr-2 tabular-nums text-zinc-500">{chp.id}</td>
                <td className="py-1.5 pr-2 text-zinc-900">{chp.name}</td>
                <td className="py-1.5 pr-2 text-right font-semibold tabular-nums">{chp.marks}</td>
                <td className="py-1.5 text-zinc-600">{FIXED_CASES.includes(ci) ? "Always" : CASE_POOL.includes(ci) ? "Sometimes" : "No"}</td>
              </tr>
            ))}
            <tr>
              <td />
              <td className="py-1.5 pr-2 font-semibold text-zinc-900">Total</td>
              <td className="py-1.5 pr-2 text-right font-semibold tabular-nums">{CHAPTERS.reduce((a, c) => a + c.marks, 0)}</td>
              <td className="py-1.5 text-zinc-600">5 case-lets × 4</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Figure>
  );
}

/** Expected marks from a guess, by how many options you can rule out. */
export function GuessValue() {
  const [out, setOut] = useState(0);
  const rows = [0, 1, 2].map((k) => {
    const p = 1 / (4 - k);
    return { k, p, ev: p - (1 - p) * NEG };
  });
  const r = rows[out];
  return (
    <Figure
      title="Is a guess worth it?"
      caption="A blank scores 0. A guess scores +1 with probability p and −0.25 otherwise, so its expected value is p − 0.25 × (1 − p). With four options, even a blind guess comes out slightly ahead on average; ruling out options makes the gain much larger. The penalty would have to exceed 1/3 of a mark before blind guessing lost marks on average."
      controls={
        <Segmented
          label="Options you can rule out"
          value={out}
          onChange={setOut}
          options={[
            { value: 0, label: "None (blind guess)" },
            { value: 1, label: "One" },
            { value: 2, label: "Two" },
          ]}
        />
      }
    >
      <Readouts cols={3}>
        <Readout label="Chance of being right" value={`${Math.round(r.p * 100)}%`} sub={`1 in ${4 - r.k}`} />
        <Readout label="Expected marks per guess" value={`+${r.ev.toFixed(3)}`} color={C.green} sub={`${r.p.toFixed(2)} × 1 − ${(1 - r.p).toFixed(2)} × 0.25`} />
        <Readout label="Over 10 such guesses" value={`+${(10 * r.ev).toFixed(2)}`} sub="marks on average" />
      </Readouts>
      <div className="mt-4 space-y-2">
        {rows.map((row) => (
          <div key={row.k} className="grid grid-cols-[7.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-[13px]">
            <span className={row.k === out ? "font-semibold text-zinc-900" : "text-zinc-600"}>Rule out {row.k === 0 ? "none" : row.k === 1 ? "one" : "two"}</span>
            <div className="h-3 overflow-hidden rounded-full bg-zinc-100">
              <div className="h-full rounded-full" style={{ width: `${(row.ev / 0.375) * 100}%`, backgroundColor: row.k === out ? C.green : C.faint }} />
            </div>
            <span className="text-right tabular-nums text-zinc-700">+{row.ev.toFixed(3)}</span>
          </div>
        ))}
      </div>
    </Figure>
  );
}
