"use client";

import { useState } from "react";
import { Area, Bars, FnPath, HLine, Label, Legend, Plot, Seg } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { C, textOn } from "@/components/viz/colors";
import { histogram, mean, normalCdf, normalInv, normalPdf, std } from "@/lib/stats";
import { mulberry32, newSeed, randn, shuffle } from "@/lib/rng";
import { fmt, pct } from "@/lib/format";
import { NumberAxis, fmtP, studentT } from "./_shared-a";

// ------------------------------------------------------------------
// 1. The null distribution, a draggable observed statistic and the p-value.
// ------------------------------------------------------------------

const MU0 = 50;
const SE0 = 1.2; // σ = 12, n = 100
type Tail = "two" | "greater" | "less";

function pValue(z: number, tail: Tail): number {
  if (tail === "greater") return 1 - normalCdf(z);
  if (tail === "less") return normalCdf(z);
  return 2 * (1 - normalCdf(Math.abs(z)));
}

export function NullDistribution() {
  const [z, setZ] = useState(2);
  const [tail, setTail] = useState<Tail>("two");
  const [alpha, setAlpha] = useState(0.05);
  const p = pValue(z, tail);
  const crit = tail === "two" ? normalInv(1 - alpha / 2) : normalInv(1 - alpha);
  const reject = p < alpha;
  const xbar = MU0 + z * SE0;
  const pdf = (x: number) => normalPdf(x);

  const shade: [number, number][] =
    tail === "greater" ? [[z, 4.5]] : tail === "less" ? [[-4.5, z]] : [[-4.5, -Math.abs(z)], [Math.abs(z), 4.5]];
  const rej: [number, number][] = tail === "greater" ? [[crit, 4.5]] : tail === "less" ? [[-4.5, -crit]] : [[-4.5, -crit], [crit, 4.5]];

  const story = reject
    ? `x̄ = $${fmt(xbar, 2)} gives z = ${fmt(z, 2)}. If the redesign truly changed nothing, a result at least this extreme would happen with probability p = ${fmtP(p)}. That is below α = ${alpha}, so we reject H₀.`
    : `x̄ = $${fmt(xbar, 2)} gives z = ${fmt(z, 2)} and p = ${fmtP(p)}: results this extreme are common under H₀ (${pct(p, 0)} of the time), so we fail to reject H₀. That is not proof the redesign did nothing.`;

  return (
    <Figure
      title="Drag the result, watch the p-value"
      caption={
        <>
          The curve is the <strong>null distribution</strong>: where z would land if H₀ (mean order value still $50) were true. Drag the orange
          handle to set the observed result. The shaded area beyond it is the p-value; the red outline marks the rejection region for the chosen
          α. Switch to a one-sided test and see the p-value halve.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Alternative hypothesis"
              value={tail}
              onChange={setTail}
              size="sm"
              options={[
                { value: "two", label: "Two-sided: μ ≠ 50" },
                { value: "greater", label: "Greater: μ > 50" },
                { value: "less", label: "Less: μ < 50" },
              ]}
            />
            <Segmented
              label="Significance level α"
              value={alpha}
              onChange={setAlpha}
              size="sm"
              options={[
                { value: 0.1, label: "0.10" },
                { value: 0.05, label: "0.05" },
                { value: 0.01, label: "0.01" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Observed x̄" value={`$${fmt(xbar, 2)}`} color={C.orange} sub="n = 100, σ = $12" />
            <Readout label="z = (x̄ − 50) / 1.2" value={fmt(z, 2)} />
            <Readout label="p-value" value={fmtP(p)} color={C.violet} />
            <Readout label="Decision" value={reject ? "Reject H₀" : "Fail to reject"} color={reject ? C.red : C.muted} sub={`critical |z| = ${fmt(crit, 3)}`} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[-4.5, 4.5]} y={[-0.07, 0.45]} height={320} xLabel="test statistic z (top) · sample mean x̄ (bottom)" yTicks={[]} formatX={(v) => `${fmt(v, 0)}`} ariaLabel="Standard normal null distribution with the p-value shaded">
          {(s) => (
            <>
              {shade.map(([a, b], i) => (
                <Area key={`p${i}`} s={s} f={pdf} from={a} to={b} color={C.violet} opacity={0.4} />
              ))}
              {rej.map(([a, b], i) => (
                <g key={`r${i}`}>
                  <path
                    d={`M${s.x(a)},${s.y(0)}` + Array.from({ length: 41 }, (_, k) => {
                      const x = a + ((b - a) * k) / 40;
                      return `L${s.x(x).toFixed(1)},${s.y(pdf(x)).toFixed(1)}`;
                    }).join("") + `L${s.x(b)},${s.y(0)}Z`}
                    fill="none"
                    stroke={C.red}
                    strokeWidth={1.75}
                    strokeDasharray="4 3"
                  />
                </g>
              ))}
              <FnPath s={s} f={pdf} color={C.ink} width={2.25} />
              <Seg s={s} x1={z} x2={z} y1={0} y2={0.42} color={C.orange} width={2.5} />
              <Label s={s} x={z} y={0.42} dy={-2} anchor={z > 3 ? "end" : z < -3 ? "start" : "middle"} color={C.orange} weight={700} size={12}>
                {`observed z = ${fmt(z, 2)}`}
              </Label>
              <Label s={s} x={0} y={0.2} anchor="middle" size={12} color={C.muted}>
                H₀ world
              </Label>
              {(s.x(1) - s.x(0) < 40 ? [-4, -2, 0, 2, 4] : [-4, -3, -2, -1, 0, 1, 2, 3, 4]).map((v) => (
                <text key={v} x={s.x(v)} y={s.y(-0.045)} textAnchor="middle" fontSize={10.5} fill={C.blue}>
                  {`$${fmt(MU0 + v * SE0, 1)}`}
                </text>
              ))}
              <DragPoint s={s} x={z} y={0} r={8} lock="y" step={0.05} xRange={[-4.2, 4.2]} label="Observed test statistic" color={C.orange} onChange={(nx) => setZ(Math.round(nx * 100) / 100)} />
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "p-value area", color: C.violet, shape: "box" },
          { label: `Rejection region (α = ${alpha})`, color: C.red, dash: true },
          { label: "Observed statistic", color: C.orange },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Permutation test: shuffle the labels, build the null.
// ------------------------------------------------------------------

const A_VALS = [12, 9, 15, 11, 14, 8, 13, 10];
const B_VALS = [13, 17, 11, 16, 18, 12, 15, 14];
const VALUES = [...A_VALS, ...B_VALS];
const N_A = A_VALS.length;
const TRUE_LABELS = VALUES.map((_, i) => (i < N_A ? 0 : 1));
const OBS = mean(B_VALS) - mean(A_VALS);

function diffOf(labels: readonly number[]): number {
  let sa = 0;
  let sb = 0;
  for (let i = 0; i < VALUES.length; i++) {
    if (labels[i]) sb += VALUES[i];
    else sa += VALUES[i];
  }
  return sb / (VALUES.length - N_A) - sa / N_A;
}

const EXACT = (() => {
  let hits = 0;
  let total = 0;
  for (let mask = 0; mask < 1 << VALUES.length; mask++) {
    let bits = 0;
    for (let m = mask; m; m &= m - 1) bits++;
    if (bits !== VALUES.length - N_A) continue;
    total++;
    const lab = VALUES.map((_, i) => (mask >> i) & 1);
    if (Math.abs(diffOf(lab)) >= Math.abs(OBS) - 1e-9) hits++;
  }
  return { hits, total, p: hits / total };
})();

type Perm = { labels: number[]; diffs: number[] };

export function PermutationTest() {
  const [st, setSt] = useState<Perm>({ labels: TRUE_LABELS, diffs: [] });
  const { labels, diffs } = st;
  const isReal = labels.every((l, i) => l === TRUE_LABELS[i]);
  const cur = diffOf(labels);

  function shuffleK(k: number) {
    const rng = mulberry32(newSeed());
    let lab = labels;
    const out = diffs.slice();
    for (let i = 0; i < k; i++) {
      lab = shuffle(rng, TRUE_LABELS);
      out.push(diffOf(lab));
    }
    setSt({ labels: lab, diffs: out });
  }

  const extreme = diffs.filter((d) => Math.abs(d) >= Math.abs(OBS) - 1e-9).length;
  const pEst = diffs.length ? extreme / diffs.length : NaN;
  const bins = histogram(diffs, 34, -4.25, 4.25);
  const maxC = Math.max(3, ...bins.map((b) => b.count));
  const rowY = (lab: number) => (lab ? 1 : 2.15);

  const story = isReal
    ? diffs.length
      ? `Real labels restored: new design − control = ${fmt(OBS, 2)} min. Of ${diffs.length.toLocaleString("en-US")} shuffles, ${extreme} were at least this extreme, so p ≈ ${fmtP(pEst)} (exact: ${fmtP(EXACT.p)}).`
      : `These are the real labels: the new design averages ${fmt(OBS, 2)} minutes more. If the design made no difference, the labels would be arbitrary. So shuffle them and see how big a difference pure chance produces.`
    : `Shuffled: this random relabeling gives a difference of ${fmt(cur, 2)} min. ${diffs.length < 30 ? "Keep shuffling to build the null distribution." : `After ${diffs.length.toLocaleString("en-US")} shuffles, ${pct(pEst, 1)} were at least as extreme as the real ${fmt(OBS, 2)}.`}`;

  return (
    <Figure
      title="The permutation test, by hand"
      caption={
        <>
          16 users, minutes spent reading. Under H₀ the design label is meaningless, so every way of splitting the 16 numbers into two groups of 8 is
          equally likely. Shuffling the labels samples from that null world; the p-value is the fraction of shuffles that look at least as extreme
          as reality. No normality assumption needed.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => shuffleK(1)} variant="primary">
              Shuffle labels
            </Button>
            <Button onClick={() => shuffleK(100)}>×100</Button>
            <Button onClick={() => shuffleK(5000)}>×5,000</Button>
            <div className="flex-1" />
            <Button onClick={() => setSt({ labels: TRUE_LABELS, diffs })} variant="ghost" disabled={isReal}>
              Restore real labels
            </Button>
            <Button onClick={() => setSt({ labels: TRUE_LABELS, diffs: [] })} variant="ghost">
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Observed difference" value={`${fmt(OBS, 2)} min`} color={C.orange} />
            <Readout label="Shuffles" value={diffs.length.toLocaleString("en-US")} sub={`${extreme} as extreme`} />
            <Readout label="Permutation p" value={diffs.length ? fmtP(pEst) : "—"} color={C.violet} sub="two-sided" />
            <Readout label="Exact p (all 12,870 splits)" value={fmtP(EXACT.p)} sub={`${EXACT.hits} of ${EXACT.total.toLocaleString("en-US")}`} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <Plot x={[6, 20]} y={[0.2, 2.9]} width={420} height={250} axes="none" grid={false} clip={false} margin={{ left: 70, right: 14, top: 10, bottom: 6 }} ariaLabel="Sixteen values split into control and new design rows">
          {(s) => (
            <>
              <text x={s.left - 8} y={s.y(2.15) + 4} textAnchor="end" fontSize={11.5} fontWeight={600} fill={C.blue}>
                Control
              </text>
              <text x={s.left - 8} y={s.y(1) + 4} textAnchor="end" fontSize={11.5} fontWeight={600} fill={C.orange}>
                New design
              </text>
              {[0, 1].map((g) => {
                const vals = VALUES.filter((_, i) => labels[i] === g);
                const m = mean(vals);
                return (
                  <g key={g}>
                    <line x1={s.left} x2={s.right} y1={s.y(rowY(g))} y2={s.y(rowY(g))} stroke={C.grid} strokeWidth={1} />
                    <line
                      x1={0}
                      x2={0}
                      y1={-22}
                      y2={22}
                      stroke={g ? C.orange : C.blue}
                      strokeWidth={3}
                      style={{ transform: `translate(${s.x(m)}px, ${s.y(rowY(g))}px)`, transition: "transform 450ms ease" }}
                    />
                  </g>
                );
              })}
              {VALUES.map((v, i) => {
                const g = labels[i];
                const dup = VALUES.slice(0, i).filter((w, j) => w === v && labels[j] === g).length;
                return (
                  <g key={i} style={{ transform: `translate(${s.x(v)}px, ${s.y(rowY(g)) - 9 - dup * 11}px)`, transition: "transform 450ms cubic-bezier(.3,.7,.3,1)" }}>
                    <circle r={6.5} fill={g ? C.orange : C.blue} stroke="#fff" strokeWidth={1.5} style={{ transition: "fill 450ms" }} />
                  </g>
                );
              })}
              <NumberAxis s={s} y={0.45} ticks={[6, 8, 10, 12, 14, 16, 18, 20]} label="minutes" />
            </>
          )}
        </Plot>
        <Plot x={[-4.25, 4.25]} y={[0, maxC * 1.15]} width={420} height={250} xLabel="difference in means under shuffling" yTicks={[]} ariaLabel="Histogram of shuffled differences with the observed difference marked">
          {(s) => (
            <>
              <Bars s={s} data={bins.map((b) => ({ x0: b.x0, x1: b.x1, y: b.count, color: Math.abs((b.x0 + b.x1) / 2) >= Math.abs(OBS) - 0.01 ? C.red : C.violet }))} opacity={0.75} gap={1} />
              <Seg s={s} x1={OBS} x2={OBS} y1={0} y2={maxC * 1.1} color={C.orange} width={2.5} />
              <Seg s={s} x1={-OBS} x2={-OBS} y1={0} y2={maxC * 1.1} color={C.orange} width={2} dash="5 4" />
              <Label s={s} x={OBS} y={maxC * 1.08} dx={-4} anchor="end" color={C.orange} weight={700} size={11.5}>
                observed
              </Label>
              {!isReal && <circle cx={s.x(cur)} cy={s.y(0) - 7} r={6} fill={C.ink} stroke="#fff" strokeWidth={2} className="pi-pop" key={diffs.length} />}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "Shuffled differences", color: C.violet, shape: "box" },
          { label: "At least as extreme as observed (either direction)", color: C.red, shape: "box" },
          { label: "Latest shuffle", color: C.ink, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. p-values are random variables: uniform under H0, piled near 0 under H1.
// ------------------------------------------------------------------

const PN = 50;

export function PValueSpread() {
  const [d, setD] = useState(0);
  const [ps, setPs] = useState<number[]>([]);
  const shift = d * Math.sqrt(PN / 2);
  const power = 1 - normalCdf(1.96 - shift) + normalCdf(-1.96 - shift);

  function run(k: number) {
    const rng = mulberry32(newSeed());
    const out = ps.slice();
    for (let i = 0; i < k; i++) {
      const zz = shift + randn(rng);
      out.push(2 * (1 - normalCdf(Math.abs(zz))));
    }
    setPs(out);
  }

  const bins = histogram(ps, 20, 0, 1);
  const maxC = Math.max(5, ...bins.map((b) => b.count));
  const sig = ps.filter((p) => p < 0.05).length;

  return (
    <Figure
      title="A p-value is a random variable"
      caption={
        <>
          Run many identical experiments (two groups of {PN}) and histogram their p-values. With no true effect, p-values are <strong>uniform</strong>:
          p &lt; 0.05 happens exactly 5% of the time, and p = 0.8 is as likely as p = 0.03. With a real effect they pile up near zero. One p-value on its
          own is a single draw from one of these histograms.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="True effect size d (in SDs)"
              value={d}
              min={0}
              max={0.8}
              step={0.05}
              onChange={(v) => {
                setD(v);
                setPs([]);
              }}
              format={(v) => (v === 0 ? "0 (H₀ true)" : fmt(v, 2))}
            />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={() => run(100)}>Run 100 experiments</Button>
              <Button onClick={() => run(2000)} variant="primary">
                Run 2,000
              </Button>
              <Button onClick={() => setPs([])} variant="ghost">
                Clear
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Experiments" value={ps.length.toLocaleString("en-US")} />
            <Readout label="Share with p < 0.05" value={ps.length ? pct(sig / ps.length, 1) : "—"} color={C.red} />
            <Readout label={d === 0 ? "Theory (= α)" : "Theory (= power)"} value={pct(d === 0 ? 0.05 : power, 1)} />
          </Readouts>
        </div>
      }
    >
      <Plot x={[0, 1]} y={[0, maxC * 1.12]} height={280} xLabel="p-value" yTicks={[]} ariaLabel="Histogram of p-values from repeated experiments">
        {(s) => (
          <>
            <Bars s={s} data={bins.map((b) => ({ x0: b.x0, x1: b.x1, y: b.count, color: b.x0 < 0.05 ? C.red : C.blue }))} opacity={0.75} gap={2} />
            {ps.length > 0 && d === 0 && <HLine s={s} y={ps.length / 20} color={C.ink} dash="5 4" />}
            {ps.length > 0 && d === 0 && (
              <Label s={s} x={0.98} y={ps.length / 20} dy={-6} anchor="end" size={11} color={C.ink}>
                flat = uniform
              </Label>
            )}
            {ps.length === 0 && (
              <Label s={s} x={0.5} y={maxC * 0.55} anchor="middle" size={13} color={C.muted}>
                Press “Run 2,000” to fill the histogram
              </Label>
            )}
          </>
        )}
      </Plot>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. p-hacking: 20 tests on pure noise.
// ------------------------------------------------------------------

const BEANS: [string, string][] = [
  ["purple", "#7e3fbf"],
  ["brown", "#8b5a2b"],
  ["pink", "#f28cb8"],
  ["blue", "#2f6fdf"],
  ["teal", "#138a8a"],
  ["salmon", "#f08a6c"],
  ["red", "#d93636"],
  ["turquoise", "#3cc8c0"],
  ["magenta", "#d0359a"],
  ["yellow", "#f5cd2f"],
  ["grey", "#8f8f99"],
  ["tan", "#d2b48c"],
  ["cyan", "#4fd0f0"],
  ["green", "#2e9e47"],
  ["mauve", "#b784a7"],
  ["beige", "#e8dcc0"],
  ["lilac", "#c8a2e8"],
  ["black", "#26262b"],
  ["peach", "#ffc29a"],
  ["orange", "#f28a1e"],
];
const GROUP_N = 25;

function runBatch(rng: () => number): number[] {
  return BEANS.map(() => {
    const a = Array.from({ length: GROUP_N }, () => randn(rng));
    const b = Array.from({ length: GROUP_N }, () => randn(rng));
    return studentT(mean(a), std(a, 1), GROUP_N, mean(b), std(b, 1), GROUP_N).p;
  });
}

type Hack = { ps: number[]; runs: number; anyRaw: number; anyBonf: number; totalSig: number };

function tally(prev: Hack, ps: number[]): Hack {
  const raw = ps.filter((p) => p < 0.05).length;
  return {
    ps,
    runs: prev.runs + 1,
    anyRaw: prev.anyRaw + (raw > 0 ? 1 : 0),
    anyBonf: prev.anyBonf + (ps.some((p) => p < 0.05 / BEANS.length) ? 1 : 0),
    totalSig: prev.totalSig + raw,
  };
}

const HACK0: Hack = tally({ ps: [], runs: 0, anyRaw: 0, anyBonf: 0, totalSig: 0 }, runBatch(mulberry32(882)));

export function PHacking() {
  const [h, setH] = useState<Hack>(HACK0);
  const [bonf, setBonf] = useState(false);
  const thr = bonf ? 0.05 / BEANS.length : 0.05;

  function go(k: number) {
    const rng = mulberry32(newSeed());
    let cur = h;
    for (let i = 0; i < k; i++) cur = tally(cur, runBatch(rng));
    setH(cur);
  }

  const hits = h.ps.map((p, i) => ({ p, i })).filter((q) => q.p < thr);
  const famRate = (bonf ? h.anyBonf : h.anyRaw) / h.runs;
  const theory = 1 - (1 - thr) ** BEANS.length;
  const headline =
    hits.length > 0
      ? `“${BEANS[hits[0].i][0][0].toUpperCase()}${BEANS[hits[0].i][0].slice(1)} jelly beans linked to acne (p = ${fmtP(hits[0].p)})!”`
      : "No “discovery” this time. Run it again: the headline is never far away.";

  return (
    <Figure
      title="Run 20 tests on pure noise"
      caption={
        <>
          Each tile is a two-sample t-test (25 people who ate that color vs 25 who didn&apos;t) where the outcome is pure random noise: every null
          hypothesis is true. At α = 0.05 you expect one false &quot;discovery&quot; per batch of 20 and at least one in {pct(1 - 0.95 ** 20, 0)} of
          batches. Turn on Bonferroni to see the family-wise error rate drop back to about 5%.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => go(1)} variant="primary">
              Run 20 new tests
            </Button>
            <Button onClick={() => go(100)}>Repeat 100 times</Button>
            <div className="flex-1" />
            <Toggle label={`Bonferroni: α / 20 = ${0.05 / BEANS.length}`} checked={bonf} onChange={setBonf} />
          </div>
          <Readouts cols={4}>
            <Readout label="Batches run" value={h.runs.toLocaleString("en-US")} />
            <Readout label="Batches with ≥ 1 “hit”" value={pct(famRate, 1)} color={C.red} sub={`theory ${pct(theory, 1)}`} />
            <Readout label="Avg hits per batch" value={fmt(h.totalSig / h.runs, 2)} sub="at α = 0.05 · theory 1.00" />
            <Readout label="Hits this batch" value={hits.length} sub={`threshold p < ${fmt(thr, 4)}`} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        <span className="font-semibold">{headline}</span>{" "}
        {hits.length > 0 && !bonf && <span className="text-zinc-600">Every one of these hypotheses is false by construction. Report only this tile and it looks like science.</span>}
      </Narration>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
        {h.ps.map((p, i) => {
          const [name, hex] = BEANS[i];
          const hit = p < thr;
          return (
            <div
              key={`${h.runs}-${i}`}
              className={`pi-pop relative rounded-xl px-2 py-2 text-center ring-1 transition-all ${hit ? "ring-2 ring-rose-500" : "ring-zinc-200"}`}
              style={{ background: hit ? "#fff1f2" : "#fff" }}
            >
              <div className="mx-auto h-4 w-7 rounded-full" style={{ background: hex, color: textOn(hex) }} />
              <div className="mt-1 text-[12px] font-medium text-zinc-700">{name}</div>
              <div className={`whitespace-nowrap font-mono text-[12px] tabular-nums max-sm:-mx-1.5 max-sm:text-[11px] ${hit ? "font-bold text-rose-600" : "text-zinc-500"}`}>p = {fmtP(p)}</div>
              {hit && <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-rose-600 max-sm:-mx-1.5 max-sm:text-[9.5px] max-sm:normal-case max-sm:tracking-normal">significant!</div>}
            </div>
          );
        })}
      </div>
    </Figure>
  );
}
