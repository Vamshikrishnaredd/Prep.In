"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { useAnimationFrame, useInterval } from "@/components/viz/stepper";
import { Bars, FnPath, Legend, Plot } from "@/components/viz/plot";
import { C, mix } from "@/components/viz/colors";
import { pct } from "@/lib/format";
import { ConvergencePlot, commas, pushHistory } from "./_shared-b";

// ------------------------------------------------------------------
// Geometry of the cabin: columns of 6 seats (3 above the aisle, 3 below).
// ------------------------------------------------------------------

const SEAT_W = 40;
const SEAT_H = 30;
const COL_W = 52;
const LEFT = 70; // space for the door
const AISLE_Y = 136;
const ROW_Y = [26, 62, 98, 174, 210, 246];
const CABIN_H = 280;

function seatPos(s: number): [number, number] {
  const c = Math.floor((s - 1) / 6);
  const r = (s - 1) % 6;
  return [LEFT + c * COL_W + COL_W / 2, ROW_Y[r]];
}

const DOOR: [number, number] = [22, AISLE_Y];

/** Point at fraction t along door → aisle → seat. */
function walkPoint(seat: number, t: number): [number, number] {
  const [sx, sy] = seatPos(seat);
  const l1 = sx - DOOR[0];
  const l2 = Math.abs(sy - AISLE_Y);
  const d = t * (l1 + l2);
  if (d <= l1) return [DOOR[0] + d, AISLE_Y];
  return [sx, AISLE_Y + Math.sign(sy - AISLE_Y) * (d - l1)];
}

const HAPPY = C.aqua;
const SAD = C.red;
const OWN = C.blue;
const CHAOS = C.orange;

type Board = { occ: number[]; boarded: number; chain: { p: number; seat: number; forced: boolean }[] };
const emptyBoard = (n: number): Board => ({ occ: Array.from({ length: n + 1 }, () => 0), boarded: 0, chain: [] });

type Walk = { p: number; seat: number; t: number; dur: number };

