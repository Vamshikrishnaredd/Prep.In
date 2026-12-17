"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Plot, Arrow, Label } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Heatmap } from "@/components/viz/matrix";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, seq } from "@/components/viz/colors";
import { fmt } from "@/lib/format";
import { mulberry32, randn } from "@/lib/rng";

/* ---------- toy data shared by every figure ---------- */

type Mat = number[][];
const TOKENS = ["river", "bank", "loan"] as const;
const TOK_COLORS = [C.blue, C.orange, C.violet];
const X: Mat = [[0, 1], [1, 1], [1, 0]];
const WQ: Mat = [[0, 1], [-1, 0]];
const WK: Mat = [[2, 1], [1, 2]];
const WV: Mat = [[2, 0], [1, 1]];
const DK = 2;
const SQ = Math.sqrt(DK);

function mm(a: Mat, b: Mat): Mat {
  return a.map((row) => b[0].map((_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));
}
function tr(a: Mat): Mat {
  return a[0].map((_, j) => a.map((row) => row[j]));
}
function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((s, v, i) => s + v * b[i], 0);
}
/** Softmax of one row; -Infinity entries get weight 0. */
function sm(row: readonly number[]): number[] {
  const m = Math.max(...row);
  const e = row.map((v) => (v === -Infinity ? 0 : Math.exp(v - m)));
  const t = e.reduce((s, v) => s + v, 0);
  return e.map((v) => v / t);
}
function norm(a: readonly number[]): number {
  return Math.hypot(...a);
}
const f2 = (v: number) => (v === -Infinity ? "−∞" : fmt(v, 2));

const Q0 = mm(X, WQ);
const K0 = mm(X, WK);
const V0 = mm(X, WV);

/* ---------- Figure 1: match ---------- */

