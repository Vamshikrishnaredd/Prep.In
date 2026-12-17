"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion } from "@/components/viz/drill";

/* ---------- helpers ---------- */

function n2(v: number): string {
  return String(Math.round(v * 100) / 100);
}
function rs(v: number): string {
  return `₹${n2(v)}`;
}
function pc(v: number): string {
  return `${n2(v)}%`;
}
function barPct(v: number, max: number): string {
  return `${Math.max(0, (v / max) * 100).toFixed(2)}%`;
}

function Bar({
  label,
  value,
  max,
  color,
  note,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  note?: string;
}) {
  return (
    <div className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
      <div className="mb-1 text-center text-xs font-semibold tabular-nums">{rs(value)}</div>
      <div
        className="w-full max-w-24 rounded-t-md transition-[height] duration-150"
        style={{ height: barPct(value, max), backgroundColor: color }}
      />
      <div className="mt-1 text-center text-xs font-semibold">{label}</div>
      <div className="h-8 text-center text-[11px] leading-tight text-neutral-500">{note ?? ""}</div>
    </div>
  );
}

/* ---------- 1. Price ladder ---------- */

export function PriceLadder() {
  const [cp, setCp] = useState(500);
  const [m, setM] = useState(20);
  const [d, setD] = useState(20);
  const mp = cp * (1 + m / 100);
  const sp = mp * (1 - d / 100);
  const diff = sp - cp;
  const pct = (diff / cp) * 100;
  const net = m - d - (m * d) / 100;
  const word = diff > 0.0001 ? "Profit" : diff < -0.0001 ? "Loss" : "No profit, no loss";
  const color = diff > 0.0001 ? C.green : diff < -0.0001 ? C.red : C.muted;
  const max = Math.max(cp, mp, sp) * 1.05;

  return (
    <Figure
      title="The price ladder: CP, marked price, selling price"
      caption="Profit and loss are always measured on the cost price (CP), even when the discount is on the marked price (MP)."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Cost price (CP)" value={cp} onChange={setCp} min={100} max={1000} step={50} format={rs} />
          <Slider label="Mark up on CP" value={m} onChange={setM} min={0} max={100} step={5} format={pc} />
          <Slider label="Discount on MP" value={d} onChange={setD} min={0} max={60} step={5} format={pc} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setM(20);
              setD(20);
            }}
          >
            Try the trap: 20% up, 20% off
          </Button>
        </ControlGrid>
      }
    >
      <div className="flex h-56 items-end gap-2">
        <Bar label="CP" value={cp} max={max} color={C.blue} />
        <Bar label="MP" value={mp} max={max} color={C.orange} note={`CP + ${pc(m)} of CP`} />
        <Bar label="SP" value={sp} max={max} color={color === C.muted ? C.aqua : color} note={`MP − ${pc(d)} of MP`} />
      </div>
      <Readouts cols={3}>
        <Readout label="Marked price" value={rs(mp)} />
        <Readout label="Selling price" value={rs(sp)} />
        <Readout label={word} value={`${rs(Math.abs(diff))}  (${pc(Math.abs(pct))})`} color={color} sub="on CP" />
      </Readouts>
      <p className="mt-3 text-sm">
        Short way: net % = {m} − {d} − ({m} × {d}) ÷ 100 = <strong>{pc(net)}</strong>
        {net < -0.0001 ? " (a loss)" : net > 0.0001 ? " (a profit)" : ""}. The discount is taken on a bigger number
        (MP), so it cuts more than the markup added.
      </p>
    </Figure>
  );
}

/* ---------- 2. Successive discounts ---------- */

