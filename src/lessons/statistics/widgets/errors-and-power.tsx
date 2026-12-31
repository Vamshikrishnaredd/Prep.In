"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Area, Dot, FnPath, HLine, Label, Legend, Plot, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { Tex } from "@/components/math/tex";
import { clamp, normalCdf, normalInv, normalPdf } from "@/lib/stats";

/* ---------- shared maths (z-test, known sigma) ---------- */

/** Power of a z-test when the standardised shift is lambda = d * sqrt(n). */
function powerOf(lambda: number, alpha: number, two: boolean): number {
  const zc = normalInv(1 - (two ? alpha / 2 : alpha));
  return 1 - normalCdf(zc - lambda) + (two ? normalCdf(-zc - lambda) : 0);
}

/** Smallest (continuous) n reaching `target` power for Cohen-style effect d = delta / sigma. */
function solveN(d: number, alpha: number, two: boolean, target: number): number {
  let lo = 0.01;
  let hi = 1e9;
  for (let k = 0; k < 90; k++) {
    const mid = (lo + hi) / 2;
    if (powerOf(d * Math.sqrt(mid), alpha, two) < target) lo = mid;
    else hi = mid;
  }
  return hi;
}

/** Smallest effect size d detectable with power `target` at sample size n. */
function solveD(n: number, alpha: number, two: boolean, target: number): number {
  let lo = 0;
  let hi = 20;
  for (let k = 0; k < 80; k++) {
    const mid = (lo + hi) / 2;
    if (powerOf(mid * Math.sqrt(n), alpha, two) < target) lo = mid;
    else hi = mid;
  }
  return hi;
}

const pc = (x: number, digits = 1) => `${(100 * x).toFixed(digits)}%`;

/* ---------- Figure 1: two overlapping worlds ---------- */

