"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, textOn } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

type Kind = "linear" | "circular";
type Facing = "north" | "south" | "centre" | "outward";
type Side = "left" | "right";

const NAMES8 = ["Arun", "Bala", "Charan", "Deepa", "Esha", "Farid", "Gita", "Hari"];
const PCOL = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet, C.red];
const ORD = ["0th", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th"];

const mod = (x: number, n: number) => ((x % n) + n) % n;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** +1 or -1: the direction (in index order) you walk to go to the given side. */
function dirSign(kind: Kind, facing: Facing, side: Side): 1 | -1 {
  // Linear: index grows to the right of the picture. Circular: index grows clockwise.
  const leftIsPlus = kind === "linear" ? facing === "south" : facing === "centre";
  return (side === "left") === leftIsPlus ? 1 : -1;
}

function walk(kind: Kind, n: number, idx: number, sign: number, k: number): number | null {
  const t = idx + sign * k;
  if (kind === "circular") return mod(t, n);
  return t >= 0 && t < n ? t : null;
}

function wayWord(kind: Kind, sign: number): string {
  if (kind === "linear") return sign < 0 ? "towards the left end of the picture" : "towards the right end of the picture";
  return sign > 0 ? "clockwise" : "anticlockwise";
}

function ruleText(kind: Kind, facing: Facing): string {
  if (kind === "linear") {
    return facing === "north"
      ? "Facing north, left is west: the left side of the picture."
      : "Facing south, left is east: the right side of the picture.";
  }
  return facing === "centre"
    ? "Facing the centre, left is clockwise and right is anticlockwise."
    : "Facing outward, left is anticlockwise and right is clockwise.";
}

function Dot({ letter, color, size = 36, ring }: { letter: string; color: string; size?: number; ring?: string }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full font-bold"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        color: textOn(color),
        boxShadow: ring ? `0 0 0 3px ${ring}` : undefined,
        fontSize: size * 0.45,
      }}
    >
      {letter}
    </span>
  );
}

function tri(px: number, py: number, dx: number, dy: number, dist: number, len: number, half: number): string {
  const nx = -dy;
  const ny = dx;
  const bx = px + dx * dist;
  const by = py + dy * dist;
  const tx = px + dx * (dist + len);
  const ty = py + dy * (dist + len);
  return [
    `${r3(tx)},${r3(ty)}`,
    `${r3(bx + nx * half)},${r3(by + ny * half)}`,
    `${r3(bx - nx * half)},${r3(by - ny * half)}`,
  ].join(" ");
}

/* ------------------------------------------------------------------ */
/* Figure 1: linear row puzzle                                         */
/* ------------------------------------------------------------------ */

type Pos = Record<string, number>;
type Clue = { text: string; who: string[]; test: (p: Pos) => boolean };
type Person = { id: string; name: string };
type Puzzle = { label: string; people: Person[]; clues: Clue[] };

const P_ALL: Person[] = [
  { id: "A", name: "Arun" },
  { id: "B", name: "Bala" },
  { id: "C", name: "Charan" },
  { id: "D", name: "Deepa" },
  { id: "E", name: "Esha" },
  { id: "F", name: "Farid" },
];

const PUZZLES: Puzzle[] = [
  {
    label: "Warm-up (5)",
    people: P_ALL.slice(0, 5),
    clues: [
      { text: "Arun sits at the left end.", who: ["A"], test: (p) => p.A === 1 },
      { text: "Deepa sits at the right end.", who: ["D"], test: (p) => p.D === 5 },
      { text: "Charan sits immediately to the right of Arun.", who: ["A", "C"], test: (p) => p.C === p.A + 1 },
      { text: "Esha sits somewhere to the left of Bala.", who: ["E", "B"], test: (p) => p.E < p.B },
    ],
  },
  {
    label: "Medium (6)",
    people: P_ALL,
    clues: [
      { text: "Arun sits third from the left end.", who: ["A"], test: (p) => p.A === 3 },
      { text: "Charan sits immediately to the right of Arun.", who: ["A", "C"], test: (p) => p.C === p.A + 1 },
      { text: "Esha sits at one of the two ends.", who: ["E"], test: (p) => p.E === 1 || p.E === 6 },
      {
        text: "Bala sits immediately between Charan and Esha.",
        who: ["B", "C", "E"],
        test: (p) => Math.abs(p.B - p.C) === 1 && Math.abs(p.B - p.E) === 1,
      },
      { text: "Deepa sits somewhere to the left of Farid.", who: ["D", "F"], test: (p) => p.D < p.F },
    ],
  },
  {
    label: "Hard (6)",
    people: P_ALL,
    clues: [
      { text: "Exactly two people sit between Farid and Arun.", who: ["F", "A"], test: (p) => Math.abs(p.F - p.A) === 3 },
      { text: "Deepa sits immediately to the left of Bala.", who: ["D", "B"], test: (p) => p.D + 1 === p.B },
      { text: "Charan sits immediately to the left of Esha.", who: ["C", "E"], test: (p) => p.C + 1 === p.E },
      { text: "Arun and Bala are not neighbours.", who: ["A", "B"], test: (p) => Math.abs(p.A - p.B) !== 1 },
      { text: "Farid sits at the left end.", who: ["F"], test: (p) => p.F === 1 },
    ],
  },
];

