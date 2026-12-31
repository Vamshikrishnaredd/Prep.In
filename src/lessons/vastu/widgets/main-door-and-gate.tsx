"use client";

import { useState } from "react";
import { useLang, useT, type T } from "@/components/i18n/lang";
import { C, textOn } from "@/components/viz/colors";
import { Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { mix } from "@/lib/i18n";
import {
  DOOR_CENTRE,
  FIT_COLOR,
  PADAS,
  doorSpan,
  ftIn,
  isUccha,
  ninthAt,
  padaRange,
  readDoor,
  type Verdict,
} from "@/lib/vastu/rules";
import type { Side } from "@/lib/vastu/types";

const SIDE_OPTIONS: { value: Side; label: string }[] = [
  { value: "N", label: "North" },
  { value: "E", label: "East" },
  { value: "S", label: "South" },
  { value: "W", label: "West" },
];
const SIDE_NAME: Record<Side, string> = { N: "north", E: "east", S: "south", W: "west" };
const CORNER_NAME: Record<Side, string> = { N: "north-west", E: "north-east", S: "south-east", W: "south-west" };
const VERDICT_COLOR: Record<Verdict, string> = { good: FIT_COLOR.good, mixed: FIT_COLOR.ok, bad: FIT_COLOR.never };
const VERDICT_WORD: Record<Verdict, string> = { good: "good", mixed: "lesser", bad: "bad" };
const CORNER_SQUARE = "#d4d4d8";

/** The name of a door position in the language of the page. In Telugu a position is ఇంద్ర, the god himself ఇంద్రుడు. */
const deity = (t: T, name: string) => t(name, undefined, "pada");
const sideOptions = (t: T) => SIDE_OPTIONS.map((o) => ({ value: o.value, label: t(o.label) }));

const r2 = (v: number) => Math.round(v * 100) / 100;
/** South and west padas are counted from the far end of the wall, so the distance flips. */
const flips = (side: Side) => side === "S" || side === "W";
/** Turns a fraction from the counting corner into a fraction from the wall's start (and back again). */
const flip = (side: Side, t: number) => (flips(side) ? 1 - t : t);

/* ------------------------------------------------------------------ the wall drawing */

/**
 * One wall, north up. North and south walls lie flat (west on the left); east and west walls stand (north at the top).
 * `from`, `to` and `centre` are fractions from the wall's start.
 */
function WallStrip({ side, cut, door, centre }: { side: Side; cut: 8 | 9; door?: [number, number]; centre: number }) {
  const t = useT();
  const te = useLang() === "te";
  const flat = side === "N" || side === "S";
  const len = 300;
  const a0 = flat ? 20 : 34;
  const c0 = flat ? 66 : 150;
  const thick = 40;
  const along = (u: number) => r2(a0 + u * len);
  const rect = (t0: number, t1: number, c: number, h: number) =>
    flat
      ? { x: along(t0), y: c, width: r2((t1 - t0) * len), height: h }
      : { x: c, y: along(t0), width: h, height: r2((t1 - t0) * len) };

  const cells = Array.from({ length: cut }, (_, i) => {
    const n = i + 1;
    const lo = flips(side) ? 1 - n / cut : (n - 1) / cut;
    const pada = n <= 8 ? PADAS[side][n - 1] : null;
    return { n, lo, hi: lo + 1 / cut, color: pada ? VERDICT_COLOR[pada.bs] : CORNER_SQUARE };
  });

  const [bandA, bandB] = DOOR_CENTRE[side];
  const exA = side === "N" || side === "S" ? 0.5 : 0;
  // The outside of the house: above a north wall, below a south wall, right of an east wall, left of a west wall.
  const outer = side === "N" || side === "W" ? c0 - 12 : c0 + thick + 12;
  const inner = side === "N" || side === "W" ? c0 + thick + 2 : c0 - (flat ? 34 : 112);
  const startName = flat ? (side === "N" ? "NW" : "SW") : side === "E" ? "NE" : "NW";
  const endName = flat ? (side === "N" ? "NE" : "SE") : side === "E" ? "SE" : "SW";

  return (
    <svg
      viewBox={flat ? "0 0 340 176" : "0 0 340 356"}
      className="mx-auto block h-auto w-full"
      style={{ maxWidth: flat ? 520 : 360 }}
      role="img"
      aria-label={t("The {side} wall cut in {n}, north at the top", { side: t(SIDE_NAME[side]), n: cut })}
    >
            <text x={flat ? 170 : 13} y={14} textAnchor={flat ? "middle" : "start"} fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
      {flat ? (
        <>
          <rect x={a0} y={inner} width={len} height={32} fill="#f4f4f5" />
          <text x={170} y={inner + 20} textAnchor="middle" fontSize={te ? 12.5 : 11} fill={C.muted}>{t("inside the house")}</text>
        </>
      ) : (
        <>
          <rect x={inner} y={a0} width={110} height={len} fill="#f4f4f5" />
          <text x={inner + 55} y={a0 + len / 2 + 4} textAnchor="middle" fontSize={te ? 12.5 : 11} fill={C.muted}>{t("inside the house")}</text>
        </>
      )}
      {cells.map((cell) => {
        const mid = along((cell.lo + cell.hi) / 2);
        return (
          <g key={cell.n}>
            <rect {...rect(cell.lo, cell.hi, c0, thick)} fill={cell.color} stroke="#ffffff" strokeWidth={1.5} />
            <text
              x={flat ? mid : c0 + 9}
              y={flat ? c0 + 13 : mid + 4}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              fill={textOn(cell.color)}
            >
              {cell.n}
            </text>
          </g>
        );
      })}
      {/* exalted half, drawn outside the house */}
      {flat ? (
        <>
          <line x1={along(exA)} y1={outer} x2={along(exA + 0.5)} y2={outer} stroke={C.violet} strokeWidth={5} />
          <text x={along(exA + 0.25)} y={side === "N" ? outer - 8 : outer + 17} textAnchor="middle" fontSize={te ? 12.5 : 11} fontWeight={600} fill={C.violet}>
            {t("exalted half (ఉచ్చ)")}
          </text>
        </>
      ) : (
        <>
          <line x1={outer} y1={along(exA)} x2={outer} y2={along(exA + 0.5)} stroke={C.violet} strokeWidth={5} />
          <text
            transform={`translate(${side === "E" ? outer + 16 : outer - 9} ${along(exA + 0.25)}) rotate(-90)`}
            textAnchor="middle"
            fontSize={te ? 12.5 : 11}
            fontWeight={600}
            fill={C.violet}
          >
            {t("exalted half (ఉచ్చ)")}
          </text>
        </>
      )}
      {/* the band where the three readings agree: cut in eight, cut in nine, exalted half */}
      <rect {...rect(bandA, bandB, c0 - 4, thick + 8)} fill="none" stroke={C.ink} strokeWidth={2} strokeDasharray="4 2" />
      {door ? <rect {...rect(door[0], door[1], c0 + 17, 18)} fill="#ffffff" fillOpacity={0.88} stroke={C.ink} strokeWidth={1.5} /> : null}
      {flat ? (
        <line x1={along(centre)} y1={c0 + 14} x2={along(centre)} y2={c0 + thick + 4} stroke={C.ink} strokeWidth={2.5} />
      ) : (
        <line x1={c0 + 14} y1={along(centre)} x2={c0 + thick + 4} y2={along(centre)} stroke={C.ink} strokeWidth={2.5} />
      )}
      {flat ? (
        <>
          <text x={a0} y={170} textAnchor="start" fontSize={12} fontWeight={700} fill={C.ink}>{te ? t("{c} corner", { c: t(startName) }) : <>{startName} corner</>}</text>
          <text x={a0 + len} y={170} textAnchor="end" fontSize={12} fontWeight={700} fill={C.ink}>{te ? t("{c} corner", { c: t(endName) }) : <>{endName} corner</>}</text>
        </>
      ) : (
        <>
          <text x={c0 + thick / 2} y={a0 - 8} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink}>{te ? t("{c} corner", { c: t(startName) }) : <>{startName} corner</>}</text>
          <text x={c0 + thick / 2} y={a0 + len + 17} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink}>{te ? t("{c} corner", { c: t(endName) }) : <>{endName} corner</>}</text>
        </>
      )}
    </svg>
  );
}

