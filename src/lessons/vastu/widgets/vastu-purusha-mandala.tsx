"use client";

import { useState } from "react";
import { ZoneMap } from "@/components/vastu/zone-map";
import { C, mix, textOn } from "@/components/viz/colors";
import { Button, Segmented, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { DIRECTION, FIT_COLOR, MANDALA_INNER, ZONE_GRID, mandalaCell, mandalaTextCell, type Verdict } from "@/lib/vastu/rules";
import type { Side, Zone } from "@/lib/vastu/types";

const IDX = Array.from({ length: 9 }, (_, i) => i);
const CELLS = IDX.flatMap((r) => IDX.map((c) => ({ r, c, cell: mandalaCell(r, c) })));
const OUTER = CELLS.filter((x) => x.cell.ring === "outer").length;
const BRAHMA = CELLS.filter((x) => x.cell.ring === "brahma").length;

const PLAIN = "#eef1f4";
const CENTRE = "#fde9b0";
const MARK = "#cfe0fb";
const VERDICT_COLOR: Record<Verdict, string> = { good: FIT_COLOR.best, mixed: FIT_COLOR.ok, bad: FIT_COLOR.never };
const VERDICT_WORD: Record<Verdict, string> = { good: "Good", mixed: "Lesser", bad: "Bad" };

const CELL = 40;
const PAD = 22;
const SIZE = PAD * 2 + CELL * 9;

/** Which share of the 81 squares is drawn: the drawing in common use, or the Brihat Samhita's own. */
type Share = "usual" | "text";

/** Names written on the board for the old text's share: Brahma and the four deities that hold three squares. */
const TEXT_LABELS: { name: string; r: number; c: number; turn?: boolean }[] = [
  { name: "Brahma", r: 4, c: 4 },
  { name: "Prithvidhara", r: 2, c: 4 },
  { name: "Vivasvan", r: 6, c: 4 },
  { name: "Aryaman", r: 4, c: 6, turn: true },
  { name: "Mitra", r: 4, c: 2, turn: true },
];

/** A north-up 9 × 9 board. Outer squares show their position number, inner blocks their names. */
function Grid9({
  fill,
  selected,
  onPick,
  dim,
  share = "usual",
}: {
  fill: (r: number, c: number) => string;
  selected: (r: number, c: number) => boolean;
  onPick: (r: number, c: number) => void;
  dim?: (r: number, c: number) => boolean;
  share?: Share;
}) {
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto block h-auto w-full" style={{ maxWidth: 440 }} role="group" aria-label="The 81-square mandala, north at the top">
      <text x={SIZE / 2} y={15} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.ink}>N ↑</text>
      <text x={SIZE / 2} y={SIZE - 6} textAnchor="middle" fontSize={13} fill={C.muted}>S</text>
      <text x={10} y={SIZE / 2 + 4} textAnchor="middle" fontSize={13} fill={C.muted}>W</text>
      <text x={SIZE - 10} y={SIZE / 2 + 4} textAnchor="middle" fontSize={13} fill={C.muted}>E</text>
      {CELLS.map(({ r, c, cell }) => {
        const color = fill(r, c);
        const old = share === "text" ? mandalaTextCell(r, c) : null;
        return (
          <g
            key={`${r}-${c}`}
            role="button"
            tabIndex={0}
            aria-label={`Row ${r + 1}, column ${c + 1}: ${old ? old.name : cell.names.join(" and ")}`}
            onClick={() => onPick(r, c)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPick(r, c);
              }
            }}
            style={{ cursor: "pointer" }}
            opacity={dim?.(r, c) ? 0.25 : 1}
          >
            <rect x={PAD + c * CELL + 1} y={PAD + r * CELL + 1} width={CELL - 2} height={CELL - 2} rx={4} fill={color} />
            {cell.pada ? (
              <text x={PAD + c * CELL + CELL / 2} y={PAD + r * CELL + CELL / 2 + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={textOn(color)}>
                {cell.pada.n}
              </text>
            ) : old?.pada ? (
              <text x={PAD + c * CELL + CELL / 2} y={PAD + r * CELL + CELL / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill={textOn(color)} opacity={0.7}>
                {old.pada.n}
              </text>
            ) : null}
          </g>
        );
      })}
      <g style={{ pointerEvents: "none" }}>
        {share === "text"
          ? TEXT_LABELS.map(({ name, r, c, turn }) => {
              const x = PAD + (c + 0.5) * CELL;
              const y = PAD + (r + 0.5) * CELL;
              return (
                <text key={name} x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.ink} transform={turn ? `rotate(-90 ${x} ${y})` : undefined}>
                  {name}
                </text>
              );
            })
          : MANDALA_INNER.map((m) => {
              const x = PAD + ((m.c0 + m.c1 + 1) / 2) * CELL;
              const y = PAD + ((m.r0 + m.r1 + 1) / 2) * CELL;
              return m.names.map((name, i) => (
                <text key={name} x={x} y={y + 4 + (i - (m.names.length - 1) / 2) * 15} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.ink}>
                  {name}
                </text>
              ));
            })}
        {CELLS.filter((x) => selected(x.r, x.c)).map(({ r, c }) => (
          <rect key={`s${r}-${c}`} x={PAD + c * CELL + 2} y={PAD + r * CELL + 2} width={CELL - 4} height={CELL - 4} rx={3} fill="none" stroke={C.ink} strokeWidth={3} />
        ))}
      </g>
    </svg>
  );
}