export function OverlapExplorer() {
  const [delta, setDelta] = useState(0.5);
  const [sigma, setSigma] = useState(1);
  const [n, setN] = useState(32);
  const [two, setTwo] = useState(true);
  const [zc, setZc] = useState(1.96);

  const se = sigma / Math.sqrt(n);
  const c = zc * se;
  const lambda = delta / se;
  const alpha = two ? 2 * (1 - normalCdf(zc)) : 1 - normalCdf(zc);
  const beta = two ? normalCdf(zc - lambda) - normalCdf(-zc - lambda) : normalCdf(zc - lambda);
  const power = 1 - beta;

  // Average |estimate| among significant results, relative to the truth (Type M error).
  const exaggeration = useMemo(() => {
    if (delta <= 0) return null;
    const lo = delta - 9 * se;
    const hi = delta + 9 * se;
    const steps = 2400;
    const h = (hi - lo) / steps;
    let num = 0;
    let den = 0;
    for (let i = 0; i <= steps; i++) {
      const x = lo + i * h;
      const significant = two ? Math.abs(x) > c : x > c;
      if (!significant) continue;
      const w = normalPdf(x, delta, se);
      num += (two ? Math.abs(x) : x) * w;
      den += w;
    }
    return den > 0 ? num / den / delta : null;
  }, [delta, se, c, two]);

  const f0 = (x: number) => normalPdf(x, 0, se);
  const f1 = (x: number) => normalPdf(x, delta, se);
  const peak = 1 / (se * Math.sqrt(2 * Math.PI));
  const X0 = -4;
  const X1 = 6;
  const cc = Math.min(c, X1 - 0.05);

  return (
    <Figure
      title="Two bell curves, one cut line"
      caption="Drag the dashed cut line, or use the sliders. Red is a false alarm, orange is a miss, green is power. Moving the line trades red for orange. Only n, δ and σ change the overlap."
      controls={
        <>
          <ControlGrid cols={3}>
            <Slider label="Real effect δ" value={delta} onChange={setDelta} min={0} max={2} step={0.05} format={(v) => v.toFixed(2)} />
            <Slider label="Noise σ" value={sigma} onChange={setSigma} min={0.5} max={3} step={0.1} format={(v) => v.toFixed(1)} />
            <Slider label="Sample size n" value={n} onChange={setN} min={2} max={200} step={1} format={(v) => String(Math.round(v))} />
          </ControlGrid>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Segmented
              label="Test"
              options={[
                { value: "two", label: "Two-sided" },
                { value: "one", label: "One-sided" },
              ]}
              value={two ? "two" : "one"}
              onChange={(v) => setTwo(v === "two")}
            />
            <Button variant="secondary" size="sm" onClick={() => setZc(normalInv(two ? 0.975 : 0.95))}>
              Set α = 0.05
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setZc(normalInv(two ? 0.995 : 0.99))}>
              Set α = 0.01
            </Button>
          </div>
        </>
      }
    >
      <Readouts cols={5}>
        <Readout label="α (Type I)" value={pc(alpha)} color={C.red} sub="false alarms under H₀" />
        <Readout label="β (Type II)" value={pc(beta)} color={C.orange} sub="misses under H₁" />
        <Readout label="Power 1 − β" value={pc(power)} color={C.green} sub={power >= 0.8 ? "reaches 80%" : "below 80%"} />
        <Readout label="Cut line (critical value)" value={`${two ? "±" : ""}${c.toFixed(2)}`} sub={`z = ${zc.toFixed(2)}, SE = ${se.toFixed(3)}`} />
        <Readout
          label="Winner's curse"
          value={exaggeration === null ? "n/a" : `${exaggeration.toFixed(2)}×`}
          sub="average passing result ÷ real δ"
        />
      </Readouts>
      <Plot
        x={[X0, X1]}
        y={[0, peak * 1.2]}
        ariaLabel="Two bell curves of the possible averages, with no effect and with a real effect, shaded on each side of the cut line"
        xLabel="average you observe"
        axes="frame"
        clip={false}
        yTicks={[]}
      >
        {(s) => (
          <>
            <Area s={s} f={f1} from={X0} to={two ? -cc : cc} color={C.orange} opacity={0.35} samples={900} />
            {two && <Area s={s} f={f1} from={-cc} to={cc} color={C.orange} opacity={0.35} samples={900} />}
            <Area s={s} f={f1} from={cc} to={X1} color={C.green} opacity={0.35} samples={900} />
            {two && <Area s={s} f={f1} from={X0} to={-cc} color={C.green} opacity={0.35} samples={900} />}
            <Area s={s} f={f0} from={cc} to={X1} color={C.red} opacity={0.55} samples={900} />
            {two && <Area s={s} f={f0} from={X0} to={-cc} color={C.red} opacity={0.55} samples={900} />}
            <FnPath s={s} f={f0} color={C.blue} width={2.5} from={X0} to={X1} />
            <FnPath s={s} f={f1} color={C.violet} width={2.5} from={X0} to={X1} />
            <VLine s={s} x={cc} color={C.ink} dash="5 4" />
            {two && <VLine s={s} x={-cc} color={C.ink} dash="5 4" />}
            <Label s={s} x={0} y={peak * 1.12} color={C.blue} anchor="middle">H₀: μ = 0</Label>
            <Label s={s} x={delta} y={peak * 1.04} color={C.violet} anchor="middle">{`H₁: μ = ${delta.toFixed(2)}`}</Label>
            <DragPoint
              s={s}
              x={cc}
              y={0}
              lock="x"
              r={8}
              color={C.ink}
              label="drag"
              xRange={[0.02, X1 - 0.05]}
              onChange={(x) => setZc(clamp(x / se, 0.02, 6))}
            />
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "H₀: no effect", color: C.blue },
          { label: "H₁: real effect", color: C.violet },
          { label: "α: false alarm", color: C.red },
          { label: "β: miss", color: C.orange },
          { label: "power: caught", color: C.green },
        ]}
      />
    </Figure>
  );
}

/* ---------- Figure 2: power curves ---------- */

const D_SET = [0.2, 0.5, 0.8];
const N_SET = [20, 50, 100];

