"use client";

import { useState, type ReactNode } from "react";
import { C } from "@/components/viz/colors";
import { Button, Slider, Toggle } from "@/components/viz/controls";
import { DragPoint } from "@/components/viz/drag";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { HLine, Label, Plot, Rect } from "@/components/viz/plot";
import { MM_PER_FT, POINT_HEIGHTS, POINT_LIMITS, WIRE_NOTE, WIRE_SIZES } from "@/lib/build/rules";
import { LEVELS } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";

function Chips({ options, value, onPick, label }: { options: string[]; value: number; onPick: (i: number) => void; label: string }) {
  return (
    <div>
      <div className="mb-1.5 text-xs font-medium text-zinc-500">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o, i) => (
          <Button key={o} size="sm" variant={i === value ? "primary" : "secondary"} onClick={() => onPick(i)}>
            {o}
          </Button>
        ))}
      </div>
    </div>
  );
}

function Verdict({ good, children }: { good: boolean; children: ReactNode }) {
  return (
    <div className={`mt-3 rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed ${good ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ 1. wire and breaker */

const APPLIANCES: { name: string; row: number }[] = [
  { name: "Light or fan", row: 0 },
  { name: "Ordinary socket", row: 1 },
  { name: "Kitchen point", row: 2 },
  { name: "Geyser", row: 3 },
  { name: "Air conditioner", row: 3 },
];

const WIRE_OPTIONS = [1, 1.5, 2.5, 4, 6];
const numbersIn = (s: string) => (s.match(/\d+(\.\d+)?/g) ?? []).map(Number);

export function WireAndBreaker() {
  const [app, setApp] = useState(3);
  const [seen, setSeen] = useState(2);
  const row = WIRE_SIZES[APPLIANCES[app].row];
  const range = numbersIn(row.wire);
  const low = Math.min(...range);
  const high = Math.max(...range);
  const size = WIRE_OPTIONS[seen];
  const state = size < low ? "below" : size > high ? "above" : "inside";

  return (
    <Figure title="Wire and breaker" caption={`${WIRE_NOTE} Use this to ask questions, not to choose wire yourself.`}>
      <Chips label="1. What does the circuit feed?" options={APPLIANCES.map((a) => a.name)} value={app} onPick={setApp} />
      <Readouts cols={2}>
        <Readout label="Copper wire in the guide" value={row.wire} color={C.blue} />
        <Readout label="Breaker (MCB) in the guide" value={row.breaker} color={C.orange} />
      </Readouts>
      <div className="mt-3">
        <Chips label="2. What size is printed on the wire coil for it? (sq mm)" options={WIRE_OPTIONS.map((w) => `${w}`)} value={seen} onPick={setSeen} />
      </div>
      <div className="mt-3 flex items-end justify-center gap-4" aria-hidden>
        {WIRE_OPTIONS.map((w, i) => (
          <div key={w} className="flex flex-col items-center gap-1">
            <div
              className="rounded-full border-2"
              style={{
                width: `${Math.round(Math.sqrt(w) * 18)}px`,
                height: `${Math.round(Math.sqrt(w) * 18)}px`,
                backgroundColor: w >= low && w <= high ? "#f59e0b" : "#e4e4e7",
                borderColor: i === seen ? "#18181b" : "transparent",
              }}
            />
            <span className="text-[11px] text-zinc-500">{w}</span>
          </div>
        ))}
      </div>
      <p className="mt-1 text-center text-xs text-zinc-500">Cut ends of the copper. Orange: inside the guide&apos;s size. Black ring: your coil.</p>
      <Verdict good={state === "inside"}>
        <strong>
          {size} sq mm is {state === "inside" ? "inside" : state === "below" ? "thinner than" : "thicker than"} the guide&apos;s size for this circuit.
        </strong>{" "}
        {state === "inside"
          ? "The electrician still sizes each run from its load and its length."
          : state === "below"
            ? "Do not let it go into the wall until the electrician has explained it."
            : "A long run or a heavy load may be the reason. Ask the electrician, and ask which breaker goes with it."}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. which one trips */

const EVENTS: { short: string; story: string; answer: "MCB" | "RCCB"; why: string }[] = [
  {
    short: "Too many appliances",
    story: "Several heavy appliances run together on one circuit, and it carries too much current.",
    answer: "MCB",
    why: "The circuit carries too much current. The MCB switches off and protects the wire from overload.",
  },
  {
    short: "Two wires touch",
    story: "A damaged live wire touches the neutral wire inside a box, and far too much current flows.",
    answer: "MCB",
    why: "The circuit carries too much current. An MCB switches off when that happens.",
  },
  {
    short: "Wet hand",
    story: "A wet hand touches a live part, and current leaks through the person.",
    answer: "RCCB",
    why: "Current is leaking, here through a person. The RCCB, of 30 mA, switches off when current leaks.",
  },
];

export function WhichOneTrips() {
  const [ev, setEv] = useState(0);
  const [pick, setPick] = useState<("MCB" | "RCCB" | null)[]>([null, null, null]);
  const e = EVENTS[ev];
  const chosen = pick[ev];
  const score = EVENTS.filter((x, i) => pick[i] === x.answer).length;

  return (
    <Figure title="Which one switches off?" caption="Pick an event, then tap the device you think will act. A simple picture: a real fault is for the electrician.">
      <Chips label="The event" options={EVENTS.map((x) => x.short)} value={ev} onPick={setEv} />
      <p className="mt-3 text-[15px] leading-relaxed text-zinc-800">{e.story}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {(["MCB", "RCCB"] as const).map((d) => {
          const right = chosen !== null && d === e.answer;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setPick((p) => p.map((v, i) => (i === ev ? d : v)))}
              className={`rounded-xl border-2 px-2 py-3 text-center ${right ? "border-emerald-500 bg-emerald-50" : chosen === d ? "border-rose-400 bg-rose-50" : "border-zinc-200 bg-white"}`}
            >
              <span className="block text-lg font-semibold text-zinc-900">{d}</span>
              <span className="block text-xs text-zinc-500">{d === "MCB" ? "too much current" : "leaking current, 30 mA"}</span>
              <span className="mt-2 block text-xs font-semibold text-zinc-700">{right ? "switches OFF" : chosen === null ? "tap to choose" : "not its job here"}</span>
            </button>
          );
        })}
      </div>
      {chosen === null ? (
        <p className="mt-3 text-sm text-zinc-500">Tap MCB or RCCB.</p>
      ) : (
        <Verdict good={chosen === e.answer}>
          <strong>{chosen === e.answer ? "Right." : `Not this one. It is the ${e.answer}.`}</strong> {e.why}
        </Verdict>
      )}
      <p className="mt-2 text-xs text-zinc-500">
        Score: {score} of {EVENTS.length}
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. how high */

const SPOTS = [
  { short: "Switch", at: 2, start: 750, color: C.blue },
  { short: "Socket", at: 4.1, start: 900, color: C.orange },
  { short: "Counter", at: 6.2, start: 600, color: C.violet },
  { short: "AC", at: 8.6, start: 1700, color: C.magenta },
];
const DOOR_TOP_MM = Math.round((LEVELS.lintel - LEVELS.floor) * MM_PER_FT);
/** The two sockets among the spots: the standard keeps a socket more than 200 mm above the floor. */
const IS_SOCKET = [false, true, true, false];

export function HowHigh() {
  const [h, setH] = useState<number[]>(SPOTS.map((p) => p.start));
  const verdicts = POINT_HEIGHTS.map((p, i) => (h[i] < p.mm[0] ? "low" : h[i] > p.mm[1] ? "high" : "ok"));
  const good = verdicts.filter((v) => v === "ok").length;
  const tooNearFloor = IS_SOCKET.map((socket, i) => socket && h[i] <= POINT_LIMITS.socketAbove);

  return (
    <Figure
      title="How high? Drag each point"
      caption={`A wall seen from the front, heights in millimetres above the floor. Drag each dot up or down (or use the arrow keys). The bands are from one guide: fix your own heights with the electrician. The red line is the standard's: a socket sits more than ${POINT_LIMITS.socketAbove} mm above the floor (IS 732:1989 C-2.4).`}
    >
      <Plot x={[0, 10]} y={[0, 2800]} ariaLabel="A wall with four electrical points at adjustable heights" axes="frame" grid xTicks={[]}>
        {(s) => (
          <>
            <Rect s={s} x0={0.15} y0={0} x1={1.15} y1={DOOR_TOP_MM} fill="#e7dccb" />
            <Label s={s} x={0.65} y={DOOR_TOP_MM} dy={-6} anchor="middle" size={11}>
              door
            </Label>
            <HLine s={s} y={0} color={C.ink} />
            <HLine s={s} y={POINT_LIMITS.socketAbove} color={C.red} />
            {SPOTS.map((p, i) => (
              <g key={p.short}>
                {verdicts[i] === "ok" && <Rect s={s} x0={p.at - 0.6} y0={POINT_HEIGHTS[i].mm[0]} x1={p.at + 0.6} y1={POINT_HEIGHTS[i].mm[1]} fill="#86efac" opacity={0.55} />}
                <Label s={s} x={p.at} y={h[i]} dy={-16} anchor="middle" size={11}>
                  {p.short}
                </Label>
                <DragPoint s={s} x={p.at} y={h[i]} onChange={(_, ny) => setH((all) => all.map((v, k) => (k === i ? ny : v)))} lock="x" snap={50} step={50} yRange={[100, 2500]} color={p.color} label={`${p.short} height`} />
              </g>
            ))}
          </>
        )}
      </Plot>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {POINT_HEIGHTS.map((p, i) => (
          <div key={p.point} className={`rounded-xl border px-3 py-2 text-sm ${verdicts[i] === "ok" ? "border-emerald-200 bg-emerald-50" : tooNearFloor[i] ? "border-rose-200 bg-rose-50" : "border-amber-200 bg-amber-50"}`}>
            <div className="font-semibold text-zinc-900">{p.point}</div>
            <div className="text-zinc-700">
              {h[i]} mm (about {ftIn(h[i] / MM_PER_FT)}):{" "}
              {verdicts[i] === "ok"
                ? `inside ${p.mm[0]} to ${p.mm[1]} mm`
                : tooNearFloor[i]
                  ? `too near the floor. The standard keeps a socket more than ${POINT_LIMITS.socketAbove} mm above it.`
                  : verdicts[i] === "low"
                    ? "below the guide's band. Drag it up."
                    : "above the guide's band. Drag it down."}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-zinc-600">
        {good} of {POINT_HEIGHTS.length} points are inside the guide&apos;s band. The door drawn for scale is {ftIn(LEVELS.lintel - LEVELS.floor)} high, the lintel level of the sample house.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. the board of one home */

export function HomeBoard() {
  const [geysers, setGeysers] = useState(2);
  const [acs, setAcs] = useState(2);
  const [pump, setPump] = useState(true);
  const [spares, setSpares] = useState(2);

  const circuits: { short: string; name: string; breaker: string; color: string }[] = [
    { short: "L", name: "Lights and fans", breaker: WIRE_SIZES[0].breaker, color: C.yellow },
    { short: "S", name: "Sockets", breaker: WIRE_SIZES[1].breaker, color: C.blue },
    { short: "K", name: "Kitchen", breaker: WIRE_SIZES[2].breaker, color: C.orange },
    ...Array.from({ length: geysers }, (_, i) => ({ short: `G${i + 1}`, name: `Geyser ${i + 1}`, breaker: WIRE_SIZES[3].breaker, color: C.red })),
    ...Array.from({ length: acs }, (_, i) => ({ short: `AC${i + 1}`, name: `Air conditioner ${i + 1}`, breaker: WIRE_SIZES[3].breaker, color: C.aqua })),
    ...(pump ? [{ short: "P", name: "Sump pump", breaker: "electrician decides", color: C.violet }] : []),
  ];
  const ways = circuits.length + spares;

  return (
    <Figure title="The board of one home" caption={`Count the circuits before the board is bought. This count draws one circuit for each geyser and each air conditioner; your electrician may split the circuits differently. ${WIRE_NOTE} The one RCCB and the ways drawn are only a picture: the electrician decides how many. This is a count, not a wiring plan.`}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Geysers" value={geysers} onChange={setGeysers} min={0} max={3} step={1} />
        <Slider label="Air conditioners" value={acs} onChange={setAcs} min={0} max={3} step={1} />
        <Slider label="Spare ways (your choice)" value={spares} onChange={setSpares} min={0} max={6} step={1} hint="No source of ours gives a number." />
        <Toggle label="Sump pump fed from this board" checked={pump} onChange={setPump} />
      </div>
      <div className="mt-4 rounded-xl border-2 border-zinc-300 bg-zinc-50 p-3">
        <div className="mb-2 rounded-lg border border-zinc-400 bg-white px-2 py-1.5 text-center text-xs font-semibold text-zinc-800">Main switch (cuts off the whole home)</div>
        <div className="mb-2 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1.5 text-center text-xs font-semibold text-emerald-900">RCCB, 30 mA (guards people, has a test button)</div>
        <div className="flex flex-wrap justify-center gap-1.5">
          {circuits.map((c) => (
            <div key={c.short} className="flex h-16 w-11 flex-col items-center justify-between rounded-md border border-zinc-300 bg-white py-1">
              <span className="h-1.5 w-7 rounded" style={{ backgroundColor: c.color }} />
              <span className="text-xs font-semibold text-zinc-900">{c.short}</span>
              <span className="text-[10px] text-zinc-500">MCB</span>
            </div>
          ))}
          {Array.from({ length: spares }, (_, i) => (
            <div key={`spare-${i}`} className="flex h-16 w-11 items-center justify-center rounded-md border border-dashed border-zinc-400 text-[10px] text-zinc-500">
              spare
            </div>
          ))}
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Circuits" value={circuits.length} color={C.blue} />
        <Readout label="Spare ways" value={spares} />
        <Readout label="MCB ways" value={ways} color={C.orange} sub="main switch and RCCB are extra" />
      </Readouts>
      <ul className="mt-3 space-y-1 text-[13px] text-zinc-600">
        {circuits.map((c) => (
          <li key={c.short} className="flex justify-between gap-3">
            <span>
              <strong>{c.short}</strong> {c.name}
            </span>
            <span className="whitespace-nowrap">{c.breaker}</span>
          </li>
        ))}
      </ul>
      <Verdict good={spares > 0}>
        {spares > 0
          ? `Ask for a board with room for at least ${ways} MCBs, plus the main switch and the RCCB.`
          : "No spare way: a circuit added later has no place in the board. Ask for spares."}
      </Verdict>
    </Figure>
  );
}