function StripKey() {
  const t = useT();
  return (
    <p className="text-center text-xs text-zinc-600">
      {t("Squares: green = good in the old text, amber = lesser, red = bad. Dashed box = where the three readings agree (cut in eight, cut in nine, Telugu half). Numbers are counted clockwise.")}
    </p>
  );
}

/* ------------------------------------------------------------------ 1. the 32 padas */

export function PadaRing() {
  const t = useT();
  const te = useLang() === "te";
  const [side, setSide] = useState<Side>("N");
  const [n, setN] = useState(1);
  const [list, setList] = useState<"old" | "modern">("old");
  const [halves, setHalves] = useState(false);
  const pada = PADAS[side][n - 1];
  const count = (["N", "E", "S", "W"] as Side[]).reduce(
    (sum, s) => sum + PADAS[s].filter((p) => (list === "old" ? p.bs === "good" : p.modern)).length,
    0,
  );
  const cellRect = (s: Side, num: number) => {
    const [a] = padaRange(s, num);
    const u = 50 + a * 240;
    if (s === "N") return { x: u, y: 20, width: 30, height: 30 };
    if (s === "S") return { x: u, y: 290, width: 30, height: 30 };
    if (s === "E") return { x: 290, y: u, width: 30, height: 30 };
    return { x: 20, y: u, width: 30, height: 30 };
  };

  return (
    <Figure title={t("Tap any of the 32 door positions")} caption={t("{n} of the 32 are good in the list shown.", { n: count })}>
      <div className="mb-3 flex flex-col items-center gap-2">
        <Segmented
          options={[
            { value: "old", label: t("Old text") },
            { value: "modern", label: t("Present-day lists") },
          ]}
          value={list}
          onChange={setList}
        />
        <Toggle label={t("Show the exalted halves")} checked={halves} onChange={setHalves} />
      </div>
      <svg viewBox="0 0 340 340" className="mx-auto block h-auto w-full" style={{ maxWidth: 420 }} role="group" aria-label={t("32 door positions round a house, north at the top")}>
        <text x={170} y={14} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <text x={170} y={336} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.muted}>{t("S")}</text>
        <text x={9} y={174} textAnchor="middle" fontSize={12} fontWeight={600} fill={C.muted}>{t("W")}</text>
        <text x={331} y={174} textAnchor="middle" fontSize={te ? 10.5 : 12} fontWeight={600} fill={C.muted}>{t("E")}</text>
        <rect x={50} y={50} width={240} height={240} fill="#f4f4f5" />
        <text x={170} y={164} textAnchor="middle" fontSize={13} fontWeight={600} fill={C.muted}>{t("the house")}</text>
        <text x={170} y={184} textAnchor="middle" fontSize={te ? 12 : 11} fill={C.muted}>{t("count runs clockwise ↻")}</text>
        <text x={te ? 25 : 35} y={39} textAnchor="middle" fontSize={te ? 10 : 11} fill={C.muted}>{t("NW")}</text>
        <text x={te ? 315 : 305} y={39} textAnchor="middle" fontSize={te ? 10 : 11} fill={C.muted}>{t("NE")}</text>
        <text x={te ? 25 : 35} y={309} textAnchor="middle" fontSize={te ? 10 : 11} fill={C.muted}>{t("SW")}</text>
        <text x={te ? 315 : 305} y={309} textAnchor="middle" fontSize={te ? 10 : 11} fill={C.muted}>{t("SE")}</text>
        {(["N", "E", "S", "W"] as Side[]).map((s) =>
          PADAS[s].map((p) => {
            const box = cellRect(s, p.n);
            const color = VERDICT_COLOR[list === "old" ? p.bs : p.modern ? "good" : "bad"];
            const picked = s === side && p.n === n;
            const pick = () => {
              setSide(s);
              setN(p.n);
            };
            return (
              <g
                key={`${s}${p.n}`}
                role="button"
                tabIndex={0}
                aria-label={t("{side} position {n}, {name}", { side: t(SIDE_NAME[s]), n: p.n, name: deity(t, p.deity) })}
                onClick={pick}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    pick();
                  }
                }}
                style={{ cursor: "pointer" }}
              >
                <rect {...box} fill={color} stroke={picked ? C.ink : "#ffffff"} strokeWidth={picked ? 3 : 1} />
                <text x={box.x + 15} y={box.y + 19} textAnchor="middle" fontSize={12} fontWeight={700} fill={textOn(color)}>
                  {p.n}
                </text>
              </g>
            );
          }),
        )}
        {halves ? (
          <g stroke={C.violet} strokeWidth={6}>
            <line x1={170} y1={55} x2={290} y2={55} />
            <line x1={285} y1={50} x2={285} y2={170} />
            <line x1={170} y1={285} x2={290} y2={285} />
            <line x1={55} y1={50} x2={55} y2={170} />
          </g>
        ) : null}
      </svg>
      <div className="mt-3 rounded-xl border border-zinc-200 p-3 text-sm" aria-live="polite">
        <p className="font-semibold" style={{ color: C.ink }}>
          {te ? (
            <>
              {t("{side} side, position {n}: {name}", { side: t(SIDE_NAME[side]), n, name: deity(t, pada.deity) })}
              {pada.alt ? ` ${t("(also called {name})", { name: deity(t, pada.alt) })}` : ""}
            </>
          ) : (
            <>
              {SIDE_NAME[side][0].toUpperCase() + SIDE_NAME[side].slice(1)} {n}: {pada.deity}
              {pada.alt ? ` (also called ${pada.alt})` : ""}
            </>
          )}
        </p>
        <p className="mt-1">
          {te ? (
            mix(t("The old text’s result for a door here: {result} ({verdict})."), {
              result: <strong>{t(pada.result)}</strong>,
              verdict: t(VERDICT_WORD[pada.bs]),
            })
          ) : (
            <>
              The old text&apos;s result for a door here: <strong>{pada.result}</strong> ({VERDICT_WORD[pada.bs]}).
            </>
          )}
          {pada.note ? ` ${t(pada.note)}` : ""}
        </p>
        <p className="mt-1">
          {te ? t(pada.modern ? "Present-day lists: counted as good." : "Present-day lists: not counted as good.") : <>Present-day lists: {pada.modern ? "counted as good" : "not counted as good"}.</>}
        </p>
        <p className="mt-1">
          {te ? t(pada.uccha ? "Telugu halves: exalted half." : "Telugu halves: the other half.") : <>Telugu halves: {pada.uccha ? "exalted half" : "the other half"}.</>}
        </p>
        <p className="mt-1 text-zinc-600">
          {te ? (
            t("It covers {from}% to {to}% of the wall, measured from the {side} corner.", { from: (n - 1) * 12.5, to: n * 12.5, side: t(CORNER_NAME[side]) })
          ) : (
            <>
              It covers {(n - 1) * 12.5}% to {n * 12.5}% of the wall, measured from the {CORNER_NAME[side]} corner.
            </>
          )}
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. slide the door */