export function MatchFigure() {
  const [q, setQ] = useState<[number, number]>([Q0[1][0], Q0[1][1]]);
  const rows = K0.map((k, j) => {
    const nk = norm(k);
    const nq = norm(q);
    const cos = nq * nk === 0 ? 0 : dot(q, k) / (nq * nk);
    return { name: TOKENS[j], k, nk, cos, angle: (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI, d: dot(q, k) };
  });
  const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(r.d)));
  return (
    <Figure
      title="Drag the query, watch the three scores"
      caption="Drag the orange tip. A key that points the same way as the query, and is long, gets a big score. A key at 90° gets 0. A key pointing away gets a negative score."
      controls={
        <ControlGrid cols={3}>
          {TOKENS.map((t, j) => (
            <Button key={t} variant="secondary" size="sm" onClick={() => setQ([Q0[j][0], Q0[j][1]])}>
              Use {t}&apos;s query
            </Button>
          ))}
        </ControlGrid>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[-1, 3.5]} y={[-1, 3.5]} equal axes="origin" grid ariaLabel="A query arrow you can drag and three key arrows" width={420} height={380}>
          {(s) => (
            <>
              {K0.map((k, j) => (
                <Arrow key={TOKENS[j]} s={s} to={[k[0], k[1]]} color={TOK_COLORS[j]} label={`key ${TOKENS[j]}`} />
              ))}
              <Arrow s={s} to={q} color={C.red} label="query" labelOffset={[8, 16]} />
              <DragPoint s={s} x={q[0]} y={q[1]} onChange={(x, y) => setQ([x, y])} color={C.red} snap={0.25} xRange={[-1, 3.5]} yRange={[-1, 3.5]} label="query tip" />
              <Label s={s} x={q[0]} y={q[1]} dy={-14} color={C.red} size={12}>{`q = (${fmt(q[0], 2)}, ${fmt(q[1], 2)})`}</Label>
            </>
          )}
        </Plot>
        <div className="min-w-0 self-center">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-500">
                  <th className="py-1 pr-2">Key</th>
                  <th className="py-1 pr-2">|q|·|k|</th>
                  <th className="py-1 pr-2">cos θ</th>
                  <th className="py-1">Score q·k</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {rows.map((r, j) => (
                  <tr key={r.name} className="border-t border-zinc-100">
                    <td className="py-1.5 pr-2 font-sans font-semibold" style={{ color: TOK_COLORS[j] }}>{r.name}</td>
                    <td className="py-1.5 pr-2">{fmt(norm(q) * r.nk, 2)}</td>
                    <td className="py-1.5 pr-2">{fmt(r.cos, 2)}</td>
                    <td className="py-1.5 font-semibold">{fmt(r.d, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 space-y-1.5" aria-label="Score bars">
            {rows.map((r, j) => (
              <div key={r.name} className="flex items-center gap-2 text-xs">
                <span className="w-12 shrink-0 text-zinc-600">{r.name}</span>
                <div className="relative h-4 flex-1 rounded bg-zinc-100">
                  <div className="absolute inset-y-0 left-1/2 w-px bg-zinc-400" />
                  <div
                    className="absolute inset-y-0 rounded"
                    style={{
                      backgroundColor: TOK_COLORS[j],
                      left: r.d >= 0 ? "50%" : `${(50 - (Math.abs(r.d) / maxAbs) * 50).toFixed(2)}%`,
                      width: `${((Math.abs(r.d) / maxAbs) * 50).toFixed(2)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-zinc-500">Score = length of q × length of k × cos θ. Same arithmetic as q₁k₁ + q₂k₂.</p>
        </div>
      </div>
    </Figure>
  );
}

/* ---------- Figure 2: softmax ---------- */

const BANK_SCORES = [dot(Q0[1], K0[0]), dot(Q0[1], K0[1]), dot(Q0[1], K0[2])];

export function SoftmaxFigure() {
  const [t, setT] = useState(1);
  const scaled = BANK_SCORES.map((v) => v / t);
  const eAbs = scaled.map((v) => Math.exp(v));
  const w = sm(scaled);
  return (
    <Figure
      title="From scores to weights"
      caption="Slide the divisor. Small divisor: the biggest score takes almost everything. Large divisor: the weights flatten toward equal thirds (at ÷8 they are about 0.38 / 0.33 / 0.29). Transformers divide by √d_k (here √2 ≈ 1.41) to stay in the middle."
      controls={
        <>
          <Slider label="Divide every score by" value={t} onChange={setT} min={0.2} max={8} step={0.05} format={(v) => fmt(v, 2)} />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setT(1)}>No division (÷1)</Button>
            <Button size="sm" variant="primary" onClick={() => setT(SQ)}>÷ √d_k = ÷1.41</Button>
            <Button size="sm" variant="secondary" onClick={() => setT(0.25)}>÷0.25 (sharp)</Button>
          </div>
        </>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-500">
              <th className="py-1 pr-2">Token</th>
              <th className="py-1 pr-2">Score</th>
              <th className="py-1 pr-2">Score ÷ {fmt(t, 2)}</th>
              <th className="py-1 pr-2">e^(that)</th>
              <th className="py-1">Weight = e^ ÷ sum</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {TOKENS.map((name, j) => (
              <tr key={name} className="border-t border-zinc-100">
                <td className="py-1.5 pr-2 font-sans font-semibold" style={{ color: TOK_COLORS[j] }}>{name}</td>
                <td className="py-1.5 pr-2">{fmt(BANK_SCORES[j], 0)}</td>
                <td className="py-1.5 pr-2">{fmt(scaled[j], 2)}</td>
                <td className="py-1.5 pr-2">{eAbs[j] > 1e6 ? eAbs[j].toExponential(1) : fmt(eAbs[j], 2)}</td>
                <td className="py-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-28 rounded bg-zinc-100">
                      <div className="h-3 rounded" style={{ backgroundColor: TOK_COLORS[j], width: `${(w[j] * 100).toFixed(2)}%` }} />
                    </div>
                    <span className="font-semibold">{fmt(w[j], 3)}</span>
                  </div>
                </td>
              </tr>
            ))}
            <tr className="border-t border-zinc-300">
              <td className="py-1.5 pr-2 font-sans text-zinc-500" colSpan={3}>Sum of e^ values / sum of weights</td>
              <td className="py-1.5 pr-2">{eAbs.reduce((a, b) => a + b, 0) > 1e6 ? eAbs.reduce((a, b) => a + b, 0).toExponential(1) : fmt(eAbs.reduce((a, b) => a + b, 0), 2)}</td>
              <td className="py-1.5 font-semibold">{fmt(w.reduce((a, b) => a + b, 0), 3)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-500">These are the scores of &quot;bank&quot; from the toy example: {BANK_SCORES.join(", ")}. Largest weight now: {fmt(Math.max(...w) * 100, 1)}%.</p>
    </Figure>
  );
}

/* ---------- Figure 2b: why divide by sqrt(d_k) ---------- */

type Sim = { std: number; rawMax: number; scMax: number; ex: { raw: number[]; sc: number[] } };

function simulate(d: number): Sim {
  const rng = mulberry32(100 + d);
  const trials = 300;
  let sumSq = 0;
  let n = 0;
  let rawMax = 0;
  let scMax = 0;
  let ex = { raw: [0, 0, 0], sc: [0, 0, 0] };
  for (let t = 0; t < trials; t++) {
    const q = Array.from({ length: d }, () => randn(rng));
    const sc = [0, 0, 0].map(() => dot(q, Array.from({ length: d }, () => randn(rng))));
    sc.forEach((v) => {
      sumSq += v * v;
      n++;
    });
    const wr = sm(sc);
    const ws = sm(sc.map((v) => v / Math.sqrt(d)));
    rawMax += Math.max(...wr);
    scMax += Math.max(...ws);
    if (t === 0) ex = { raw: wr, sc: ws };
  }
  return { std: Math.sqrt(sumSq / n), rawMax: rawMax / trials, scMax: scMax / trials, ex };
}

export function ScaleFigure() {
  const [d, setD] = useState(64);
  const sim = useMemo(() => simulate(d), [d]);
  return (
    <Figure
      title="Why divide by √d_k?"
      caption="Random queries and keys with ordinary random entries (mean 0, spread 1). Raise the dimension: raw scores grow like √d_k, so softmax snaps onto one token. After ÷√d_k the scores stay near size 1 at every dimension."
      controls={
        <Segmented label="Dimension d_k" value={d} onChange={setD} options={[2, 16, 64, 256, 512].map((v) => ({ value: v, label: String(v) }))} />
      }
    >
      <Readouts cols={4}>
        <Readout label="Typical raw score" value={fmt(sim.std, 1)} sub={`√d_k = ${fmt(Math.sqrt(d), 1)}`} color={C.red} />
        <Readout label="After ÷√d_k" value={fmt(sim.std / Math.sqrt(d), 2)} sub="stays near 1" color={C.green} />
        <Readout label="Avg biggest weight, raw" value={fmt(sim.rawMax, 2)} sub="3 tokens" color={C.red} />
        <Readout label="Avg biggest weight, scaled" value={fmt(sim.scMax, 2)} sub="3 tokens" color={C.green} />
      </Readouts>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {[{ name: "Without ÷√d_k", w: sim.ex.raw, color: C.red }, { name: "With ÷√d_k", w: sim.ex.sc, color: C.green }].map((b) => (
          <div key={b.name} className="min-w-0">
            <div className="mb-1 text-xs font-semibold text-zinc-600">{b.name} (one random trial)</div>
            {b.w.map((v, j) => (
              <div key={j} className="mb-1 flex items-center gap-2 text-xs">
                <span className="w-14 shrink-0 text-zinc-500">token {j + 1}</span>
                <div className="h-3 flex-1 rounded bg-zinc-100">
                  <div className="h-3 rounded" style={{ backgroundColor: b.color, width: `${(v * 100).toFixed(2)}%` }} />
                </div>
                <span className="w-10 text-right font-mono">{fmt(v, 2)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Figure>
  );
}

/* ---------- Figure 3: blend, step by step ---------- */

const STEP_TEXT = [
  "Start with the query of this token and the key and value of every token.",
  "Step 1, MATCH: score = q · k for each token (dot product).",
  "Step 2, SCALE: divide each score by √d_k = √2 ≈ 1.41.",
  "Step 3, SQUASH: softmax turns the scaled scores into weights that add to 1.",
  "Step 4, BLEND: add up weight × value. The sum is the new vector for this token.",
];

export function BlendFigure() {
  const [tok, setTok] = useState(1);
  const st = useStepper(5, { interval: 1600 });
  const q = Q0[tok];
  const scores = K0.map((k) => dot(q, k));
  const scaled = scores.map((v) => v / SQ);
  const w = sm(scaled);
  const exps = scaled.map((v) => Math.exp(v));
  const parts = V0.map((v, j) => [w[j] * v[0], w[j] * v[1]]);
  const out: [number, number] = [parts.reduce((s, p) => s + p[0], 0), parts.reduce((s, p) => s + p[1], 0)];
  const stage = Math.max(0, st.i);
  const chain = parts.map((p, j) => {
    const before = parts.slice(0, j).reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
    return { from: before as [number, number], to: [before[0] + p[0], before[1] + p[1]] as [number, number] };
  });
  const dash = <span className="text-zinc-300">·</span>;
  return (
    <Figure
      title={`Walk one token through attention: ${TOKENS[tok]}`}
      caption="Pick a token, then press Next (or Play). The table fills in one row per step. In the picture, at the last step the three coloured pieces (weight × value) are laid end to end and land on the output."
      controls={
        <div className="space-y-3">
          <Segmented label="Which token is asking?" value={tok} onChange={(v) => { setTok(v); st.reset(); }} options={TOKENS.map((t, j) => ({ value: j, label: t }))} />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Plot x={[-0.5, 3.8]} y={[-0.5, 2.2]} equal axes="origin" grid ariaLabel="Value arrows, and the weighted pieces laid end to end" width={440} height={300}>
          {(s) => (
            <>
              {V0.map((v, j) => (
                <Arrow key={TOKENS[j]} s={s} to={[v[0], v[1]]} color={TOK_COLORS[j]} opacity={stage >= 4 ? 0.25 : 0.9} dash={stage >= 4 ? "4 4" : undefined} label={stage >= 4 ? undefined : `v ${TOKENS[j]}`} />
              ))}
              {stage >= 4 &&
                chain.map((c, j) => <Arrow key={`c${j}`} s={s} from={c.from} to={c.to} color={TOK_COLORS[j]} label={`${fmt(w[j], 2)}·v`} labelOffset={[6, -6]} />)}
              {stage >= 4 && <Arrow s={s} to={out} color={C.ink} width={4} label="output" labelOffset={[8, 16]} />}
            </>
          )}
        </Plot>
        <div className="min-w-0 overflow-x-auto">
          <table className="w-full min-w-[300px] text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-zinc-500">
                <th className="py-1 pr-2" />
                {TOKENS.map((t, j) => (
                  <th key={t} className="py-1 pr-2" style={{ color: TOK_COLORS[j] }}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono text-[13px] tabular-nums">
              <tr className="border-t border-zinc-100">
                <td className="py-1.5 pr-2 font-sans text-xs text-zinc-500">key k</td>
                {K0.map((k, j) => (
                  <td key={j} className="py-1.5 pr-2">({k[0]}, {k[1]})</td>
                ))}
              </tr>
              <tr className="border-t border-zinc-100">
                <td className="py-1.5 pr-2 font-sans text-xs text-zinc-500">q·k</td>
                {scores.map((v, j) => (
                  <td key={j} className="py-1.5 pr-2">{stage >= 1 ? fmt(v, 0) : dash}</td>
                ))}
              </tr>
              <tr className="border-t border-zinc-100">
                <td className="py-1.5 pr-2 font-sans text-xs text-zinc-500">÷ √2</td>
                {scaled.map((v, j) => (
                  <td key={j} className="py-1.5 pr-2">{stage >= 2 ? fmt(v, 2) : dash}</td>
                ))}
              </tr>
              <tr className="border-t border-zinc-100">
                <td className="py-1.5 pr-2 font-sans text-xs text-zinc-500">e^</td>
                {exps.map((v, j) => (
                  <td key={j} className="py-1.5 pr-2">{stage >= 3 ? fmt(v, 2) : dash}</td>
                ))}
              </tr>
              <tr className="border-t border-zinc-100 font-semibold">
                <td className="py-1.5 pr-2 font-sans text-xs font-normal text-zinc-500">weight</td>
                {w.map((v, j) => (
                  <td key={j} className="py-1.5 pr-2">{stage >= 3 ? fmt(v, 2) : dash}</td>
                ))}
              </tr>
              <tr className="border-t border-zinc-100">
                <td className="py-1.5 pr-2 font-sans text-xs text-zinc-500">value v</td>
                {V0.map((v, j) => (
                  <td key={j} className="py-1.5 pr-2">({v[0]}, {v[1]})</td>
                ))}
              </tr>
              <tr className="border-t border-zinc-100">
                <td className="py-1.5 pr-2 font-sans text-xs text-zinc-500">w × v</td>
                {parts.map((p, j) => (
                  <td key={j} className="py-1.5 pr-2">{stage >= 4 ? `(${fmt(p[0], 2)}, ${fmt(p[1], 2)})` : dash}</td>
                ))}
              </tr>
            </tbody>
          </table>
          <div className="mt-2 text-sm">
            Query of <b>{TOKENS[tok]}</b> = ({q[0]}, {q[1]}).{" "}
            {stage >= 4 && (
              <>
                New vector = <span className="font-mono font-semibold">({fmt(out[0], 2)}, {fmt(out[1], 2)})</span>
              </>
            )}
          </div>
        </div>
      </div>
      <Narration>{STEP_TEXT[stage]}</Narration>
    </Figure>
  );
}

/* ---------- Figure 4: all tokens at once ---------- */

export function MatrixFigure() {
  const [stage, setStage] = useState(0);
  const [causal, setCausal] = useState(false);
  const raw = mm(Q0, tr(K0));
  const masked = raw.map((row, i) => row.map((v, j) => (causal && j > i ? -Infinity : v)));
  const scaledM = masked.map((row) => row.map((v) => (v === -Infinity ? v : v / SQ)));
  const A = scaledM.map(sm);
  const O = mm(A, V0);
  const maxRaw = Math.max(...raw.flat()) / SQ;
  const scoreColor = (v: number) => (v === -Infinity ? "#e4e4e7" : seq(Math.max(0, v) / maxRaw));
  const wColor = (v: number) => seq(v);
  const idx = TOKENS.map((t) => t);
  return (
    <Figure
      title="All tokens at once: three small matrix steps"
      caption="Each row is one token asking its question. Turn on the causal mask: the upper triangle (words that come later) becomes −∞, softmax gives it weight 0, and row 1 can only see itself."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Show up to"
            value={stage}
            onChange={setStage}
            options={[
              { value: 0, label: "1. Scores QKᵀ/√d" },
              { value: 1, label: "2. Softmax per row" },
              { value: 2, label: "3. Output = A·V" },
            ]}
          />
          <Toggle label="Causal mask (a token may not look at later tokens)" checked={causal} onChange={setCausal} />
        </div>
      }
    >
      <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
        <div>
          <div className="mb-1 text-xs font-semibold text-zinc-600">Scores S = QKᵀ / √2 {causal ? "(masked)" : ""}</div>
          <Heatmap data={scaledM} color={(v) => scoreColor(v)} format={f2} rowLabels={idx} colLabels={idx} cellSize={52} />
        </div>
        {stage >= 1 && (
          <div>
            <div className="mb-1 text-xs font-semibold text-zinc-600">Weights A = softmax of each row</div>
            <Heatmap data={A} color={(v) => wColor(v)} format={(v) => fmt(v, 2)} rowLabels={idx} colLabels={idx} cellSize={52} />
            <div className="mt-1 font-mono text-[11px] text-zinc-500">row sums: {A.map((r) => fmt(r.reduce((a, b) => a + b, 0), 2)).join(", ")}</div>
          </div>
        )}
        {stage >= 2 && (
          <>
            <div>
              <div className="mb-1 text-xs font-semibold text-zinc-600">Values V</div>
              <Heatmap data={V0} color={() => "#f4f4f5"} format={(v) => fmt(v, 0)} rowLabels={idx} colLabels={["v₁", "v₂"]} cellSize={52} />
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold text-zinc-600">Output O = A·V</div>
              <Heatmap data={O} color={() => "#eef2ff"} format={(v) => fmt(v, 2)} rowLabels={idx} colLabels={["o₁", "o₂"]} cellSize={52} />
            </div>
          </>
        )}
      </div>
      <Narration>
        {stage === 0 && "One matrix product gives every score at once: row i, column j is (query of token i) · (key of token j)."}
        {stage === 1 && "Softmax runs along each ROW. Row i says how much token i listens to every token, and it adds to 1."}
        {stage === 2 && "Each output row is that row of weights times V: a weighted average of the value vectors."}
      </Narration>
    </Figure>
  );
}

/* ---------- Figure 5: why separate Q and K ---------- */

const PAIRS: [number, number][] = [[0, 1], [1, 2], [0, 2]];

export function SeparateFigure() {
  const [same, setSame] = useState(true);
  const [unit, setUnit] = useState(false);
  const [pair, setPair] = useState(0);
  const Xu = unit ? X.map((r) => r.map((v) => v / norm(r))) : X;
  const Qm = same ? Xu : mm(Xu, WQ);
  const Km = same ? Xu : mm(Xu, WK);
  const S = mm(Qm, tr(Km)).map((r) => r.map((v) => v / SQ));
  const A = S.map(sm);
  const selfTop = A.filter((r, i) => r.indexOf(Math.max(...r)) === i).length;
  const avgSelf = A.reduce((s, r, i) => s + r[i], 0) / 3;
  const [a, b] = PAIRS[pair];
  const ab = S[a][b];
  const ba = S[b][a];
  const idx = TOKENS.map((t) => t);
  return (
    <Figure
      title="Same vectors for Q and K, or separate ones?"
      caption="Switch the toggle. With the same vectors, the score matrix is a mirror image (A→B equals B→A) and every token's own score is its length², which is large. With separate learned projections the matrix is free to be lopsided."
      controls={
        <div className="space-y-3">
          <Toggle label="Use the same vectors for Q and K (no W_Q, W_K)" checked={same} onChange={setSame} />
          <Toggle label="Make every token vector length 1 first" checked={unit} onChange={setUnit} />
          <Segmented label="Compare scores for the pair" value={pair} onChange={setPair} options={PAIRS.map(([i, j], k) => ({ value: k, label: `${TOKENS[i]} ↔ ${TOKENS[j]}` }))} />
        </div>
      }
    >
      <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
        <div>
          <div className="mb-1 text-xs font-semibold text-zinc-600">Weights A (rows = who is asking)</div>
          <Heatmap data={A} color={(v) => seq(v)} format={(v) => fmt(v, 2)} rowLabels={idx} colLabels={idx} cellSize={56} highlight={(i, j) => i === j} />
        </div>
        <div className="min-w-0 flex-1" style={{ minWidth: 220 }}>
          <Readouts cols={2}>
            <Readout label="Rows whose top weight is on themselves" value={`${selfTop} of 3`} color={C.orange} />
            <Readout label="Average self-weight" value={fmt(avgSelf, 2)} sub="equal share would be 0.33" color={C.blue} />
            <Readout label={`${TOKENS[a]} asks ${TOKENS[b]}`} value={fmt(ab, 2)} sub="score (÷√2)" color={C.violet} />
            <Readout label={`${TOKENS[b]} asks ${TOKENS[a]}`} value={fmt(ba, 2)} sub={Math.abs(ab - ba) < 1e-9 ? "identical: symmetric" : "different: not symmetric"} color={C.green} />
          </Readouts>
        </div>
      </div>
    </Figure>
  );
}
