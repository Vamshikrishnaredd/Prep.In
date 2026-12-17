"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";

/* ---------- helpers ---------- */

function s(n: number): string {
  return String(Math.round(n * 100) / 100);
}

function Bar({ label, value, max, color, note }: { label: string; value: number; max: number; color: string; note?: string }) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="mb-2">
      <div className="mb-1 flex justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums">{note ?? s(value)}</span>
      </div>
      <div className="h-6 w-full rounded bg-black/5">
        <div className="h-6 rounded" style={{ width: `${w.toFixed(2)}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

/* ---------- 1. Percent grid ---------- */

const FRACS: { label: string; v: number }[] = [
  { label: "1/2", v: 50 },
  { label: "1/3", v: 100 / 3 },
  { label: "1/4", v: 25 },
  { label: "1/5", v: 20 },
  { label: "1/6", v: 100 / 6 },
  { label: "1/7", v: 100 / 7 },
  { label: "1/8", v: 12.5 },
  { label: "1/9", v: 100 / 9 },
  { label: "1/10", v: 10 },
  { label: "1/11", v: 100 / 11 },
  { label: "1/12", v: 100 / 12 },
  { label: "1/16", v: 6.25 },
];

export function PercentGrid() {
  const [p, setP] = useState(12.5);
  const cells = Array.from({ length: 100 }, (_, i) => Math.max(0, Math.min(1, p - i)));
  const near = FRACS.find((f) => Math.abs(f.v - p) < 0.3);
  return (
    <Figure
      title="Shade p% of 100 squares"
      caption="Drag the slider, or tap a fraction below. When the shading matches a fraction, it lights up."
      controls={
        <Slider label="Percent p" value={p} onChange={setP} min={0} max={100} step={0.5} format={(v) => `${s(v)}%`} />
      }
    >
      <div className="mx-auto grid max-w-[18rem] grid-cols-10 gap-0.5">
        {cells.map((f, i) => (
          <div key={i} className="relative aspect-square overflow-hidden rounded-sm bg-black/10">
            <div className="absolute inset-y-0 left-0" style={{ width: `${(f * 100).toFixed(1)}%`, backgroundColor: C.blue }} />
          </div>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="Shaded" value={`${s(p)} of 100`} color={C.blue} />
        <Readout label="As a decimal" value={s(p / 100)} />
        <Readout label="Fraction" value={near ? near.label : "no match"} color={near ? C.green : undefined} sub={near ? `${s(near.v)}%` : "try a table value"} />
      </Readouts>
      <div className="mt-3 flex flex-wrap gap-2">
        {FRACS.map((f) => {
          const on = near === f;
          return (
            <button
              key={f.label}
              type="button"
              onClick={() => setP(f.v)}
              className="rounded border px-2 py-1 text-xs tabular-nums"
              style={{ backgroundColor: on ? C.blue : "transparent", color: on ? "#fff" : undefined, borderColor: C.grid }}
            >
              {f.label} = {s(f.v)}%
            </button>
          );
        })}
      </div>
    </Figure>
  );
}

export function SwapTrick() {
  const [x, setX] = useState(8);
  const [y, setY] = useState(50);
  const a = (x * y) / 100;
  return (
    <Figure
      title="x% of y = y% of x"
      caption="Both boxes always show the same number. Pick the form that is easier to calculate."
      controls={
        <ControlGrid cols={2}>
          <Slider label="x" value={x} onChange={setX} min={1} max={100} step={1} format={(v) => `${v}`} />
          <Slider label="y" value={y} onChange={setY} min={5} max={200} step={5} format={(v) => `${v}`} />
        </ControlGrid>
      }
    >
      <Readouts cols={2}>
        <Readout label={`${x}% of ${y}`} value={s(a)} color={C.blue} sub={`${x} x ${y} / 100`} />
        <Readout label={`${y}% of ${x}`} value={s(a)} color={C.orange} sub={`${y} x ${x} / 100`} />
      </Readouts>
    </Figure>
  );
}

/* ---------- 2. Successive change ---------- */

export function SuccessiveChange() {
  const [a, setA] = useState(20);
  const [b, setB] = useState(-20);
  const v1 = 100 * (1 + a / 100);
  const v2 = v1 * (1 + b / 100);
  const net = a + b + (a * b) / 100;
  const max = Math.max(100, v1, v2) * 1.05;
  const sign = (n: number) => (n > 0 ? `+${s(n)}` : s(n));
  return (
    <Figure
      title="Two changes in a row"
      caption="Start at 100. Apply the first change, then the second one on the new value. Try a = 20 and b = -20."
      controls={
        <ControlGrid cols={2}>
          <Slider label="First change a" value={a} onChange={setA} min={-50} max={100} step={5} format={(v) => `${v}%`} />
          <Slider label="Second change b" value={b} onChange={setB} min={-50} max={100} step={5} format={(v) => `${v}%`} />
        </ControlGrid>
      }
    >
      <Bar label="Start" value={100} max={max} color={C.blue} />
      <Bar label={`After ${sign(a)}%`} value={v1} max={max} color={C.orange} />
      <Bar label={`After ${sign(b)}% more`} value={v2} max={max} color={v2 >= 100 ? C.green : C.red} />
      <Readouts cols={3}>
        <Readout label="a + b" value={`${sign(a + b)}%`} sub="the wrong shortcut" />
        <Readout label="ab / 100" value={sign((a * b) / 100)} sub="the missing part" />
        <Readout label="Net change" value={`${sign(net)}%`} color={net >= 0 ? C.green : C.red} sub="a + b + ab/100" />
      </Readouts>
      {a + b === 0 && a !== 0 ? (
        <p className="mt-2 text-sm">Equal rise and fall never cancel. You always end with a loss of {s((a * a) / 100)}%.</p>
      ) : null}
    </Figure>
  );
}

export function PriceConsumption() {
  const [r, setR] = useState(25);
  const [mode, setMode] = useState("rise");
  const rise = mode === "rise";
  const change = rise ? (r / (100 + r)) * 100 : (r / (100 - r)) * 100;
  const newQty = rise ? 100 - change : 100 + change;
  const max = Math.max(100, newQty) * 1.05;
  return (
    <Figure
      title="Keep the spending the same"
      caption="You spend the same money every month. If the price moves, how much must you buy more or less?"
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Price"
            value={mode}
            onChange={setMode}
            options={[
              { value: "rise", label: "rises" },
              { value: "fall", label: "falls" },
            ]}
          />
          <Slider label="Price change r" value={r} onChange={setR} min={5} max={80} step={5} format={(v) => `${v}%`} />
        </ControlGrid>
      }
    >
      <Bar label="Old buying (units)" value={100} max={max} color={C.blue} />
      <Bar label="New buying (units)" value={newQty} max={max} color={rise ? C.red : C.green} note={s(newQty)} />
      <Readouts cols={2}>
        <Readout label={rise ? "Cut buying by" : "Buy more by"} value={`${s(change)}%`} color={rise ? C.red : C.green} sub={rise ? `${r} / (100 + ${r})` : `${r} / (100 - ${r})`} />
        <Readout label="Money spent" value="same" sub="price x units unchanged" />
      </Readouts>
    </Figure>
  );
}

/* ---------- 3. The base trap ---------- */

export function BaseTrap() {
  const [A, setA] = useState(125);
  const [B, setB] = useState(100);
  const max = 210;
  const pa = ((A - B) / B) * 100;
  const pb = ((B - A) / A) * 100;
  const word = (n: number) => (n >= 0 ? "more" : "less");
  const wordInv = (n: number) => (n >= 0 ? "less" : "more");
  return (
    <Figure
      title="Same gap, two different percents"
      caption="The gap is the same. The base (the number after than) changes the answer. The base is the thing you divide by."
      controls={
        <ControlGrid cols={2}>
          <Slider label="A" value={A} onChange={setA} min={20} max={200} step={5} format={(v) => `${v}`} />
          <Slider label="B" value={B} onChange={setB} min={20} max={200} step={5} format={(v) => `${v}`} />
        </ControlGrid>
      }
    >
      <Bar label="A" value={A} max={max} color={C.blue} />
      <Bar label="B" value={B} max={max} color={C.orange} />
      <Readouts cols={2}>
        <Readout label={`A is ${s(Math.abs(pa))}% ${word(pa)} than B`} value={`${s(Math.abs(pa))}%`} color={C.blue} sub={`gap ${Math.abs(A - B)} / base B = ${B}`} />
        <Readout label={`B is ${s(Math.abs(pb))}% ${wordInv(pa)} than A`} value={`${s(Math.abs(pb))}%`} color={C.orange} sub={`gap ${Math.abs(A - B)} / base A = ${A}`} />
      </Readouts>
      {A === B ? <p className="mt-2 text-sm">A and B are equal, so both percents are 0.</p> : null}
    </Figure>
  );
}

export function PointsVsPercent() {
  const [r1, setR1] = useState(8);
  const [r2, setR2] = useState(10);
  const pts = r2 - r1;
  const pc = (pts / r1) * 100;
  return (
    <Figure
      title="Percentage points or percent?"
      caption="A rate moves from r1 to r2. The points are a plain subtraction. The percent change divides by the old rate."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Old rate r1" value={r1} onChange={setR1} min={1} max={40} step={1} format={(v) => `${v}%`} />
          <Slider label="New rate r2" value={r2} onChange={setR2} min={1} max={40} step={1} format={(v) => `${v}%`} />
        </ControlGrid>
      }
    >
      <Bar label="Old rate" value={r1} max={40} color={C.blue} note={`${r1}%`} />
      <Bar label="New rate" value={r2} max={40} color={C.orange} note={`${r2}%`} />
      <Readouts cols={2}>
        <Readout label="Change in points" value={`${pts >= 0 ? "+" : ""}${pts} points`} color={C.blue} sub="r2 - r1" />
        <Readout label="Change in percent" value={`${pc >= 0 ? "+" : ""}${s(pc)}%`} color={C.orange} sub={`${pts} / ${r1} x 100`} />
      </Readouts>
    </Figure>
  );
}

/* ---------- 4. Practice drill ---------- */

function genPercent(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 5);

  if (t === 0) {
    const p = pick(rng, [5, 10, 12.5, 15, 20, 25, 30, 35, 40, 45, 60, 75]);
    const y = 80 * ri(rng, 1, 20);
    const ans = (p * y) / 100;
    const c = choices(rng, ans, [ans * 10, y - ans, ans / 2, ans + p]);
    return {
      prompt: `Find ${p}% of ${y}.`,
      options: c.options,
      answer: c.answer,
      solution: `${p}% of ${y} = ${p} x ${y} / 100 = ${ans}.`,
      shortcut: "Use a fraction you know: 12.5% = 1/8, 25% = 1/4, 20% = 1/5.",
    };
  }

  if (t === 1) {
    const pct = pick(rng, [10, 20, 25, 40, 50, -10, -20, -25, -40, -50]);
    const old = 20 * ri(rng, 3, 25);
    const nw = (old * (100 + pct)) / 100;
    const base = nw > old ? "increase" : "decrease";
    const other = nw > old ? "decrease" : "increase";
    const wrong = (Math.abs(nw - old) / nw) * 100;
    const c = choices(rng, `${s(Math.abs(pct))}% ${base}`, [`${s(wrong)}% ${base}`, `${s(Math.abs(pct))}% ${other}`, `${s(Math.abs(pct) + 5)}% ${base}`, `${s(Math.abs(pct) + 10)}% ${base}`, `${s(wrong)}% ${other}`]);
    return {
      prompt: `A price changes from ₹${old} to ₹${nw}. What is the percentage change?`,
      options: c.options,
      answer: c.answer,
      solution: `Change = ${Math.abs(nw - old)}. Base is the OLD price ${old}. ${Math.abs(nw - old)} / ${old} x 100 = ${s(Math.abs(pct))}% ${base}.`,
      shortcut: "Always divide the change by the starting value.",
    };
  }

  if (t === 2) {
    const a = pick(rng, [10, 20, 30, 40, 50]);
    const b = pick(rng, [-10, -20, -30, -40, -50, 10, 20, 30]);
    const net = a + b + (a * b) / 100;
    const f = (n: number) => (n >= 0 ? `+${s(n)}%` : `${s(n)}%`);
    const say = (n: number) => (n >= 0 ? `rises by ${n}%` : `falls by ${Math.abs(n)}%`);
    const c = choices(rng, f(net), [f(a + b), f(-net), f(net + 5), f(a + b + 5)]);
    return {
      prompt: `A price first ${say(a)}, then ${say(b)}. What is the net change?`,
      options: c.options,
      answer: c.answer,
      solution: `Net = a + b + ab/100 = ${a} + (${b}) + (${a} x ${b})/100 = ${s(net)}%.`,
      shortcut: "Do not stop at a + b. Add the small product ab/100.",
    };
  }

  if (t === 3) {
    const p = pick(rng, [25, 100, 150, 300, 400]);
    const q = (p / (100 + p)) * 100;
    if (ri(rng, 0, 1) === 0) {
      const c = choices(rng, `${s(q)}%`, [`${p}%`, `${s(100 - q)}%`, `${s(q + 10)}%`, `${s(q / 2)}%`, `${s(q + 25)}%`]);
      return {
        prompt: `A is ${p}% more than B. B is what percent less than A?`,
        options: c.options,
        answer: c.answer,
        solution: `Let B = 100. A = ${100 + p}. B is ${p} below A, so ${p} / ${100 + p} x 100 = ${s(q)}%.`,
        shortcut: "Rise p% gives fall p/(100+p) x 100%. The base changed.",
      };
    }
    const c = choices(rng, `${s(p)}%`, [`${s(q)}%`, `${s(100 - q)}%`, `${s(p + 10)}%`, `${s(p / 2)}%`, `${s(p + 25)}%`]);
    return {
      prompt: `B is ${s(q)}% less than A. A is what percent more than B?`,
      options: c.options,
      answer: c.answer,
      solution: `Let A = 100. B = ${s(100 - q)}. A is ${s(q)} above B, so ${s(q)} / ${s(100 - q)} x 100 = ${p}%.`,
      shortcut: "Fall q% gives rise q/(100-q) x 100%.",
    };
  }

  if (t === 4) {
    const r = pick(rng, [10, 20, 25, -10, -20]);
    const P = 400 * ri(rng, 1, 25);
    const ans = (P * (100 + r) * (100 + r)) / 10000;
    const simple = (P * (100 + 2 * r)) / 100;
    const opp = (P * (100 - r) * (100 - r)) / 10000;
    const c = choices(rng, ans, [simple, opp, P]);
    const grow = r > 0;
    return {
      prompt: grow
        ? `A town has ${P} people. The population grows ${r}% every year. How many people after 2 years?`
        : `A machine costs ₹${P}. It loses ${Math.abs(r)}% of its value every year. What is its value after 2 years?`,
      options: c.options,
      answer: c.answer,
      solution: `Two equal changes: ${P} x ${(100 + r) / 100} x ${(100 + r) / 100} = ${ans}.`,
      shortcut: `Two changes of ${r}% give ${s(2 * r + (r * r) / 100)}% in all.`,
    };
  }

  const p = pick(rng, [30, 35, 40, 45]);
  const T = 20 * ri(rng, 10, 50);
  const pass = (p * T) / 100;
  const f = ri(rng, 5, 25);
  const m = pass - f;
  const c = choices(rng, T, [(m * 100) / p, (pass * 100) / (100 - p), pass]);
  return {
    prompt: `A student scores ${m} marks and fails by ${f} marks. The pass mark is ${p}% of the total. What is the total?`,
    options: c.options,
    answer: c.answer,
    solution: `Pass marks = ${m} + ${f} = ${pass}. That is ${p}% of the total, so total = ${pass} x 100 / ${p} = ${T}.`,
    shortcut: "Pass mark = marks scored + marks short. Then turn the percent around.",
  };
}

export function PercentDrill() {
  return <PracticeDrill generate={genPercent} title="Percentage drill" />;
}