export function DoorStrip() {
  const t = useT();
  const te = useLang() === "te";
  const [side, setSide] = useState<Side>("W");
  const [wall, setWall] = useState(24);
  const [width, setWidth] = useState(3.5);
  const [pos, setPos] = useState(31);

  // distance of the door's centre from the counting corner, kept on the wall
  const c = Math.min(wall - width / 2, Math.max(width / 2, (pos / 100) * wall));
  const fromStart = flips(side) ? wall - c : c;
  const from = fromStart - width / 2;
  const to = fromStart + width / 2;
  const read = readDoor(side, wall, from, to);
  const [a, b] = DOOR_CENTRE[side];
  const inBand = read.centre >= a - 1e-9 && read.centre <= b + 1e-9;
  const eightGood = read.centrePada.bs === "good";
  const nineGood = read.ninthDeity?.bs === "good";
  const score = [eightGood, nineGood, read.uccha].filter(Boolean).length;
  const atCorner = c - width / 2 < 0.01 || wall - c - width / 2 < 0.01;
  // The exact middle is the cut line between the two halves. Facts file: one Telugu column allows a door there, most guides avoid it.
  const onMiddle = Math.abs(read.centre - 0.5) < 1e-6;

  let tone: string = FIT_COLOR.never;
  let verdict = "None of the three readings above accepts this spot.";
  if (inBand) {
    tone = FIT_COLOR.best;
    verdict = "All three readings agree here.";
  } else if (score === 3) {
    tone = FIT_COLOR.good;
    verdict = "All three say yes, but the centre is at the very edge. Move it inside the dashed box for some margin.";
  } else if (score === 2) {
    tone = FIT_COLOR.ok;
    verdict = "Two readings say yes, one says no.";
  } else if (score === 1) {
    tone = FIT_COLOR.avoid;
    verdict = "Only one reading says yes.";
  }

  return (
    <Figure title={t("Slide the door along the wall")} caption={t("The verdict follows the centre line of the door (the short black mark).")}>
      <div className="mb-3 flex justify-center">
        <Segmented options={sideOptions(t)} value={side} onChange={setSide} label={t("Wall")} />
      </div>
      <WallStrip side={side} cut={8} door={[from / wall, to / wall]} centre={read.centre} />
      <StripKey />
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Slider
          label={t("Door centre from the {side} corner", { side: t(CORNER_NAME[side]) })}
          value={pos}
          onChange={setPos}
          min={0}
          max={100}
          step={0.5}
          format={() => ftIn(c)}
        />
        <Slider label={t("Wall length")} value={wall} onChange={setWall} min={18} max={48} step={1} format={ftIn} />
        <Slider label={t("Door width")} value={width} onChange={setWidth} min={3} max={5} step={0.25} format={ftIn} />
      </div>
      <Readouts cols={3}>
        <Readout label={t("Cut in eight")} value={deity(t, read.centrePada.deity)} sub={t("position {n}: {verdict}", { n: read.centrePada.n, verdict: t(VERDICT_WORD[read.centrePada.bs]) })} />
        <Readout
          label={t("Cut in nine")}
          value={read.ninthDeity ? deity(t, read.ninthDeity.deity) : t("Corner square")}
          sub={read.ninthDeity ? t("square {n}: {verdict}", { n: read.ninth, verdict: t(VERDICT_WORD[read.ninthDeity.bs]) }) : t("belongs to the next side")}
        />
        <Readout
          label={t("Telugu half")}
          value={t(onMiddle ? "On the middle line" : read.uccha ? "Exalted" : "Not exalted")}
          sub={onMiddle ? t("one Telugu column allows it; most guides avoid it") : te ? t(read.uccha ? "exalted half" : "the other half") : read.uccha ? "ఉచ్చ" : "నీచ"}
        />
      </Readouts>
      <p className="mt-3 rounded-xl border-l-4 bg-zinc-50 p-3 text-sm font-medium" style={{ borderColor: tone }} aria-live="polite">
        {t(verdict)}
        {onMiddle ? " " + t("The middle line is counted as a no here, because most guides avoid it.") : ""}
        {atCorner ? " " + t("The door is at the exact corner, which guides say to avoid.") : ""}
      </p>
      <p className="mt-2 text-sm text-zinc-600">
        {te ? (
          [
            t("The door touches: {list}.", { list: read.padas.map((p) => t("{name} {n} (about {share}%)", { name: deity(t, p.pada.deity), n: p.n, share: Math.round(p.share * 100) })).join(", ") }),
            t("Old text result at the centre: {result}.", { result: t(read.centrePada.result) }),
            t(read.centrePada.modern ? "Present-day lists: good." : "Present-day lists: not good."),
          ].join(" ")
        ) : (
          <>
            The door touches: {read.padas.map((p) => `${p.pada.deity} ${p.n} (about ${Math.round(p.share * 100)}%)`).join(", ")}.
            Old text result at the centre: {read.centrePada.result}. Present-day lists:{" "}
            {read.centrePada.modern ? "good" : "not good"}.
          </>
        )}
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. eight or nine */

export function EightOrNine() {
  const t = useT();
  const [side, setSide] = useState<Side>("E");
  const [cut, setCut] = useState<"8" | "9">("8");
  const [pos, setPos] = useState(47);

  const at = flip(side, pos / 100);
  const eight = readDoor(side, 1, at, at).centrePada;
  const ninth = ninthAt(side, at);
  const nine = ninth <= 8 ? PADAS[side][ninth - 1] : null;
  const same = nine?.n === eight.n;

  return (
    <Figure title={t("Cut the wall in eight, then in nine")} caption={t("Move the mark. Then switch the grid and watch the borders shift.")}>
      <div className="mb-3 flex flex-col items-center gap-2">
        <Segmented options={sideOptions(t)} value={side} onChange={setSide} label={t("Wall")} />
        <Segmented
          options={[
            { value: "8", label: t("Eight parts") },
            { value: "9", label: t("Nine parts") },
          ]}
          value={cut}
          onChange={setCut}
        />
      </div>
      <WallStrip side={side} cut={cut === "8" ? 8 : 9} centre={at} />
      <StripKey />
      {cut === "9" ? <p className="text-center text-xs text-zinc-600">{t("The grey ninth square is the corner that starts the next side.")}</p> : null}
      <div className="mt-3">
        <Slider
          label={t("Door centre from the {side} corner", { side: t(CORNER_NAME[side]) })}
          value={pos}
          onChange={setPos}
          min={0.5}
          max={99.5}
          step={0.5}
          format={(v) => t("{n}% of the wall", { n: v })}
        />
      </div>
      <Readouts cols={3}>
        <Readout label={t("In eight")} value={deity(t, eight.deity)} sub={t(VERDICT_WORD[eight.bs])} />
        <Readout label={t("In nine")} value={nine ? deity(t, nine.deity) : t("Corner")} sub={t(nine ? VERDICT_WORD[nine.bs] : "next side's square")} />
        <Readout label={t("Half")} value={t(isUccha(side, at) ? "Exalted" : "Not exalted")} />
      </Readouts>
      <p className="mt-3 text-sm font-medium" aria-live="polite">
        {t(same ? "Both grids give the same deity here." : "The two grids disagree here.")}
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. door finder */

export function DoorFinder() {
  const t = useT();
  const te = useLang() === "te";
  const [side, setSide] = useState<Side>("N");
  const [wall, setWall] = useState(30);
  const [width, setWidth] = useState(3.5);

  const span = doorSpan(side, wall, width);
  // the same door and band, measured from the counting corner
  const near = span ? (flips(side) ? wall - span[1] : span[0]) : 0;
  const far = span ? (flips(side) ? wall - span[0] : span[1]) : 0;
  const [a, b] = DOOR_CENTRE[side];
  const bandLo = (flips(side) ? 1 - b : a) * wall;
  const bandHi = (flips(side) ? 1 - a : b) * wall;
  const read = span ? readDoor(side, wall, span[0], span[1]) : null;
  const spill = read ? read.padas.filter((p) => p.n !== read.centrePada.n) : [];

  return (
    <Figure
      title={t("Find the door position on your wall")}
      caption={t("Use the full length of the side of the house that holds the main door, from corner to corner. Whether to measure on the outside or the inside of the walls could not be confirmed.")}
    >
      <div className="mb-3 flex justify-center">
        <Segmented options={sideOptions(t)} value={side} onChange={setSide} label={t("Wall")} />
      </div>
      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <Slider label={t("Wall length")} value={wall} onChange={setWall} min={16} max={60} step={1} format={ftIn} />
        <Slider label={t("Door width")} value={width} onChange={setWidth} min={2.5} max={5} step={0.25} format={ftIn} />
      </div>
      {span && read ? (
        <>
          <WallStrip side={side} cut={8} door={[span[0] / wall, span[1] / wall]} centre={read.centre} />
          <StripKey />
          <Readouts cols={3}>
            <Readout label={t("Door starts")} value={ftIn(near)} sub={t("from the {side} corner", { side: t(CORNER_NAME[side]) })} />
            <Readout label={t("Door centre")} value={ftIn((near + far) / 2)} sub={t("allowed {from} to {to}", { from: ftIn(bandLo), to: ftIn(bandHi) })} />
            <Readout label={t("Door ends")} value={ftIn(far)} sub={t("from the {side} corner", { side: t(CORNER_NAME[side]) })} />
          </Readouts>
          <p className="mt-3 text-sm" aria-live="polite">
            {te ? (
              mix(t("The centre is in {name} ({n})."), { name: <strong>{deity(t, read.centrePada.deity)}</strong>, n: read.centrePada.n })
            ) : (
              <>
                The centre is in <strong>{read.centrePada.deity}</strong> ({read.centrePada.n}).
              </>
            )}{" "}
            {spill.length === 0
              ? t("The whole door stays inside this one position.")
              : t("The edges also reach {list}. This is why the rule is applied to the centre line.", {
                  list: spill.map((p) => t("{name} ({n}, {verdict} in the old text)", { name: deity(t, p.pada.deity), n: p.n, verdict: t(VERDICT_WORD[p.pada.bs]) })).join(t(" and ")),
                })}
          </p>
        </>
      ) : (
        <p className="text-sm font-medium" aria-live="polite">{t("A door this wide cannot have its centre in the agreed band on this wall.")}</p>
      )}
    </Figure>
  );
}
