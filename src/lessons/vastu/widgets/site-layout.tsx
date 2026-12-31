"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { useLang, useT } from "@/components/i18n/lang";
import { ZoneMap, FitLegend } from "@/components/vastu/zone-map";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import {
  DIRECTION,
  FACING_NAME,
  FIT_COLOR,
  FIT_LABEL,
  SITE_RULE,
  SQFT_PER_SQM,
  SQFT_PER_SQYD,
  UCCHA,
  doorSpan,
  ftIn,
  isUccha,
} from "@/lib/vastu/rules";
import type { Side, Zone } from "@/lib/vastu/types";

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const SIDES: { value: Side; label: string }[] = (["N", "E", "S", "W"] as Side[]).map((s) => ({ value: s, label: FACING_NAME[s] }));

function Verdict({ color, children }: { color: string; children: ReactNode }) {
  return (
    <div className="mt-3 rounded-lg border border-l-4 border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700" style={{ borderLeftColor: color }} aria-live="polite">
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ setbacks */

const PLOTS = {
  "30x40": { w: 30, d: 40 },
  "30x50": { w: 30, d: 50 },
  "30x60": { w: 30, d: 60 },
  "40x60": { w: 40, d: 60 },
};
type PlotKey = keyof typeof PLOTS;

export function SetbackPlanner() {
  const t = useT();
  const [key, setKey] = useState<PlotKey>("30x40");
  const [n, setN] = useState(3);
  const [s, setS] = useState(5);
  const [e, setE] = useState(3);
  const [w, setW] = useState(4);
  const plot = PLOTS[key];
  const houseW = plot.w - e - w;
  const houseD = plot.d - n - s;
  const area = houseW * houseD;
  const plotArea = plot.w * plot.d;

  const k = Math.min(260 / plot.w, 300 / plot.d);
  const pw = r3(plot.w * k);
  const pd = r3(plot.d * k);
  const x0 = r3((340 - pw) / 2);
  const y0 = 40;
  const hx = r3(x0 + w * k);
  const hy = r3(y0 + n * k);
  const hw = r3(houseW * k);
  const hd = r3(houseD * k);
  const cx = r3(x0 + pw / 2);
  const cy = r3(y0 + pd / 2);

  const nsOk = n > s;
  const ewOk = e > w;
  const color = nsOk && ewOk ? FIT_COLOR.best : nsOk || ewOk ? FIT_COLOR.ok : FIT_COLOR.avoid;

  return (
    <Figure
      title={t("Push the house around the plot")}
      caption={t("Width runs west to east, depth runs north to south. The green ground is open space. The area is for one floor, measured to the outside of the walls. Check the legal minimum setbacks first.")}
    >
      <Segmented
        label={t("Plot (width × depth, feet)")}
        options={(Object.keys(PLOTS) as PlotKey[]).map((p) => ({ value: p, label: p.replace("x", "×") }))}
        value={key}
        onChange={setKey}
      />
      <svg viewBox={`0 0 340 ${r3(pd + 74)}`} className="mx-auto mt-3 block h-auto w-full max-w-sm" role="img" aria-label={t("Plot seen from above with the house inside it, north at the top")}>
        <text x={cx} y={14} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <rect x={x0} y={y0} width={pw} height={pd} fill="#dcefd9" stroke={C.ink} strokeWidth={2} />
        <rect x={hx} y={hy} width={hw} height={hd} fill="#d9dee5" stroke={C.ink} />
        <text x={r3(hx + hw / 2)} y={r3(hy + hd / 2 - 3)} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("House")}</text>
        <text x={r3(hx + hw / 2)} y={r3(hy + hd / 2 + 14)} textAnchor="middle" fontSize={12} fill={C.ink}>{`${ftIn(houseW)} × ${ftIn(houseD)}`}</text>
        <text x={cx} y={32} textAnchor="middle" fontSize={12} fill={C.ink}>{t("North {n}", { n: ftIn(n) })}</text>
        <text x={cx} y={r3(y0 + pd + 16)} textAnchor="middle" fontSize={12} fill={C.ink}>{t("South {n}", { n: ftIn(s) })}</text>
        <text x={r3(x0 - 8)} y={cy} textAnchor="middle" fontSize={12} fill={C.ink} transform={`rotate(-90 ${r3(x0 - 8)} ${cy})`}>{t("West {n}", { n: ftIn(w) })}</text>
        <text x={r3(x0 + pw + 16)} y={cy} textAnchor="middle" fontSize={12} fill={C.ink} transform={`rotate(-90 ${r3(x0 + pw + 16)} ${cy})`}>{t("East {n}", { n: ftIn(e) })}</text>
      </svg>
      <ControlGrid cols={2}>
        <Slider label={t("Open on north")} value={n} onChange={setN} min={0} max={10} step={0.5} format={ftIn} />
        <Slider label={t("Open on south")} value={s} onChange={setS} min={0} max={10} step={0.5} format={ftIn} />
        <Slider label={t("Open on east")} value={e} onChange={setE} min={0} max={10} step={0.5} format={ftIn} />
        <Slider label={t("Open on west")} value={w} onChange={setW} min={0} max={10} step={0.5} format={ftIn} />
      </ControlGrid>
      <Readouts cols={3}>
        <Readout label={t("House size")} value={`${ftIn(houseW)} × ${ftIn(houseD)}`} />
        <Readout label={t("Built area")} value={t("{n} sq ft", { n: Math.round(area) })} sub={t("{n}% of the plot", { n: Math.round((area / plotArea) * 100) })} />
        <Readout label={t("Plot")} value={t("{n} sq yd", { n: Math.round(plotArea / SQFT_PER_SQYD) })} sub={t("{a} sq ft, about {b} sq m", { a: plotArea, b: Math.round(plotArea / SQFT_PER_SQM) })} />
      </Readouts>
      <Verdict color={color}>
        <p>
          <strong>{nsOk ? "✓" : "✗"} {t("North and south:")}</strong> {t("north {n}, south {s}.", { n: ftIn(n), s: ftIn(s) })}{" "}
          {nsOk ? t("North is more open, as the rule asks.") : n === s ? t("They are equal. The rule asks for more on the north.") : t("South is more open. Move the house south.")}
        </p>
        <p>
          <strong>{ewOk ? "✓" : "✗"} {t("East and west:")}</strong> {t("east {e}, west {w}.", { e: ftIn(e), w: ftIn(w) })}{" "}
          {ewOk ? t("East is more open, as the rule asks.") : e === w ? t("They are equal. The rule asks for more on the east.") : t("West is more open. Move the house west.")}
        </p>
        {n === 0 || e === 0 ? <p>{t("The house touches the north or east wall. Guides ask for a gap on both these sides.")}</p> : null}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ compound wall */

export function WallHeights() {
  const t = useT();
  const [h, setH] = useState<Record<Side, number>>({ N: 5, E: 5, S: 5, W: 5 });
  const set = (side: Side) => (v: number) => setH((old) => ({ ...old, [side]: v }));
  const lowestHeavy = Math.min(h.S, h.W);
  const highestLight = Math.max(h.N, h.E);
  const level = h.N === h.E && h.E === h.S && h.S === h.W;
  const follows = lowestHeavy > highestLight;
  const color = follows ? FIT_COLOR.best : level ? FIT_COLOR.ok : FIT_COLOR.avoid;
  const order: Side[] = ["N", "E", "S", "W"];

  return (
    <Figure title={t("Set the four compound walls")} caption={t("Heights only. Guides also ask for thicker walls on the south and west. Local rules may limit wall height.")}>
      <svg viewBox="0 0 320 170" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={t("Heights of the north, east, south and west compound walls side by side")}>
        <line x1={10} y1={140} x2={310} y2={140} stroke={C.ink} strokeWidth={2} />
        {order.map((side, i) => {
          const barH = r3(h[side] * 15);
          const x = 24 + i * 74;
          return (
            <g key={side}>
              <rect x={x} y={r3(140 - barH)} width={50} height={barH} fill={side === "S" || side === "W" ? "#8b95a5" : "#c9d0da"} stroke={C.ink} />
              <text x={x + 25} y={r3(134 - barH)} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink}>{ftIn(h[side])}</text>
              <text x={x + 25} y={158} textAnchor="middle" fontSize={12} fill={C.ink}>{t(FACING_NAME[side])}</text>
            </g>
          );
        })}
      </svg>
      <ControlGrid cols={2}>
        {order.map((side) => (
          <Slider key={side} label={t("{side} wall", { side: t(FACING_NAME[side]) })} value={h[side]} onChange={set(side)} min={4} max={7} step={0.25} format={ftIn} />
        ))}
      </ControlGrid>
      <Verdict color={color}>
        {follows ? (
          <p>
            <strong>{t("Most guides are satisfied.")}</strong>{" "}
            {t("South and west are both higher than north and east. The smallest step between the two groups is {n} in. One guide suggests about 12 in.", { n: Math.round((lowestHeavy - highestLight) * 12) })}
          </p>
        ) : level ? (
          <p>
            <strong>{t("Level all round.")}</strong> {t("A Telugu column asks for exactly this. Most guides disagree and want the south and west higher.")}
          </p>
        ) : (
          <p>
            <strong>{t("Neither view is satisfied.")}</strong> {t("Make south and west both higher than north and east (most guides), or make all four level (a Telugu column).")}
          </p>
        )}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ gate */

/** The square plot in the gate drawing: corner at (60, 40), 200 units a side. */
function onSide(side: Side, t: number): [number, number] {
  const along = r3(t * 200);
  if (side === "N") return [60 + along, 40];
  if (side === "S") return [60 + along, 240];
  if (side === "W") return [60, 40 + along];
  return [260, 40 + along];
}

export function GatePicker() {
  const t = useT();
  const te = useLang() === "te";
  const [side, setSide] = useState<Side>("N");
  const [length, setLength] = useState(30);
  const [width, setWidth] = useState(10);
  const [at, setAt] = useState(0.3);

  const centre = Math.min(length - width / 2, Math.max(width / 2, at * length));
  const frac = centre / length;
  const middle = Math.abs(frac - 0.5) < 0.005;
  const good = !middle && isUccha(side, frac);
  const horizontal = side === "N" || side === "S";
  const span = doorSpan(side, length, width);
  const info = UCCHA[side];
  const inHalf =
    info.half === "east" && horizontal
      ? Math.max(0, centre + width / 2 - Math.max(length / 2, centre - width / 2))
      : Math.max(0, Math.min(length / 2, centre + width / 2) - (centre - width / 2));

  const [ax, ay] = onSide(side, 0);
  const [mx, my] = onSide(side, 0.5);
  const [bx, by] = onSide(side, 1);
  const [gx0, gy0] = onSide(side, (centre - width / 2) / length);
  const [gx1, gy1] = onSide(side, (centre + width / 2) / length);
  const firstGood = isUccha(side, 0.25);

  return (
    <Figure title={t("Place the gate on each side")} caption={t("Green is the exalted (ఉచ్చ) half of the chosen side, red is the other (నీచ) half. The black bar is the gate. The rule is applied to the gate's centre.")}>
      <Segmented label={t("Gate on which side of the plot?")} options={SIDES.map((o) => ({ value: o.value, label: t(o.label) }))} value={side} onChange={setSide} />
      <svg viewBox="0 0 320 270" className="mx-auto mt-3 block h-auto w-full max-w-sm" role="img" aria-label={t("Plot with the gate on the {side} side, north at the top", { side: t(FACING_NAME[side]) })}>
        <text x={160} y={16} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.ink}>{t("N ↑")}</text>
        <rect x={60} y={40} width={200} height={200} fill="#f4f6f8" stroke={C.faint} />
        <line x1={ax} y1={ay} x2={mx} y2={my} stroke={firstGood ? FIT_COLOR.best : FIT_COLOR.never} strokeWidth={7} />
        <line x1={mx} y1={my} x2={bx} y2={by} stroke={firstGood ? FIT_COLOR.never : FIT_COLOR.best} strokeWidth={7} />
        <line x1={gx0} y1={gy0} x2={gx1} y2={gy1} stroke={C.ink} strokeWidth={15} />
        <text x={te ? 70 : 66} y={te ? 62 : 56} fontSize={te ? 12 : 11} fill={C.muted}>{t("NW")}</text>
        <text x={te ? 250 : 254} y={te ? 62 : 56} fontSize={te ? 12 : 11} fill={C.muted} textAnchor="end">{t("NE")}</text>
        <text x={te ? 70 : 66} y={te ? 228 : 232} fontSize={te ? 12 : 11} fill={C.muted}>{t("SW")}</text>
        <text x={te ? 250 : 254} y={te ? 228 : 232} fontSize={te ? 12 : 11} fill={C.muted} textAnchor="end">{t("SE")}</text>
        <text x={160} y={144} textAnchor="middle" fontSize={13} fill={C.muted}>{t("Plot")}</text>
      </svg>
      <ControlGrid cols={2}>
        <Slider label={t("Length of that side")} value={length} onChange={setLength} min={20} max={60} step={1} format={ftIn} />
        <Slider label={t("Gate width")} value={width} onChange={setWidth} min={3} max={12} step={0.5} format={ftIn} />
      </ControlGrid>
      <Slider label={horizontal ? t("Slide the gate (west to east)") : t("Slide the gate (north to south)")} value={at} onChange={setAt} min={0} max={1} step={0.01} format={() => ftIn(centre - width / 2)} />
      <div className="mt-2">
        <Button size="sm" disabled={!span} onClick={() => span && setAt((span[0] + span[1]) / 2 / length)}>
          {t("Put it where the door rule would")}
        </Button>
      </div>
      <Readouts cols={2}>
        <Readout label={horizontal ? t("Gate starts, from the west corner") : t("Gate starts, from the north corner")} value={ftIn(centre - width / 2)} sub={t("ends at {at}", { at: ftIn(centre + width / 2) })} />
        <Readout label={t("Part of the gate in the exalted half")} value={t("{part} of {whole}", { part: ftIn(inHalf), whole: ftIn(width) })} />
      </Readouts>
      <Verdict color={good ? FIT_COLOR.best : middle ? FIT_COLOR.ok : FIT_COLOR.avoid}>
        <p>
          <strong>{good ? t("Exalted half: good.") : middle ? t("Exactly in the middle.") : t("Debilitated half: avoid.")}</strong>{" "}
          {t("On the {side} side the exalted half is {half}: {name}.", { side: t(FACING_NAME[side]).toLowerCase(), half: t(info.english), name: t(info.uccha) })}{" "}
          {middle ? t("Most guides avoid the exact middle for a door; move it towards the green half.") : null}
        </p>
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ parking */

export function ParkingPicker() {
  const t = useT();
  const rule = SITE_RULE.parking;
  const [zone, setZone] = useState<Zone | null>(null);
  const [nose, setNose] = useState<Side>("S");
  const [all, setAll] = useState(false);
  const fit = zone ? rule.fit[zone] : null;
  const noseOk = nose === "N" || nose === "E";
  const shown = all ? rule.fit : zone ? { [zone]: rule.fit[zone] } : undefined;

  return (
    <Figure title={t("Where will the car stand?")} caption={t("Tap a part of the plot. Then choose which way the front of the car points.")}>
      <ZoneMap fit={shown} value={zone} onPick={setZone} ariaLabel={t("Nine zones of the plot for car parking, north at the top")} />
      <div className="mt-2">
        <FitLegend />
      </div>
      <Segmented label={t("Front of the car points")} options={SIDES.map((o) => ({ value: o.value, label: t(o.label) }))} value={nose} onChange={setNose} />
      <div className="mt-2">
        <Toggle label={t("Show all nine zones")} checked={all} onChange={setAll} />
      </div>
      <Verdict color={fit ? FIT_COLOR[fit] : C.faint}>
        {zone && fit ? (
          <p>
            <strong>
              {t(DIRECTION[zone].name)}: {t(FIT_LABEL[fit])}.
            </strong>{" "}
            {t(rule.rule)}
          </p>
        ) : (
          <p>{t("Tap a zone to get its verdict.")}</p>
        )}
        {zone === "SW" && rule.conflict ? <p>{t("Guides differ here.")} {t(rule.conflict)}</p> : null}
        <p>
          {noseOk ? "✓" : "✗"}{" "}
            {noseOk
              ? t("Car facing {side}: this follows the rule.", { side: t(FACING_NAME[nose]).toLowerCase() })
              : t("Car facing {side}: guides ask for north or east.", { side: t(FACING_NAME[nose]).toLowerCase() })}
        </p>
      </Verdict>
    </Figure>
  );
}
