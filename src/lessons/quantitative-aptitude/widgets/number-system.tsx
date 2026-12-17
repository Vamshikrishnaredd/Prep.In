"use client";

import { useState } from "react";
import { Figure, Readout, Readouts, Narration } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";

/* ---------- helpers ---------- */

const r3 = (v: number) => Math.round(v * 1000) / 1000;

function digitsOf(n: number): number[] {
  return String(n).split("").map(Number);
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

function unitCycle(b: number): number[] {
  const d = b % 10;
  const seq: number[] = [d];
  let cur = (d * d) % 10;
  while (cur !== seq[0]) {
    seq.push(cur);
    cur = (cur * d) % 10;
  }
  return seq;
}

function unitDigit(b: number, e: number): number {
  const cyc = unitCycle(b);
  return cyc[(e - 1) % cyc.length];
}

function modPow(b: number, e: number, m: number): number {
  let result = 1 % m;
  let base = b % m;
  let ex = e;
  while (ex > 0) {
    if (ex & 1) result = (result * base) % m;
    base = (base * base) % m;
    ex = Math.floor(ex / 2);
  }
  return result;
}

function primeFactors(n: number): { p: number; a: number }[] {
  const out: { p: number; a: number }[] = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    if (m % p === 0) {
      let a = 0;
      while (m % p === 0) {
        m /= p;
        a++;
      }
      out.push({ p, a });
    }
  }
  if (m > 1) out.push({ p: m, a: 1 });
  return out;
}

/* ---------- 1. Divisibility tester ---------- */

type Rule = { k: number; ok: boolean; how: string; work: string };

function buildRules(n: number): Rule[] {
  const ds = digitsOf(n);
  const s = String(n);
  const sum = ds.reduce((a, b) => a + b, 0);
  const last = ds[ds.length - 1];
  const last2 = n % 100;
  const last3 = n % 1000;
  // alternating sum from the right
  let alt = 0;
  for (let i = 0; i < ds.length; i++) {
    const d = ds[ds.length - 1 - i];
    alt += i % 2 === 0 ? d : -d;
  }
  // rule for 7
  const steps: string[] = [];
  let cur = n;
  while (cur >= 100) {
    const l = cur % 10;
    const rest = Math.floor(cur / 10);
    const next = Math.abs(rest - 2 * l);
    steps.push(`${rest} − 2×${l} = ${next}`);
    cur = next;
  }
  const by2 = n % 2 === 0;
  const by3 = n % 3 === 0;
  return [
    { k: 2, ok: n % 2 === 0, how: "Last digit is even", work: `Last digit = ${last}` },
    { k: 3, ok: n % 3 === 0, how: "Digit sum divisible by 3", work: `${ds.join(" + ")} = ${sum}` },
    { k: 4, ok: n % 4 === 0, how: "Last two digits divisible by 4", work: `Last two digits = ${last2}` },
    { k: 5, ok: n % 5 === 0, how: "Last digit is 0 or 5", work: `Last digit = ${last}` },
    { k: 6, ok: n % 6 === 0, how: "Divisible by both 2 and 3", work: `2: ${by2 ? "yes" : "no"}, 3: ${by3 ? "yes" : "no"}` },
    {
      k: 7,
      ok: n % 7 === 0,
      how: "Double the last digit, subtract from the rest; repeat",
      work: steps.length ? `${steps.join("  →  ")}  →  ${cur}` : `${s} is small: ${s} ÷ 7 leaves ${n % 7}`,
    },
    { k: 8, ok: n % 8 === 0, how: "Last three digits divisible by 8", work: `Last three digits = ${last3}` },
    { k: 9, ok: n % 9 === 0, how: "Digit sum divisible by 9", work: `${ds.join(" + ")} = ${sum}` },
    { k: 10, ok: n % 10 === 0, how: "Last digit is 0", work: `Last digit = ${last}` },
    {
      k: 11,
      ok: n % 11 === 0,
      how: "Alternating digit sum is 0 or a multiple of 11",
      work: `${ds
        .slice()
        .reverse()
        .map((d, i) => (i === 0 ? `${d}` : i % 2 === 0 ? `+ ${d}` : `− ${d}`))
        .join(" ")} = ${alt}`,
    },
  ];
}

