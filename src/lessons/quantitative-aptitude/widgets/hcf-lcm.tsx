"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { choices, pick, PracticeDrill, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";

/* ---------- helpers ---------- */

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}
function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}
function factorize(n: number): Map<number, number> {
  const m = new Map<number, number>();
  let x = n;
  for (let p = 2; p * p <= x; p++) {
    while (x % p === 0) {
      m.set(p, (m.get(p) ?? 0) + 1);
      x /= p;
    }
  }
  if (x > 1) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
}
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/* ---------- 1. Euclid as tiling ---------- */

type Square = { x: number; y: number; s: number; group: number };
type DivStep = { a: number; b: number; q: number; r: number };

function euclidTrace(a0: number, b0: number) {
  const a = Math.max(a0, b0);
  const b = Math.min(a0, b0);
  const divs: DivStep[] = [];
  let p = a;
  let q = b;
  while (q > 0) {
    divs.push({ a: p, b: q, q: Math.floor(p / q), r: p % q });
    const t = p % q;
    p = q;
    q = t;
  }
  const squares: Square[] = [];
  let x = 0;
  let y = 0;
  let w = a;
  let h = b;
  let g = 0;
  while (w > 0 && h > 0) {
    if (w >= h) {
      const k = Math.floor(w / h);
      for (let j = 0; j < k; j++) squares.push({ x: x + j * h, y, s: h, group: g });
      x += k * h;
      w -= k * h;
    } else {
      const k = Math.floor(h / w);
      for (let j = 0; j < k; j++) squares.push({ x, y: y + j * w, s: w, group: g });
      y += k * w;
      h -= k * w;
    }
    g++;
  }
  return { a, b, divs, squares };
}

const GROUP_COLORS = [C.blue, C.orange, C.aqua, C.magenta, C.green, C.violet, C.yellow, C.red];

