"use client";

import { useState } from "react";
import { useLang, useT } from "@/components/i18n/lang";
import { ZoneMap } from "@/components/vastu/zone-map";
import { C } from "@/components/viz/colors";
import { Button, Slider } from "@/components/viz/controls";
import { Figure } from "@/components/viz/figure";
import { DIRECTION, FACING_NAME, FACING_RANK, FACING_TELUGU, ZONE_GRID } from "@/lib/vastu/rules";
import type { Side, Zone } from "@/lib/vastu/types";

const ZONES: Zone[] = ZONE_GRID.flat();
const SIDES: Side[] = ["N", "E", "S", "W"];

/* ------------------------------------------------------------------ 1. tap a zone */

const ELEMENT_FILL: Partial<Record<Zone, string>> = { NE: "#bfdcf5", SE: "#f8c9b4", SW: "#e3d0a8", NW: "#d3ece4", C: "#e4dbf5" };
/** "Water (jala)" → "Water". */
const elementWord = (z: Zone) => DIRECTION[z].element?.split(" ")[0] ?? "";
/** Caveats from docs/vastu-facts.md that the lists in DIRECTIONS do not carry. Each is printed after its list. */
const SUITS_NOTE: Partial<Record<Zone, string>> = { SE: "The south-east place for the electrical meter and inverter could not be confirmed." };
const AVOID_NOTE: Partial<Record<Zone, string>> = { C: "Pillars are disputed: one guide allows them if the middle stays clear." };