export function BoardingPlay() {
  const [n, setN] = useState(12);
  const [mode, setMode] = useState<"random" | "you">("random");
  const [board, setBoard] = useState<Board>(() => emptyBoard(12));
  const [walk, setWalk] = useState<Walk | null>(null);
  const [playing, setPlaying] = useState(false);
  const [stopAt, setStopAt] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const [msg, setMsg] = useState<ReactNode>(null);

  const next = board.boarded + 1;
  const done = board.boarded >= n;
  const nextNeedsChoice = !done && (next === 1 || board.occ[next] !== 0);
  const freeSeats: number[] = [];
  for (let s = 1; s <= n; s++) if (board.occ[s] === 0) freeSeats.push(s);
  const forcedLast = next === n && nextNeedsChoice;
  const waitingForYou = mode === "you" && !walk && nextNeedsChoice && !forcedLast;

  function startWalk(p: number, seat: number) {
    const [sx, sy] = seatPos(seat);
    const dist = sx - DOOR[0] + Math.abs(sy - AISLE_Y);
    setWalk({ p, seat, t: 0, dur: 0.3 + dist / 650 });
    const own = seat === p;
    if (p === 1)
      setMsg(
        <>
          Passenger 1 has lost their boarding pass and sits in seat <strong>{seat}</strong>
          {seat === 1 ? " — their own, by luck. Nobody will be disturbed." : "."}
        </>,
      );
    else if (own) setMsg(<>Passenger {p} finds seat {p} free and sits down.</>);
    else if (p === n)
      setMsg(
        <>
          The last passenger finds seat {n} taken. Only one seat is left: seat <strong>{seat}</strong>.
        </>,
      );
    else
      setMsg(
        <>
          Passenger {p} finds seat {p} taken! {mode === "you" ? "You send them to" : "They pick a random free seat:"} seat <strong>{seat}</strong>
          {seat === 1 ? ", which ends the chaos." : seat === n ? ", which dooms the last passenger." : ", which passes the problem on."}
        </>,
      );
  }

  function beginNext(b: Board) {
    const p = b.boarded + 1;
    if (p > n) return;
    const needs = p === 1 || b.occ[p] !== 0;
    if (!needs) return startWalk(p, p);
    const free: number[] = [];
    for (let s = 1; s <= n; s++) if (b.occ[s] === 0) free.push(s);
    if (free.length === 1) return startWalk(p, free[0]);
    if (mode === "you") return;
    startWalk(p, free[Math.floor(Math.random() * free.length)]);
  }

  function commit(w: Walk) {
    const occ = board.occ.slice();
    occ[w.seat] = w.p;
    const chaotic = w.p === 1 || w.seat !== w.p;
    const nb: Board = {
      occ,
      boarded: board.boarded + 1,
      chain: chaotic ? [...board.chain, { p: w.p, seat: w.seat, forced: w.p === n && w.seat !== n }] : board.chain,
    };
    setBoard(nb);
    setWalk(null);
    if (nb.boarded >= n) {
      setPlaying(false);
      const happy = occ[n] === n;
      setMsg(
        happy ? (
          <>
            <strong>Happy landing.</strong> The last passenger gets seat {n}. Notice which seat stayed free until the end: seat 1 or seat {n}, never anything
            else.
          </>
        ) : (
          <>
            <strong>Bad luck.</strong> Seat {n} was taken, so the last passenger gets seat 1, the lost passenger&apos;s seat. The last free seat is always
            seat 1 or seat {n}.
          </>
        ),
      );
    } else if (stopAt !== null && nb.boarded >= stopAt) {
      setPlaying(false);
      setStopAt(null);
    }
  }

  const animating = walk !== null || (playing && !done && !waitingForYou);
  useAnimationFrame(animating, (dt) => {
    if (walk) {
      const t = walk.t + (dt * speed) / walk.dur;
      if (t >= 1) commit(walk);
      else setWalk({ ...walk, t });
    } else if (playing) beginNext(board);
  });

  function reset(nn = n, m = mode) {
    setN(nn);
    setMode(m);
    setBoard(emptyBoard(nn));
    setWalk(null);
    setPlaying(false);
    setStopAt(null);
    setMsg(null);
  }

  function chooseSeat(s: number) {
    if (!waitingForYou || board.occ[s] !== 0) return;
    startWalk(next, s);
    setPlaying(true);
  }

  function finishNow() {
    // Seat everyone instantly (random choices), keeping the chain.
    const occ = board.occ.slice();
    const chain = board.chain.slice();
    for (let p = board.boarded + 1; p <= n; p++) {
      let seat = p;
      if (p === 1 || occ[p] !== 0) {
        const free: number[] = [];
        for (let s = 1; s <= n; s++) if (occ[s] === 0) free.push(s);
        seat = free[Math.floor(Math.random() * free.length)];
        chain.push({ p, seat, forced: free.length === 1 });
      }
      occ[seat] = p;
    }
    setWalk(null);
    setBoard({ occ, boarded: n, chain });
    setPlaying(false);
    setMsg(
      occ[n] === n ? (
        <>
          <strong>Happy landing.</strong> Everyone is seated and the last passenger got seat {n}.
        </>
      ) : (
        <>
          <strong>Bad luck.</strong> The last passenger ended up in seat 1.
        </>
      ),
    );
  }

  const walker: [number, number, string] | null = walk
    ? [...walkPoint(walk.seat, walk.t), walk.p === n ? (walk.seat === n ? HAPPY : SAD) : walk.seat === walk.p ? OWN : CHAOS]
    : null;
  const cols = Math.ceil(n / 6);
  const W = LEFT + cols * COL_W + 26;
  const displaced = board.chain.filter((c) => c.p !== 1).length;
  const intro =
    mode === "random" ? (
      <>
        Passenger 1 has lost their boarding pass and sits in a random seat. Everyone after takes their own seat if it&apos;s free, otherwise a random free
        seat. Press Play, or step one passenger at a time.
      </>
    ) : (
      <>
        <strong>You are the chaos.</strong> Choose a seat for passenger 1, and for everyone who later finds their seat taken. Try to find out which choices
        actually decide the last passenger&apos;s fate.
      </>
    );
  const prompt = waitingForYou ? (
    <>
      {next === 1 ? "Choose a seat for passenger 1." : `Passenger ${next} finds seat ${next} taken. Choose a free seat for them.`} Seat 1 ends the chaos for
      good, seat {n} dooms the last passenger, any other seat just hands the problem to that seat&apos;s owner.
    </>
  ) : null;

  return (
    <Figure
      title="Board the plane"
      caption={
        <>
          Orange passengers are in someone else&apos;s seat. Watch the chain: every random chooser either picks seat 1 (chaos over), seat {n} (last passenger
          loses) or some other seat (its owner becomes the next random chooser). In &quot;You choose&quot; mode, try to postpone the decision: you can&apos;t
          avoid it forever.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Passengers n" value={n} min={3} max={60} step={1} onChange={(v) => reset(v)} />
            <div className="flex flex-wrap items-end gap-4">
              <Segmented
                label="Random choices"
                value={mode}
                onChange={(m) => reset(n, m)}
                options={[
                  { value: "random", label: "Random" },
                  { value: "you", label: "You choose" },
                ]}
              />
              <Segmented
                label="Speed"
                value={speed}
                onChange={setSpeed}
                size="sm"
                options={[
                  { value: 1, label: "1×" },
                  { value: 3, label: "3×" },
                  { value: 8, label: "8×" },
                ]}
              />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Boarded" value={`${board.boarded} / ${n}`} />
            <Readout label="Displaced so far" value={displaced} color={CHAOS} />
            <Readout label="Free seats" value={freeSeats.length} />
            <Readout
              label="Last passenger"
              value={done ? (board.occ[n] === n ? "own seat" : "seat 1") : "—"}
              color={done ? (board.occ[n] === n ? HAPPY : SAD) : undefined}
            />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => reset()}>
              New flight
            </Button>
            <div className="flex-1" />
            {mode === "random" && (
              <Button onClick={finishNow} disabled={done}>
                Skip to the end
              </Button>
            )}
            <Button
              onClick={() => {
                setStopAt(board.boarded + 1);
                setPlaying(true);
              }}
              disabled={done || walk !== null || waitingForYou}
            >
              Next passenger
            </Button>
            <Button variant="primary" onClick={() => setPlaying(!playing)} disabled={done}>
              {playing ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{prompt ?? msg ?? intro}</Narration>
      <div className="mt-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${CABIN_H}`}
          className="mx-auto block h-auto w-full select-none"
          style={{ maxWidth: `${Math.max(360, W * 1.15)}px` }}
          role="img"
          aria-label={`Airplane cabin with ${n} seats`}
        >
          <rect x={LEFT - 14} y={4} width={W - LEFT + 4} height={CABIN_H - 8} rx={26} fill={C.panel} stroke="#d4d4d8" />
          <rect x={LEFT - 10} y={AISLE_Y - 14} width={W - LEFT - 4} height={28} fill="#ffffff" />
          <text x={W - 14} y={AISLE_Y + 4} textAnchor="end" fontSize={10} fill={C.faint}>
            aisle
          </text>
          <rect x={4} y={AISLE_Y - 18} width={LEFT - 22} height={36} rx={6} fill="#ffffff" stroke="#d4d4d8" />
          <text x={(LEFT - 14) / 2} y={AISLE_Y + 33} textAnchor="middle" fontSize={10} fill={C.muted}>
            door
          </text>
          {Array.from({ length: n }, (_, i) => i + 1).map((s) => {
            const [x, y] = seatPos(s);
            const occupant = board.occ[s];
            const free = occupant === 0;
            const special = s === 1 ? HAPPY : s === n ? SAD : null;
            const clickable = waitingForYou && free;
            return (
              <g key={s} onClick={() => chooseSeat(s)} style={{ cursor: clickable ? "pointer" : "default" }}>
                <rect
                  x={x - SEAT_W / 2}
                  y={y - SEAT_H / 2}
                  width={SEAT_W}
                  height={SEAT_H}
                  rx={8}
                  fill={clickable ? (special ? mix(special, "#ffffff", 0.75) : "#eef2ff") : "#ffffff"}
                  stroke={special ?? "#d4d4d8"}
                  strokeWidth={special ? 2.25 : 1.25}
                  strokeDasharray={special ? undefined : clickable ? "4 3" : undefined}
                />
                {free && (
                  <text x={x} y={y + 4} textAnchor="middle" fontSize={11.5} fontWeight={600} fill={special ?? C.faint}>
                    {s}
                  </text>
                )}
              </g>
            );
          })}
          {Array.from({ length: n }, (_, i) => i + 1).map((s) => {
            const p = board.occ[s];
            if (!p) return null;
            const [x, y] = seatPos(s);
            const color = p === n ? (s === n ? HAPPY : SAD) : s === p ? OWN : CHAOS;
            return (
              <g key={`p${s}`}>
                <circle cx={x} cy={y} r={12} fill={color} stroke="#ffffff" strokeWidth={2} />
                <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#ffffff">
                  {p}
                </text>
                {s !== p && (
                  <text x={x + SEAT_W / 2 - 2} y={y - SEAT_H / 2 + 9} textAnchor="end" fontSize={8.5} fill={C.muted}>
                    {s}
                  </text>
                )}
              </g>
            );
          })}
          {walk && walker && (
            <g>
              <circle cx={walker[0]} cy={walker[1]} r={13} fill={walker[2]} stroke={C.ink} strokeWidth={1.5} />
              <text x={walker[0]} y={walker[1] + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#ffffff">
                {walk.p}
              </text>
            </g>
          )}
          {!walk && !done && (
            <g className="pi-pop" key={`next${next}`}>
              <circle cx={DOOR[0] + 8} cy={AISLE_Y} r={12} fill={nextNeedsChoice ? CHAOS : "#a1a1aa"} stroke="#ffffff" strokeWidth={2} />
              <text x={DOOR[0] + 8} y={AISLE_Y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#ffffff">
                {next}
              </text>
            </g>
          )}
        </svg>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "In own seat", color: OWN, shape: "dot" },
          { label: "In someone else's seat", color: CHAOS, shape: "dot" },
          { label: "Seat 1: ends the chaos", color: HAPPY, shape: "box" },
          { label: `Seat ${n}: the last passenger's`, color: SAD, shape: "box" },
        ]}
      />
      {board.chain.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[12.5px]">
          <span className="font-medium text-zinc-500">Chain of random choices:</span>
          {board.chain.map((c, i) => (
            <span key={i} className="pi-pop inline-flex items-center gap-1">
              {i > 0 && <span className="text-zinc-400">→</span>}
              <span
                className="rounded-md px-1.5 py-0.5 font-mono text-zinc-900 ring-1 ring-zinc-200"
                style={{ background: c.seat === 1 ? mix(HAPPY, "#ffffff", 0.8) : c.seat === n ? mix(SAD, "#ffffff", 0.8) : "#ffffff" }}
              >
                P{c.p} → seat {c.seat}
                {c.forced ? " (forced)" : ""}
              </span>
            </span>
          ))}
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Run thousands of flights.
// ------------------------------------------------------------------

/** One flight, simulated only along the chain of random choosers. */
function flight(n: number, disp: number[]): boolean {
  let lo = 2; // free seats are {1} ∪ {lo..n}
  for (;;) {
    const m = n - lo + 2;
    const r = Math.floor(Math.random() * m);
    if (r === 0) return true; // seat 1: everyone else sits correctly
    const s = lo + r - 1;
    disp[s]++; // passenger s will find their seat taken
    if (s === n) return false;
    lo = s + 1;
  }
}

type SimState = { flights: number; happy: number; disp: number[]; history: [number, number][] };
const emptySim = (n: number): SimState => ({ flights: 0, happy: 0, disp: Array.from({ length: n + 1 }, () => 0), history: [] });

export function FlightSimulator() {
  const [n, setN] = useState(100);
  const [sim, setSim] = useState<SimState>(() => emptySim(100));
  const [todo, setTodo] = useState(0);

  function run(count: number, s: SimState) {
    const disp = s.disp.slice();
    let happy = s.happy;
    for (let i = 0; i < count; i++) if (flight(n, disp)) happy++;
    const flights = s.flights + count;
    return { flights, happy, disp, history: pushHistory(s.history, flights, happy / flights) };
  }

  useInterval(todo > 0, 30, () => {
    const batch = Math.min(todo, Math.max(1, Math.round(sim.flights * 0.07)));
    setSim(run(batch, sim));
    setTodo(todo - batch);
  });

  const est = sim.flights ? sim.happy / sim.flights : NaN;
  const sad = sim.flights - sim.happy;
  const maxBar = Math.max(1, sim.happy, sad);
  const bars = useMemo(
    () =>
      sim.flights
        ? Array.from({ length: n - 1 }, (_, i) => {
            const k = i + 2;
            return { x0: k - 0.5, x1: k + 0.5, y: sim.disp[k] / sim.flights, color: k === n ? SAD : CHAOS };
          })
        : [],
    [sim, n],
  );

  return (
    <Figure
      title="Run 10,000 flights"
      caption={
        <>
          Slide n anywhere from 2 to 200: the success rate always heads to 50%. The middle chart shows <em>which</em> seat was left for the last passenger:
          only ever seat 1 or seat n. The bottom chart shows how often passenger k is displaced: almost never early on, then a sharp rise to exactly 1/2 at
          the end, matching <span className="font-mono">1/(n − k + 2)</span>.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="Passengers n"
              value={n}
              min={2}
              max={200}
              step={1}
              onChange={(v) => {
                setN(v);
                setSim(emptySim(v));
                setTodo(0);
              }}
            />
            <Readouts cols={3}>
              <Readout label="Flights" value={commas(sim.flights)} />
              <Readout label="Last gets own seat" value={sim.flights ? pct(est) : "—"} color={HAPPY} />
              <Readout label="Theory" value="50.0%" />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setSim(emptySim(n));
                setTodo(0);
              }}
            >
              Reset
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setSim(run(1, sim))} disabled={todo > 0}>
              Run 1
            </Button>
            <Button onClick={() => setTodo(todo + 100)}>Run 100</Button>
            <Button variant="primary" onClick={() => setTodo(todo + 10000)}>
              Run 10,000
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">Share of flights where the last passenger gets their seat</div>
          <ConvergencePlot history={sim.history} theory={0.5} y={[0, 1]} theoryLabel="exactly 1/2" maxTrials={Math.max(10000, sim.flights)} color={HAPPY} />
        </div>
        <div>
          <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">The last free seat was…</div>
          <div className="space-y-2.5">
            {[
              { label: "seat 1", v: sim.happy, color: HAPPY, note: "last passenger happy" },
              { label: `seat ${n}`, v: sad, color: SAD, note: "last passenger loses" },
              { label: "any other seat", v: 0, color: C.faint, note: "never happens" },
            ].map((r) => (
              <div key={r.label}>
                <div className="flex items-baseline justify-between text-[12.5px]">
                  <span className="font-medium text-zinc-800">{r.label}</span>
                  <span className="font-mono text-zinc-600">
                    {commas(r.v)} <span className="text-zinc-400">· {r.note}</span>
                  </span>
                </div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${(r.v / maxBar) * 100}%`, background: r.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-5">
        <div className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-zinc-500">How often is passenger k displaced?</div>
        <Plot x={[1.5, n + 0.5]} y={[0, 0.56]} height={220} xLabel="passenger k" yLabel="P(seat taken)" ariaLabel="Displacement frequency per passenger">
          {(s) => (
            <>
              <Bars s={s} data={bars} gap={n > 80 ? 0.4 : 1.5} opacity={0.85} />
              <FnPath s={s} f={(x) => 1 / (n - x + 2)} from={2} to={n} color={C.ink} dash="5 4" width={1.75} />
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: "Simulated", color: CHAOS, shape: "box" },
            { label: "Last passenger", color: SAD, shape: "box" },
            { label: "Theory 1/(n − k + 2)", color: C.ink, dash: true },
          ]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Exact enumeration: every way the boarding can go, for small n.
// ------------------------------------------------------------------

type Frac = [number, number];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const fr = (a: number, b: number): Frac => {
  const g = gcd(a, b);
  return [a / g, b / g];
};
const fmul = (a: Frac, b: Frac) => fr(a[0] * b[0], a[1] * b[1]);
const fadd = (a: Frac, b: Frac) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const ftxt = (f: Frac) => (f[1] === 1 ? String(f[0]) : `${f[0]}/${f[1]}`);

type TNode = {
  id: string;
  /** passenger making a random choice (internal) */
  chooser: number;
  seat: number; // seat chosen on the edge into this node (0 for root)
  depth: number;
  prob: Frac;
  edge: Frac;
  leaf: null | "happy" | "sad";
  children: TNode[];
  y: number;
  parent: string | null;
  /** id of the mirror leaf (seat 1 ↔ seat n swapped at the last choice) */
  twin?: string;
};

function buildTree(n: number) {
  const nodes: TNode[] = [];
  let leafCount = 0;
  function rec(chooser: number, lo: number, depth: number, prob: Frac, seat: number, edge: Frac, id: string, parent: string | null): TNode {
    const node: TNode = { id, chooser, seat, depth, prob, edge, leaf: null, children: [], y: 0, parent };
    nodes.push(node);
    const m = n - lo + 2;
    const choices = [1, ...Array.from({ length: n - lo + 1 }, (_, i) => lo + i)];
    for (const s of choices) {
      const e = fr(1, m);
      const p = fmul(prob, e);
      const cid = `${id}.${s}`;
      if (s === 1 || s === n) {
        const leaf: TNode = { id: cid, chooser: 0, seat: s, depth: depth + 1, prob: p, edge: e, leaf: s === 1 ? "happy" : "sad", children: [], y: leafCount++, parent: id };
        leaf.twin = `${id}.${s === 1 ? n : 1}`;
        nodes.push(leaf);
        node.children.push(leaf);
      } else node.children.push(rec(s, s + 1, depth + 1, p, s, e, cid, id));
    }
    node.y = node.children.reduce((a, c) => a + c.y, 0) / node.children.length;
    return node;
  }
  const root = rec(1, 2, 0, [1, 1], 0, [1, 1], "r", null);
  return { root, nodes, leaves: leafCount };
}

export function ProbabilityTree() {
  const [n, setN] = useState(4);
  const [sel, setSel] = useState<string | null>(null);
  const tree = useMemo(() => buildTree(n), [n]);
  const byId = useMemo(() => new Map(tree.nodes.map((t) => [t.id, t])), [tree]);
  const maxDepth = Math.max(...tree.nodes.map((t) => t.depth));
  const leafGap = n >= 6 ? 19 : n === 5 ? 24 : 30;
  const H = tree.leaves * leafGap + 24;
  const colW = (640 - 150) / Math.max(1, maxDepth);
  const X = (d: number) => 34 + d * colW;
  const Y = (y: number) => 18 + y * leafGap;

  const leaves = tree.nodes.filter((t) => t.leaf);
  let happy: Frac = [0, 1];
  let sad: Frac = [0, 1];
  for (const l of leaves) {
    if (l.leaf === "happy") happy = fadd(happy, l.prob);
    else sad = fadd(sad, l.prob);
  }

  // Path of the selected leaf (and its twin).
  const onPath = new Set<string>();
  const selLeaf = sel ? byId.get(sel) : undefined;
  const twin = selLeaf?.twin ? byId.get(selLeaf.twin) : undefined;
  for (const start of [selLeaf, twin]) {
    let cur = start;
    while (cur) {
      onPath.add(cur.id);
      cur = cur.parent ? byId.get(cur.parent) : undefined;
    }
  }

  let story: ReactNode = (
    <>
      Every root-to-leaf path is one way the boarding can unfold, labeled with the probability of each random choice. Click a leaf to read its story and
      see its mirror twin.
    </>
  );
  if (selLeaf) {
    const path: TNode[] = [];
    let cur: TNode | undefined = selLeaf;
    while (cur && cur.parent) {
      path.unshift(cur);
      cur = byId.get(cur.parent);
    }
    const parts = path.map((t) => {
      const parent = byId.get(t.parent ?? "");
      return `P${parent?.chooser} → seat ${t.seat} (${ftxt(t.edge)})`;
    });
    story = (
      <>
        {parts.join(", then ")}. Probability {path.map((t) => ftxt(t.edge)).join(" × ")} = <strong>{ftxt(selLeaf.prob)}</strong>.{" "}
        {selLeaf.leaf === "happy" ? "Seat 1 was taken first, so the last passenger gets their seat." : `Seat ${n} was taken first, so the last passenger loses.`}{" "}
        Its twin (same choices, but seat {selLeaf.leaf === "happy" ? n : 1} at the end) has exactly the same probability.
      </>
    );
  }

  return (
    <Figure
      title="Every possible flight, exactly"
      caption={
        <>
          The tree lists every chain of random choices for small n. Green leaves (seat 1 chosen) and red leaves (seat n chosen) come in mirror pairs with
          identical probabilities, so each color sums to exactly 1/2. That pairing is the whole proof.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Passengers n"
              value={n}
              onChange={(v) => {
                setN(v);
                setSel(null);
              }}
              options={[3, 4, 5, 6].map((v) => ({ value: v, label: String(v) }))}
            />
            <Readouts cols={3}>
              <Readout label="Leaves" value={tree.leaves} sub={`2^${n - 1}`} />
              <Readout label="P(last happy)" value={ftxt(happy)} color={HAPPY} />
              <Readout label="P(last loses)" value={ftxt(sad)} color={SAD} />
            </Readouts>
          </div>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 overflow-x-auto">
        <svg viewBox={`0 0 640 ${H}`} className="block h-auto w-full min-w-[520px] select-none" role="img" aria-label={`Probability tree for ${n} passengers`}>
          {tree.nodes
            .filter((t) => t.parent)
            .map((t) => {
              const p = byId.get(t.parent ?? "");
              if (!p) return null;
              const hot = onPath.has(t.id);
              const x1 = X(p.depth);
              const y1 = Y(p.y);
              const x2 = X(t.depth);
              const y2 = Y(t.y);
              return (
                <g key={`e${t.id}`}>
                  <path
                    d={`M${x1},${y1}C${(x1 + x2) / 2},${y1} ${(x1 + x2) / 2},${y2} ${x2},${y2}`}
                    fill="none"
                    stroke={hot ? C.ink : "#d4d4d8"}
                    strokeWidth={hot ? 2.2 : 1.2}
                  />
                  <text x={x2 - 6} y={y2 - 4} textAnchor="end" fontSize={9.5} fill={hot ? C.ink : C.muted}>
                    {`s${t.seat} · ${ftxt(t.edge)}`}
                  </text>
                </g>
              );
            })}
          {tree.nodes.map((t) =>
            t.leaf ? (
              <g key={t.id} onClick={() => setSel(sel === t.id ? null : t.id)} style={{ cursor: "pointer" }}>
                <rect
                  x={X(t.depth) + 2}
                  y={Y(t.y) - 9}
                  width={74}
                  height={18}
                  rx={9}
                  fill={mix(t.leaf === "happy" ? HAPPY : SAD, "#ffffff", onPath.has(t.id) ? 0.1 : 0.78)}
                  stroke={t.leaf === "happy" ? HAPPY : SAD}
                  strokeWidth={onPath.has(t.id) ? 2 : 1}
                />
                <text x={X(t.depth) + 39} y={Y(t.y) + 3.5} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={onPath.has(t.id) ? "#ffffff" : C.ink}>
                  {t.leaf === "happy" ? "✓" : "✗"} {ftxt(t.prob)}
                </text>
              </g>
            ) : (
              <g key={t.id}>
                <circle cx={X(t.depth)} cy={Y(t.y)} r={12} fill={t.chooser === 1 ? CHAOS : mix(CHAOS, "#ffffff", 0.3)} stroke="#ffffff" strokeWidth={2} />
                <text x={X(t.depth)} y={Y(t.y) + 3.5} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#ffffff">
                  P{t.chooser}
                </text>
              </g>
            ),
          )}
        </svg>
      </div>
      <div className="mt-3 flex h-7 overflow-hidden rounded-lg text-[12px] font-semibold text-white">
        <div className="flex items-center justify-center" style={{ width: `${(happy[0] / happy[1]) * 100}%`, background: HAPPY }}>
          ✓ seat 1 first: {ftxt(happy)}
        </div>
        <div className="flex items-center justify-center" style={{ width: `${(sad[0] / sad[1]) * 100}%`, background: SAD }}>
          ✗ seat {n} first: {ftxt(sad)}
        </div>
      </div>
      <p className="mt-2 text-[12.5px] text-zinc-500">
        Node P<em>k</em> = passenger k choosing at random; edge label s<em>j</em> · p = takes seat j with probability p. Leaf numbers are path probabilities.
      </p>
    </Figure>
  );
}
