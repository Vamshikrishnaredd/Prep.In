"use client";

import { useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, Segmented, Slider } from "@/components/viz/controls";
import { DragPoint } from "@/components/viz/drag";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { eventToData, Legend, Plot } from "@/components/viz/plot";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { usePhone } from "@/components/viz/use-phone";
import { mulberry32 } from "@/lib/rng";
import { ArchCanvas, type ArchEdge, type ArchNode } from "./_shared-b";

// ------------------------------------------------------------------
// 1. Only look nearby
// ------------------------------------------------------------------

type Pt = { x: number; y: number };

const SIDE = 12; // the town is 12 km by 12 km
const START: Pt = { x: 5.3, y: 6.4 };
const START_SIZE = 2;

function makeCars(seed: number, count: number): Pt[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: count }, () => ({
    x: Math.round(rnd() * SIDE * 100) / 100,
    y: Math.round(rnd() * SIDE * 100) / 100,
  }));
}

const CARS = makeCars(11, 40);

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

function nearestOf(rider: Pt, ids: number[]): number {
  return ids.reduce((best, i) => (best < 0 || dist(rider, CARS[i]) < dist(rider, CARS[best]) ? i : best), -1);
}

/**
 * Look at the rider's square and the squares around it. Widen by one ring while no car is found, or while
 * the nearest one found is farther than the edge of the searched block (a car outside could be closer).
 * For rider (5.3, 6.4) and 2 km squares: 1 ring, 15 of 40 cars checked, nearest 0.68 km.
 */
function search(rider: Pt, size: number) {
  const n = Math.round(SIDE / size);
  const cell = (v: number) => Math.min(n - 1, Math.max(0, Math.floor(v / size)));
  const col = cell(rider.x);
  const row = cell(rider.y);
  let firstFound = -1;
  let firstSafe = Infinity;
  for (let ring = 1; ; ring++) {
    const lo = { x: Math.max(0, col - ring), y: Math.max(0, row - ring) };
    const hi = { x: Math.min(n - 1, col + ring), y: Math.min(n - 1, row + ring) };
    const checked = CARS.map((_, i) => i).filter((i) => {
      const cx = cell(CARS[i].x);
      const cy = cell(CARS[i].y);
      return cx >= lo.x && cx <= hi.x && cy >= lo.y && cy <= hi.y;
    });
    const best = nearestOf(rider, checked);
    // distance to each side of the block; a side on the map edge has nothing behind it
    const safe = Math.min(
      lo.x > 0 ? rider.x - lo.x * size : Infinity,
      lo.y > 0 ? rider.y - lo.y * size : Infinity,
      hi.x < n - 1 ? (hi.x + 1) * size - rider.x : Infinity,
      hi.y < n - 1 ? (hi.y + 1) * size - rider.y : Infinity,
    );
    if (ring === 1) {
      firstFound = best;
      firstSafe = safe;
    }
    const whole = lo.x === 0 && lo.y === 0 && hi.x === n - 1 && hi.y === n - 1;
    if (whole || (best >= 0 && dist(rider, CARS[best]) <= safe)) {
      return { n, col, row, ring, checked, best, firstFound, firstSafe };
    }
  }
}

