"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import { C } from "@/components/viz/colors";

/* ---------- helpers ---------- */

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}
function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}
function num(n: number): string {
  return String(Math.round(n * 100) / 100);
}
function inr(n: number): string {
  const r = Math.round(n);
  const s = String(Math.abs(r));
  let out = s;
  if (s.length > 3) {
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    out = rest + "," + s.slice(-3);
  }
  return (r < 0 ? "-" : "") + "₹" + out;
}
function money(n: number): string {
  return Math.abs(n - Math.round(n)) < 1e-9 ? inr(n) : "₹" + num(n);
}
function ratioText(xs: number[]): string {
  const g = xs.reduce((acc, x) => gcd(acc, x), 0) || 1;
  return xs.map((x) => num(x / g)).join(" : ");
}

const NAMES = ["Ravi", "Sita", "Kiran"];
const COLS = [C.blue, C.orange, C.green];

function Blocks({ n, color, maxN, mark = 0 }: { n: number; color: string; maxN: number; mark?: number }) {
  const cells = [];
  for (let i = 0; i < n; i++) {
    const marked = i >= n - mark;
    cells.push(
      <div
        key={i}
        style={{
          flex: 1,
          height: 28,
          backgroundColor: color,
          opacity: marked ? 1 : 0.85,
          border: marked ? "2px solid #111" : "1px solid rgba(255,255,255,0.8)",
          boxSizing: "border-box",
        }}
      />,
    );
  }
  return (
    <div className="flex" style={{ width: `${((n / maxN) * 100).toFixed(2)}%`, minWidth: n > 0 ? 8 : 0 }}>
      {cells}
    </div>
  );
}

/* ---------- 1. Block model ---------- */