export function PowerCurves() {
  const [mode, setMode] = useState<"n" | "d">("n");
  const [alphaPct, setAlphaPct] = useState(5);
  const [two, setTwo] = useState(true);
  const [dMark, setDMark] = useState(0.35);
  const [nMark, setNMark] = useState(40);

  const alpha = alphaPct / 100;
  const family = mode === "n" ? D_SET : N_SET;
  const colors = [C.blue, C.orange, C.green];
  const needN = Math.ceil(solveN(dMark, alpha, two, 0.8));
  const minD = solveD(nMark, alpha, two, 0.8);
  const here = powerOf(dMark * Math.sqrt(40), alpha, two);

  return (
    <Figure
      title="How power grows"
      caption="Power rises with n and with the size of the effect. The last part is costly: going from 80% to 99% takes far more data than 50% to 80%. Tune the thick violet curve. Its dot marks where it reaches 80%."
      controls={
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              label="X axis"
              options={[
                { value: "n", label: "Sample size n" },
                { value: "d", label: "Effect size d" },
              ]}
              value={mode}
              onChange={(v) => setMode(v === "n" ? "n" : "d")}
            />
            <Segmented
              label="Test"
              options={[
                { value: "two", label: "Two-sided" },
                { value: "one", label: "One-sided" },
              ]}
              value={two ? "two" : "one"}
              onChange={(v) => setTwo(v === "two")}
            />
          </div>
          <ControlGrid cols={2}>
            <Slider label="False alarm rate α" value={alphaPct} onChange={setAlphaPct} min={1} max={20} step={1} format={(v) => `${v}%`} />
            {mode === "n" ? (
              <Slider label="Your effect d = δ/σ" value={dMark} onChange={setDMark} min={0.1} max={1.2} step={0.05} format={(v) => v.toFixed(2)} />
            ) : (
              <Slider label="Your sample size n" value={nMark} onChange={setNMark} min={5} max={300} step={1} format={(v) => String(Math.round(v))} />
            )}
          </ControlGrid>
        </>
      }
    >
      <Readouts cols={3}>
        {mode === "n" ? (
          <>
            <Readout label="n for 80% power" value={String(needN)} color={C.violet} sub={`d = ${dMark.toFixed(2)}, one-sample z-test`} />
            <Readout label="n for 90% power" value={String(Math.ceil(solveN(dMark, alpha, two, 0.9)))} sub="same d and α" />
            <Readout label="Power at n = 40" value={pc(powerOf(dMark * Math.sqrt(40), alpha, two), 0)} sub="read it on the curve" />
          </>
        ) : (
          <>
            <Readout label="Smallest d at 80% power" value={minD.toFixed(2)} color={C.violet} sub={`with n = ${Math.round(nMark)}`} />
            <Readout label="Same, at 90% power" value={solveD(nMark, alpha, two, 0.9).toFixed(2)} sub="needs a bigger effect" />
            <Readout label="Power for a small d = 0.2" value={pc(powerOf(0.2 * Math.sqrt(nMark), alpha, two), 0)} sub="small effects hide in small samples" />
          </>
        )}
      </Readouts>
      <Plot
        x={mode === "n" ? [0, 300] : [0, 1.5]}
        y={[0, 1.02]}
        ariaLabel="Curves of power against sample size or effect size"
        xLabel={mode === "n" ? "sample size n" : "effect size d = δ / σ"}
        yLabel="power"
        axes="frame"
        grid
        formatY={(v) => `${Math.round(v * 100)}%`}
      >
        {(s) => (
          <>
            <HLine s={s} y={0.8} color={C.red} dash="6 4" />
            <HLine s={s} y={alpha} color={C.muted} dash="2 4" />
            {family.map((k, i) => (
              <FnPath
                key={k}
                s={s}
                f={(xv) => powerOf(mode === "n" ? k * Math.sqrt(xv) : xv * Math.sqrt(k), alpha, two)}
                from={mode === "n" ? 1 : 0}
                color={colors[i]}
                width={2}
              />
            ))}
            <FnPath
                s={s}
                f={(xv) => powerOf(mode === "n" ? dMark * Math.sqrt(xv) : xv * Math.sqrt(nMark), alpha, two)}
                from={mode === "n" ? 1 : 0}
                color={C.violet}
                width={4}
              />
            {mode === "n" && needN <= 300 && <Dot s={s} x={needN} y={0.8} r={6} color={C.violet} title={`n = ${needN}`} />}
            {mode === "d" && minD <= 1.5 && <Dot s={s} x={minD} y={0.8} r={6} color={C.violet} title={`d = ${minD.toFixed(2)}`} />}
            <Label s={s} x={mode === "n" ? 8 : 0.03} y={0.84} color={C.red} size={11}>80% target</Label>
            <Label s={s} x={mode === "n" ? 292 : 1.46} y={Math.max(alpha + 0.03, 0.07)} color={C.muted} size={11} anchor="end">{`floor = α = ${alphaPct}%`}</Label>
          </>
        )}
      </Plot>
      <Legend
        items={[
          ...family.map((k, i) => ({ label: mode === "n" ? `d = ${k}` : `n = ${k}`, color: colors[i] })),
          { label: "yours", color: C.violet },
          { label: "80% line", color: C.red, dash: true },
        ]}
      />
      <p className="mt-2 text-xs text-[var(--muted)]">
        {mode === "n"
          ? `Your curve at n = 40 gives ${pc(here, 0)} power.`
          : `With n = ${Math.round(nMark)} you reach 80% power only for d of ${minD.toFixed(2)} or more.`}
      </p>
    </Figure>
  );
}