export function SuccessiveDiscounts() {
  const [mp, setMp] = useState(2000);
  const [d1, setD1] = useState(20);
  const [d2, setD2] = useState(10);
  const [d3, setD3] = useState(0);
  const p1 = mp * (1 - d1 / 100);
  const p2 = p1 * (1 - d2 / 100);
  const p3 = p2 * (1 - d3 / 100);
  const eq = (1 - p3 / mp) * 100;
  const wrong = d1 + d2 + d3;
  const rev = mp * (1 - d3 / 100) * (1 - d2 / 100) * (1 - d1 / 100);
  const two = d1 + d2 - (d1 * d2) / 100;
  const rows: { label: string; v: number; color: string }[] = [
    { label: "Marked price", v: mp, color: C.orange },
    { label: `After ${pc(d1)}`, v: p1, color: C.blue },
    { label: `After ${pc(d2)} more`, v: p2, color: C.aqua },
  ];
  if (d3 > 0) rows.push({ label: `After ${pc(d3)} more`, v: p3, color: C.green });

  return (
    <Figure
      title="Stack discounts: the single equivalent discount"
      caption="Each discount works on the price left by the one before. Set the third slider to 0 for just two discounts."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Marked price" value={mp} onChange={setMp} min={500} max={5000} step={100} format={rs} />
          <Slider label="First discount" value={d1} onChange={setD1} min={0} max={50} step={5} format={pc} />
          <Slider label="Second discount" value={d2} onChange={setD2} min={0} max={50} step={5} format={pc} />
          <Slider label="Third discount" value={d3} onChange={setD3} min={0} max={50} step={5} format={pc} />
        </ControlGrid>
      }
    >
      <div className="space-y-2">
        {rows.map((r, i) => (
          // Equal discounts give equal labels, so key by position.
          <div key={i}>
            <div className="flex justify-between text-xs">
              <span>{r.label}</span>
              <span className="font-semibold tabular-nums">{rs(r.v)}</span>
            </div>
            <div className="h-5 w-full rounded bg-neutral-200/60">
              <div
                className="h-5 rounded transition-[width] duration-150"
                style={{ width: barPct(r.v, mp), backgroundColor: r.color }}
              />
            </div>
          </div>
        ))}
      </div>
      <Readouts cols={4}>
        <Readout label="You pay" value={rs(p3)} color={C.green} />
        <Readout label="Single equivalent" value={pc(eq)} color={C.blue} sub="one discount, same price" />
        <Readout label="Wrong: add them" value={pc(wrong)} color={C.red} sub={`${pc(wrong - eq)} too big`} />
        <Readout label="Reverse order" value={rs(rev)} sub={Math.abs(rev - p3) < 0.005 ? "same price" : "different"} />
      </Readouts>
      <p className="mt-3 text-sm">
        For two discounts: {d1} + {d2} − ({d1} × {d2}) ÷ 100 = <strong>{pc(two)}</strong>. Order does not matter,
        because you multiply the same fractions ({100 - d1}% and {100 - d2}% of the price) and 3 × 4 = 4 × 3.
      </p>
    </Figure>
  );
}