export function BlockSplitFigure() {
  const [mode, setMode] = useState<"total" | "diff">("total");
  const [a, setA] = useState(3);
  const [b, setB] = useState(2);
  const [c, setC] = useState(4);
  const [total, setTotal] = useState(1800);
  const [d, setD] = useState(400);

  const parts = c > 0 ? [a, b, c] : [a, b];
  const sum = parts.reduce((x, y) => x + y, 0);
  const diffBlocks = Math.abs(a - b);
  const invalid = mode === "diff" && diffBlocks === 0;
  const k = mode === "total" ? total / sum : invalid ? NaN : d / diffBlocks;
  const grand = mode === "total" ? total : k * sum;
  const maxN = Math.max(...parts, 1);
  const big = a >= b ? 0 : 1;

  return (
    <Figure
      title="Split money with blocks"
      caption="One block is one part of the ratio. Every person gets as many blocks as their ratio number."
      controls={
        <>
          <Segmented
            label="What is given?"
            value={mode}
            onChange={setMode}
            options={[
              { value: "total", label: "The total" },
              { value: "diff", label: "A difference" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider label="Ravi's part" value={a} onChange={setA} min={1} max={9} step={1} />
            <Slider label="Sita's part" value={b} onChange={setB} min={1} max={9} step={1} />
            <Slider label="Kiran's part (0 = no Kiran)" value={c} onChange={setC} min={0} max={9} step={1} />
            {mode === "total" ? (
              <Slider label="Total amount" value={total} onChange={setTotal} min={120} max={3600} step={60} format={(v) => inr(v)} />
            ) : (
              <Slider label="Ravi and Sita differ by" value={d} onChange={setD} min={100} max={1500} step={100} format={(v) => inr(v)} />
            )}
          </ControlGrid>
        </>
      }
    >
      <div className="space-y-2">
        {parts.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-14 shrink-0 text-xs font-semibold">{NAMES[i]}</div>
            <div className="flex-1">
              <Blocks n={p} color={COLS[i]} maxN={maxN} mark={mode === "diff" && i === big && i < 2 ? diffBlocks : 0} />
            </div>
            <div className="w-20 shrink-0 text-right text-xs font-semibold">{invalid ? "?" : money(k * p)}</div>
          </div>
        ))}
      </div>
      {mode === "diff" && !invalid && (
        <p className="mt-2 text-xs text-muted">
          The dark-edged blocks are the difference: {diffBlocks} block{diffBlocks > 1 ? "s" : ""} = {inr(d)}.
        </p>
      )}
      <Readouts cols={4}>
        <Readout label="Ratio" value={parts.join(" : ")} />
        <Readout label="Total parts" value={String(sum)} />
        <Readout label="1 block" value={invalid ? "?" : money(k)} sub={invalid ? undefined : mode === "total" ? `${inr(total)} ÷ ${sum}` : `${inr(d)} ÷ ${diffBlocks}`} color={C.blue} />
        <Readout label="Total money" value={invalid ? "?" : money(grand)} sub={mode === "diff" && !invalid ? `${num(k)} × ${sum}` : undefined} />
      </Readouts>
      {invalid && <p className="mt-2 text-sm text-red-600">Ravi and Sita have equal parts, so they never differ. Change a part.</p>}
    </Figure>
  );
}

/* ---------- 2a. Combining ratios ---------- */

export function CombineRatiosFigure() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [c, setC] = useState(4);
  const [d, setD] = useState(5);

  const L = lcm(b, c);
  const f1 = L / b;
  const f2 = L / c;
  const A = a * f1;
  const Cv = d * f2;
  const max1 = Math.max(a + b, c + d);
  const max2 = Math.max(A + L, L + Cv);

  return (
    <Figure
      title="Match the middle, then join"
      caption="B appears in both ratios. Stretch each ratio until B has the same number of blocks, then read A : B : C."
      controls={
        <ControlGrid cols={2}>
          <Slider label="A in A : B" value={a} onChange={setA} min={1} max={9} step={1} />
          <Slider label="B in A : B" value={b} onChange={setB} min={1} max={9} step={1} />
          <Slider label="B in B : C" value={c} onChange={setC} min={1} max={9} step={1} />
          <Slider label="C in B : C" value={d} onChange={setD} min={1} max={9} step={1} />
        </ControlGrid>
      }
    >
      <p className="mb-1 text-xs font-semibold">As given</p>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-xs">A : B = {a}:{b}</div>
          <div className="flex flex-1">
            <Blocks n={a} color={C.blue} maxN={max1} />
            <Blocks n={b} color={C.orange} maxN={max1} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-xs">B : C = {c}:{d}</div>
          <div className="flex flex-1">
            <Blocks n={c} color={C.orange} maxN={max1} />
            <Blocks n={d} color={C.green} maxN={max1} />
          </div>
        </div>
      </div>
      <p className="mb-1 mt-3 text-xs font-semibold">
        Stretched so B = {L} (the LCM of {b} and {c})
      </p>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-xs">× {f1}</div>
          <div className="flex flex-1">
            <Blocks n={A} color={C.blue} maxN={max2} />
            <Blocks n={L} color={C.orange} maxN={max2} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-16 shrink-0 text-xs">× {f2}</div>
          <div className="flex flex-1">
            <Blocks n={L} color={C.orange} maxN={max2} />
            <Blocks n={Cv} color={C.green} maxN={max2} />
          </div>
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Stretch" value={`×${f1} and ×${f2}`} sub={`${b}×${f1} = ${c}×${f2} = ${L}`} />
        <Readout label="A : B : C" value={`${A} : ${L} : ${Cv}`} color={C.blue} />
        <Readout label="Simplest form" value={ratioText([A, L, Cv])} color={C.green} />
      </Readouts>
    </Figure>
  );
}

/* ---------- 2b. Proportion tool ---------- */

type PMode = "check" | "fourth" | "mean" | "third" | "compound";

