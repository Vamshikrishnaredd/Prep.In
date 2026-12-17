"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { Dot, Label, Plot, Polyline } from "@/components/viz/plot";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { mulberry32, newSeed } from "@/lib/rng";

/* ---------- shared helpers ---------- */

// Bytes of KV cache per token = 2 (K and V) x layers x kv heads x head dim x bytes per number.
function kvPerToken(layers: number, kvHeads: number, headDim: number, bytes: number) {
  return 2 * layers * kvHeads * headDim * bytes;
}
const KV_MHA_7B = kvPerToken(32, 32, 128, 2); // 524,288 bytes
const KV_GQA_7B = kvPerToken(32, 8, 128, 2); // 131,072 bytes

function fmtTime(sec: number) {
  if (sec < 1) {
    const ms = sec * 1000;
    return `${ms.toFixed(ms < 10 ? 2 : ms < 100 ? 1 : 0)} ms`;
  }
  return `${sec.toFixed(sec < 10 ? 2 : 1)} s`;
}
function fmtGB(bytes: number) {
  const g = bytes / 1e9;
  return `${g.toFixed(g < 10 ? 2 : 1)} GB`;
}

/* ---------- Figure 1: one request on a timeline ---------- */

export function RequestTimeline() {
  const [prompt, setPrompt] = useState(2000);
  const [out, setOut] = useState(300);
  const [params, setParams] = useState(7);
  const [wBytes, setWBytes] = useState(2);
  const [flops, setFlops] = useState(300);
  const [bw, setBw] = useState(2000);
  const [attn, setAttn] = useState<"mha" | "gqa">("mha");

  const m = useMemo(() => {
    const kv = attn === "mha" ? KV_MHA_7B : KV_GQA_7B;
    const W = params * 1e9 * wBytes;
    const bwB = bw * 1e9;
    const prefillCompute = (2 * params * 1e9 * prompt) / (flops * 1e12);
    const prefillMemory = W / bwB;
    const ttft = Math.max(prefillCompute, prefillMemory);
    const steps = out - 1;
    const decode = (steps * W) / bwB + (kv * (steps * prompt + (steps * (steps + 1)) / 2)) / bwB;
    const total = ttft + decode;
    const lastCtx = prompt + steps;
    const stepW = W / bwB;
    const stepKV = (kv * lastCtx) / bwB;
    const stepCompute = (2 * params * 1e9) / (flops * 1e12);
    return {
      kv,
      ttft,
      decode,
      total,
      tpot: steps > 0 ? decode / steps : 0,
      tps: out / total,
      stepW,
      stepKV,
      stepCompute,
      memBound: (stepW + stepKV) / stepCompute,
      prefillIsCompute: prefillCompute >= prefillMemory,
    };
  }, [prompt, out, params, wBytes, flops, bw, attn]);

  const pPre = (m.ttft / m.total) * 100;
  const stepTot = m.stepW + m.stepKV;
  const wPct = (m.stepW / stepTot) * 100;
  const kvPct = (m.stepKV / stepTot) * 100;
  const compPct = Math.min(100, (m.stepCompute / stepTot) * 100);

  return (
    <Figure
      title="Figure 1. One request, two phases"
      caption="First-order estimates: prefill ≈ 2 × params × prompt tokens ÷ FLOPs; each decode step ≈ (weight bytes + KV-cache bytes) ÷ memory bandwidth. Hardware numbers are assumptions you can change, not a specific product."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            <Slider label="Prompt tokens" value={prompt} onChange={setPrompt} min={100} max={32000} step={100} format={(v) => v.toLocaleString("en-US")} />
            <Slider label="Output tokens" value={out} onChange={setOut} min={10} max={2000} step={10} format={(v) => v.toLocaleString("en-US")} />
            <Slider label="Model size (B params)" value={params} onChange={setParams} min={1} max={70} step={1} format={(v) => `${v}B`} />
            <Slider label="Assumed compute (TFLOP/s)" value={flops} onChange={setFlops} min={50} max={1000} step={10} format={(v) => `${v}`} />
            <Slider label="Assumed memory bandwidth (GB/s)" value={bw} onChange={setBw} min={200} max={4000} step={100} format={(v) => `${v}`} />
          </ControlGrid>
          <div className="flex flex-wrap gap-4">
            <Segmented
              label="Weights"
              options={[
                { value: "2", label: "fp16" },
                { value: "1", label: "int8" },
                { value: "0.5", label: "int4" },
              ]}
              value={String(wBytes)}
              onChange={(v) => setWBytes(Number(v))}
            />
            <Segmented
              label="Attention"
              options={[
                { value: "mha", label: "Multi-head" },
                { value: "gqa", label: "Grouped-query" },
              ]}
              value={attn}
              onChange={(v) => setAttn(v as "mha" | "gqa")}
            />
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1 text-xs text-[var(--muted,#64748b)]">Timeline of the whole request (bar widths are to scale)</div>
          <div className="flex h-9 w-full overflow-hidden rounded-md border border-black/10">
            <div
              className="flex items-center justify-center overflow-hidden text-[11px] font-semibold text-white"
              style={{ width: `${Math.max(pPre, 1).toFixed(2)}%`, backgroundColor: C.blue }}
              title="Prefill"
            >
              {pPre > 8 ? "prefill" : ""}
            </div>
            <div
              className="flex flex-1 items-center justify-center text-[11px] font-semibold text-white"
              style={{ backgroundColor: C.orange }}
              title="Decode"
            >
              decode: {out - 1} steps, one token each
            </div>
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-[var(--muted,#64748b)]">
            <span>0</span>
            <span>first token at {fmtTime(m.ttft)}</span>
            <span>{fmtTime(m.total)}</span>
          </div>
        </div>

        <div>
          <div className="mb-1 text-xs text-[var(--muted,#64748b)]">
            The last decode step, zoomed in: time spent reading memory vs time the arithmetic needs
          </div>
          <div className="flex h-7 w-full overflow-hidden rounded-md border border-black/10">
            <div style={{ width: `${wPct.toFixed(2)}%`, backgroundColor: C.violet }} title="Read weights" />
            <div style={{ width: `${kvPct.toFixed(2)}%`, backgroundColor: C.aqua }} title="Read KV cache" />
          </div>
          <div className="mt-1 h-3 w-full">
            <div className="h-3 rounded-sm" style={{ width: `${Math.max(compPct, 0.5).toFixed(2)}%`, backgroundColor: C.red }} title="Compute time" />
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
            <span><span className="inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: C.violet }} /> read weights {fmtTime(m.stepW)}</span>
            <span><span className="inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: C.aqua }} /> read KV cache {fmtTime(m.stepKV)}</span>
            <span><span className="inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: C.red }} /> arithmetic {fmtTime(m.stepCompute)}</span>
          </div>
        </div>

        <Readouts cols={3}>
          <Readout label="TTFT (time to first token)" value={fmtTime(m.ttft)} color={C.blue} sub={m.prefillIsCompute ? "prefill is compute-bound" : "tiny prompt: weight read dominates"} />
          <Readout label="TPOT (time per output token)" value={fmtTime(m.tpot)} color={C.orange} sub="average over decode" />
          <Readout label="Decode time" value={fmtTime(m.decode)} />
          <Readout label="Total latency" value={fmtTime(m.total)} />
          <Readout label="Tokens per second" value={m.tps.toFixed(1)} sub="output tokens ÷ total" />
          <Readout label="Memory time ÷ compute time" value={`${m.memBound.toFixed(0)}×`} color={C.red} sub="per decode step, batch 1" />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ---------- Figure 2: KV cache calculator ---------- */

type AttnKind = "mha" | "gqa" | "mqa";
const KV_HEADS: Record<AttnKind, number> = { mha: 32, gqa: 8, mqa: 1 };

export function KvCalculator() {
  const [layers, setLayers] = useState(32);
  const [attn, setAttn] = useState<AttnKind>("mha");
  const [headDim, setHeadDim] = useState(128);
  const [ctx, setCtx] = useState(4096);
  const [batch, setBatch] = useState(8);
  const [bytes, setBytes] = useState(2);
  const [params, setParams] = useState(7);
  const [gpu, setGpu] = useState(80);

  const r = useMemo(() => {
    const heads = KV_HEADS[attn];
    const perToken = kvPerToken(layers, heads, headDim, bytes);
    const perSeq = perToken * ctx;
    const total = perSeq * batch;
    const weights = params * 1e9 * 2;
    const free = Math.max(0, gpu * 1e9 - weights);
    const fit = Math.floor(free / perSeq);
    return { heads, perToken, perSeq, total, weights, free, fit };
  }, [layers, attn, headDim, ctx, batch, bytes, params, gpu]);

  const gpuB = gpu * 1e9;
  const wPct = Math.min(100, (r.weights / gpuB) * 100);
  const kvPct = Math.min(100 - wPct, (r.total / gpuB) * 100);
  const over = r.weights + r.total > gpuB;

  function preset(p: "mha" | "gqa" | "trap") {
    setLayers(32);
    setHeadDim(128);
    setBytes(2);
    setParams(7);
    setGpu(80);
    if (p === "mha") {
      setAttn("mha");
      setCtx(4096);
      setBatch(8);
    } else if (p === "gqa") {
      setAttn("gqa");
      setCtx(4096);
      setBatch(8);
    } else {
      setAttn("mha");
      setCtx(32768);
      setBatch(8);
    }
  }

  return (
    <Figure
      title="Figure 2. KV-cache calculator"
      caption="KV bytes = 2 × layers × KV heads × head dim × context × batch × bytes per number. The 2 is for keys and values. The GPU size is an assumption; weights are counted at 2 bytes per parameter (fp16)."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => preset("mha")}>7B-class, multi-head</Button>
            <Button variant="secondary" size="sm" onClick={() => preset("gqa")}>Same, grouped-query</Button>
            <Button variant="secondary" size="sm" onClick={() => preset("trap")}>Long context, batch 8</Button>
          </div>
          <Segmented
            label="Attention (32 query heads)"
            options={[
              { value: "mha", label: "Multi-head: 32 KV heads" },
              { value: "gqa", label: "Grouped-query: 8" },
              { value: "mqa", label: "Multi-query: 1" },
            ]}
            value={attn}
            onChange={(v) => setAttn(v as AttnKind)}
          />
          <ControlGrid cols={3}>
            <Slider label="Layers" value={layers} onChange={setLayers} min={8} max={80} step={1} />
            <Slider label="Head dimension" value={headDim} onChange={setHeadDim} min={64} max={256} step={64} />
            <Slider label="Context length (tokens)" value={ctx} onChange={setCtx} min={512} max={131072} step={512} format={(v) => v.toLocaleString("en-US")} />
            <Slider label="Batch (concurrent sequences)" value={batch} onChange={setBatch} min={1} max={64} step={1} />
            <Slider label="Model size (B params)" value={params} onChange={setParams} min={1} max={70} step={1} format={(v) => `${v}B`} />
            <Slider label="Assumed GPU memory (GB)" value={gpu} onChange={setGpu} min={24} max={192} step={8} />
          </ControlGrid>
          <Segmented
            label="Bytes per cached number"
            options={[
              { value: "2", label: "fp16 (2)" },
              { value: "1", label: "int8 (1)" },
              { value: "0.5", label: "int4 (0.5)" },
            ]}
            value={String(bytes)}
            onChange={(v) => setBytes(Number(v))}
          />
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1 text-xs text-[var(--muted,#64748b)]">The GPU memory box ({gpu} GB)</div>
          <div className="flex h-9 w-full overflow-hidden rounded-md border border-black/20">
            <div
              className="flex items-center justify-center overflow-hidden text-[11px] font-semibold text-white"
              style={{ width: `${wPct.toFixed(2)}%`, backgroundColor: C.violet }}
              title="Weights"
            >
              {wPct > 12 ? "weights" : ""}
            </div>
            <div
              className="flex items-center justify-center overflow-hidden text-[11px] font-semibold text-white"
              style={{ width: `${kvPct.toFixed(2)}%`, backgroundColor: over ? C.red : C.aqua }}
              title="KV cache"
            >
              {kvPct > 12 ? "KV cache" : ""}
            </div>
          </div>
          {over && <div className="mt-1 text-xs font-semibold" style={{ color: C.red }}>Does not fit: weights + KV cache are bigger than the GPU.</div>}
        </div>
        <Readouts cols={3}>
          <Readout label="KV per token" value={`${(r.perToken / 1e6).toFixed(3)} MB`} sub={`${r.heads} KV heads`} />
          <Readout label="KV per sequence" value={fmtGB(r.perSeq)} sub={`${ctx.toLocaleString("en-US")} tokens`} color={C.aqua} />
          <Readout label={`KV for batch ${batch}`} value={fmtGB(r.total)} color={over ? C.red : C.aqua} />
          <Readout label="Weights (fp16)" value={fmtGB(r.weights)} color={C.violet} />
          <Readout label="KV ÷ weights" value={`${(r.total / r.weights).toFixed(2)}×`} sub={r.total > r.weights ? "cache is bigger than the model" : "cache is smaller"} />
          <Readout label="Sequences that fit" value={`${r.fit}`} sub="in the memory left after weights" color={C.green} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ---------- Figure 3: static vs continuous batching ---------- */

const WORKLOADS: Record<string, number[]> = {
  mixed: [3, 9, 4, 12, 5, 7],
  equal: [6, 6, 6, 6, 6, 6],
  oneLong: [2, 2, 2, 20, 2, 2],
};
const REQ_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green];
const REQ_NAMES = ["A", "B", "C", "D", "E", "F"];

type Trace = { grid: number[][]; finish: number[]; total: number };

function runStatic(L: number[], slots: number): Trace {
  const grid: number[][] = Array.from({ length: slots }, () => []);
  const finish: number[] = Array(L.length).fill(0);
  let t = 0;
  for (let g = 0; g < L.length; g += slots) {
    const group = L.slice(g, g + slots);
    const longest = Math.max(...group);
    for (let s = 0; s < slots; s++) {
      for (let j = 0; j < longest; j++) grid[s].push(s < group.length && j < group[s] ? g + s : -1);
    }
    group.forEach((_, idx) => {
      finish[g + idx] = t + longest;
    });
    t += longest;
  }
  return { grid, finish, total: t };
}

function runContinuous(L: number[], slots: number): Trace {
  const grid: number[][] = Array.from({ length: slots }, () => []);
  const finish: number[] = Array(L.length).fill(0);
  const cur: number[] = Array(slots).fill(-1);
  const rem: number[] = Array(slots).fill(0);
  let next = 0;
  let t = 0;
  while (next < L.length || cur.some((c) => c >= 0)) {
    for (let s = 0; s < slots; s++) {
      if (cur[s] < 0 && next < L.length) {
        cur[s] = next;
        rem[s] = L[next];
        next++;
      }
    }
    for (let s = 0; s < slots; s++) grid[s].push(cur[s]);
    t++;
    for (let s = 0; s < slots; s++) {
      if (cur[s] >= 0) {
        rem[s]--;
        if (rem[s] === 0) {
          finish[cur[s]] = t;
          cur[s] = -1;
        }
      }
    }
  }
  return { grid, finish, total: t };
}

function stats(tr: Trace, slots: number, tokens: number) {
  const avg = tr.finish.reduce((a, b) => a + b, 0) / tr.finish.length;
  return { avg, util: tokens / (slots * tr.total), total: tr.total };
}

function SlotGrid({ tr, upTo, slots, T }: { tr: Trace; upTo: number; slots: number; T: number }) {
  return (
    <div className="space-y-[2px]">
      {Array.from({ length: slots }, (_, s) => (
        <div key={s} className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${T}, minmax(0, 1fr))` }}>
          {Array.from({ length: T }, (_, t) => {
            const shown = t <= upTo && t < tr.total;
            const id = shown ? tr.grid[s][t] : -2;
            const bg = id >= 0 ? REQ_COLORS[id % REQ_COLORS.length] : id === -1 ? "#e2e8f0" : "transparent";
            return (
              <div
                key={t}
                className="flex h-6 items-center justify-center rounded-[3px] text-[9px] font-bold text-white"
                style={{ backgroundColor: bg, border: id === -2 ? "1px dashed rgba(100,116,139,0.25)" : "none" }}
              >
                {id >= 0 && T <= 16 ? REQ_NAMES[id] : ""}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function BatchingSim() {
  const [work, setWork] = useState("mixed");
  const [slots, setSlots] = useState(3);
  const L = WORKLOADS[work];
  const tokens = L.reduce((a, b) => a + b, 0);
  const stat = useMemo(() => runStatic(L, slots), [L, slots]);
  const cont = useMemo(() => runContinuous(L, slots), [L, slots]);
  const T = Math.max(stat.total, cont.total);
  const st = useStepper(T, { interval: 450 });
  const sS = stats(stat, slots, tokens);
  const sC = stats(cont, slots, tokens);

  return (
    <Figure
      title="Figure 3. Static vs continuous batching"
      caption="Each column is one decode step; each row is a slot (one sequence in the GPU's batch). Colours are requests, grey cells are idle slots. All six requests arrive at step 0; latency is the step at which a request finishes. Toy numbers: one step = one new token for every active slot."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-4">
            <Segmented
              label="Output lengths of the 6 requests"
              options={[
                { value: "mixed", label: "Mixed" },
                { value: "equal", label: "All equal" },
                { value: "oneLong", label: "One long" },
              ]}
              value={work}
              onChange={(v) => {
                setWork(v);
                st.reset();
              }}
            />
            <Segmented
              label="Slots (batch size)"
              options={[
                { value: "2", label: "2" },
                { value: "3", label: "3" },
                { value: "4", label: "4" },
              ]}
              value={String(slots)}
              onChange={(v) => {
                setSlots(Number(v));
                st.reset();
              }}
            />
          </div>
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
          {L.map((len, i) => (
            <span key={i}>
              <span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ backgroundColor: REQ_COLORS[i % REQ_COLORS.length] }} />{" "}
              {REQ_NAMES[i]}: {len} tokens
            </span>
          ))}
        </div>
        <div>
          <div className="mb-1 text-sm font-semibold">Static batching: the batch waits for its longest request</div>
          <SlotGrid tr={stat} upTo={st.i} slots={slots} T={T} />
        </div>
        <div>
          <div className="mb-1 text-sm font-semibold">Continuous batching: a finished slot is refilled at once</div>
          <SlotGrid tr={cont} upTo={st.i} slots={slots} T={T} />
        </div>
        <Readouts cols={4}>
          <Readout label="Static: total steps" value={`${sS.total}`} color={C.red} />
          <Readout label="Static: slot use" value={`${(sS.util * 100).toFixed(0)}%`} sub={`avg latency ${sS.avg.toFixed(1)} steps`} color={C.red} />
          <Readout label="Continuous: total steps" value={`${sC.total}`} color={C.green} />
          <Readout label="Continuous: slot use" value={`${(sC.util * 100).toFixed(0)}%`} sub={`avg latency ${sC.avg.toFixed(1)} steps`} color={C.green} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ---------- Figure 4: speculative decoding ---------- */

function expectedTokens(alpha: number, k: number) {
  if (alpha >= 0.9999) return k + 1;
  return (1 - Math.pow(alpha, k + 1)) / (1 - alpha);
}
function specSpeedup(alpha: number, k: number, c: number) {
  return expectedTokens(alpha, k) / (1 + k * c);
}

function simRounds(alpha: number, k: number, seed: number, n: number) {
  const rng = mulberry32(seed);
  const rounds: number[] = [];
  for (let i = 0; i < n; i++) {
    let a = 0;
    while (a < k && rng() < alpha) a++;
    rounds.push(a);
  }
  return rounds;
}

export function SpeculativeLab() {
  const [alpha, setAlpha] = useState(0.8);
  const [k, setK] = useState(4);
  const [c, setC] = useState(0.05);
  const [seed, setSeed] = useState(11);

  const e = expectedTokens(alpha, k);
  const cost = 1 + k * c;
  const speed = e / cost;
  const rounds = useMemo(() => simRounds(alpha, k, seed, 12), [alpha, k, seed]);
  const simAvg = rounds.reduce((a, b) => a + b + 1, 0) / rounds.length;
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let kk = 1; kk <= 12; kk++) pts.push([kk, specSpeedup(alpha, kk, c)]);
    return pts;
  }, [alpha, c]);
  const ymax = Math.max(2, ...curve.map((p) => p[1])) * 1.1;

  return (
    <Figure
      title="Figure 4. Speculative decoding"
      caption="Simple model: the draft model costs c of a big-model step per token, checking k tokens costs about one big-model step (decode is memory-bound, so a few extra tokens are almost free), and each draft token is accepted with probability α independently. Time per round = 1 + k·c; tokens per round = (1 − α^(k+1)) ÷ (1 − α)."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Acceptance probability α" value={alpha} onChange={setAlpha} min={0.1} max={0.99} step={0.01} format={(v) => v.toFixed(2)} />
          <Slider label="Draft length k" value={k} onChange={setK} min={1} max={12} step={1} />
          <Slider label="Draft cost c (fraction of a big step)" value={c} onChange={setC} min={0} max={0.3} step={0.01} format={(v) => v.toFixed(2)} />
        </ControlGrid>
      }
    >
      <div className="space-y-4">
        <Readouts cols={4}>
          <Readout label="Tokens per big-model pass" value={e.toFixed(2)} color={C.blue} sub="formula" />
          <Readout label="Cost of one round" value={`${cost.toFixed(2)}×`} sub="big steps (draft + check)" />
          <Readout label="Speedup" value={`${speed.toFixed(2)}×`} color={speed >= 1 ? C.green : C.red} sub="vs. plain decoding" />
          <Readout label="Simulated average" value={simAvg.toFixed(2)} sub="12 random rounds below" />
        </Readouts>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="text-sm font-semibold">12 random rounds (green = draft token kept, blue = the big model&apos;s own token)</div>
            <Button variant="secondary" size="sm" onClick={() => setSeed(newSeed())}>Draw again</Button>
          </div>
          <div className="space-y-[3px]">
            {rounds.map((a, i) => (
              <div key={i} className="flex items-center gap-[2px]">
                <span className="w-5 text-[10px] text-[var(--muted,#64748b)]">{i + 1}</span>
                {Array.from({ length: a }, (_, j) => (
                  <span key={j} className="h-4 w-4 rounded-[3px]" style={{ backgroundColor: C.green }} />
                ))}
                <span className="h-4 w-4 rounded-[3px]" style={{ backgroundColor: C.blue }} />
                {a < k && (
                  <span className="ml-1 text-[10px] text-[var(--muted,#64748b)]">draft token {a + 1} rejected</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 text-sm font-semibold">Speedup as the draft gets longer (your α and c)</div>
          <Plot x={[0, 13]} y={[0, ymax]} ariaLabel="Speculative decoding speedup against draft length k" xLabel="draft length k" yLabel="speedup" height={230} grid>
            {(s) => (
              <>
                <Polyline s={s} points={[[0, 1], [13, 1]]} color={C.faint} />
                <Polyline s={s} points={curve} color={C.blue} />
                <Dot s={s} x={k} y={speed} r={5} color={C.orange} />
                <Label s={s} x={0.4} y={1} dy={-6} color={C.muted}>no speedup (1×)</Label>
              </>
            )}
          </Plot>
        </div>
      </div>
    </Figure>
  );
}

/* ---------- Figure 5: throughput and cost ---------- */

const HW_FLOPS = 300e12;
const HW_BW = 2000e9;
const HW_GPU = 80e9;
const PARAMS = 7e9;
const CTX = 2000;

function servingPoint(B: number, wBytes: number, kvTok: number) {
  const W = PARAMS * wBytes;
  const mem = (W + B * kvTok * CTX) / HW_BW;
  const comp = (B * 2 * PARAMS) / HW_FLOPS;
  const step = Math.max(mem, comp);
  return { mem, comp, step, tps: B / step, maxB: Math.floor((HW_GPU - W) / (kvTok * CTX)) };
}

export function CostLab() {
  const [dollars, setDollars] = useState(2);
  const [batch, setBatch] = useState(1);
  const [wBytes, setWBytes] = useState(2);
  const [attn, setAttn] = useState<"mha" | "gqa">("gqa");
  const kvTok = attn === "mha" ? KV_MHA_7B : KV_GQA_7B;

  const p = servingPoint(batch, wBytes, kvTok);
  const fits = batch <= p.maxB;
  const perMillion = (dollars / (p.tps * 3600)) * 1e6;
  const base = servingPoint(1, wBytes, kvTok);

  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    const lim = Math.min(256, servingPoint(1, wBytes, kvTok).maxB);
    for (let b = 1; b <= lim; b++) {
      const q = servingPoint(b, wBytes, kvTok);
      pts.push([b, (dollars / (q.tps * 3600)) * 1e6]);
    }
    return pts;
  }, [wBytes, kvTok, dollars]);
  const ymax = curve.length ? curve[0][1] * 1.05 : 1;

  return (
    <Figure
      title="Figure 5. From batch size to dollars"
      caption="Assumed hardware: 300 TFLOP/s, 2,000 GB/s, 80 GB, a 7B model, 2,000 tokens of context per request. Step time = the larger of memory time and compute time. Cost per 1M output tokens = ($ per hour) ÷ (tokens per hour) × 1,000,000. The $/hour is your guess, not a real price."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Batch size (requests decoded together)" value={batch} onChange={setBatch} min={1} max={256} step={1} />
            <Slider label="Assumed GPU price ($ per hour)" value={dollars} onChange={setDollars} min={0.5} max={10} step={0.5} format={(v) => `$${v.toFixed(1)}`} />
          </ControlGrid>
          <div className="flex flex-wrap gap-4">
            <Segmented
              label="Weights"
              options={[
                { value: "2", label: "fp16" },
                { value: "1", label: "int8" },
                { value: "0.5", label: "int4" },
              ]}
              value={String(wBytes)}
              onChange={(v) => setWBytes(Number(v))}
            />
            <Segmented
              label="Attention"
              options={[
                { value: "mha", label: "Multi-head" },
                { value: "gqa", label: "Grouped-query" },
              ]}
              value={attn}
              onChange={(v) => setAttn(v as "mha" | "gqa")}
            />
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <Readouts cols={3}>
          <Readout label="Step time" value={fmtTime(p.step)} sub={p.comp > p.mem ? "compute-bound" : "memory-bound"} color={p.comp > p.mem ? C.red : C.violet} />
          <Readout label="Per request" value={`${(1 / p.step).toFixed(0)} tok/s`} sub={`batch 1: ${(1 / base.step).toFixed(0)} tok/s`} />
          <Readout label="Whole GPU" value={`${p.tps.toFixed(0)} tok/s`} color={C.blue} />
          <Readout label="Cost per 1M output tokens" value={fits ? `$${perMillion.toFixed(2)}` : "does not fit"} color={fits ? C.green : C.red} />
          <Readout label="Max batch that fits" value={`${p.maxB}`} sub="weights + KV in 80 GB" />
          <Readout label="Per-request slowdown" value={`${(p.step / base.step).toFixed(2)}×`} sub="vs. batch 1" />
        </Readouts>
        <div>
          <div className="mb-1 text-sm font-semibold">Cost per 1M output tokens as batch grows</div>
          <Plot x={[0, 260]} y={[0, ymax]} ariaLabel="Cost per million output tokens against batch size" xLabel="batch size" yLabel="$ per 1M tokens" height={230} grid formatY={(v) => `$${v.toFixed(1)}`}>
            {(s) => (
              <>
                <Polyline s={s} points={curve} color={C.blue} />
                {fits && <Dot s={s} x={batch} y={perMillion} r={5} color={C.orange} />}
              </>
            )}
          </Plot>
          <div className="mt-1 text-[11px] text-[var(--muted,#64748b)]">The curve stops where the KV cache no longer fits in GPU memory.</div>
        </div>
      </div>
    </Figure>
  );
}