export function NearbySearch() {
  const [rider, setRider] = useState<Pt>(START);
  const [size, setSize] = useState(START_SIZE);
  const r = search(rider, size);
  const checked = new Set(r.checked);
  const best = CARS[r.best];
  const truth = CARS[nearestOf(rider, CARS.map((_, i) => i))];
  const same = dist(rider, truth) === dist(rider, best);
  const move = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    setRider({ x: Math.round(Math.min(SIDE, Math.max(0, x)) * 100) / 100, y: Math.round(Math.min(SIDE, Math.max(0, y)) * 100) / 100 });
  };
  const atStart = rider.x === START.x && rider.y === START.y && size === START_SIZE;
  const block = (ring: number) => ({
    x0: Math.max(0, r.col - ring) * size,
    x1: Math.min(r.n, r.col + ring + 1) * size,
    y0: Math.max(0, r.row - ring) * size,
    y1: Math.min(r.n, r.row + ring + 1) * size,
  });
  const lines = Array.from({ length: r.n + 1 }, (_, i) => i * size);

  let story: string;
  if (r.ring === 1) {
    story = `The first block of squares was enough. The nearest car in it is ${dist(rider, best).toFixed(2)} km away, and no car outside can be closer.`;
  } else if (r.firstFound < 0) {
    story = `The first block had no car, so the search widened to ${r.ring} rings.`;
  } else {
    story = `The first block had a car ${dist(rider, CARS[r.firstFound]).toFixed(2)} km away, but its edge is only ${r.firstSafe.toFixed(2)} km away. A car outside could be closer, so the search widened to ${r.ring} rings.`;
  }

  return (
    <Figure
      title="Only look nearby"
      caption="Drag the blue dot (or tap the map) to move the rider. Change the square size and watch how many cars get checked."
      controls={
        <div className="space-y-3">
          <Slider label="Side of one square" value={size} onChange={setSize} min={1} max={4} step={1} format={(v) => `${v} km`} />
          <Button
            variant="ghost"
            disabled={atStart}
            onClick={() => {
              setRider(START);
              setSize(START_SIZE);
            }}
          >
            Reset
          </Button>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <Plot x={[0, SIDE]} y={[0, SIDE]} width={440} height={440} margin={{ top: 10, right: 10, bottom: 10, left: 10 }} equal axes="none" grid={false} xTicks={[]} yTicks={[]} clip={false} ariaLabel="Town map with 40 cars, the rider, and the shaded squares that were searched">
          {(s) => {
            const shade = (ring: number, opacity: number) => {
              const b = block(ring);
              return <rect x={s.x(b.x0)} y={s.y(b.y1)} width={Math.round((s.x(b.x1) - s.x(b.x0)) * 1000) / 1000} height={Math.round((s.y(b.y0) - s.y(b.y1)) * 1000) / 1000} fill={C.blue} fillOpacity={opacity} />;
            };
            return (
              <>
                <rect
                  x={s.left}
                  y={s.top}
                  width={s.right - s.left}
                  height={s.bottom - s.top}
                  fill="transparent"
                  onClick={(e) => {
                    const [x, y] = eventToData(e, s);
                    move(x, y);
                  }}
                />
                <g pointerEvents="none">
                  {shade(r.ring, 0.08)}
                  {shade(1, 0.12)}
                  {lines.map((v) => (
                    <g key={v} stroke={C.grid}>
                      <line x1={s.x(v)} x2={s.x(v)} y1={s.top} y2={s.bottom} />
                      <line x1={s.left} x2={s.right} y1={s.y(v)} y2={s.y(v)} />
                    </g>
                  ))}
                  <line x1={s.x(rider.x)} y1={s.y(rider.y)} x2={s.x(best.x)} y2={s.y(best.y)} stroke={C.green} strokeWidth={2.5} />
                  {CARS.map((c, i) =>
                    checked.has(i) ? (
                      <circle key={i} cx={s.x(c.x)} cy={s.y(c.y)} r={5} fill={i === r.best ? C.green : C.orange} stroke="#ffffff" strokeWidth={1.5} />
                    ) : (
                      <circle key={i} cx={s.x(c.x)} cy={s.y(c.y)} r={3.5} fill="#ffffff" stroke={C.faint} strokeWidth={1.5} />
                    ),
                  )}
                  <circle cx={s.x(best.x)} cy={s.y(best.y)} r={9} fill="none" stroke={C.green} strokeWidth={2} />
                </g>
                <DragPoint s={s} x={rider.x} y={rider.y} onChange={move} label="Rider" step={0.2} />
              </>
            );
          }}
        </Plot>
      </div>
      <Legend
        className="mt-2 justify-center"
        items={[
          { label: "rider", color: C.blue, shape: "dot" },
          { label: "car checked", color: C.orange, shape: "dot" },
          { label: "nearest (ringed)", color: C.green, shape: "dot" },
          { label: "not checked (hollow)", color: C.faint, shape: "dot" },
        ]}
      />
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="Cars checked" value={`${r.checked.length} of ${CARS.length}`} color={C.orange} />
          <Readout label="Rings searched" value={String(r.ring)} sub={r.ring === 1 ? "own square + next ones" : "widened"} />
          <Readout label="Nearest car" value={`${dist(rider, best).toFixed(2)} km`} color={C.green} />
          <Readout label="Same as checking all?" value={same ? "yes" : "no"} />
        </Readouts>
      </div>
      <div className="mt-3">
        <Narration>{story}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. First come, or together
// ------------------------------------------------------------------

// minutes[rider][car]. The top-left 2 by 2 block is the example of the lesson.
const MINUTES: number[][] = [
  [2, 3, 8],
  [3, 9, 7],
  [6, 4, 5],
];

function permutations(items: number[]): number[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((x) => permutations(items.filter((y) => y !== x)).map((rest) => [x, ...rest]));
}

const totalOf = (m: number[][], cars: number[]) => cars.reduce((sum, car, rider) => sum + m[rider][car], 0);

/** Each rider in turn takes the closest car still free (ties go to the lower number). Example: 2 + 9 = 11. */
function firstCome(m: number[][], n: number): number[] {
  const taken: number[] = [];
  for (let rider = 0; rider < n; rider++) {
    let best = -1;
    for (let car = 0; car < n; car++) {
      if (!taken.includes(car) && (best < 0 || m[rider][car] < m[rider][best])) best = car;
    }
    taken.push(best);
  }
  return taken;
}

/** Try every pairing and keep the smallest total. Example: 3 + 3 = 6. */
function together(m: number[][], n: number) {
  const all = permutations(Array.from({ length: n }, (_, i) => i)).map((cars) => ({ cars, total: totalOf(m, cars) }));
  const best = all.reduce((a, b) => (b.total < a.total ? b : a));
  return { all, best };
}

export function MatchPairs() {
  const [n, setN] = useState(2);
  const [m, setM] = useState(MINUTES);
  const first = firstCome(m, n);
  const { all, best } = together(m, n);
  const firstTotal = totalOf(m, first);
  const saved = firstTotal - best.total;
  const slower = best.cars.map((car, rider) => ({ rider, extra: m[rider][car] - m[rider][first[rider]] })).filter((x) => x.extra > 0);
  const changed = m.some((row, i) => row.some((v, j) => v !== MINUTES[i][j]));
  const ids = Array.from({ length: n }, (_, i) => i);
  const set = (rider: number, car: number, v: number) => setM((old) => old.map((row, i) => (i === rider ? row.map((x, j) => (j === car ? v : x)) : row)));
  const pairText = (cars: number[]) => cars.map((car, rider) => `rider ${rider + 1} → car ${car + 1} (${m[rider][car]})`).join(", ");

  return (
    <Figure
      title="First come or together?"
      caption="Each slider is the driving time from one car to one rider. Change the times and compare the two totals."
      controls={
        <div className="space-y-3">
          <Segmented
            label="How many riders and cars"
            value={String(n)}
            onChange={(v) => setN(Number(v))}
            options={[
              { value: "2", label: "2 and 2" },
              { value: "3", label: "3 and 3" },
            ]}
          />
          <div className={n === 2 ? "grid grid-cols-1 gap-3 sm:grid-cols-2" : "grid grid-cols-1 gap-3 sm:grid-cols-3"}>
            {ids.flatMap((rider) =>
              ids.map((car) => (
                <Slider key={`${rider}-${car}`} label={`Rider ${rider + 1}, car ${car + 1}`} value={m[rider][car]} onChange={(v) => set(rider, car, v)} min={1} max={15} step={1} format={(v) => `${v} min`} />
              )),
            )}
          </div>
          <Button variant="ghost" disabled={!changed} onClick={() => setM(MINUTES)}>
            Reset times
          </Button>
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="First come, first served" value={`${firstTotal} min`} color={C.orange} sub="total waiting" />
        <Readout label="Matched together" value={`${best.total} min`} color={C.green} sub="total waiting" />
        <Readout label="Saved" value={`${saved} min`} />
      </Readouts>
      <ul className="mt-3 space-y-1 text-[13px] text-zinc-700">
        {all.map((p) => {
          const isFirst = p.cars.join() === first.join();
          const isBest = p.cars.join() === best.cars.join();
          return (
            <li key={p.cars.join()} className={isBest ? "rounded-lg border border-emerald-500 bg-emerald-50 px-3 py-1.5" : "rounded-lg border border-zinc-200 bg-white px-3 py-1.5"}>
              {pairText(p.cars)} = <b>{p.total} min</b>
              {isFirst ? " · first come" : ""}
              {isBest ? " · best total" : ""}
            </li>
          );
        })}
      </ul>
      <div className="mt-3">
        <Narration>
          {saved === 0
            ? "Here first come, first served already gives the smallest total. Waiting to match together would gain nothing."
            : `Matching together saves ${saved} ${saved === 1 ? "minute" : "minutes"} in total.${slower.length > 0 ? ` But ${slower.map((x) => `rider ${x.rider + 1} waits ${x.extra} ${x.extra === 1 ? "minute" : "minutes"} longer`).join(" and ")}.` : ""}`}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Two riders, one car
// ------------------------------------------------------------------

type Mode = "look" | "claim";

type Frame = { cardC: string; cardB: string; asha: string; ravi: string; thinkC: number; text: string };

const EMPTY = "empty";

/** The race, step by step. "look": 2 riders end up believing they have car C. "claim": 1 rider does. */
function raceFrames(mode: Mode): Frame[] {
  const start: Frame = { cardC: EMPTY, cardB: EMPTY, asha: "asking", ravi: "asking", thinkC: 0, text: "Asha and Ravi ask at the same moment. Car C is the nearest free car for both." };
  if (mode === "look") {
    const a: Frame = { ...start, asha: "saw: C is free", text: "Asha's server looks at car C's card. It is empty." };
    const b: Frame = { ...a, ravi: "saw: C is free", text: "Before Asha's server writes, Ravi's server looks too. The card is still empty." };
    const c: Frame = { ...b, cardC: "Asha", asha: "told: C is yours", thinkC: 1, text: "Asha's server writes “Asha” and tells her the car is coming." };
    const d: Frame = { ...c, cardC: "Ravi", ravi: "told: C is yours", thinkC: 2, text: "Ravi's server writes “Ravi” over it. Both were told that car C is theirs. One will wait for a car that never comes." };
    return [start, a, b, c, d];
  }
  const a: Frame = { ...start, cardC: "Asha", asha: "told: C is yours", thinkC: 1, text: "Asha's server says: “write Asha only if the card is empty”. It was empty, so the write happens. 1 row changed." };
  const b: Frame = { ...a, ravi: "C is taken", text: "Ravi's server says: “write Ravi only if the card is empty”. It is not. 0 rows changed, so Ravi's server knows." };
  const c: Frame = { ...b, cardB: "Ravi", ravi: "told: B is yours", text: "Ravi's server claims the next car, B, the same way. Each rider has one car." };
  return [start, a, b, c];
}

function CarCard({ name, owner }: { name: string; owner: string }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-orange-400 bg-orange-50 px-3 py-2 text-center">
      <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">{name}&apos;s card</div>
      <div className="font-mono text-[15px] font-semibold text-zinc-900">{owner}</div>
    </div>
  );
}

function Person({ name, says }: { name: string; says: string }) {
  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-center">
      <div className="text-[13px] font-semibold text-indigo-900">{name}</div>
      <div className="text-[13px] text-zinc-700">{says}</div>
    </div>
  );
}

export function ClaimRace() {
  const [mode, setMode] = useState<Mode>("look");
  const frames = raceFrames(mode);
  const st = useStepper(frames.length, { interval: 1500 });
  const f = frames[st.i];

  return (
    <Figure
      title="Two riders, one car"
      caption="Press Next to walk through the race. Then switch the rule and walk through it again."
      controls={
        <div className="space-y-3">
          <Segmented
            label="How the server books a car"
            value={mode}
            onChange={(v) => {
              setMode(v);
              st.reset();
            }}
            options={[
              { value: "look", label: "Look, then write" },
              { value: "claim", label: "Claim in one step" },
            ]}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-3">
        <Person name="Asha" says={f.asha} />
        <div className="space-y-2">
          <CarCard name="Car C" owner={f.cardC} />
          <CarCard name="Car B" owner={f.cardB} />
        </div>
        <Person name="Ravi" says={f.ravi} />
      </div>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label="Riders told C is theirs" value={String(f.thinkC)} color={f.thinkC > 1 ? C.red : C.green} sub={f.thinkC > 1 ? "double booking" : "no clash"} />
          <Readout label="Car C's card says" value={f.cardC} color={C.orange} />
        </Readouts>
      </div>
      <div className="mt-3">
        <Narration>{f.text}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. The life of a trip
// ------------------------------------------------------------------

type State = "asked" | "offered" | "accepted" | "arrived" | "driving" | "done" | "cancelled";
type Move = "offer" | "accept" | "refuse" | "arrive" | "start" | "finish" | "cancel";

const MOVES: Record<State, Partial<Record<Move, State>>> = {
  asked: { offer: "offered", cancel: "cancelled" },
  offered: { accept: "accepted", refuse: "asked", cancel: "cancelled" },
  accepted: { arrive: "arrived", cancel: "cancelled" },
  arrived: { start: "driving", cancel: "cancelled" },
  driving: { finish: "done" },
  done: {},
  cancelled: {},
};

const BUTTONS: { move: Move; label: string }[] = [
  { move: "offer", label: "Offer to a driver" },
  { move: "accept", label: "Driver accepts" },
  { move: "refuse", label: "No, or 15 s pass" },
  { move: "arrive", label: "Driver arrives" },
  { move: "start", label: "Ride starts" },
  { move: "finish", label: "Ride ends" },
  { move: "cancel", label: "Rider cancels" },
];

const SHOWS: Record<State, string> = {
  asked: "“Finding your driver…”",
  offered: "“Asking a driver…” The driver's phone shows the request with a countdown.",
  accepted: "“Your driver is coming”, with the car moving on the map.",
  arrived: "“Your driver is here.”",
  driving: "The route and the time left to the drop.",
  done: "The fare and the receipt. Payment starts.",
  cancelled: "“Trip cancelled.” The car is free again if one was held.",
};

/** Only the moves listed in MOVES are allowed; anything else leaves the trip unchanged. */
function step(path: State[], move: Move): State[] {
  const next = MOVES[path[path.length - 1]][move];
  return next ? [...path, next] : path;
}

export function TripLife() {
  const [path, setPath] = useState<State[]>(["asked"]);
  const phone = usePhone();
  const now = path[path.length - 1];

  const spots: Record<State, Pt> = phone
    ? { asked: { x: 90, y: 30 }, offered: { x: 90, y: 100 }, accepted: { x: 90, y: 170 }, arrived: { x: 90, y: 240 }, driving: { x: 90, y: 310 }, done: { x: 90, y: 380 }, cancelled: { x: 270, y: 135 } }
    : { asked: { x: 60, y: 46 }, offered: { x: 190, y: 46 }, accepted: { x: 320, y: 46 }, arrived: { x: 450, y: 46 }, driving: { x: 580, y: 46 }, done: { x: 580, y: 176 }, cancelled: { x: 255, y: 176 } };

  const nodes: ArchNode[] = (Object.keys(spots) as State[]).map((id) => ({
    id,
    x: spots[id].x,
    y: spots[id].y,
    w: 96,
    label: id,
    sub: id === now ? "now" : path.includes(id) ? "been here" : undefined,
    tone: id === now ? "active" : path.includes(id) ? "ok" : "normal",
    color: id === "cancelled" ? C.red : C.blue,
  }));
  const edges: ArchEdge[] = [
    { from: "asked", to: "offered", curve: phone ? 0 : 14 },
    { from: "offered", to: "asked", curve: phone ? 30 : 14, dashed: true },
    { from: "offered", to: "accepted" },
    { from: "accepted", to: "arrived" },
    { from: "arrived", to: "driving" },
    { from: "driving", to: "done" },
    ...(["asked", "offered", "accepted", "arrived"] as const).map((from) => ({ from, to: "cancelled", dashed: true })),
  ];
  const shown = path.slice(-7);

  return (
    <Figure
      title="The life of a trip"
      caption="Press events to move the trip along. A button that is greyed out is a move the server refuses in this state."
      controls={
        <div className="flex flex-wrap gap-2">
          {BUTTONS.map((b) => (
            <Button key={b.move} size="sm" variant="secondary" disabled={!MOVES[now][b.move]} onClick={() => setPath((p) => step(p, b.move))}>
              {b.label}
            </Button>
          ))}
          <Button size="sm" variant="ghost" disabled={path.length === 1} onClick={() => setPath(["asked"])}>
            New trip
          </Button>
        </div>
      }
    >
      <div className={phone ? "mx-auto max-w-sm" : ""}>
        <ArchCanvas width={phone ? 340 : 640} height={phone ? 415 : 210} nodes={nodes} edges={edges} ariaLabel={`Trip states and allowed moves. The trip is now ${now}.`} />
      </div>
      <p className="mt-2 text-[13px] text-zinc-700">
        <b>Saved history:</b> {path.length > shown.length ? "… → " : ""}
        {shown.join(" → ")}
      </p>
      <div className="mt-3">
        <Narration>
          The trip is <b>{now}</b>. The rider&apos;s app shows: {SHOWS[now]} {now === "done" || now === "cancelled" ? "This trip is over: no more moves." : ""}
        </Narration>
      </div>
    </Figure>
  );
}