function permutations(items: string[]): string[][] {
  if (items.length <= 1) return [items];
  const out: string[][] = [];
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const p of permutations(rest)) out.push([items[i], ...p]);
  }
  return out;
}

function solveAll(pz: Puzzle): string[][] {
  return permutations(pz.people.map((p) => p.id)).filter((order) => {
    const pos: Pos = {};
    for (let i = 0; i < order.length; i++) pos[order[i]] = i + 1;
    return pz.clues.every((c) => c.test(pos));
  });
}

const colorOf = (id: string) => PCOL[Math.max(0, "ABCDEFGH".indexOf(id))];

export function SeatPuzzle() {
  const [pi, setPi] = useState("0");
  const pz = PUZZLES[Number(pi)];
  const n = pz.people.length;
  const [seats, setSeats] = useState<(string | null)[]>(() => Array<string | null>(PUZZLES[0].people.length).fill(null));
  const [sel, setSel] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const sols = useMemo(() => solveAll(pz), [pz]);

  const pos: Pos = {};
  for (let i = 0; i < seats.length; i++) {
    const id = seats[i];
    if (id) pos[id] = i + 1;
  }
  const statuses = pz.clues.map((c) => (c.who.every((w) => pos[w] !== undefined) ? (c.test(pos) ? "ok" : "bad") : "wait"));
  const placed = seats.filter((s) => s !== null).length;
  const okCount = statuses.filter((s) => s === "ok").length;
  const badCount = statuses.filter((s) => s === "bad").length;
  const bench = pz.people.filter((p) => !seats.includes(p.id));
  const nameOf = (id: string) => pz.people.find((p) => p.id === id)?.name ?? id;

  function changePuzzle(v: string) {
    setPi(v);
    setSeats(Array<string | null>(PUZZLES[Number(v)].people.length).fill(null));
    setSel(null);
    setChecked(false);
  }
  function tapSeat(i: number) {
    setChecked(false);
    if (sel) {
      const id = sel;
      setSeats((prev) => {
        const next = prev.map((s) => (s === id ? null : s));
        next[i] = id;
        return next;
      });
      setSel(null);
    } else if (seats[i]) {
      setSel(seats[i]);
    }
  }
  function sendBack() {
    const id = sel;
    setSeats((prev) => prev.map((s) => (s === id ? null : s)));
    setSel(null);
    setChecked(false);
  }

  let verdict = "";
  if (checked) {
    if (placed < n) verdict = `Place all ${n} people first (${n - placed} left).`;
    else if (badCount === 0) verdict = "Correct. Every clue is satisfied.";
    else verdict = `${badCount} clue${badCount > 1 ? "s are" : " is"} broken. Fix the red ones.`;
  }
  const selPlaced = sel !== null && seats.includes(sel);

  return (
    <Figure
      title="Seating puzzle: tap a person, then tap a seat"
      caption="Everyone faces north (up the page), so their left hand points to the left of the picture. Clues turn green when true, red when broken, grey while someone in the clue is not placed."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Puzzle"
            options={PUZZLES.map((p, i) => ({ value: String(i), label: p.label }))}
            value={pi}
            onChange={(v) => changePuzzle(v as string)}
          />
          <div className="flex flex-wrap items-end gap-2">
            <Button variant="primary" size="sm" onClick={() => setChecked(true)}>
              Check
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSeats(sols[0] ? sols[0].map((id) => id) : seats);
                setSel(null);
                setChecked(true);
              }}
            >
              Show solution
            </Button>
            <Button variant="ghost" size="sm" onClick={() => changePuzzle(pi)}>
              Reset
            </Button>
          </div>
        </ControlGrid>
      }
    >
      <div className="mb-1 text-xs" style={{ color: C.muted }}>
        North (up) ↑ &nbsp; Row of {n} seats, left to right
      </div>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {seats.map((id, i) => {
          const isSel = id !== null && id === sel;
          return (
            <button
              key={`seat-${i}`}
              type="button"
              onClick={() => tapSeat(i)}
              aria-label={id ? `Seat ${i + 1}: ${nameOf(id)}` : `Seat ${i + 1}: empty`}
              className="flex min-h-[4.75rem] flex-col items-center justify-center gap-1 rounded-lg border-2 px-0.5 py-1.5"
              style={{
                borderColor: isSel ? C.blue : C.grid,
                borderStyle: id ? "solid" : "dashed",
                backgroundColor: isSel ? `${C.blue}18` : "transparent",
              }}
            >
              <span className="text-[10px]" style={{ color: C.faint }}>
                Seat {i + 1}
              </span>
              {id ? (
                <>
                  <Dot letter={id} color={colorOf(id)} size={30} />
                  <span className="text-[11px] leading-none" style={{ color: C.text }}>
                    {nameOf(id)}
                  </span>
                </>
              ) : (
                <span className="text-lg leading-none" style={{ color: C.faint }}>
                  ↑
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex min-h-[3.25rem] flex-wrap items-center gap-2 rounded-lg border px-2 py-2" style={{ borderColor: C.grid }}>
        <span className="text-xs" style={{ color: C.muted }}>
          Waiting:
        </span>
        {bench.length === 0 && (
          <span className="text-xs" style={{ color: C.faint }}>
            everyone is seated
          </span>
        )}
        {bench.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSel(sel === p.id ? null : p.id)}
            className="flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5 text-xs"
            style={{ borderColor: sel === p.id ? C.blue : C.grid, backgroundColor: sel === p.id ? `${C.blue}18` : "transparent", color: C.text }}
          >
            <Dot letter={p.id} color={colorOf(p.id)} size={24} />
            {p.name}
          </button>
        ))}
        {selPlaced && (
          <Button variant="ghost" size="sm" onClick={sendBack}>
            Send {nameOf(sel as string)} back
          </Button>
        )}
      </div>

      <ol className="mt-3 space-y-1.5">
        {pz.clues.map((c, i) => {
          const st = statuses[i];
          const col = st === "ok" ? C.green : st === "bad" ? C.red : C.faint;
          return (
            <li
              key={c.text}
              className="flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-sm"
              style={{ borderColor: col, backgroundColor: st === "wait" ? "transparent" : `${col}1f`, color: C.text }}
            >
              <span className="mt-0.5 w-4 shrink-0 text-center font-bold" style={{ color: col }}>
                {st === "ok" ? "✓" : st === "bad" ? "✗" : "•"}
              </span>
              <span>
                <span style={{ color: C.faint }}>{i + 1}. </span>
                {c.text}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Seated" value={`${placed}/${n}`} />
          <Readout label="Clues true" value={`${okCount}/${pz.clues.length}`} color={C.green} />
          <Readout label="Clues broken" value={String(badCount)} color={badCount > 0 ? C.red : undefined} />
        </Readouts>
      </div>
      <Narration>
        {verdict ||
          (sols.length === 1
            ? "This puzzle has exactly one arrangement that fits all clues. Start with clues that fix a seat or tie two people together."
            : `${sols.length} arrangements fit these clues.`)}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: left and right                                            */
/* ------------------------------------------------------------------ */

const ARC_CX = 280;
const ARC_CY = 165;
const ARC_R = 108;

export function LeftRightFigure() {
  const [kind, setKind] = useState<Kind>("linear");
  const [flip, setFlip] = useState(false);
  const [who, setWho] = useState(0);
  const [side, setSide] = useState<Side>("left");
  const [k, setK] = useState(2);
  const [compare, setCompare] = useState(true);

  const n = kind === "linear" ? 6 : 8;
  const idx = Math.min(who, n - 1);
  const facing: Facing = kind === "linear" ? (flip ? "south" : "north") : flip ? "outward" : "centre";
  const otherFacing: Facing = kind === "linear" ? (flip ? "north" : "south") : flip ? "centre" : "outward";
  const sign = dirSign(kind, facing, side);
  const target = walk(kind, n, idx, sign, k);
  const altTarget = walk(kind, n, idx, dirSign(kind, otherFacing, side), k);

  const pt = (i: number) => {
    if (kind === "linear") return { x: 52 + i * 91, y: 118 };
    const a = (i * 2 * Math.PI) / n;
    return { x: r3(ARC_CX + ARC_R * Math.sin(a)), y: r3(ARC_CY - ARC_R * Math.cos(a)) };
  };

  const who0 = NAMES8[idx];
  let msg: string;
  if (target === null) {
    msg = `${who0} faces ${facing}. ${ruleText(kind, facing)} Going ${wayWord(kind, sign)}, the row ends before the ${ORD[k]} seat, so nobody is ${ORD[k]} to the ${side}.`;
  } else {
    msg = `${who0} faces ${facing}. ${ruleText(kind, facing)} So the ${ORD[k]} to the ${side} of ${who0} is ${NAMES8[target]}, found by going ${k} seat${k > 1 ? "s" : ""} ${wayWord(kind, sign)}.`;
  }
  if (compare) {
    const alt = altTarget === null ? "nobody" : NAMES8[altTarget];
    const same = altTarget === target;
    msg += same
      ? ` If ${who0} faced ${otherFacing} instead, the answer would be the same here.`
      : ` If ${who0} faced ${otherFacing} instead, the answer flips to ${alt}.`;
  }

  const arrowPath = (a: number, b: number, up: boolean) => {
    const p = pt(a);
    const q = pt(b);
    if (kind === "linear") {
      const dy = up ? -52 : 52;
      const y0 = p.y + (up ? -30 : 30);
      return `M ${p.x} ${y0} Q ${r3((p.x + q.x) / 2)} ${y0 + dy * 1.6} ${q.x} ${y0}`;
    }
    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;
    const pull = up ? 0.55 : 0.8;
    return `M ${p.x} ${p.y} Q ${r3(mx + (ARC_CX - mx) * pull)} ${r3(my + (ARC_CY - my) * pull)} ${q.x} ${q.y}`;
  };

  return (
    <Figure
      title="Left and right depend on the way people face"
      caption="Tap a person, pick left or right and how many seats. Turn everyone around and watch the answer flip."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Segmented
            label="Seating"
            options={[
              { value: "linear", label: "Row" },
              { value: "circular", label: "Round table" },
            ]}
            value={kind}
            onChange={(v) => setKind(v as Kind)}
          />
          <Segmented
            label="Everyone faces"
            options={
              kind === "linear"
                ? [
                    { value: "n", label: "North" },
                    { value: "s", label: "South" },
                  ]
                : [
                    { value: "n", label: "The centre" },
                    { value: "s", label: "Outward" },
                  ]
            }
            value={flip ? "s" : "n"}
            onChange={(v) => setFlip(v === "s")}
          />
          <Segmented
            label="Count to the"
            options={[
              { value: "left", label: "Left" },
              { value: "right", label: "Right" },
            ]}
            value={side}
            onChange={(v) => setSide(v as Side)}
          />
          <Slider label="How many seats" value={k} onChange={setK} min={1} max={5} step={1} format={(v) => ORD[v]} />
          <Toggle label="Show the other facing" checked={compare} onChange={setCompare} />
        </ControlGrid>
      }
    >
      <svg viewBox={kind === "linear" ? "0 0 560 230" : "0 0 560 340"} className="w-full" role="img" aria-label="People seated, with the chosen seat highlighted">
        {kind === "circular" && (
          <>
            <circle cx={ARC_CX} cy={ARC_CY} r={58} fill="none" stroke={C.grid} strokeWidth={2} />
            <text x={ARC_CX} y={ARC_CY + 4} textAnchor="middle" fontSize={12} fill={C.faint}>
              ↻ clockwise
            </text>
          </>
        )}
        {kind === "linear" && (
          <>
            <text x={10} y={20} fontSize={13} fill={C.muted}>
              North ↑
            </text>
            <text x={10} y={222} fontSize={11} fill={C.faint}>
              ← west
            </text>
            <text x={550} y={222} fontSize={11} fill={C.faint} textAnchor="end">
              east →
            </text>
          </>
        )}
        {target !== null && target !== idx && compare && altTarget !== null && altTarget !== target && (
          <path d={arrowPath(idx, altTarget, false)} fill="none" stroke={C.violet} strokeWidth={2.5} strokeDasharray="6 5" />
        )}
        {target !== null && <path d={arrowPath(idx, target, true)} fill="none" stroke={C.orange} strokeWidth={3} />}
        {Array.from({ length: n }, (_, i) => {
          const p = pt(i);
          const isSel = i === idx;
          const isT = i === target;
          const isAlt = compare && i === altTarget && altTarget !== target;
          let dx = 0;
          let dy = -1;
          if (kind === "linear") {
            dy = facing === "north" ? -1 : 1;
          } else {
            const len = Math.hypot(ARC_CX - p.x, ARC_CY - p.y);
            const s = facing === "centre" ? 1 : -1;
            dx = ((ARC_CX - p.x) / len) * s;
            dy = ((ARC_CY - p.y) / len) * s;
          }
          const stroke = isT ? C.orange : isSel ? C.blue : isAlt ? C.violet : "none";
          const lx = kind === "linear" ? p.x : r3(ARC_CX + (ARC_R + 48) * Math.sin((i * 2 * Math.PI) / n));
          const ly = kind === "linear" ? p.y + (facing === "north" ? 50 : -38) : r3(ARC_CY - (ARC_R + 48) * Math.cos((i * 2 * Math.PI) / n) + 4);
          const anchor = kind === "linear" ? "middle" : lx > ARC_CX + 20 ? "start" : lx < ARC_CX - 20 ? "end" : "middle";
          return (
            <g
              key={`p-${i}`}
              role="button"
              tabIndex={0}
              aria-label={`Choose ${NAMES8[i]}`}
              onClick={() => setWho(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") setWho(i);
              }}
              style={{ cursor: "pointer" }}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={27}
                fill={PCOL[i]}
                stroke={stroke}
                strokeWidth={isT || isSel || isAlt ? 5 : 0}
                strokeDasharray={isAlt && !isT && !isSel ? "5 4" : undefined}
              />
              <text x={p.x} y={r3(p.y + 6)} textAnchor="middle" fontSize={18} fontWeight={700} fill={textOn(PCOL[i])}>
                {NAMES8[i][0]}
              </text>
              <polygon points={tri(p.x, p.y, dx, dy, 31, 12, 8)} fill={C.ink} />
              <text x={lx} y={ly} textAnchor={anchor} fontSize={12} fill={isSel ? C.blue : C.text} fontWeight={isSel || isT ? 700 : 400}>
                {NAMES8[i]}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: C.muted }}>
        <span>
          <span style={{ color: C.blue }}>●</span> chosen person
        </span>
        <span>
          <span style={{ color: C.orange }}>●</span> the answer
        </span>
        {compare && (
          <span>
            <span style={{ color: C.violet }}>●</span> answer if they faced the other way
          </span>
        )}
        <span>▲ the way each person faces</span>
      </div>
      <Narration>{msg}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: circular table solver                                     */
/* ------------------------------------------------------------------ */

const CIDS = ["A", "B", "C", "D", "E", "F", "G"];
const CNAMES: Record<string, string> = { A: "Arun", B: "Bala", C: "Charan", D: "Deepa", E: "Esha", F: "Farid", G: "Gita" };
const CN = 7;

type CPos = Record<string, number>;
type CClue = { text: string; test: (p: CPos) => boolean };

// Seat 0 is Arun at the top; seats grow clockwise. Facing the centre: left = +1, right = -1.
const nb = (a: number, b: number) => mod(a - b, CN) === 1 || mod(b - a, CN) === 1;
const CCLUES: CClue[] = [
  { text: "Bala sits 2nd to the right of Arun.", test: (p) => p.B === mod(p.A - 2, CN) },
  { text: "Charan sits next to Bala.", test: (p) => nb(p.C, p.B) },
  { text: "Deepa sits immediately to the left of Arun.", test: (p) => p.D === mod(p.A + 1, CN) },
  { text: "Farid sits immediately to the right of Charan.", test: (p) => p.F === mod(p.C - 1, CN) },
  { text: "Esha sits next to Deepa.", test: (p) => nb(p.E, p.D) },
];
const CCASES = [
  { label: "Case 1: Charan in seat 5", test: (p: CPos) => p.C === 4 },
  { label: "Case 2: Charan in seat 7", test: (p: CPos) => p.C === 6 },
];
const CNARR = [
  "Start. Arun is fixed at the top. We fix one person because turning the whole table gives the same arrangement. The other 6 people can still sit in many ways.",
  "Clue 1 places Bala. Everyone faces the centre, so right means anticlockwise. Two seats anticlockwise from Arun is seat 6.",
  "Clue 2 makes two cases. Charan is next to Bala (seat 6), so Charan is in seat 5 or in seat 7. Keep both cases and test them with the next clues.",
  "Clue 3 places Deepa. Left is clockwise, so Deepa takes seat 2. Both cases are still alive.",
  "Clue 4: Farid is immediately to the right (anticlockwise) of Charan. Case 1: that is seat 4, which is free, so it works. Case 2: that is seat 6, where Bala sits, so Case 2 is dead.",
  "Clue 5: Esha is next to Deepa. Seats 3 and 7 are left, and only seat 3 touches Deepa. So Esha takes seat 3 and Gita seat 7. One arrangement remains.",
];

type CStep = { count: number; forced: (string | null)[]; cases: { count: number; forced: (string | null)[] }[] };

function forcedOf(list: CPos[]): (string | null)[] {
  const out: (string | null)[] = [];
  for (let s = 0; s < CN; s++) {
    const first = list.length ? CIDS.find((id) => list[0][id] === s) : undefined;
    const ok = first !== undefined && list.every((p) => p[first] === s);
    out.push(ok ? (first as string) : null);
  }
  return out;
}

const CSTEPS: CStep[] = (() => {
  let cur: CPos[] = permutations(["B", "C", "D", "E", "F", "G"]).map((o) => {
    const p: CPos = { A: 0 };
    for (let i = 0; i < o.length; i++) p[o[i]] = i + 1;
    return p;
  });
  const out: CStep[] = [];
  for (let i = 0; i <= CCLUES.length; i++) {
    if (i > 0) cur = cur.filter(CCLUES[i - 1].test);
    out.push({
      count: cur.length,
      forced: forcedOf(cur),
      cases: CCASES.map((c) => {
        const sub = cur.filter(c.test);
        return { count: sub.length, forced: forcedOf(sub) };
      }),
    });
  }
  return out;
})();

function RoundTable({ letters, size, dead, hi }: { letters: (string | null)[]; size: number; dead?: boolean; hi?: boolean[] }) {
  const cx = size / 2;
  const R = size * 0.36;
  const sr = size * 0.105;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full" style={{ maxWidth: size, opacity: dead ? 0.35 : 1 }} role="img" aria-label="Round table with seats">
      <circle cx={cx} cy={cx} r={R * 0.55} fill="none" stroke={C.grid} strokeWidth={2} />
      {letters.map((l, s) => {
        const a = (s * 2 * Math.PI) / CN;
        const x = r3(cx + R * Math.sin(a));
        const y = r3(cx - R * Math.cos(a));
        const col = l ? colorOf(l) : "transparent";
        return (
          <g key={`s-${s}`}>
            <circle
              cx={x}
              cy={y}
              r={sr}
              fill={col}
              stroke={hi && hi[s] ? C.ink : l ? "none" : C.faint}
              strokeWidth={hi && hi[s] ? 3 : 1.5}
              strokeDasharray={l ? undefined : "4 3"}
            />
            <text x={x} y={r3(y + sr * 0.38)} textAnchor="middle" fontSize={sr * 1.05} fontWeight={700} fill={l ? textOn(col) : C.faint}>
              {l ?? "?"}
            </text>
            {size > 250 && (
              <text x={x} y={r3(y + sr + 12)} textAnchor="middle" fontSize={10} fill={C.faint}>
                {`seat ${s + 1}`}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function CircleSolver() {
  const st = useStepper(CCLUES.length + 1);
  const i = Math.max(0, Math.min(st.i, CCLUES.length));
  const step = CSTEPS[i];
  const prev = CSTEPS[Math.max(0, i - 1)];
  const hi = step.forced.map((l, s) => l !== null && (i === 0 ? l === "A" : prev.forced[s] !== l));
  const showCases = i >= 2;
  const killedAt = (ci: number) => CSTEPS.findIndex((s) => s.cases[ci].count === 0);

  return (
    <Figure
      title="Round-table solver: add one clue at a time"
      caption="Seats are numbered clockwise from Arun at the top. Everyone faces the centre. A dashed ? means the clues so far do not decide that seat."
      controls={<StepControls stepper={st} />}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: C.muted }}>
        {CIDS.map((id) => (
          <span key={id} className="inline-flex items-center gap-1">
            <Dot letter={id} color={colorOf(id)} size={18} />
            {CNAMES[id]}
          </span>
        ))}
      </div>
      <div className="mt-2 grid items-start gap-3 sm:grid-cols-2">
        <div className="mx-auto w-full max-w-[19rem]">
          <RoundTable letters={step.forced} size={300} hi={hi} />
        </div>
        <ol className="space-y-1.5">
          {CCLUES.map((c, ci) => {
            const done = ci < i;
            const now = ci === i - 1;
            return (
              <li
                key={c.text}
                className="rounded-md border px-2.5 py-1.5 text-sm"
                style={{
                  borderColor: now ? C.orange : done ? C.green : C.grid,
                  backgroundColor: now ? `${C.orange}22` : done ? `${C.green}14` : "transparent",
                  color: done ? C.text : C.faint,
                  fontWeight: now ? 600 : 400,
                }}
              >
                {ci + 1}. {c.text}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs" style={{ color: C.muted }}>
        <span>Arrangements left:</span>
        {CSTEPS.map((s, si) => (
          <span key={`c-${si}`} className="inline-flex items-center gap-1.5">
            {si > 0 && <span style={{ color: C.faint }}>→</span>}
            <span
              className="rounded px-1.5 py-0.5 font-bold"
              style={{ backgroundColor: si === i ? C.ink : "transparent", color: si === i ? textOn(C.ink) : si < i ? C.text : C.faint }}
            >
              {s.count}
            </span>
          </span>
        ))}
      </div>

      {showCases && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {CCASES.map((c, ci) => {
            const info = step.cases[ci];
            const dead = info.count === 0;
            const kAt = killedAt(ci);
            return (
              <div key={c.label} className="rounded-lg border p-2" style={{ borderColor: dead ? C.red : C.grid }}>
                <div className="mb-1 flex items-center justify-between text-sm font-semibold" style={{ color: dead ? C.red : C.text }}>
                  <span>{c.label}</span>
                  <span className="text-xs font-normal" style={{ color: C.muted }}>
                    {dead ? `killed by clue ${kAt}` : `${info.count} way${info.count > 1 ? "s" : ""} left`}
                  </span>
                </div>
                <div className="mx-auto max-w-[11rem]">
                  <RoundTable letters={dead ? CSTEPS[Math.max(0, kAt - 1)].cases[ci].forced : info.forced} size={170} dead={dead} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Narration>{CNARR[i]}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: practice drill                                            */
/* ------------------------------------------------------------------ */

function ArrangementSvg({ kind, names, facing }: { kind: Kind; names: string[]; facing: Facing }) {
  const n = names.length;
  if (kind === "linear") {
    const north = facing === "north";
    return (
      <svg viewBox="0 0 400 112" className="w-full max-w-md" role="img" aria-label={`Row of ${n} people facing ${facing}`}>
        <text x={4} y={12} fontSize={11} fill={C.muted}>
          North ↑
        </text>
        {names.map((nm, i) => {
          const x = 36 + i * 66;
          const cy = 56;
          return (
            <g key={nm}>
              <circle cx={x} cy={cy} r={17} fill={PCOL[i]} />
              <text x={x} y={cy + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={textOn(PCOL[i])}>
                {nm[0]}
              </text>
              <polygon points={tri(x, cy, 0, north ? -1 : 1, 19, 9, 6)} fill={C.ink} />
              <text x={x} y={north ? 98 : 20} textAnchor="middle" fontSize={11} fill={C.text}>
                {nm}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }
  const cx = 170;
  const cy = 125;
  const R = 74;
  return (
    <svg viewBox="0 0 340 250" className="w-full max-w-sm" role="img" aria-label={`Round table of ${n} people facing ${facing}`}>
      <circle cx={cx} cy={cy} r={38} fill="none" stroke={C.grid} strokeWidth={2} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={10} fill={C.faint}>
        ↻ clockwise
      </text>
      {names.map((nm, i) => {
        const a = (i * 2 * Math.PI) / n;
        const s = Math.sin(a);
        const c = Math.cos(a);
        const x = r3(cx + R * s);
        const y = r3(cy - R * c);
        const sg = facing === "centre" ? 1 : -1;
        const lx = r3(cx + (R + 34) * s);
        const ly = r3(cy - (R + 34) * c + 4);
        return (
          <g key={nm}>
            <circle cx={x} cy={y} r={16} fill={PCOL[i]} />
            <text x={x} y={r3(y + 5)} textAnchor="middle" fontSize={14} fontWeight={700} fill={textOn(PCOL[i])}>
              {nm[0]}
            </text>
            <polygon points={tri(x, y, -s * sg, c * sg, 18, 8, 5.5)} fill={C.ink} />
            <text x={lx} y={ly} textAnchor={s > 0.3 ? "start" : s < -0.3 ? "end" : "middle"} fontSize={11} fill={C.text}>
              {nm}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function shuffled<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function genSeating(rng: Rng): DrillQuestion {
  const kind: Kind = rng() < 0.5 ? "linear" : "circular";
  const n = kind === "linear" ? 6 : pick(rng, [6, 7, 8]);
  const names = shuffled(rng, NAMES8).slice(0, n);
  const facing: Facing = kind === "linear" ? pick(rng, ["north", "south"] as const) : pick(rng, ["centre", "outward"] as const);
  const intro =
    kind === "linear"
      ? `${n} people sit in a row. All face ${facing} (${facing === "north" ? "up" : "down"} the page).`
      : `${n} people sit round a table. All face ${facing === "centre" ? "the centre" : "outward"}.`;
  const rule = ruleText(kind, facing);
  const shell = (q: string) => (
    <div>
      <ArrangementSvg kind={kind} names={names} facing={facing} />
      <p className="mt-2">{intro}</p>
      <p className="mt-1 font-semibold">{q}</p>
    </div>
  );
  const sides: Side[] = ["left", "right"];
  const combosOf = (idx: number) => {
    const out: { side: Side; k: number; t: number }[] = [];
    for (const side of sides) {
      for (let k = 1; k <= 3; k++) {
        const t = walk(kind, n, idx, dirSign(kind, facing, side), k);
        if (t !== null && t !== idx) out.push({ side, k, t });
      }
    }
    return out;
  };
  const t = ri(rng, 0, 3);

  if (t === 0) {
    const x = ri(rng, 0, n - 1);
    const c = pick(rng, combosOf(x));
    const sg = dirSign(kind, facing, c.side);
    const path: string[] = [];
    for (let s = 1; s <= c.k; s++) path.push(names[walk(kind, n, x, sg, s) as number]);
    const other = c.side === "left" ? "right" : "left";
    const wrong: string[] = [];
    for (const d of [dirSign(kind, facing, other) * c.k, sg * (c.k + 1), sg * (c.k - 1)]) {
      const w = walk(kind, n, x, d < 0 ? -1 : 1, Math.abs(d));
      if (w !== null && w !== x) wrong.push(names[w]);
    }
    const ch = choices(rng, names[c.t], [...wrong, ...shuffled(rng, names)]);
    return {
      prompt: shell(`Who is ${ORD[c.k]} to the ${c.side} of ${names[x]}?`),
      options: ch.options,
      answer: ch.answer,
      solution: `${rule} So go ${c.k} seat${c.k > 1 ? "s" : ""} ${wayWord(kind, sg)} from ${names[x]}: ${path.join(", ")}. The answer is ${names[c.t]}.`,
      shortcut: "First decide which way is left for these people. Then count seats from the named person, not from the end.",
    };
  }

  if (t === 1) {
    const dMax = kind === "linear" ? 5 : Math.floor((n - 1) / 2);
    const d = ri(rng, 2, dMax);
    let x: number;
    let y: number;
    if (kind === "linear") {
      x = ri(rng, 0, n - 1 - d);
      y = x + d;
    } else {
      x = ri(rng, 0, n - 1);
      y = mod(x + d * (rng() < 0.5 ? 1 : -1), n);
    }
    if (rng() < 0.5) [x, y] = [y, x];
    const ans = d - 1;
    const ch = choices(rng, ans, [d, d + 1, ans - 1, kind === "circular" ? n - d - 1 : d + 2]);
    return {
      prompt: shell(
        kind === "linear"
          ? `How many people sit between ${names[x]} and ${names[y]}?`
          : `How many people sit between ${names[x]} and ${names[y]}, counting the shorter way round?`
      ),
      options: ch.options,
      answer: ch.answer,
      solution: `${names[x]} and ${names[y]} are ${d} seats apart, so ${d} - 1 = ${ans} ${ans === 1 ? "person sits" : "people sit"} between them.${
        kind === "circular" ? ` (The longer way round has ${n - d - 1} people.)` : ""
      }`,
      shortcut: "People between = seat gap - 1. Do not count the two named people.",
    };
  }

  if (t === 2) {
    const dir = rng() < 0.5 ? 1 : -1;
    let x: number;
    if (kind === "linear") x = dir > 0 ? ri(rng, 0, n - 3) : ri(rng, 2, n - 1);
    else x = ri(rng, 0, n - 1);
    const mid = walk(kind, n, x, dir, 1) as number;
    const y = walk(kind, n, x, dir, 2) as number;
    const wrong = [walk(kind, n, x, -dir, 1), walk(kind, n, y, dir, 1)].filter((v): v is number => v !== null).map((v) => names[v]);
    const ch = choices(rng, names[mid], [...wrong, ...shuffled(rng, names)]);
    return {
      prompt: shell(`${names[x]} and ${names[y]} have exactly one person between them (the shorter way). Who is that person?`),
      options: ch.options,
      answer: ch.answer,
      solution: `${names[x]} and ${names[y]} are two seats apart. The seat in the middle belongs to ${names[mid]}.`,
      shortcut: "Find the two named people in the picture and read the one seat between them.",
    };
  }

  const y = ri(rng, 0, n - 1);
  const c = pick(rng, combosOf(y));
  const x = c.t;
  const opp: Side = c.side === "left" ? "right" : "left";
  const correct = `${ORD[c.k]} to the ${opp}`;
  const ch = choices(rng, correct, [`${ORD[c.k]} to the ${c.side}`, `${ORD[c.k + 1]} to the ${opp}`, `${ORD[c.k + 2]} to the ${opp}`, `${ORD[c.k + 1]} to the ${c.side}`]);
  return {
    prompt: shell(`${names[x]} is ${ORD[c.k]} to the ${c.side} of ${names[y]}. Then ${names[y]} is ___ of ${names[x]}.`),
    options: ch.options,
    answer: ch.answer,
    solution: `Everyone faces the same way, so the relation reverses: if ${names[x]} is ${ORD[c.k]} to the ${c.side} of ${names[y]}, then ${names[y]} is ${correct} of ${names[x]}.`,
    shortcut: "Same number, opposite side. Left becomes right, right becomes left.",
  };
}

export function SeatingDrill() {
  return <PracticeDrill generate={genSeating} title="Seating drill: who sits where?" caption="Each question draws a new row or round table. Read the facing rule first." />;
}
