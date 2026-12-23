"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts, Narration } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Legend } from "@/components/viz/plot";
import { C, textOn } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";
import { mulberry32, newSeed } from "@/lib/rng";

/* ---------- shared data and helpers ---------- */

const NAMES = ["A", "B", "C", "D"] as const;
const COLORS = [C.blue, C.orange, C.aqua, C.magenta] as const;
const YEARS = [2020, 2021, 2022, 2023, 2024] as const;

type Data = number[][]; // data[company][year], in ₹ crore

function genData(seed: number): Data {
  const rng = mulberry32(seed);
  return NAMES.map(() => {
    let v = 10 * ri(rng, 6, 16);
    return YEARS.map(() => {
      v = Math.max(40, Math.min(200, v + 10 * ri(rng, -4, 5)));
      return v;
    });
  });
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const f1 = (v: number) => String(Math.round(v * 10) / 10);
const key = (c: number, y: number) => `${c}-${y}`;
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

function inr(n: number): string {
  const s = String(Math.round(n));
  if (s.length <= 3) return s;
  return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + s.slice(-3);
}

type Lit = Set<string> | null;
type Pick = (k: string | null) => void;

function dimmed(lit: Lit, k: string) {
  return lit !== null && lit.size > 0 && !lit.has(k);
}

/* ---------- chart pieces ---------- */

function DataTable({ d, lit, onPick, totals }: { d: Data; lit: Lit; onPick?: Pick; totals?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] border-collapse text-center text-sm">
        <thead>
          <tr className="text-xs text-zinc-500">
            <th className="p-1.5 text-left">Company</th>
            {YEARS.map((y) => (
              <th key={y} className="p-1.5">{y}</th>
            ))}
            {totals && <th className="p-1.5">Total</th>}
          </tr>
        </thead>
        <tbody>
          {NAMES.map((n, c) => (
            <tr key={n} className="border-t border-zinc-200">
              <th className="p-1.5 text-left" style={{ color: COLORS[c] }}>{n}</th>
              {YEARS.map((y, yi) => {
                const on = lit?.has(key(c, yi));
                return (
                  <td
                    key={y}
                    className="cursor-pointer p-1.5 tabular-nums transition-colors"
                    style={{
                      backgroundColor: on ? `${COLORS[c]}40` : "transparent",
                      fontWeight: on ? 700 : 400,
                      opacity: dimmed(lit, key(c, yi)) ? 0.45 : 1,
                    }}
                    onMouseEnter={() => onPick?.(key(c, yi))}
                    onMouseLeave={() => onPick?.(null)}
                    onClick={() => onPick?.(key(c, yi))}
                  >
                    {d[c][yi]}
                  </td>
                );
              })}
              {totals && <td className="p-1.5 font-semibold tabular-nums">{d[c].reduce((a, b) => a + b, 0)}</td>}
            </tr>
          ))}
          {totals && (
            <tr className="border-t-2 border-zinc-300 font-semibold">
              <th className="p-1.5 text-left">Total</th>
              {YEARS.map((y, yi) => (
                <td key={y} className="p-1.5 tabular-nums">{d.reduce((a, row) => a + row[yi], 0)}</td>
              ))}
              <td className="p-1.5 tabular-nums">{d.flat().reduce((a, b) => a + b, 0)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const CW = 560;
const CH = 270;
const ML = 38;
const MR = 10;
const MT = 16;
const MB = 28;

function yMax(d: Data) {
  return Math.ceil(Math.max(...d.flat()) / 50) * 50;
}

function Axes({ top }: { top: number }) {
  const ticks = [0, 1, 2, 3, 4].map((t) => (top * t) / 4);
  return (
    <g>
      {ticks.map((t) => {
        const y = r3(CH - MB - (t / top) * (CH - MB - MT));
        return (
          <g key={t}>
            <line x1={ML} x2={CW - MR} y1={y} y2={y} stroke={C.grid} />
            <text x={ML - 5} y={y + 4} textAnchor="end" fontSize="11" fill={C.muted}>{t}</text>
          </g>
        );
      })}
      {YEARS.map((y, i) => (
        <text key={y} x={r3(ML + ((i + 0.5) * (CW - ML - MR)) / 5)} y={CH - 8} textAnchor="middle" fontSize="11" fill={C.muted}>
          {y}
        </text>
      ))}
    </g>
  );
}

function BarChart({ d, lit, onPick }: { d: Data; lit: Lit; onPick?: Pick }) {
  const top = yMax(d);
  const gw = (CW - ML - MR) / 5;
  const bw = (gw * 0.82) / 4;
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full" role="img" aria-label="Grouped bar chart of sales by company and year">
        <Axes top={top} />
        {NAMES.map((n, c) =>
          YEARS.map((y, yi) => {
            const h = (d[c][yi] / top) * (CH - MB - MT);
            const x = ML + yi * gw + gw * 0.09 + c * bw;
            const on = lit?.has(key(c, yi));
            return (
              <g key={key(c, yi)}>
                <rect
                  x={r3(x)}
                  y={r3(CH - MB - h)}
                  width={r3(bw - 1)}
                  height={r3(h)}
                  fill={COLORS[c]}
                  opacity={dimmed(lit, key(c, yi)) ? 0.25 : 1}
                  stroke={on ? C.ink : "none"}
                  strokeWidth={2}
                  className="cursor-pointer"
                  onMouseEnter={() => onPick?.(key(c, yi))}
                  onMouseLeave={() => onPick?.(null)}
                  onClick={() => onPick?.(key(c, yi))}
                >
                  <title>{`${n} ${y}: ${d[c][yi]}`}</title>
                </rect>
                {on && (
                  <text x={r3(x + bw / 2)} y={r3(CH - MB - h - 4)} textAnchor="middle" fontSize="11" fontWeight="700" fill={C.ink}>
                    {d[c][yi]}
                  </text>
                )}
              </g>
            );
          }),
        )}
      </svg>
    </div>
  );
}

function LineChart({ d, lit, onPick }: { d: Data; lit: Lit; onPick?: Pick }) {
  const top = yMax(d);
  const gw = (CW - ML - MR) / 5;
  const px = (yi: number) => r3(ML + (yi + 0.5) * gw);
  const py = (v: number) => r3(CH - MB - (v / top) * (CH - MB - MT));
  return (
    <div className="min-w-0">
      <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full" role="img" aria-label="Line chart of sales by company and year">
        <Axes top={top} />
        {NAMES.map((n, c) => {
          const anyLit = lit === null || lit.size === 0 || YEARS.some((_, yi) => lit.has(key(c, yi)));
          return (
            <g key={n} opacity={anyLit ? 1 : 0.2}>
              <polyline
                points={YEARS.map((_, yi) => `${px(yi)},${py(d[c][yi])}`).join(" ")}
                fill="none"
                stroke={COLORS[c]}
                strokeWidth={2.5}
              />
              {YEARS.map((y, yi) => {
                const on = lit?.has(key(c, yi));
                return (
                  <g key={y}>
                    <circle
                      cx={px(yi)}
                      cy={py(d[c][yi])}
                      r={on ? 7 : 4.5}
                      fill={COLORS[c]}
                      stroke={on ? C.ink : "#fff"}
                      strokeWidth={on ? 2 : 1.5}
                      className="cursor-pointer"
                      onMouseEnter={() => onPick?.(key(c, yi))}
                      onMouseLeave={() => onPick?.(null)}
                      onClick={() => onPick?.(key(c, yi))}
                    >
                      <title>{`${n} ${y}: ${d[c][yi]}`}</title>
                    </circle>
                    {on && (
                      <text x={px(yi)} y={r3(py(d[c][yi]) - 11)} textAnchor="middle" fontSize="11" fontWeight="700" fill={C.ink}>
                        {d[c][yi]}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

type Slice = { label: string; value: number; color: string };

function PieChart({
  slices,
  litIdx,
  onHover,
  size = 240,
}: {
  slices: Slice[];
  litIdx: number | null;
  onHover?: (i: number | null) => void;
  size?: number;
}) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  const cx = 110;
  const cy = 110;
  const r = 100;
  const parts = slices.map((s, i) => {
    const before = slices.slice(0, i).reduce((a, x) => a + x.value, 0);
    const a0 = (before / total) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((before + s.value) / total) * 2 * Math.PI - Math.PI / 2;
    const am = (a0 + a1) / 2;
    const big = a1 - a0 > Math.PI ? 1 : 0;
    const full = s.value / total > 0.9999;
    const lift = litIdx === i ? 6 : 0;
    const ox = Math.cos(am) * lift;
    const oy = Math.sin(am) * lift;
    const d = full
      ? ""
      : `M ${r3(cx + ox)} ${r3(cy + oy)} L ${r3(cx + ox + r * Math.cos(a0))} ${r3(cy + oy + r * Math.sin(a0))} A ${r} ${r} 0 ${big} 1 ${r3(
          cx + ox + r * Math.cos(a1),
        )} ${r3(cy + oy + r * Math.sin(a1))} Z`;
    return { s, i, d, full, tx: r3(cx + ox + r * 0.62 * Math.cos(am)), ty: r3(cy + oy + r * 0.62 * Math.sin(am)), frac: s.value / total };
  });
  return (
    <svg viewBox="0 0 220 220" style={{ width: size, maxWidth: "100%" }} role="img" aria-label="Pie chart">
      {parts.map((p) => (
        <g
          key={p.s.label}
          opacity={litIdx !== null && litIdx !== p.i ? 0.45 : 1}
          className="cursor-pointer"
          onMouseEnter={() => onHover?.(p.i)}
          onMouseLeave={() => onHover?.(null)}
          onClick={() => onHover?.(p.i)}
        >
          {p.full ? (
            <circle cx={cx} cy={cy} r={r} fill={p.s.color} />
          ) : (
            <path d={p.d} fill={p.s.color} stroke="#fff" strokeWidth={1.5} />
          )}
          <title>{`${p.s.label}: ${p.s.value} (${f1(p.frac * 100)}%)`}</title>
          {p.frac > 0.06 && (
            <text x={p.tx} y={p.ty + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill={textOn(p.s.color)}>
              {`${Math.round(p.frac * 100)}%`}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

const LEGEND = NAMES.map((n, c) => ({ label: `Company ${n}`, color: COLORS[c] }));

/* ---------- figure 1: one dataset, four views ---------- */

export function FourViews() {
  const d = useMemo(() => genData(1234), []);
  const [view, setView] = useState<"table" | "bar" | "line" | "pie">("bar");
  const [yi, setYi] = useState(2);
  const [hover, setHover] = useState<string | null>(null);
  const lit: Lit = hover ? new Set([hover]) : null;
  const hc = hover ? Number(hover.split("-")[0]) : null;
  const hy = hover ? Number(hover.split("-")[1]) : null;
  const yearTotal = d.reduce((a, row) => a + row[yi], 0);
  const pieLit = hover && hy === yi ? hc : null;

  return (
    <Figure
      title="One dataset, four views"
      caption="Sales of four companies, in ₹ crore. Hover or tap any number: the same value lights up in every view."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "table", label: "Table" },
              { value: "bar", label: "Bars" },
              { value: "line", label: "Lines" },
              { value: "pie", label: "Pie" },
            ]}
          />
          {view === "pie" && (
            <Segmented
              label="Pie for year"
              value={yi}
              onChange={setYi}
              options={YEARS.map((y, i) => ({ value: i, label: String(y) }))}
              size="sm"
            />
          )}
        </ControlGrid>
      }
    >
      <Legend items={LEGEND} />
      {view === "bar" && <BarChart d={d} lit={lit} onPick={setHover} />}
      {view === "line" && <LineChart d={d} lit={lit} onPick={setHover} />}
      {view === "pie" && (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <PieChart
            slices={NAMES.map((n, c) => ({ label: `Company ${n}`, value: d[c][yi], color: COLORS[c] }))}
            litIdx={pieLit}
            onHover={(i) => setHover(i === null ? null : key(i, yi))}
          />
          <div className="text-sm text-zinc-600">
            <div>Total in {YEARS[yi]}: <b>{yearTotal}</b></div>
            <div>Each % = value ÷ {yearTotal} × 100</div>
            <div>Each angle = value ÷ {yearTotal} × 360°</div>
          </div>
        </div>
      )}
      <div className="mt-3">
        <DataTable d={d} lit={lit} onPick={setHover} />
      </div>
      <Readouts cols={3}>
        <Readout
          label="Selected"
          value={hover ? `${NAMES[hc ?? 0]}, ${YEARS[hy ?? 0]}` : "none"}
          color={hc !== null ? COLORS[hc] : undefined}
        />
        <Readout label="Value (₹ crore)" value={hover ? String(d[hc ?? 0][hy ?? 0]) : "-"} />
        <Readout
          label="Share of that year"
          value={hover ? `${f1((d[hc ?? 0][hy ?? 0] / d.reduce((a, row) => a + row[hy ?? 0], 0)) * 100)}%` : "-"}
        />
      </Readouts>
    </Figure>
  );
}

/* ---------- figure 2: question lab ---------- */

type QKind = "growth" | "ratio" | "best" | "avg" | "share";

function solveQ(d: Data, kind: QKind, co: number, co2: number, yi: number) {
  const lit = new Set<string>();
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  if (kind === "growth") {
    const a = d[co][yi];
    const b = d[co][yi + 1];
    lit.add(key(co, yi));
    lit.add(key(co, yi + 1));
    const p = ((b - a) / a) * 100;
    return {
      text: `What is the percentage growth of ${NAMES[co]} from ${YEARS[yi]} to ${YEARS[yi + 1]}?`,
      steps: [
        `Find the two cells: old = ${a} (${YEARS[yi]}), new = ${b} (${YEARS[yi + 1]}).`,
        `Change = new - old = ${b} - ${a} = ${b - a}.`,
        `% change = change / OLD × 100 = ${b - a} / ${a} × 100 = ${f1(p)}%.`,
        "Trap: dividing by the new value. Always divide by the earlier (old) value.",
      ],
      answer: `${f1(p)}% ${p >= 0 ? "growth" : "fall"}`,
      lit,
    };
  }
  if (kind === "ratio") {
    const ta = sum(d[co]);
    const tb = sum(d[co2]);
    const g = gcd(ta, tb);
    YEARS.forEach((_, i) => {
      lit.add(key(co, i));
      lit.add(key(co2, i));
    });
    return {
      text: `What is the ratio of total sales of ${NAMES[co]} to total sales of ${NAMES[co2]}?`,
      steps: [
        `Add the whole row of ${NAMES[co]}: ${d[co].join(" + ")} = ${ta}.`,
        `Add the whole row of ${NAMES[co2]}: ${d[co2].join(" + ")} = ${tb}.`,
        `Ratio = ${ta} : ${tb}. Divide both by their HCF ${g}.`,
        `Simplified ratio = ${ta / g} : ${tb / g}.`,
      ],
      answer: `${ta / g} : ${tb / g}`,
      lit,
    };
  }
  if (kind === "best") {
    const totals = YEARS.map((_, i) => d.reduce((a, row) => a + row[i], 0));
    const best = totals.indexOf(Math.max(...totals));
    NAMES.forEach((_, c) => lit.add(key(c, best)));
    return {
      text: "In which year were the combined sales of all four companies the highest?",
      steps: [
        "Add each column (one year at a time).",
        YEARS.map((y, i) => `${y}: ${totals[i]}`).join(",  "),
        `The largest total is ${totals[best]}, in ${YEARS[best]}.`,
        "Shortcut: you only need to compare columns, so you can skip exact sums if one year is clearly bigger everywhere.",
      ],
      answer: `${YEARS[best]} (total ${totals[best]})`,
      lit,
    };
  }
  if (kind === "avg") {
    const t = sum(d[co]);
    YEARS.forEach((_, i) => lit.add(key(co, i)));
    return {
      text: `What is the average yearly sales of ${NAMES[co]} over the five years?`,
      steps: [
        `Add the row: ${d[co].join(" + ")} = ${t}.`,
        `Number of years = 5.`,
        `Average = ${t} / 5 = ${f1(t / 5)}.`,
        "Shortcut: guess a middle value, add up the small gaps above and below it, then divide the gaps by 5.",
      ],
      answer: f1(t / 5),
      lit,
    };
  }
  const col = d.reduce((a, row) => a + row[yi], 0);
  NAMES.forEach((_, c) => lit.add(key(c, yi)));
  return {
    text: `What percentage of the total sales in ${YEARS[yi]} is the sales of ${NAMES[co]}?`,
    steps: [
      `Add the whole ${YEARS[yi]} column: ${d.map((r) => r[yi]).join(" + ")} = ${col}.`,
      `Part = ${NAMES[co]}'s cell = ${d[co][yi]}.`,
      `Share = part / total × 100 = ${d[co][yi]} / ${col} × 100 = ${f1((d[co][yi] / col) * 100)}%.`,
      "The part is one of the numbers inside the total. Do not compare it with the other companies only.",
    ],
    answer: `${f1((d[co][yi] / col) * 100)}%`,
    lit,
  };
}

export function QuestionLab() {
  const [seed, setSeed] = useState(1234);
  const d = useMemo(() => genData(seed), [seed]);
  const [kind, setKind] = useState<QKind>("growth");
  const [co, setCo] = useState(1);
  const [co2, setCo2] = useState(0);
  const [yi, setYi] = useState(1);
  const q = solveQ(d, kind, co, co2, Math.min(yi, kind === "growth" ? 3 : 4));
  const maxYi = kind === "growth" ? 3 : 4;
  const [shown, setShown] = useState(false);

  return (
    <Figure
      title="Question lab"
      caption="Pick a question type. The cells you need light up, then open the steps. Regenerate for a new table."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Question"
            value={kind}
            onChange={(v) => {
              setKind(v);
              setShown(false);
            }}
            options={[
              { value: "growth", label: "% growth" },
              { value: "ratio", label: "Ratio" },
              { value: "best", label: "Best year" },
              { value: "avg", label: "Average" },
              { value: "share", label: "% share" },
            ]}
            size="sm"
          />
          <ControlGrid cols={2}>
            {kind !== "best" && (
              <Segmented
                label="Company"
                value={co}
                onChange={setCo}
                options={NAMES.map((n, i) => ({ value: i, label: n }))}
                size="sm"
              />
            )}
            {kind === "ratio" && (
              <Segmented
                label="Compared with"
                value={co2}
                onChange={setCo2}
                options={NAMES.map((n, i) => ({ value: i, label: n }))}
                size="sm"
              />
            )}
            {(kind === "growth" || kind === "share") && (
              <Slider
                label={kind === "growth" ? "From year" : "Year"}
                value={Math.min(yi, maxYi)}
                onChange={setYi}
                min={0}
                max={maxYi}
                step={1}
                format={(v) => String(YEARS[Math.round(v)])}
              />
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSeed(newSeed());
                setShown(false);
              }}
            >
              Regenerate data
            </Button>
          </ControlGrid>
        </div>
      }
    >
      <Legend items={LEGEND} />
      <BarChart d={d} lit={q.lit} />
      <div className="mt-3">
        <DataTable d={d} lit={q.lit} totals />
      </div>
      <Narration>
        <b>{q.text}</b>
      </Narration>
      <div className="mt-2">
        <Button variant="primary" size="sm" onClick={() => setShown((s) => !s)}>
          {shown ? "Hide steps" : "Show steps"}
        </Button>
      </div>
      {shown && (
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-zinc-700">
          {q.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      <Readouts cols={2}>
        <Readout label="Cells used" value={String(q.lit.size)} />
        <Readout label="Answer" value={shown ? q.answer : "?"} />
      </Readouts>
    </Figure>
  );
}

/* ---------- figure 3: pie degrees and percentages ---------- */

const HEADS = ["Food", "Rent", "Travel", "Education", "Savings"] as const;
const HEAD_COLORS = [C.blue, C.orange, C.aqua, C.magenta, C.violet] as const;

function rebalance(p: number[], i: number, v: number): number[] {
  const nv = Math.max(0, Math.min(100, Math.round(v)));
  const rest = 100 - nv;
  const others = p.map((_, j) => j).filter((j) => j !== i);
  const s = others.reduce((a, j) => a + p[j], 0);
  const out = p.slice();
  out[i] = nv;
  let given = 0;
  for (const j of others) {
    out[j] = s === 0 ? Math.floor(rest / others.length) : Math.floor((p[j] * rest) / s);
    given += out[j];
  }
  let left = rest - given;
  const order = others.slice().sort((a, b) => out[b] - out[a]);
  let k = 0;
  while (left > 0) {
    out[order[k % order.length]] += 1;
    left -= 1;
    k += 1;
  }
  return out;
}

export function PieBudget() {
  const [p, setP] = useState([30, 25, 15, 20, 10]);
  const [total, setTotal] = useState(60000);
  const [hot, setHot] = useState<number | null>(null);

  return (
    <Figure
      title="Pie chart: percent, degrees and rupees"
      caption="Drag any slider. The other heads shrink or grow so the pie always adds to 100% (360 degrees)."
      layout="side"
      controls={
        <div className="space-y-2">
          <ControlGrid cols={1}>
            {HEADS.map((h, i) => (
              <Slider
                key={h}
                label={h}
                value={p[i]}
                onChange={(v) => setP((old) => rebalance(old, i, v))}
                min={0}
                max={100}
                step={1}
                format={(v) => `${Math.round(v)}%`}
              />
            ))}
            <Slider
              label="Total budget"
              value={total}
              onChange={setTotal}
              min={20000}
              max={200000}
              step={5000}
              format={(v) => `₹${inr(v)}`}
            />
          </ControlGrid>
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-center gap-4">
        <PieChart
          slices={HEADS.map((h, i) => ({ label: h, value: Math.max(p[i], 0.0001), color: HEAD_COLORS[i] }))}
          litIdx={hot}
          onHover={setHot}
          size={220}
        />
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[20rem] border-collapse text-center text-sm">
          <thead>
            <tr className="text-xs text-zinc-500">
              <th className="p-1.5 text-left">Head</th>
              <th className="p-1.5">Percent</th>
              <th className="p-1.5">Angle (x 3.6)</th>
              <th className="p-1.5">Rupees</th>
            </tr>
          </thead>
          <tbody>
            {HEADS.map((h, i) => (
              <tr
                key={h}
                className="border-t border-zinc-200"
                style={{ backgroundColor: hot === i ? `${HEAD_COLORS[i]}30` : "transparent" }}
                onMouseEnter={() => setHot(i)}
                onMouseLeave={() => setHot(null)}
              >
                <th className="p-1.5 text-left" style={{ color: HEAD_COLORS[i] }}>{h}</th>
                <td className="p-1.5 tabular-nums">{p[i]}%</td>
                <td className="p-1.5 tabular-nums">{f1(p[i] * 3.6)}&deg;</td>
                <td className="p-1.5 tabular-nums">{inr((p[i] * total) / 100)}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-zinc-300 font-semibold">
              <th className="p-1.5 text-left">Total</th>
              <td className="p-1.5">{p.reduce((a, b) => a + b, 0)}%</td>
              <td className="p-1.5">{f1(p.reduce((a, b) => a + b, 0) * 3.6)}&deg;</td>
              <td className="p-1.5">{inr(total)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Narration>
        360&deg; is 100%, so <b>1% = 3.6&deg;</b>. Angle to percent: divide by 3.6. Angle to rupees: angle / 360 × total.
        {hot !== null && (
          <>
            {" "}
            {HEADS[hot]}: {f1(p[hot] * 3.6)}&deg; / 360 × {inr(total)} = ₹{inr((p[hot] * total) / 100)}.
          </>
        )}
      </Narration>
    </Figure>
  );
}

/* ---------- figure 4: estimation race ---------- */

const EXAMPLES = [
  { part: 2387, whole: 9612 },
  { part: 4780, whole: 12040 },
  { part: 7150, whole: 28900 },
] as const;

export function EstimateRace() {
  const [ex, setEx] = useState(0);
  const [step, setStep] = useState(100);
  const [gap, setGap] = useState(5);
  const { part, whole } = EXAMPLES[ex];
  const exact = (part / whole) * 100;
  const pr = Math.round(part / step) * step;
  const wr = Math.round(whole / step) * step;
  const est = (pr / wr) * 100;
  const err = Math.abs(est - exact);
  const base = Math.round(exact * 10) / 10;
  const opts = [-1, 0, 1, 2].map((k) => Math.round((base + k * gap) * 10) / 10);
  let pickIdx = 0;
  opts.forEach((o, i) => {
    if (Math.abs(o - est) < Math.abs(opts[pickIdx] - est)) pickIdx = i;
  });
  const ok = opts[pickIdx] === base;

  return (
    <Figure
      title="Exact versus estimate"
      caption={`Round both numbers, divide, and compare. The estimate is good enough when its error is less than half the gap between the options.`}
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Question"
            value={ex}
            onChange={setEx}
            options={EXAMPLES.map((e, i) => ({ value: i, label: `${inr(e.part)} of ${inr(e.whole)}` }))}
            size="sm"
          />
          <Segmented
            label="Round to nearest"
            value={step}
            onChange={setStep}
            options={[
              { value: 10, label: "10" },
              { value: 100, label: "100" },
              { value: 1000, label: "1000" },
            ]}
            size="sm"
          />
          <Slider label="Gap between options" value={gap} onChange={setGap} min={0.5} max={10} step={0.5} format={(v) => `${v} pts`} />
        </ControlGrid>
      }
    >
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 p-3">
          <div className="text-xs font-semibold uppercase text-zinc-500">Exact (slow)</div>
          <div className="mt-1 tabular-nums">{inr(part)} / {inr(whole)} × 100</div>
          <div className="text-lg font-bold">{f1(Math.round(exact * 100) / 100)}%</div>
        </div>
        <div className="rounded-lg border border-zinc-200 p-3">
          <div className="text-xs font-semibold uppercase text-zinc-500">Estimate (fast)</div>
          <div className="mt-1 tabular-nums">{inr(pr)} / {inr(wr)} × 100</div>
          <div className="text-lg font-bold">{f1(Math.round(est * 100) / 100)}%</div>
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Error" value={`${f1(Math.round(err * 100) / 100)} pts`} />
        <Readout label="Half the gap" value={`${gap / 2} pts`} />
        <Readout label="Verdict" value={err < gap / 2 ? "safe" : "risky"} color={err < gap / 2 ? C.green : C.red} />
      </Readouts>
      <div className="mt-3 flex flex-wrap gap-2">
        {opts.map((o, i) => (
          <div
            key={o}
            className="rounded-md border px-3 py-1.5 text-sm tabular-nums"
            style={{
              borderColor: i === pickIdx ? (ok ? C.green : C.red) : "#e4e4e7",
              backgroundColor: i === pickIdx ? (ok ? `${C.green}22` : `${C.red}22`) : "transparent",
              fontWeight: o === base ? 700 : 400,
            }}
          >
            {String.fromCharCode(65 + i)}) {o}%
          </div>
        ))}
      </div>
      <Narration>
        {ok
          ? `The estimate ${f1(Math.round(est * 100) / 100)}% is closest to option ${String.fromCharCode(65 + pickIdx)}, the true answer. You skipped the long division.`
          : `The estimate ${f1(Math.round(est * 100) / 100)}% lands nearest option ${String.fromCharCode(65 + pickIdx)}, which is wrong. Either round less (try a smaller step) or compute exactly because the options are close.`}
        {" "}Look at the options first: if they are far apart, round hard; if they are close, round gently.
      </Narration>
    </Figure>
  );
}

/* ---------- figure 5: practice drill ---------- */

function MiniTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="my-2 overflow-x-auto">
      <table className="border-collapse text-center text-sm">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={`${h}-${i}`} className="border border-zinc-300 bg-zinc-50 px-3 py-1">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={String(r[0])}>
              {r.map((v, i) => (
                <td key={i} className={i === 0 ? "border border-zinc-300 bg-zinc-50 px-3 py-1 font-semibold" : "border border-zinc-300 px-3 py-1 tabular-nums"}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function splitUnits(rng: Rng, total: number, n: number, minEach: number): number[] {
  const parts: number[] = Array(n).fill(minEach);
  for (let k = 0; k < total - n * minEach; k++) parts[ri(rng, 0, n - 1)] += 1;
  return parts;
}

function qChange(rng: Rng): DrillQuestion {
  const base = 20 * ri(rng, 5, 25);
  const p = pick(rng, [10, 15, 20, 25, 30, 40, 50]);
  const up = rng() < 0.5;
  const diff = (base * p) / 100;
  const next = up ? base + diff : base - diff;
  const dir = up ? "increase" : "decrease";
  const other = up ? "decrease" : "increase";
  const what = pick(rng, ["Production (tonnes)", "Sales (₹ lakh)", "Students enrolled"]);
  const { options, answer } = choices(rng, `${p}% ${dir}`, [
    `${p}% ${other}`,
    `${f1((diff / next) * 100)}% ${dir}`,
    `${p + 10}% ${dir}`,
    `${p - 5}% ${dir}`,
    `${diff}% ${dir}`,
  ]);
  return {
    prompt: (
      <>
        <div>What is the percentage change from 2022 to 2023?</div>
        <MiniTable head={[what, "2022", "2023"]} rows={[["Value", base, next]]} />
      </>
    ),
    options,
    answer,
    solution: `Change = ${next} − ${base} = ${up ? "+" : "-"}${diff}. Divide by the OLD value: ${diff} / ${base} × 100 = ${p}% ${dir}.`,
    shortcut: "Always divide the change by the old (first) value. Dividing by the new value is the classic mistake.",
  };
}

function qRatio(rng: Rng): DrillQuestion {
  const [a, b] = pick(rng, [
    [2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [2, 5], [3, 7], [5, 7], [4, 7],
  ] as const);
  const m = 10 * ri(rng, 3, 8);
  const pa = splitUnits(rng, (a * m) / 10, 3, 1).map((u) => u * 10);
  const pb = splitUnits(rng, (b * m) / 10, 3, 1).map((u) => u * 10);
  const { options, answer } = choices(rng, `${a} : ${b}`, [`${b} : ${a}`, `${a + 1} : ${b}`, `${a} : ${b + 1}`, `${a + b} : ${b}`]);
  return {
    prompt: (
      <>
        <div>What is the ratio of the total of P to the total of Q over the three years?</div>
        <MiniTable head={["Sales (₹ crore)", "2021", "2022", "2023"]} rows={[["P", ...pa], ["Q", ...pb]]} />
      </>
    ),
    options,
    answer,
    solution: `P total = ${pa.join(" + ")} = ${a * m}. Q total = ${pb.join(" + ")} = ${b * m}. Ratio = ${a * m} : ${b * m}. HCF is ${m}, so the ratio is ${a} : ${b}.`,
    shortcut: "Add the whole row first, then divide both totals by their HCF. Keep P first, Q second.",
  };
}

function qAverage(rng: Rng): DrillQuestion {
  const avg = 10 * ri(rng, 4, 15);
  const parts = splitUnits(rng, avg / 2, 5, 1).map((u) => u * 10);
  const total = avg * 5;
  const { options, answer } = choices(rng, avg, [avg + 10, avg - 10, total, Math.round(total / 4)]);
  return {
    prompt: (
      <>
        <div>What is the average yearly output over the five years?</div>
        <MiniTable head={["Output (units)", "2019", "2020", "2021", "2022", "2023"]} rows={[["Plant X", ...parts]]} />
      </>
    ),
    options,
    answer,
    solution: `Sum = ${parts.join(" + ")} = ${total}. Average = ${total} / 5 = ${avg}.`,
    shortcut: "Count the years before you divide. Dividing by 4 instead of 5 is a common slip.",
  };
}

function qPieValue(rng: Rng): DrillQuestion {
  const units = splitUnits(rng, 20, 5, 1);
  const h = ri(rng, 0, 4);
  const total = 100 * ri(rng, 20, 80);
  const deg = units[h] * 18;
  const val = (total * units[h] * 5) / 100;
  const fmt = (x: number) => `₹${inr(x)}`;
  const { options, answer } = choices(rng, fmt(val), [
    fmt((total * deg) / 100),
    fmt((total * (360 - deg)) / 360),
    fmt((total * deg) / 180),
    fmt((total * deg) / 720),
    fmt(total / deg),
  ]);
  return {
    prompt: (
      <>
        <div>
          A pie chart shows how a family spends ₹{inr(total)} in a month. How much is spent on {HEADS[h]}?
        </div>
        <MiniTable head={["Head", ...HEADS]} rows={[["Angle", ...units.map((u) => `${u * 18}°`)]]} />
      </>
    ),
    options,
    answer,
    solution: `${HEADS[h]} = ${deg}°. Share = ${deg} / 360 = ${units[h] * 5}%. Amount = ${units[h] * 5}% of ${inr(total)} = ₹${inr(val)}.`,
    shortcut: "The whole pie is 360 degrees, not 100. Use angle / 360.",
  };
}

function qExtreme(rng: Rng): DrillQuestion {
  const p = YEARS.map(() => 10 * ri(rng, 3, 15));
  const q = YEARS.map(() => 10 * ri(rng, 3, 15));
  const hi = rng() < 0.5;
  const tot = () => p.map((v, i) => v + q[i]);
  let t = tot();
  const target = hi ? Math.max(...t) : Math.min(...t);
  const idx = t.indexOf(target);
  p[idx] += hi ? 10 : -10;
  t = tot();
  const yr = String(YEARS[idx]);
  const { options, answer } = choices(rng, yr, YEARS.map(String).filter((y) => y !== yr));
  return {
    prompt: (
      <>
        <div>In which year were the combined sales of P and Q the {hi ? "highest" : "lowest"}?</div>
        <MiniTable head={["Sales (₹ crore)", ...YEARS.map(String)]} rows={[["P", ...p], ["Q", ...q]]} />
      </>
    ),
    options,
    answer,
    solution: `Combined totals: ${YEARS.map((y, i) => `${y} = ${t[i]}`).join(", ")}. The ${hi ? "highest" : "lowest"} is ${t[idx]}, in ${yr}.`,
    shortcut: "Add column by column and keep only the best total so far.",
  };
}

function qShare(rng: Rng): DrillQuestion {
  const units = splitUnits(rng, 20, 4, 2);
  const k = ri(rng, 10, 40);
  const items = ["Wheat", "Rice", "Maize", "Pulses"];
  const vals = units.map((u) => u * k);
  const T = 20 * k;
  const h = ri(rng, 0, 3);
  const p = units[h] * 5;
  const wrong = (vals[h] / (T - vals[h])) * 100;
  const { options, answer } = choices(rng, `${p}%`, [`${p + 5}%`, `${p - 5}%`, `${p + 10}%`, `${f1(wrong)}%`, `${Math.round(vals[h] / 10)}%`]);
  return {
    prompt: (
      <>
        <div>What percent of the total production is {items[h]}?</div>
        <MiniTable head={["Crop", ...items]} rows={[["Tonnes (thousand)", ...vals]]} />
      </>
    ),
    options,
    answer,
    solution: `Total = ${vals.join(" + ")} = ${T}. Share of ${items[h]} = ${vals[h]} / ${T} × 100 = ${p}%.`,
    shortcut: "The total is the sum of ALL items, including the one you are asked about.",
  };
}

function genDI(rng: Rng): DrillQuestion {
  return pick(rng, [qChange, qRatio, qAverage, qPieValue, qExtreme, qShare])(rng);
}

export function DataDrill() {
  return <PracticeDrill generate={genDI} title="Data interpretation drill" caption="Tables and pies come as text. Read the table, pick the cells, then calculate." />;
}
