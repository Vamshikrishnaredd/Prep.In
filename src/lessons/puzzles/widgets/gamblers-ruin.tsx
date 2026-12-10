"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { Bars, FnPath, HLine, Label, Legend, Plot, Polyline, type Scale } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { fmt, pct } from "@/lib/format";
import { commas } from "./_shared-b";

const WIN = C.aqua;
const RUIN = C.red;
const LIVE = C.blue;

const isFair = (p: number) => Math.abs(p - 0.5) < 1e-9;

/** P(reach N before 0) starting from i, win probability p per bet. Works for real-valued i. */
export function pWin(i: number, N: number, p: number): number {
  if (isFair(p)) return i / N;
  const r = (1 - p) / p;
  return (1 - r ** i) / (1 - r ** N);
}

/** Expected number of bets until hitting 0 or N. */
export function expDuration(i: number, N: number, p: number): number {
  if (isFair(p)) return i * (N - i);
  const q = 1 - p;
  return i / (q - p) - (N / (q - p)) * pWin(i, N, p);
}

/** One game: the wealth path from i until it hits 0 or N. */
function playPath(i: number, N: number, p: number, cap = 60000): number[] {
  const path = [i];
  let w = i;
  while (w > 0 && w < N && path.length < cap) {
    w += Math.random() < p ? 1 : -1;
    path.push(w);
  }
  return path;
}

function playFast(i: number, N: number, p: number): [boolean, number] {
  let w = i;
  let t = 0;
  while (w > 0 && w < N) {
    w += Math.random() < p ? 1 : -1;
    t++;
  }
  return [w >= N, t];
}

/** SVG path data for a wealth path, revealed up to step `upto`, thinned to ~900 points. */
function walkD(s: Scale, path: readonly number[], upto: number): string {
  const end = Math.min(path.length - 1, Math.floor(upto));
  const stride = Math.max(1, Math.ceil(end / 900));
  let d = "";
  for (let t = 0; t <= end; t += stride) d += `${t ? "L" : "M"}${s.x(t).toFixed(1)},${s.y(path[t]).toFixed(1)}`;
  if (end % stride) d += `L${s.x(end).toFixed(1)},${s.y(path[end]).toFixed(1)}`;
  return d;
}

// ------------------------------------------------------------------
// 1. Watch the walk between two absorbing barriers.
// ------------------------------------------------------------------

type Tally = { games: number; wins: number; steps: number };