/* ---------------------------------------------------------------- 64 or 81 */

export function GridChoice() {
  const [n, setN] = useState<"9" | "8">("9");
  const [pick, setPick] = useState<[number, number] | null>(null);
  const size = Number(n);
  const isCentre = (r: number, c: number) => (size === 9 ? r >= 3 && r <= 5 && c >= 3 && c <= 5 : r >= 3 && r <= 4 && c >= 3 && c <= 4);
  const all = Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size] as const);
  const centreCount = all.filter(([r, c]) => isCentre(r, c)).length;
  const step = 288 / size;
  return (
    <Figure title="Two grids, one open centre" caption="Switch the grid, then tap any square.">
      <div className="flex justify-center">
        <Segmented
          options={[
            { value: "9", label: "81 squares" },
            { value: "8", label: "64 squares" },
          ]}
          value={n}
          onChange={(v) => {
            setN(v);
            setPick(null);
          }}
        />
      </div>
      <svg viewBox="0 0 320 320" className="mx-auto mt-3 block h-auto w-full" style={{ maxWidth: 340 }} role="group" aria-label={`A ${size} by ${size} grid, north at the top`}>
        <text x={160} y={12} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>N ↑</text>
        {all.map(([r, c]) => (
          <rect
            key={`${size}-${r}-${c}`}
            x={16 + c * step + 1}
            y={18 + r * step + 1}
            width={step - 2}
            height={step - 2}
            rx={3}
            fill={isCentre(r, c) ? CENTRE : PLAIN}
            stroke={pick && pick[0] === r && pick[1] === c ? C.ink : "none"}
            strokeWidth={3}
            style={{ cursor: "pointer" }}
            onClick={() => setPick([r, c])}
          />
        ))}
      </svg>
      <Readouts cols={3}>
        <Readout label="Squares in all" value={all.length} />
        <Readout label="In the centre" value={centreCount} />
        <Readout label="Outside the centre" value={all.length - centreCount} />
      </Readouts>
      <Narration>
        {pick === null
          ? "Tap a square to check whether it belongs to the open centre."
          : isCentre(pick[0], pick[1])
            ? `Centre square. It is one of the ${centreCount} squares of the Brahmasthana: keep it open and free of load.`
            : "Not a centre square. It lies outside the Brahmasthana."}
      </Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- the board */

/** The nine squares of each side on the 81-square plan, clockwise from the side's starting corner. */
const SIDE_CELLS: Record<Side, [number, number][]> = {
  E: IDX.map((i) => [i, 8]),
  S: IDX.map((i) => [8, 8 - i]),
  W: IDX.map((i) => [8 - i, 0]),
  N: IDX.map((i) => [0, i]),
};
const SIDE_NAME: Record<Side, string> = { N: "north", E: "east", S: "south", W: "west" };

/** Paler shade of a door colour: the second square of an edge deity in the old text. */
const pale = (v: Verdict) => mix(VERDICT_COLOR[v], "#ffffff", 0.72);

export function MandalaBoard() {
  const [side, setSide] = useState<"all" | Side>("all");
  const [share, setShare] = useState<Share>("usual");
  const [pick, setPick] = useState<[number, number]>([0, 8]);
  const [r, c] = pick;
  const cell = mandalaCell(r, c);
  const pada = cell.pada;
  const old = mandalaTextCell(r, c);
  const text = share === "text";
  const inSide = (row: number, col: number) => side === "all" || SIDE_CELLS[side].some(([a, b]) => a === row && b === col);
  const sideList = side === "all" ? [] : SIDE_CELLS[side].map(([a, b]) => mandalaCell(a, b).names[0]);

  return (
    <Figure
      title="Who holds each square?"
      caption="Tap any square. Green, amber and red show what the old text says about a door at an outer square. The switch shows the two ways the 81 squares are shared out: the drawing in common use, and the old text’s own."
    >
      <div className="flex flex-col items-center gap-2">
        <Segmented
          size="sm"
          options={[
            { value: "all", label: "All" },
            { value: "E", label: "East" },
            { value: "S", label: "South" },
            { value: "W", label: "West" },
            { value: "N", label: "North" },
          ]}
          value={side}
          onChange={setSide}
        />
        <Segmented
          size="sm"
          options={[
            { value: "usual", label: "Usual drawing" },
            { value: "text", label: "Old text" },
          ]}
          value={share}
          onChange={setShare}
        />
      </div>
      <div className="mt-3">
        <Grid9
          share={share}
          fill={(row, col) => {
            const x = mandalaCell(row, col);
            if (x.pada) return VERDICT_COLOR[x.pada.bs];
            if (x.ring === "brahma") return CENTRE;
            if (!text) return PLAIN;
            const o = mandalaTextCell(row, col);
            return o.pada ? pale(o.pada.bs) : o.hold === "three" ? MARK : PLAIN;
          }}
          selected={(row, col) => row === r && col === c}
          dim={(row, col) => !inSide(row, col)}
          onPick={(row, col) => setPick([row, col])}
        />
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-zinc-600">
        {(["good", "mixed", "bad"] as Verdict[]).map((v) => (
          <span key={v} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: VERDICT_COLOR[v] }} />
            {VERDICT_WORD[v]} door (old text)
          </span>
        ))}
        {text ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: pale("bad") }} />
            Paler square: the edge deity in front holds it too
          </span>
        ) : null}
      </div>
      <Readouts cols={3}>
        <Readout
          label="Held by"
          value={text ? old.name : cell.names.join(" / ")}
          sub={(text ? old.pada : pada)?.alt ? `also written ${(text ? old.pada : pada)?.alt}` : undefined}
        />
        {text ? (
          <Readout label="Squares held" value={String(old.squares)} sub={old.where} />
        ) : (
          <Readout label="Ring" value={cell.ring === "outer" ? "Outer" : cell.ring === "inner" ? "Inner" : "Brahma"} sub={cell.where} />
        )}
        <Readout
          label="Door here"
          value={pada ? VERDICT_WORD[pada.bs] : "No result"}
          color={pada ? VERDICT_COLOR[pada.bs] : undefined}
          sub={pada ? pada.result : "not an outer square"}
        />
      </Readouts>
      <Narration>
        {pada
          ? `Old text: ${pada.result.toLowerCase()}.${pada.note ? ` ${pada.note}` : ""} Present-day “32 entrance” lists ${pada.modern ? "count this position as favourable" : "do not count this position as favourable"}.${
              text ? (old.squares === 2 ? ` In the old text ${old.name} also holds the square behind this one.` : ` In the old text ${old.name} holds this one square.`) : ""
            }`
          : cell.ring === "brahma"
            ? `One of Brahma’s ${BRAHMA} squares. This is the Brahmasthana, kept open.`
            : !text
              ? "An inner square. The door results are given only for the outer ring."
              : old.pada
                ? `In the old text this square belongs to ${old.name}, the deity of the edge square in front of it. The names at positions 3 to 7 of each side hold two squares each. The door results are given only for the outer ring.`
                : old.hold === "three"
                  ? `In the old text ${old.name} holds three squares, along one side of Brahma’s block.`
                  : `In the old text ${old.name} holds this one square. Five deities at each corner hold one square each: three on the edge and two inside.`}
        {side === "all"
          ? ` The outer ring has ${OUTER} squares.`
          : ` The ${SIDE_NAME[side]} side, nine squares in order: ${sideList.join(", ")}. The ninth, ${sideList[8]}, is the corner that starts the next side.`}
      </Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- folding into nine zones */

