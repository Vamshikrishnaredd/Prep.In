"use client";

import { useMemo, useState } from "react";
import { Bars, Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed } from "@/lib/rng";
import { human, RunButtons } from "./_shared-a";

const DAYS = 365;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_START = MONTH_LEN.map((_, i) => MONTH_LEN.slice(0, i).reduce((a, b) => a + b, 0));

function dayToMD(d: number): [number, number] {
  let m = 0;
  while (m < 11 && d >= MONTH_START[m + 1]) m++;
  return [m, d - MONTH_START[m]];
}
const dayName = (d: number) => {
  const [m, dd] = dayToMD(d);
  return `${MONTHS[m]} ${dd + 1}`;
};

/** P(no shared birthday among n people), N days. */
function pNoMatch(n: number, N = DAYS): number {
  let p = 1;
  for (let k = 0; k < n; k++) p *= (N - k) / N;
  return p;
}
const pMatch = (n: number) => 1 - pNoMatch(n);
/** P(first repeat happens exactly at person n). */
const pFirstAt = (n: number) => (n < 2 ? 0 : pNoMatch(n - 1) * ((n - 1) / DAYS));

/** Index (1-based) of the first person whose birthday repeats an earlier one, or Infinity. */
function firstRepeat(days: readonly number[]): number {
  const seen = new Uint8Array(DAYS);
  for (let i = 0; i < days.length; i++) {
    if (seen[days[i]]) return i + 1;
    seen[days[i]] = 1;
  }
  return Infinity;
}

// ------------------------------------------------------------------
// 1. Fill a room, one person at a time, on a calendar heatmap
// ------------------------------------------------------------------

const MAX_PEOPLE = 100;
const HIST_MAX = 80;

function roomDays(seed: number): number[] {
  const rng = mulberry32(seed);
  return Array.from({ length: MAX_PEOPLE }, () => Math.floor(rng() * DAYS));
}