export function DivisibilityTester() {
  const [text, setText] = useState("3528");
  const n = text === "" ? 0 : parseInt(text, 10);
  const valid = n >= 1;
  const rules = valid ? buildRules(n) : [];
  const passed = rules.filter((r) => r.ok).map((r) => r.k);
  const kind = !valid ? "" : n === 1 ? "1 is neither prime nor composite" : isPrime(n) ? "Prime" : "Composite";

  function setN(v: number) {
    setText(String(Math.max(1, Math.min(999999999, v))));
  }

  return (
    <Figure
      title="Divisibility tester"
      caption="Type any number (or use the buttons). Green rules pass, red rules fail. The working is shown so you can do it in your head."
    >
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          inputMode="numeric"
          aria-label="Number to test"
          value={text}
          onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 9))}
          className="w-40 rounded-md border border-neutral-300 bg-white px-3 py-2 font-mono text-lg"
        />
        <Button size="sm" variant="secondary" onClick={() => setN((valid ? n : 0) - 1)}>
          −1
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setN((valid ? n : 0) + 1)}>
          +1
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setN((valid ? n : 0) + 10)}>
          +10
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setN(10 + Math.floor(Math.random() * 99990))}>
          Random
        </Button>
      </div>
      {valid ? (
        <>
          <Readouts cols={3}>
            <Readout label="Number" value={String(n)} />
            <Readout label="Type" value={kind} color={kind === "Prime" ? C.green : undefined} />
            <Readout label="Divisible by" value={passed.length ? passed.join(", ") : "none of 2–11"} sub="(2 to 11 tested)" />
          </Readouts>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {rules.map((r) => (
              <div
                key={r.k}
                className="rounded-lg border-2 px-3 py-2 text-sm"
                style={{ borderColor: r.ok ? C.green : C.red, backgroundColor: r.ok ? "#f0fdf4" : "#fef2f2" }}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>By {r.k}</span>
                  <span style={{ color: r.ok ? C.green : C.red }}>{r.ok ? "Yes" : "No"}</span>
                </div>
                <div className="text-xs text-neutral-600">{r.how}</div>
                <div className="mt-1 break-words font-mono text-xs">{r.work}</div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <Narration>Type a whole number from 1 upwards.</Narration>
      )}
    </Figure>
  );
}

/* ---------- 2. Unit-digit cycle ---------- */

export function UnitDigitCycle() {
  const [base, setBase] = useState(7);
  const [exp, setExp] = useState(23);
  const [base2, setBase2] = useState(3);
  const [exp2, setExp2] = useState(14);
  const [op, setOp] = useState<"×" | "+">("×");

  const cyc = unitCycle(base);
  const L = cyc.length;
  const pos = (exp - 1) % L;
  const ans = cyc[pos];
  const modPart = exp % L;

  const d1 = ans;
  const d2 = unitDigit(base2, exp2);
  const comb = op === "×" ? (d1 * d2) % 10 : (d1 + d2) % 10;

  const R = 78;
  const cx = 110;
  const cy = 110;
  const pts = cyc.map((_, i) => {
    const ang = (-90 + (360 * i) / L) * (Math.PI / 180);
    return { x: r3(cx + R * Math.cos(ang)), y: r3(cy + R * Math.sin(ang)) };
  });

  return (
    <Figure
      title="Unit-digit cycle wheel"
      caption="The last digit of powers repeats in a loop. Find the position inside the loop, not the huge number."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Base (last digit)" value={base} onChange={setBase} min={0} max={9} step={1} />
          <Slider label="Power" value={exp} onChange={setExp} min={1} max={100} step={1} />
          <div className="border-t border-neutral-200 pt-2 text-xs font-semibold">Second term</div>
          <Slider label="Second base" value={base2} onChange={setBase2} min={0} max={9} step={1} />
          <Slider label="Second power" value={exp2} onChange={setExp2} min={1} max={100} step={1} />
          <Segmented
            label="Combine"
            options={[
              { value: "×", label: "Multiply" },
              { value: "+", label: "Add" },
            ]}
            value={op}
            onChange={(v) => setOp(v as "×" | "+")}
          />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 220 220" className="mx-auto w-full max-w-[260px]" role="img" aria-label="Cycle wheel of unit digits">
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.grid} strokeWidth={2} strokeDasharray="4 4" />
        {cyc.map((d, i) => {
          const active = i === pos;
          return (
            <g key={i}>
              <circle cx={pts[i].x} cy={pts[i].y} r={active ? 22 : 18} fill={active ? C.blue : "#ffffff"} stroke={C.blue} strokeWidth={2} />
              <text x={pts[i].x} y={r3(pts[i].y + 5)} textAnchor="middle" fontSize={16} fontWeight={700} fill={active ? "#ffffff" : C.ink}>
                {d}
              </text>
              <text x={r3((pts[i].x + cx) / 2 + (pts[i].x - cx) * 0.0)} y={r3((pts[i].y + cy) / 2 + 3)} textAnchor="middle" fontSize={9} fill={C.muted}>
                {`#${i + 1}`}
              </text>
            </g>
          );
        })}
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize={12} fill={C.muted}>
          {`cycle of ${L}`}
        </text>
      </svg>
      <Readouts cols={3}>
        <Readout label="Cycle" value={cyc.join(" → ")} />
        <Readout label={`Power ${exp} mod ${L}`} value={String(modPart)} sub={modPart === 0 ? "0 means the last in the cycle" : `position ${modPart}`} />
        <Readout label={`Unit digit of ${base}^${exp}`} value={String(ans)} color={C.blue} />
      </Readouts>
      <Narration>
        {L === 1
          ? `Digit ${base} never changes: every power ends in ${ans}.`
          : `Divide the power ${exp} by ${L}. Remainder ${modPart}${modPart === 0 ? ` is treated as ${L}` : ""}, so take position ${pos + 1} of the loop: ${ans}.`}
      </Narration>
      <div className="mt-2 rounded-lg bg-neutral-50 p-3 text-sm">
        <div>
          {`Last digit of ${base}^${exp} = ${d1}, last digit of ${base2}^${exp2} = ${d2}.`}
        </div>
        <div className="font-semibold">
          {`Unit digit of (${base}^${exp} ${op} ${base2}^${exp2}) = last digit of (${d1} ${op} ${d2}) = ${comb}`}
        </div>
      </div>
    </Figure>
  );
}