const zoneOf = (r: number, c: number): Zone => ZONE_GRID[Math.floor(r / 3)][Math.floor(c / 3)];
const zoneName = (z: Zone) => DIRECTION[z].name;

export function FoldBoard() {
  const [folded, setFolded] = useState(false);
  const [zone, setZone] = useState<Zone>("NE");
  const inside = CELLS.filter((x) => zoneOf(x.r, x.c) === zone);
  const count = (ring: "outer" | "inner" | "brahma") => inside.filter((x) => x.cell.ring === ring).length;
  const names = [...new Set(inside.flatMap((x) => x.cell.names))];
  const info = DIRECTION[zone];
  const sizes = Object.fromEntries(
    ZONE_GRID.flat().map((z) => [z, `${CELLS.filter((x) => zoneOf(x.r, x.c) === z).length} squares`]),
  ) as Record<Zone, string>;

  return (
    <Figure title="Fold 81 squares into nine zones" caption="Tap a square or a zone, then switch the fold on and off.">
      <div className="flex justify-center">
        <Toggle label="Fold into nine zones" checked={folded} onChange={setFolded} />
      </div>
      <div className="mt-3">
        {folded ? (
          <ZoneMap size={440} value={zone} onPick={setZone} text={sizes} fill={{ C: CENTRE }} />
        ) : (
          <Grid9
            fill={(r, c) => (zoneOf(r, c) === zone ? MARK : mandalaCell(r, c).ring === "brahma" ? CENTRE : PLAIN)}
            selected={() => false}
            onPick={(r, c) => setZone(zoneOf(r, c))}
          />
        )}
      </div>
      <Readouts cols={3}>
        <Readout label="Zone" value={zone === "C" ? "Centre" : info.name} sub={info.telugu} />
        <Readout label="Squares" value={inside.length} sub={`${count("outer")} outer · ${count("inner")} inner · ${count("brahma")} Brahma`} />
        <Readout label="Guardian of the zone" value={info.lord} />
      </Readouts>
      <Narration>
        {zone === "C"
          ? `The centre zone is exactly Brahma’s block: all ${count("brahma")} squares, no one else’s.`
          : `The ${zoneName(zone).toLowerCase()} zone holds these names: ${names.join(", ")}.`}
      </Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- what may stand at the centre */

type Answer = "fine" | "out" | "differ";
const ANSWER_LABEL: Record<Answer, string> = { fine: "Fine there", out: "Keep it out", differ: "Guides differ" };

const ITEMS: { thing: string; answer: Answer; why: string }[] = [
  { thing: "A toilet", answer: "out", why: "No toilet at the centre." },
  { thing: "A courtyard open to the sky", answer: "fine", why: "A courtyard keeps the centre open." },
  { thing: "A staircase", answer: "out", why: "No staircase at the centre." },
  { thing: "A dining table", answer: "differ", why: "One guide allows it; two say to avoid it." },
  { thing: "A water tank or a pit", answer: "out", why: "No pit and no tank at the centre." },
  { thing: "A few light chairs", answer: "fine", why: "Light furniture is fine." },
  { thing: "A kitchen", answer: "out", why: "No kitchen at the centre." },
  { thing: "A pillar", answer: "differ", why: "One guide allows pillars if the middle stays clear. The usual advice is no pillars or heavy walls." },
  { thing: "A store room", answer: "out", why: "No store at the centre." },
  { thing: "A heavy cupboard or cot", answer: "out", why: "No heavy furniture: the centre carries no load." },
];

export function CentreSort() {
  const [i, setI] = useState(0);
  const [given, setGiven] = useState<Answer | null>(null);
  const [score, setScore] = useState(0);
  const done = i >= ITEMS.length;
  const item = ITEMS[Math.min(i, ITEMS.length - 1)];
  const right = given === item.answer;

  return (
    <Figure title="Can this go at the centre?" caption="Sort each thing. You get the verdict at once.">
      {done ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-lg font-semibold">
            You sorted {score} of {ITEMS.length} correctly.
          </p>
          <Button
            onClick={() => {
              setI(0);
              setGiven(null);
              setScore(0);
            }}
          >
            Sort again
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-xs text-zinc-500">
            {i + 1} of {ITEMS.length}
          </p>
          <p className="text-xl font-semibold">{item.thing}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {(Object.keys(ANSWER_LABEL) as Answer[]).map((a) => (
              <Button
                key={a}
                variant={given === a ? "primary" : "secondary"}
                disabled={given !== null && given !== a}
                onClick={() => {
                  if (given !== null) return;
                  setGiven(a);
                  if (a === item.answer) setScore((s) => s + 1);
                }}
              >
                {ANSWER_LABEL[a]}
              </Button>
            ))}
          </div>
          {given !== null ? (
            <>
              <p className="font-semibold" style={{ color: right ? FIT_COLOR.best : FIT_COLOR.never }}>
                {right ? "Correct." : `Not quite. Answer: ${ANSWER_LABEL[item.answer]}.`}
              </p>
              <p className="text-sm text-zinc-600">{item.why}</p>
              <Button
                size="sm"
                onClick={() => {
                  setI((v) => v + 1);
                  setGiven(null);
                }}
              >
                Next
              </Button>
            </>
          ) : null}
        </div>
      )}
    </Figure>
  );
}