export function BirthdayRoom() {
  const [seed, setSeed] = useState(2024);
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [stopAtMatch, setStopAtMatch] = useState(true);
  const [rooms, setRooms] = useState<number[]>([]);

  const days = useMemo(() => roomDays(seed), [seed]);
  const present = days.slice(0, count);
  const first = firstRepeat(present);
  const matched = Number.isFinite(first);
  const firstFull = useMemo(() => firstRepeat(days), [days]);

  const counts = new Array<number>(DAYS).fill(0);
  for (const d of present) counts[d]++;
  const dupDays = counts.filter((c) => c >= 2).length;
  const lastDay = count > 0 ? days[count - 1] : -1;

  function add() {
    if (count >= MAX_PEOPLE) {
      setPlaying(false);
      return;
    }
    const next = count + 1;
    setCount(next);
    if (next === firstFull) {
      setRooms([...rooms, next].slice(-5000));
      if (stopAtMatch) setPlaying(false);
    }
  }
  useInterval(playing, 320, add);

  function newRoom() {
    setSeed(newSeed());
    setCount(0);
    setPlaying(false);
  }

  function fastRooms(n: number) {
    const out: number[] = [];
    const seen = new Uint8Array(DAYS);
    for (let r = 0; r < n; r++) {
      seen.fill(0);
      let k = 0;
      for (;;) {
        k++;
        const d = Math.floor(Math.random() * DAYS);
        if (seen[d]) break;
        seen[d] = 1;
      }
      out.push(k);
    }
    setRooms([...rooms, ...out].slice(-20000));
  }

  const sorted = rooms.slice().sort((a, b) => a - b);
  const median = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
  const meanK = rooms.length ? rooms.reduce((a, b) => a + b, 0) / rooms.length : null;
  const hist = new Array<number>(HIST_MAX).fill(0);
  for (const k of rooms) if (k <= HIST_MAX) hist[k - 1]++;
  const ymax = Math.max(0.035, ...hist.map((c) => (rooms.length ? c / rooms.length : 0))) * 1.12;

  const narration =
    count === 0
      ? "The room is empty. Guess how many people it takes. Then press Play or Add person."
      : matched && count >= first
        ? `Match! Person ${first} shares a birthday (${dayName(days[first - 1])}) with someone already in the room. Only ${first} people, but they make ${((first * (first - 1)) / 2).toLocaleString("en-US")} pairs, and each pair was a chance.`
        : `Person ${count} was born on ${dayName(lastDay)}. No match yet among ${((count * (count - 1)) / 2).toLocaleString("en-US")} pairs. The chance of a match by now is ${(pMatch(count) * 100).toFixed(1)}%.`;

  const CW = 20;
  const CH = 20;
  const LX = 34;
  const TY = 16;

  return (
    <Figure
      title="Fill the room: birthdays on a calendar"
      caption={
        <>
          Each person lights up one day. A blinking red day means two or more people share it. Fill many rooms: the bars show how many people each room
          needed for its first match. The black line is the exact maths. Half of rooms need 23 people or fewer (the median). The average is about 24.6.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={() => setPlaying(!playing)} disabled={count >= MAX_PEOPLE || (stopAtMatch && matched)}>
              {playing ? "Pause" : "Play"}
            </Button>
            <Button onClick={add} disabled={count >= MAX_PEOPLE || playing}>
              Add person
            </Button>
            <Button onClick={newRoom}>New room</Button>
            <div className="flex-1" />
            <Toggle label="Stop at first match" checked={stopAtMatch} onChange={setStopAtMatch} />
          </div>
          <Readouts cols={4}>
            <Readout label="People" value={count} />
            <Readout label="Pairs" value={((count * (count - 1)) / 2).toLocaleString("en-US")} />
            <Readout label="Shared days" value={dupDays} color={dupDays ? C.red : undefined} />
            <Readout label="Chance of a match" value={`${(pMatch(count) * 100).toFixed(1)}%`} />
          </Readouts>
          <RunButtons
            counts={[100, 1000, 10000]}
            onRun={fastRooms}
            onReset={() => setRooms([])}
            verb="Fill"
            noun={(n) => (n === 1 ? "room" : "rooms")}
          />
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-3 overflow-x-auto">
        <svg viewBox={`0 0 ${LX + 31 * CW + 4} ${TY + 12 * CH + 4}`} className="block h-auto w-full min-w-[30rem]" role="img" aria-label="Calendar showing the birthdays of the people in the room">
          {[1, 5, 10, 15, 20, 25, 30].map((d) => (
            <text key={d} x={LX + (d - 1) * CW + CW / 2} y={11} textAnchor="middle" fontSize={9} fill={C.muted}>
              {d}
            </text>
          ))}
          {MONTHS.map((m, mi) => (
            <text key={m} x={LX - 6} y={TY + mi * CH + CH / 2 + 3.5} textAnchor="end" fontSize={10} fill={C.text} fontWeight={500}>
              {m}
            </text>
          ))}
          {Array.from({ length: DAYS }, (_, d) => {
            const [m, dd] = dayToMD(d);
            const c = counts[d];
            const x = LX + dd * CW;
            const y = TY + m * CH;
            const isLast = d === lastDay;
            return (
              <g key={d}>
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={CW - 2}
                  height={CH - 2}
                  rx={4}
                  fill={c === 0 ? C.panel : c === 1 ? C.blue : C.red}
                  fillOpacity={c === 0 ? 1 : c === 1 ? 0.8 : 1}
                  stroke={isLast ? C.ink : c === 0 ? C.grid : "none"}
                  strokeWidth={isLast ? 2 : 1}
                  style={{ transition: "fill 250ms" }}
                >
                  <title>{`${dayName(d)}: ${c} ${c === 1 ? "person" : "people"}`}</title>
                </rect>
                {c >= 2 && (
                  <>
                    <text x={x + CW / 2} y={y + CH / 2 + 3.5} textAnchor="middle" fontSize={10} fontWeight={700} fill="#fff">
                      {c}
                    </text>
                    <rect x={x - 1} y={y - 1} width={CW + 2} height={CH + 2} rx={5} fill="none" stroke={C.red} strokeWidth={2}>
                      <animate attributeName="stroke-opacity" values="1;0.1;1" dur="1.1s" repeatCount="indefinite" />
                    </rect>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-4">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-[12px]">
          <span className="font-semibold uppercase tracking-wide text-zinc-500">People in the room at the first match</span>
          <span className="text-zinc-600">
            {rooms.length.toLocaleString("en-US")} rooms · median {median ?? "—"} · average {meanK === null ? "—" : meanK.toFixed(1)}
          </span>
        </div>
        <Plot
          x={[0.5, HIST_MAX + 0.5]}
          y={[0, ymax]}
          height={210}
          xTicks={[1, 10, 20, 23, 30, 40, 50, 60, 70, 80]}
          formatY={(v) => `${(v * 100).toFixed(0)}%`}
          xLabel="people at the first match"
          ariaLabel="Bar chart of the number of people needed for the first shared birthday"
        >
          {(s) => (
            <>
              <Bars s={s} data={hist.map((c, i) => ({ x0: i + 0.5, x1: i + 1.5, y: rooms.length ? c / rooms.length : 0 }))} color={C.blue} opacity={0.6} gap={1} />
              <Polyline s={s} points={Array.from({ length: HIST_MAX }, (_, i) => [i + 1, pFirstAt(i + 1)] as const)} color={C.ink} width={2} />
              <VLine s={s} x={23} color={C.orange} dash="5 4" width={1.75} />
              <Label s={s} x={23} y={ymax * 0.92} dx={5} color={C.orange} size={11} weight={700}>
                median 23
              </Label>
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: "Your rooms", color: C.blue, shape: "box" },
            { label: "Exact: all differ before person n, and person n matches", color: C.ink },
          ]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The curve: drag n
// ------------------------------------------------------------------

export function MatchCurve() {
  const [n, setN] = useState(23);
  const p = pMatch(n);
  const pYou = 1 - (364 / 365) ** (n - 1);
  const pairs = (n * (n - 1)) / 2;

  return (
    <Figure
      title="Chance of a shared birthday as the group grows"
      caption={
        <>
          Drag the dot along the curve. The solid line is the exact chance. The dotted line is the shortcut 1 − e^(−n(n−1)/730), almost on top of it. The
          dashed line asks another question: does someone share <em>my</em> birthday? It rises slowly, because only the n − 1 pairs with you count.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="Any two share" value={`${(p * 100).toFixed(p > 0.999 ? 3 : 1)}%`} color={C.blue} />
            <Readout label="Someone shares yours" value={`${(pYou * 100).toFixed(1)}%`} color={C.orange} />
            <Readout label="Pairs" value={pairs.toLocaleString("en-US")} />
            <Readout label="Matching pairs, on average" value={(pairs / 365).toFixed(2)} sub="pairs / 365" />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            {[10, 23, 41, 57, 70].map((v) => (
              <Button key={v} size="sm" onClick={() => setN(v)} variant={v === n ? "primary" : "secondary"}>
                n = {v}
              </Button>
            ))}
          </div>
        </div>
      }
    >
      <Plot x={[0, 100]} y={[0, 1]} height={330} xLabel="people in the room, n" yLabel="chance" formatY={(v) => `${(v * 100).toFixed(0)}%`} ariaLabel="Chance of a shared birthday against group size" clip={false}>
        {(s) => (
          <>
            <HLine s={s} y={0.5} color={C.faint} />
            <FnPath s={s} f={(x) => 1 - (364 / 365) ** Math.max(0, x - 1)} color={C.orange} dash="7 5" width={2} />
            <FnPath s={s} f={(x) => -Math.expm1(-(x * (x - 1)) / 730)} color={C.aqua} dash="2 4" width={2.5} />
            <Polyline s={s} points={Array.from({ length: 101 }, (_, i) => [i, pMatch(i)] as const)} color={C.blue} width={2.75} />
            <Seg s={s} x1={n} x2={n} y1={0} y2={p} color={C.blue} dash="3 3" width={1.25} />
            <Seg s={s} x1={0} x2={n} y1={p} y2={p} color={C.blue} dash="3 3" width={1.25} />
            {[23, 70].map((v) => (
              <g key={v}>
                <Dot s={s} x={v} y={pMatch(v)} r={4} color={C.ink} />
                <Label s={s} x={v} y={pMatch(v)} dx={8} dy={v === 23 ? 14 : 16} size={11} color={C.text}>
                  {v === 23 ? "23 → 50.7%" : "70 → 99.9%"}
                </Label>
              </g>
            ))}
            <DragPoint s={s} x={n} y={p} r={8} color={C.blue} label="Group size" step={1} xRange={[2, 100]} onChange={(x) => setN(Math.max(2, Math.min(100, Math.round(x))))} />
            {/* near 100% there is no room above the curve, so the label goes under it */}
            <Label s={s} x={n} y={p} dx={p > 0.95 && n < 65 ? 10 : -12} dy={p > 0.95 ? 36 : -14} anchor={p > 0.95 && n < 65 ? "start" : "end"} color={C.blue} weight={700} size={13}>
              n = {n}
            </Label>
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "Exact chance that any two share", color: C.blue },
          { label: "Shortcut: 1 − e^(−n(n−1)/730)", color: C.aqua, dash: true },
          { label: "Someone shares YOUR birthday", color: C.orange, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Pairs, not people: the handshake graph and the shrinking product
// ------------------------------------------------------------------

export function PairsAndProduct() {
  const [n, setN] = useState(23);
  const pairs = (n * (n - 1)) / 2;
  const R = 120;
  const cx = 140;
  const cy = 140;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n - Math.PI / 2;
    // rounded: the last digits of sin and cos can differ between the server and the browser
    return [Math.round((cx + R * Math.cos(a)) * 100) / 100, Math.round((cy + R * Math.sin(a)) * 100) / 100] as const;
  });
  const prod = Array.from({ length: n + 1 }, (_, k) => [k, pNoMatch(k)] as const);
  const lineOpacity = Math.max(0.06, Math.min(0.5, 18 / Math.max(1, pairs)));

  return (
    <Figure
      title="Pairs, not people"
      caption={
        <>
          Circle: every line is a pair who could share a birthday. There are n(n−1)/2 lines, so 23 people make 253. Chart: person k must miss the k − 1
          days already taken, with chance 1 − (k−1)/365. Each bar is close to 1. Multiply them all and you get the chance of no match. It drops below
          one half at 23 people.
        </>
      }
      controls={
        <ControlGrid cols={2}>
          <Slider label="People n" value={n} min={2} max={50} step={1} onChange={setN} />
          <Readouts cols={3}>
            <Readout label="Pairs" value={pairs.toLocaleString("en-US")} />
            <Readout label="No match" value={pNoMatch(n).toFixed(3)} />
            <Readout label="Shortcut" value={Math.exp(-pairs / 365).toFixed(3)} sub="e^(−pairs/365)" />
          </Readouts>
        </ControlGrid>
      }
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-center">
        <svg viewBox="0 0 280 280" className="mx-auto block h-auto w-full max-w-[320px]" role="img" aria-label={`${n} people with all ${pairs} pairs connected`}>
          {pts.map(([x1, y1], i) =>
            pts.slice(i + 1).map(([x2, y2], j) => <line key={`${i}-${j}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.violet} strokeOpacity={lineOpacity} strokeWidth={1} />),
          )}
          {pts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={n > 35 ? 4 : 6} fill={C.blue} stroke="#fff" strokeWidth={1.5} />
          ))}
          <text x={cx} y={cy - 6} textAnchor="middle" fontSize={26} fontWeight={700} fill={C.ink} paintOrder="stroke" stroke="#fff" strokeWidth={5}>
            {pairs.toLocaleString("en-US")}
          </text>
          <text x={cx} y={cy + 14} textAnchor="middle" fontSize={12} fill={C.text} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
            pairs from {n} people
          </text>
        </svg>
        <Plot x={[0, 50.5]} y={[0, 1]} height={300} xLabel="person k" yLabel="chance" ariaLabel="Each person's chance of missing the taken days, and the chance of no match so far" formatY={(v) => v.toFixed(1)}>
          {(s) => (
            <>
              <Bars
                s={s}
                data={Array.from({ length: n }, (_, i) => ({ x0: i + 0.6, x1: i + 1.4, y: 1 - i / DAYS, color: C.aqua, opacity: 0.35 }))}
                gap={0}
              />
              <HLine s={s} y={0.5} color={C.faint} />
              <Polyline s={s} points={prod} color={C.orange} width={2.75} />
              <Dot s={s} x={n} y={pNoMatch(n)} r={6} color={C.orange} />
              <Label s={s} x={n} y={pNoMatch(n)} dx={n > 40 ? -8 : 8} dy={-10} anchor={n > 40 ? "end" : "start"} color={C.orange} weight={700}>
                {pNoMatch(n).toFixed(3)}
              </Label>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Person k misses the taken days: 1 − (k−1)/365", color: C.aqua, shape: "box" },
          { label: "All multiplied: chance of no match so far", color: C.orange },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Hash collisions: the √N rule
// ------------------------------------------------------------------

const RAYLEIGH = (x: number) => x * Math.exp((-x * x) / 2);
const SIM_MAX_BITS = 20;
const RX = 4;
const RBINS = 32;

export function HashCollisions() {
  const [bits, setBits] = useState(32);
  const [samples, setSamples] = useState<number[]>([]);
  const N = 2 ** bits;
  const sq = Math.sqrt(N);
  const k50 = 1.1774 * sq;
  const pAt = (k: number) => -Math.expm1(-(k * (k - 1)) / (2 * N));
  const xHi = bits / 2 + 4;
  const tickStep = [1, 2, 4, 5, 8, 10, 16].find((t) => xHi / t <= 7) ?? 16;

  function simulate(runs: number) {
    const b = Math.min(bits, SIM_MAX_BITS);
    const M = 2 ** b;
    const out: number[] = [];
    for (let r = 0; r < runs; r++) {
      const seen = new Set<number>();
      let k = 0;
      for (;;) {
        k++;
        const h = Math.floor(Math.random() * M);
        if (seen.has(h)) break;
        seen.add(h);
      }
      out.push(k / Math.sqrt(M));
    }
    setSamples([...samples, ...out].slice(-20000));
  }

  const bw = RX / RBINS;
  const hist = new Array<number>(RBINS).fill(0);
  for (const x of samples) hist[Math.min(RBINS - 1, Math.floor(x / bw))]++;
  const dens = hist.map((c) => (samples.length ? c / (samples.length * bw) : 0));
  const meanX = samples.length ? samples.reduce((a, b) => a + b, 0) / samples.length : null;

  return (
    <Figure
      title="When do hashes and random IDs collide?"
      caption={
        <>
          A b-bit hash has N = 2^b possible values, in place of 365 days. Collisions become likely after about √N = 2^(b/2) items, not N. With 64 bits
          the 50% point is about 5 billion. The second chart runs small tests and divides each wait by √N. For any large N the bars follow about the same
          curve, x·e^(−x²/2), with average √(π/2) ≈ 1.25.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Hash size b in bits (N = 2^b)" value={bits} min={8} max={128} step={1} onChange={setBits} format={(v) => `${v} bits`} />
            <Readouts cols={3}>
              <Readout label="N" value={human(N)} />
              <Readout label="50% collision at" value={human(k50)} sub="≈ 1.18 √N" color={C.blue} />
              <Readout label="1% collision at" value={human(Math.sqrt(-2 * N * Math.log(0.99)))} sub="≈ 0.14 √N" />
            </Readouts>
          </ControlGrid>
          <RunButtons
            counts={[10, 100, 1000]}
            onRun={simulate}
            onReset={() => setSamples([])}
            verb="Hash until collision ×"
          />
          <p className="text-[12px] text-zinc-500">
            The tests use at most {SIM_MAX_BITS} bits, so they stay fast{bits > SIM_MAX_BITS ? ` (currently ${SIM_MAX_BITS})` : ""}.
          </p>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Plot
            x={[0, xHi]}
            y={[0, 1]}
            height={270}
            xTicks={Array.from({ length: Math.floor(xHi / tickStep) + 1 }, (_, i) => i * tickStep)}
            formatX={(v) => `2^${v}`}
            formatY={(v) => `${(v * 100).toFixed(0)}%`}
            xLabel="items k (each step doubles)"
            yLabel="chance of a collision"
            ariaLabel="Chance of a collision against number of items for the chosen hash size"
            clip={false}
          >
            {(s) => (
              <>
                <FnPath s={s} f={(lx) => pAt(2 ** lx)} color={C.blue} width={2.75} />
                <VLine s={s} x={bits / 2} color={C.orange} dash="5 4" />
                <Label s={s} x={bits / 2} y={0.08} dx={-5} anchor="end" color={C.orange} size={11} weight={700}>
                  √N = 2^{bits / 2}
                </Label>
                <Dot s={s} x={Math.log2(k50)} y={0.5} r={5} color={C.blue} />
                <Label s={s} x={Math.log2(k50)} y={0.5} dx={8} dy={4} size={11} color={C.blue} weight={700}>
                  50%: {human(k50)}
                </Label>
              </>
            )}
          </Plot>
        </div>
        <div>
          <Plot
            x={[0, RX]}
            y={[0, 0.75]}
            height={270}
            xLabel="items until first collision ÷ √N"
            yLabel="how common"
            ariaLabel="Bar chart of the wait for the first collision divided by the square root of N, with the theory curve"
          >
            {(s) => (
              <>
                <Bars s={s} data={dens.map((d, i) => ({ x0: i * bw, x1: (i + 1) * bw, y: d }))} color={C.aqua} opacity={0.6} gap={1} />
                <FnPath s={s} f={RAYLEIGH} color={C.ink} width={2.25} />
                <VLine s={s} x={Math.sqrt(Math.PI / 2)} color={C.violet} dash="5 4" />
                {meanX !== null && <VLine s={s} x={meanX} color={C.aqua} dash="2 3" width={2} />}
              </>
            )}
          </Plot>
          <p className="mt-1 text-[12px] text-zinc-600">
            {samples.length.toLocaleString("en-US")} runs · average {meanX === null ? "—" : meanX.toFixed(3)} · theory √(π/2) = 1.253
          </p>
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Chance of a collision: 1 − e^(−k(k−1)/2N)", color: C.blue },
          { label: "Test waits ÷ √N", color: C.aqua, shape: "box" },
          { label: "Theory x·e^(−x²/2)", color: C.ink },
          { label: "Average √(π/2)", color: C.violet, dash: true },
        ]}
      />
    </Figure>
  );
}