export function EuclidTilingFigure() {
  const [a, setA] = useState(48);
  const [b, setB] = useState(18);
  const t = euclidTrace(a, b);
  const st = useStepper(t.divs.length + 1, { interval: 1400 });
  const step = Math.min(st.i, t.divs.length);
  const shown = t.squares.filter((s) => s.group < step);
  const g = t.divs[t.divs.length - 1].b;
  const W = 560;
  const scale = Math.min(520 / t.a, 230 / t.b);
  const rw = t.a * scale;
  const rh = t.b * scale;
  const ox = r3((W - rw) / 2);
  const oy = 14;
  const done = step >= t.divs.length;
  const cur = step > 0 ? t.divs[step - 1] : null;

  return (
    <Figure
      title="Cut the biggest squares you can"
      caption="Take an a by b rectangle. Cut off the biggest squares. Cut again from what is left. The last square is the HCF."
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider label="Length a" value={a} onChange={(v) => { setA(v); st.reset(); }} min={4} max={60} step={1} />
            <Slider label="Width b" value={b} onChange={(v) => { setB(v); st.reset(); }} min={2} max={40} step={1} />
          </ControlGrid>
          <StepControls stepper={st} />
        </>
      }
    >
      <svg viewBox={`0 0 ${W} ${r3(rh + 28)}`} className="w-full" role="img" aria-label="Rectangle being cut into squares">
        <rect x={ox} y={oy} width={r3(rw)} height={r3(rh)} fill="none" stroke={C.muted} strokeWidth={1.5} strokeDasharray="4 3" />
        {shown.map((s, k) => (
          <g key={k}>
            <rect
              x={r3(ox + s.x * scale)}
              y={r3(oy + s.y * scale)}
              width={r3(s.s * scale)}
              height={r3(s.s * scale)}
              fill={mix("#ffffff", GROUP_COLORS[s.group % GROUP_COLORS.length], 0.35)}
              stroke={GROUP_COLORS[s.group % GROUP_COLORS.length]}
              strokeWidth={2}
            />
            {s.s * scale > 22 && (
              <text x={r3(ox + (s.x + s.s / 2) * scale)} y={r3(oy + (s.y + s.s / 2) * scale + 4)} textAnchor="middle" fontSize={13} fill={C.ink}>
                {s.s}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="mt-2 space-y-1 font-mono text-sm">
        {t.divs.map((d, k) => (
          <div
            key={k}
            className="rounded px-2 py-1"
            style={{
              opacity: k < step ? 1 : 0.35,
              backgroundColor: k === step - 1 ? mix("#ffffff", GROUP_COLORS[k % GROUP_COLORS.length], 0.25) : "transparent",
            }}
          >
            {`${d.a} = ${d.q} × ${d.b} + ${d.r}${d.r === 0 ? "   (remainder 0, stop)" : ""}`}
          </div>
        ))}
      </div>
      <Narration>
        {cur === null
          ? `Start: a ${t.a} by ${t.b} rectangle. Press Next to cut the first squares.`
          : done
            ? `Nothing is left. The last squares have side ${g}, so HCF(${t.a}, ${t.b}) = ${g}. The whole rectangle is made of ${g} by ${g} tiles.`
            : `Cut ${cur.q} square${cur.q > 1 ? "s" : ""} of side ${cur.b}. What is left is ${cur.r} wide. Repeat with ${cur.b} and ${cur.r}.`}
      </Narration>
      <Readouts cols={3}>
        <Readout label="Rectangle" value={`${t.a} × ${t.b}`} />
        <Readout label="Division steps" value={t.divs.length} />
        <Readout label="HCF" value={done ? g : "?"} color={C.green} sub={done ? "last divisor" : "finish the steps"} />
      </Readouts>
    </Figure>
  );
}

/* ---------- 2. Prime-factor Venn ---------- */

function chipsPositions(items: number[], cx: number, cy: number, perRow: number, gap: number) {
  const rows = Math.ceil(items.length / perRow);
  return items.map((v, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, items.length - row * perRow);
    const col = i % perRow;
    return { v, x: r3(cx + (col - (inRow - 1) / 2) * gap), y: r3(cy + (row - (rows - 1) / 2) * 24) };
  });
}

export function PrimeVennFigure() {
  const [mode, setMode] = useState<"two" | "three">("two");
  const [a, setA] = useState(36);
  const [b, setB] = useState(48);
  const [c, setC] = useState(60);
  const fa = factorize(a);
  const fb = factorize(b);
  const fc = factorize(c);
  const nums = mode === "two" ? [a, b] : [a, b, c];
  const facs = mode === "two" ? [fa, fb] : [fa, fb, fc];
  const primes = Array.from(new Set(facs.flatMap((f) => Array.from(f.keys())))).sort((x, y) => x - y);
  const minE = (p: number) => Math.min(...facs.map((f) => f.get(p) ?? 0));
  const maxE = (p: number) => Math.max(...facs.map((f) => f.get(p) ?? 0));
  const hcf = primes.reduce((acc, p) => acc * p ** minE(p), 1);
  const lcmv = primes.reduce((acc, p) => acc * p ** maxE(p), 1);
  const prod = nums.reduce((x, y) => x * y, 1);

  const common: number[] = [];
  const onlyA: number[] = [];
  const onlyB: number[] = [];
  for (const p of primes) {
    const ea = fa.get(p) ?? 0;
    const eb = fb.get(p) ?? 0;
    const m = Math.min(ea, eb);
    for (let k = 0; k < m; k++) common.push(p);
    for (let k = 0; k < ea - m; k++) onlyA.push(p);
    for (let k = 0; k < eb - m; k++) onlyB.push(p);
  }

  return (
    <Figure
      title="Prime factors in a Venn diagram"
      caption="Shared factors go in the middle. HCF is the middle. LCM is everything in the diagram."
      controls={
        <>
          <Segmented
            label="How many numbers"
            options={[{ value: "two", label: "Two numbers" }, { value: "three", label: "Three numbers" }]}
            value={mode}
            onChange={setMode}
          />
          <ControlGrid cols={mode === "two" ? 2 : 3}>
            <Slider label="Number A" value={a} onChange={setA} min={2} max={120} step={1} />
            <Slider label="Number B" value={b} onChange={setB} min={2} max={120} step={1} />
            {mode === "three" && <Slider label="Number C" value={c} onChange={setC} min={2} max={120} step={1} />}
          </ControlGrid>
        </>
      }
    >
      {mode === "two" ? (
        <svg viewBox="0 0 560 250" className="w-full" role="img" aria-label="Venn diagram of prime factors">
          <circle cx={205} cy={125} r={105} fill={C.blue} fillOpacity={0.18} stroke={C.blue} strokeWidth={2} />
          <circle cx={355} cy={125} r={105} fill={C.orange} fillOpacity={0.18} stroke={C.orange} strokeWidth={2} />
          <text x={140} y={22} textAnchor="middle" fontSize={14} fill={C.blue}>{`A = ${a}`}</text>
          <text x={420} y={22} textAnchor="middle" fontSize={14} fill={C.orange}>{`B = ${b}`}</text>
          {chipsPositions(onlyA, 145, 125, 2, 34).map((p, i) => (
            <text key={`a${i}`} x={p.x} y={p.y + 6} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.ink}>{p.v}</text>
          ))}
          {chipsPositions(common, 280, 125, 2, 34).map((p, i) => (
            <text key={`c${i}`} x={p.x} y={p.y + 6} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.green}>{p.v}</text>
          ))}
          {chipsPositions(onlyB, 415, 125, 2, 34).map((p, i) => (
            <text key={`b${i}`} x={p.x} y={p.y + 6} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.ink}>{p.v}</text>
          ))}
          <text x={280} y={242} textAnchor="middle" fontSize={12} fill={C.muted}>shared factors (the middle)</text>
        </svg>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm">
            <thead>
              <tr>
                <th className="p-1">Prime</th>
                <th className="p-1">{`in ${a}`}</th>
                <th className="p-1">{`in ${b}`}</th>
                <th className="p-1">{`in ${c}`}</th>
                <th className="p-1">Smallest power</th>
                <th className="p-1">Biggest power</th>
              </tr>
            </thead>
            <tbody>
              {primes.map((p) => (
                <tr key={p}>
                  <td className="p-1 font-bold">{p}</td>
                  {facs.map((f, i) => (
                    <td key={i} className="p-1">{f.get(p) ? `${p}^${f.get(p)}` : "-"}</td>
                  ))}
                  <td className="p-1" style={{ color: C.green }}>{minE(p) ? `${p}^${minE(p)}` : "none"}</td>
                  <td className="p-1" style={{ color: C.blue }}>{`${p}^${maxE(p)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Readouts cols={4}>
        <Readout label="HCF" value={hcf} color={C.green} sub={mode === "two" ? "product of the middle" : "smallest powers"} />
        <Readout label="LCM" value={lcmv} color={C.blue} sub={mode === "two" ? "middle × left × right" : "biggest powers"} />
        <Readout label="HCF × LCM" value={hcf * lcmv} />
        <Readout label={mode === "two" ? "A × B" : "A × B × C"} value={prod} color={hcf * lcmv === prod ? C.green : C.red} sub={hcf * lcmv === prod ? "equal" : "not equal"} />
      </Readouts>
      <Narration>
        {mode === "two"
          ? `HCF × LCM = A × B always holds for two numbers: the middle is counted once in the HCF and once in the LCM, and the sides are counted once each.`
          : `For three numbers, HCF × LCM = A × B × C is usually false. Try 6, 10, 15 (HCF 1, LCM 30, product 900). Use the rule only for two numbers.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 3. Bells ---------- */

const BELL_COLORS = [C.blue, C.orange, C.aqua, C.magenta];

export function BellsFigure() {
  const [n, setN] = useState(3);
  const [iv, setIv] = useState([4, 6, 10, 9]);
  const [t, setT] = useState(0);
  const used = iv.slice(0, n);
  const L = used.reduce((acc, v) => lcm(acc, v), 1);
  const win = L * 2 <= 240 ? L * 2 : 240;
  const W = 560;
  const left = 50;
  const px = (W - left - 10) / win;
  const rowH = 34;
  const H = 20 + n * rowH + 24;
  const together: number[] = [];
  for (let k = 0; k <= win; k += L) together.push(k);
  const tt = Math.min(t, win);
  const ringing = used.map((v, i) => (tt % v === 0 ? i : -1)).filter((i) => i >= 0);
  const hour = Math.floor(3600 / L);

  return (
    <Figure
      title="When do the bells ring together?"
      caption="Each bell rings every few seconds. The green lines are the moments all bells ring together. The gap between them is the LCM."
      controls={
        <>
          <Segmented label="Number of bells" options={[{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }]} value={String(n)} onChange={(v) => { setN(Number(v)); setT(0); }} />
          <ControlGrid cols={2}>
            {used.map((v, i) => (
              <Slider
                key={i}
                label={`Bell ${i + 1} rings every`}
                value={v}
                onChange={(x) => { setIv((old) => old.map((o, j) => (j === i ? x : o))); setT(0); }}
                min={2}
                max={12}
                step={1}
                format={(x) => `${x} s`}
              />
            ))}
          </ControlGrid>
          <Slider label="Scrub time" value={tt} onChange={setT} min={0} max={win} step={1} format={(x) => `${x} s`} />
        </>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Bell timeline">
        {together.map((k) => (
          <line key={k} x1={r3(left + k * px)} x2={r3(left + k * px)} y1={8} y2={H - 22} stroke={C.green} strokeWidth={3} opacity={0.5} />
        ))}
        {used.map((v, i) => {
          const y = 20 + i * rowH + 8;
          const ticks: number[] = [];
          for (let k = 0; k <= win; k += v) ticks.push(k);
          return (
            <g key={i}>
              <text x={4} y={y + 5} fontSize={12} fill={BELL_COLORS[i]}>{`Bell ${i + 1}`}</text>
              <line x1={left} x2={W - 10} y1={y} y2={y} stroke={C.grid} />
              {ticks.map((k) => (
                <circle key={k} cx={r3(left + k * px)} cy={y} r={k % L === 0 ? 5 : 3.2} fill={k % L === 0 ? C.green : BELL_COLORS[i]} />
              ))}
            </g>
          );
        })}
        <line x1={r3(left + tt * px)} x2={r3(left + tt * px)} y1={4} y2={H - 22} stroke={C.ink} strokeWidth={1.5} strokeDasharray="3 3" />
        <text x={left} y={H - 6} fontSize={11} fill={C.muted}>0 s</text>
        <text x={W - 10} y={H - 6} fontSize={11} fill={C.muted} textAnchor="end">{`${win} s`}</text>
      </svg>
      <Readouts cols={4}>
        <Readout label="LCM" value={`${L} s`} color={C.green} sub="gap between joint rings" />
        <Readout label="Ringing at scrub time" value={ringing.length ? ringing.map((i) => i + 1).join(", ") : "none"} sub={ringing.length === n ? "all together" : "bell numbers"} />
        <Readout label="Joint rings in 1 hour" value={hour} sub={`3600 ÷ ${L}, whole part`} />
        <Readout label="Counting the start" value={hour + 1} color={C.blue} sub="add 1" />
      </Readouts>
      <Narration>
        {L > 240 ? `The LCM is ${L} s, longer than this view, so no green line yet. Reduce the intervals to see one.` : `All ${n} bells ring at 0 s, then again at ${L} s, ${L * 2} s... because ${L} is the smallest number that all of ${used.join(", ")} divide into.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 4. Tiles and remainders ---------- */

export function TilesFigure() {
  const [L, setL] = useState(480);
  const [B, setB] = useState(360);
  const [pickS, setPickS] = useState(0);
  const g = gcd(L, B);
  const divs: number[] = [];
  for (let d = 5; d <= g; d++) if (g % d === 0) divs.push(d);
  const s = divs.includes(pickS) ? pickS : g;
  const cols = L / s;
  const rows = B / s;
  const W = 560;
  const scale = Math.min(520 / L, 240 / B);
  const rw = L * scale;
  const rh = B * scale;
  const x0 = (W - rw) / 2;
  const vlines: number[] = [];
  for (let k = 1; k < cols; k++) vlines.push(k);
  const hlines: number[] = [];
  for (let k = 1; k < rows; k++) hlines.push(k);

  return (
    <Figure
      title="Largest square tile for a room"
      caption="A tile must fit with no cutting. So its side divides both the length and the width. The biggest such side is the HCF, and it needs the fewest tiles."
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider label="Room length" value={L} onChange={setL} min={60} max={600} step={10} format={(x) => `${x} cm`} />
            <Slider label="Room width" value={B} onChange={setB} min={60} max={600} step={10} format={(x) => `${x} cm`} />
          </ControlGrid>
          <Segmented
            label="Tile side (cm)"
            options={divs.map((d) => ({ value: String(d), label: d === g ? `${d} (HCF)` : String(d) }))}
            value={String(s)}
            onChange={(v) => setPickS(Number(v))}
          />
        </>
      }
    >
      <svg viewBox={`0 0 ${W} ${r3(rh + 20)}`} className="w-full" role="img" aria-label="Room tiled with square tiles">
        <rect x={r3(x0)} y={10} width={r3(rw)} height={r3(rh)} fill={mix("#ffffff", s === g ? C.green : C.blue, 0.2)} stroke={C.ink} strokeWidth={2} />
        {vlines.map((k) => (
          <line key={`v${k}`} x1={r3(x0 + k * s * scale)} x2={r3(x0 + k * s * scale)} y1={10} y2={r3(10 + rh)} stroke={C.ink} strokeOpacity={0.5} />
        ))}
        {hlines.map((k) => (
          <line key={`h${k}`} x1={r3(x0)} x2={r3(x0 + rw)} y1={r3(10 + k * s * scale)} y2={r3(10 + k * s * scale)} stroke={C.ink} strokeOpacity={0.5} />
        ))}
      </svg>
      <Readouts cols={4}>
        <Readout label="Tile side" value={`${s} cm`} color={s === g ? C.green : undefined} sub={s === g ? "the HCF: biggest" : `HCF is ${g}`} />
        <Readout label="Tiles along length" value={cols} sub={`${L} ÷ ${s}`} />
        <Readout label="Tiles along width" value={rows} sub={`${B} ÷ ${s}`} />
        <Readout label="Total tiles" value={cols * rows} color={C.blue} sub={s === g ? "the fewest" : `fewest is ${(L / g) * (B / g)}`} />
      </Readouts>
    </Figure>
  );
}

export function RemainderFigure() {
  const [a, setA] = useState(6);
  const [b, setB] = useState(8);
  const [c, setC] = useState(12);
  const [mode, setMode] = useState<"plus" | "minus">("plus");
  const [k, setK] = useState(1);
  const [r, setR] = useState(5);
  const L = lcm(lcm(a, b), c);
  const m = Math.min(a, b, c);
  const rr = Math.min(r, m - 1);
  const kk = mode === "minus" ? Math.max(k, 1) : k;
  const N = mode === "plus" ? L * kk + rr : L * kk - rr;
  const valid = N > 0;
  const rem = (d: number) => ((N % d) + d) % d;
  const expected = (d: number) => (mode === "plus" ? rr % d : (d - rr) % d);

  return (
    <Figure
      title="Smallest number with a given remainder"
      caption="N = LCM × k + r leaves remainder r with every divisor. If it is r short each time, use N = LCM × k − r."
      controls={
        <>
          <Segmented
            label="Type of question"
            options={[{ value: "plus", label: "Leaves remainder r" }, { value: "minus", label: "r short of divisible" }]}
            value={mode}
            onChange={setMode}
          />
          <ControlGrid cols={2}>
            <Slider label="Divisor 1" value={a} onChange={setA} min={2} max={20} step={1} />
            <Slider label="Divisor 2" value={b} onChange={setB} min={2} max={20} step={1} />
            <Slider label="Divisor 3" value={c} onChange={setC} min={2} max={20} step={1} />
            <Slider label={mode === "plus" ? "Remainder r" : "Short by r"} value={rr} onChange={setR} min={1} max={Math.max(2, m - 1)} step={1} />
          </ControlGrid>
          <Slider label="Multiplier k" value={kk} onChange={setK} min={mode === "plus" ? 0 : 1} max={6} step={1} />
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {[a, b, c].map((d, i) => (
          <div key={i} className="rounded border px-3 py-2" style={{ borderColor: valid && rem(d) === expected(d) ? C.green : C.red }}>
            <div className="font-bold">{`${valid ? N : "-"} ÷ ${d}`}</div>
            <div>{valid ? `remainder ${rem(d)}` : "not a positive number"}</div>
          </div>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="LCM" value={L} color={C.green} />
        <Readout label={mode === "plus" ? `${L} × ${kk} + ${rr}` : `${L} × ${kk} − ${rr}`} value={valid ? N : "-"} color={C.blue} sub={kk === (mode === "plus" ? 0 : 1) ? "smallest in this row" : "a bigger one"} />
        <Readout label="Usual answer (k = 1)" value={mode === "plus" ? L + rr : L - rr} sub={mode === "plus" ? "LCM + r" : "LCM − r"} />
      </Readouts>
      <Narration>
        {mode === "plus"
          ? `Any multiple of ${L} is divisible by all three. Add ${rr} and each division leaves remainder ${rr}. The exam answer is k = 1: ${L + rr}.`
          : `If each division is ${rr} short, then N + ${rr} is a multiple of ${L}. So N = ${L} × k − ${rr}. The smallest answer is ${L - rr}.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 5. Drill ---------- */

const BELL_SETS: [number, number, number][] = [
  [2, 3, 4], [3, 4, 5], [4, 5, 6], [5, 6, 10], [6, 10, 15], [2, 5, 6], [3, 5, 6], [4, 6, 10], [4, 10, 12], [3, 4, 6],
];

function coprimePair(rng: Rng): [number, number] {
  for (;;) {
    const m = ri(rng, 2, 9);
    const n = ri(rng, 2, 9);
    if (m !== n && gcd(m, n) === 1) return [m, n];
  }
}
function lowFraction(rng: Rng): [number, number] {
  for (;;) {
    const nn = ri(rng, 1, 12);
    const dd = ri(rng, 2, 12);
    if (gcd(nn, dd) === 1) return [nn, dd];
  }
}

function genHcfLcm(rng: Rng): DrillQuestion {
  const kind = ri(rng, 0, 6);
  if (kind === 0 || kind === 1) {
    const g = ri(rng, 2, 12);
    const [m, n] = coprimePair(rng);
    const a = g * m;
    const b = g * n;
    const l = g * m * n;
    const wantHcf = kind === 0;
    const ch = wantHcf
      ? choices(rng, g, [m, n, l, g * 2, Math.abs(a - b)])
      : choices(rng, l, [a * b, a + b, g, l + g, l * 2]);
    return {
      prompt: wantHcf ? `Find the HCF of ${a} and ${b}.` : `Find the LCM of ${a} and ${b}.`,
      options: ch.options,
      answer: ch.answer,
      solution: `${a} = ${g} × ${m}, ${b} = ${g} × ${n}. The common part is ${g}, so HCF = ${g}. LCM = ${g} × ${m} × ${n} = ${l}.`,
      shortcut: "Divide both by the HCF. What is left is coprime. LCM = HCF × both leftovers.",
    };
  }
  if (kind === 2) {
    const [x, y, z] = pick(rng, BELL_SETS);
    const l = lcm(lcm(x, y), z);
    const ans = 60 / l + 1;
    const ch = choices(rng, ans, [60 / l, l, 60 / l + 2, 60 / x, ans * 2]);
    return {
      prompt: `Three bells ring every ${x}, ${y} and ${z} minutes. They ring together at 8:00. How many times do they ring together from 8:00 to 9:00, counting both 8:00 and 9:00?`,
      options: ch.options,
      answer: ch.answer,
      solution: `LCM of ${x}, ${y}, ${z} = ${l} minutes. In 60 minutes: 60 ÷ ${l} = ${60 / l} more times. Add the first one at 8:00: ${ans}.`,
      shortcut: "Times together = (time ÷ LCM) + 1. The +1 is the start.",
    };
  }
  if (kind === 3) {
    const g = pick(rng, [5, 10, 15, 20, 25, 30]);
    const [m, n] = coprimePair(rng);
    const Lc = g * m;
    const Bc = g * n;
    const side = ri(rng, 0, 1) === 0;
    const ch = side
      ? choices(rng, g, [m, n, Math.abs(Lc - Bc), g * 2, g + 5])
      : choices(rng, m * n, [m + n, m * n + m, m * n - n, 2 * (m + n), m * n + 1]);
    return {
      prompt: side
        ? `A room is ${Lc} cm long and ${Bc} cm wide. What is the largest square tile (side in cm) that fits exactly, with no cutting?`
        : `A room is ${Lc} cm long and ${Bc} cm wide. It is tiled with the largest square tiles that fit exactly. How many tiles are needed?`,
      options: ch.options,
      answer: ch.answer,
      solution: `Largest side = HCF(${Lc}, ${Bc}) = ${g} cm.${side ? "" : ` Tiles = (${Lc} ÷ ${g}) × (${Bc} ÷ ${g}) = ${m} × ${n} = ${m * n}.`}`,
      shortcut: "Largest tile = HCF. Number of tiles = (L ÷ HCF) × (B ÷ HCF).",
    };
  }
  if (kind === 4) {
    const [x, y, z] = pick(rng, BELL_SETS);
    const l = lcm(lcm(x, y), z);
    const mn = Math.min(x, y, z);
    const r = ri(rng, 1, mn - 1);
    const minus = ri(rng, 0, 1) === 1;
    const ans = minus ? l - r : l + r;
    const ch = choices(rng, ans, minus ? [l + r, l, l * 2 - r, l - r - 1, l + 1] : [l, l - r, l * 2 + r, l + r + 1, l + r - 1]);
    return {
      prompt: minus
        ? `Find the smallest number that is ${r} less than a multiple of each of ${x}, ${y} and ${z}.`
        : `Find the smallest number that leaves remainder ${r} when divided by ${x}, ${y} and ${z}.`,
      options: ch.options,
      answer: ch.answer,
      solution: `LCM(${x}, ${y}, ${z}) = ${l}. ${minus ? `Answer = LCM − ${r} = ${ans}.` : `Answer = LCM + ${r} = ${ans}.`}`,
      shortcut: "Same remainder: LCM + r. Same shortfall: LCM − r.",
    };
  }
  if (kind === 5) {
    const h = ri(rng, 2, 9);
    const [m, n] = coprimePair(rng);
    const a = h * m;
    const b = h * n;
    const l = h * m * n;
    const ch = choices(rng, b, [l - a, l / m, h * l, l / a, a + n]);
    return {
      prompt: `The HCF of two numbers is ${h} and their LCM is ${l}. One number is ${a}. Find the other.`,
      options: ch.options,
      answer: ch.answer,
      solution: `HCF × LCM = product. ${h} × ${l} = ${h * l}. Other number = ${h * l} ÷ ${a} = ${b}.`,
      shortcut: "Other = (HCF × LCM) ÷ the known number.",
    };
  }
  const [n1, d1] = lowFraction(rng);
  let [n2, d2] = lowFraction(rng);
  while (n1 === n2 && d1 === d2) [n2, d2] = lowFraction(rng);
  const wantHcf = ri(rng, 0, 1) === 0;
  const hn = gcd(n1, n2);
  const ld = lcm(d1, d2);
  const ln = lcm(n1, n2);
  const hd = gcd(d1, d2);
  const f = (p: number, q: number) => `${p}/${q}`;
  const correct = wantHcf ? f(hn, ld) : f(ln, hd);
  const dis = wantHcf
    ? [f(ln, hd), f(hn, hd), f(ln, ld), f(hd, ln), f(hn * 2, ld), f(hn, ld * 2)]
    : [f(hn, ld), f(hn, hd), f(ln, ld), f(ld, hn), f(ln * 2, hd), f(ln, hd * 2)];
  const ch = choices(rng, correct, dis.filter((x) => x !== correct));
  return {
    prompt: wantHcf ? `Find the HCF of ${f(n1, d1)} and ${f(n2, d2)}.` : `Find the LCM of ${f(n1, d1)} and ${f(n2, d2)}.`,
    options: ch.options,
    answer: ch.answer,
    solution: wantHcf
      ? `HCF of fractions = HCF of tops ÷ LCM of bottoms = HCF(${n1}, ${n2}) ÷ LCM(${d1}, ${d2}) = ${hn}/${ld}.`
      : `LCM of fractions = LCM of tops ÷ HCF of bottoms = LCM(${n1}, ${n2}) ÷ HCF(${d1}, ${d2}) = ${ln}/${hd}.`,
    shortcut: "HCF = HCF(tops) ÷ LCM(bottoms). LCM = LCM(tops) ÷ HCF(bottoms). Fractions must be in lowest terms.",
  };
}

export function HcfLcmDrill() {
  return <PracticeDrill generate={genHcfLcm} title="HCF and LCM drill" caption="Seven kinds of question. Try to beat the target time." />;
}