/* ---------- 3. Remainder clock ---------- */

export function RemainderClock() {
  const [m, setM] = useState(7);
  const [a, setA] = useState(23);
  const [b, setB] = useState(38);
  const [op, setOp] = useState<"+" | "×">("×");

  const ra = a % m;
  const rb = b % m;
  const direct = op === "+" ? (a + b) % m : (a * b) % m;
  const viaR = op === "+" ? (ra + rb) % m : (ra * rb) % m;

  const cx = 110;
  const cy = 110;
  const R = 84;
  const pos = (v: number, r: number) => {
    const ang = (-90 + (360 * v) / m) * (Math.PI / 180);
    return { x: r3(cx + r * Math.cos(ang)), y: r3(cy + r * Math.sin(ang)) };
  };
  const marks = Array.from({ length: m }, (_, i) => i);
  const pa = pos(ra, 60);
  const pb = pos(rb, 46);
  const pr = pos(viaR, 74);

  return (
    <Figure
      title="Remainders on a clock"
      caption="Dividing by m is like a clock with m hours. Big numbers wrap around, so only the remainders matter."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Divisor m (hours on clock)" value={m} onChange={setM} min={2} max={12} step={1} />
          <Slider label="Number a" value={a} onChange={setA} min={0} max={99} step={1} />
          <Slider label="Number b" value={b} onChange={setB} min={0} max={99} step={1} />
          <Segmented
            label="Operation"
            options={[
              { value: "+", label: "a + b" },
              { value: "×", label: "a × b" },
            ]}
            value={op}
            onChange={(v) => setOp(v as "+" | "×")}
          />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 220 220" className="mx-auto w-full max-w-[260px]" role="img" aria-label="Remainder clock">
        <circle cx={cx} cy={cy} r={R + 14} fill="#ffffff" stroke={C.grid} strokeWidth={2} />
        {marks.map((v) => {
          const p = pos(v, R);
          const hit = v === viaR;
          return (
            <g key={v}>
              <circle cx={p.x} cy={p.y} r={11} fill={hit ? C.green : "#f5f5f5"} stroke={hit ? C.green : C.grid} />
              <text x={p.x} y={r3(p.y + 4)} textAnchor="middle" fontSize={11} fontWeight={600} fill={hit ? "#ffffff" : C.ink}>
                {v}
              </text>
            </g>
          );
        })}
        <line x1={cx} y1={cy} x2={pb.x} y2={pb.y} stroke={C.orange} strokeWidth={4} strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={pa.x} y2={pa.y} stroke={C.blue} strokeWidth={4} strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={pr.x} y2={pr.y} stroke={C.green} strokeWidth={2} strokeDasharray="3 3" />
        <circle cx={cx} cy={cy} r={4} fill={C.ink} />
      </svg>
      <Readouts cols={4}>
        <Readout label={`a mod ${m}`} value={String(ra)} color={C.blue} sub={`${a} = ${Math.floor(a / m)}×${m} + ${ra}`} />
        <Readout label={`b mod ${m}`} value={String(rb)} color={C.orange} sub={`${b} = ${Math.floor(b / m)}×${m} + ${rb}`} />
        <Readout label={`Using remainders`} value={String(viaR)} sub={`${ra} ${op} ${rb} → mod ${m}`} />
        <Readout label={`Direct (${op === "+" ? a + b : a * b})`} value={String(direct)} color={direct === viaR ? C.green : C.red} />
      </Readouts>
      <Narration>
        {`Blue hand = ${ra}, orange hand = ${rb}. Combine only these small numbers: ${ra} ${op} ${rb} = ${op === "+" ? ra + rb : ra * rb}, and ${op === "+" ? ra + rb : ra * rb} mod ${m} = ${viaR}. The big number ${op === "+" ? a + b : a * b} gives the same ${direct}.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 3b. Power remainder trick ---------- */

export function PowerRemainder() {
  const [x, setX] = useState(8);
  const [n, setN] = useState(25);
  const [mode, setMode] = useState<"minus" | "plus">("minus");

  const m = mode === "minus" ? x - 1 : x + 1;
  const rem = modPow(x, n, m);
  const table = Array.from({ length: 10 }, (_, i) => ({ k: i + 1, r: modPow(x, i + 1, m) }));
  const why =
    mode === "minus"
      ? `${x} leaves remainder 1 when divided by ${m}, so ${x}^${n} leaves 1^${n} = 1.`
      : `${x} leaves remainder −1 (that is ${x}) when divided by ${m}, so ${x}^${n} leaves (−1)^${n} = ${n % 2 === 0 ? "+1" : "−1, which is " + (m - 1)}.`;

  return (
    <Figure
      title="Remainder of x^n: the 1 and −1 trick"
      caption="If x is one more than the divisor, every power leaves 1. If x is one less, powers flip between −1 and +1."
    >
      <ControlGrid cols={3}>
        <Slider label="x" value={x} onChange={setX} min={3} max={20} step={1} />
        <Slider label="Power n" value={n} onChange={setN} min={1} max={60} step={1} />
        <Segmented
          label="Divide by"
          options={[
            { value: "minus", label: "x − 1" },
            { value: "plus", label: "x + 1" },
          ]}
          value={mode}
          onChange={(v) => setMode(v as "minus" | "plus")}
        />
      </ControlGrid>
      <Readouts cols={3}>
        <Readout label="Divisor" value={String(m)} />
        <Readout label={`${x}^${n} mod ${m}`} value={String(rem)} color={C.blue} />
        <Readout label="Pattern" value={mode === "minus" ? "always 1" : n % 2 === 0 ? "+1 (even n)" : "−1 (odd n)"} />
      </Readouts>
      <div className="mt-2 flex flex-wrap gap-1">
        {table.map((t) => (
          <div
            key={t.k}
            className="rounded-md border px-2 py-1 text-center text-xs"
            style={{ borderColor: t.k === Math.min(n, 10) ? C.blue : C.grid }}
          >
            <div className="text-neutral-500">{`${x}^${t.k}`}</div>
            <div className="font-mono font-semibold">{t.r}</div>
          </div>
        ))}
      </div>
      <Narration>{why}</Narration>
    </Figure>
  );
}

/* ---------- 4. Factor explorer ---------- */

export function FactorExplorer() {
  const [n, setN] = useState(360);
  const pf = primeFactors(n);
  const count = pf.reduce((acc, f) => acc * (f.a + 1), 1);
  const sumF = pf.reduce((acc, f) => acc * ((f.p ** (f.a + 1) - 1) / (f.p - 1)), 1);
  const factors: number[] = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) factors.push(d);

  // division ladder (the factor "tree" written as a chain)
  const chain: { from: number; p: number; to: number }[] = [];
  let cur = n;
  for (const f of pf) {
    for (let i = 0; i < f.a; i++) {
      chain.push({ from: cur, p: f.p, to: cur / f.p });
      cur = cur / f.p;
    }
  }
  const countExpr = pf.map((f) => `(${f.a}+1)`).join(" × ");
  const sumExpr = pf.map((f) => `(${Array.from({ length: f.a + 1 }, (_, i) => f.p ** i).join("+")})`).join(" × ");
  const factored = pf.map((f) => (f.a === 1 ? `${f.p}` : `${f.p}^${f.a}`)).join(" × ");

  return (
    <Figure
      title="Factor explorer"
      caption="Break the number into primes. The exponents tell you how many factors there are, without listing them."
    >
      <Slider label="Number" value={n} onChange={setN} min={2} max={500} step={1} />
      <Readouts cols={4}>
        <Readout label="Prime form" value={isPrime(n) ? `${n} (prime)` : factored} color={C.blue} />
        <Readout label="Number of factors" value={String(count)} color={C.green} sub={isPrime(n) ? "(1+1) = 2" : countExpr} />
        <Readout label="Sum of factors" value={String(sumF)} sub={isPrime(n) ? `1 + ${n}` : sumExpr} />
        <Readout label="Odd / even" value={count % 2 === 1 ? "perfect square" : "not a square"} sub={count % 2 === 1 ? "odd count of factors" : "factors come in pairs"} />
      </Readouts>
      <div className="mt-3 rounded-lg bg-neutral-50 p-3 font-mono text-sm">
        {chain.length === 0 ? (
          <div>{`${n} is prime: it cannot be split.`}</div>
        ) : (
          chain.map((c, i) => (
            <div key={i} style={{ paddingLeft: `${Math.min(i, 8) * 14}px` }}>
              {`${c.from} = `}
              <span style={{ color: C.blue, fontWeight: 700 }}>{c.p}</span>
              {` × ${c.to}`}
            </div>
          ))
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {factors.map((d) => {
          const pairEnd = d * d === n;
          return (
            <div
              key={d}
              className="rounded-md border px-2 py-1 text-center text-xs"
              style={{ borderColor: pairEnd ? C.orange : isPrime(d) ? C.blue : C.grid, backgroundColor: isPrime(d) ? "#eff6ff" : "#ffffff" }}
              title={`${d} × ${n / d} = ${n}`}
            >
              <div className="font-mono font-semibold">{d}</div>
              <div className="text-neutral-500">{`×${n / d}`}</div>
            </div>
          );
        })}
      </div>
      <Narration>Blue boxes are prime factors. Each box shows its partner: d × partner = {n}. Only a perfect square has a middle factor that pairs with itself.</Narration>
    </Figure>
  );
}

/* ---------- 5. Drill ---------- */

function genNumberSystem(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 5);
  if (t === 0) {
    const m = ri(rng, 1, 8);
    const a = ri(rng, 1, 9);
    const b = ri(rng, 1, 9);
    const c = (9 - ((a + b + m) % 9)) % 9;
    const { options, answer } = choices(rng, m, [(m + 1) % 10, 9 - m, (m + 2) % 10]);
    return {
      prompt: `Find the digit ? so that ${a}?${b}${c} is divisible by 9.`,
      options,
      answer,
      solution: `Digit sum = ${a} + ? + ${b} + ${c} = ${a + b + c} + ?. This must be a multiple of 9, and ${a + b + c} + ${m} = ${a + b + c + m}. So ? = ${m}.`,
      shortcut: "Add the known digits, then find what reaches the next multiple of 9.",
    };
  }
  if (t === 1) {
    for (;;) {
      const m = ri(rng, 1, 8);
      const d1 = ri(rng, 1, 9);
      const d3 = ri(rng, 1, 9);
      const d4 = (((d3 + d1 - m) % 11) + 11) % 11;
      if (d4 > 9) continue;
      const { options, answer } = choices(rng, m, [(m + 1) % 10, (m + 2) % 10, 9 - m]);
      return {
        prompt: `Find the digit ? so that ${d1}?${d3}${d4} is divisible by 11.`,
        options,
        answer,
        solution: `From the right: (${d4} + ?) − (${d3} + ${d1}) must be 0 or a multiple of 11. ${d4} + ${m} = ${d4 + m} and ${d3} + ${d1} = ${d3 + d1}, difference 0 (or 11). So ? = ${m}.`,
        shortcut: "Odd-place digits minus even-place digits must be 0 or ±11.",
      };
    }
  }
  if (t === 2) {
    const b = pick(rng, [2, 3, 4, 7, 8, 9]);
    const e = ri(rng, 12, 99);
    const correct = unitDigit(b, e);
    const cyc = unitCycle(b);
    const others = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== correct);
    const dist = [...cyc.filter((d) => d !== correct), ...others].slice(0, 3);
    const { options, answer } = choices(rng, correct, dist);
    return {
      prompt: `What is the unit digit of ${b}^${e}?`,
      options,
      answer,
      solution: `Cycle of ${b}: ${cyc.join(", ")} (length ${cyc.length}). ${e} mod ${cyc.length} = ${e % cyc.length}${e % cyc.length === 0 ? `, so take the last in the cycle` : ""}. Unit digit = ${correct}.`,
      shortcut: "Power ÷ cycle length; the remainder is the position (0 means last).",
    };
  }
  if (t === 3) {
    const m = ri(rng, 5, 13);
    const a = ri(rng, 20, 99);
    const b = ri(rng, 20, 99);
    const correct = ((a % m) * (b % m)) % m;
    const { options, answer } = choices(rng, correct, [((a % m) + (b % m)) % m, (correct + 1) % m, (correct + 2) % m, (correct + m - 1) % m]);
    return {
      prompt: `What is the remainder when ${a} × ${b} is divided by ${m}?`,
      options,
      answer,
      solution: `${a} mod ${m} = ${a % m} and ${b} mod ${m} = ${b % m}. Multiply: ${a % m} × ${b % m} = ${(a % m) * (b % m)}, and its remainder mod ${m} is ${correct}.`,
      shortcut: "Reduce each number first, multiply the small remainders, then reduce again.",
    };
  }
  if (t === 4) {
    const ps = [2, 3, 5, 7];
    const p = pick(rng, ps);
    const q = pick(rng, ps.filter((x) => x !== p));
    const a = ri(rng, 1, 3);
    const b = ri(rng, 1, 3);
    const n = p ** a * q ** b;
    const correct = (a + 1) * (b + 1);
    const { options, answer } = choices(rng, correct, [a * b, a + b, (a + 1) + (b + 1), correct + 2]);
    return {
      prompt: `How many factors does ${n} have?`,
      options,
      answer,
      solution: `${n} = ${p}^${a} × ${q}^${b}. Number of factors = (${a}+1)(${b}+1) = ${correct}.`,
      shortcut: "Add 1 to each exponent, then multiply.",
    };
  }
  for (;;) {
    const k = ri(rng, 6, 19);
    const n = ri(rng, 120, 990);
    const r = n % k;
    if (r === 0) continue;
    const correct = k - r;
    const { options, answer } = choices(rng, correct, [r, k - r + 1, k - r - 1, k + r]);
    return {
      prompt: `What is the least number to add to ${n} so that it becomes divisible by ${k}?`,
      options,
      answer,
      solution: `${n} ÷ ${k} leaves remainder ${r}. To reach the next multiple, add ${k} − ${r} = ${correct}.`,
      shortcut: "Find the remainder r, then the answer is k − r.",
    };
  }
}

export function NumberSystemDrill() {
  return <PracticeDrill generate={genNumberSystem} title="Number system drill" caption="Divisibility, unit digits, remainders and factors. Aim for under 40 seconds each." />;
}
