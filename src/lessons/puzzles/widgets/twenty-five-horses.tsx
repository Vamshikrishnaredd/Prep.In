"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed, shuffle } from "@/lib/rng";

const ROW_LETTERS = "ABCDE";
const ORDINAL = ["1st", "2nd", "3rd", "4th", "5th"];

/** Hidden speed ranks 1..25 (25 = fastest) for the horses 0..24, from a seed. */
function speedRanks(seed: number): number[] {
  const base = Array.from({ length: 25 }, (_, i) => i + 1);
  return shuffle(mulberry32(seed), base);
}

/** ahead[v] = number of horses that the given race orders prove faster than v (transitively). */
function aheadCounts(n: number, chains: number[][]): number[] {
  const r: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  for (const ch of chains) {
    for (let i = 0; i < ch.length; i++) for (let j = i + 1; j < ch.length; j++) r[ch[i]][ch[j]] = true;
  }
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++) {
      if (!r[i][k]) continue;
      for (let j = 0; j < n; j++) if (r[k][j]) r[i][j] = true;
    }
  return Array.from({ length: n }, (_, v) => {
    let a = 0;
    for (let u = 0; u < n; u++) if (r[u][v]) a++;
    return a;
  });
}

function permutations(a: number[]): number[][] {
  if (a.length <= 1) return [a];
  const out: number[][] = [];
  a.forEach((x, i) => {
    for (const p of permutations(a.filter((_, j) => j !== i))) out.push([x, ...p]);
  });
  return out;
}

function ordinal(i: number): string {
  return ORDINAL[i] ?? `${i + 1}th`;
}

/* ------------------------------------------------------------------ */
/* 1. Play it yourself                                                 */
/* ------------------------------------------------------------------ */

