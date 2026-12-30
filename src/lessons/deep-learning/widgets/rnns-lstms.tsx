"use client";

import { useMemo, useState } from "react";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { Heatmap } from "@/components/viz/matrix";
import { HLine, Legend, Plot, Polyline, Dot } from "@/components/viz/plot";
import { C, mix, seq } from "@/components/viz/colors";
import { mulberry32, randn } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { TokenChip, VectorCells, cosine } from "./_shared-b";

type Vec = number[];
type Mat = number[][];

const matVec = (M: Mat, v: Vec): Vec => M.map((row) => row.reduce((s, a, j) => s + a * v[j], 0));
const add = (a: Vec, b: Vec): Vec => a.map((x, i) => x + b[i]);

// ------------------------------------------------------------------
// 1. Unrolled RNN: the hidden state flows step by step.
// ------------------------------------------------------------------

const EMB: Record<string, Vec> = {
  the: [0.1, -0.2, 0.0],
  dog: [0.9, 0.4, -0.3],
  man: [-0.6, 0.8, 0.5],
  bit: [0.2, -0.7, 0.9],
};
const D = 4;

const RNN_W = (() => {
  const r = mulberry32(5);
  const Wxh = Array.from({ length: D }, () => Array.from({ length: 3 }, () => randn(r, 0, 0.9)));
  const Whh = Array.from({ length: D }, () => Array.from({ length: D }, () => randn(r, 0, 0.5)));
  const b = Array.from({ length: D }, () => randn(r, 0, 0.1));
  return { Wxh, Whh, b };
})();

type StepTrace = { hPrev: Vec; rec: Vec; inp: Vec; pre: Vec; h: Vec };

function runRnn(words: readonly string[]): StepTrace[] {
  const out: StepTrace[] = [];
  let h: Vec = new Array(D).fill(0);
  for (const w of words) {
    const rec = matVec(RNN_W.Whh, h);
    const inp = matVec(RNN_W.Wxh, EMB[w]);
    const pre = add(add(rec, inp), RNN_W.b);
    const next = pre.map(Math.tanh);
    out.push({ hPrev: h, rec, inp, pre, h: next });
    h = next;
  }
  return out;
}

const SENTENCES = {
  a: ["the", "dog", "bit", "the", "man"],
  b: ["the", "man", "bit", "the", "dog"],
} as const;

function VecCol({ label, v, maxAbs = 1, hl }: { label: string; v: Vec; maxAbs?: number; hl?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <VectorCells values={v} vertical cell={30} maxAbs={maxAbs} className={hl ? "rounded-md ring-2 ring-zinc-900 ring-offset-2" : ""} />
      <div className="text-center font-mono text-[11px] text-zinc-500">{label}</div>
    </div>
  );
}

function Op({ children }: { children: string }) {
  return <div className="pb-5 font-mono text-lg text-zinc-400">{children}</div>;
}