export function ZoneExplorer() {
  const t = useT();
  const te = useLang() === "te";
  const [zone, setZone] = useState<Zone>("NE");
  const d = DIRECTION[zone];
  const text = Object.fromEntries(ZONES.map((z) => [z, t(elementWord(z))])) as Record<Zone, string>;
  return (
    <Figure
      title={t("Tap a zone to read its card")}
      caption={t("The coloured zones are the ones that carry one of the five elements. Planet pairings differ a little between authors.")}
    >
      <ZoneMap fill={ELEMENT_FILL} text={text} value={zone} onPick={setZone} />
      <div className="mt-3 rounded-xl border border-zinc-200 p-3 text-sm text-zinc-700" aria-live="polite">
        <p className="text-base font-bold text-zinc-900">
          {te ? (
            <>
              {d.telugu} · <span lang="en">{d.name}</span>
            </>
          ) : (
            <>
              {d.name} · {d.sanskrit} · <span lang="te">{d.telugu}</span>
            </>
          )}
        </p>
        <p className="mt-1">
          <b>{zone === "C" ? t("Belongs to") : t("Guardian")}:</b> {t(`${d.lord}, lord of ${d.lordOf}`)}
        </p>
        <p>
          <b>{t("Planet")}:</b> {t(d.planet ?? "none listed")} · <b>{t("Element")}:</b> {t(d.element ?? "none listed")}
        </p>
        <p className="mt-1">{t(d.nature)}</p>
        <p className="mt-2">
          <b className="text-green-800">{t("Suits")}:</b> {d.suits.map((x) => t(x)).join(", ")}. {t(SUITS_NOTE[zone] ?? "")}
        </p>
        <p>
          <b className="text-red-800">{t("Avoid")}:</b> {d.avoid.map((x) => t(x)).join(", ")}. {t(AVOID_NOTE[zone] ?? "")}
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. levels board */

type Levels = Record<Zone, number>;
const LOW_SIDE: Zone[] = ["N", "NE", "E"];
const HIGH_SIDE: Zone[] = ["S", "SW", "W"];
const LEVEL_WORD = ["Low", "Middle", "High"];
const LEVEL_FILL = ["#f3ead6", "#cfae78", "#7a5524"];
const FLAT: Levels = { N: 1, NE: 1, E: 1, SE: 1, S: 1, SW: 1, W: 1, NW: 1, C: 1 };
/** A plot that starts the wrong way round, so the reader has something to fix. */
const START: Levels = { N: 1, NE: 2, E: 1, SE: 1, S: 1, SW: 0, W: 1, NW: 1, C: 1 };

function judge(l: Levels): { ok: boolean; title: string; notes: string[] } {
  const all = ZONES.map((z) => l[z]);
  const min = Math.min(...all);
  const max = Math.max(...all);
  if (min === max) {
    return {
      ok: true,
      title: "Level ground: accepted",
      notes: ["Present-day guides accept a flat plot. The old text only warns against a north-east that is raised."],
    };
  }
  const notes: string[] = [];
  if (l.NE > min) notes.push("The north-east is not the lowest part.");
  if (l.SW < max) notes.push("The south-west is not the highest part.");
  const highestLow = Math.max(...LOW_SIDE.map((z) => l[z]));
  const lowestHigh = Math.min(...HIGH_SIDE.map((z) => l[z]));
  if (highestLow > lowestHigh) notes.push("North, north-east and east must not be higher than south, south-west or west.");
  if (l.C < Math.min(l.SW, l.NE)) notes.push("The centre is a dip, so water would stand in the middle of the plot.");
  if (l.C > Math.max(l.SW, l.NE)) notes.push("The centre is a hump, so water runs off it both ways.");
  if (notes.length) return { ok: false, title: "Does not follow the slope rule", notes };
  return {
    ok: true,
    title: "Follows present-day practice",
    notes: ["Nothing is lower than the north-east or higher than the south-west, and the north and east are not higher than the south and west. Water can leave by the north, east or north-east."],
  };
}

/** The same plot seen from the side, along the line from the south-west corner to the north-east corner. */
function CornerToCorner({ levels }: { levels: Levels }) {
  const t = useT();
  const top = (level: number) => 84 - level * 20;
  const [sw, mid, ne] = [top(levels.SW), top(levels.C), top(levels.NE)];
  const fall = levels.SW - levels.NE;
  const word = t(fall > 0 ? "Rain water runs towards the north-east" : fall < 0 ? "Rain water runs towards the south-west" : "No fall from corner to corner");
  const tone = fall > 0 ? "#15803d" : fall < 0 ? "#b91c1c" : C.muted;
  return (
    <svg viewBox="0 0 300 140" className="mx-auto mt-3 block h-auto w-full max-w-sm" role="img" aria-label={t("The soil seen from the side, from the south-west corner to the north-east corner. {word}.", { word })}>
      <text x={150} y={14} textAnchor="middle" fontSize={12} fontWeight={700} fill={tone}>{word}</text>
      {fall > 0 && <path d="M 95 27 L 197 27 M 205 27 L 197 23 L 197 31 Z" fill={tone} stroke={tone} strokeWidth={2} strokeLinejoin="round" />}
      {fall < 0 && <path d="M 205 27 L 103 27 M 95 27 L 103 23 L 103 31 Z" fill={tone} stroke={tone} strokeWidth={2} strokeLinejoin="round" />}
      <polygon points={`16,${sw} 40,${sw} 150,${mid} 260,${ne} 284,${ne} 284,104 16,104`} fill="#d8bf94" stroke="#7a5524" strokeWidth={1.5} />
      <circle cx={40} cy={sw} r={3.5} fill={C.ink} />
      <circle cx={150} cy={mid} r={3.5} fill={C.ink} />
      <circle cx={260} cy={ne} r={3.5} fill={C.ink} />
      <text x={16} y={119} fontSize={11} fontWeight={700} fill={C.ink}>{t("South-west corner")}</text>
      <text x={150} y={119} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.ink}>{t("Centre")}</text>
      <text x={284} y={119} textAnchor="end" fontSize={11} fontWeight={700} fill={C.ink}>{t("North-east corner")}</text>
      <text x={16} y={133} fontSize={11} fill={C.muted}>{t(LEVEL_WORD[levels.SW])}</text>
      <text x={150} y={133} textAnchor="middle" fontSize={11} fill={C.muted}>{t(LEVEL_WORD[levels.C])}</text>
      <text x={284} y={133} textAnchor="end" fontSize={11} fill={C.muted}>{t(LEVEL_WORD[levels.NE])}</text>
    </svg>
  );
}

export function LevelsBoard() {
  const t = useT();
  const [levels, setLevels] = useState<Levels>(START);
  const verdict = judge(levels);
  const fill = Object.fromEntries(ZONES.map((z) => [z, LEVEL_FILL[levels[z]]])) as Record<Zone, string>;
  const text = Object.fromEntries(ZONES.map((z) => [z, t(LEVEL_WORD[levels[z]])])) as Record<Zone, string>;
  return (
    <Figure
      title={t("Try it: raise or lower the soil of the plot")}
      caption={t(
        "The top drawing is the plot seen from above. Tap a square to change how high its soil stands: low, middle, high, then low again. The lower drawing is the same plot seen from the side, from the south-west corner to the north-east corner. Only the soil is shown, not the house or its slab. The check looks at the six zones the rule names, and at the north-east being lowest and the south-west highest.",
      )}
    >
      <ZoneMap
        fill={fill}
        text={text}
        ariaLabel={t("The plot seen from above, north at the top. Each square shows how high its soil stands.")}
        onPick={(z) => setLevels((l) => ({ ...l, [z]: (l[z] + 1) % 3 }))}
      />
      <CornerToCorner levels={levels} />
      <div
        className={`mt-3 rounded-xl border p-3 text-sm ${verdict.ok ? "border-green-300 bg-green-50 text-green-900" : "border-red-300 bg-red-50 text-red-900"}`}
        aria-live="polite"
      >
        <p className="font-bold">{t(verdict.title)}</p>
        {verdict.notes.map((n) => (
          <p key={n}>{t(n)}</p>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button size="sm" variant="secondary" onClick={() => setLevels(FLAT)}>
          {t("Make it flat")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setLevels(START)}>
          {t("Start again")}
        </Button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. which facing */

const ROAD: Record<Side, { x: number; y: number; w: number; h: number }> = {
  N: { x: 60, y: 30, w: 140, h: 26 },
  S: { x: 60, y: 204, w: 140, h: 26 },
  W: { x: 30, y: 60, w: 26, h: 140 },
  E: { x: 204, y: 60, w: 26, h: 140 },
};

export function FacingPicker() {
  const t = useT();
  const te = useLang() === "te";
  const [side, setSide] = useState<Side>("S");
  const r = ROAD[side];
  const info = FACING_RANK[side];
  return (
    <Figure
      title={t("Which facing is this plot?")}
      caption={t("Choose the side the road is on. You can also tap a strip around the plot. Equal rank numbers mean the two sides are equally preferred.")}
    >
      <div className="mb-3 flex flex-wrap justify-center gap-2">
        {SIDES.map((s) => (
          <Button key={s} size="sm" variant={s === side ? "primary" : "secondary"} onClick={() => setSide(s)}>
            {t("Road on {side}", { side: t(FACING_NAME[s]).toLowerCase() })}
          </Button>
        ))}
      </div>
      <svg viewBox="0 0 260 260" className="mx-auto block h-auto w-full max-w-xs" role="img" aria-label={t("A plot with the road on the {side} side, north at the top", { side: t(FACING_NAME[side]) })}>
        <text x={130} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        {SIDES.map((s) => (
          <rect key={s} x={ROAD[s].x} y={ROAD[s].y} width={ROAD[s].w} height={ROAD[s].h} rx={4} fill="#eef1f4" style={{ cursor: "pointer" }} onClick={() => setSide(s)} />
        ))}
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={4} fill="#52525b" pointerEvents="none" />
        <text
          x={r.x + r.w / 2}
          y={r.y + r.h / 2 + 4}
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          fill="#ffffff"
          pointerEvents="none"
          transform={r.w < r.h ? `rotate(-90 ${r.x + r.w / 2} ${r.y + r.h / 2})` : undefined}
        >
          {t("ROAD")}
        </text>
        <rect x={66} y={66} width={128} height={128} fill="#f3ead6" stroke={C.ink} strokeWidth={2} />
        <text x={130} y={134} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.ink}>{t("Your plot")}</text>
      </svg>
      <div className="mt-3 rounded-xl border border-zinc-200 p-3 text-sm text-zinc-700" aria-live="polite">
        <p className="text-base font-bold text-zinc-900">
          {te ? (
            <>
              {FACING_TELUGU[side]} · <span lang="en">{FACING_NAME[side]} facing</span>
            </>
          ) : (
            <>
              {FACING_NAME[side]} facing · <span lang="te">{FACING_TELUGU[side]}</span>
            </>
          )}
        </p>
        <p>
          <b>{t("Rank by road side")}:</b> {t("{n} (1 is the most preferred)", { n: info.rank })}
        </p>
        <p className="mt-1">{t(info.note)}</p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. turned plot */

/** The limit these lessons and the plan maker use, in degrees. */
const LIMIT = 10;
/** Where a 16-zone scheme starts counting a house as north-east facing. */
const NE_FROM = 33.75;

export function CompassTurn() {
  const t = useT();
  const [turn, setTurn] = useState(6);
  const inside = turn <= LIMIT;
  const strict =
    turn === 0 ? "Straight." : turn <= 3 ? "Turned, but tolerable." : "Turned too far.";
  const wider = turn === 0 ? "Straight." : turn <= 2 ? "Within the ideal range." : turn <= LIMIT ? "Accepted." : "Beyond the accepted limit.";
  const sixteen = turn >= NE_FROM ? "Counts as north-east facing." : "Not yet north-east facing.";
  return (
    <Figure
      title={t("Turn the plot away from north")}
      caption={t("The slider turns the plot clockwise, so the side that looked north starts to look north-east.")}
      controls={<Slider label={t("Turn from true directions")} value={turn} onChange={setTurn} min={0} max={45} step={1} format={(v) => `${v}°`} />}
    >
      <svg viewBox="0 0 260 240" className="mx-auto block h-auto w-full max-w-xs" role="img" aria-label={t("A plot turned {n} degrees clockwise from north", { n: turn })}>
        <text x={130} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <line x1={130} y1={26} x2={130} y2={130} stroke={C.muted} strokeDasharray="4 4" />
        <g transform={`rotate(${turn} 130 130)`}>
          <rect x={65} y={65} width={130} height={130} fill={inside ? "#dcefd9" : "#fde3cf"} stroke={C.ink} strokeWidth={2} />
          <line x1={130} y1={130} x2={130} y2={42} stroke={C.ink} strokeWidth={2} />
          <circle cx={130} cy={42} r={4} fill={C.ink} />
        </g>
      </svg>
      <div
        className={`mt-3 rounded-xl border p-3 text-sm ${inside ? "border-green-300 bg-green-50 text-green-900" : "border-orange-300 bg-orange-50 text-orange-900"}`}
        aria-live="polite"
      >
        <p className="font-bold">
          {inside ? t("Within {n}°: these lessons apply", { n: LIMIT }) : t("More than {n}°: outside what these lessons cover", { n: LIMIT })}
        </p>
        <p>{t("Guides do not agree on the limit:")}</p>
        <ul className="list-disc pl-5">
          <li>{t("A strict guide (even 1° counts, 1–3° tolerable): {verdict}", { verdict: t(strict) })}</li>
          <li>{t("Another guide (1–2° ideal, up to 10° accepted): {verdict}", { verdict: t(wider) })}</li>
          <li>{t("A 16-zone scheme (north-east facing from {from}°): {verdict}", { from: NE_FROM, verdict: t(sixteen) })}</li>
        </ul>
      </div>
    </Figure>
  );
}
