"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { choices, pick, PracticeDrill, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { fmt } from "@/lib/format";

/* ------------------------------------------------------------------ helpers */

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/* ------------------------------------------------------------ 1. BODMAS stepper */

type Step = { pre: string; hot: string; post: string; to: string; rule: string; why: string };
type Problem = { name: string; start: string; steps: Step[]; answer: string; note?: string };

const PROBLEMS: Problem[] = [
  {
    name: "48 ÷ 6 × 2",
    start: "48 ÷ 6 × 2",
    note: "The trap: many students do 6 × 2 first and get 4. That is wrong.",
    steps: [
      { pre: "", hot: "48 ÷ 6", post: " × 2", to: "8", rule: "Division / Multiplication, left to right", why: "÷ and × have the SAME rank. So we go from left to right. The first one from the left is ÷." },
      { pre: "", hot: "8 × 2", post: "", to: "16", rule: "Division / Multiplication, left to right", why: "Now only × is left. 8 × 2 = 16." },
    ],
    answer: "16",
  },
  {
    name: "12 + 6 × (8 − 3) − 10 ÷ 2",
    start: "12 + 6 × (8 − 3) − 10 ÷ 2",
    steps: [
      { pre: "12 + 6 × ", hot: "(8 − 3)", post: " − 10 ÷ 2", to: "5", rule: "Brackets first", why: "Whatever is inside a bracket is done before everything else. 8 − 3 = 5." },
      { pre: "12 + ", hot: "6 × 5", post: " − 10 ÷ 2", to: "30", rule: "Division / Multiplication, left to right", why: "Now × and ÷ come before + and −. Going from the left, 6 × 5 is first. It gives 30." },
      { pre: "12 + 30 − ", hot: "10 ÷ 2", post: "", to: "5", rule: "Division / Multiplication, left to right", why: "One more ÷ is left. 10 ÷ 2 = 5." },
      { pre: "", hot: "12 + 30", post: " − 5", to: "42", rule: "Addition / Subtraction, left to right", why: "Only + and − remain. + and − also have the same rank, so go left to right. 12 + 30 = 42." },
      { pre: "", hot: "42 − 5", post: "", to: "37", rule: "Addition / Subtraction, left to right", why: "42 − 5 = 37." },
    ],
    answer: "37",
  },
  {
    name: "3/4 of 80 + 20 ÷ 4 × 2",
    start: "3/4 of 80 + 20 ÷ 4 × 2",
    note: "\"Of\" means multiply, and it is done before ÷ and ×.",
    steps: [
      { pre: "", hot: "3/4 of 80", post: " + 20 ÷ 4 × 2", to: "60", rule: "Of (it comes right after brackets)", why: "\"Of\" is a strong multiply. 80 ÷ 4 = 20, and 20 × 3 = 60." },
      { pre: "60 + ", hot: "20 ÷ 4", post: " × 2", to: "5", rule: "Division / Multiplication, left to right", why: "÷ is first from the left. 20 ÷ 4 = 5." },
      { pre: "60 + ", hot: "5 × 2", post: "", to: "10", rule: "Division / Multiplication, left to right", why: "5 × 2 = 10." },
      { pre: "", hot: "60 + 10", post: "", to: "70", rule: "Addition / Subtraction, left to right", why: "Last step: 60 + 10 = 70." },
    ],
    answer: "70",
  },
  {
    name: "100 − [20 + (15 − 5) × 2] ÷ 4",
    start: "100 − [20 + (15 − 5) × 2] ÷ 4",
    note: "Brackets inside brackets: work from the innermost ( ) to [ ] to { }.",
    steps: [
      { pre: "100 − [20 + ", hot: "(15 − 5)", post: " × 2] ÷ 4", to: "10", rule: "Innermost bracket first", why: "The round bracket sits inside the square bracket. Open the innermost one first: 15 − 5 = 10." },
      { pre: "100 − [20 + ", hot: "10 × 2", post: "] ÷ 4", to: "20", rule: "Inside the square bracket: × before +", why: "We are still inside [ ]. There, × comes before +. 10 × 2 = 20." },
      { pre: "100 − ", hot: "[20 + 20]", post: " ÷ 4", to: "40", rule: "Square bracket", why: "Now finish the bracket: 20 + 20 = 40." },
      { pre: "100 − ", hot: "40 ÷ 4", post: "", to: "10", rule: "Division / Multiplication, left to right", why: "÷ comes before −. 40 ÷ 4 = 10." },
      { pre: "", hot: "100 − 10", post: "", to: "90", rule: "Addition / Subtraction, left to right", why: "100 − 10 = 90." },
    ],
    answer: "90",
  },
];