export function UnrolledRNN() {
  const [which, setWhich] = useState<"a" | "b">("a");
  const words = SENTENCES[which];
  const trace = useMemo(() => runRnn(words), [words]);
  const other = useMemo(() => runRnn(SENTENCES[which === "a" ? "b" : "a"]), [which]);
  const st = useStepper(words.length + 1, { interval: 1300 });
  const t = st.i; // 0 = initial state, t = after reading word t
  const cur = t > 0 ? trace[t - 1] : null;
  const finalA = trace[trace.length - 1].h;
  const finalB = other[other.length - 1].h;

  const narr =
    t === 0
      ? "Before reading anything, the note (hidden state h₀) is all zeros. Press Next to read the first word."
      : t < words.length
        ? `Step ${t}: read “${words[t - 1]}”. The new note mixes the old note (through the weights W_hh) with the new word (through W_xh), then squashes each number to between −1 and 1 with tanh. The same weights and bias are used at every step.`
        : `Done. h₅ is the network's note about the whole sentence. Switch sentence: same words, new order, and the final note is different (cosine similarity, where 1 means same direction: ${fmt(cosine(finalA, finalB), 2)}). An RNN notices order. A model that only counts words cannot.`;

  return (
    <Figure
      title="An RNN, drawn once for every word"
      caption={
        <>
          Press Next to read one word at a time. Each column is one time step, with the same network and weights. The four colored cells are the note
          (blue is positive, red is negative). Then switch the sentence.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Sentence"
            value={which}
            onChange={(v) => {
              setWhich(v);
              st.reset();
            }}
            options={[
              { value: "a", label: "the dog bit the man" },
              { value: "b", label: "the man bit the dog" },
            ]}
          />
          <StepControls stepper={st} label={t === 0 ? "Start: empty note" : `Time step ${t} of ${words.length}`} />
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-4 overflow-x-auto">
        <div className="flex min-w-max items-end gap-1 px-1">
          <div className="flex flex-col items-center gap-1.5">
            <VectorCells values={new Array(D).fill(0)} vertical cell={26} />
            <div className="font-mono text-[11px] text-zinc-500">h₀</div>
            <div className="h-[30px]" />
          </div>
          {words.map((w, k) => {
            const step = k + 1;
            const done = step <= t;
            const now = step === t;
            return (
              <div key={`${which}-${k}`} className="flex items-end gap-1">
                <div className={`mb-[46px] text-lg ${done ? "text-zinc-700" : "text-zinc-300"}`}>→</div>
                <div className={`flex flex-col items-center gap-1.5 transition-opacity duration-300 ${done ? "opacity-100" : "opacity-35"}`}>
                  {done ? (
                    <div className={now ? "pi-pop" : ""}>
                      <VectorCells values={trace[k].h} vertical cell={26} highlight={() => now} />
                    </div>
                  ) : (
                    <VectorCells values={new Array(D).fill(0)} vertical cell={26} showValues={false} />
                  )}
                  <div className="font-mono text-[11px] text-zinc-500">h{"₀₁₂₃₄₅"[step]}</div>
                  <div
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${now ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200"}`}
                  >
                    RNN
                  </div>
                  <TokenChip active={now}>{w}</TokenChip>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {cur && (
        <div className="mt-5 overflow-x-auto rounded-xl bg-zinc-50 p-3 ring-1 ring-zinc-200">
          <div className="mb-2 text-xs font-medium text-zinc-500">
            h{"₀₁₂₃₄₅"[t]} = tanh( W_hh · h{"₀₁₂₃₄₅"[t - 1]} + W_xh · x{"₀₁₂₃₄₅"[t]} + b )
          </div>
          <div className="flex min-w-max items-center gap-2">
            <VecCol label="W_hh·h_prev" v={cur.rec} maxAbs={2} />
            <Op>+</Op>
            <VecCol label={`W_xh·x(“${words[t - 1]}”)`} v={cur.inp} maxAbs={2} />
            <Op>+</Op>
            <VecCol label="b" v={RNN_W.b} maxAbs={2} />
            <Op>=</Op>
            <VecCol label="sum" v={cur.pre} maxAbs={2} />
            <Op>tanh →</Op>
            <VecCol label="new note" v={cur.h} hl />
          </div>
        </div>
      )}
      {t === words.length && (
        <div className="mt-4 grid grid-cols-2 gap-3 text-center sm:max-w-md">
          <div>
            <div className="mb-1 font-mono text-[11px] text-zinc-500">final h · “{words.join(" ")}”</div>
            <VectorCells values={finalA} cell={34} />
          </div>
          <div>
            <div className="mb-1 font-mono text-[11px] text-zinc-500">final h · “{SENTENCES[which === "a" ? "b" : "a"].join(" ")}”</div>
            <VectorCells values={finalB} cell={34} />
          </div>
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Vanishing / exploding gradients through time.
// ------------------------------------------------------------------

const T = 30;
const XS = (() => {
  const r = mulberry32(8);
  return Array.from({ length: T + 1 }, () => randn(r, 0, 1));
})();
const U = 0.6;

const sup = (n: number) =>
  String(n)
    .replace("-", "⁻")
    .replace(/[0-9]/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);

function gradients(w: number, act: "tanh" | "linear"): number[] {
  // a_t = w h_{t-1} + U x_t, h_t = phi(a_t); local factor = w * phi'(a_t).
  const local: number[] = [];
  let h = 0;
  for (let t = 1; t <= T; t++) {
    const a = w * h + U * XS[t];
    h = act === "tanh" ? Math.tanh(a) : a;
    local.push(Math.abs(w * (act === "tanh" ? 1 - h * h : 1)));
  }
  // g_t = |dh_T / dh_t| = prod_{k=t+1..T} local_k (local index k-1)
  const g = new Array<number>(T + 1).fill(1);
  for (let t = T - 1; t >= 0; t--) g[t] = g[t + 1] * local[t];
  return g;
}

const LOG_LO = -14;
const LOG_HI = 10;

export function VanishingGradientLab() {
  const [w, setW] = useState(0.9);
  const [act, setAct] = useState<"tanh" | "linear">("tanh");
  const [f, setF] = useState(0.97);
  const g = useMemo(() => gradients(w, act), [w, act]);
  const lg = g.map((v) => Math.max(LOG_LO - 1, Math.log10(Math.max(v, 1e-300))));
  const lstm = Array.from({ length: T + 1 }, (_, t) => (T - t) * Math.log10(f));
  const g10 = g[T - 10];
  const g0 = g[0];
  const regime = g0 > 1e3 ? "exploding" : g0 < 1e-3 ? "vanishing" : "roughly stable";

  return (
    <Figure
      title="How much learning signal gets back 30 steps?"
      caption={
        <>
          A tiny RNN with a one-number note reads 30 inputs. The error is measured at the last step. Going back, the signal is multiplied by one factor{" "}
          <span className="font-mono">w·φ′(aₖ)</span> per step: the weight times the slope of the squashing function φ. Move w. With “linear” (no
          squashing), above 1 explodes and below 1 vanishes. With tanh, slopes below 1 make vanishing the usual result. The dashed line is the LSTM&apos;s
          long-term note, multiplied only by forget gates.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Recurrent weight w" value={w} min={0.2} max={2} step={0.05} onChange={setW} format={(v) => fmt(v, 2)} />
            <Segmented
              label="Squashing function φ"
              value={act}
              onChange={setAct}
              options={[
                { value: "tanh", label: "tanh" },
                { value: "linear", label: "linear" },
              ]}
            />
            <Slider label="LSTM forget gate f" value={f} min={0.5} max={1} step={0.01} onChange={setF} format={(v) => fmt(v, 2)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Reaches t = 20" value={g10 === 0 ? "0" : `10${sup(Math.round(Math.log10(g10)))}`} sub={fmt(g10, 4)} color={C.blue} />
            <Readout label="Reaches t = 0" value={g0 === 0 ? "0" : `10${sup(Math.round(Math.log10(g0)))}`} color={C.blue} />
            <Readout label="Verdict" value={regime} />
            <Readout label="LSTM path to t = 0" value={`10${sup(Math.round(T * Math.log10(f)))}`} sub={`f³⁰ = ${fmt(f ** T, 4)}`} color={C.orange} />
          </Readouts>
        </div>
      }
    >
      <Plot
        x={[0, T]}
        y={[LOG_LO, LOG_HI]}
        height={300}
        xLabel="time step t (error measured at step 30)"
        yLabel="|∂h₃₀ / ∂hₜ|"
        yTicks={[-14, -10, -6, -2, 0, 2, 6, 10]}
        formatY={(v) => (v === 0 ? "1" : `10${sup(v)}`)}
        ariaLabel="Size of the gradient reaching each time step, on a scale of powers of ten"
      >
        {(s) => (
          <>
            <HLine s={s} y={0} color={C.ink} dash="3 3" width={1} />
            <Polyline s={s} points={lstm.map((v, t) => [t, v] as [number, number])} color={C.orange} dash="6 4" width={2.25} />
            <Polyline s={s} points={lg.map((v, t) => [t, v] as [number, number])} color={C.blue} width={2.5} />
            {lg.map((v, t) => (
              <Dot key={t} s={s} x={t} y={v} r={3} color={C.blue} />
            ))}
          </>
        )}
      </Plot>
      <div className="mt-3">
        <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-zinc-500">Learning signal reaching each step (darker = more)</div>
        <div className="flex gap-[2px]">
          {lg.map((v, t) => (
            <div
              key={t}
              title={`t = ${t}: ${g[t].toExponential(1)}`}
              className="h-6 flex-1 rounded-[3px] transition-colors duration-200"
              style={{ background: v > 0.05 ? mix(C.red, "#7f1d1d", Math.min(1, v / LOG_HI)) : seq(Math.max(0, (v + 8) / 8)) }}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between font-mono text-[10.5px] text-zinc-400">
          <span>step 0 (oldest)</span>
          <span>step 30 (error here)</span>
        </div>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Plain RNN", color: C.blue },
          { label: "LSTM path (f × f × …)", color: C.orange, dash: true },
          { label: "Exploding (> 1)", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. LSTM cell with hand-set gates, and memory decay over time.
// ------------------------------------------------------------------

function flowWidth(v: number) {
  return 1.5 + Math.min(7, Math.abs(v) * 4);
}

export function LSTMCellLab() {
  const [f, setF] = useState(0.9);
  const [i, setI] = useState(0.3);
  const [o, setO] = useState(0.8);
  const [g, setG] = useState(0.7);
  const [cPrev, setCPrev] = useState(1.2);

  const keep = f * cPrev;
  const write = i * g;
  const c = keep + write;
  const tc = Math.tanh(c);
  const h = o * tc;
  const half = f >= 1 ? Infinity : f <= 0 ? 0 : Math.log(0.5) / Math.log(f);
  const mem = Array.from({ length: 20 }, (_, t) => f ** t);

  function preset(p: [number, number, number, number]) {
    setF(p[0]);
    setI(p[1]);
    setO(p[2]);
    setG(p[3]);
  }

  const narr =
    f > 0.95 && i < 0.1
      ? "Remember: forget gate near 1 (keep), input gate near 0 (write nothing). The cell state passes through almost unchanged, so memory and learning signal survive many steps."
      : f < 0.1 && i > 0.6
        ? "Overwrite: the forget gate erases the old memory and the input gate writes the candidate in its place."
        : o < 0.1
          ? "The memory is still stored, but the output gate hides it: h ≈ 0, so the rest of the network sees nothing yet."
          : `c_t = f·c_{t−1} + i·g = ${fmt(f, 2)}·${fmt(cPrev, 2)} + ${fmt(i, 2)}·${fmt(g, 2)} = ${fmt(c, 3)};  h_t = o·tanh(c_t) = ${fmt(o, 2)}·${fmt(tc, 3)} = ${fmt(h, 3)}.`;

  const lab = (x: number, y: number, t: string, color: string = C.text) => (
    <text x={x} y={y} fontSize={11.5} fontFamily="ui-monospace, monospace" fill={color} textAnchor="middle" paintOrder="stroke" stroke="#fff" strokeWidth={3}>
      {t}
    </text>
  );

  return (
    <Figure
      title="Inside an LSTM cell: turn the gates by hand"
      caption={
        <>
          A trained LSTM works out its gates from the input and the last shown note. Here you set them. The top line is the <strong>cell state</strong>:
          it is only <strong>multiplied</strong> by the forget gate and then <strong>added</strong> to. Thicker lines mean bigger numbers. Try the
          presets. In the small chart, a forget gate of 0.9 halves a memory in about 6.6 steps; 0.99 takes about 69.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Slider label="Forget gate f" value={f} min={0} max={1} step={0.01} onChange={setF} format={(v) => fmt(v, 2)} />
            <Slider label="Input gate i" value={i} min={0} max={1} step={0.01} onChange={setI} format={(v) => fmt(v, 2)} />
            <Slider label="Output gate o" value={o} min={0} max={1} step={0.01} onChange={setO} format={(v) => fmt(v, 2)} />
            <Slider label="Candidate g (new value)" value={g} min={-1} max={1} step={0.01} onChange={setG} format={(v) => fmt(v, 2)} />
            <Slider label="Old memory c_{t−1}" value={cPrev} min={-2} max={2} step={0.05} onChange={setCPrev} format={(v) => fmt(v, 2)} />
            <Readouts cols={2}>
              <Readout label="c_t" value={fmt(c, 3)} color={C.blue} />
              <Readout label="h_t" value={fmt(h, 3)} color={C.orange} />
            </Readouts>
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => preset([1, 0, 0.8, g])}>
              Remember
            </Button>
            <Button size="sm" onClick={() => preset([0, 1, 0.8, 0.9])}>
              Overwrite
            </Button>
            <Button size="sm" onClick={() => preset([1, 1, 0.8, 0.6])}>
              Accumulate
            </Button>
            <Button size="sm" onClick={() => preset([0.9, 0.3, 0, g])}>
              Hide output
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narr}</Narration>
      <div className="mt-3 grid items-center gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg viewBox="0 0 560 290" className="block h-auto w-full" role="img" aria-label="Diagram of an LSTM cell showing the value of each gate">
            <rect x={60} y={30} width={440} height={225} rx={16} fill="#fafafa" stroke={C.grid} />
            {/* cell state highway */}
            <line x1={10} y1={60} x2={170} y2={60} stroke={C.blue} strokeWidth={flowWidth(cPrev)} strokeLinecap="round" />
            <line x1={170} y1={60} x2={300} y2={60} stroke={C.blue} strokeWidth={flowWidth(keep)} strokeLinecap="round" />
            <line x1={300} y1={60} x2={550} y2={60} stroke={C.blue} strokeWidth={flowWidth(c)} strokeLinecap="round" />
            {/* forget gate */}
            <line x1={170} y1={205} x2={170} y2={60} stroke={C.violet} strokeWidth={1 + 4 * f} />
            {/* input path: i * g */}
            <line x1={250} y1={205} x2={250} y2={135} stroke={C.green} strokeWidth={1 + 4 * i} />
            <line x1={330} y1={205} x2={330} y2={135} stroke={C.aqua} strokeWidth={flowWidth(g)} />
            <line x1={250} y1={135} x2={330} y2={135} stroke={C.text} strokeWidth={1.2} />
            <line x1={300} y1={135} x2={300} y2={60} stroke={C.green} strokeWidth={flowWidth(write)} />
            {/* output path */}
            <line x1={455} y1={60} x2={455} y2={110} stroke={C.blue} strokeWidth={flowWidth(c)} />
            <line x1={455} y1={135} x2={455} y2={170} stroke={C.orange} strokeWidth={flowWidth(tc)} />
            <line x1={410} y1={205} x2={410} y2={170} stroke={C.magenta} strokeWidth={1 + 4 * o} />
            <line x1={410} y1={170} x2={455} y2={170} stroke={C.text} strokeWidth={1.2} />
            <path d="M455,170 L455,232 L550,232" fill="none" stroke={C.orange} strokeWidth={flowWidth(h)} strokeLinecap="round" />
            {/* inputs bus */}
            <line x1={10} y1={232} x2={420} y2={232} stroke={C.faint} strokeWidth={2} />
            {[170, 250, 330, 410].map((x) => (
              <line key={x} x1={x} y1={232} x2={x} y2={218} stroke={C.faint} strokeWidth={2} />
            ))}
            {/* gate boxes */}
            {[
              { x: 170, t: "σ", v: f, c: C.violet, n: "f" },
              { x: 250, t: "σ", v: i, c: C.green, n: "i" },
              { x: 330, t: "tanh", v: g, c: C.aqua, n: "g" },
              { x: 410, t: "σ", v: o, c: C.magenta, n: "o" },
            ].map((b) => (
              <g key={b.n}>
                <rect x={b.x - 20} y={192} width={40} height={26} rx={6} fill={b.c} />
                <text x={b.x} y={209} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff">
                  {b.t}
                </text>
                {lab(b.x + 26, 186, `${b.n}=${fmt(b.v, 2)}`, b.c)}
              </g>
            ))}
            {/* pointwise ops */}
            {[
              { x: 170, y: 60, t: "×" },
              { x: 300, y: 60, t: "+" },
              { x: 300, y: 135, t: "×" },
              { x: 455, y: 170, t: "×" },
            ].map((p) => (
              <g key={`${p.x}-${p.y}`}>
                <circle cx={p.x} cy={p.y} r={11} fill="#fff" stroke={C.ink} strokeWidth={1.5} />
                <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.ink}>
                  {p.t}
                </text>
              </g>
            ))}
            <rect x={433} y={111} width={44} height={22} rx={6} fill={C.orange} />
            <text x={455} y={126} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
              tanh
            </text>
            {lab(28, 48, `c=${fmt(cPrev, 2)}`, C.blue)}
            {lab(235, 48, `${fmt(keep, 2)}`, C.blue)}
            {lab(520, 48, `c=${fmt(c, 2)}`, C.blue)}
            {lab(276, 112, `i·g=${fmt(write, 2)}`, C.green)}
            {lab(520, 222, `h=${fmt(h, 2)}`, C.orange)}
            {lab(40, 250, "[h_{t−1}, x_t]", C.muted)}
            {lab(100, 20, "cell state (memory)", C.blue)}
          </svg>
        </div>
        <div>
          <Plot x={[-0.5, 19.5]} y={[0, 1.05]} width={340} height={230} xLabel="steps after writing" yLabel="memory left" ariaLabel="Memory left after each step, f multiplied by itself">
            {(s) => (
              <>
                <HLine s={s} y={0.5} color={C.faint} dash="3 3" />
                {mem.map((m, t) => (
                  <rect
                    key={t}
                    x={s.x(t - 0.38)}
                    y={s.y(m)}
                    width={s.kx * 0.76}
                    height={Math.max(0, s.y(0) - s.y(m))}
                    rx={2}
                    fill={C.blue}
                    style={{ transition: "y 200ms, height 200ms" }}
                  />
                ))}
              </>
            )}
          </Plot>
          <p className="mt-1 text-center text-[12.5px] text-zinc-600">
            Store 1.0 at step 0 and write nothing more (i = 0). Half is gone after{" "}
            <span className="font-mono font-semibold text-zinc-900">{Number.isFinite(half) ? `${fmt(half, 1)} steps` : "∞"}</span> (ln 0.5 / ln f)
          </p>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Seq2seq: fixed context vector vs attention.
// ------------------------------------------------------------------

const SRC = ["je", "suis", "un", "étudiant"];
const TGT = ["I", "am", "a", "student", "<eos>"];
const ALIGN: Mat = [
  [0.86, 0.08, 0.03, 0.03],
  [0.1, 0.82, 0.05, 0.03],
  [0.03, 0.07, 0.8, 0.1],
  [0.02, 0.03, 0.15, 0.8],
  [0.1, 0.15, 0.15, 0.6],
];

export function Seq2SeqAttention() {
  const [mode, setMode] = useState<"fixed" | "attn">("fixed");
  const st = useStepper(TGT.length, { interval: 1300 });
  const t = st.i;
  const attn = mode === "attn";

  return (
    <Figure
      title="Translating: one note, or a look back at every word"
      caption={
        <>
          One RNN (the encoder) reads the French sentence; a second (the decoder) writes English, one word at a time. In the early design the decoder
          gets only the encoder&apos;s <strong>last</strong> note. With attention it mixes <strong>all</strong> the notes afresh at every step. Step
          through both. (The attention shares here are made up to look like a trained model&apos;s.)
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="What the decoder sees"
            value={mode}
            onChange={setMode}
            options={[
              { value: "fixed", label: "Fixed context vector" },
              { value: "attn", label: "Attention (Bahdanau 2015)" },
            ]}
          />
          <StepControls stepper={st} label={`Decoder step ${t + 1}: writing “${TGT[t]}”`} />
        </div>
      }
    >
      <Narration>
        {attn
          ? `Writing “${TGT[t]}”: the context is the mix c = Σⱼ αⱼhⱼ (add up each note hⱼ times its share αⱼ), with α = [${ALIGN[t].map((v) => fmt(v, 2)).join(", ")}]. The decoder looks mostly at “${
              SRC[ALIGN[t].indexOf(Math.max(...ALIGN[t]))]
            }”, however far back it is. No single note has to hold the whole sentence.`
          : `Writing “${TGT[t]}”: all the decoder gets from the French sentence is h₄, the encoder's last note. Every word, the order and the meaning must be squeezed into that one list of fixed size. Long sentences do not fit well.`}
      </Narration>
      <div className="mt-4 grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="space-y-5">
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Encoder states h₁…h₄</div>
            <div className="flex flex-wrap gap-2">
              {SRC.map((w, j) => {
                const wgt = attn ? ALIGN[t][j] : j === SRC.length - 1 ? 1 : 0;
                const bg = attn ? mix("#ffffff", C.orange, Math.min(1, wgt * 1.15)) : j === SRC.length - 1 ? C.blue : "#f4f4f5";
                return (
                  <div key={w} className="flex flex-col items-center gap-1">
                    <div
                      className="flex h-12 w-20 items-center justify-center rounded-lg font-mono text-[13px] font-semibold ring-1 ring-zinc-200 transition-colors duration-300"
                      style={{ background: bg, color: wgt > 0.5 ? "#fff" : C.ink }}
                    >
                      {attn ? `α=${fmt(wgt, 2)}` : j === SRC.length - 1 ? "context" : `h${"₁₂₃₄"[j]}`}
                    </div>
                    <TokenChip>{w}</TokenChip>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="text-center text-xl text-zinc-400">↓</div>
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Decoder output</div>
            <div className="flex flex-wrap gap-2">
              {TGT.map((w, k) => (
                <span key={w} className={k <= t ? "pi-pop" : "opacity-25"}>
                  <TokenChip active={k === t}>{w}</TokenChip>
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className={attn ? "" : "opacity-30"}>
          <div className="mb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Attention weights α</div>
          <Heatmap
            data={ALIGN.map((row, k) => (k <= t && attn ? row : row.map(() => 0)))}
            rowLabels={TGT}
            colLabels={SRC}
            cellSize={40}
            color={(v) => mix("#ffffff", C.orange, Math.min(1, v * 1.15))}
            format={(v) => (v === 0 ? "" : fmt(v, 2))}
            highlight={(k) => attn && k === t}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Sequential vs parallel: why attention replaced recurrence.
// ------------------------------------------------------------------

export function SequentialVsParallel() {
  const [n, setN] = useState(16);
  const [tick, setTick] = useState(0);
  const [running, setRunning] = useState(false);
  const done = tick >= n;
  useInterval(running && !done, 140, () => setTick(tick + 1));

  const d = 512;
  const rnnOps = n * d * d * 2; // W_hh h and W_xh x per step, roughly 2·d² each
  const attnOps = n * n * d * 2; // QK^T and A·V

  return (
    <Figure
      title="Race: one word at a time, or all at once"
      caption={
        <>
          Press <strong>Race</strong>. Each tick is one unit of time on a machine that can do many things at once. The RNN must finish word t before
          it starts word t + 1. A self-attention layer handles every word together. The price: it compares all n² pairs of words.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="Number of words n"
              value={n}
              min={4}
              max={48}
              step={1}
              onChange={(v) => {
                setN(v);
                setTick(0);
                setRunning(false);
              }}
            />
            <div className="flex items-end justify-end gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setTick(0);
                  setRunning(false);
                }}
              >
                Reset
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (done) setTick(0);
                  setRunning(true);
                }}
              >
                Race
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="RNN sequential steps" value={n} color={C.blue} sub="one after another, O(n)" />
            <Readout label="Attention sequential steps" value={1} color={C.orange} sub="all at once, O(1)" />
            <Readout label="RNN multiply-adds (d = 512)" value={`${fmt(rnnOps / 1e6, 1)}M`} sub="O(n·d²)" />
            <Readout label="Attention multiply-adds" value={`${fmt(attnOps / 1e6, 1)}M`} sub="O(n²·d)" />
          </Readouts>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1 flex justify-between text-[12px] font-medium text-zinc-600">
            <span>RNN</span>
            <span className="font-mono">{Math.min(tick, n)} / {n} words</span>
          </div>
          <div className="flex gap-[2px]">
            {Array.from({ length: n }, (_, k) => (
              <div key={k} className="h-7 flex-1 rounded-[3px] transition-colors duration-150" style={{ background: k < tick ? C.blue : "#e4e4e7" }} />
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-[12px] font-medium text-zinc-600">
            <span>Self-attention layer</span>
            <span className="font-mono">{tick >= 1 ? n : 0} / {n} words</span>
          </div>
          <div className="flex gap-[2px]">
            {Array.from({ length: n }, (_, k) => (
              <div key={k} className="h-7 flex-1 rounded-[3px] transition-colors duration-150" style={{ background: tick >= 1 ? C.orange : "#e4e4e7" }} />
            ))}
          </div>
        </div>
        <Narration>
          {tick === 0
            ? "Ready. Both models will read the same text."
            : tick < n
              ? `Tick ${tick}: attention finished everything on tick 1. The RNN has done ${tick} of ${n} steps, each one waiting for the note before it.`
              : `RNN done after ${n} ticks, attention after 1. Doing all words in one big matrix multiplication suits GPUs and made training on huge amounts of text practical. Total work is another matter: at n = ${n} attention needs ${fmt(attnOps / rnnOps, 2)}× the RNN's multiply-adds (that is n/d). It costs more only when n is larger than d.`}
        </Narration>
      </div>
    </Figure>
  );
}