/* ---------- Figure 3: decision table ---------- */

type CellKey = "tn" | "fp" | "fn" | "tp";

interface Scenario {
  label: string;
  h0: string;
  h1: string;
  reject: string;
  keep: string;
  cells: Record<CellKey, { name: string; story: string }>;
  verdict: string;
}

const SCENARIOS: Record<string, Scenario> = {
  medical: {
    label: "Medical test",
    h0: "Patient is healthy",
    h1: "Patient has the disease",
    reject: "Test says positive",
    keep: "Test says negative",
    cells: {
      tn: { name: "Correct: cleared", story: "A healthy patient is told they are fine." },
      fp: { name: "Type I: false alarm", story: "A healthy patient is told they are sick. Cost: worry and a test they did not need." },
      fn: { name: "Type II: missed case", story: "A sick patient is told they are fine. Cost: late treatment, maybe their life." },
      tp: { name: "Correct: detected", story: "A sick patient is caught. This share is the power, also called sensitivity." },
    },
    verdict: "A screening test usually accepts more false alarms, because a second test can clear them. A miss can be too late to fix. So the test is set to say “positive” easily.",
  },
  ab: {
    label: "A/B test",
    h0: "New design is no better",
    h1: "New design makes more people buy",
    reject: "Ship the new design",
    keep: "Keep the old design",
    cells: {
      tn: { name: "Correct: no change", story: "A useless idea is rightly left unused." },
      fp: { name: "Type I: ship a dud", story: "You launch a change that does nothing, because luck made it look good. Cost: wasted work and a fake win." },
      fn: { name: "Type II: kill a winner", story: "A better design is thrown away because the test was too small. Cost: lost money you never hear about." },
      tp: { name: "Correct: ship a winner", story: "A real improvement is found and launched. This share is the power of the test." },
    },
    verdict: "Both errors cost money. Teams often pick α = 5% and enough users for 80% power. Tests that are too small mostly miss real gains, and nobody notices.",
  },
  spam: {
    label: "Spam filter",
    h0: "Email is legitimate",
    h1: "Email is spam",
    reject: "Flag as spam",
    keep: "Deliver to inbox",
    cells: {
      tn: { name: "Correct: delivered", story: "A real email reaches the inbox." },
      fp: { name: "Type I: lost email", story: "A real email lands in spam. Cost: a missed bill or job offer. Users hate this one." },
      fn: { name: "Type II: spam gets in", story: "Spam reaches the inbox. Cost: annoyance, maybe a click on a scam link." },
      tp: { name: "Correct: blocked", story: "Spam is caught. This share is the power, also called recall." },
    },
    verdict: "Here a false alarm is worse than a miss. So α is kept tiny, and some spam is allowed through.",
  },
};

const CELL_COLORS: Record<CellKey, string> = { tn: C.blue, fp: C.red, fn: C.orange, tp: C.green };

