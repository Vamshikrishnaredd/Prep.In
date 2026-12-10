"use client";

import { useState } from "react";
import { Bars, HLine, Label, Legend, Plot, Seg } from "@/components/viz/plot";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { Chip } from "./_shared-a";

const FLOORS = 100;

/** F(d, k): most floors you can fully resolve with d drops and k eggs. */
function coverage(d: number, k: number): number {
  let total = 0;
  let c = 1;
  for (let i = 1; i <= k && i <= d; i++) {
    c = (c * (d - i + 1)) / i;
    total += c;
  }
  return Math.round(total);
}

/** Min worst-case drops to resolve n unknown floors with e eggs. */
function minDrops(e: number, n: number): number {
  if (n <= 0) return 0;
  if (e <= 0) return Infinity;
  let d = 0;
  while (coverage(d, e) < n) d++;
  return d;
}

/** Optimal next floor to drop from, given the known-safe floor a and n unknown floors above it. */
function optimalFloor(a: number, n: number, eggs: number): number {
  if (eggs <= 1) return a + 1;
  const D = minDrops(eggs, n);
  // If it breaks, the x - 1 floors below must be solvable with D - 1 drops and one fewer egg.
  const x = Math.min(n, coverage(D - 1, eggs - 1) + 1);
  return a + x;
}

// ------------------------------------------------------------------
// 1. Play against an adversarial building
// ------------------------------------------------------------------

type Drop = { floor: number; broke: boolean };
type Anim = { floor: number; t: number; broke: boolean };

