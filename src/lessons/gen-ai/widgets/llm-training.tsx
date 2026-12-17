"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Dot, FnPath, Plot } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";

/* ------------------------------------------------------------------ */
/* Figure 1: next-token prediction loss                                */
/* ------------------------------------------------------------------ */

const VOCAB = [
  "the", "cat", "sat", "on", "mat", "dog", "ran", "a", "in", "mouse",
  "rug", "sofa", "and", "is", "was", "big", "small", "up", "down", "red",
];
const SENT = ["the", "cat", "sat", "on", "the", "mat"];
// Toy "fully trained" scores (logits). Tokens not listed score 0.
const LOGITS: Record<string, number>[] = [
  { cat: 3, dog: 2.8, mouse: 2, mat: 1.5, rug: 1 },
  { sat: 3.5, ran: 3, is: 2.5, was: 2.5, and: 1.5 },
  { on: 4, in: 3, down: 2, up: 1.5, and: 1 },
  { the: 4.5, a: 3.5, mat: 0.5, rug: 0.5 },
  { mat: 3.5, rug: 3, sofa: 2.5, dog: 1, cat: 1 },
];

function dist(pos: number, progress: number): number[] {
  const scale = progress * 1.5;
  const z = VOCAB.map((w) => scale * (LOGITS[pos][w] ?? 0));
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

export function NextTokenLossFigure() {
  const [pos, setPos] = useState(0);
  const [progress, setProgress] = useState(0);

  const rows = useMemo(() => {
    return [0, 1, 2, 3, 4].map((j) => {
      const p = dist(j, progress);
      const target = VOCAB.indexOf(SENT[j + 1]);
      return { p, target, pc: p[target], nll: -Math.log(p[target]) };
    });
  }, [progress]);

  const avg = rows.reduce((a, r) => a + r.nll, 0) / rows.length;
  const cur = rows[pos];
  const logV = Math.log(VOCAB.length);

  const order = VOCAB.map((_, i) => i).sort((a, b) => cur.p[b] - cur.p[a] || a - b);
  const shown = order.slice(0, 5);
  if (!shown.includes(cur.target)) shown.push(cur.target);

  return (
    <Figure
      title="Figure 1. Next-token loss on one sentence"
      caption={`Toy model with a ${VOCAB.length}-word vocabulary. At progress 0 it knows nothing, so every word gets 1/${VOCAB.length} and the loss is ln ${VOCAB.length} = ${logV.toFixed(2)}. Training pushes probability onto the words that really come next.`}
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Position (what comes next?)"
            options={[0, 1, 2, 3, 4].map((j) => ({ value: String(j), label: `${j + 1}` }))}
            value={String(pos)}
            onChange={(v) => setPos(Number(v))}
          />
          <Slider
            label="Training progress"
            value={progress}
            onChange={setProgress}
            min={0}
            max={1}
            step={0.01}
            format={(v) => `${Math.round(v * 100)}%`}
          />
        </ControlGrid>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-sm">
        <span className="text-xs text-zinc-500">Context:</span>
        {SENT.slice(0, pos + 1).map((w, i) => (
          <span key={`${w}-${i}`} className="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono">
            {w}
          </span>
        ))}
        <span className="font-mono text-zinc-500">→</span>
        <span className="rounded-md px-2 py-0.5 font-mono" style={{ backgroundColor: "#e6f4ea", border: `1px solid ${C.green}` }}>
          {SENT[pos + 1]}
        </span>
        <span className="text-xs text-zinc-500">(the real next word)</span>
      </div>

      <div className="mb-3 space-y-1">
        {shown.map((i) => {
          const isT = i === cur.target;
          return (
            <div key={VOCAB[i]} className="flex items-center gap-2 text-xs">
              <span className="w-12 shrink-0 text-right font-mono" style={{ color: isT ? C.green : C.text, fontWeight: isT ? 700 : 400 }}>
                {VOCAB[i]}
              </span>
              <div className="h-4 flex-1 rounded-sm bg-zinc-100">
                <div
                  className="h-4 rounded-sm"
                  style={{ width: `${(cur.p[i] * 100).toFixed(2)}%`, backgroundColor: isT ? C.green : C.blue }}
                />
              </div>
              <span className="w-12 shrink-0 font-mono tabular-nums">{cur.p[i].toFixed(3)}</span>
            </div>
          );
        })}
        <div className="pl-14 text-[11px] text-zinc-500">Showing the top words and the correct one. All {VOCAB.length} probabilities sum to 1.</div>
      </div>

      <Readouts cols={4}>
        <Readout label="p(correct word)" value={cur.pc.toFixed(3)} color={C.green} />
        <Readout label="loss here = −ln p" value={cur.nll.toFixed(3)} color={C.red} />
        <Readout label="average loss (5 positions)" value={avg.toFixed(3)} color={C.blue} />
        <Readout label="ln V (pure guessing)" value={logV.toFixed(3)} />
      </Readouts>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-zinc-500">
              <th className="py-1 pr-2">#</th>
              <th className="pr-2">Predict</th>
              <th className="pr-2">p(correct)</th>
              <th>−ln p</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, j) => (
              <tr
                key={j}
                onClick={() => setPos(j)}
                className="cursor-pointer border-t border-zinc-100"
                style={{ backgroundColor: j === pos ? "#eef4fd" : undefined }}
              >
                <td className="py-1 pr-2">{j + 1}</td>
                <td className="pr-2 font-mono">{`"${SENT.slice(0, j + 1).join(" ")}" → ${SENT[j + 1]}`}</td>
                <td className="pr-2 font-mono tabular-nums">{r.pc.toFixed(3)}</td>
                <td className="font-mono tabular-nums">{r.nll.toFixed(3)}</td>
              </tr>
            ))}
            <tr className="border-t border-zinc-300 font-semibold">
              <td className="py-1 pr-2" colSpan={3}>Average = the training loss</td>
              <td className="font-mono tabular-nums">{avg.toFixed(3)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: SFT loss masking                                          */
/* ------------------------------------------------------------------ */

type Tok = { t: string; role: "prompt" | "response"; p: number };
// p = probability the toy model gives to this token given everything before it.
const CHAT: Tok[] = [
  { t: "<user>", role: "prompt", p: 0.3 },
  { t: "What", role: "prompt", p: 0.04 },
  { t: "is", role: "prompt", p: 0.2 },
  { t: "the", role: "prompt", p: 0.15 },
  { t: "capital", role: "prompt", p: 0.02 },
  { t: "of", role: "prompt", p: 0.6 },
  { t: "France", role: "prompt", p: 0.03 },
  { t: "?", role: "prompt", p: 0.25 },
  { t: "<assistant>", role: "prompt", p: 0.5 },
  { t: "The", role: "response", p: 0.35 },
  { t: "capital", role: "response", p: 0.25 },
  { t: "is", role: "response", p: 0.8 },
  { t: "Paris", role: "response", p: 0.9 },
  { t: ".", role: "response", p: 0.85 },
  { t: "<end>", role: "response", p: 0.9 },
];

export function SftMaskFigure() {
  const [onPrompt, setOnPrompt] = useState(false);

  const counted = CHAT.map((k) => onPrompt || k.role === "response");
  const losses = CHAT.map((k) => -Math.log(k.p));
  const n = counted.filter(Boolean).length;
  const total = losses.reduce((a, l, i) => a + (counted[i] ? l : 0), 0);
  const mean = total / n;
  const respOnly = CHAT.reduce((a, k, i) => a + (k.role === "response" ? losses[i] : 0), 0) / CHAT.filter((k) => k.role === "response").length;

  return (
    <Figure
      title="Figure 2. Which tokens count in supervised fine-tuning?"
      caption="Each chip shows the toy model's loss −ln p for that token. Greyed chips are masked: they are fed in as context, but their loss is not counted and no gradient flows from them."
      controls={<Toggle label="Count loss on prompt tokens too" checked={onPrompt} onChange={setOnPrompt} />}
    >
      <div className="mb-2 text-xs text-zinc-500">Training example: one instruction and its good answer, as one token sequence.</div>
      <div className="flex flex-wrap gap-1.5">
        {CHAT.map((k, i) => {
          const on = counted[i];
          const isResp = k.role === "response";
          return (
            <div
              key={`${k.t}-${i}`}
              className="rounded-md px-2 py-1 text-center"
              style={{
                border: `1px solid ${on ? (isResp ? C.green : C.orange) : C.grid}`,
                backgroundColor: on ? (isResp ? "#e6f4ea" : "#fdeee6") : "#f4f4f5",
                opacity: on ? 1 : 0.55,
              }}
            >
              <div className="font-mono text-sm">{k.t}</div>
              <div className="font-mono text-[11px] tabular-nums" style={{ color: on ? C.ink : C.faint }}>
                {on ? losses[i].toFixed(2) : "masked"}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-zinc-500">
        <span><span style={{ color: C.orange }}>■</span> prompt token (instruction)</span>
        <span><span style={{ color: C.green }}>■</span> response token (the behaviour we want)</span>
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="tokens counted" value={`${n} of ${CHAT.length}`} />
          <Readout label="sum of loss" value={total.toFixed(2)} />
          <Readout label="mean loss" value={mean.toFixed(3)} color={C.blue} />
          <Readout label="response-only mean" value={respOnly.toFixed(3)} color={C.green} />
        </Readouts>
      </div>
      <p className="mt-2 text-xs text-zinc-600">
        {onPrompt
          ? "Now the model is also rewarded for predicting the user's own words. Those tokens have high loss (we never sampled them from the assistant), so they dominate the average and spend the model's effort on imitating questions."
          : "Only the answer is graded. The prompt is just context, so all the learning signal goes to 'given this instruction, produce this reply'."}
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: Bradley-Terry reward-model loss                           */
/* ------------------------------------------------------------------ */

const sig = (x: number) => 1 / (1 + Math.exp(-x));

export function PreferenceLossFigure() {
  const [d, setD] = useState(0);
  const [winner, setWinner] = useState<"A" | "B">("A");

  const pA = sig(d);
  const pChosen = winner === "A" ? pA : 1 - pA;
  const loss = -Math.log(pChosen);
  const agrees = winner === "A" ? d > 0 : d < 0;
  const lossFn = (x: number) => (winner === "A" ? Math.log(1 + Math.exp(-x)) : Math.log(1 + Math.exp(x)));

  return (
    <Figure
      title="Figure 3. Training a reward model from comparisons"
      caption="A human compared two answers and picked one. The reward model gives each answer a score r. It is trained so that the picked answer gets the higher score; the loss is large when it ranks the pair the wrong way round."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Score gap r_A − r_B" value={d} onChange={setD} min={-6} max={6} step={0.1} format={(v) => v.toFixed(1)} />
          <Segmented
            label="The human picked"
            options={[{ value: "A", label: "Answer A" }, { value: "B", label: "Answer B" }]}
            value={winner}
            onChange={(v) => setWinner(v as "A" | "B")}
          />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="P(A preferred) = σ(gap)" value={pA.toFixed(3)} color={C.blue} />
        <Readout label="P(B preferred)" value={(1 - pA).toFixed(3)} color={C.orange} />
        <Readout label={`P(human's pick = ${winner})`} value={pChosen.toFixed(3)} />
        <Readout label="loss = −ln P" value={loss.toFixed(3)} color={C.red} sub={agrees ? "model agrees" : d === 0 ? "a coin flip" : "model disagrees"} />
      </Readouts>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-xs font-semibold text-zinc-600">Probability that A is preferred</div>
          <Plot x={[-6, 6]} y={[0, 1]} height={220} ariaLabel="Sigmoid of the score gap" xLabel="r_A − r_B" yLabel="P(A preferred)" grid>
            {(s) => (
              <>
                <FnPath s={s} f={sig} color={C.blue} width={2.5} />
                <Dot s={s} x={d} y={pA} r={6} color={C.blue} />
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold text-zinc-600">{`Loss when the human picked ${winner}`}</div>
          <Plot x={[-6, 6]} y={[0, 6.5]} height={220} ariaLabel="Preference loss against the score gap" xLabel="r_A − r_B" yLabel="loss" grid>
            {(s) => (
              <>
                <FnPath s={s} f={lossFn} color={C.red} width={2.5} />
                <Dot s={s} x={d} y={loss} r={6} color={C.red} />
              </>
            )}
          </Plot>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: the KL penalty in RLHF                                    */
/* ------------------------------------------------------------------ */

type Cand = { name: string; ref: number; rm: number; truth: number };
// ref = probability under the SFT model; rm = reward-model score; truth = how good it really is.
const CANDS: Cand[] = [
  { name: "Short, correct answer", ref: 0.5, rm: 1.0, truth: 1.0 },
  { name: "Correct but long and padded", ref: 0.35, rm: 1.4, truth: 0.8 },
  { name: "Confident flattery, wrong", ref: 0.15, rm: 2.2, truth: -1.0 },
];

function klPolicy(beta: number): number[] {
  // Best policy for: expected reward - beta * KL(policy || SFT) is proportional to ref * exp(reward / beta).
  const z = CANDS.map((c) => Math.log(c.ref) + c.rm / beta);
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

export function KlPenaltyFigure() {
  const [beta, setBeta] = useState(1);
  const pol = klPolicy(beta);
  const expRm = pol.reduce((a, p, i) => a + p * CANDS[i].rm, 0);
  const expTruth = pol.reduce((a, p, i) => a + p * CANDS[i].truth, 0);
  const kl = pol.reduce((a, p, i) => a + (p > 0 ? p * Math.log(p / CANDS[i].ref) : 0), 0);
  const refRm = CANDS.reduce((a, c) => a + c.ref * c.rm, 0);
  const refTruth = CANDS.reduce((a, c) => a + c.ref * c.truth, 0);

  return (
    <Figure
      title="Figure 4. Why RLHF needs a KL penalty (reward hacking)"
      caption="Toy: three possible answers. The reward model likes flattery a little too much. For each penalty strength β we show the best policy for 'reward − β × KL' (it is proportional to SFT probability × exp(reward ÷ β))."
      controls={<Slider label="KL penalty strength β (small = almost no penalty)" value={beta} onChange={setBeta} min={0.1} max={5} step={0.05} format={(v) => v.toFixed(2)} />}
    >
      <div className="space-y-2">
        {CANDS.map((c, i) => (
          <div key={c.name} className="text-xs">
            <div className="mb-0.5 flex justify-between gap-2">
              <span className="font-semibold">{c.name}</span>
              <span className="text-zinc-500">{`RM score ${c.rm.toFixed(1)} · truly ${c.truth.toFixed(1)}`}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-14 shrink-0 text-right text-zinc-500">SFT</span>
              <div className="h-3 flex-1 rounded-sm bg-zinc-100">
                <div className="h-3 rounded-sm" style={{ width: `${(c.ref * 100).toFixed(2)}%`, backgroundColor: C.faint }} />
              </div>
              <span className="w-12 shrink-0 font-mono tabular-nums">{c.ref.toFixed(3)}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="w-14 shrink-0 text-right" style={{ color: C.blue }}>after RL</span>
              <div className="h-3 flex-1 rounded-sm bg-zinc-100">
                <div className="h-3 rounded-sm" style={{ width: `${(pol[i] * 100).toFixed(2)}%`, backgroundColor: i === 2 ? C.red : C.blue }} />
              </div>
              <span className="w-12 shrink-0 font-mono tabular-nums">{pol[i].toFixed(3)}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <Readouts cols={4}>
          <Readout label="avg reward-model score" value={expRm.toFixed(2)} color={C.blue} sub={`SFT model: ${refRm.toFixed(2)}`} />
          <Readout label="avg true quality" value={expTruth.toFixed(2)} color={expTruth < refTruth ? C.red : C.green} sub={`SFT model: ${refTruth.toFixed(2)}`} />
          <Readout label="KL from SFT model" value={kl.toFixed(3)} />
          <Readout label="mass on flattery" value={pol[2].toFixed(3)} color={C.red} />
        </Readouts>
      </div>
      <p className="mt-2 text-xs text-zinc-600">
        Drag β down: the reward-model score keeps rising, but true quality falls below the SFT model&apos;s. The reward model is only a stand-in for what people want, and the policy finds its blind spots. A large β keeps the policy close to the SFT model.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 5: scale, compute-optimal training                           */
/* ------------------------------------------------------------------ */

// Toy constants (not measured): excess loss = A / N^a + B / D^a, with B = A * 20^a so the optimum is D / N = 20.
const ALPHA = 0.3;
const A_COEF = 20;
const B_COEF = A_COEF * Math.pow(20, ALPHA);
const excessOf = (n: number, d: number) => A_COEF * Math.pow(n, -ALPHA) + B_COEF * Math.pow(d, -ALPHA);
// Best excess loss at compute C = 6 N D: minimised at D = 20 N, so N* = sqrt(C / 120).
const frontierLog = (log10C: number) => Math.log10(excessOf(Math.sqrt(Math.pow(10, log10C) / 120), 20 * Math.sqrt(Math.pow(10, log10C) / 120)));

function sci(x: number): string {
  const e = Math.floor(Math.log10(x));
  const m = x / Math.pow(10, e);
  return `${m.toFixed(1)}e${e}`;
}
function human(x: number): string {
  if (x >= 1e12) return `${(x / 1e12).toFixed(1)}T`;
  if (x >= 1e9) return `${(x / 1e9).toFixed(1)}B`;
  if (x >= 1e6) return `${(x / 1e6).toFixed(0)}M`;
  return x.toFixed(0);
}

export function ScalingFigure() {
  const [logN, setLogN] = useState(9.85);
  const [ratio, setRatio] = useState(20);

  const N = Math.pow(10, logN);
  const D = ratio * N;
  const flops = 6 * N * D;
  const lc = Math.log10(flops);
  const status = ratio < 10 ? "Under-trained for its size: the same compute would give a lower loss with a smaller model on more data." : ratio <= 40 ? "Close to the compute-optimal rule of thumb (about 20 tokens per parameter)." : "Beyond about 20 tokens per parameter this run is not compute-optimal, so the dot sits above the line. Labs often do it on purpose: a smaller model trained on far more tokens is cheaper to run.";

  return (
    <Figure
      title="Figure 5. Scale: loss vs compute, and how many tokens to train on"
      caption="Toy loss model: loss above its floor = A/N^a + B/D^a, with made-up constants (a = 0.3). The blue line is the lowest loss reachable at each compute budget, a near-straight power law on log-log axes. The red dot is your N and D; it sits on the line only at about 20 tokens per parameter."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Model size (parameters)" value={logN} onChange={setLogN} min={7} max={12} step={0.05} format={(v) => human(Math.pow(10, v))} />
          <Slider label="Training tokens per parameter" value={ratio} onChange={setRatio} min={1} max={100} step={1} format={(v) => `${v}`} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="parameters N" value={human(N)} />
        <Readout label="tokens D = ratio × N" value={human(D)} color={C.violet} />
        <Readout label="FLOPs ≈ 6 × N × D" value={sci(flops)} color={C.blue} />
        <Readout label="tokens per parameter" value={`${ratio}`} sub="rule of thumb: ~20" />
      </Readouts>
      <p className="mt-2 text-xs text-zinc-600">{status}</p>
      <div className="mt-3">
        <Plot x={[14, 27]} y={[-2.4, 0]} height={260} ariaLabel="Log-log plot of excess loss against training compute" xLabel="log10 training compute (FLOPs)" yLabel="log10 (loss above floor)" grid>
          {(s) => (
            <>
              <FnPath s={s} f={frontierLog} color={C.blue} width={2.5} />
              <Dot s={s} x={Math.min(27, Math.max(14, lc))} y={Math.min(0, Math.log10(excessOf(N, D)))} r={6} color={C.red} />
            </>
          )}
        </Plot>
        <div className="text-[11px] text-zinc-500">Line: best loss at each compute budget (best N for that compute). Dot: the model you chose. The gap between them is the loss you give up by not being compute-optimal.</div>
      </div>
    </Figure>
  );
}
