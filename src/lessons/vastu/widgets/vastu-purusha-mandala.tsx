"use client";

import { useState } from "react";
import { useLang, useT, type T } from "@/components/i18n/lang";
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

/** The name of a deity in the language of the page. In Telugu a door position is ఇంద్ర, the god himself ఇంద్రుడు. */
const deity = (t: T, name: string) => t(name, undefined, "pada");

/** rules.ts builds "outer ring, north side, position 3": this gives t() the sentence and its parts. */
function place(t: T, where: string): string {
  const m = /^(outer ring, |ring round Brahma, |second ring, behind |second ring, )([a-z-]+)( side, position | position | side| corner)(\d*)$/.exec(where);
  return m ? t(`${m[1]}{side}${m[3]}${m[4] ? "{n}" : ""}`, { side: t(m[2]), n: m[4] }) : t(where);
}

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
  const t = useT();
    const te = useLang() === "te";
  const size = te ? 13 : 12;
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto block h-auto w-full" style={{ maxWidth: 440 }} role="group" aria-label={t("The 81-square mandala, north at the top")}>
      <text x={SIZE / 2} y={15} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
      <text x={SIZE / 2} y={SIZE - 6} textAnchor="middle" fontSize={13} fill={C.muted}>{t("S")}</text>
      <text x={10} y={SIZE / 2 + 4} textAnchor="middle" fontSize={13} fill={C.muted}>{t("W")}</text>
            <text x={SIZE - 10} y={SIZE / 2 + 4} textAnchor="middle" fontSize={te ? 11.5 : 13} fill={C.muted}>{t("E")}</text>
      {CELLS.map(({ r, c, cell }) => {
        const color = fill(r, c);
        const old = share === "text" ? mandalaTextCell(r, c) : null;
        return (
          <g
            key={`${r}-${c}`}
            role="button"
            tabIndex={0}
            aria-label={t("Row {r}, column {c}: {name}", { r: r + 1, c: c + 1, name: old ? deity(t, old.name) : cell.names.map((x) => deity(t, x)).join(t(" and ")) })}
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
                <text key={name} x={x} y={y + 4} textAnchor="middle" fontSize={size} fontWeight={600} fill={C.ink} transform={turn ? `rotate(-90 ${x} ${y})` : undefined}>
                  {deity(t, name)}
                </text>
              );
            })
          : MANDALA_INNER.map((m) => {
              const x = PAD + ((m.c0 + m.c1 + 1) / 2) * CELL;
              const y = PAD + ((m.r0 + m.r1 + 1) / 2) * CELL;
              return m.names.map((name, i) => (
                <text key={name} x={x} y={y + 4 + (i - (m.names.length - 1) / 2) * 15} textAnchor="middle" fontSize={size} fontWeight={600} fill={C.ink}>
                  {deity(t, name)}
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
  const t = useT();
  const [n, setN] = useState<"9" | "8">("9");
  const [pick, setPick] = useState<[number, number] | null>(null);
  const size = Number(n);
  const isCentre = (r: number, c: number) => (size === 9 ? r >= 3 && r <= 5 && c >= 3 && c <= 5 : r >= 3 && r <= 4 && c >= 3 && c <= 4);
  const all = Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size] as const);
  const centreCount = all.filter(([r, c]) => isCentre(r, c)).length;
  const step = 288 / size;
  return (
    <Figure title={t("Two grids, one open centre")} caption={t("Switch the grid, then tap any square.")}>
      <div className="flex justify-center">
        <Segmented
          options={[
            { value: "9", label: t("81 squares") },
            { value: "8", label: t("64 squares") },
          ]}
          value={n}
          onChange={(v) => {
            setN(v);
            setPick(null);
          }}
        />
      </div>
      <svg viewBox="0 0 320 320" className="mx-auto mt-3 block h-auto w-full" style={{ maxWidth: 340 }} role="group" aria-label={t("A {n} by {n} grid, north at the top", { n: size })}>
        <text x={160} y={12} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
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
        <Readout label={t("Squares in all")} value={all.length} />
        <Readout label={t("In the centre")} value={centreCount} />
        <Readout label={t("Outside the centre")} value={all.length - centreCount} />
      </Readouts>
      <Narration>
        {pick === null
          ? t("Tap a square to check whether it belongs to the open centre.")
          : isCentre(pick[0], pick[1])
            ? t("Centre square. It is one of the {n} squares of the Brahmasthana: keep it open and free of load.", { n: centreCount })
            : t("Not a centre square. It lies outside the Brahmasthana.")}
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
  const t = useT();
  const [side, setSide] = useState<"all" | Side>("all");
  const [share, setShare] = useState<Share>("usual");
  const [pick, setPick] = useState<[number, number]>([0, 8]);
  const [r, c] = pick;
  const cell = mandalaCell(r, c);
  const pada = cell.pada;
  const old = mandalaTextCell(r, c);
  const text = share === "text";
  const inSide = (row: number, col: number) => side === "all" || SIDE_CELLS[side].some(([a, b]) => a === row && b === col);
  const sideList = side === "all" ? [] : SIDE_CELLS[side].map(([a, b]) => deity(t, mandalaCell(a, b).names[0]));
  const alt = (text ? old.pada : pada)?.alt;

  return (
    <Figure
      title={t("Who holds each square?")}
      caption={t(
        "Tap any square. Green, amber and red show what the old text says about a door at an outer square. The switch shows the two ways the 81 squares are shared out: the drawing in common use, and the old text’s own.",
      )}
    >
      <div className="flex flex-col items-center gap-2">
        <Segmented
          size="sm"
          options={[
            { value: "all", label: t("All") },
            { value: "E", label: t("East") },
            { value: "S", label: t("South") },
            { value: "W", label: t("West") },
            { value: "N", label: t("North") },
          ]}
          value={side}
          onChange={setSide}
        />
        <Segmented
          size="sm"
          options={[
            { value: "usual", label: t("Usual drawing") },
            { value: "text", label: t("Old text") },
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
            {t("{verdict} door (old text)", { verdict: t(VERDICT_WORD[v]) })}
          </span>
        ))}
        {text ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: pale("bad") }} />
            {t("Paler square: the edge deity in front holds it too")}
          </span>
        ) : null}
      </div>
      <Readouts cols={3}>
        <Readout
          label={t("Held by")}
          value={text ? deity(t, old.name) : cell.names.map((x) => deity(t, x)).join(" / ")}
          sub={alt ? t("also written {name}", { name: deity(t, alt) }) : undefined}
        />
        {text ? (
          <Readout label={t("Squares held")} value={String(old.squares)} sub={place(t, old.where)} />
        ) : (
          <Readout label={t("Ring")} value={t(cell.ring === "outer" ? "Outer" : cell.ring === "inner" ? "Inner" : "Brahma")} sub={place(t, cell.where)} />
        )}
        <Readout
          label={t("Door here")}
          value={t(pada ? VERDICT_WORD[pada.bs] : "No result")}
          color={pada ? VERDICT_COLOR[pada.bs] : undefined}
          sub={t(pada ? pada.result : "not an outer square")}
        />
      </Readouts>
      <Narration>
        {pada
          ? [
              t("Old text: {result}.", { result: t(pada.result).toLowerCase() }),
              pada.note && t(pada.note),
              t(pada.modern ? "Present-day “32 entrance” lists count this position as favourable." : "Present-day “32 entrance” lists do not count this position as favourable."),
              text &&
                t(old.squares === 2 ? "In the old text {name} also holds the square behind this one." : "In the old text {name} holds this one square.", { name: deity(t, old.name) }),
            ]
              .filter(Boolean)
              .join(" ")
          : cell.ring === "brahma"
            ? t("One of Brahma’s {n} squares. This is the Brahmasthana, kept open.", { n: BRAHMA })
            : !text
              ? t("An inner square. The door results are given only for the outer ring.")
              : old.pada
                ? t(
                    "In the old text this square belongs to {name}, the deity of the edge square in front of it. The names at positions 3 to 7 of each side hold two squares each. The door results are given only for the outer ring.",
                    { name: deity(t, old.name) },
                  )
                : old.hold === "three"
                  ? t("In the old text {name} holds three squares, along one side of Brahma’s block.", { name: deity(t, old.name) })
                  : t("In the old text {name} holds this one square. Five deities at each corner hold one square each: three on the edge and two inside.", { name: deity(t, old.name) })}{" "}
        {side === "all"
          ? t("The outer ring has {n} squares.", { n: OUTER })
          : t("The {side} side, nine squares in order: {names}. The ninth, {last}, is the corner that starts the next side.", {
              side: t(SIDE_NAME[side]),
              names: sideList.join(", "),
              last: sideList[8],
            })}
      </Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- folding into nine zones */

const zoneOf = (r: number, c: number): Zone => ZONE_GRID[Math.floor(r / 3)][Math.floor(c / 3)];
const zoneName = (z: Zone) => DIRECTION[z].name;

export function FoldBoard() {
  const t = useT();
  const te = useLang() === "te";
  const [folded, setFolded] = useState(false);
  const [zone, setZone] = useState<Zone>("NE");
  const inside = CELLS.filter((x) => zoneOf(x.r, x.c) === zone);
  const count = (ring: "outer" | "inner" | "brahma") => inside.filter((x) => x.cell.ring === ring).length;
  const names = [...new Set(inside.flatMap((x) => x.cell.names))];
  const info = DIRECTION[zone];
  const sizes = Object.fromEntries(
    ZONE_GRID.flat().map((z) => [z, t("{n} squares", { n: CELLS.filter((x) => zoneOf(x.r, x.c) === z).length })]),
  ) as Record<Zone, string>;

  return (
    <Figure title={t("Fold 81 squares into nine zones")} caption={t("Tap a square or a zone, then switch the fold on and off.")}>
      <div className="flex justify-center">
        <Toggle label={t("Fold into nine zones")} checked={folded} onChange={setFolded} />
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
        <Readout label={t("Zone")} value={t(info.name)} sub={te ? <span lang="en">{info.name}</span> : <span lang="te">{info.telugu}</span>} />
        <Readout label={t("Squares")} value={inside.length} sub={t("{outer} outer · {inner} inner · {brahma} Brahma", { outer: count("outer"), inner: count("inner"), brahma: count("brahma") })} />
        <Readout label={t("Guardian of the zone")} value={t(info.lord)} />
      </Readouts>
      <Narration>
        {zone === "C"
          ? t("The centre zone is exactly Brahma’s block: all {n} squares, no one else’s.", { n: count("brahma") })
          : t("The {zone} zone holds these names: {names}.", { zone: t(zoneName(zone)).toLowerCase(), names: names.map((x) => deity(t, x)).join(", ") })}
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
  const t = useT();
  const [i, setI] = useState(0);
  const [given, setGiven] = useState<Answer | null>(null);
  const [score, setScore] = useState(0);
  const done = i >= ITEMS.length;
  const item = ITEMS[Math.min(i, ITEMS.length - 1)];
  const right = given === item.answer;

  return (
    <Figure title={t("Can this go at the centre?")} caption={t("Sort each thing. You get the verdict at once.")}>
      {done ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <p className="text-lg font-semibold">
            {t("You sorted {n} of {all} correctly.", { n: score, all: ITEMS.length })}
          </p>
          <Button
            onClick={() => {
              setI(0);
              setGiven(null);
              setScore(0);
            }}
          >
            {t("Sort again")}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-xs text-zinc-500">
            {t("{n} of {all}", { n: i + 1, all: ITEMS.length })}
          </p>
          <p className="text-xl font-semibold">{t(item.thing)}</p>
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
                {t(ANSWER_LABEL[a])}
              </Button>
            ))}
          </div>
          {given !== null ? (
            <>
              <p className="font-semibold" style={{ color: right ? FIT_COLOR.best : FIT_COLOR.never }}>
                {right ? t("Correct.") : t("Not quite. Answer: {answer}.", { answer: t(ANSWER_LABEL[item.answer]) })}
              </p>
              <p className="text-sm text-zinc-600">{t(item.why)}</p>
              <Button
                size="sm"
                onClick={() => {
                  setI((v) => v + 1);
                  setGiven(null);
                }}
              >
                {t("Next")}
              </Button>
            </>
          ) : null}
        </div>
      )}
    </Figure>
  );
}
