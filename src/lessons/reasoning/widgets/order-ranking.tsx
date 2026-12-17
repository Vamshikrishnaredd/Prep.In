"use client";

import { useMemo, useState } from "react";
import { ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { C, mix, textOn } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";

const WHITE = "#ffffff";

function ord(k: number): string {
  const r100 = k % 100;
  if (r100 >= 11 && r100 <= 13) return `${k}th`;
  const r = k % 10;
  if (r === 1) return `${k}st`;
  if (r === 2) return `${k}nd`;
  if (r === 3) return `${k}rd`;
  return `${k}th`;
}

/* ------------------------------------------------------------------ */
/* Brute force over every possible height order (used by the figure    */
/* and by the drill to check a set of clues).                          */
/* ------------------------------------------------------------------ */

function permutations(n: number): number[][] {
  const out: number[][] = [];
  const rec = (cur: number[], rest: number[]) => {
    if (rest.length === 0) {
      out.push(cur);
      return;
    }
    rest.forEach((x, i) => rec([...cur, x], [...rest.slice(0, i), ...rest.slice(i + 1)]));
  };
  rec([], Array.from({ length: n }, (_, i) => i));
  return out;
}

const PERMS: Record<number, number[][]> = { 4: permutations(4), 5: permutations(5) };

type Rel = [number, number]; // [taller, shorter]

function analyse(n: number, rels: Rel[]) {
  // A perm lists persons from tallest to shortest.
  const ok = PERMS[n].filter((p) => rels.every(([a, b]) => p.indexOf(a) < p.indexOf(b)));
  const possible = Array.from({ length: n }, () => Array<boolean>(n).fill(false)); // [rung][person]
  const above = Array.from({ length: n }, () => Array<number>(n).fill(0)); // above[i][j] = orders where i is taller than j
  for (const p of ok) {
    p.forEach((person, rung) => {
      possible[rung][person] = true;
    });
    for (let x = 0; x < n; x++) for (let y = x + 1; y < n; y++) above[p[x]][p[y]]++;
  }
  return { count: ok.length, possible, above };
}

/* ------------------------------------------------------------------ */
/* Figure 1: rank from both ends                                       */
/* ------------------------------------------------------------------ */

export function RankBothEnds() {
  const [n, setN] = useState(12);
  const [top, setTop] = useState(5);
  const t = Math.min(top, n);
  const bottom = n - t + 1;

  return (
    <Figure
      title="One queue, two ways to count"
      caption="Click any person, or use the sliders. Meena (orange) is counted from the top AND from the bottom, so she is counted twice."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="People in the queue" value={n} onChange={setN} min={5} max={16} step={1} />
          <Slider label="Meena's rank from the top" value={t} onChange={setTop} min={1} max={n} step={1} />
        </ControlGrid>
      }
    >
      <div className="mx-auto flex w-full max-w-sm flex-col gap-1">
        {Array.from({ length: n }, (_, k) => {
          const rank = k + 1;
          const rb = n - rank + 1;
          const me = rank === t;
          const ahead = rank < t;
          const bg = me ? C.orange : ahead ? mix(C.blue, WHITE, 0.75) : mix(C.green, WHITE, 0.75);
          const fg = me ? textOn(bg) : C.ink;
          return (
            <button
              key={rank}
              type="button"
              onClick={() => setTop(rank)}
              aria-label={`Person ${rank} from the top, ${rb} from the bottom`}
              className="flex w-full items-center gap-2 text-xs"
            >
              <span className="w-14 text-right tabular-nums" style={{ color: C.muted }}>
                top {rank}
              </span>
              <span
                className="flex-1 rounded border px-2 py-0.5 text-center font-medium"
                style={{ backgroundColor: bg, color: fg, borderColor: me ? C.orange : C.grid }}
              >
                {me ? "Meena" : ahead ? "ahead of Meena" : "behind Meena"}
              </span>
              <span className="w-16 text-left tabular-nums" style={{ color: C.muted }}>
                bottom {rb}
              </span>
            </button>
          );
        })}
      </div>
      <Readouts cols={3}>
        <Readout label="People ahead" value={t - 1} color={C.blue} sub="top rank − 1" />
        <Readout label="People behind" value={bottom - 1} color={C.green} sub="bottom rank − 1" />
        <Readout label="Total" value={n} color={C.orange} sub={`${t} + ${bottom} − 1`} />
      </Readouts>
      <Narration>
        {`Top ${t} and bottom ${bottom}. Add them: ${t} + ${bottom} = ${t + bottom}. That is one more than the queue (${n}), because Meena is in both counts. So total = ${t} + ${bottom} − 1 = ${n}.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: two people in a row, between them, swap                   */
/* ------------------------------------------------------------------ */

export function TwoInRow() {
  const [n, setN] = useState(24);
  const [a, setA] = useState(7);
  const [b, setB] = useState(12);
  const [swap, setSwap] = useState(false);

  const aa = Math.min(a, n);
  const bb = Math.min(b, n);
  const raviSeat0 = aa; // Ravi: aa-th from the left
  const sitaSeat0 = n + 1 - bb; // Sita: bb-th from the right
  const same = raviSeat0 === sitaSeat0;
  const raviSeat = swap ? sitaSeat0 : raviSeat0;
  const sitaSeat = swap ? raviSeat0 : sitaSeat0;
  const lo = Math.min(raviSeat0, sitaSeat0);
  const hi = Math.max(raviSeat0, sitaSeat0);
  const between = same ? 0 : hi - lo - 1;
  const sum = aa + bb;

  let caseText: string;
  if (same) {
    caseText = `${aa} + ${bb} = ${n + 1}. They land on the same seat, so this is the same person. Change a slider.`;
  } else if (sum < n) {
    caseText = `No overlap (${aa} + ${bb} = ${sum} is less than ${n}). Between = ${n} − ${aa} − ${bb} = ${between}.`;
  } else if (sum === n) {
    caseText = `${aa} + ${bb} = ${n}. They sit side by side. Between = ${n} − ${sum} = 0.`;
  } else {
    caseText = `Overlap (${aa} + ${bb} = ${sum} is more than ${n}). They have crossed. Between = ${aa} + ${bb} − ${n} − 2 = ${between}.`;
  }

  return (
    <Figure
      title="Ravi from the left, Sita from the right"
      caption="Ravi is counted from the left end, Sita from the right end. Slide until the two counts cross, then use the swap switch."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="People in the row" value={n} onChange={setN} min={10} max={24} step={1} />
          <Slider label="Ravi: from the left" value={aa} onChange={setA} min={1} max={n} step={1} />
          <Slider label="Sita: from the right" value={bb} onChange={setB} min={1} max={n} step={1} />
          <Toggle label="Swap Ravi and Sita" checked={swap} onChange={setSwap} />
        </ControlGrid>
      }
    >
      <div className="flex flex-wrap justify-center gap-1">
        {Array.from({ length: n }, (_, k) => {
          const seat = k + 1;
          const isR = seat === raviSeat;
          const isS = seat === sitaSeat;
          const mid = !same && seat > lo && seat < hi;
          let bg = WHITE;
          if (isR) bg = C.orange;
          else if (isS) bg = C.blue;
          else if (mid) bg = mix(C.green, WHITE, 0.6);
          const label = isR && isS ? "R+S" : isR ? "R" : isS ? "S" : "";
          return (
            <div
              key={seat}
              className="flex h-12 w-8 flex-col items-center justify-center rounded border text-[10px] tabular-nums leading-tight"
              style={{ backgroundColor: bg, color: textOn(bg), borderColor: C.grid }}
            >
              <span className="h-3 font-bold">{label}</span>
              <span>{seat}</span>
              <span style={{ opacity: 0.6 }}>{n + 1 - seat}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-1 text-center text-xs" style={{ color: C.muted }}>
        In each seat: the upper number counts from the left, the lower number counts from the right. R = Ravi, S = Sita,
        green = between.
      </p>
      <Readouts cols={3}>
        <Readout label="Ravi's seat (from left)" value={raviSeat} color={C.orange} />
        <Readout label="Sita's seat (from left)" value={sitaSeat} color={C.blue} sub={`${n + 1 - sitaSeat} from right`} />
        <Readout label="People between" value={same ? "-" : between} color={C.green} />
      </Readouts>
      <Narration>
        {swap && !same
          ? `After the swap, Ravi sits in Sita's old seat: ${sitaSeat0}th from the left. Interchange trick: Ravi's NEW rank is Sita's OLD seat. So total = new rank + Sita's rank from the right − 1 = ${sitaSeat0} + ${bb} − 1 = ${n}. The number between does not change (${between}). ${caseText}`
          : caseText}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: comparison chain builds a height ladder                   */
/* ------------------------------------------------------------------ */

type Puzzle = { title: string; names: string[]; clues: { text: string; rels: Rel[] }[] };

const PUZZLES: Puzzle[] = [
  {
    title: "Five friends",
    names: ["A", "B", "C", "D", "E"],
    clues: [
      { text: "A is taller than B.", rels: [[0, 1]] },
      { text: "C is shorter than D but taller than A.", rels: [[3, 2], [2, 0]] },
      { text: "E is shorter than B.", rels: [[1, 4]] },
    ],
  },
  {
    title: "Not enough clues",
    names: ["P", "Q", "R", "S"],
    clues: [
      { text: "P is taller than Q.", rels: [[0, 1]] },
      { text: "R is taller than Q.", rels: [[2, 1]] },
      { text: "S is shorter than Q.", rels: [[1, 3]] },
      { text: "R is shorter than P.", rels: [[0, 2]] },
    ],
  },
];

const RUNG_LABEL = ["1st tallest", "2nd tallest", "3rd tallest", "4th tallest", "5th (shortest)"];

function LadderFigure({ puzzle }: { puzzle: Puzzle }) {
  const n = puzzle.names.length;
  const st = useStepper(puzzle.clues.length + 1);
  const [q, setQ] = useState("0");
  const used = st.i;
  const rels = useMemo(() => puzzle.clues.slice(0, used).flatMap((c) => c.rels), [puzzle, used]);
  const info = useMemo(() => analyse(n, rels), [n, rels]);
  const rung = Number(q);

  const pairs: { i: number; j: number; state: "gt" | "lt" | "unknown" }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const state = info.above[i][j] === info.count ? "gt" : info.above[j][i] === info.count ? "lt" : "unknown";
      pairs.push({ i, j, state });
    }
  }
  const fixedPairs = pairs.filter((p) => p.state !== "unknown").length;
  const cand = puzzle.names.filter((_, p) => info.possible[rung][p]);
  const rungName = rung === 0 ? "tallest" : rung === n - 1 ? "shortest" : RUNG_LABEL[rung];

  return (
    <div>
      <ol className="mb-3 space-y-1 text-sm">
        {puzzle.clues.map((c, k) => (
          <li key={k} style={{ opacity: k < used ? 1 : 0.35 }}>
            <span className="font-semibold">Clue {k + 1}.</span> {c.text}
          </li>
        ))}
      </ol>
      <StepControls stepper={st} />
      <div className="mx-auto mt-3 flex w-full max-w-md flex-col gap-1">
        {Array.from({ length: n }, (_, r) => {
          const who = puzzle.names.filter((_, p) => info.possible[r][p]);
          const fixed = who.length === 1;
          return (
            <div key={r} className="flex items-center gap-2 text-xs">
              <span className="w-24 text-right" style={{ color: C.muted }}>
                {r === 0 ? "1st (tallest)" : r === n - 1 ? `${ord(n)} (shortest)` : ord(r + 1)}
              </span>
              <div className="flex flex-1 flex-wrap gap-1 rounded border px-1 py-1" style={{ borderColor: C.grid, minHeight: 30 }}>
                {who.map((w) => (
                  <span
                    key={w}
                    className="rounded px-2 py-0.5 font-semibold"
                    style={{
                      backgroundColor: fixed ? C.orange : "transparent",
                      color: fixed ? textOn(C.orange) : C.ink,
                      border: `1.5px ${fixed ? "solid" : "dashed"} ${fixed ? C.orange : C.muted}`,
                    }}
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
        {pairs.map((p) => {
          const fixed = p.state !== "unknown";
          const sign = p.state === "gt" ? ">" : p.state === "lt" ? "<" : "?";
          return (
            <span
              key={`${p.i}-${p.j}`}
              className="rounded px-2 py-0.5 text-xs font-semibold tabular-nums"
              style={{
                border: `1.5px ${fixed ? "solid" : "dashed"} ${fixed ? C.green : C.muted}`,
                color: fixed ? C.ink : C.muted,
                backgroundColor: fixed ? mix(C.green, WHITE, 0.8) : "transparent",
              }}
            >
              {puzzle.names[p.i]} {sign} {puzzle.names[p.j]}
            </span>
          );
        })}
      </div>
      <div className="mt-3">
        <Segmented
          label="Question"
          value={q}
          onChange={setQ}
          options={[
            { value: "0", label: "Tallest" },
            { value: "2", label: "3rd tallest" },
            { value: String(n - 1), label: "Shortest" },
          ]}
        />
      </div>
      <Readouts cols={3}>
        <Readout label="Clues used" value={`${used} of ${puzzle.clues.length}`} />
        <Readout label="Orders still possible" value={info.count} color={C.violet} sub="out of all arrangements" />
        <Readout label="Pairs fixed" value={`${fixedPairs} of ${pairs.length}`} color={C.green} />
      </Readouts>
      <Narration>
        {cand.length === 1
          ? `${cand[0]} is the ${rungName}. Only one person fits this rung.`
          : `Cannot tell yet who is the ${rungName}. It could be ${cand.join(" or ")}. Dashed means "not fixed by the clues".`}
      </Narration>
    </div>
  );
}

export function HeightLadder() {
  const [pi, setPi] = useState("0");
  const puzzle = PUZZLES[Number(pi)];
  return (
    <Figure
      title="Build the height ladder, one clue at a time"
      caption="Press Next to add a clue. Solid = fixed by the clues. Dashed = still unknown. Every ladder is checked against all possible orders."
      controls={
        <Segmented
          label="Puzzle"
          value={pi}
          onChange={setPi}
          options={PUZZLES.map((p, k) => ({ value: String(k), label: p.title }))}
        />
      }
    >
      <LadderFigure key={pi} puzzle={puzzle} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: class ranking with passes and fails                       */
/* ------------------------------------------------------------------ */

export function PassFail() {
  const [n, setN] = useState(40);
  const [f, setF] = useState(5);
  const [r, setR] = useState(9);
  const st = useStepper(5);

  const passed = n - f;
  const rr = Math.min(r, passed);
  const belowPassed = passed - rr; // passed students below Asha
  const bottomAmongPassed = belowPassed + 1;
  const finalRank = bottomAmongPassed + f;
  const s = st.i;

  const narration = [
    `A class has ${n} students. Asha is ${ord(rr)} from the top among those who passed. ${f} students failed. Find her rank from the bottom of the whole class.`,
    `The ${f} who failed sit at the bottom of the class list. So ${n} − ${f} = ${passed} students passed.`,
    `Asha is ${ord(rr)} from the top among the ${passed} who passed. There are ${rr - 1} passed students above her.`,
    `Rank from the bottom among the passed = ${passed} − ${rr} + 1 = ${bottomAmongPassed}. That means ${belowPassed} passed students are below her, and she is number ${bottomAmongPassed}.`,
    `The failed students are also below her. Add them: ${bottomAmongPassed} + ${f} = ${finalRank}. Her rank from the bottom of the whole class is ${ord(finalRank)}.`,
  ][s];

  return (
    <Figure
      title="Passed and failed: two rankings in one class"
      caption="Failed students are always at the bottom of the class. Step through to see where Asha stands."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Students in the class" value={n} onChange={setN} min={20} max={50} step={1} />
          <Slider label="Students who failed" value={f} onChange={setF} min={1} max={10} step={1} />
          <Slider label="Asha: rank among passed (from top)" value={rr} onChange={setR} min={1} max={passed} step={1} />
        </ControlGrid>
      }
    >
      <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(10, minmax(0, 1fr))" }}>
        {Array.from({ length: n }, (_, k) => {
          const pos = k + 1;
          const failed = pos > passed;
          let bg = mix(C.grid, WHITE, 0.4);
          if (s >= 1 && failed) bg = s >= 4 ? C.red : mix(C.red, WHITE, 0.55);
          if (s >= 2 && !failed) bg = mix(C.blue, WHITE, 0.75);
          if (s >= 2 && pos === rr) bg = C.orange;
          if (s >= 3 && !failed && pos > rr) bg = mix(C.green, WHITE, 0.55);
          return (
            <div
              key={pos}
              className="flex h-7 items-center justify-center rounded text-[10px] tabular-nums"
              style={{ backgroundColor: bg, color: textOn(bg), border: `1px solid ${C.grid}` }}
            >
              {pos}
            </div>
          );
        })}
      </div>
      <p className="mt-1 text-xs" style={{ color: C.muted }}>
        Numbers show the place in the whole class from the top. Blue = passed, orange = Asha, green = passed and below
        Asha, red = failed.
      </p>
      <div className="mt-2">
        <StepControls stepper={st} />
      </div>
      <Readouts cols={3}>
        <Readout label="Passed" value={passed} color={C.blue} />
        <Readout label="Bottom rank (passed only)" value={bottomAmongPassed} color={C.green} />
        <Readout label="Bottom rank (whole class)" value={finalRank} color={C.orange} />
      </Readouts>
      <Narration>{narration}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Practice drill                                                      */
/* ------------------------------------------------------------------ */

type Rng = Parameters<typeof ri>[0];

const NAMES = ["Ravi", "Sita", "Arjun", "Meena", "Kiran", "Anil", "Geeta", "Hari", "Latha", "Vamsi"];

function pickNames(rng: Rng, k: number): string[] {
  const pool = [...NAMES];
  const out: string[] = [];
  for (let i = 0; i < k; i++) {
    const j = ri(rng, 0, pool.length - 1);
    out.push(pool[j]);
    pool.splice(j, 1);
  }
  return out;
}

function shuffled<T>(rng: Rng, arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(rng, 0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function genTotal(rng: Rng) {
  const [p] = pickNames(rng, 1);
  const a = ri(rng, 5, 25);
  const b = ri(rng, 5, 25);
  const ans = a + b - 1;
  const { options, answer } = choices(rng, ans, [a + b, a + b + 1, a + b - 2, Math.abs(a - b)]);
  return {
    prompt: `${p} is ${ord(a)} from the top and ${ord(b)} from the bottom in a queue. How many people are in the queue?`,
    options,
    answer,
    solution: `${p} is counted in both ranks, so subtract 1. Total = ${a} + ${b} − 1 = ${ans}.`,
    shortcut: "Total = top + bottom − 1.",
  };
}

function genOtherEnd(rng: Rng) {
  const [p] = pickNames(rng, 1);
  const n = ri(rng, 20, 60);
  const a = ri(rng, 5, n - 5);
  const flip = ri(rng, 0, 1) === 1;
  const e1 = flip ? "bottom" : "top";
  const e2 = flip ? "top" : "bottom";
  const ans = n - a + 1;
  const { options, answer } = choices(rng, ans, [n - a, n - a + 2, n + a, a]);
  return {
    prompt: `In a line of ${n} people, ${p} is ${ord(a)} from the ${e1}. What is ${p}'s rank from the ${e2}?`,
    options,
    answer,
    solution: `Rank from the ${e2} = total − rank + 1 = ${n} − ${a} + 1 = ${ans}.`,
    shortcut: "Other end = total − rank + 1.",
  };
}

function genBetween(rng: Rng) {
  const [p, q] = pickNames(rng, 2);
  const a = ri(rng, 3, 12);
  const b = ri(rng, 3, 12);
  const gap = ri(rng, 2, 12);
  const n = a + b + gap;
  const { options, answer } = choices(rng, gap, [gap - 1, gap + 1, n - a, a + b]);
  return {
    prompt: `In a row of ${n} people, ${p} is ${ord(a)} from the left end and ${q} is ${ord(b)} from the right end. How many people are between them?`,
    options,
    answer,
    solution: `Left part: ${a} people (up to ${p}). Right part: ${b} people (from ${q}). Between = ${n} − ${a} − ${b} = ${gap}.`,
    shortcut: "No overlap: between = total − (left rank + right rank).",
  };
}

function genInterchange(rng: Rng) {
  const [p, q] = pickNames(rng, 2);
  const n = ri(rng, 20, 40);
  const s = ri(rng, 8, n - 6); // Sita's seat from the left
  const fromRight = n + 1 - s;
  const pOld = ri(rng, 2, s - 3);
  const { options, answer } = choices(rng, n, [s + fromRight, s + fromRight - 2, pOld + fromRight - 1, pOld + fromRight]);
  return {
    prompt: `In a row, ${p} is ${ord(pOld)} from the left and ${q} is ${ord(fromRight)} from the right. If they interchange places, ${p} becomes ${ord(s)} from the left. How many people are in the row?`,
    options,
    answer,
    solution: `${p} now sits where ${q} sat, so ${q} was ${ord(s)} from the left. Total = ${s} + ${fromRight} − 1 = ${n}. The old position of ${p} is not needed.`,
    shortcut: "After interchange, the new rank is the OTHER person's old seat.",
  };
}

function genChain(rng: Rng) {
  const names = pickNames(rng, 5); // names[0] is tallest ... names[4] is shortest
  // Link i means: names[i] is taller than names[i + 1].
  let links = [0, 1, 2, 3];
  const determined = (ls: number[]) => {
    const info = analyse(5, ls.map((i): Rel => [i, i + 1]));
    return info.possible
      .map((row, r) => ({ r, who: row.flatMap((v, p) => (v ? [p] : [])) }))
      .filter((x) => x.who.length === 1);
  };
  const drop = ri(rng, 0, 5);
  if (drop < 4) {
    const trial = links.filter((i) => i !== drop);
    if (determined(trial).length > 0) links = trial;
  }
  const det = determined(links);
  const chosen = pick(rng, det);
  const correct = names[chosen.who[0]];
  const rungName = ["tallest", "2nd tallest", "3rd tallest", "4th tallest", "shortest"][chosen.r];

  const clueTexts = shuffled(rng, links).map((i) =>
    ri(rng, 0, 1) === 0 ? `${names[i]} is taller than ${names[i + 1]}.` : `${names[i + 1]} is shorter than ${names[i]}.`,
  );
  let ladder = names[0];
  for (let i = 0; i < 4; i++) ladder += links.includes(i) ? ` > ${names[i + 1]}` : `  |  ${names[i + 1]}`;

  const { options, answer } = choices(
    rng,
    correct,
    names.filter((x) => x !== correct),
  );
  return {
    prompt: (
      <div>
        <ol className="mb-2 list-decimal pl-5">
          {clueTexts.map((t, k) => (
            <li key={k}>{t}</li>
          ))}
        </ol>
        <p>Who is the {rungName}?</p>
      </div>
    ),
    options,
    answer,
    solution: `Join the clues into one ladder (taller on the left): ${ladder}. Rung number ${chosen.r + 1} from the top is ${correct}.${links.length < 4 ? " One link is missing, but this rung is still fixed." : ""}`,
    shortcut: "Chain the clues into one ladder, then read the rung you need.",
  };
}

function genOrderRanking(rng: Rng) {
  const t = ri(rng, 0, 4);
  if (t === 0) return genTotal(rng);
  if (t === 1) return genOtherEnd(rng);
  if (t === 2) return genBetween(rng);
  if (t === 3) return genInterchange(rng);
  return genChain(rng);
}

export function OrderRankingDrill() {
  return <PracticeDrill generate={genOrderRanking} title="Order and ranking drill" />;
}