export function ProportionFigure() {
  const [mode, setMode] = useState<PMode>("check");
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);
  const [c, setC] = useState(9);
  const [d, setD] = useState(12);

  const ad = a * d;
  const bc = b * c;
  const fourth = (b * c) / a;
  const mean = Math.sqrt(a * b);
  const third = (b * b) / a;
  const useC = mode === "check" || mode === "fourth" || mode === "compound";
  const useD = mode === "check" || mode === "compound";

  let body;
  if (mode === "check") {
    const ok = ad === bc;
    body = (
      <Readouts cols={3}>
        <Readout label="Extremes a × d" value={String(ad)} sub={`${a} × ${d}`} color={C.blue} />
        <Readout label="Means b × c" value={String(bc)} sub={`${b} × ${c}`} color={C.orange} />
        <Readout label={ok ? "In proportion" : "Not in proportion"} value={ok ? "Yes" : "No"} sub={`${ratioText([a, b])} vs ${ratioText([c, d])}`} color={ok ? C.green : C.red} />
      </Readouts>
    );
  } else if (mode === "fourth") {
    body = (
      <Readouts cols={3}>
        <Readout label={`${a} : ${b} = ${c} : x`} value={num(fourth)} sub={`x = (${b} × ${c}) ÷ ${a}`} color={C.blue} />
        <Readout label="Rule" value="x = b × c ÷ a" />
        <Readout label="Whole number?" value={Number.isInteger(fourth) ? "Yes" : "No"} />
      </Readouts>
    );
  } else if (mode === "mean") {
    body = (
      <Readouts cols={3}>
        <Readout label={`${a} : x = x : ${b}`} value={num(mean)} sub={`x = √(${a} × ${b}) = √${a * b}`} color={C.blue} />
        <Readout label="Rule" value="x = √(a × b)" />
        <Readout label="Perfect square?" value={Number.isInteger(mean) ? "Yes" : "No"} />
      </Readouts>
    );
  } else if (mode === "third") {
    body = (
      <Readouts cols={3}>
        <Readout label={`${a} : ${b} = ${b} : x`} value={num(third)} sub={`x = ${b}² ÷ ${a}`} color={C.blue} />
        <Readout label="Rule" value="x = b² ÷ a" />
        <Readout label="Whole number?" value={Number.isInteger(third) ? "Yes" : "No"} />
      </Readouts>
    );
  } else {
    body = (
      <Readouts cols={3}>
        <Readout label="Compounded (a:b)(c:d)" value={`${a * c} : ${b * d}`} sub={`simplest ${ratioText([a * c, b * d])}`} color={C.blue} />
        <Readout label="Duplicate of a:b" value={`${a * a} : ${b * b}`} sub="squares of both" color={C.orange} />
        <Readout label="Triplicate of a:b" value={`${a ** 3} : ${b ** 3}`} sub="cubes of both" color={C.green} />
      </Readouts>
    );
  }

  return (
    <Figure
      title="Proportion toolbox"
      caption="Pick a tool, move the numbers, and watch the cross-products and rules react."
      controls={
        <>
          <Segmented
            label="Tool"
            value={mode}
            onChange={setMode}
            options={[
              { value: "check", label: "a:b = c:d ?" },
              { value: "fourth", label: "Fourth" },
              { value: "mean", label: "Mean" },
              { value: "third", label: "Third" },
              { value: "compound", label: "Compound" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider label="a" value={a} onChange={setA} min={1} max={20} step={1} />
            <Slider label="b" value={b} onChange={setB} min={1} max={20} step={1} />
            <Slider label="c" value={c} onChange={setC} min={1} max={30} step={1} disabled={!useC} />
            <Slider label="d" value={d} onChange={setD} min={1} max={40} step={1} disabled={!useD} />
          </ControlGrid>
        </>
      }
    >
      {body}
      <p className="mt-2 text-xs text-muted">
        {mode === "check" && "Product of extremes = product of means. If they match, the four numbers are in proportion."}
        {mode === "fourth" && "Fourth proportional of a, b, c: the number x that completes a : b = c : x."}
        {mode === "mean" && "Mean proportional between a and b sits in the middle of a : x = x : b."}
        {mode === "third" && "Third proportional to a and b: a : b = b : x."}
        {mode === "compound" && "Compound: multiply the first terms and the second terms. Duplicate: square. Sub-duplicate: square root."}
      </p>
    </Figure>
  );
}

/* ---------- 3. Partnership ---------- */

export function PartnershipFigure() {
  const [ca, setCa] = useState(50);
  const [cb, setCb] = useState(40);
  const [cc, setCc] = useState(60);
  const [mb, setMb] = useState(12);
  const [mc, setMc] = useState(6);
  const [profit, setProfit] = useState(60000);
  const [work, setWork] = useState(false);
  const [sal, setSal] = useState(1000);

  const caps = [ca, cb, cc];
  const months = [12, mb, mc];
  const w = caps.map((x, i) => x * months[i]);
  const sumW = w.reduce((x, y) => x + y, 0);
  const salary = work ? sal * 12 : 0;
  const pool = Math.max(0, profit - salary);
  const shares = w.map((x) => (pool * x) / sumW);
  const payout = shares.map((s, i) => s + (i === 0 ? Math.min(salary, profit) : 0));

  return (
    <Figure
      title="Capital × time = area"
      caption="Each partner's rectangle is capital (height) times months (width). Profit is split in the ratio of the areas."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Ravi's capital" value={ca} onChange={setCa} min={10} max={100} step={5} format={(v) => `₹${v}k`} />
          <Slider label="Sita's capital" value={cb} onChange={setCb} min={10} max={100} step={5} format={(v) => `₹${v}k`} />
          <Slider label="Kiran's capital" value={cc} onChange={setCc} min={10} max={100} step={5} format={(v) => `₹${v}k`} />
          <Slider label="Sita stays (months)" value={mb} onChange={setMb} min={1} max={12} step={1} hint="12 minus this = months she joined late" />
          <Slider label="Kiran stays (months)" value={mc} onChange={setMc} min={1} max={12} step={1} />
          <Slider label="Yearly profit" value={profit} onChange={setProfit} min={10000} max={200000} step={5000} format={(v) => inr(v)} />
          <Toggle label="Ravi is a working partner" checked={work} onChange={setWork} />
          <Slider label="Ravi's salary per month" value={sal} onChange={setSal} min={0} max={5000} step={500} format={(v) => inr(v)} disabled={!work} />
        </ControlGrid>
      }
    >
      <div className="grid grid-cols-3 gap-2">
        {caps.map((cap, i) => (
          <div key={i}>
            <div className="flex items-end border-b border-l border-gray-300" style={{ height: 120 }}>
              <div
                style={{
                  width: `${((months[i] / 12) * 100).toFixed(2)}%`,
                  height: `${((cap / 100) * 100).toFixed(2)}%`,
                  backgroundColor: COLS[i],
                  opacity: 0.85,
                }}
              />
            </div>
            <div className="mt-1 text-center text-[11px] leading-tight">
              <b>{NAMES[i]}</b>
              <br />₹{cap}k × {months[i]} = {w[i]}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Width is months (0 to 12). Height is capital (₹0 to ₹100k).</p>
      <div className="mt-2 flex h-6 w-full overflow-hidden rounded">
        {payout.map((p, i) => (
          <div key={i} style={{ width: `${((p / Math.max(profit, 1)) * 100).toFixed(2)}%`, backgroundColor: COLS[i] }} />
        ))}
      </div>
      <Readouts cols={4}>
        <Readout label="Ratio of areas" value={ratioText(w)} color={C.blue} />
        <Readout label="Salary first" value={inr(salary)} sub={work ? `${inr(sal)} × 12` : "no salary"} />
        <Readout label="Left to share" value={inr(pool)} sub={`${inr(profit)} − ${inr(salary)}`} />
        <Readout label="1 part =" value={money(pool / (sumW / (w.reduce((g, x) => gcd(g, x), 0) || 1)))} />
      </Readouts>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
        {payout.map((p, i) => (
          <div key={i} className="rounded border border-gray-200 p-1">
            <b style={{ color: COLS[i] }}>{NAMES[i]}</b>
            <br />
            {money(p)}
            {i === 0 && salary > 0 && <div className="text-muted">{money(shares[0])} + {inr(Math.min(salary, profit))}</div>}
          </div>
        ))}
      </div>
    </Figure>
  );
}

/* ---------- 4a. Age timeline ---------- */

export function AgeTimelineFigure() {
  const [a, setA] = useState(18);
  const [b, setB] = useState(30);
  const [yrs, setYrs] = useState(0);

  const minY = -(Math.min(a, b) - 1);
  const y = Math.max(minY, Math.min(30, yrs));
  const A = a + y;
  const B = b + y;
  const diff = Math.abs(B - A);
  const maxAge = 100;

  return (
    <Figure
      title="Slide through the years"
      caption="Both people age at the same speed, so the gap between them never changes. Only the ratio does."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Ravi's age now" value={a} onChange={setA} min={1} max={60} step={1} />
          <Slider label="Sita's age now" value={b} onChange={setB} min={1} max={60} step={1} />
          <Slider label="Years from now (negative = past)" value={y} onChange={setYrs} min={minY} max={30} step={1} format={(v) => (v > 0 ? `+${v}` : String(v))} />
        </ControlGrid>
      }
    >
      <div className="space-y-2">
        {[A, B].map((age, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-14 shrink-0 text-xs font-semibold">{NAMES[i]}</div>
            <div className="flex-1">
              <div style={{ width: `${((age / maxAge) * 100).toFixed(2)}%`, height: 26, backgroundColor: COLS[i], opacity: 0.85 }} />
            </div>
            <div className="w-10 shrink-0 text-right text-xs font-semibold">{age}</div>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <div className="w-14 shrink-0 text-xs text-muted">Gap</div>
          <div className="flex-1">
            <div style={{ marginLeft: `${((Math.min(A, B) / maxAge) * 100).toFixed(2)}%`, width: `${((diff / maxAge) * 100).toFixed(2)}%`, height: 10, backgroundColor: C.violet }} />
          </div>
          <div className="w-10 shrink-0 text-right text-xs">{diff}</div>
        </div>
      </div>
      <Readouts cols={4}>
        <Readout label="Ravi" value={`${A} yrs`} color={C.blue} />
        <Readout label="Sita" value={`${B} yrs`} color={C.orange} />
        <Readout label="Ratio" value={ratioText([A, B])} sub={`${A} : ${B}`} color={C.green} />
        <Readout label="Difference" value={`${diff} yrs`} sub="never changes" color={C.violet} />
      </Readouts>
    </Figure>
  );
}

/* ---------- 4b. Age solver ---------- */

export function AgeSolverFigure() {
  const [p, setP] = useState(3);
  const [q, setQ] = useState(5);
  const [t, setT] = useState(6);
  const [r, setR] = useState(2);
  const [s, setS] = useState(3);

  const den = s * p - r * q;
  const numr = t * (r - s);
  const k = den === 0 ? NaN : numr / den;
  const ok = Number.isFinite(k) && k > 0;
  const A = ok ? p * k : 0;
  const B = ok ? q * k : 0;
  const maxAge = Math.max(B + t, 1);

  return (
    <Figure
      title="Solve: ratio now, ratio after some years"
      caption="Try the example: 3 : 5 now and 2 : 3 after 6 years. Then change any number and read the method."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Ratio now: Ravi" value={p} onChange={setP} min={1} max={9} step={1} />
          <Slider label="Ratio now: Sita" value={q} onChange={setQ} min={1} max={9} step={1} />
          <Slider label="After (years)" value={t} onChange={setT} min={1} max={20} step={1} />
          <Slider label="Ratio later: Ravi" value={r} onChange={setR} min={1} max={9} step={1} />
          <Slider label="Ratio later: Sita" value={s} onChange={setS} min={1} max={9} step={1} />
        </ControlGrid>
      }
    >
      <ol className="space-y-1 text-sm">
        <li>
          1. Now: Ravi = {p} blocks, Sita = {q} blocks. Let 1 block = k years.
        </li>
        <li>
          2. After {t} years: ({p}k + {t}) : ({q}k + {t}) = {r} : {s}.
        </li>
        <li>
          3. Cross-multiply: {s}({p}k + {t}) = {r}({q}k + {t}), so k({s * p} − {r * q}) = {t}({r} − {s}).
        </li>
        <li>
          4. {den === 0 ? "The two ratios are equal, so no k works." : `k = ${numr} ÷ ${den} = ${num(k)}`}
        </li>
      </ol>
      {ok ? (
        <>
          <div className="mt-3 space-y-1">
            {[
              ["Now", A, B],
              [`+${t} yrs`, A + t, B + t],
            ].map(([label, x, z], row) => (
              <div key={row} className="space-y-1">
                {[x as number, z as number].map((age, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-16 shrink-0 text-xs">{i === 0 ? (label as string) : ""}</div>
                    <div className="flex-1">
                      <div style={{ width: `${((age / maxAge) * 100).toFixed(2)}%`, height: 16, backgroundColor: COLS[i], opacity: row === 0 ? 0.6 : 0.9 }} />
                    </div>
                    <div className="w-10 shrink-0 text-right text-xs">{num(age)}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <Readouts cols={3}>
            <Readout label="1 block (k)" value={`${num(k)} yrs`} color={C.blue} />
            <Readout label="Ages now" value={`${num(A)} and ${num(B)}`} color={C.orange} />
            <Readout label={`After ${t} yrs`} value={`${num(A + t)} : ${num(B + t)}`} sub={`= ${ratioText([A + t, B + t])}`} color={C.green} />
          </Readouts>
          {!Number.isInteger(k * 2) && <p className="mt-2 text-xs text-muted">Real exam ages are whole numbers. Try other numbers.</p>}
        </>
      ) : (
        <p className="mt-3 text-sm text-red-600">No positive ages fit these numbers. Change the ratios or the years.</p>
      )}
    </Figure>
  );
}

/* ---------- 5. Drill ---------- */

type Rng = () => number;

function genRatio(rng: Rng) {
  const t = ri(rng, 0, 5);
  if (t === 0) {
    const parts = [ri(rng, 1, 6), ri(rng, 2, 7), ri(rng, 3, 8)];
    const k = pick(rng, [20, 30, 40, 50, 60, 80, 100]);
    const sum = parts[0] + parts[1] + parts[2];
    const total = k * sum;
    const who = ri(rng, 0, 2);
    const names = ["A", "B", "C"];
    const correct = k * parts[who];
    const ch = choices(rng, correct, [k, total / parts.length, k * (sum - parts[who]), correct + k]);
    return {
      prompt: `Divide ${inr(total)} among A, B, C in the ratio ${parts.join(" : ")}. Find ${names[who]}'s share (₹).`,
      options: ch.options,
      answer: ch.answer,
      solution: `Total parts = ${sum}. One block = ${total} ÷ ${sum} = ${k}. ${names[who]} = ${parts[who]} × ${k} = ${correct}.`,
      shortcut: "Block value first, then multiply by each person's part.",
    };
  }
  if (t === 1) {
    const b = ri(rng, 1, 6);
    const a = b + ri(rng, 1, 4);
    const k = pick(rng, [50, 100, 150, 200, 250]);
    const dd = (a - b) * k;
    const correct = (a + b) * k;
    const ch = choices(rng, correct, [dd * (a + b), a * k, dd + k, dd * a]);
    return {
      prompt: `Two shares are in the ratio ${a} : ${b}. The bigger share is ${inr(dd)} more than the smaller. Find the total (₹).`,
      options: ch.options,
      answer: ch.answer,
      solution: `Difference = ${a} − ${b} = ${a - b} block${a - b > 1 ? "s" : ""} = ${dd}. One block = ${dd} ÷ ${a - b} = ${k}. Total = ${a + b} × ${k} = ${correct}.`,
      shortcut: "Difference in blocks matches the difference in rupees.",
    };
  }
  if (t === 2) {
    const [x, y, z] = pick(rng, [
      [2, 3, 5],
      [3, 4, 6],
      [4, 6, 9],
      [2, 6, 7],
      [3, 6, 8],
      [5, 10, 4],
    ]);
    const p1 = x / gcd(x, y);
    const q1 = y / gcd(x, y);
    const r1 = y / gcd(y, z);
    const s1 = z / gcd(y, z);
    const L = lcm(q1, r1);
    const fa = (p1 * L) / q1;
    const fc = (s1 * L) / r1;
    const g = gcd(gcd(fa, L), fc);
    const ra = fa / g;
    const rc = fc / g;
    const rb = L / g;
    const tt = ri(rng, 2, 9);
    const correct = rc * tt;
    const ch = choices(rng, correct, [ra * tt, rb * tt, (s1 * ra * tt) / Math.max(1, r1), (ra + rc) * tt]);
    return {
      prompt: `A : B = ${p1} : ${q1} and B : C = ${r1} : ${s1}. If A = ${ra * tt}, find C.`,
      options: ch.options,
      answer: ch.answer,
      solution: `Match B: LCM of ${q1} and ${r1} is ${L}. A : B : C = ${fa} : ${L} : ${fc}${fa === ra && L === rb && fc === rc ? "" : ` = ${ra} : ${rb} : ${rc}`}. One block = ${ra * tt} ÷ ${ra} = ${tt}. C = ${rc} × ${tt} = ${correct}.`,
      shortcut: "Make the common person equal, then read all three.",
    };
  }
  if (t === 3) {
    const kk = pick(rng, [200, 300, 500, 600, 1000]);
    const m1 = 12;
    const m2 = pick(rng, [4, 6, 8, 9]);
    const c1 = pick(rng, [2000, 3000, 4000, 5000, 6000]);
    const c2 = pick(rng, [3000, 4000, 5000, 6000, 8000]);
    const w1 = (c1 * m1) / 1000;
    const w2 = (c2 * m2) / 1000;
    const g = gcd(w1, w2);
    const x1 = w1 / g;
    const x2 = w2 / g;
    const profit = kk * (x1 + x2);
    const correct = kk * x1;
    const ch = choices(rng, correct, [(profit * c1) / (c1 + c2), kk * x2, profit / 2, kk * (x1 + x2) - kk]);
    return {
      prompt: `A invests ${inr(c1)} for ${m1} months and B invests ${inr(c2)} for ${m2} months. The profit is ${inr(profit)}. Find A's share (₹).`,
      options: ch.options,
      answer: ch.answer,
      solution: `Capital × time: A = ${c1} × ${m1}, B = ${c2} × ${m2}. Ratio = ${w1} : ${w2} = ${x1} : ${x2}. One block = ${profit} ÷ ${x1 + x2} = ${kk}. A = ${x1} × ${kk} = ${correct}.`,
      shortcut: "Multiply capital by months first. Time matters as much as money.",
    };
  }
  if (t === 4) {
    const [p, q] = pick(rng, [
      [2, 3],
      [3, 5],
      [4, 7],
      [3, 4],
      [5, 8],
    ]);
    const k = ri(rng, 3, 9) * 2;
    const yrs = pick(rng, [4, 5, 6, 8, 10]);
    const later = [p * k + yrs, q * k + yrs];
    const g = gcd(later[0], later[1]);
    const correct = p * k;
    const ch = choices(rng, correct, [q * k, correct + yrs, k, correct - yrs]);
    return {
      prompt: `The ages of two friends are in the ratio ${p} : ${q}. After ${yrs} years the ratio is ${later[0] / g} : ${later[1] / g}. Find the age of the younger friend now.`,
      options: ch.options,
      answer: ch.answer,
      solution: `Let ages be ${p}k and ${q}k. Then (${p}k + ${yrs}) : (${q}k + ${yrs}) = ${later[0] / g} : ${later[1] / g}. Cross-multiply and solve: k = ${k}. Younger = ${p} × ${k} = ${correct}.`,
      shortcut: "Put the age in terms of k, add the years to both, then cross-multiply.",
    };
  }
  if (rng() < 0.5) {
    const a = ri(rng, 2, 8);
    const m = ri(rng, 2, 5);
    const c = ri(rng, 3, 9);
    const b = a * m;
    const correct = m * c;
    const ch = choices(rng, correct, [a + c, b + c, b * c, b + c - a]);
    return {
      prompt: `Find the fourth proportional to ${a}, ${b} and ${c}.`,
      options: ch.options,
      answer: ch.answer,
      solution: `${a} : ${b} = ${c} : x, so x = (${b} × ${c}) ÷ ${a} = ${correct}.`,
      shortcut: "Fourth proportional = (2nd × 3rd) ÷ 1st.",
    };
  }
  const f = ri(rng, 1, 4);
  const g2 = f + ri(rng, 1, 3);
  const m = pick(rng, [1, 2, 3]);
  const x = m * f * f;
  const y = m * g2 * g2;
  const correct = m * f * g2;
  const ch = choices(rng, correct, [(x + y) / 2, x + y, x * y, y - x]);
  return {
    prompt: `Find the mean proportional between ${x} and ${y}.`,
    options: ch.options,
    answer: ch.answer,
    solution: `Mean proportional = √(${x} × ${y}) = √${x * y} = ${correct}.`,
    shortcut: "Mean proportional = square root of the product.",
  };
}

export function RatioDrill() {
  return <PracticeDrill generate={genRatio} title="Ratio and proportion drill" caption="Six question types, mixed. Aim for 40 seconds each." />;
}