export function RandomWalkPaths() {
  const [i, setI] = useState(10);
  const [N, setN] = useState(20);
  const [p, setP] = useState(0.5);
  const [paths, setPaths] = useState<number[][]>([]);
  const [shown, setShown] = useState(0);
  const [rate, setRate] = useState(20);
  const [tally, setTally] = useState<Tally>({ games: 0, wins: 0, steps: 0 });

  const maxLen = paths.reduce((m, q) => Math.max(m, q.length - 1), 0);
  const animating = paths.length > 0 && shown < maxLen;

  useAnimationFrame(animating, (dt) => {
    const next = shown + dt * rate;
    if (next >= maxLen) {
      setShown(maxLen);
      const wins = paths.filter((q) => q[q.length - 1] >= N).length;
      setTally({ games: tally.games + paths.length, wins: tally.wins + wins, steps: tally.steps + paths.reduce((a, q) => a + q.length - 1, 0) });
    } else setShown(next);
  });

  function play(count: number) {
    const ps = Array.from({ length: count }, () => playPath(i, N, p));
    const longest = ps.reduce((m, q) => Math.max(m, q.length - 1), 1);
    setPaths(ps);
    setShown(0);
    setRate(Math.max(25, longest / (count === 1 ? 4 : 3)));
  }

  function change(fn: () => void) {
    fn();
    setPaths([]);
    setShown(0);
    setTally({ games: 0, wins: 0, steps: 0 });
  }

  const theory = pWin(i, N, p);
  const xmax = Math.max(20, maxLen);
  const single = paths.length === 1;
  const finishedNow = paths.filter((q) => shown >= q.length - 1);
  const lastNarr: ReactNode =
    paths.length === 0 ? (
      <>
        You start with ${i} and bet $1 a round, winning each round with probability {fmt(p, 2)}. The game stops at $0 (ruin) or ${N} (target). Press{" "}
        <strong>Play</strong>.
      </>
    ) : animating ? (
      <>
        Round {Math.floor(shown)}… {finishedNow.length} of {paths.length} game{paths.length > 1 ? "s" : ""} finished.
      </>
    ) : single ? (
      paths[0][paths[0].length - 1] >= N ? (
        <>
          <strong className="text-emerald-700">Reached ${N}</strong> after {paths[0].length - 1} bets. Theory gives this outcome probability {pct(theory)}.
        </>
      ) : (
        <>
          <strong className="text-rose-700">Ruined</strong> after {paths[0].length - 1} bets. Theory gives ruin probability {pct(1 - theory)}.
        </>
      )
    ) : (
      <>
        {paths.filter((q) => q[q.length - 1] >= N).length} of {paths.length} games reached ${N}. Notice how long some games drag on: the expected length is{" "}
        {fmt(expDuration(i, N, p), 1)} bets, but the spread is huge.
      </>
    );

  return (
    <Figure
      title="The walk between two walls"
      caption={
        <>
          Each line is one gambler&apos;s fortune over time. The walls at $0 and ${N} are <strong>absorbing</strong>: touch one and the game is over. Try p =
          0.50 vs 0.45 with the same start: a small edge per bet turns into a large edge per game.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Start i" value={i} min={1} max={N - 1} step={1} format={(v) => `$${v}`} onChange={(v) => change(() => setI(v))} />
            <Slider
              label="Target N"
              value={N}
              min={4}
              max={60}
              step={1}
              format={(v) => `$${v}`}
              onChange={(v) => change(() => {
                setN(v);
                setI(Math.min(i, v - 1));
              })}
            />
            <Slider label="Win probability p" value={p} min={0.3} max={0.7} step={0.01} format={(v) => fmt(v, 2)} onChange={(v) => change(() => setP(v))} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Theory P(reach N)" value={pct(theory)} color={WIN} sub={isFair(p) ? "i / N" : "(1 − (q/p)^i)/(1 − (q/p)^N)"} />
            <Readout label="Simulated" value={tally.games ? pct(tally.wins / tally.games) : "—"} sub={`${commas(tally.games)} games`} />
            <Readout label="Theory E[bets]" value={fmt(expDuration(i, N, p), 1)} sub={isFair(p) ? "i(N − i)" : "first-step analysis"} />
            <Readout label="Simulated" value={tally.games ? fmt(tally.steps / tally.games, 1) : "—"} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => change(() => undefined)}>
              Clear
            </Button>
            <div className="flex-1" />
            <Button onClick={() => play(1)} disabled={animating}>
              Play 1 game
            </Button>
            <Button variant="primary" onClick={() => play(25)} disabled={animating}>
              Play 25 games
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{lastNarr}</Narration>
      <div className="mt-3">
        <Plot
          x={[0, xmax]}
          y={[0, N]}
          height={320}
          xLabel="bet number"
          yLabel="fortune ($)"
          ariaLabel="Random walk wealth paths between 0 and N"
          overlay={(s) => (
            <>
              <Label s={s} x={s.xDomain[1]} y={N} dx={-6} dy={14} anchor="end" color={WIN} weight={700}>
                target ${N}
              </Label>
              <Label s={s} x={s.xDomain[1]} y={0} dx={-6} dy={-6} anchor="end" color={RUIN} weight={700}>
                ruin $0
              </Label>
            </>
          )}
        >
          {(s) => (
            <>
              <HLine s={s} y={N} color={WIN} dash="" width={3} />
              <HLine s={s} y={0} color={RUIN} dash="" width={3} />
              <HLine s={s} y={i} color={C.faint} />
              {paths.map((q, k) => {
                const done = shown >= q.length - 1;
                const color = done ? (q[q.length - 1] >= N ? WIN : RUIN) : LIVE;
                return <path key={k} d={walkD(s, q, shown)} fill="none" stroke={color} strokeWidth={single ? 2.2 : 1.3} strokeOpacity={single ? 1 : 0.6} strokeLinejoin="round" />;
              })}
              {paths.map((q, k) => {
                const t = Math.min(q.length - 1, Math.floor(shown));
                const done = t >= q.length - 1;
                return (
                  <circle key={`h${k}`} cx={s.x(t)} cy={s.y(q[t])} r={single ? 5 : 3} fill={done ? (q[t] >= N ? WIN : RUIN) : LIVE} stroke="#fff" strokeWidth={1} />
                );
              })}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "Game in progress", color: LIVE },
          { label: "Reached the target", color: WIN },
          { label: "Ruined", color: RUIN },
          { label: "Starting fortune", color: C.faint, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Theory vs simulation from every starting point.
// ------------------------------------------------------------------

type SimPt = { i: number; win: number; dur: number };
const GAMES_PER_START = 300;

export function TheoryVsSim() {
  const [N, setN] = useState(20);
  const [p, setP] = useState(0.5);
  const [view, setView] = useState<"win" | "dur">("win");
  const [pts, setPts] = useState<SimPt[]>([]);
  const [nextI, setNextI] = useState(0); // 0 = idle

  useInterval(nextI > 0, 45, () => {
    let wins = 0;
    let steps = 0;
    for (let g = 0; g < GAMES_PER_START; g++) {
      const [w, t] = playFast(nextI, N, p);
      if (w) wins++;
      steps += t;
    }
    setPts([...pts, { i: nextI, win: wins / GAMES_PER_START, dur: steps / GAMES_PER_START }]);
    setNextI(nextI + 1 < N ? nextI + 1 : 0);
  });

  const reset = () => {
    setPts([]);
    setNextI(0);
  };
  const maxDur = useMemo(() => {
    let m = 1;
    for (let k = 0; k <= 200; k++) m = Math.max(m, expDuration((k / 200) * N, N, p));
    return m;
  }, [N, p]);
  const mid = Math.floor(N / 2);

  return (
    <Figure
      title="Every starting point at once"
      caption={
        <>
          Curves are the formulas; dots are {GAMES_PER_START} simulated games from each starting fortune. For a fair game the win probability is a straight
          line and the expected duration a parabola, i(N − i). Nudge p below 1/2 and the line sags into an exponential: from the middle you are already a big
          underdog.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Target N" value={N} min={4} max={50} step={1} format={(v) => `$${v}`} onChange={(v) => {
                setN(v);
                reset();
              }} />
            <Slider label="Win probability p" value={p} min={0.4} max={0.6} step={0.005} format={(v) => fmt(v, 3)} onChange={(v) => {
                setP(v);
                reset();
              }} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label={`P(reach N) from $${mid}`} value={pct(pWin(mid, N, p))} color={WIN} />
            <Readout label={`E[bets] from $${mid}`} value={fmt(expDuration(mid, N, p), 1)} />
            <Readout label="Starts simulated" value={`${pts.length} / ${N - 1}`} />
          </Readouts>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              value={view}
              onChange={setView}
              size="sm"
              options={[
                { value: "win", label: "P(reach N)" },
                { value: "dur", label: "Expected duration" },
              ]}
            />
            <div className="flex-1" />
            <Button variant="ghost" onClick={reset}>
              Reset
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setPts([]);
                setNextI(1);
              }}
              disabled={nextI > 0}
            >
              Simulate {GAMES_PER_START} games from every start
            </Button>
          </div>
        </div>
      }
    >
      {view === "win" ? (
        <Plot x={[0, N]} y={[0, 1]} height={300} xLabel="starting fortune i" yLabel="P(reach N)" ariaLabel="Probability of reaching N versus starting fortune">
          {(s) => (
            <>
              <FnPath s={s} f={(x) => x / N} color={C.faint} dash="4 4" width={1.5} />
              <FnPath s={s} f={(x) => pWin(x, N, p)} color={WIN} width={2.75} />
              {pts.map((q) => (
                <circle key={q.i} className="pi-pop" cx={s.x(q.i)} cy={s.y(q.win)} r={4.5} fill={C.ink} stroke="#fff" strokeWidth={1.25} />
              ))}
            </>
          )}
        </Plot>
      ) : (
        <Plot x={[0, N]} y={[0, maxDur * 1.15]} height={300} xLabel="starting fortune i" yLabel="expected bets" ariaLabel="Expected game length versus starting fortune">
          {(s) => (
            <>
              <FnPath s={s} f={(x) => expDuration(x, N, p)} color={C.violet} width={2.75} />
              {pts.map((q) => (
                <circle key={q.i} className="pi-pop" cx={s.x(q.i)} cy={s.y(q.dur)} r={4.5} fill={C.ink} stroke="#fff" strokeWidth={1.25} />
              ))}
            </>
          )}
        </Plot>
      )}
      <Legend
        className="mt-1"
        items={
          view === "win"
            ? [
                { label: "Formula", color: WIN },
                { label: "Fair-game line i/N", color: C.faint, dash: true },
                { label: "Simulation", color: C.ink, shape: "dot" },
              ]
            : [
                { label: isFair(p) ? "Formula i(N − i)" : "Formula", color: C.violet },
                { label: "Simulation", color: C.ink, shape: "dot" },
              ]
        }
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. A fair game against an infinitely rich opponent.
// ------------------------------------------------------------------

const PLAYERS = 1000;
const SHOWN = 24;

type Crowd = { t: number; wealth: number[]; ruined: number; hist: [number, number][]; sample: [number, number][][] };

function newCrowd(i0: number): Crowd {
  return {
    t: 0,
    wealth: Array.from({ length: PLAYERS }, () => i0),
    ruined: 0,
    hist: [],
    sample: Array.from({ length: SHOWN }, () => [[0, i0]] as [number, number][]),
  };
}

/** Exact P(fair walk from i hits 0 by time t), by the reflection principle. */
function ruinBy(t: number, i: number, LG: readonly number[]): number {
  const cdf = (m: number) => {
    if (m < 0) return 0;
    if (m >= t) return 1;
    let sum = 0;
    for (let u = 0; u <= m; u++) sum += Math.exp(LG[t] - LG[u] - LG[t - u] - t * Math.LN2);
    return sum;
  };
  return Math.min(1, cdf(Math.floor((t - i) / 2)) + cdf(Math.floor((t - i - 1) / 2)));
}

export function RichOpponent() {
  const [i0, setI0] = useState(10);
  const [horizon, setHorizon] = useState(10000);
  const [crowd, setCrowd] = useState<Crowd>(() => newCrowd(10));
  const [running, setRunning] = useState(false);

  const theory = useMemo(() => {
    const LG = [0];
    for (let k = 1; k <= horizon; k++) LG.push(LG[k - 1] + Math.log(k));
    const out: [number, number][] = [];
    for (let k = 0; k <= 60; k++) {
      const t = Math.max(1, Math.round(10 ** ((k / 60) * Math.log10(horizon))));
      out.push([Math.log10(t), ruinBy(t, i0, LG)]);
    }
    return out;
  }, [i0, horizon]);

  useAnimationFrame(running, () => {
    const k = Math.max(1, Math.min(horizon - crowd.t, Math.round(crowd.t * 0.035)));
    const wealth = crowd.wealth.slice();
    let ruined = crowd.ruined;
    const sample = crowd.sample.map((s) => s.slice());
    for (let step = 1; step <= k; step++) {
      for (let j = 0; j < PLAYERS; j++) {
        if (wealth[j] === 0) continue;
        wealth[j] += Math.random() < 0.5 ? 1 : -1;
        if (wealth[j] === 0) ruined++;
      }
    }
    const t = crowd.t + k;
    for (let j = 0; j < SHOWN; j++) {
      const last = sample[j][sample[j].length - 1];
      if (last[1] > 0) sample[j].push([t, wealth[j]]);
    }
    setCrowd({ t, wealth, ruined, hist: [...crowd.hist, [Math.log10(t), ruined / PLAYERS]], sample });
    if (t >= horizon) setRunning(false);
  });

  const alive = PLAYERS - crowd.ruined;
  const total = crowd.wealth.reduce((a, b) => a + b, 0);
  const richest = crowd.wealth.reduce((a, b) => Math.max(a, b), 0);
  const ymax = Math.max(3 * i0, ...crowd.sample.map((s) => s.reduce((m, q) => Math.max(m, q[1]), 0)));

  function restart(ni = i0, h = horizon) {
    setI0(ni);
    setHorizon(h);
    setCrowd(newCrowd(ni));
    setRunning(false);
  }

  return (
    <Figure
      title="A fair game you are certain to lose"
      caption={
        <>
          {commas(PLAYERS)} gamblers each start with ${i0} and play a fair coin game for $1 against a casino that never runs out of money. The fraction ruined
          creeps toward 100% (left: {SHOWN} sample fortunes; right: % ruined on a log time axis, with the exact reflection-principle curve). Yet the average
          fortune of the whole crowd stays at ${i0}: the few survivors hold all of it.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Starting fortune" value={i0} min={1} max={30} step={1} format={(v) => `$${v}`} onChange={(v) => restart(v)} />
            <Segmented
              label="Play for"
              value={horizon}
              onChange={(h) => restart(i0, h)}
              options={[
                { value: 1000, label: "1,000 bets" },
                { value: 10000, label: "10,000 bets" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={5}>
            <Readout label="Bets so far" value={commas(crowd.t)} />
            <Readout label="Ruined" value={pct(crowd.ruined / PLAYERS)} color={RUIN} />
            <Readout label="Avg fortune, all" value={`$${fmt(total / PLAYERS, 2)}`} sub="a martingale" />
            <Readout label="Avg of survivors" value={alive ? `$${fmt(total / alive, 1)}` : "—"} />
            <Readout label="Richest" value={`$${richest}`} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => restart()}>
              Reset
            </Button>
            <div className="flex-1" />
            <Button variant="primary" onClick={() => setRunning(!running)} disabled={crowd.t >= horizon}>
              {running ? "Pause" : crowd.t ? "Resume" : "Start the casino"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[0, Math.max(50, crowd.t)]} y={[0, ymax]} height={280} width={420} xLabel="bets" yLabel="fortune ($)" ariaLabel="Sample fortunes over time">
          {(s) => (
            <>
              <HLine s={s} y={0} color={RUIN} dash="" width={3} />
              <HLine s={s} y={i0} color={C.faint} />
              {crowd.sample.map((q, k) => (
                <Polyline key={k} s={s} points={q} color={q[q.length - 1][1] === 0 ? RUIN : LIVE} width={1.3} opacity={0.65} />
              ))}
            </>
          )}
        </Plot>
        <Plot
          x={[0, Math.log10(horizon)]}
          y={[0, 1]}
          height={280}
          width={420}
          xTicks={[0, 1, 2, 3, 4].filter((v) => v <= Math.log10(horizon))}
          formatX={(v) => ["1", "10", "100", "1k", "10k"][Math.round(v)] ?? ""}
          formatY={(v) => `${Math.round(v * 100)}%`}
          xLabel="bets (log scale)"
          yLabel="ruined"
          ariaLabel="Fraction ruined over time with theory"
        >
          {(s) => (
            <>
              <Polyline s={s} points={theory} color={C.ink} dash="5 4" width={1.75} />
              {crowd.hist.length > 1 && <Polyline s={s} points={crowd.hist} color={RUIN} width={2.5} />}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "Still playing", color: LIVE },
          { label: "Ruined", color: RUIN },
          { label: "Exact P(ruined by t)", color: C.ink, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. The casino edge: timid vs bold play.
// ------------------------------------------------------------------

const STAKES = [1, 2, 5, 10, 25, 50];
const BANK = 50;
const GOAL = 100;

export function CasinoEdge() {
  const [p, setP] = useState(18 / 38);
  const [sim, setSim] = useState<number[] | null>(null);

  const theory = STAKES.map((b) => pWin(BANK / b, GOAL / b, p));
  const bets = STAKES.map((b) => expDuration(BANK / b, GOAL / b, p));

  function simulate() {
    setSim(
      STAKES.map((b) => {
        let w = 0;
        for (let g = 0; g < 2000; g++) if (playFast(BANK / b, GOAL / b, p)[0]) w++;
        return w / 2000;
      }),
    );
  }

  const verdict = isFair(p) ? (
    <>
      <strong>Fair game: the stake doesn&apos;t matter.</strong> Every strategy doubles the money with probability exactly 50/100 = 1/2. Only the length of
      the evening changes.
    </>
  ) : p < 0.5 ? (
    <>
      <strong>Unfavorable game: bet bold.</strong> Each bet is taxed by the edge, so the fewer bets you place, the better. $1 bets give {pct(theory[0], 2)};
      one $50 bet gives {pct(theory[5], 1)}.
    </>
  ) : (
    <>
      <strong>Favorable game: bet small.</strong> Now the edge works for you, and many small bets let the law of large numbers deliver it. $1 bets give{" "}
      {pct(theory[0], 1)}; one all-in bet only {pct(theory[5], 1)}.
    </>
  );

  return (
    <Figure
      title="The casino edge: timid play vs bold play"
      caption={
        <>
          You walk in with ${BANK} and leave at ${GOAL} or broke. Bars show the exact chance of doubling your money for each stake size; dots are 2,000
          simulated evenings per stake. Drag p across 1/2 and watch the best strategy flip.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Win probability per bet p" value={p} min={0.4} max={0.6} step={0.0025} format={(v) => fmt(v, 4)} onChange={(v) => {
                setP(v);
                setSim(null);
              }} />
            <div className="flex flex-wrap items-end gap-2">
              <Segmented
                label="Presets"
                size="sm"
                value={Math.abs(p - 18 / 38) < 1e-6 ? "r" : Math.abs(p - 0.5) < 1e-6 ? "f" : Math.abs(p - 0.51) < 1e-6 ? "c" : "x"}
                onChange={(v) => {
                  if (v === "r") setP(18 / 38);
                  if (v === "f") setP(0.5);
                  if (v === "c") setP(0.51);
                  setSim(null);
                }}
                options={[
                  { value: "r", label: "Roulette red 18/38" },
                  { value: "f", label: "Fair coin" },
                  { value: "c", label: "Card counter 0.51" },
                ]}
              />
            </div>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <div className="flex-1" />
            <Button variant="primary" onClick={simulate}>
              Simulate 2,000 evenings per stake
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{verdict}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Plot
          x={[-0.5, STAKES.length - 0.5]}
          y={[0, 1]}
          height={280}
          xTicks={STAKES.map((_, k) => k)}
          formatX={(v) => `$${STAKES[Math.round(v)] ?? ""}`}
          formatY={(v) => `${Math.round(v * 100)}%`}
          xLabel="stake per bet"
          yLabel="P(double up)"
          ariaLabel="Probability of doubling your money by stake size"
          clip={false}
        >
          {(s) => (
            <>
              <Bars s={s} data={theory.map((v, k) => ({ x0: k - 0.36, x1: k + 0.36, y: v, color: p < 0.5 ? C.orange : C.blue }))} />
              {theory.map((v, k) => (
                <Label key={k} s={s} x={k} y={v} dy={-8} anchor="middle" size={11} weight={700}>
                  {pct(v, v < 0.1 ? 1 : 0)}
                </Label>
              ))}
              {sim?.map((v, k) => <circle key={`s${k}`} className="pi-pop" cx={s.x(k)} cy={s.y(v)} r={5} fill={C.ink} stroke="#fff" strokeWidth={1.5} />)}
            </>
          )}
        </Plot>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-500">
                <th className="py-1 pr-2">Stake</th>
                <th className="py-1 pr-2">P(double)</th>
                <th className="py-1">E[bets]</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {STAKES.map((b, k) => (
                <tr key={b} className="border-t border-zinc-100">
                  <td className="py-1 pr-2">${b}</td>
                  <td className="py-1 pr-2">{pct(theory[k], 2)}</td>
                  <td className="py-1">{fmt(bets[k], 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[12px] leading-relaxed text-zinc-500">
            With stake b the game is the same walk in units of b: start {BANK}/b, target {GOAL}/b.
          </p>
        </div>
      </div>
    </Figure>
  );
}
