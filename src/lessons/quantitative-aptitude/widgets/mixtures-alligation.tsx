"use client";

import { useState } from "react";
import { ControlGrid, Slider } from "@/components/viz/controls";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { C } from "@/components/viz/colors";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { fmt } from "@/lib/format";

const MILK = "#efe9d6";
const WATER = "#7fb7e6";

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function Jar({ bands, cap, label, sub }: { bands: { v: number; color: string }[]; cap: number; label: string; sub?: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="relative flex w-20 max-sm:w-[4.5rem] flex-col-reverse overflow-hidden rounded-b-xl border-2 border-slate-400 bg-white/40"
        style={{ height: 130 }}
      >
        {bands.map((b, i) => (
          <div
            key={i}
            style={{ height: `${Math.min(100, (b.v / cap) * 100).toFixed(2)}%`, backgroundColor: b.color, transition: "height 0.3s" }}
          />
        ))}
      </div>
      <div className="text-xs font-semibold">{label}</div>
      {sub ? <div className="text-xs opacity-70">{sub}</div> : null}
    </div>
  );
}

function Bar({ milk, water, label }: { milk: number; water: number; label: string }) {
  const tot = milk + water;
  const mp = tot > 0 ? (milk / tot) * 100 : 0;
  return (
    <div className="flex items-center gap-2 text-xs">
      <div className="w-14 shrink-0 font-semibold">{label}</div>
      <div className="flex h-7 flex-1 overflow-hidden rounded border border-slate-400">
        <div
          className="flex items-center justify-center text-slate-800"
          style={{ width: `${mp.toFixed(2)}%`, backgroundColor: MILK, transition: "width 0.3s" }}
        >
          {mp > 14 ? `milk ${fmt(milk, 2)}` : ""}
        </div>
        <div
          className="flex items-center justify-center text-slate-900"
          style={{ width: `${(100 - mp).toFixed(2)}%`, backgroundColor: WATER, transition: "width 0.3s" }}
        >
          {100 - mp > 14 ? `water ${fmt(water, 2)}` : ""}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Two jugs into one                                                */
/* ------------------------------------------------------------------ */

export function TwoJugs() {
  const [p1, setP1] = useState(40);
  const [p2, setP2] = useState(60);
  const [q1, setQ1] = useState(6);
  const [q2, setQ2] = useState(4);
  const tot = q1 + q2;
  const cost = q1 * p1 + q2 * p2;
  const mean = cost / tot;
  const pos = ((mean - p1) / (p2 - p1)) * 100;
  const note =
    q1 === q2
      ? "Equal quantities, so the mean sits exactly halfway."
      : q1 > q2
        ? `There is more of the cheaper rice, so the mean is closer to ₹${p1}.`
        : `There is more of the dearer rice, so the mean is closer to ₹${p2}.`;
  return (
    <Figure title="Two jugs into one jar" caption="Slide the kilograms. The mean price slides along the line like the balance point of a see-saw.">
      <ControlGrid cols={2}>
        <Slider label="Cheaper rice: price (₹/kg)" value={p1} onChange={setP1} min={20} max={60} step={5} />
        <Slider label="Dearer rice: price (₹/kg)" value={p2} onChange={setP2} min={65} max={100} step={5} />
        <Slider label="Cheaper rice: quantity (kg)" value={q1} onChange={setQ1} min={1} max={20} step={1} />
        <Slider label="Dearer rice: quantity (kg)" value={q2} onChange={setQ2} min={1} max={20} step={1} />
      </ControlGrid>
      <div className="flex items-end justify-center gap-4 py-3 max-sm:gap-1.5">
        <Jar bands={[{ v: q1, color: C.orange }]} cap={20} label={`₹${p1}/kg`} sub={`${q1} kg`} />
        <div className="pb-12 text-xl">+</div>
        <Jar bands={[{ v: q2, color: C.blue }]} cap={20} label={`₹${p2}/kg`} sub={`${q2} kg`} />
        <div className="pb-12 text-xl">=</div>
        <Jar
          bands={[
            { v: q1, color: C.orange },
            { v: q2, color: C.blue },
          ]}
          cap={40}
          label={`₹${fmt(mean, 2)}/kg`}
          sub={`${tot} kg`}
        />
      </div>
      <div className="relative mx-8 mt-2 h-14">
        <div className="absolute left-0 right-0 top-6 h-1 rounded bg-slate-400" />
        <div className="absolute top-3 -translate-x-1/2 text-xs font-semibold" style={{ left: "0%" }}>
          ₹{p1}
        </div>
        <div className="absolute top-3 -translate-x-1/2 text-xs font-semibold" style={{ left: "100%" }}>
          ₹{p2}
        </div>
        <div
          className="absolute top-4 h-5 w-5 -translate-x-1/2 rounded-full border-2 border-white"
          style={{ left: `${pos.toFixed(2)}%`, backgroundColor: C.green, transition: "left 0.3s" }}
        />
        <div
          className="absolute top-10 -translate-x-1/2 whitespace-nowrap text-xs font-bold"
          style={{ left: `${pos.toFixed(2)}%`, color: C.green }}
        >
          mean ₹{fmt(mean, 2)}
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Total cost" value={`₹${fmt(cost, 2)}`} sub={`${q1}×${p1} + ${q2}×${p2}`} />
        <Readout label="Total weight" value={`${tot} kg`} />
        <Readout label="Mean price" value={`₹${fmt(mean, 2)}`} sub="cost ÷ weight" color={C.green} />
      </Readouts>
      <Narration>{note}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. The alligation cross                                             */
/* ------------------------------------------------------------------ */

export function AlligationCross() {
  const [c, setC] = useState(40);
  const [d, setD] = useState(60);
  const [m0, setM] = useState(48);
  const m = Math.min(d - 1, Math.max(c + 1, m0));
  const a = d - m; // quantity of cheaper (parts)
  const b = m - c; // quantity of dearer (parts)
  const g = gcd(a, b);
  const ra = a / g;
  const rb = b / g;
  const check = (ra * c + rb * d) / (ra + rb);
  return (
    <Figure title="The alligation cross" caption="Set the two prices and the price you want. The cross fills in by itself.">
      <ControlGrid cols={3}>
        <Slider label="Cheaper price" value={c} onChange={setC} min={10} max={60} step={5} format={(v) => `₹${v}`} />
        <Slider label="Dearer price" value={d} onChange={setD} min={65} max={110} step={5} format={(v) => `₹${v}`} />
        <Slider label="Mean (wanted) price" value={m} onChange={setM} min={c + 1} max={d - 1} step={1} format={(v) => `₹${v}`} />
      </ControlGrid>
      <svg viewBox="0 0 360 230" role="img" aria-label="Alligation cross diagram" className="mx-auto block w-full max-w-md">
        <line x1="70" y1="62" x2="290" y2="170" stroke={C.muted} strokeWidth="2" />
        <line x1="290" y1="62" x2="70" y2="170" stroke={C.muted} strokeWidth="2" />
        <text x="70" y="22" textAnchor="middle" fontSize="12" fill={C.muted}>cheaper</text>
        <text x="290" y="22" textAnchor="middle" fontSize="12" fill={C.muted}>dearer</text>
        <rect x="35" y="30" width="70" height="30" rx="6" fill={C.orange} opacity="0.9" />
        <text x="70" y="51" textAnchor="middle" fontSize="16" fontWeight="700" fill="#111">₹{c}</text>
        <rect x="255" y="30" width="70" height="30" rx="6" fill={C.blue} opacity="0.9" />
        <text x="290" y="51" textAnchor="middle" fontSize="16" fontWeight="700" fill="#111">₹{d}</text>
        <circle cx="180" cy="116" r="30" fill={C.green} />
        <text x="180" y="112" textAnchor="middle" fontSize="10" fill="#111">mean</text>
        <text x="180" y="130" textAnchor="middle" fontSize="16" fontWeight="700" fill="#111">₹{m}</text>
        <rect x="35" y="172" width="70" height="30" rx="6" fill="none" stroke={C.orange} strokeWidth="2" />
        <text x="70" y="193" textAnchor="middle" fontSize="15" fontWeight="700" fill={C.text}>{`${d} − ${m} = ${a}`}</text>
        <rect x="255" y="172" width="70" height="30" rx="6" fill="none" stroke={C.blue} strokeWidth="2" />
        <text x="290" y="193" textAnchor="middle" fontSize="15" fontWeight="700" fill={C.text}>{`${m} − ${c} = ${b}`}</text>
        <text x="70" y="220" textAnchor="middle" fontSize="11" fill={C.muted}>parts of cheaper</text>
        <text x="290" y="220" textAnchor="middle" fontSize="11" fill={C.muted}>parts of dearer</text>
      </svg>
      <Readouts cols={3}>
        <Readout label="Ratio cheaper : dearer" value={`${a} : ${b}`} sub="from the cross" />
        <Readout label="In simplest form" value={`${ra} : ${rb}`} color={C.green} />
        <Readout label="Check: weighted mean" value={`₹${fmt(check, 2)}`} sub={`(${ra}×${c} + ${rb}×${d}) ÷ ${ra + rb}`} />
      </Readouts>
      <Narration>
        {check === m
          ? `Check passed: ${ra} parts at ₹${c} and ${rb} parts at ₹${d} really average ₹${m}.`
          : "Check failed."}{" "}
        Each price is paired with the difference on the other side, crosswise. The mean is closer to {m - c < d - m ? "the cheaper price, so more cheaper stuff is needed" : m - c > d - m ? "the dearer price, so more dearer stuff is needed" : "the middle, so equal amounts are needed"}.
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Repeated replacement                                             */
/* ------------------------------------------------------------------ */

export function Replacement() {
  const [V, setV] = useState(40);
  const [x0, setX] = useState(10);
  const st = useStepper(7, { interval: 900 });
  const x = Math.min(x0, V / 2);
  const f = 1 - x / V;
  const rounds = Math.max(0, st.i);
  const milkAt = (k: number) => V * Math.pow(f, k);
  const cols = Array.from({ length: 7 }, (_, k) => k);
  return (
    <Figure title="Take out, top up with water, repeat" caption="Press Next to do one more round. Each round keeps the same fraction of the milk.">
      <ControlGrid cols={2}>
        <Slider label="Vessel size (litres)" value={V} onChange={setV} min={20} max={100} step={10} />
        <Slider label="Taken out each round (litres)" value={x} onChange={setX} min={2} max={Math.max(3, V / 2)} step={1} />
      </ControlGrid>
      <div className="flex items-end gap-1 py-2 sm:gap-2">
        {cols.map((k) => {
          const on = k <= rounds;
          const mk = milkAt(k);
          return (
            <div key={k} className="flex min-w-0 flex-1 flex-col items-center gap-1" style={{ opacity: on ? 1 : 0.25 }}>
              <div className="flex w-full flex-col-reverse overflow-hidden rounded-b-lg border-2 border-slate-400" style={{ height: 110 }}>
                <div style={{ height: `${((mk / V) * 100).toFixed(2)}%`, backgroundColor: MILK, transition: "height 0.3s" }} />
                <div style={{ height: `${(100 - (mk / V) * 100).toFixed(2)}%`, backgroundColor: WATER, transition: "height 0.3s" }} />
              </div>
              <div className="text-[11px] font-semibold" style={{ color: k === rounds ? C.green : undefined }}>
                {k === 0 ? "start" : `R${k}`}
              </div>
              <div className="text-[11px]">{fmt(mk, 1)} L</div>
            </div>
          );
        })}
      </div>
      <StepControls stepper={st} />
      <Readouts cols={3}>
        <Readout label="Milk fraction kept per round" value={`${fmt(V - x, 1)}/${V} = ${fmt(f, 3)}`} />
        <Readout label={`Milk left after ${rounds}`} value={`${fmt(milkAt(rounds), 2)} L`} color={C.green} sub={`${V} × ${fmt(f, 3)}^${rounds}`} />
        <Readout label="Water now" value={`${fmt(V - milkAt(rounds), 2)} L`} color={C.blue} />
      </Readouts>
      <Narration>
        {rounds === 0
          ? `The vessel starts with ${V} litres of pure milk.`
          : `Round ${rounds}: the ${x} litres removed hold milk and water in the same ratio as the vessel, so the milk is cut by the same fraction ${fmt(V - x, 1)}/${V}. Milk left = ${fmt(milkAt(rounds - 1), 2)} × ${fmt(f, 3)} = ${fmt(milkAt(rounds), 2)} L.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Mixing two mixtures                                              */
/* ------------------------------------------------------------------ */

export function MixTwo() {
  const [a1, setA1] = useState(3);
  const [b1, setB1] = useState(2);
  const [a2, setA2] = useState(1);
  const [b2, setB2] = useState(4);
  const [qA, setQA] = useState(20);
  const [qB, setQB] = useState(30);
  const sA = a1 + b1;
  const sB = a2 + b2;
  const mA = (qA * a1) / sA;
  const mB = (qB * a2) / sB;
  const M = mA + mB;
  const W = qA + qB - M;
  const Mi = qA * a1 * sB + qB * a2 * sA;
  const Wi = qA * b1 * sB + qB * b2 * sA;
  const g = gcd(Mi, Wi);
  return (
    <Figure title="Mix two mixtures" caption="Add up the milk, add up the water, then take the ratio. Never add the ratios themselves.">
      <ControlGrid cols={2}>
        <Slider label="Vessel A: milk parts" value={a1} onChange={setA1} min={1} max={9} step={1} />
        <Slider label="Vessel A: water parts" value={b1} onChange={setB1} min={1} max={9} step={1} />
        <Slider label="Vessel B: milk parts" value={a2} onChange={setA2} min={1} max={9} step={1} />
        <Slider label="Vessel B: water parts" value={b2} onChange={setB2} min={1} max={9} step={1} />
        <Slider label="Litres taken from A" value={qA} onChange={setQA} min={5} max={60} step={5} />
        <Slider label="Litres taken from B" value={qB} onChange={setQB} min={5} max={60} step={5} />
      </ControlGrid>
      <div className="flex flex-col gap-2 py-2">
        <Bar milk={mA} water={qA - mA} label={`A ${a1}:${b1}`} />
        <Bar milk={mB} water={qB - mB} label={`B ${a2}:${b2}`} />
        <Bar milk={M} water={W} label="Mix" />
      </div>
      <Readouts cols={3}>
        <Readout label="Milk in mix" value={`${fmt(mA, 2)} + ${fmt(mB, 2)} = ${fmt(M, 2)} L`} />
        <Readout label="Water in mix" value={`${fmt(qA - mA, 2)} + ${fmt(qB - mB, 2)} = ${fmt(W, 2)} L`} color={C.blue} />
        <Readout label="Milk : water" value={`${Mi / g} : ${Wi / g}`} color={C.green} sub={`milk share ${fmt((M / (qA + qB)) * 100, 1)}%`} />
      </Readouts>
      <Narration>
        Vessel A is {fmt((a1 / sA) * 100, 1)}% milk and vessel B is {fmt((a2 / sB) * 100, 1)}% milk. The mix is {fmt((M / (qA + qB)) * 100, 1)}% milk. It always lands between the two, nearer the vessel you poured more from.
      </Narration>
    </Figure>
  );
}

export function WaterAdd() {
  const [a, setA] = useState(3);
  const [b, setB] = useState(1);
  const [V, setV] = useState(40);
  const [c, setC] = useState(3);
  const [e, setE] = useState(2);
  const M = (V * a) / (a + b);
  const W = V - M;
  const target = (M * e) / c; // water needed to reach c:e
  const add = target - W;
  return (
    <Figure title="How much water to add?" caption="Milk does not change when you add water. Fix the milk, then find the water that gives the new ratio.">
      <ControlGrid cols={2}>
        <Slider label="Now: milk parts" value={a} onChange={setA} min={1} max={9} step={1} />
        <Slider label="Now: water parts" value={b} onChange={setB} min={1} max={9} step={1} />
        <Slider label="Mixture now (litres)" value={V} onChange={setV} min={10} max={120} step={10} />
        <div />
        <Slider label="Wanted: milk parts" value={c} onChange={setC} min={1} max={9} step={1} />
        <Slider label="Wanted: water parts" value={e} onChange={setE} min={1} max={9} step={1} />
      </ControlGrid>
      <div className="flex flex-col gap-2 py-2">
        <Bar milk={M} water={W} label={`${a}:${b}`} />
        {add > 0 ? <Bar milk={M} water={target} label={`${c}:${e}`} /> : null}
      </div>
      <Readouts cols={3}>
        <Readout label="Milk (stays the same)" value={`${fmt(M, 2)} L`} />
        <Readout label={`Water needed for ${c}:${e}`} value={`${fmt(target, 2)} L`} sub={`${fmt(M, 2)} × ${e} ÷ ${c}`} color={C.blue} />
        <Readout label="Water to add" value={add > 0 ? `${fmt(add, 2)} L` : "none"} color={C.green} sub={`${fmt(target, 2)} − ${fmt(W, 2)}`} />
      </Readouts>
      <Narration>
        {add > 0
          ? `Milk is ${fmt(M, 2)} L. For ${c}:${e} the water must be ${fmt(M, 2)} × ${e}/${c} = ${fmt(target, 2)} L. It is now ${fmt(W, 2)} L, so add ${fmt(add, 2)} L.`
          : `${c}:${e} has less water than ${a}:${b}. Adding water can only make the mixture weaker, so this target cannot be reached by adding water.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Practice drill                                                   */
/* ------------------------------------------------------------------ */

const PAIRS: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 3],
  [3, 2],
  [1, 3],
  [3, 1],
  [2, 1],
  [3, 4],
  [4, 3],
];
const WATER_SETS: readonly (readonly [number, number, number, number])[] = [
  [3, 1, 3, 2],
  [4, 1, 2, 1],
  [2, 1, 1, 1],
  [3, 2, 1, 1],
  [5, 1, 5, 2],
];
const REPL: readonly (readonly [number, number])[] = [
  [2, 2],
  [2, 3],
  [3, 2],
  [4, 2],
  [5, 2],
];

function genMix(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 5);
  if (t <= 2) {
    const [r1, r2] = pick(rng, PAIRS);
    const m = ri(rng, 4, 8) * 10;
    const u = ri(rng, 2, 5);
    const p1 = m - r2 * u;
    const p2 = m + r1 * u;
    const s = r1 + r2;
    if (t === 0) {
      const k = ri(rng, 1, 5);
      const { options, answer } = choices(rng, m, [(p1 + p2) / 2, (r2 * p1 + r1 * p2) / s, m + u, m - u, p2 - p1]);
      return {
        prompt: `${r1 * k} kg of rice at ₹${p1} per kg is mixed with ${r2 * k} kg of rice at ₹${p2} per kg. Find the mean price per kg (₹).`,
        options,
        answer,
        solution: `Total cost = ${r1 * k}×${p1} + ${r2 * k}×${p2} = ₹${r1 * k * p1 + r2 * k * p2}. Total weight = ${s * k} kg. Mean = ₹${m}.`,
        shortcut: "Weighted mean = total cost ÷ total weight. It is not the simple average unless the quantities are equal.",
      };
    }
    if (t === 1) {
      const right = `${r1}:${r2}`;
      const { options, answer } = choices(rng, right, [`${r2}:${r1}`, `${r1 + 1}:${r2}`, `${r1}:${r2 + 1}`, `${s}:${r1}`, `${r1}:${s}`]);
      return {
        prompt: `In what ratio must rice at ₹${p1} per kg and at ₹${p2} per kg be mixed to get a mixture worth ₹${m} per kg? (cheaper : dearer)`,
        options,
        answer,
        solution: `Cross: cheaper gets ${p2} − ${m} = ${p2 - m}, dearer gets ${m} − ${p1} = ${m - p1}. Ratio ${p2 - m} : ${m - p1} = ${right}.`,
        shortcut: "Each price is paired with the difference on the other side of the mean.",
      };
    }
    const k = ri(rng, 2, 6);
    const T = s * k;
    const { options, answer } = choices(rng, r1 * k, [r2 * k, T / 2, k, r1 * k + k, T - k]);
    return {
      prompt: `Rice at ₹${p1} per kg and at ₹${p2} per kg is mixed to make ${T} kg worth ₹${m} per kg. How many kg of the cheaper rice are used?`,
      options,
      answer,
      solution: `Ratio cheaper : dearer = (${p2} − ${m}) : (${m} − ${p1}) = ${r1} : ${r2}. Cheaper = ${T} × ${r1}/${s} = ${r1 * k} kg.`,
      shortcut: "Find the ratio first, then share the total in that ratio.",
    };
  }
  if (t === 3) {
    const [d, n] = pick(rng, REPL);
    const V = Math.pow(d, n) * ri(rng, 1, 4);
    const x = V / d;
    const left = (V * Math.pow(d - 1, n)) / Math.pow(d, n);
    const { options, answer } = choices(rng, left, [V - n * x, V - x, V - left, V / 2, left + x].filter((v) => v > 0));
    return {
      prompt: `A vessel holds ${V} litres of pure milk. ${x} litres are taken out and replaced by water. This is done ${n} times in all. How many litres of milk are left?`,
      options,
      answer,
      solution: `Each round keeps ${d - 1}/${d} of the milk. Left = ${V} × (${d - 1}/${d})^${n} = ${left} L.`,
      shortcut: "Milk left = V × (1 − x/V)ⁿ. Do not subtract n × x.",
    };
  }
  if (t === 4) {
    const [a, b, c, e] = pick(rng, WATER_SETS);
    const j = ri(rng, 1, 3);
    const k = c * j;
    const V = (a + b) * k;
    const add = j * (a * e - b * c);
    const { options, answer } = choices(rng, add, [j * (a * e + b * c), b * k, add + j, add * 2, V - add].filter((v) => v > 0));
    return {
      prompt: `A mixture of ${V} litres has milk and water in the ratio ${a}:${b}. How many litres of water must be added to make the ratio ${c}:${e}?`,
      options,
      answer,
      solution: `Milk = ${a * k} L, water = ${b * k} L. For ${c}:${e} the water must be ${a * k} × ${e}/${c} = ${(a * k * e) / c} L. Add ${(a * k * e) / c} − ${b * k} = ${add} L.`,
      shortcut: "Milk stays fixed. New water = milk × (water part ÷ milk part).",
    };
  }
  const s = ri(rng, 4, 9);
  const a1 = ri(rng, 1, s - 1);
  let a2 = ri(rng, 1, s - 1);
  if (a2 === a1) a2 = a1 === s - 1 ? 1 : a1 + 1;
  const mm = a1 + a2;
  const ww = 2 * s - mm;
  const g = gcd(mm, ww);
  const right = `${mm / g}:${ww / g}`;
  const { options, answer } = choices(rng, right, [`${ww / g}:${mm / g}`, `${a1 * a2}:${(s - a1) * (s - a2)}`, `${mm}:${s}`, `${mm / g + 1}:${ww / g}`, `${mm / g}:${ww / g + 1}`]);
  return {
    prompt: `Two vessels hold equal amounts of mixture. Vessel A has milk:water = ${a1 / gcd(a1, s - a1)}:${(s - a1) / gcd(a1, s - a1)} and vessel B has milk:water = ${a2 / gcd(a2, s - a2)}:${(s - a2) / gcd(a2, s - a2)}. They are poured together. Find milk : water in the mix.`,
    options,
    answer,
    solution: `Take ${s} L from each. Milk = ${a1} + ${a2} = ${mm} L, water = ${s - a1} + ${s - a2} = ${ww} L. Ratio ${mm}:${ww}${`${mm}:${ww}` === right ? "" : ` = ${right}`}.`,
    shortcut: "Equal amounts: add the milk parts and the water parts. Different amounts: first turn each ratio into litres.",
  };
}

export function MixDrill() {
  return <PracticeDrill generate={genMix} title="Mixtures and alligation drill" />;
}