export function BodmasStepper() {
  const [pi, setPi] = useState(0);
  const [k, setK] = useState(0);
  const prob = PROBLEMS[pi];
  const n = prob.steps.length;
  const lines = [
    ...prob.steps.map((s) => s.pre + s.hot + s.post),
    prob.answer,
  ];
  const kk = Math.min(k, n);
  const cur = prob.steps[Math.min(kk, n - 1)];
  return (
    <Figure
      title="BODMAS stepper: watch one operation at a time"
      caption="Press Next. The highlighted part is done now. Read the rule, then see the rewritten line."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Pick an expression"
            value={String(pi)}
            onChange={(v) => {
              setPi(Number(v));
              setK(0);
            }}
            options={PROBLEMS.map((p, i) => ({ value: String(i), label: i === 0 ? "48 ÷ 6 × 2" : `Example ${i + 1}` }))}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setK(Math.max(0, kk - 1))} disabled={kk === 0}>Back</Button>
            <Button size="sm" onClick={() => setK(Math.min(n, kk + 1))} disabled={kk === n}>Next step</Button>
            <Button variant="ghost" size="sm" onClick={() => setK(0)}>Start again</Button>
          </div>
        </div>
      }
    >
      <div className="space-y-2 font-mono text-base sm:text-lg">
        {lines.slice(0, kk + 1).map((line, j) => {
          const isCur = j === kk;
          const st = prob.steps[j];
          if (j === n) {
            return (
              <div key={j} className="rounded-lg px-3 py-2 font-semibold" style={{ backgroundColor: C.green + "22", color: C.text }}>
                = {prob.answer}
              </div>
            );
          }
          return (
            <div key={j} className="rounded-lg px-3 py-2" style={{ opacity: isCur ? 1 : 0.55, backgroundColor: isCur ? C.blue + "12" : "transparent" }}>
              {j > 0 ? "= " : ""}
              {isCur ? (
                <>
                  <span>{st.pre}</span>
                  <mark className="rounded px-1" style={{ backgroundColor: C.yellow + "88", color: C.text }}>{st.hot}</mark>
                  <span>{st.post}</span>
                </>
              ) : (
                line
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 rounded-lg border p-3 text-sm" style={{ borderColor: C.grid }}>
        {kk < n ? (
          <>
            <div className="mb-1 font-semibold">Step {kk + 1} of {n}: {cur.rule}</div>
            <div>{cur.why} The highlighted part becomes <b>{cur.to}</b>.</div>
          </>
        ) : (
          <div>
            <b>Answer: {prob.answer}.</b> {prob.note ?? "Each line used exactly one rule. Do the same on paper."}
          </div>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------ 2. squares area model */

export function SquareAreaModel() {
  const [mode, setMode] = useState<"minus" | "plus">("minus");
  const [d, setD] = useState(2);
  const minus = mode === "minus";
  const base = minus ? 100 : 50;
  const side = minus ? 100 : 50 + d;
  const n = minus ? 100 - d : 50 + d;
  const k = 240 / side;
  const u = (v: number) => r3(10 + v * k);
  const w = (v: number) => r3(v * k);
  const inner = minus ? 100 - d : 50;
  const rects: { x: number; y: number; w: number; h: number; c: string }[] = minus
    ? [
        { x: 0, y: 0, w: inner, h: inner, c: C.blue },
        { x: inner, y: 0, w: d, h: 100, c: C.orange },
        { x: 0, y: inner, w: inner, h: d, c: C.orange },
        { x: inner, y: inner, w: d, h: d, c: C.violet },
      ]
    : [
        { x: 0, y: 0, w: 50, h: 50, c: C.blue },
        { x: 50, y: 0, w: d, h: 50, c: C.orange },
        { x: 0, y: 50, w: 50, h: d, c: C.orange },
        { x: 50, y: 50, w: d, h: d, c: C.violet },
      ];
  const square = n * n;
  const left = minus ? 100 - 2 * d : 25 + d;
  const right = d * d;
  return (
    <Figure
      title="Squares near 100 and 50: see the area"
      caption="Move d. The blue block is the part you keep. Strips and the small corner give the two halves of the answer."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Segmented
            label="Which pattern"
            value={mode}
            onChange={(v) => setMode(v as "minus" | "plus")}
            options={[
              { value: "minus", label: "(100 − d)²" },
              { value: "plus", label: "(50 + d)²" },
            ]}
          />
          <Slider label="d" value={d} onChange={setD} min={1} max={9} step={1} format={(v) => String(v)} />
        </ControlGrid>
      }
    >
      <div className="flex flex-col items-center gap-3">
        <svg viewBox="0 0 260 260" className="w-full max-w-[280px]" role="img" aria-label="Area model of the square">
          {rects.map((r, i) => (
            <rect key={i} x={u(r.x)} y={u(r.y)} width={w(r.w)} height={w(r.h)} fill={r.c} fillOpacity={0.55} stroke={C.ink} strokeWidth={1} />
          ))}
          <text x={u(inner / 2)} y={u(inner / 2)} textAnchor="middle" fontSize="13" fill={C.text}>{minus ? `${n}²` : "50²"}</text>
        </svg>
        <div className="flex flex-wrap justify-center gap-3 text-xs">
          <span><span className="mr-1 inline-block h-3 w-3 rounded-sm align-middle" style={{ backgroundColor: C.blue }} />{minus ? "what you keep" : `50 × 50 = 2500`}</span>
          <span><span className="mr-1 inline-block h-3 w-3 rounded-sm align-middle" style={{ backgroundColor: C.orange }} />{minus ? "strips cut away" : "two strips 50 × d"}</span>
          <span><span className="mr-1 inline-block h-3 w-3 rounded-sm align-middle" style={{ backgroundColor: C.violet }} />corner d × d</span>
        </div>
      </div>
      <div className="mt-3 rounded-lg border p-3 text-center font-mono text-sm sm:text-base" style={{ borderColor: C.grid }}>
        {minus ? (
          <>
            {n}² = ({n} − {d}) <b>|</b> {d}² = {left} <b>|</b> {pad2(right)} = <b>{square}</b>
          </>
        ) : (
          <>
            {n}² = (25 + {d}) <b>|</b> {d}² = {left} <b>|</b> {pad2(right)} = <b>{square}</b>
          </>
        )}
      </div>
      <Readouts cols={3}>
        <Readout label="Number" value={String(n)} />
        <Readout label="Left part" value={String(left)} sub={minus ? `${n} − ${d}` : `25 + ${d}`} />
        <Readout label="Right part" value={pad2(right)} sub={`${d}² (two digits)`} />
      </Readouts>
      <p className="mt-2 text-xs" style={{ color: C.muted }}>
        Why it works: {minus ? `(100 − d)² = 100² − 2×100×d + d² = (100 − 2d)×100 + d².` : `(50 + d)² = 50² + 2×50×d + d² = (25 + d)×100 + d².`} Base is {base}. The corner d² is always written in two digits.
      </p>
    </Figure>
  );
}

/* ---------------------------------------------- 2b. ends in 5, and times 11 */

export function FiveAndEleven() {
  const [mode, setMode] = useState<"five" | "eleven">("five");
  const [m, setM] = useState(7);
  const [x, setX] = useState(47);
  const five = mode === "five";
  const num = m * 10 + 5;
  const lead = m * (m + 1);
  const a = Math.floor(x / 10);
  const b = x % 10;
  const s = a + b;
  const carry = s >= 10;
  const total = x * 11;
  return (
    <Figure
      title="Two quick tricks: numbers ending in 5, and × 11"
      caption="Slide the number and watch the digits do the work."
      controls={
        <div className="space-y-3">
          <Segmented
            value={mode}
            onChange={(v) => setMode(v as "five" | "eleven")}
            options={[
              { value: "five", label: "Square of n5" },
              { value: "eleven", label: "Multiply by 11" },
            ]}
          />
          {five ? (
            <Slider label="Tens digits n" value={m} onChange={setM} min={1} max={19} step={1} format={(v) => `${v}  (number ${v * 10 + 5})`} />
          ) : (
            <Slider label="Two-digit number" value={x} onChange={setX} min={10} max={99} step={1} format={(v) => String(v)} />
          )}
        </div>
      }
    >
      {five ? (
        <div className="space-y-2 text-center">
          <div className="font-mono text-lg">{num}² = {m} × {m + 1} <b>|</b> 25</div>
          <div className="font-mono text-lg">= {lead} <b>|</b> 25 = <b>{num * num}</b></div>
          <p className="text-sm" style={{ color: C.muted }}>
            Take the digits before the 5 (that is {m}). Multiply by the next number ({m + 1}). Write 25 after it. Check: {num} × {num} = {num * num}.
          </p>
        </div>
      ) : (
        <div className="space-y-3 text-center">
          <div className="flex items-end justify-center gap-2 font-mono text-2xl">
            <div className="rounded-lg px-3 py-2" style={{ backgroundColor: C.blue + "33" }}>{a}</div>
            <div className="rounded-lg px-3 py-2" style={{ backgroundColor: carry ? C.orange + "55" : C.yellow + "55" }}>{s}</div>
            <div className="rounded-lg px-3 py-2" style={{ backgroundColor: C.blue + "33" }}>{b}</div>
          </div>
          <div className="text-sm">
            Write the first digit <b>{a}</b>, the sum <b>{a} + {b} = {s}</b> in the middle, and the last digit <b>{b}</b>.
            {carry ? ` The middle is ${s}, two digits. Carry 1 to the front: ${a + 1} | ${s - 10} | ${b}.` : " No carry needed."}
          </div>
          <div className="font-mono text-lg">{x} × 11 = <b>{total}</b></div>
        </div>
      )}
    </Figure>
  );
}

/* ----------------------------------------------------- 3. fractions explorer */

const DENOMS = [2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 16];

function terminates(den: number): boolean {
  let d = den;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
}

export function FractionExplorer() {
  const [n, setN] = useState(7);
  const [kIn, setK] = useState(1);
  const k = Math.min(kIn, n - 1);
  const val = k / n;
  const g = gcd(k, n);
  const exact = terminates(n / g);
  const total = 100 * k;
  const whole = Math.floor(total / n);
  const rem = total - whole * n;
  const g2 = rem > 0 ? gcd(rem, n) : 1;
  const mixed = rem > 0 ? `${whole} ${rem / g2}/${n / g2} %` : `${whole} %`;
  return (
    <Figure
      title="Fraction to decimal to percent"
      caption="Choose a denominator, then slide the numerator. Learn the 1/n values by heart: the rest are multiples."
      controls={
        <div className="space-y-3">
          <div>
            <div className="mb-1 text-xs font-medium" style={{ color: C.muted }}>Denominator</div>
            <div className="flex flex-wrap gap-1.5">
              {DENOMS.map((q) => (
                <Button key={q} size="sm" variant={q === n ? "primary" : "secondary"} onClick={() => setN(q)}>1/{q}</Button>
              ))}
            </div>
          </div>
          <Slider label="Numerator" value={k} onChange={setK} min={1} max={n - 1} step={1} format={(v) => `${v}/${n}`} />
        </div>
      }
    >
      <div className="flex h-10 w-full overflow-hidden rounded-lg border" style={{ borderColor: C.ink }}>
        {Array.from({ length: n }, (_, i) => (
          <div
            key={i}
            className="h-full flex-1 border-r last:border-r-0"
            style={{ borderColor: C.ink, backgroundColor: i < k ? C.blue : "transparent", opacity: i < k ? 0.7 : 1 }}
          />
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="Fraction" value={`${k}/${n}`} sub={g > 1 ? `= ${k / g}/${n / g}` : "already simplest"} />
        <Readout label="Decimal" value={`${fmt(val, 4, true)}${exact ? "" : "…"}`} sub={exact ? "ends" : "repeats"} />
        <Readout label="Percent" value={`${fmt(val * 100, 2, true)}${exact ? "" : "…"}%`} sub={mixed} />
      </Readouts>
      <p className="mt-2 text-xs" style={{ color: C.muted }}>
        Example: 1/7 = 14 2/7 %, so 3/7 = 3 × 14 2/7 % = 42 6/7 %. Learn: 1/8 = 12.5%, 1/9 = 11.11%, 1/11 = 9.09%, 1/12 = 8.33%, 1/16 = 6.25%.
      </p>
    </Figure>
  );
}

export function CompareFractions() {
  const [a, setA] = useState(5);
  const [b, setB] = useState(8);
  const [c, setC] = useState(7);
  const [d, setD] = useState(11);
  const aa = Math.min(a, b);
  const cc = Math.min(c, d);
  const left = aa * d;
  const right = cc * b;
  const v1 = aa / b;
  const v2 = cc / d;
  const cmp = left === right ? "equal" : left > right ? "first" : "second";
  return (
    <Figure
      title="Which fraction is bigger? Cross-multiply"
      caption="Change the four numbers. The bars are drawn to scale. The cross products give the same verdict without any division."
      controls={
        <ControlGrid cols={2}>
          <Slider label="First: top" value={a} onChange={setA} min={1} max={12} step={1} format={(v) => String(Math.min(v, b))} />
          <Slider label="First: bottom" value={b} onChange={setB} min={2} max={12} step={1} format={(v) => String(v)} />
          <Slider label="Second: top" value={c} onChange={setC} min={1} max={12} step={1} format={(v) => String(Math.min(v, d))} />
          <Slider label="Second: bottom" value={d} onChange={setD} min={2} max={12} step={1} format={(v) => String(v)} />
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        {[
          { label: `${aa}/${b}`, v: v1, col: C.blue, win: cmp === "first" },
          { label: `${cc}/${d}`, v: v2, col: C.orange, win: cmp === "second" },
        ].map((row, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-14 font-mono text-sm font-semibold">{row.label}</div>
            <div className="h-7 flex-1 rounded border" style={{ borderColor: C.grid }}>
              <div className="h-full rounded" style={{ width: `${(row.v * 100).toFixed(2)}%`, backgroundColor: row.col, opacity: row.win ? 0.9 : 0.5 }} />
            </div>
            <div className="w-14 text-right font-mono text-xs">{fmt(row.v, 3)}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-lg border p-3 text-center font-mono text-sm sm:text-base" style={{ borderColor: C.grid }}>
        {aa}/{b} vs {cc}/{d}: {aa} × {d} = <b>{left}</b> and {cc} × {b} = <b>{right}</b>
        <div className="mt-1 font-sans text-sm">
          {cmp === "equal" ? "The products are equal, so the fractions are equal." : `Bigger product is on the ${cmp === "first" ? "first" : "second"} side, so the ${cmp} fraction is bigger.`}
        </div>
      </div>
    </Figure>
  );
}

/* --------------------------------------------------- 4. approximation race */

type Approx = { nums: { v: number; opts: number[] }[]; ops: ("×" | "÷")[]; answers: number[] };
const APPROX: Approx[] = [
  { nums: [{ v: 49.98, opts: [45, 50, 55] }, { v: 20.03, opts: [19, 20, 21] }, { v: 9.97, opts: [9, 10, 11] }], ops: ["×", "÷"], answers: [80, 100, 125, 150] },
  { nums: [{ v: 3.01, opts: [2, 3, 4] }, { v: 99.8, opts: [90, 100, 110] }, { v: 5.02, opts: [4, 5, 6] }], ops: ["×", "÷"], answers: [45, 60, 75, 90] },
];

function evalOps(vals: number[], ops: ("×" | "÷")[]): number {
  let r = vals[0];
  for (let i = 0; i < ops.length; i++) r = ops[i] === "×" ? r * vals[i + 1] : r / vals[i + 1];
  return r;
}

export function ApproxRace() {
  const [pi, setPi] = useState(0);
  const [pick3, setPick3] = useState<number[]>([1, 1, 1]);
  const p = APPROX[pi];
  const exact = evalOps(p.nums.map((x) => x.v), p.ops);
  const chosen = p.nums.map((x, i) => x.opts[pick3[i]]);
  const est = evalOps(chosen, p.ops);
  const err = ((est - exact) / exact) * 100;
  const nearest = (t: number) => p.answers.reduce((best, a, i) => (Math.abs(a - t) < Math.abs(p.answers[best] - t) ? i : best), 0);
  const ni = nearest(est);
  const ne = nearest(exact);
  const expr = p.nums.map((x, i) => `${x.v}${i < p.ops.length ? ` ${p.ops[i]} ` : ""}`).join("");
  const errCol = Math.abs(err) < 2 ? C.green : Math.abs(err) < 8 ? C.yellow : C.red;
  return (
    <Figure
      title="Approximation race: round smart, pick the nearest option"
      caption="Round each number with the buttons. Rounding one number up and another down can cancel the error."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Expression"
            value={String(pi)}
            onChange={(v) => {
              setPi(Number(v));
              setPick3([1, 1, 1]);
            }}
            options={[{ value: "0", label: "Set 1" }, { value: "1", label: "Set 2" }]}
          />
          {p.nums.map((x, i) => (
            <div key={i}>
              <div className="mb-1 text-xs font-medium" style={{ color: C.muted }}>Round {x.v} to</div>
              <div className="flex gap-1.5">
                {x.opts.map((o, j) => (
                  <Button key={j} size="sm" variant={pick3[i] === j ? "primary" : "secondary"} onClick={() => setPick3((cur) => cur.map((c, t) => (t === i ? j : c)))}>{o}</Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      }
    >
      <div className="text-center font-mono text-lg sm:text-xl">{expr} ≈ ?</div>
      <div className="mt-1 text-center font-mono text-sm" style={{ color: C.muted }}>
        your estimate: {chosen.map((v, i) => `${v}${i < p.ops.length ? ` ${p.ops[i]} ` : ""}`).join("")} = {fmt(est, 2, true)}
      </div>
      <Readouts cols={3}>
        <Readout label="Your estimate" value={fmt(est, 2, true)} />
        <Readout label="Exact value" value={fmt(exact, 2, true)} />
        <Readout label="Error" value={`${err >= 0 ? "+" : ""}${fmt(err, 2)}%`} color={errCol} />
      </Readouts>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {p.answers.map((a, i) => (
          <div
            key={i}
            className="rounded-lg border px-3 py-1.5 font-mono text-sm"
            style={{ borderColor: i === ni ? C.blue : C.grid, backgroundColor: i === ni ? C.blue + "33" : "transparent", fontWeight: i === ni ? 700 : 400 }}
          >
            {a}
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-sm">
        Nearest option to your estimate: <b>{p.answers[ni]}</b>.{" "}
        {ni === ne ? "This matches the option nearest the exact value. Well done." : `Careful: the exact value is nearest to ${p.answers[ne]}.`}
      </p>
      <p className="mt-1 text-xs" style={{ color: C.muted }}>
        Tip: in × or ÷, an error up on the top and an error up on the bottom cancel. Try 50, 20, 10 and see the error stay tiny.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 5. drill */

function genSimplify(rng: Rng): DrillQuestion {
  const type = ri(rng, 0, 5);

  if (type === 0) {
    // BODMAS with the ÷ × left-to-right trap
    const b = ri(rng, 2, 4);
    const c = ri(rng, 2, 5);
    const k = ri(rng, 1, 3);
    const a = b * c * k;
    const d = ri(rng, 5, 20);
    const correct = (a / b) * c + d;
    const { options, answer } = choices(rng, correct, [k + d, (a / b) * c - d, correct + c, correct - 1, a + d]);
    return {
      prompt: `${a} ÷ ${b} × ${c} + ${d} = ?`,
      options,
      answer,
      solution: `Left to right: ${a} ÷ ${b} = ${a / b}. Then ${a / b} × ${c} = ${(a / b) * c}. Then + ${d} = ${correct}.`,
      shortcut: `÷ and × have the same rank. Do NOT do ${b} × ${c} first (that gives ${k + d}).`,
    };
  }

  if (type === 1) {
    // squares near 100 or 50
    if (rng() < 0.5) {
      const d = ri(rng, 1, 9);
      const n = 100 - d;
      const left = 100 - 2 * d;
      const correct = n * n;
      const { options, answer } = choices(rng, correct, [left * 10 + d * d, left * 100 + d, correct + 100, correct - 100, left * 100 + d * d + 10]);
      return {
        prompt: `${n}² = ?`,
        options,
        answer,
        solution: `${n} is ${d} below 100. Left part: ${n} − ${d} = ${left}. Right part: ${d}² = ${pad2(d * d)}. So ${n}² = ${left}|${pad2(d * d)} = ${correct}.`,
        shortcut: "Base 100: (n − d) | d², and d² takes two digits.",
      };
    }
    const d = ri(rng, 1, 9);
    const n = 50 + d;
    const left = 25 + d;
    const correct = n * n;
    const { options, answer } = choices(rng, correct, [left * 10 + d * d, left * 100 + d, correct + 100, correct - 100, (50 + 2 * d) * 50]);
    return {
      prompt: `${n}² = ?`,
      options,
      answer,
      solution: `${n} is ${d} above 50. Left part: 25 + ${d} = ${left}. Right part: ${d}² = ${pad2(d * d)}. So ${n}² = ${left}|${pad2(d * d)} = ${correct}.`,
      shortcut: "Base 50: (25 + d) | d².",
    };
  }

  if (type === 2) {
    // multiply by 11, 25, 125
    const m = pick(rng, [11, 25, 125]);
    if (m === 11) {
      const x = ri(rng, 12, 89);
      const a = Math.floor(x / 10);
      const b = x % 10;
      const correct = x * 11;
      const wrongConcat = Number(`${a}${a + b}${b}`);
      const { options, answer } = choices(rng, correct, [wrongConcat, correct + 11, correct - 10, correct + 10, x * 10 + a]);
      return {
        prompt: `${x} × 11 = ?`,
        options,
        answer,
        solution: `${a} | ${a} + ${b} | ${b} = ${a} | ${a + b} | ${b}${a + b >= 10 ? `. The middle is two digits, so carry 1: ${correct}.` : `, so ${correct}.`}`,
        shortcut: "Neighbour sum: first digit, sum, last digit. Carry if the sum is 10 or more.",
      };
    }
    if (m === 25) {
      const k = ri(rng, 3, 30);
      const x = 4 * k;
      const correct = 100 * k;
      const { options, answer } = choices(rng, correct, [10 * k, 1000 * k, 50 * k, 200 * k, 25 * k]);
      return {
        prompt: `${x} × 25 = ?`,
        options,
        answer,
        solution: `25 = 100 ÷ 4. So ${x} × 25 = ${x} × 100 ÷ 4 = ${x * 100} ÷ 4 = ${correct}.`,
        shortcut: "× 25: divide by 4, then put two zeros.",
      };
    }
    const k = ri(rng, 2, 15);
    const x = 8 * k;
    const correct = 1000 * k;
    const { options, answer } = choices(rng, correct, [100 * k, 10000 * k, 500 * k, 2000 * k, 125 * k]);
    return {
      prompt: `${x} × 125 = ?`,
      options,
      answer,
      solution: `125 = 1000 ÷ 8. So ${x} × 125 = ${x * 1000} ÷ 8 = ${correct}.`,
      shortcut: "× 125: divide by 8, then put three zeros.",
    };
  }

  if (type === 3) {
    // nearest-option approximation
    const p = pick(rng, [20, 30, 40, 50, 60, 70, 80, 90]);
    const q = pick(rng, [10, 20, 30, 40]);
    const r = pick(rng, [5, 10]);
    const est = (p * q) / r;
    const a = (p - ri(rng, 1, 3) / 100).toFixed(2);
    const b = (q + ri(rng, 1, 3) / 100).toFixed(2);
    const c = (r - ri(rng, 1, 3) / 100).toFixed(2);
    const { options, answer } = choices(rng, est, [est * 10, est / 10, est * 2, est / 2, est * 5]);
    return {
      prompt: `Which value is nearest to ${a} × ${b} ÷ ${c} ?`,
      options,
      answer,
      solution: `Round: ${a} ≈ ${p}, ${b} ≈ ${q}, ${c} ≈ ${r}. Then ${p} × ${q} ÷ ${r} = ${p * q} ÷ ${r} = ${est}.`,
      shortcut: "Round each number to a friendly one. In × and ÷ the small errors almost cancel.",
    };
  }

  if (type === 4) {
    // simplify a fraction
    const pairs: [number, number][] = [[2, 3], [3, 4], [5, 7], [4, 9], [7, 8], [5, 6], [3, 8], [5, 12], [7, 10], [8, 11], [9, 13]];
    const [n, d] = pick(rng, pairs);
    const g = ri(rng, 3, 12);
    const correct = `${n}/${d}`;
    // Wrong answers must have a different value and must not equal 1 (like 6/6).
    const wrong = ([[n + 1, d], [n, d + 1], [d, n], [n + 1, d + 1], [n - 1, d], [n, d - 1]] as [number, number][])
      .filter(([x, y]) => x > 0 && y > 0 && x !== y && x * d !== y * n)
      .map(([x, y]) => `${x}/${y}`);
    const { options, answer } = choices(rng, correct, wrong);
    return {
      prompt: `Simplify ${g * n}/${g * d}`,
      options,
      answer,
      solution: `Both ${g * n} and ${g * d} divide by ${g}. ${g * n} ÷ ${g} = ${n} and ${g * d} ÷ ${g} = ${d}. So the answer is ${n}/${d}.`,
      shortcut: "Divide top and bottom by the same number. Stop when no common factor is left.",
    };
  }

  // square roots of perfect squares
  const kk = ri(rng, 12, 45);
  const sq = kk * kk;
  const { options, answer } = choices(rng, kk, [kk + 1, kk - 1, kk + 10, kk - 10, Math.round(sq / 2 / 10)]);
  const lastDigit = sq % 10;
  return {
    prompt: `√${sq} = ?`,
    options,
    answer,
    solution: `Last digit ${lastDigit}, so the root ends in ${[...new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((t) => (t * t) % 10 === lastDigit))].join(" or ")}. ${Math.floor(kk / 10) * 10}² = ${(Math.floor(kk / 10) * 10) ** 2} and ${Math.floor(kk / 10) * 10 + 10}² = ${(Math.floor(kk / 10) * 10 + 10) ** 2}, and ${sq} lies between them. So the root is ${kk}.`,
    shortcut: "Use the last digit to cut the choices to two, then use the tens: which two tens-squares is it between?",
  };
}

export function SimplifyDrill() {
  return <PracticeDrill generate={genSimplify} title="Simplification drill" caption="Six kinds of questions, mixed. Beat the clock and learn the shortcut after each one." />;
}
