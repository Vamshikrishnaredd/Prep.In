"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Plot, FnPath, Polyline, Dot, Legend } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { PracticeDrill, choices, pick, ri, type Rng } from "@/components/viz/drill";

/** Indian digit grouping without locale APIs (safe for hydration). */
function inr(n: number): string {
  const v = Math.round(n);
  const neg = v < 0;
  const s = String(Math.abs(v));
  let out = s;
  if (s.length > 3) {
    const last3 = s.slice(-3);
    let rest = s.slice(0, -3);
    const parts: string[] = [];
    while (rest.length > 2) {
      parts.unshift(rest.slice(-2));
      rest = rest.slice(0, -2);
    }
    if (rest) parts.unshift(rest);
    out = parts.join(",") + "," + last3;
  }
  return (neg ? "-" : "") + "₹" + out;
}

const siAmt = (p: number, r: number, t: number) => p + (p * r * t) / 100;
const ciAmt = (p: number, r: number, t: number) => p * Math.pow(1 + r / 100, t);

/* ------------------------------------------------------------------ */
/* 1. Growth race                                                      */
/* ------------------------------------------------------------------ */
export function GrowthRace() {
  const [p, setP] = useState(10000);
  const [r, setR] = useState(10);
  const [n, setN] = useState(6);
  const top = Math.max(ciAmt(p, r, n), siAmt(p, r, n)) * 1.08;
  const years = Array.from({ length: n }, (_, k) => k + 1);
  const siPts: [number, number][] = [[0, p], ...years.map((t): [number, number] => [t, siAmt(p, r, t)])];
  return (
    <Figure
      title="Growth race: straight line against curve"
      caption="Blue grows by the same rupees every year. Orange grows by a bigger amount every year, because it earns interest on interest."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Principal" value={p} onChange={setP} min={1000} max={50000} step={1000} format={inr} />
          <Slider label="Rate per year" value={r} onChange={setR} min={2} max={25} step={1} format={(v) => `${v}%`} />
          <Slider label="Years" value={n} onChange={setN} min={2} max={12} step={1} format={(v) => `${v} yr`} />
        </ControlGrid>
      }
    >
      <Plot
        x={[0, n]}
        y={[0, top]}
        ariaLabel="Amount against years for simple and compound interest"
        xLabel="years"
        yLabel="amount"
        grid
        formatY={(v) => inr(v)}
      >
        {(s) => (
          <>
            <Polyline s={s} points={siPts} color={C.blue} />
            <FnPath s={s} f={(t) => ciAmt(p, r, t)} from={0} to={n} color={C.orange} />
            {years.map((t) => (
              <Dot key={`s${t}`} s={s} x={t} y={siAmt(p, r, t)} color={C.blue} r={4} title={`SI after ${t} years: ${inr(siAmt(p, r, t))}`} />
            ))}
            {years.map((t) => (
              <Dot key={`c${t}`} s={s} x={t} y={ciAmt(p, r, t)} color={C.orange} r={4} title={`CI after ${t} years: ${inr(ciAmt(p, r, t))}`} />
            ))}
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "Simple interest (straight line)", color: C.blue },
          { label: "Compound interest (curve)", color: C.orange },
        ]}
      />
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[26rem] text-sm">
          <thead>
            <tr className="text-left text-xs text-[#6b6b6b]">
              <th className="py-1 pr-2">Year</th>
              <th className="py-1 pr-2">SI amount</th>
              <th className="py-1 pr-2">CI amount</th>
              <th className="py-1">CI gives extra (interest on interest)</th>
            </tr>
          </thead>
          <tbody>
            {years.map((t) => {
              const extra = ciAmt(p, r, t) - siAmt(p, r, t);
              return (
                <tr key={t} className="border-t border-black/10">
                  <td className="py-1 pr-2">{t}</td>
                  <td className="py-1 pr-2" style={{ color: C.blue }}>{inr(siAmt(p, r, t))}</td>
                  <td className="py-1 pr-2" style={{ color: C.orange }}>{inr(ciAmt(p, r, t))}</td>
                  <td className="py-1 font-semibold" style={{ backgroundColor: C.orange + "22" }}>{inr(extra)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Readouts cols={3}>
        <Readout label="SI per year (always)" value={inr((p * r) / 100)} color={C.blue} sub="P × R / 100" />
        <Readout label={`CI after ${n} years`} value={inr(ciAmt(p, r, n) - p)} color={C.orange} sub="interest only" />
        <Readout label="CI minus SI" value={inr(ciAmt(p, r, n) - siAmt(p, r, n))} sub="the reward for waiting" />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. CI - SI tiles                                                    */
/* ------------------------------------------------------------------ */
export function DiffTiles() {
  const [p, setP] = useState(8000);
  const [r, setR] = useState(10);
  const [n, setN] = useState(2);
  const x = r / 100;
  const si1 = p * x;
  // Extra interest earned in each later year (interest on interest).
  const extras: number[] = n === 2 ? [p * x * x] : [p * x * x, p * x * x * (2 + x)];
  const direct = ciAmt(p, r, n) - siAmt(p, r, n);
  const formula = n === 2 ? p * x * x : p * x * x * (3 + x);
  const agree = Math.abs(direct - formula) < 1e-6;
  const tiles: { label: string; v: number; color: string }[] = [
    ...Array.from({ length: n }, (_, k) => ({ label: `SI year ${k + 1}`, v: si1, color: C.blue })),
    ...extras.map((v, k) => ({ label: `Extra yr ${k + 2}`, v, color: C.orange })),
  ];
  const total = tiles.reduce((a, t) => a + t.v, 0);
  const extraTotal = extras.reduce((a, b) => a + b, 0);
  return (
    <Figure
      title="Build CI from SI tiles"
      caption="The blue tiles are plain SI. The small orange tiles are interest on interest. Their total is exactly CI minus SI."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Principal" value={p} onChange={setP} min={400} max={20000} step={400} format={inr} />
          <Slider label="Rate per year" value={r} onChange={setR} min={2} max={30} step={1} format={(v) => `${v}%`} />
          <Segmented
            label="Years"
            value={String(n)}
            onChange={(v) => setN(Number(v))}
            options={[
              { value: "2", label: "2 years" },
              { value: "3", label: "3 years" },
            ]}
          />
        </ControlGrid>
      }
    >
      <div className="flex h-14 w-full overflow-hidden rounded-lg border border-black/10">
        {tiles.map((t, k) => (
          <div
            key={k}
            title={`${t.label}: ${inr(t.v)}`}
            style={{ flexGrow: t.v, flexBasis: 0, backgroundColor: t.color, minWidth: "4px" }}
            className="border-r border-white/70"
          />
        ))}
      </div>
      <p className="mt-1 text-xs text-[#6b6b6b]">Whole bar = total CI interest = {inr(total)}</p>
      <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
        {tiles.map((t, k) => (
          <div key={k} className="rounded-md px-2 py-1" style={{ backgroundColor: t.color + "22" }}>
            <span className="text-xs text-[#6b6b6b]">{t.label}</span>
            <div className="font-semibold">{inr(t.v)}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-lg p-2 text-sm" style={{ backgroundColor: C.orange + "22" }}>
        {n === 2 ? (
          <span>
            2 years: CI − SI = P × (R/100)² = {inr(p)} × ({r}/100)² = <b>{inr(formula)}</b>
          </span>
        ) : (
          <span>
            3 years: CI − SI = P × (R/100)² × (3 + R/100) = {inr(p)} × ({r}/100)² × ({(3 + x).toFixed(2)}) = <b>{inr(formula)}</b>
          </span>
        )}
      </div>
      <Readouts cols={3}>
        <Readout label="Orange tiles added" value={inr(extraTotal)} color={C.orange} />
        <Readout label="CI − SI (from amounts)" value={inr(direct)} />
        <Readout label="Formula and tiles" value={agree ? "Agree" : "Differ"} color={agree ? C.green : C.red} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Compounding frequency                                            */
/* ------------------------------------------------------------------ */
const FREQS = [
  { m: 1, name: "Yearly" },
  { m: 2, name: "Half-yearly" },
  { m: 4, name: "Quarterly" },
];

export function FrequencyBars() {
  const [p, setP] = useState(20000);
  const [r, setR] = useState(20);
  const [n, setN] = useState(2);
  const rows = FREQS.map((f) => {
    const periods = f.m * n;
    const rate = r / f.m;
    const amt = p * Math.pow(1 + rate / 100, periods);
    const eff = (Math.pow(1 + r / (100 * f.m), f.m) - 1) * 100;
    return { ...f, periods, rate, amt, eff };
  });
  const maxInt = Math.max(...rows.map((q) => q.amt - p));
  const colors = [C.blue, C.aqua, C.orange];
  return (
    <Figure
      title="Same rate, more frequent compounding"
      caption="Half-yearly: halve the rate, double the periods. Quarterly: quarter the rate, four times the periods. More periods means a bigger amount."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Principal" value={p} onChange={setP} min={1000} max={50000} step={1000} format={inr} />
          <Slider label="Rate per year" value={r} onChange={setR} min={4} max={40} step={4} format={(v) => `${v}%`} />
          <Slider label="Years" value={n} onChange={setN} min={1} max={5} step={1} format={(v) => `${v} yr`} />
        </ControlGrid>
      }
    >
      <div className="space-y-3">
        {rows.map((q, k) => (
          <div key={q.m}>
            <div className="flex flex-wrap justify-between gap-x-3 text-sm">
              <span className="font-semibold">{q.name}</span>
              <span className="text-[#6b6b6b]">
                {q.rate}% for {q.periods} periods
              </span>
            </div>
            <div className="h-6 w-full rounded bg-black/5">
              <div
                className="h-6 rounded"
                style={{ width: `${Math.max(2, ((q.amt - p) / maxInt) * 100).toFixed(2)}%`, backgroundColor: colors[k] }}
              />
            </div>
            <div className="text-sm">
              Amount <b>{inr(q.amt)}</b> · interest {inr(q.amt - p)} · effective yearly rate <b>{q.eff.toFixed(2)}%</b>
            </div>
          </div>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="Quarterly beats yearly by" value={inr(rows[2].amt - rows[0].amt)} color={C.orange} />
        <Readout label="Formula (quarterly)" value={`A = P(1 + ${(r / 4).toFixed(1)}/100)^${4 * n}`} />
        <Readout label="Same rate, SI" value={inr((p * r * n) / 100)} color={C.blue} sub="for comparison" />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Doubling time                                                    */
/* ------------------------------------------------------------------ */
export function DoublingRule() {
  const [r, setR] = useState(8);
  const si = 100 / r;
  const rule72 = 72 / r;
  const exact = Math.log(2) / Math.log(1 + r / 100);
  const maxV = Math.max(si, rule72, exact);
  const bars = [
    { label: "SI doubles in 100 / r", v: si, color: C.blue },
    { label: "CI exact (ln 2 / ln(1 + r))", v: exact, color: C.orange },
    { label: "Rule of 72: 72 / r", v: rule72, color: C.green },
  ];
  return (
    <Figure
      title="How long to double?"
      caption="SI needs 100 / r years. CI is faster, and the rule of 72 is a quick estimate for CI. It works best at 6% to 12%."
      controls={<Slider label="Rate per year" value={r} onChange={setR} min={2} max={36} step={1} format={(v) => `${v}%`} />}
    >
      <div className="space-y-2">
        {bars.map((b) => (
          <div key={b.label}>
            <div className="flex justify-between text-sm">
              <span>{b.label}</span>
              <b>{b.v.toFixed(2)} years</b>
            </div>
            <div className="h-5 w-full rounded bg-black/5">
              <div className="h-5 rounded" style={{ width: `${((b.v / maxV) * 100).toFixed(2)}%`, backgroundColor: b.color }} />
            </div>
          </div>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="SI time" value={`${si.toFixed(1)} yr`} color={C.blue} />
        <Readout label="CI time" value={`${exact.toFixed(1)} yr`} color={C.orange} />
        <Readout label="Rule of 72 error" value={`${(((rule72 - exact) / exact) * 100).toFixed(1)}%`} sub="estimate vs exact" />
      </Readouts>
    </Figure>
  );
}

export function EightTimes() {
  const [d, setD] = useState(5);
  const st = useStepper(4, { interval: 1400 });
  const k = Math.max(0, st.i);
  const mult = Math.pow(2, k);
  const notes = [
    "Start: the sum is P (1 time).",
    `After ${d} years it has doubled: 2P. The doubling time at CI is always the same.`,
    `After another ${d} years the 2P doubles again: 4P. Total ${2 * d} years.`,
    `After another ${d} years: 8P. So 8 times needs 3 doublings = ${3 * d} years.`,
  ];
  return (
    <Figure
      title={`"A sum doubles in ${d} years at CI. When does it become 8 times?"`}
      caption="At CI each doubling takes the same time, so count doublings: 8 = 2 × 2 × 2 is three doublings."
      controls={<Slider label="Doubling time" value={d} onChange={setD} min={2} max={10} step={1} format={(v) => `${v} yr`} />}
    >
      <div className="flex items-end gap-2" style={{ height: "9rem" }}>
        {[1, 2, 4, 8].map((m, j) => (
          <div key={m} className="flex flex-1 flex-col items-center justify-end">
            <span className="text-xs">{j <= k ? `${m}P` : ""}</span>
            <div
              className="w-full rounded-t"
              style={{
                height: `${((m / 8) * 100).toFixed(1)}%`,
                backgroundColor: j <= k ? C.orange : "#00000010",
                minHeight: "4px",
              }}
            />
            <span className="mt-1 text-xs text-[#6b6b6b]">{`${j * d} yr`}</span>
          </div>
        ))}
      </div>
      <Narration>{notes[k]}</Narration>
      <StepControls stepper={st} />
      <Readouts cols={3}>
        <Readout label="Now" value={`${mult}P`} color={C.orange} />
        <Readout label="8 times at CI" value={`${3 * d} years`} color={C.orange} />
        <Readout label="8 times at SI" value={`${7 * d} years`} color={C.blue} sub="SI adds P every doubling-time, so 7 times P in 7 steps" />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Practice drill                                                   */
/* ------------------------------------------------------------------ */
function genInterest(rng: Rng) {
  const t = ri(rng, 0, 5);
  if (t === 0) {
    const p = ri(rng, 2, 40) * 100;
    const r = pick(rng, [4, 5, 6, 8, 10, 12]);
    const yrs = ri(rng, 2, 5);
    const si = (p * r * yrs) / 100;
    const c = choices(rng, `₹${si}`, [`₹${si + p}`, `₹${si * 2}`, `₹${(p * r * yrs) / 10}`, `₹${si / 2}`, `₹${p * r}`]);
    return {
      prompt: `Find the simple interest on ₹${p} at ${r}% per year for ${yrs} years.`,
      options: c.options,
      answer: c.answer,
      solution: `SI = P × R × T / 100 = ${p} × ${r} × ${yrs} / 100 = ₹${si}.`,
      shortcut: `${r}% of ${p} is ₹${(p * r) / 100} for one year. Multiply by ${yrs}.`,
    };
  }
  if (t === 1) {
    const r = pick(rng, [5, 10, 20]);
    const p = 400 * ri(rng, 1, 10);
    const ci = (p * ((100 + r) * (100 + r) - 10000)) / 10000;
    const si2 = (p * r * 2) / 100;
    const c = choices(rng, `₹${ci}`, [`₹${si2}`, `₹${ci + p}`, `₹${ci + si2}`, `₹${ci * 2}`, `₹${ci + 2 * p}`]);
    return {
      prompt: `Find the compound interest on ₹${p} at ${r}% per year for 2 years.`,
      options: c.options,
      answer: c.answer,
      solution: `Amount = ${p} × (1 + ${r}/100)² = ${p} × ${(100 + r) * (100 + r) / 10000} = ₹${p + ci}. CI = amount − P = ₹${ci}.`,
      shortcut: `CI for 2 years = SI for 2 years + P(R/100)² = ${si2} + ${ci - si2} = ₹${ci}.`,
    };
  }
  if (t === 2) {
    const r = pick(rng, [5, 10, 20]);
    const p = 400 * ri(rng, 1, 15);
    const d = (p * r * r) / 10000;
    const c = choices(rng, `₹${d}`, [`₹${d * 2}`, `₹${(p * r) / 100}`, `₹${d / 2}`, `₹${d * 10}`, `₹${(p * r * 2) / 100}`]);
    return {
      prompt: `Find the difference between CI and SI on ₹${p} at ${r}% per year for 2 years.`,
      options: c.options,
      answer: c.answer,
      solution: `CI − SI = P × (R/100)² = ${p} × (${r}/100)² = ${p} × ${r * r}/10000 = ₹${d}.`,
      shortcut: `Do not compute both. Just P × (R/100)².`,
    };
  }
  if (t === 3) {
    const r = pick(rng, [4, 5, 6, 8, 10, 12]);
    const p = ri(rng, 2, 30) * 100;
    const yrs = ri(rng, 2, 5);
    const si = (p * r * yrs) / 100;
    const c = choices(rng, `${r}%`, [`${r * 2}%`, `${r + yrs}%`, `${Math.max(1, r - 1)}%`, `${r * yrs}%`, `${r + 2}%`]);
    return {
      prompt: `A sum of ₹${p} earns simple interest of ₹${si} in ${yrs} years. Find the rate per year.`,
      options: c.options,
      answer: c.answer,
      solution: `R = SI × 100 / (P × T) = ${si} × 100 / (${p} × ${yrs}) = ${r}%.`,
      shortcut: `Per year the interest is ₹${si / yrs}. That is ${r} for every 100 of ${p}.`,
    };
  }
  if (t === 4) {
    const r = pick(rng, [4, 5, 8, 10, 20, 25]);
    const n = 100 / r;
    const c = choices(rng, `${n} years`, [`${n * 2} years`, `${n / 2} years`, `${n + 5} years`, `${r} years`, `${n + 2} years`]);
    return {
      prompt: `At simple interest of ${r}% per year, in how many years does a sum become double?`,
      options: c.options,
      answer: c.answer,
      solution: `Doubling means the interest equals P. So P × ${r} × T / 100 = P, giving T = 100 / ${r} = ${n} years.`,
      shortcut: `SI doubling time = 100 / R.`,
    };
  }
  const n = pick(rng, [2, 3, 4, 5, 6]);
  const k = pick(rng, [4, 8]);
  const mult = Math.log2(k);
  const ans = n * mult;
  const c = choices(rng, `${ans} years`, [`${n * (k - 1)} years`, `${n * k} years`, `${n * 2 + 1} years`, `${n + mult} years`, `${ans + n} years`]);
  return {
    prompt: `At compound interest, a sum doubles in ${n} years. In how many years does it become ${k} times?`,
    options: c.options,
    answer: c.answer,
    solution: `Each doubling takes ${n} years. ${k} = 2^${mult}, so ${mult} doublings: ${mult} × ${n} = ${ans} years.`,
    shortcut: `Count the doublings: 4 times is 2 doublings, 8 times is 3 doublings.`,
  };
}

export function InterestDrill() {
  return <PracticeDrill generate={genInterest} title="Interest drill" caption="Simple interest, 2-year CI, CI minus SI, rates and doubling." />;
}