export function BuyGetFree() {
  const [buy, setBuy] = useState(3);
  const [free, setFree] = useState(1);
  const total = buy + free;
  const disc = (free / total) * 100;
  const items = Array.from({ length: total }, (_, i) => i);
  return (
    <Figure
      title="Buy 3 get 1 free is a discount"
      caption="You pay for the 'buy' items only, but take home all of them. The free items are the discount."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Buy" value={buy} onChange={setBuy} min={1} max={10} step={1} />
          <Slider label="Get free" value={free} onChange={setFree} min={1} max={5} step={1} />
        </ControlGrid>
      }
    >
      <div className="flex flex-wrap gap-2">
        {items.map((i) => (
          <div
            key={i}
            className="flex h-12 w-12 items-center justify-center rounded-md text-xs font-semibold text-white"
            style={{ backgroundColor: i < buy ? C.blue : C.green }}
          >
            {i < buy ? "Pay" : "Free"}
          </div>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="You take home" value={`${total} items`} />
        <Readout label="You pay for" value={`${buy} items`} />
        <Readout label="Discount" value={pc(disc)} color={C.green} sub={`${free} ÷ ${total}`} />
      </Readouts>
      <p className="mt-3 text-sm">
        Discount % = free ÷ (buy + free) × 100 = {free} ÷ {total} × 100 = <strong>{pc(disc)}</strong>. Not {free} ÷{" "}
        {buy}!
      </p>
    </Figure>
  );
}

/* ---------- 3. False weights ---------- */

export function FalseWeight() {
  const [w, setW] = useState(800);
  const [m, setM] = useState(0);
  const err = 1000 - w;
  const gain = (err / w) * 100;
  const total = ((1 + gain / 100) * (1 + m / 100) - 1) * 100;
  const angle = (err / 1000) * 40;
  const rad = (angle * Math.PI) / 180;
  const L = 110;
  const cx = 200;
  const cy = 50;
  const dx = Math.round(L * Math.cos(rad) * 1000) / 1000;
  const dy = Math.round(L * Math.sin(rad) * 1000) / 1000;
  const lx = cx - dx;
  const ly = cy + dy;
  const rx = cx + dx;
  const ry = cy - dy;
  const hang = 50;

  return (
    <Figure
      title="The dishonest dealer's scale"
      caption="The dealer calls this a '1 kg' weight. The honest 1 kg is on the left. The lighter the dealer's weight, the more he gains."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Dealer's '1 kg' weight really is" value={w} onChange={setW} min={500} max={1000} step={10} format={(v) => `${v} g`} />
          <Slider label="Also sells above cost by" value={m} onChange={setM} min={0} max={30} step={5} format={pc} />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 400 210" className="mx-auto w-full max-w-md" role="img" aria-label="Balance scale tipping toward the honest weight">
        <polygon points="200,50 180,190 220,190" fill={C.grid} />
        <line x1={lx} y1={ly} x2={rx} y2={ry} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={6} fill={C.ink} />
        <line x1={lx} y1={ly} x2={lx} y2={ly + hang} stroke={C.muted} strokeWidth={1.5} />
        <line x1={rx} y1={ry} x2={rx} y2={ry + hang} stroke={C.muted} strokeWidth={1.5} />
        <rect x={lx - 38} y={ly + hang} width={76} height={34} rx={6} fill={C.blue} />
        <text x={lx} y={ly + hang + 21} textAnchor="middle" fontSize={13} fill="#fff" fontWeight={600}>
          {"Honest 1000 g"}
        </text>
        <rect x={rx - 38} y={ry + hang} width={76} height={34} rx={6} fill={C.orange} />
        <text x={rx} y={ry + hang + 21} textAnchor="middle" fontSize={13} fill="#fff" fontWeight={600}>
          {`Dealer's ${w} g`}
        </text>
      </svg>
      <Readouts cols={4}>
        <Readout label="Customer pays for" value="1000 g" />
        <Readout label="Customer gets" value={`${w} g`} color={C.red} />
        <Readout label="Gain from weight" value={pc(gain)} color={C.green} sub={`${err} ÷ ${w}`} />
        <Readout label="Total gain" value={pc(total)} color={C.blue} sub={m > 0 ? "weight and markup" : "no markup"} />
      </Readouts>
      <p className="mt-3 text-sm">
        Profit % = error ÷ (true value − error) × 100 = {err} ÷ ({1000} − {err}) × 100 = <strong>{pc(gain)}</strong>.
        {m > 0
          ? ` With ${m}% markup too: (1 + ${n2(gain / 100)}) × (1 + ${m / 100}) − 1 = ${pc(total)}. Gains multiply.`
          : " Add a markup and the two gains multiply, they do not just add."}
      </p>
    </Figure>
  );
}

/* ---------- 4. Same SP, x% profit and x% loss ---------- */

export function SameSP() {
  const [x, setX] = useState(20);
  const S = 1200;
  const cpA = S / (1 + x / 100);
  const cpB = S / (1 - x / 100);
  const gainA = S - cpA;
  const lossB = cpB - S;
  const netLoss = lossB - gainA;
  const lossPct = (netLoss / (cpA + cpB)) * 100;
  const formula = (x * x) / 100;
  const max = cpB * 1.05;
  return (
    <Figure
      title="Two articles, same selling price: always a loss"
      caption="Each sells for ₹1,200. One at x% profit, the other at x% loss. The loss is bigger because x% of the larger CP is more rupees."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="x (profit on one, loss on the other)" value={x} onChange={setX} min={5} max={50} step={5} format={pc} />
        </ControlGrid>
      }
    >
      <div className="flex h-52 items-end gap-2">
        <Bar label="A: CP" value={cpA} max={max} color={C.blue} />
        <Bar label="A: SP" value={S} max={max} color={C.green} note={`profit ${rs(gainA)}`} />
        <Bar label="B: CP" value={cpB} max={max} color={C.blue} />
        <Bar label="B: SP" value={S} max={max} color={C.red} note={`loss ${rs(lossB)}`} />
      </div>
      <Readouts cols={3}>
        <Readout label="Gain on A" value={rs(gainA)} color={C.green} />
        <Readout label="Loss on B" value={rs(lossB)} color={C.red} />
        <Readout label="Net loss" value={`${rs(netLoss)} (${pc(lossPct)})`} color={C.red} sub="on total CP" />
      </Readouts>
      <p className="mt-3 text-sm">
        Shortcut: loss % = x² ÷ 100 = {x} × {x} ÷ 100 = <strong>{pc(formula)}</strong>. It matches the bars. It does not
        depend on the price ₹1,200.
      </p>
    </Figure>
  );
}

/* ---------- 5. Practice drill ---------- */

type Rng = Parameters<typeof ri>[0];

function genProfit(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 5);
  if (t === 0) {
    const cp = 20 * ri(rng, 5, 60);
    const p = pick(rng, [5, 10, 15, 20, 25, 30, 40]);
    const sp = (cp * (100 + p)) / 100;
    const c = choices(rng, sp, [cp - (cp * p) / 100, cp + p, sp + cp / 10, (cp * (100 + p)) / 10]);
    return {
      prompt: `A table costs ₹${cp}. It is sold at a profit of ${p}%. Find the selling price (₹).`,
      options: c.options,
      answer: c.answer,
      solution: `Profit = ${p}% of ${cp} = ${(cp * p) / 100}. SP = ${cp} + ${(cp * p) / 100} = ${sp}.`,
      shortcut: `SP = CP × (100 + ${p}) ÷ 100.`,
    };
  }
  if (t === 1) {
    const [m, d] = pick(rng, [
      [20, 10],
      [20, 20],
      [25, 20],
      [40, 25],
      [50, 20],
      [40, 10],
      [50, 10],
      [30, 10],
      [50, 40],
      [40, 20],
    ]);
    const net = m - d - (m * d) / 100;
    const c = choices(rng, net, [m - d, m - d + (m * d) / 100, -net, m + d]);
    return {
      prompt: `A shopkeeper marks goods ${m}% above cost and gives a ${d}% discount. Net profit % (a loss is negative)?`,
      options: c.options,
      answer: c.answer,
      solution: `Take CP = 100. MP = ${100 + m}. SP = ${100 + m} × ${(100 - d) / 100} = ${100 + net}. Profit = ${net}%.`,
      shortcut: `${m} − ${d} − (${m} × ${d}) ÷ 100 = ${net}.`,
    };
  }
  if (t === 2) {
    const [a, b] = pick(rng, [
      [20, 10],
      [20, 20],
      [50, 20],
      [40, 25],
      [30, 20],
      [10, 10],
      [25, 20],
      [50, 10],
      [40, 10],
      [50, 50],
    ]);
    const eq = a + b - (a * b) / 100;
    const c = choices(rng, eq, [a + b, a + b + (a * b) / 100, (a * b) / 100, Math.abs(a - b)]);
    return {
      prompt: `Two successive discounts of ${a}% and ${b}%. What single discount is the same? (%)`,
      options: c.options,
      answer: c.answer,
      solution: `Pay ${100 - a}% then ${100 - b}% of that: 100 × ${(100 - a) / 100} × ${(100 - b) / 100} = ${100 - eq}. Discount = ${eq}%.`,
      shortcut: `${a} + ${b} − (${a} × ${b}) ÷ 100 = ${eq}.`,
    };
  }
  if (t === 3) {
    const w = pick(rng, [800, 500, 625, 400]);
    const e = 1000 - w;
    const ans = (e * 100) / w;
    const c = choices(rng, ans, [e / 10, (e * 100) / 1000 + 5, (w * 100) / 1000, (e * 100) / (w + e / 2)]);
    return {
      prompt: `A dealer sells at cost price but uses ${String(w).startsWith("8") ? "an" : "a"} ${w} g weight for 1 kg. His gain % is?`,
      options: c.options,
      answer: c.answer,
      solution: `He gives ${w} g but charges for 1000 g. Error = ${e} g. Gain = ${e} ÷ ${w} × 100 = ${ans}%.`,
      shortcut: `Error ÷ (true − error) × 100 = ${e} ÷ ${w} × 100.`,
    };
  }
  if (t === 4) {
    const x = pick(rng, [10, 20, 30, 40, 50]);
    const ans = (x * x) / 100;
    const c = choices(rng, ans, [0, x, x / 2, x * x / 10]);
    return {
      prompt: `Two articles are sold at ₹1,000 each. One at ${x}% profit, the other at ${x}% loss. Overall loss % is?`,
      options: c.options,
      answer: c.answer,
      solution: `Same SP, equal profit and loss % always gives a loss of x² ÷ 100 = ${x} × ${x} ÷ 100 = ${ans}%.`,
      shortcut: "Loss % = x² ÷ 100.",
    };
  }
  const [a, b] = pick(rng, [
    [12, 10],
    [15, 12],
    [6, 5],
    [5, 4],
    [10, 8],
    [9, 6],
    [20, 16],
    [15, 10],
    [7, 5],
  ]);
  const ans = ((a - b) * 100) / b;
  const c = choices(rng, ans, [((a - b) * 100) / a, a - b, (a * 100) / b, ans + 10]);
  return {
    prompt: `The cost price of ${a} articles equals the selling price of ${b} articles. Profit % is?`,
    options: c.options,
    answer: c.answer,
    solution: `${a} × CP = ${b} × SP, so SP ÷ CP = ${a} ÷ ${b}. Take CP = ${b}, then SP = ${a}. Profit = (${a} − ${b}) ÷ ${b} × 100 = ${ans}%.`,
    shortcut: `(more − fewer) ÷ fewer × 100: divide by the smaller number.`,
  };
}

export function ProfitDrill() {
  return <PracticeDrill generate={genProfit} title="Profit and loss drill" />;
}