export function DecisionTable() {
  const [scn, setScn] = useState("medical");
  const [sel, setSel] = useState<CellKey>("fp");
  const [alphaPct, setAlphaPct] = useState(5);
  const [powerPct, setPowerPct] = useState(80);
  const [priorPct, setPriorPct] = useState(10);

  const sc = SCENARIOS[scn];
  const total = 1000;
  const alpha = alphaPct / 100;
  const power = powerPct / 100;
  const prior = priorPct / 100;
  const nTrue = total * prior;
  const nNull = total - nTrue;
  const counts: Record<CellKey, number> = {
    tn: nNull * (1 - alpha),
    fp: nNull * alpha,
    fn: nTrue * (1 - power),
    tp: nTrue * power,
  };
  const rates: Record<CellKey, string> = {
    tn: `1 − α = ${pc(1 - alpha, 0)}`,
    fp: `α = ${pc(alpha, 0)}`,
    fn: `β = ${pc(1 - power, 0)}`,
    tp: `1 − β = ${pc(power, 0)}`,
  };
  const positives = counts.fp + counts.tp;
  const fdr = positives > 0 ? counts.fp / positives : 0;

  const cell = (key: CellKey) => {
    const active = sel === key;
    return (
      <button
        key={key}
        type="button"
        onClick={() => setSel(key)}
        aria-pressed={active}
        className="min-w-0 rounded-lg border p-3 text-left transition focus:outline-none focus-visible:ring-2 max-sm:p-2"
        style={{
          borderColor: active ? CELL_COLORS[key] : "var(--border, #d4d4d8)",
          borderWidth: active ? 2 : 1,
          backgroundColor: `color-mix(in srgb, ${CELL_COLORS[key]} ${active ? 22 : 10}%, transparent)`,
        }}
      >
        <div className="text-xs font-semibold" style={{ color: CELL_COLORS[key] }}>
          {sc.cells[key].name}
        </div>
        <div className="mt-1 text-2xl font-semibold tabular-nums">{counts[key].toFixed(counts[key] < 10 ? 1 : 0)}</div>
        <div className="text-[11px] opacity-70">{rates[key]}</div>
      </button>
    );
  };

  return (
    <Figure
      title="Four ways a test can end"
      caption={`Out of ${total} tests, how many land in each box? Pick a story and click a box. Then lower the share of real effects. The false discovery rate shoots up, even with α at 5%.`}
      controls={
        <>
          <Segmented
            label="Story"
            options={Object.entries(SCENARIOS).map(([value, v]) => ({ value, label: v.label }))}
            value={scn}
            onChange={setScn}
          />
          <ControlGrid cols={3}>
            <Slider label="False alarm rate α" value={alphaPct} onChange={setAlphaPct} min={1} max={20} step={1} format={(v) => `${v}%`} />
            <Slider label="Power 1 − β" value={powerPct} onChange={setPowerPct} min={10} max={99} step={1} format={(v) => `${v}%`} />
            <Slider label="Share where the effect is real" value={priorPct} onChange={setPriorPct} min={1} max={80} step={1} format={(v) => `${v}%`} />
          </ControlGrid>
        </>
      }
    >
      <div className="grid grid-cols-[auto_1fr_1fr] items-stretch gap-2 text-sm">
        <div />
        <div className="rounded-md bg-black/5 px-2 py-1.5 text-center text-xs font-semibold dark:bg-white/10">
          Reject H₀
          <div className="font-normal opacity-70">{sc.reject}</div>
        </div>
        <div className="rounded-md bg-black/5 px-2 py-1.5 text-center text-xs font-semibold dark:bg-white/10">
          Fail to reject H₀
          <div className="font-normal opacity-70">{sc.keep}</div>
        </div>

        <div className="flex items-center rounded-md bg-black/5 px-2 py-1.5 text-xs font-semibold dark:bg-white/10">
          <span>
            H₀ true
            <span className="block font-normal opacity-70">{sc.h0}</span>
          </span>
        </div>
        {cell("fp")}
        {cell("tn")}

        <div className="flex items-center rounded-md bg-black/5 px-2 py-1.5 text-xs font-semibold dark:bg-white/10">
          <span>
            H₁ true
            <span className="block font-normal opacity-70">{sc.h1}</span>
          </span>
        </div>
        {cell("tp")}
        {cell("fn")}
      </div>
      <div className="mt-3 rounded-lg border-l-4 px-3 py-2 text-sm" style={{ borderColor: CELL_COLORS[sel] }}>
        <strong>{sc.cells[sel].name}.</strong> {sc.cells[sel].story}
      </div>
      <p className="mt-2 text-sm opacity-80">{sc.verdict}</p>
      <Readouts cols={3}>
        <Readout label="Rejections" value={positives.toFixed(0)} sub={`${counts.tp.toFixed(0)} real + ${counts.fp.toFixed(0)} false`} />
        <Readout label="False discovery rate" value={pc(fdr, 0)} color={C.red} sub="false share of rejections" />
        <Readout label="Missed real effects" value={counts.fn.toFixed(counts.fn < 10 ? 1 : 0)} color={C.orange} sub={`of ${nTrue.toFixed(0)} real effects`} />
      </Readouts>
    </Figure>
  );
}

/* ---------- Figure 4: sample-size calculator ---------- */