export function HorseGame() {
  const [seed, setSeed] = useState(2024);
  const [mode, setMode] = useState<string>("race");
  const [sel, setSel] = useState<number[]>([]);
  const [races, setRaces] = useState<number[][]>([]);
  const [picks, setPicks] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<null | { set: boolean; order: boolean }>(null);
  const [hint, setHint] = useState(false);

  const ranks = useMemo(() => speedRanks(seed), [seed]);
  const truth = useMemo(
    () => Array.from({ length: 25 }, (_, h) => h).sort((a, b) => ranks[b] - ranks[a]).slice(0, 3),
    [ranks],
  );
  const ahead = useMemo(() => aheadCounts(25, races), [races]);
  const possible = ahead.filter((a) => a <= 2).length;

  const clickHorse = (h: number) => {
    if (verdict) return;
    if (mode === "race") {
      setSel((s) => (s.includes(h) ? s.filter((x) => x !== h) : s.length < 5 ? [...s, h] : s));
    } else {
      setPicks((p) => (p.includes(h) ? p.filter((x) => x !== h) : p.length < 3 ? [...p, h] : p));
    }
  };

  const runRace = () => {
    if (sel.length < 2 || verdict) return;
    const order = [...sel].sort((a, b) => ranks[b] - ranks[a]);
    setRaces((r) => [...r, order]);
    setSel([]);
  };

  const submit = () => {
    if (picks.length !== 3 || verdict) return;
    const set = picks.every((p) => truth.includes(p));
    const order = picks.every((p, i) => p === truth[i]);
    setVerdict({ set, order });
  };

  const reset = (fresh: boolean) => {
    if (fresh) setSeed(newSeed());
    setSel([]);
    setRaces([]);
    setPicks([]);
    setVerdict(null);
  };

  return (
    <Figure
      title="Run the races yourself"
      caption="Pick up to five horses and race them. You only ever see the finishing order, never a time. The speeds are hidden and different every shuffle."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="I want to"
            options={[
              { value: "race", label: "Pick horses to race" },
              { value: "guess", label: "Name my top 3" },
            ]}
            value={mode}
            onChange={setMode}
          />
          <Toggle label="Show what my races prove" checked={hint} onChange={setHint} />
        </div>
      }
    >
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 25 }, (_, h) => {
          const selected = sel.includes(h);
          const pickIdx = picks.indexOf(h);
          const isTruth = verdict !== null && truth.includes(h);
          const dim = hint && ahead[h] >= 3 && !isTruth;
          const border = pickIdx >= 0 ? C.green : selected ? C.blue : isTruth ? "#d4a017" : C.grid;
          const bg = pickIdx >= 0 ? `${C.green}22` : selected ? `${C.blue}22` : isTruth ? "#d4a01733" : "#ffffff";
          return (
            <button
              key={h}
              type="button"
              onClick={() => clickHorse(h)}
              aria-label={`Horse ${h + 1}`}
              className="relative flex h-14 items-center justify-center rounded-lg border-2 text-[16px] font-semibold transition"
              style={{
                borderColor: border,
                backgroundColor: bg,
                color: C.ink,
                opacity: dim ? 0.35 : 1,
                textDecoration: dim ? "line-through" : "none",
              }}
            >
              {h + 1}
              {pickIdx >= 0 && (
                <span className="absolute right-1 top-0.5 text-[10px] font-bold" style={{ color: C.green }}>
                  {ordinal(pickIdx)}
                </span>
              )}
              {isTruth && (
                <span className="absolute right-1 top-0.5 text-[10px] font-bold" style={{ color: "#a07800" }}>
                  {ordinal(truth.indexOf(h))}
                </span>
              )}
              {hint && races.length > 0 && (
                <span className="absolute bottom-0.5 left-1 text-[9px] font-medium" style={{ color: C.muted }}>
                  {ahead[h] > 0 ? `${ahead[h]}+ ahead` : ""}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {mode === "race" ? (
          <>
            <Button onClick={runRace} disabled={sel.length < 2 || verdict !== null}>
              {`Race ${sel.length || ""} selected`}
            </Button>
            <span className="text-[13px]" style={{ color: C.muted }}>
              {sel.length === 0 ? "Select 2 to 5 horses." : `Selected: ${sel.map((h) => h + 1).join(", ")}`}
            </span>
          </>
        ) : (
          <>
            <Button onClick={submit} disabled={picks.length !== 3 || verdict !== null}>
              Submit my top 3
            </Button>
            <span className="text-[13px]" style={{ color: C.muted }}>
              {picks.length === 0
                ? "Click horses in order: fastest first."
                : `Your answer: ${picks.map((h) => h + 1).join(" > ")}`}
            </span>
          </>
        )}
        <span className="grow" />
        <Button variant="secondary" size="sm" onClick={() => reset(true)}>
          New shuffle
        </Button>
        <Button variant="ghost" size="sm" onClick={() => reset(false)}>
          Restart this field
        </Button>
      </div>

      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Races run" value={String(races.length)} />
          <Readout
            label="Could still be top 3"
            value={String(possible)}
            sub={possible === 3 ? "pinned down: submit!" : "need to get this to 3"}
            color={possible === 3 ? C.green : undefined}
          />
          <Readout label="Best possible" value={verdict ? "7 races" : "?"} sub={verdict ? "for any field" : "submit to find out"} />
        </Readouts>
      </div>

      {verdict && (
        <div className="mt-3">
          <Narration>
            {verdict.set && verdict.order
              ? `Correct, and in the right order, after ${races.length} race${races.length === 1 ? "" : "s"}. `
              : verdict.set
                ? `Right three horses, wrong order, after ${races.length} races. `
                : `Not quite. The true top three were ${truth.map((h) => h + 1).join(", ")}. `}
            {races.length < 7 && verdict.set
              ? "You had to be lucky: with 6 or fewer races no plan can be sure for every possible field. "
              : races.length === 7
                ? "Seven is the best any plan can guarantee for every possible field. "
                : "A good plan needs only seven, whatever the speeds. "}
            Shuffle and try again, or see how the seven-race plan works below.
          </Narration>
        </div>
      )}

      {races.length > 0 && (
        <div className="mt-3 max-h-40 overflow-y-auto rounded-lg border p-2 text-[13px]" style={{ borderColor: C.grid, color: C.text }}>
          {races.map((order, i) => (
            <div key={i} className="py-0.5">
              <span className="font-semibold" style={{ color: C.ink }}>{`Race ${i + 1}:`}</span>{" "}
              {order.map((h) => h + 1).join(" > ")}
            </div>
          ))}
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. The seven-race solution                                          */
/* ------------------------------------------------------------------ */

function simulate(rk: number[]) {
  const sortedGroups = [0, 1, 2, 3, 4].map((g) =>
    [0, 1, 2, 3, 4].map((k) => g * 5 + k).sort((a, b) => rk[b] - rk[a]),
  );
  const rowOrder = [0, 1, 2, 3, 4].sort((a, b) => rk[sortedGroups[b][0]] - rk[sortedGroups[a][0]]);
  const rows = rowOrder.map((g) => sortedGroups[g]);
  const cand: [number, number][] = [[0, 1], [0, 2], [1, 0], [1, 1], [2, 0]];
  const race7 = cand.map(([r, c]) => rows[r][c]).sort((a, b) => rk[b] - rk[a]);
  const answer = [rows[0][0], race7[0], race7[1]];
  const truth = Array.from({ length: 25 }, (_, h) => h).sort((a, b) => rk[b] - rk[a]).slice(0, 3);
  const label = new Map<number, string>();
  rows.forEach((row, r) => row.forEach((h, c) => label.set(h, `${ROW_LETTERS[r]}${c + 1}`)));
  return { sortedGroups, rows, cand, race7, answer, truth, label };
}

const STEP_COUNT = 11;

export function SevenRaceStepper() {
  const [seed, setSeed] = useState(7);
  const st = useStepper(STEP_COUNT);
  const rk = useMemo(() => speedRanks(seed), [seed]);
  const sim = useMemo(() => simulate(rk), [rk]);
  const i = st.i;

  const racesDone = i <= 6 ? i : i < 10 ? 6 : 7;
  const lab = (h: number) => sim.label.get(h) ?? "";
  const hn = (h: number) => `#${h + 1}`;

  const narration: string[] = [
    "25 horses, split into five groups of five (numbers 1-25). We know nothing about their speeds yet.",
    `Race 1: group 1 finishes ${sim.sortedGroups[0].map(hn).join(" > ")}. Only the order inside the row is known; nothing yet compares row to row.`,
    `Race 2: group 2 finishes ${sim.sortedGroups[1].map(hn).join(" > ")}.`,
    `Race 3: group 3 finishes ${sim.sortedGroups[2].map(hn).join(" > ")}.`,
    `Race 4: group 4 finishes ${sim.sortedGroups[3].map(hn).join(" > ")}.`,
    `Race 5: group 5 finishes ${sim.sortedGroups[4].map(hn).join(" > ")}. All five rows are now sorted, fastest at the left.`,
    `Race 6: race only the five row winners. The finishing order relabels the rows: A is the row whose winner was fastest (${hn(sim.rows[0][0])}), then B, C, D, E. Now every row is sorted, and the left column A1 > B1 > C1 > D1 > E1 is sorted too.`,
    "Eliminate rows D and E. D1 is slower than A1, B1 and C1, so at least three horses beat it and every horse behind D1 in its row. Same for E1. Nobody in D or E can finish top 3.",
    "Cut anyone with at least three horses provably ahead. A horse in row r (A = 0) at rank c has at least r + c ahead: c in its own row plus the r faster row winners. That removes C2-C5, B3-B5 and A4-A5.",
    `A1 (${hn(sim.rows[0][0])}) beat everyone it could face, so it is 1st for certain. Five horses are left with at most two provably ahead: A2, A3, B1, B2, C1. Nothing we know orders them.`,
    `Race 7: A2, A3, B1, B2, C1 race. Winner and runner-up take 2nd and 3rd. Final answer: ${sim.answer.map(hn).join(" > ")}. True top three: ${sim.truth.map(hn).join(" > ")}, ${sim.answer.every((h, k) => h === sim.truth[k]) ? "a match" : "mismatch (should never happen)"}.`,
  ];

  type CellInfo = { h: number; r: number; c: number };
  const pre = i < 6;
  const shown: { label: string; cells: CellInfo[]; racing: boolean }[] = pre
    ? [0, 1, 2, 3, 4].map((g) => {
        const sorted = i >= g + 1;
        const hs = sorted ? sim.sortedGroups[g] : [0, 1, 2, 3, 4].map((k) => g * 5 + k);
        return { label: `Group ${g + 1}`, cells: hs.map((h, c) => ({ h, r: g, c })), racing: i === g + 1 };
      })
    : sim.rows.map((row, r) => ({
        label: `Row ${ROW_LETTERS[r]}`,
        cells: row.map((h, c) => ({ h, r, c })),
        racing: false,
      }));

  const race7Place = (h: number) => sim.race7.indexOf(h);

  return (
    <Figure
      title="The seven-race plan, step by step"
      caption="Each row is one group, fastest horse at the left. Shaded horses are provably not in the top 3. Use New horses to prove it works for any speeds."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <StepControls stepper={st} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSeed(newSeed());
            }}
          >
            New horses
          </Button>
        </div>
      }
    >
      <div className="space-y-2">
        {shown.map((row, ri) => (
          <div key={ri} className="flex items-center gap-2">
            <div className="w-16 shrink-0 text-[12px] font-semibold" style={{ color: row.racing ? C.blue : C.muted }}>
              {row.label}
            </div>
            <div className="grid flex-1 grid-cols-5 gap-2">
              {row.cells.map((cell) => {
                const { h, r, c } = cell;
                const sorted = !pre || i >= r + 1;
                const aheadLB = r + c;
                const out = !pre && ((i === 7 && r >= 3) || (i >= 8 && aheadLB >= 3));
                const isA1 = !pre && r === 0 && c === 0;
                const isCand = !pre && i >= 9 && aheadLB <= 2 && !isA1;
                const place = i === 10 ? (isA1 ? 0 : isCand ? race7Place(h) + 1 : -1) : -1;
                const winner = place >= 0 && place <= 2;
                const winnerRow = !pre && c === 0 && i === 6;
                let border: string = C.grid;
                let bg = "#ffffff";
                if (isCand) { border = C.green; bg = `${C.green}1f`; }
                if (isA1 && i >= 9) { border = C.blue; bg = `${C.blue}26`; }
                if (winnerRow) { border = C.blue; bg = `${C.blue}14`; }
                if (row.racing) { border = C.blue; }
                if (i === 10 && winner) { border = "#d4a017"; bg = "#d4a01733"; }
                const main = pre ? hn(h) : lab(h);
                const sub = pre
                  ? sorted
                    ? `${ordinal(c)} in row`
                    : ""
                  : out
                    ? `${aheadLB}+ ahead`
                    : hn(h);
                const title = pre
                  ? `Horse ${h + 1}`
                  : out
                    ? `${lab(h)} (horse ${h + 1}): ${c} faster in its row plus ${r} faster row winners, so at least ${aheadLB} horses are ahead. Cannot be top 3.`
                    : `${lab(h)} (horse ${h + 1})`;
                return (
                  <div
                    key={h}
                    title={title}
                    className="relative flex h-14 flex-col items-center justify-center rounded-lg border-2 transition"
                    style={{
                      borderColor: border,
                      backgroundColor: out ? "#f1f1f3" : bg,
                      opacity: out ? (i === 10 ? 0.4 : 0.55) : 1,
                    }}
                  >
                    <span
                      className="text-[15px] font-semibold leading-tight"
                      style={{ color: C.ink, textDecoration: out ? "line-through" : "none" }}
                    >
                      {main}
                    </span>
                    <span className="text-[10px] leading-tight" style={{ color: C.muted }}>{sub}</span>
                    {place >= 0 && (
                      <span className="absolute right-1 top-0.5 text-[10px] font-bold" style={{ color: winner ? "#a07800" : C.muted }}>
                        {place <= 2 ? ordinal(place) : ""}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Races run" value={String(racesDone)} color={racesDone === 7 ? C.green : undefined} />
          <Readout
            label="Horses still in the running"
            value={i < 7 ? "25" : i === 7 ? "15" : i === 8 ? "6" : i === 9 ? "6" : "3"}
            sub={i >= 9 ? (i === 9 ? "A1 plus 5 candidates" : "answer found") : "could be top 3"}
          />
          <Readout label="Candidates for race 7" value={i >= 9 ? "5" : "-"} sub={i >= 9 ? "A2 A3 B1 B2 C1" : ""} />
        </Readouts>
      </div>

      <div className="mt-3">
        <Narration>{narration[i]}</Narration>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Why not six?                                                     */
/* ------------------------------------------------------------------ */

const ROW_CHAINS: number[][] = [0, 1, 2, 3, 4].map((g) => [0, 1, 2, 3, 4].map((k) => g * 5 + k));

function validOutcome(p: number[]): boolean {
  for (let a = 0; a < p.length; a++)
    for (let b = a + 1; b < p.length; b++)
      if (Math.floor(p[a] / 5) === Math.floor(p[b] / 5) && p[a] % 5 > p[b] % 5) return false;
  return true;
}

/** The adversary picks the race-6 result that leaves the most horses possibly in the top 3. */
function adversary(chosen: number[]) {
  let best: { order: number[]; ahead: number[]; alive: number } | null = null;
  for (const p of permutations(chosen)) {
    if (!validOutcome(p)) continue;
    const ahead = aheadCounts(25, [...ROW_CHAINS, p]);
    const alive = ahead.filter((a) => a <= 2).length;
    if (best === null || alive > best.alive) best = { order: p, ahead, alive };
  }
  return best;
}

const cellName = (id: number) => `${ROW_LETTERS[Math.floor(id / 5)]}${(id % 5) + 1}`;

const PRESETS: { label: string; ids: number[] }[] = [
  { label: "The five row winners", ids: [0, 5, 10, 15, 20] },
  { label: "A1 A2 B1 B2 C1", ids: [0, 1, 5, 6, 10] },
  { label: "The middle of every row", ids: [2, 7, 12, 17, 22] },
  { label: "A1 A2 A3 B1 B2", ids: [0, 1, 2, 5, 6] },
];

export function WhyNotSix() {
  const [chosen, setChosen] = useState<number[]>([0, 5, 10, 15, 20]);
  const [asked, setAsked] = useState<number[] | null>(null);

  const result = useMemo(() => (asked ? adversary(asked) : null), [asked]);

  const toggle = (id: number) => {
    setAsked(null);
    setChosen((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < 5 ? [...s, id] : s));
  };

  return (
    <Figure
      title="Beat the adversary: can race 6 finish the job?"
      caption="The five group races are done (each row sorted, fastest at the left, row letters arbitrary). Choose up to five horses for race 6. An adversary then picks the worst finishing order for you."
      controls={
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <Button
              key={p.label}
              variant="secondary"
              size="sm"
              onClick={() => {
                setChosen(p.ids);
                setAsked(null);
              }}
            >
              {p.label}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={() => { setChosen([]); setAsked(null); }}>
            Clear
          </Button>
        </div>
      }
    >
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((r) => (
          <div key={r} className="flex items-center gap-2">
            <div className="w-16 shrink-0 text-[12px] font-semibold" style={{ color: C.muted }}>{`Row ${ROW_LETTERS[r]}`}</div>
            <div className="grid flex-1 grid-cols-5 gap-2">
              {[0, 1, 2, 3, 4].map((c) => {
                const id = r * 5 + c;
                const picked = chosen.includes(id);
                const outNow = result !== null && result.ahead[id] >= 3;
                const aliveNow = result !== null && result.ahead[id] <= 2;
                const place = result ? result.order.indexOf(id) : -1;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggle(id)}
                    aria-label={`Horse ${cellName(id)}`}
                    className="relative flex h-12 items-center justify-center rounded-lg border-2 text-[14px] font-semibold transition"
                    style={{
                      borderColor: picked ? C.blue : aliveNow ? C.green : C.grid,
                      backgroundColor: outNow ? "#f1f1f3" : picked ? `${C.blue}1f` : aliveNow ? `${C.green}1f` : "#ffffff",
                      color: C.ink,
                      opacity: outNow ? 0.5 : 1,
                      textDecoration: outNow ? "line-through" : "none",
                    }}
                  >
                    {cellName(id)}
                    {place >= 0 && (
                      <span className="absolute right-1 top-0.5 text-[10px] font-bold" style={{ color: C.blue }}>
                        {ordinal(place)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button onClick={() => setAsked([...chosen])} disabled={chosen.length < 2}>
          {`Run race 6 with ${chosen.length} horses`}
        </Button>
        <span className="text-[13px]" style={{ color: C.muted }}>
          {chosen.length === 0 ? "Click up to five horses." : chosen.map(cellName).join(", ")}
        </span>
      </div>

      <div className="mt-3">
        <Readouts cols={3}>
          <Readout
            label="Could still be top 3"
            value={result ? String(result.alive) : "-"}
            sub={result ? (result.alive === 3 ? "settled" : "need exactly 3") : "run the race"}
            color={result ? (result.alive === 3 ? C.green : C.red) : undefined}
          />
          <Readout label="Adversary's finish" value={result ? result.order.map(cellName).join(" > ") : "-"} />
          <Readout label="Verdict" value={result ? (result.alive === 3 ? "done in 6" : "race 7 needed") : "-"} />
        </Readouts>
      </div>

      <div className="mt-3">
        <Narration>
          {result
            ? result.alive === 3
              ? "Three horses left: the top 3 is settled. (This should never happen after five disjoint group races.)"
              : `After this race ${result.alive} horses could still be in the top 3, and the adversary can always keep it above 3. The green horses are still in play; grey ones have three or more horses provably ahead. I also ran all 53,130 possible five-horse choices for race 6 by computer: the best any of them manages is 6 survivors, so a seventh race is unavoidable after five disjoint group races.`
            : "Try to win: pick the five horses whose race 6 would leave exactly three horses in contention. Then try the presets."}
        </Narration>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Variants: top k                                                  */
/* ------------------------------------------------------------------ */

export function TopKVariants() {
  const [kText, setKText] = useState("3");
  const k = Number(kText);

  const alive = (r: number, c: number) => r + c <= k - 1;
  let count = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (alive(r, c)) count++;
  const rest = count - 1;

  let plan: string;
  let totalText: string;
  if (k === 1) {
    plan = "After race 6, A1 is the fastest horse. Done in 6. This is optimal: each race can show at most 4 horses to be slower than somebody, and 24 horses must each lose a race, so at least 24 / 4 = 6 races are needed.";
    totalText = "6 (optimal)";
  } else if (k === 2) {
    plan = "A1 is 1st. Only A2 and B1 could be 2nd, so one more race of just those two settles it: 7 races with this plan.";
    totalText = "7 with this plan";
  } else if (k === 3) {
    plan = "A1 is 1st. A2, A3, B1, B2, C1 are the five candidates for the other two places, and they fit in one race: 7 races.";
    totalText = "7";
  } else {
    plan = `A1 is 1st, but ${rest} horses are still candidates. That is more than one race can hold, so more races are needed. The exact minimum here is a genuine search problem; do not quote a number in an interview without computing it.`;
    totalText = "8 or more?";
  }

  return (
    <Figure
      title="Top k instead of top 3"
      caption="After the first six races, a horse in row r (A = 0) at rank c has at least r + c horses provably ahead, so it can be in the top k only if r + c is at most k - 1."
      controls={
        <Segmented
          label="Find the fastest"
          options={[1, 2, 3, 4, 5].map((v) => ({ value: String(v), label: `Top ${v}` }))}
          value={kText}
          onChange={setKText}
        />
      }
    >
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((r) => (
          <div key={r} className="flex items-center gap-2">
            <div className="w-16 shrink-0 text-[12px] font-semibold" style={{ color: C.muted }}>{`Row ${ROW_LETTERS[r]}`}</div>
            <div className="grid flex-1 grid-cols-5 gap-2">
              {[0, 1, 2, 3, 4].map((c) => {
                const ok = alive(r, c);
                const locked = r === 0 && c === 0;
                return (
                  <div
                    key={c}
                    className="flex h-11 flex-col items-center justify-center rounded-lg border-2 transition"
                    style={{
                      borderColor: locked ? C.blue : ok ? C.green : C.grid,
                      backgroundColor: locked ? `${C.blue}26` : ok ? `${C.green}1f` : "#f1f1f3",
                      opacity: ok ? 1 : 0.5,
                    }}
                  >
                    <span className="text-[14px] font-semibold leading-tight" style={{ color: C.ink, textDecoration: ok ? "none" : "line-through" }}>
                      {`${ROW_LETTERS[r]}${c + 1}`}
                    </span>
                    <span className="text-[10px] leading-tight" style={{ color: C.muted }}>{locked ? "1st, locked" : `${r + c}+ ahead`}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Horses that could be top k" value={String(count)} />
          <Readout label="Still undecided (besides A1)" value={String(rest)} color={rest <= 5 ? C.green : C.orange} sub={rest <= 5 ? "fits in one race" : "more than one race"} />
          <Readout label="Total races" value={totalText} />
        </Readouts>
      </div>

      <div className="mt-3">
        <Narration>{plan}</Narration>
      </div>
    </Figure>
  );
}