export function EggDropGame() {
  const [lo, setLo] = useState(0); // highest floor known to be safe
  const [hi, setHi] = useState(FLOORS); // highest floor that could still be safe
  const [eggs, setEggs] = useState(2);
  const [drops, setDrops] = useState<Drop[]>([]);
  const [target, setTarget] = useState(50);
  const [anim, setAnim] = useState<Anim | null>(null);
  const [hint, setHint] = useState(false);
  const [auto, setAuto] = useState(false);

  const unknown = hi - lo;
  const solved = unknown === 0;
  const failed = eggs === 0 && !solved;
  const over = solved || failed;
  const guarantee = minDrops(eggs, unknown);
  const best = optimalFloor(lo, unknown, eggs);

  function dropAt(f: number) {
    if (over || anim || f <= lo || f > hi) return;
    // The adversary answers so the remaining worst case is as large as possible.
    const breakCost = minDrops(eggs - 1, f - 1 - lo);
    const surviveCost = minDrops(eggs, hi - f);
    const broke = breakCost > surviveCost || (breakCost === surviveCost && f - 1 - lo > hi - f);
    setAnim({ floor: f, t: 0, broke });
  }

  useAnimationFrame(anim !== null, (dt) => {
    if (!anim) return;
    const t = anim.t + dt * 2.2;
    if (t < 1) {
      setAnim({ ...anim, t });
      return;
    }
    const { floor, broke } = anim;
    setDrops([...drops, { floor, broke }]);
    if (broke) {
      setHi(floor - 1);
      setEggs(eggs - 1);
    } else {
      setLo(floor);
    }
    setAnim(null);
  });

  useInterval(auto && !anim && !over, 250, () => {
    setTarget(best);
    dropAt(best);
  });

  function reset() {
    setLo(0);
    setHi(FLOORS);
    setEggs(2);
    setDrops([]);
    setAnim(null);
    setAuto(false);
    setTarget(50);
  }

  // Building geometry
  const FH = 4.6;
  const TOP = 14;
  const BX = 70;
  const BW = 90;
  const ground = TOP + FLOORS * FH;
  const yOf = (f: number) => ground - f * FH; // top edge of floor f is yOf(f), bottom yOf(f-1)

  const fNow = Math.min(hi, Math.max(lo + 1, target));
  const eggY = anim ? yOf(anim.floor) + (ground - yOf(anim.floor)) * anim.t * anim.t : 0;

  const narration = failed
    ? `Out of eggs, and the floor could still be anything from ${lo} to ${hi}. The building wins. With one egg left you must go up one floor at a time.`
    : solved
      ? `Solved in ${drops.length} drops: the highest safe floor is ${lo}. ${drops.length <= 14 ? "That matches the optimum: 14 drops guarantee it, and no strategy guarantees fewer." : `The optimal strategy never needs more than 14. Try again starting at floor 14.`}`
      : drops.length === 0
        ? "Find the highest floor an egg survives. Click the building (or use the slider) to drop an egg. Watch out: the building is adversarial and picks the worst critical floor consistent with your results."
        : `${drops[drops.length - 1].broke ? "Splat! It broke" : "It survived"} at floor ${drops[drops.length - 1].floor}. The answer is now somewhere in ${lo}–${hi} (${unknown + 1} possibilities). With ${eggs} egg${eggs === 1 ? "" : "s"} left, even perfect play needs ${guarantee} more drop${guarantee === 1 ? "" : "s"} in the worst case.`;

  return (
    <Figure
      title="Game: two eggs vs an adversarial building"
      caption={
        <>
          The building never commits to a critical floor: it answers each drop (break or survive) so that the drops you still need, even with perfect play
          from there, are as many as possible. That is what &quot;worst case&quot; means. Green floors are proven safe, red floors proven to break. The best
          guaranteed total is 14 drops; try to match it.
        </>
      }
      layout="side"
      controls={
        <div className="space-y-4">
          <Readouts cols={2}>
            <Readout label="Drops used" value={drops.length} />
            <Readout label="Eggs left" value={"🥚".repeat(eggs) || "0"} />
            <Readout label="Still possible" value={`${lo}–${hi}`} sub={`${unknown + 1} answers`} />
            <Readout label="Worst case from here" value={Number.isFinite(guarantee) ? `+${guarantee}` : "∞"} sub={`total ≥ ${drops.length + (Number.isFinite(guarantee) ? guarantee : 0)}`} />
          </Readouts>
          <Slider label="Drop from floor" value={fNow} min={1} max={FLOORS} step={1} onChange={setTarget} disabled={over} />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => dropAt(fNow)} disabled={over || anim !== null || fNow <= lo || fNow > hi}>
              Drop egg
            </Button>
            <Button onClick={() => setAuto(!auto)} disabled={over}>
              {auto ? "Stop" : "Play optimally"}
            </Button>
            <Button variant="ghost" onClick={reset}>
              Reset
            </Button>
          </div>
          <Toggle label="Show optimal next floor" checked={hint} onChange={setHint} />
          <div className="max-h-48 space-y-1 overflow-y-auto pr-1 text-[12.5px]">
            {drops.map((d, i) => (
              <div key={i} className="flex items-center justify-between rounded-md bg-white px-2 py-1 ring-1 ring-zinc-200">
                <span className="text-zinc-500">#{i + 1}</span>
                <span className="font-mono">floor {d.floor}</span>
                <Chip tone={d.broke ? "red" : "green"}>{d.broke ? "broke" : "survived"}</Chip>
              </div>
            ))}
          </div>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-3 flex justify-center">
        <svg viewBox={`0 0 260 ${ground + 30}`} className="block h-auto w-full max-w-[340px]" role="img" aria-label="A 100-floor building with known safe and breaking floors">
          <rect x={BX - 6} y={TOP - 8} width={BW + 12} height={ground - TOP + 8} rx={4} fill="#f4f4f5" stroke={C.faint} />
          {Array.from({ length: FLOORS }, (_, i) => {
            const f = i + 1;
            const known = f <= lo ? "safe" : f > hi ? "break" : "unknown";
            const isTarget = !over && f === fNow;
            const isHint = hint && !over && f === best;
            return (
              <rect
                key={f}
                x={BX}
                y={yOf(f)}
                width={BW}
                height={FH - 0.8}
                fill={known === "safe" ? C.green : known === "break" ? C.red : isHint ? C.violet : "#d4d4d8"}
                fillOpacity={known === "unknown" ? (isHint ? 0.9 : 0.55) : 0.55}
                stroke={isTarget ? C.ink : "none"}
                strokeWidth={1.5}
                style={{ cursor: over ? "default" : "pointer", transition: "fill 300ms" }}
                onClick={() => {
                  setTarget(f);
                  dropAt(f);
                }}
              >
                <title>{`Floor ${f}`}</title>
              </rect>
            );
          })}
          {[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((f) => (
            <text key={f} x={BX - 10} y={yOf(f) + 4} textAnchor="end" fontSize={10} fill={C.muted}>
              {f}
            </text>
          ))}
          <line x1={20} x2={250} y1={ground} y2={ground} stroke={C.ink} strokeWidth={2} />
          {/* past drops as tick marks on the right */}
          {drops.map((d, i) => (
            <g key={i}>
              <line x1={BX + BW + 4} x2={BX + BW + 14} y1={yOf(d.floor) + FH / 2} y2={yOf(d.floor) + FH / 2} stroke={d.broke ? C.red : C.green} strokeWidth={2} />
              <text x={BX + BW + 17} y={yOf(d.floor) + FH / 2 + 3.5} fontSize={9.5} fill={d.broke ? C.red : C.green} fontWeight={700}>
                {d.floor}
              </text>
            </g>
          ))}
          {!over && !anim && (
            <g>
              <line x1={BX + BW + 40} x2={BX + BW + 6} y1={yOf(fNow) + FH / 2} y2={yOf(fNow) + FH / 2} stroke={C.ink} strokeWidth={1.5} />
              <ellipse cx={BX + BW + 50} cy={yOf(fNow) + FH / 2} rx={7} ry={9} fill="#fef3c7" stroke="#b45309" strokeWidth={1.5} />
            </g>
          )}
          {anim && (
            <g>
              {anim.t < 0.98 || !anim.broke ? (
                <ellipse cx={BX + BW + 50} cy={eggY - 9} rx={7} ry={9} fill="#fef3c7" stroke="#b45309" strokeWidth={1.5} />
              ) : (
                <path d={`M${BX + BW + 36},${ground}q14,-14 28,0z`} fill="#fde68a" stroke="#b45309" />
              )}
            </g>
          )}
          {drops.length > 0 && drops[drops.length - 1].broke && !anim && (
            <g className="pv-appear">
              <ellipse cx={BX + BW + 50} cy={ground - 3} rx={16} ry={4} fill="#fde68a" stroke="#b45309" />
              <circle cx={BX + BW + 50} cy={ground - 4} r={3.5} fill="#f59e0b" />
            </g>
          )}
        </svg>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Strategies: drops needed for every possible critical floor
// ------------------------------------------------------------------

function schedule(mode: "fixed" | "decreasing", k: number): number[] {
  const out: number[] = [];
  let f = 0;
  let step = k;
  while (f < FLOORS) {
    f = Math.min(FLOORS, f + Math.max(1, step));
    out.push(f);
    if (mode === "decreasing") step--;
  }
  return out;
}

/** Drops needed if the highest safe floor is h (0..100). */
function costFor(sched: readonly number[], h: number): number {
  let prev = 0;
  for (let j = 0; j < sched.length; j++) {
    const s = sched[j];
    if (s > h) {
      const gap = s - prev;
      return j + 1 + Math.min(h - prev + 1, gap - 1);
    }
    prev = s;
  }
  return sched.length;
}

export function IntervalStrategy() {
  const [mode, setMode] = useState<"fixed" | "decreasing">("fixed");
  const [k, setK] = useState(10);
  const sched = schedule(mode, k);
  const costs = Array.from({ length: FLOORS + 1 }, (_, h) => costFor(sched, h));
  const worst = Math.max(...costs);
  const avg = costs.reduce((a, b) => a + b, 0) / costs.length;

  return (
    <Figure
      title="Compare strategies: drops needed for every possible answer"
      caption={
        <>
          Each bar is one possible answer (the highest safe floor, 0–100) and its height is the number of drops your strategy needs to pin it down. Dashed
          lines mark where egg 1 is dropped. With a fixed step the bars form a rising sawtooth: late segments pay for all the earlier egg-1 drops. Shrinking
          each gap by one exactly cancels that, and starting at 14 makes every tooth the same height.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Egg 1 strategy"
              value={mode}
              onChange={(m) => {
                setMode(m);
                setK(m === "fixed" ? 10 : 14);
              }}
              options={[
                { value: "fixed", label: "Every k floors" },
                { value: "decreasing", label: "Gaps shrink by 1" },
              ]}
            />
            <Slider label={mode === "fixed" ? "Step k" : "First drop x"} value={k} min={mode === "fixed" ? 2 : 8} max={mode === "fixed" ? 30 : 24} step={1} onChange={setK} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Worst case" value={worst} color={worst <= 14 ? C.green : C.red} sub={worst === 14 ? "optimal!" : worst < 14 ? "impossible?" : "optimum is 14"} />
            <Readout label="Average" value={avg.toFixed(2)} sub="over 101 answers" />
            <Readout label="Egg-1 drops" value={sched.length} />
          </Readouts>
          <p className="font-mono text-[12px] leading-relaxed text-zinc-600">Egg 1 floors: {sched.join(", ")}</p>
        </div>
      }
    >
      <Plot x={[-0.5, FLOORS + 0.5]} y={[0, Math.max(22, worst + 3)]} height={300} xLabel="highest safe floor (the unknown answer)" yLabel="drops needed" ariaLabel="Drops needed for each possible critical floor">
        {(s) => (
          <>
            {sched.map((f) => (
              <Seg key={f} s={s} x1={f} x2={f} y1={0} y2={s.yDomain[1]} color={C.faint} dash="3 4" width={1} />
            ))}
            <Bars s={s} data={costs.map((c, h) => ({ x0: h - 0.5, x1: h + 0.5, y: c, color: c === worst ? C.red : C.blue, opacity: c === worst ? 0.95 : 0.6 }))} gap={0.5} />
            <HLine s={s} y={14} color={C.green} dash="6 4" width={1.75} />
            <Label s={s} x={1} y={14} dy={-6} color={C.green} weight={700} size={11}>
              optimum 14
            </Label>
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "Drops for that answer", color: C.blue, shape: "box" },
          { label: "Worst case", color: C.red, shape: "box" },
          { label: "Egg-1 drop floors", color: C.faint, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Why 14: a budget of d drops covers d + (d-1) + ... + 1 floors
// ------------------------------------------------------------------

export function Staircase() {
  const [d, setD] = useState(13);
  const segs = Array.from({ length: d }, (_, j) => d - j);
  const covered = (d * (d + 1)) / 2;
  const scale = 300 / Math.max(FLOORS, covered);
  const W = 520;
  const H = 340;
  const base = H - 20;
  const ok = covered >= FLOORS;
  // Segment j (0-based) has height d - j and starts above the previous ones: sum_{i<j} (d - i).
  const blocks = segs.map((g, j) => {
    const y0 = j * d - (j * (j - 1)) / 2;
    return { j, g, y0, top: y0 + g };
  });

  return (
    <Figure
      title="Why 14: the drop budget"
      caption={
        <>
          Suppose you allow yourself d drops in the worst case. Egg 1&apos;s first drop can be at most floor d: if it breaks, egg 2 scans the d − 1 floors
          below. After each survival you&apos;ve spent one more drop, so each next gap must be one floor shorter. The segments d, d − 1, …, 1 cover d(d+1)/2
          floors. 13 drops reach 91 floors; 14 reach 105 ≥ 100.
        </>
      }
      controls={
        <ControlGrid cols={2}>
          <Slider label="Drop budget d" value={d} min={5} max={16} step={1} onChange={setD} />
          <Readouts cols={2}>
            <Readout label="Floors covered" value={covered} color={ok ? C.green : C.red} sub="d(d+1)/2" />
            <Readout label="Enough for 100?" value={ok ? "yes" : "no"} sub={ok ? `${covered - FLOORS} to spare` : `${FLOORS - covered} floors short`} />
          </Readouts>
        </ControlGrid>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Staircase of shrinking gaps covering the building">
        <rect x={60} y={base - FLOORS * scale} width={110} height={FLOORS * scale} fill="none" stroke={C.ink} strokeWidth={1.5} strokeDasharray="5 4" />
        <text x={115} y={base - FLOORS * scale - 6} textAnchor="middle" fontSize={11} fill={C.text} fontWeight={600}>
          100-floor building
        </text>
        {blocks.map((b) => (
          <g key={b.j} className="pv-appear">
            <rect
              x={64}
              y={base - b.top * scale}
              width={102}
              height={b.g * scale - 1}
              fill={b.j % 2 ? C.blue : C.aqua}
              fillOpacity={b.top > FLOORS ? 0.25 : 0.55}
            />
            {b.g * scale > 11 && (
              <text x={115} y={base - (b.y0 + b.g / 2) * scale + 4} textAnchor="middle" fontSize={10.5} fill={C.ink} fontWeight={600}>
                gap {b.g}
              </text>
            )}
            {b.g * scale > 8 && (
              <text x={176} y={base - b.top * scale + 4} fontSize={10} fill={C.muted}>
                egg 1 → floor {b.top}
              </text>
            )}
          </g>
        ))}
        {!ok && <rect x={60} y={base - FLOORS * scale} width={110} height={(FLOORS - covered) * scale} fill={C.red} fillOpacity={0.2} />}
        <line x1={40} x2={300} y1={base} y2={base} stroke={C.ink} strokeWidth={2} />
        {/* staircase on the right: columns of decreasing height */}
        {segs.map((g, j) => {
          const cw = Math.min(14, 190 / d);
          const x = 320 + j * cw;
          return (
            <g key={j}>
              <rect x={x} y={base - g * 14} width={cw - 2} height={g * 14} fill={C.violet} fillOpacity={0.25 + 0.5 * (g / d)} rx={2} />
              {cw >= 12 && (
                <text x={x + (cw - 2) / 2} y={base - g * 14 - 4} textAnchor="middle" fontSize={9} fill={C.muted}>
                  {g}
                </text>
              )}
            </g>
          );
        })}
        <text x={320} y={base + 15} fontSize={10.5} fill={C.text}>
          gaps: {d} + {d - 1} + … + 1 = {covered}
        </text>
      </svg>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. The general DP: k eggs, n floors
// ------------------------------------------------------------------

const DMAX = 15;
const KMAX = 4;

export function EggDP() {
  const [cell, setCell] = useState<[number, number]>([14, 2]);
  const [n, setN] = useState(100);
  const [d, k] = cell;
  const val = (dd: number, kk: number) => (dd <= 0 || kk <= 0 ? 0 : coverage(dd, kk));
  const answer = (kk: number) => minDrops(kk, n);
  const ks = [1, 2, 3, 4, 5, 6, 7, 8];
  const bin = Math.ceil(Math.log2(n + 1));
  const ymax = Math.max(...ks.slice(1).map(answer)) * 1.25;

  return (
    <Figure
      title="The DP: how many floors can d drops and k eggs handle?"
      caption={
        <>
          Flip the question: instead of &quot;fewest drops for n floors&quot;, ask &quot;most floors F(d, k) resolvable with d drops and k eggs&quot;. Drop
          once: if it breaks you have d − 1 drops and k − 1 eggs for the floors below; if it survives, d − 1 drops and k eggs above; plus the floor itself.
          Click any cell to see its two parents. The answer for n floors is the first row where F(d, k) ≥ n (outlined).
        </>
      }
      controls={
        <div className="space-y-3">
          <Slider label="Building height n" value={n} min={10} max={1000} step={10} onChange={setN} />
          <Readouts cols={4}>
            <Readout label="1 egg" value={answer(1)} sub="linear scan" />
            <Readout label="2 eggs" value={answer(2)} color={C.blue} sub="≈ √(2n)" />
            <Readout label="3 eggs" value={answer(3)} color={C.orange} sub="≈ (6n)^(1/3)" />
            <Readout label="∞ eggs" value={bin} color={C.aqua} sub="binary search ⌈log₂(n+1)⌉" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        F({d}, {k}) = F({d - 1}, {k - 1}) + F({d - 1}, {k}) + 1 = {val(d - 1, k - 1)} + {val(d - 1, k)} + 1 = <strong>{val(d, k)}</strong>
        {k === 2 ? `  (for two eggs this is d(d+1)/2)` : ""}
      </Narration>
      <div className="mt-3 grid gap-5 lg:grid-cols-[auto_1fr] lg:items-start">
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-0.5 font-mono text-[12px]">
            <thead>
              <tr>
                <th className="px-2 text-[10px] font-normal text-zinc-400">drops ↓ eggs →</th>
                {Array.from({ length: KMAX }, (_, j) => (
                  <th key={j} className="px-2 text-zinc-500">
                    {j + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: DMAX }, (_, i) => {
                const dd = i + 1;
                return (
                  <tr key={dd}>
                    <th className="pr-2 text-right font-semibold text-zinc-500">{dd}</th>
                    {Array.from({ length: KMAX }, (_, j) => {
                      const kk = j + 1;
                      const v = val(dd, kk);
                      const sel = dd === d && kk === k;
                      const parent = dd === d - 1 && (kk === k || kk === k - 1);
                      const first = minDrops(kk, n) === dd;
                      return (
                        <td key={kk} className="p-0">
                          <button
                            type="button"
                            onClick={() => setCell([dd, kk])}
                            className={`h-7 w-14 rounded text-right tabular-nums transition-colors ${
                              sel ? "bg-indigo-600 px-2 font-bold text-white" : parent ? "bg-amber-200 px-2 text-amber-950" : v >= n ? "bg-emerald-50 px-2 text-emerald-900" : "bg-zinc-50 px-2 text-zinc-700"
                            } ${first ? "ring-2 ring-emerald-500" : ""}`}
                          >
                            {v}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-1 text-[11px] text-zinc-500">Green: covers n = {n}. Ring: fewest drops for that many eggs. Amber: parents of the selected cell.</p>
        </div>
        <div>
          <Plot
            x={[1.5, 8.5]}
            y={[0, ymax]}
            height={260}
            xTicks={[2, 3, 4, 5, 6, 7, 8]}
            xLabel="eggs k"
            yLabel="worst-case drops"
            ariaLabel="Minimum worst-case drops versus number of eggs"
          >
            {(s) => (
              <>
                <Bars s={s} data={ks.slice(1).map((kk) => ({ x0: kk - 0.35, x1: kk + 0.35, y: answer(kk), color: kk === 2 ? C.blue : kk === 3 ? C.orange : C.violet, opacity: 0.75 }))} />
                {ks.slice(1).map((kk) => (
                  <Label key={kk} s={s} x={kk} y={answer(kk)} dy={-6} anchor="middle" weight={700} size={12}>
                    {answer(kk)}
                  </Label>
                ))}
                <HLine s={s} y={bin} color={C.aqua} dash="6 4" width={2} />
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: `Minimum drops for n = ${n} (1 egg: ${n})`, color: C.violet, shape: "box" },
              { label: "Binary-search floor", color: C.aqua, dash: true },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}