export function SampleSizeCalculator() {
  const [delta, setDelta] = useState(2);
  const [sigma, setSigma] = useState(10);
  const [alphaV, setAlphaV] = useState("0.05");
  const [powerV, setPowerV] = useState("0.8");
  const [two, setTwo] = useState(true);

  const alpha = Number(alphaV);
  const target = Number(powerV);
  const za = normalInv(1 - (two ? alpha / 2 : alpha));
  const zb = normalInv(target);
  const nRaw = ((za + zb) ** 2 * sigma ** 2) / delta ** 2;
  const nUp = Math.max(2, Math.ceil(nRaw));
  const achieved = powerOf((delta / sigma) * Math.sqrt(nUp), alpha, two);

  const what = [
    { label: "This study", n: nRaw },
    { label: "Half the effect (δ/2)", n: ((za + zb) ** 2 * sigma ** 2) / (delta / 2) ** 2 },
    { label: "Double the noise (2σ)", n: ((za + zb) ** 2 * (2 * sigma) ** 2) / delta ** 2 },
    {
      label: "Power → 95%",
      n: ((za + normalInv(0.95)) ** 2 * sigma ** 2) / delta ** 2,
    },
    {
      label: "α → 0.01",
      n: ((normalInv(1 - (two ? 0.005 : 0.01)) + zb) ** 2 * sigma ** 2) / delta ** 2,
    },
  ];
  const maxN = Math.max(...what.map((w) => w.n));

  return (
    <Figure
      title="Sample size calculator (one group, z-test)"
      caption="Set the smallest effect worth finding, the noise, α and the power. Then compare the costs. Half the δ needs four times the n. Going from 80% to 90% power needs only about a third more."
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider label="Smallest effect worth finding δ" value={delta} onChange={setDelta} min={0.5} max={10} step={0.5} format={(v) => v.toFixed(1)} />
            <Slider label="Noise σ" value={sigma} onChange={setSigma} min={2} max={30} step={1} format={(v) => String(v)} />
          </ControlGrid>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Segmented
              label="α"
              options={[
                { value: "0.1", label: "0.10" },
                { value: "0.05", label: "0.05" },
                { value: "0.01", label: "0.01" },
              ]}
              value={alphaV}
              onChange={setAlphaV}
            />
            <Segmented
              label="Power"
              options={[
                { value: "0.7", label: "70%" },
                { value: "0.8", label: "80%" },
                { value: "0.9", label: "90%" },
                { value: "0.95", label: "95%" },
              ]}
              value={powerV}
              onChange={setPowerV}
            />
            <Segmented
              label="Test"
              options={[
                { value: "two", label: "Two-sided" },
                { value: "one", label: "One-sided" },
              ]}
              value={two ? "two" : "one"}
              onChange={(v) => setTwo(v === "two")}
            />
          </div>
        </>
      }
    >
      <div className="overflow-x-auto rounded-lg border px-3 py-2 text-center">
        <Tex>{String.raw`n \;=\; \frac{(z_{1-\alpha${two ? "/2" : ""}} + z_{1-\beta})^2\,\sigma^2}{\delta^2} \;=\; \frac{(${za.toFixed(3)} + ${zb.toFixed(3)})^2 \cdot ${sigma}^2}{${delta.toFixed(1)}^2} \;=\; ${nRaw.toFixed(1)}`}</Tex>
      </div>
      <Readouts cols={4}>
        <Readout label="Required n" value={String(nUp)} color={C.violet} sub={`rounded up from ${nRaw.toFixed(1)}`} />
        <Readout label={`z for α${two ? "/2" : ""}`} value={za.toFixed(3)} color={C.red} sub={`1 − ${two ? alpha / 2 : alpha} quantile`} />
        <Readout label="z for power" value={zb.toFixed(3)} color={C.green} sub={`${Math.round(target * 100)}% quantile`} />
        <Readout label="Power at that n" value={pc(achieved)} sub="after rounding up" />
      </Readouts>
      <div className="mt-3 space-y-1.5">
        {what.map((w) => (
          <div key={w.label} className="grid grid-cols-[11rem_1fr_4.5rem] items-center gap-2 text-xs">
            <span className="truncate">{w.label}</span>
            <div className="h-3 overflow-hidden rounded bg-black/5 dark:bg-white/10">
              <div
                className="h-full rounded"
                style={{ width: `${((100 * w.n) / maxN).toFixed(2)}%`, backgroundColor: w.label === "This study" ? C.violet : C.blue }}
              />
            </div>
            <span className="text-right tabular-nums">
              n = {Math.ceil(w.n)}
              {w.label !== "This study" && <span className="opacity-60"> ({(w.n / nRaw).toFixed(2)}×)</span>}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs opacity-70">
        To compare two equal groups, each group needs 2(z₁₋α/₂ + z₁₋β)²σ²/δ². That is twice the n above in each group, so four times as many people in total.
      </p>
    </Figure>
  );
}
