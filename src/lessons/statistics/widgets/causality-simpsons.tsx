"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { Area, Bars, FnPath, HLine, Label, Legend, Plot, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { linearFit, mean, pearson } from "@/lib/stats";
import { mulberry32, newSeed, randn, type Rng } from "@/lib/rng";
import { fmt, pct, signed } from "@/lib/format";
import { Chip, histBars } from "./_shared-b";

// ------------------------------------------------------------------
// 1. Correlation detective: name the reason behind each correlation.
// ------------------------------------------------------------------

type Cause = "confounder" | "reverse" | "selection" | "chance" | "causal";

const CAUSES: { value: Cause; label: string }[] = [
  { value: "confounder", label: "A third thing (confounder)" },
  { value: "reverse", label: "Reverse causation" },
  { value: "selection", label: "Filtered sample (collider)" },
  { value: "chance", label: "Luck: too many checks" },
  { value: "causal", label: "A real cause" },
];

const CASES: { claim: string; answer: Cause; why: string }[] = [
  {
    claim: "Days with more ice-cream sales have more drownings.",
    answer: "confounder",
    why: "Hot weather causes both: more people buy ice cream and more people swim. Compare days with the same temperature and the link goes away.",
  },
  {
    claim: "Neighbourhoods with more police officers have more crime.",
    answer: "reverse",
    why: "Cities send officers where crime is high. The arrow runs from crime to police, so this link does not tell you what extra officers would do.",
  },
  {
    claim: "A test where both groups get the same app shows 1 of 40 numbers moving, with p = 0.03 (luck alone does that 3 times in 100).",
    answer: "chance",
    why: "If you check 40 numbers and accept 5% false alarms for each, expect about 2 even when nothing changed. One out of 40 is what luck looks like.",
  },
  {
    claim: "Among startups that got money from investors, those with stronger tech teams tend to have weaker business plans.",
    answer: "selection",
    why: "Investors fund a startup when team plus plan is good enough. Funding is a result of both (a collider). Looking only at funded startups can create a negative link, even if team and plan are unrelated overall.",
  },
  {
    claim: "Users who turned on dark mode stay 30% more often than users who didn't.",
    answer: "confounder",
    why: "Keen users are the ones who explore settings, and keen users stay. Keenness causes both. Forcing dark mode on everyone would not give you 30%.",
  },
  {
    claim: "A coin-flip test of a new checkout: 1.8 more buyers per 100 (95% interval 0.9 to 2.7). The groups split as planned.",
    answer: "causal",
    why: "The coin makes the two groups alike on average in everything, seen or unseen, so the new checkout caused the gap. The interval shows how much luck could move it.",
  },
  {
    claim: "Patients who got the strongest treatment had the highest death rate.",
    answer: "confounder",
    why: "Doctors give strong treatment to the sickest patients, and the sickest die more often. How sick they are causes both, as with stone size in the kidney data below.",
  },
];

export function CorrelationDetective() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<Cause | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const c = CASES[idx];
  const right = picked === c.answer;

  function pick(v: Cause) {
    if (picked) return;
    setPicked(v);
    if (v === c.answer) setScore(score + 1);
  }

  function next() {
    if (idx === CASES.length - 1) {
      setFinished(true);
      return;
    }
    setIdx(idx + 1);
    setPicked(null);
  }

  function restart() {
    setIdx(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  }

  return (
    <Figure
      title="Game: why do these move together?"
      caption="Each headline shows two things that move together. Pick the likeliest reason, then read why. Many links in app data are not cause and effect."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Readouts cols={2}>
            <Readout label="Score" value={`${score} / ${CASES.length}`} />
            <Readout label="Case" value={`${Math.min(idx + 1, CASES.length)} of ${CASES.length}`} />
          </Readouts>
          <div className="flex-1" />
          <Button onClick={restart} variant="ghost">
            Restart
          </Button>
        </div>
      }
    >
      {finished ? (
        <div className="pi-pop rounded-xl bg-indigo-50/70 p-6 text-center ring-1 ring-indigo-100">
          <div className="text-3xl font-semibold text-zinc-900">
            {score} / {CASES.length}
          </div>
          <p className="mt-2 text-[14.5px] text-zinc-700">
            {score === CASES.length
              ? "Perfect. You found the reason behind every headline."
              : score >= 5
                ? "Strong. Look again at the ones you missed, especially third thing versus filtered sample."
                : "Try another round. Four stories explain most false links: third thing, reverse cause, filtered sample and luck."}
          </p>
          <div className="mt-4">
            <Button onClick={restart} variant="primary">
              Play again
            </Button>
          </div>
        </div>
      ) : (
        <div key={idx} className="pi-pop">
          <div className="flex gap-1.5">
            {CASES.map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < idx ? "bg-indigo-400" : i === idx ? "bg-indigo-600" : "bg-zinc-200"}`} />
            ))}
          </div>
          <blockquote className="mt-4 rounded-xl border-l-4 border-indigo-400 bg-zinc-50 px-4 py-3 text-[16px] font-medium leading-relaxed text-zinc-900">
            &ldquo;{c.claim}&rdquo;
          </blockquote>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {CAUSES.map((o) => {
              const isAns = o.value === c.answer;
              const isPick = o.value === picked;
              const style = !picked
                ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40"
                : isAns
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : isPick
                    ? "border-rose-300 bg-rose-50 text-rose-900"
                    : "border-zinc-200 bg-white opacity-50";
              return (
                <button
                  key={o.value}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => pick(o.value)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-[14px] font-medium transition-colors ${style}`}
                >
                  {o.label}
                  {picked && isAns && <span className="float-right text-emerald-600">✓</span>}
                  {picked && isPick && !isAns && <span className="float-right text-rose-600">✗</span>}
                </button>
              );
            })}
          </div>
          {picked && (
            <div className={`pi-pop mt-4 rounded-xl px-4 py-3 text-[14.5px] leading-relaxed ${right ? "bg-emerald-50 text-emerald-950" : "bg-amber-50 text-amber-950"}`}>
              <span className="font-semibold">{right ? "Correct. " : "Not quite. "}</span>
              {c.why}
              <div className="mt-3">
                <Button onClick={next} variant="primary">
                  {idx === CASES.length - 1 ? "See score" : "Next case →"}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Simpson's paradox scatter: pooled vs within-group regression.
// ------------------------------------------------------------------

const SEVERITY = ["Mild", "Moderate", "Severe", "Critical"] as const;
const SEV_COLOR = [C.blue, C.orange, C.aqua, C.yellow];
const PER_GROUP = 14;

// Fixed noise per patient; the confounding slider only moves the group centers.
const SIMPSON_BASE = (() => {
  const rng = mulberry32(7);
  const out: { g: number; zx: number; zy: number }[] = [];
  for (let g = 0; g < 4; g++)
    for (let i = 0; i < PER_GROUP; i++) {
      const zx = -1.7 + (3.4 * (i + 0.2 + 0.6 * rng())) / PER_GROUP;
      const zy = Math.max(-2.2, Math.min(2.2, randn(rng)));
      out.push({ g, zx, zy });
    }
  return out;
})();

// Dose x: higher severity -> higher dose (2.4 mg per level, scaled by s).
// Recovery y: +2 points per mg (the true effect), -10 per severity level (scaled by s).
function simpsonData(s: number) {
  return SIMPSON_BASE.map((p) => {
    const x = 2.5 + 2.4 * s * p.g + p.zx;
    return { g: p.g, x, y: 40 + 2 * x - 10 * s * p.g + 1.6 * p.zy };
  });
}

export function SimpsonsScatter() {
  const [view, setView] = useState<"pooled" | "groups">("pooled");
  const [s, setS] = useState(1);
  const pts = useMemo(() => simpsonData(s), [s]);
  const pooled = linearFit(
    pts.map((p) => p.x),
    pts.map((p) => p.y),
  );
  const groups = [0, 1, 2, 3].map((g) => {
    const gp = pts.filter((p) => p.g === g);
    const xs = gp.map((p) => p.x);
    const ys = gp.map((p) => p.y);
    return { fit: linearFit(xs, ys), x0: Math.min(...xs), x1: Math.max(...xs), mx: mean(xs), my: mean(ys) };
  });
  const within = mean(groups.map((g) => g.fit.slope));
  const strat = view === "groups";

  const story = strat
    ? `In every severity group, more dose means better recovery (about ${signed(within, 1)} points per mg). ${
        pooled.slope < 0
          ? "The all-patients line goes down because sicker patients get bigger doses and also recover less. Severity is a confounder: it causes both the dose and the result."
          : "When severity matters little, the all-patients line still goes up, only flatter. It is pulled down, but not enough to turn round."
      }`
    : pooled.slope < 0
      ? `If you ignore severity, each extra mg goes with ${fmt(-pooled.slope, 1)} fewer recovery points. It looks as if you should stop the drug. Now split by severity.`
      : `With the slider at ${fmt(s, 2)}, the all-patients slope is ${signed(pooled.slope, 2)}: still not below zero. Drag it up and watch the slope fall below zero.`;

  return (
    <Figure
      title="Simpson's paradox: the trend that flips"
      caption={
        <>
          Every dot is a patient. Switch between ignoring severity and splitting by it, then drag the slider. The slope inside each group never changes:
          the drug really helps. Yet the all-patients slope goes from up to down as sicker patients get higher doses.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: "pooled", label: "Ignore severity" },
                { value: "groups", label: "Split by severity" },
              ]}
            />
            <Slider
              label="How much severity affects dose and recovery"
              value={s}
              min={0}
              max={1}
              step={0.01}
              onChange={setS}
              format={(v) => fmt(v, 2)}
              hint="0 = dose ignores severity; 1 = doctors dose by severity"
            />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Slope, all patients" value={signed(pooled.slope, 2)} color={C.ink} sub="recovery points per mg" />
            <Readout label="Slope inside groups" value={signed(within, 2)} color={C.blue} sub="average of the 4 groups" />
            <Readout
              label="Verdict if you ignore severity"
              value={pooled.slope < 0 ? "Drug hurts" : "Drug helps"}
              sub={pooled.slope < 0 ? "wrong: severity misleads" : within > 0 ? "right direction" : ""}
            />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot x={[0, 12.2]} y={[20, 54]} height={380} xLabel="Dose (mg)" yLabel="Recovery score" ariaLabel="Dots of dose against recovery, with one line for all patients and one for each severity group">
          {(sc) => (
            <>
              {strat && (
                <g className="pi-pop">
                  {groups.slice(0, -1).map((g, i) => (
                    <Seg key={`m${i}`} s={sc} x1={g.mx} y1={g.my} x2={groups[i + 1].mx} y2={groups[i + 1].my} color={C.muted} dash="2 5" width={2} />
                  ))}
                </g>
              )}
              {pts.map((p, i) => (
                <circle
                  key={i}
                  cx={sc.x(p.x)}
                  cy={sc.y(p.y)}
                  r={4.6}
                  stroke="#fff"
                  strokeWidth={1.2}
                  style={{ fill: strat ? SEV_COLOR[p.g] : C.faint, transition: "fill 450ms ease", transitionDelay: `${p.g * 90}ms` }}
                />
              ))}
              <g style={{ opacity: strat ? 1 : 0, transition: "opacity 400ms ease" }}>
                {groups.map((g, i) => (
                  <Seg
                    key={`g${i}`}
                    s={sc}
                    x1={g.x0 - 0.2}
                    y1={g.fit.intercept + g.fit.slope * (g.x0 - 0.2)}
                    x2={g.x1 + 0.2}
                    y2={g.fit.intercept + g.fit.slope * (g.x1 + 0.2)}
                    color={SEV_COLOR[i]}
                    width={3}
                  />
                ))}
                {groups.map((g, i) => (
                  <g key={`d${i}`}>
                    <rect x={sc.x(g.mx) - 5} y={sc.y(g.my) - 5} width={10} height={10} transform={`rotate(45 ${sc.x(g.mx)} ${sc.y(g.my)})`} fill={SEV_COLOR[i]} stroke={C.ink} strokeWidth={1.2} />
                  </g>
                ))}
              </g>
              <g style={{ opacity: strat ? 0.45 : 1, transition: "opacity 400ms ease" }}>
                <FnPath s={sc} f={(x) => pooled.intercept + pooled.slope * x} color={C.ink} width={strat ? 2 : 3} dash={strat ? "7 6" : undefined} />
              </g>
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={
          strat
            ? [
                ...SEVERITY.map((n, i) => ({ label: n, color: SEV_COLOR[i], shape: "dot" as const })),
                { label: "Group mean (◆)", color: C.muted, dash: true },
                { label: "All-patients line", color: C.ink, dash: true },
              ]
            : [
                { label: "Patient", color: C.faint, shape: "dot" as const },
                { label: "Best line, all patients", color: C.ink },
              ]
        }
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. The kidney-stone table: overall, stratified, adjusted.
// ------------------------------------------------------------------

type Size = "small" | "large";
type Arm = "A" | "B";
const KS: Record<Arm, Record<Size, [number, number]>> = {
  A: { small: [81, 87], large: [192, 263] },
  B: { small: [234, 270], large: [55, 80] },
};
const ARM_COLOR: Record<Arm, string> = { A: C.blue, B: C.orange };
const ARM_NAME: Record<Arm, string> = { A: "A · open surgery", B: "B · keyhole (PCNL)" };

const KS_RATE = (arm: Arm, size: Size) => KS[arm][size][0] / KS[arm][size][1];
const KS_N = (arm: Arm) => KS[arm].small[1] + KS[arm].large[1];
const KS_OVERALL = (arm: Arm) => (KS[arm].small[0] + KS[arm].large[0]) / KS_N(arm);
const KS_TOTAL = KS_N("A") + KS_N("B");
const W_SMALL = (KS.A.small[1] + KS.B.small[1]) / KS_TOTAL;
const W_LARGE = 1 - W_SMALL;
const KS_ADJ = (arm: Arm) => W_SMALL * KS_RATE(arm, "small") + W_LARGE * KS_RATE(arm, "large");

type KsPatient = { size: Size; ok: boolean };
function ksPatients(arm: Arm): KsPatient[] {
  const out: KsPatient[] = [];
  for (const size of ["small", "large"] as const) {
    const [ok, n] = KS[arm][size];
    for (let i = 0; i < n; i++) out.push({ size, ok: i < ok });
  }
  return out;
}

const COLS = 25;
const PITCH = 10.5;
const CELL = 8.5;
const PANEL_W = COLS * PITCH;
const LABEL_H = 18;

function ksLayout(arm: Arm, split: boolean): [number, number][] {
  const ps = ksPatients(arm);
  if (!split) {
    // Rank: successes first; within each, small stones first.
    const order = ps
      .map((p, i) => ({ p, i }))
      .sort((a, b) => Number(b.p.ok) - Number(a.p.ok) || (a.p.size === b.p.size ? 0 : a.p.size === "small" ? -1 : 1));
    const pos: [number, number][] = new Array(ps.length);
    order.forEach((o, k) => {
      pos[o.i] = [(k % COLS) * PITCH, LABEL_H + Math.floor(k / COLS) * PITCH];
    });
    return pos;
  }
  const nSmall = KS[arm].small[1];
  const smallRows = Math.ceil(nSmall / COLS);
  const largeTop = LABEL_H + smallRows * PITCH + 14 + LABEL_H;
  return ps.map((p, i) => {
    const k = p.size === "small" ? i : i - nSmall;
    const top = p.size === "small" ? LABEL_H : largeTop;
    return [(k % COLS) * PITCH, top + Math.floor(k / COLS) * PITCH] as [number, number];
  });
}

function cellFill(arm: Arm, p: KsPatient) {
  if (p.ok) return p.size === "large" ? ARM_COLOR[arm] : mix(ARM_COLOR[arm], "#ffffff", 0.5);
  return p.size === "large" ? "#c4c4cc" : "#e8e8ec";
}

type KsView = "overall" | "split" | "adjusted";

function WaffleLabels({ arm, view }: { arm: Arm; view: KsView }) {
  const split = view !== "overall";
  const smallRows = Math.ceil(KS[arm].small[1] / COLS);
  const largeTop = LABEL_H + smallRows * PITCH + 14 + LABEL_H;
  const [okS, nS] = KS[arm].small;
  const [okL, nL] = KS[arm].large;
  return (
    <g fontSize={11.5} fontWeight={600} fill={C.text}>
      <text x={0} y={12} style={{ opacity: split ? 0 : 1, transition: "opacity 300ms" }}>
        All {KS_N(arm)} patients · {okS + okL}/{KS_N(arm)} = {pct(KS_OVERALL(arm))}
      </text>
      <text x={0} y={12} style={{ opacity: split ? 1 : 0, transition: "opacity 300ms" }}>
        Small stones · {okS}/{nS} = {pct(okS / nS)}
      </text>
      <text x={0} y={largeTop - 6} style={{ opacity: split ? 1 : 0, transition: "opacity 300ms" }}>
        Large stones · {okL}/{nL} = {pct(okL / nL)}
      </text>
    </g>
  );
}

export function KidneyStones() {
  const [view, setView] = useState<KsView>("overall");
  const split = view !== "overall";
  const layouts = useMemo(
    () => ({
      A: ksLayout("A", split),
      B: ksLayout("B", split),
    }),
    [split],
  );
  const patients = useMemo(() => ({ A: ksPatients("A"), B: ksPatients("B") }), []);
  const largeShare = (arm: Arm) => KS[arm].large[1] / KS_N(arm);

  const rows: { key: string; label: string; a: number; b: number; active: boolean }[] = [
    { key: "overall", label: "All patients", a: KS_OVERALL("A"), b: KS_OVERALL("B"), active: view === "overall" },
    { key: "small", label: "Small stones", a: KS_RATE("A", "small"), b: KS_RATE("B", "small"), active: view === "split" },
    { key: "large", label: "Large stones", a: KS_RATE("A", "large"), b: KS_RATE("B", "large"), active: view === "split" },
    { key: "adj", label: "Same mix (adjusted)", a: KS_ADJ("A"), b: KS_ADJ("B"), active: view === "adjusted" },
  ];

  const story =
    view === "overall"
      ? `With everyone added together, B wins: ${pct(KS_OVERALL("B"))} success vs ${pct(KS_OVERALL("A"))} for A. Many people would pick B. Now split by stone size.`
      : view === "split"
        ? `A wins for small stones AND for large stones. Look at who got what: ${pct(largeShare("A"), 0)} of A's patients had large (harder) stones vs ${pct(
            largeShare("B"),
            0,
          )} of B's. B's overall rate looks good because B had easier cases.`
        : `Give both treatments the same mix (${pct(W_SMALL, 0)} small, ${pct(W_LARGE, 0)} large, the mix of all 700 patients) and A wins, ${pct(
            KS_ADJ("A"),
          )} vs ${pct(KS_ADJ("B"))}. This fair average is the backdoor adjustment formula.`;

  const H = LABEL_H + 15 * PITCH + 14 + LABEL_H + 6;

  return (
    <Figure
      title="The kidney-stone data (Charig et al., 1986)"
      caption={
        <>
          Each square is one patient: colored means the treatment worked, gray means it failed. Darker squares are large stones. Switch views. The overall
          and split results disagree because stone size affected both the choice of treatment and the chance of success.
        </>
      }
      controls={
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: "overall", label: "All together" },
            { value: "split", label: "Split by stone size" },
            { value: "adjusted", label: "Same mix (adjusted)" },
          ]}
        />
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 overflow-x-auto">
        <svg viewBox={`-4 -4 ${PANEL_W * 2 + 48} ${H + 30}`} className="block h-auto w-full min-w-[480px]" role="img" aria-label="Grids of squares, one square for each of 350 patients per treatment">
          {(["A", "B"] as const).map((arm, ai) => (
            <g key={arm} transform={`translate(${ai * (PANEL_W + 40)} 22)`}>
              <text x={0} y={-8} fontSize={13} fontWeight={700} fill={ARM_COLOR[arm]}>
                {ARM_NAME[arm]}
              </text>
              <WaffleLabels arm={arm} view={view} />
              {patients[arm].map((p, i) => {
                const [x, y] = layouts[arm][i];
                return (
                  <rect
                    key={i}
                    width={CELL}
                    height={CELL}
                    rx={1.8}
                    fill={cellFill(arm, p)}
                    style={{
                      transform: `translate(${x}px, ${y}px)`,
                      transition: "transform 750ms cubic-bezier(.2,.8,.2,1)",
                      transitionDelay: `${(i % COLS) * 9}ms`,
                    }}
                  />
                );
              })}
            </g>
          ))}
        </svg>
      </div>
      <Legend
        className="mt-1"
        items={[
          { label: "A succeeded", color: ARM_COLOR.A, shape: "box" },
          { label: "B succeeded", color: ARM_COLOR.B, shape: "box" },
          { label: "Failed", color: "#c4c4cc", shape: "box" },
          { label: "Light = small stone", color: mix(C.blue, "#ffffff", 0.5), shape: "box" },
          { label: "Dark = large stone", color: C.blue, shape: "box" },
        ]}
      />
      <div className="mt-4 space-y-2">
        {rows.map((r) => {
          const aWins = r.a > r.b;
          return (
            <div key={r.key} className={`grid grid-cols-[8.5rem_1fr] items-center gap-3 rounded-lg px-2 py-1.5 transition-opacity duration-300 sm:grid-cols-[12rem_1fr] ${r.active ? "bg-indigo-50/60 opacity-100 ring-1 ring-indigo-100" : "opacity-45"}`}>
              <div className="text-[12.5px] font-semibold text-zinc-700">{r.label}</div>
              <div className="space-y-1">
                {(["A", "B"] as const).map((arm) => {
                  const v = arm === "A" ? r.a : r.b;
                  const win = arm === "A" ? aWins : !aWins;
                  return (
                    <div key={arm} className="flex items-center gap-2">
                      <span className="w-4 text-[11px] font-bold" style={{ color: ARM_COLOR[arm] }}>
                        {arm}
                      </span>
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-zinc-100">
                        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${v * 100}%`, background: ARM_COLOR[arm] }} />
                      </div>
                      <span className="w-16 text-right font-mono text-[12px] tabular-nums text-zinc-800">
                        {pct(v)} {win ? "✓" : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Causal graph explorer: click nodes to condition, see which paths stay open.
// ------------------------------------------------------------------

type DagNode = { id: string; sub: string; x: number; y: number };
type Dag = { nodes: DagNode[]; edges: [string, string][]; x: string; y: string; goal: string };
type DagKey = "confounder" | "mediator" | "collider" | "puzzle";

const DAGS: Record<DagKey, Dag> = {
  confounder: {
    nodes: [
      { id: "X", sub: "Drug dose", x: 140, y: 250 },
      { id: "Y", sub: "Recovery", x: 460, y: 250 },
      { id: "Z", sub: "Severity", x: 300, y: 85 },
    ],
    edges: [
      ["Z", "X"],
      ["Z", "Y"],
      ["X", "Y"],
    ],
    x: "X",
    y: "Y",
    goal: "Find the effect of the drug on recovery.",
  },
  mediator: {
    nodes: [
      { id: "X", sub: "Welcome email", x: 120, y: 245 },
      { id: "M", sub: "Week-1 visits", x: 300, y: 85 },
      { id: "Y", sub: "30-day retention", x: 480, y: 245 },
    ],
    edges: [
      ["X", "M"],
      ["M", "Y"],
      ["X", "Y"],
    ],
    x: "X",
    y: "Y",
    goal: "Find the TOTAL effect of the email on staying (retention).",
  },
  collider: {
    nodes: [
      { id: "X", sub: "Coding skill", x: 130, y: 95 },
      { id: "Y", sub: "Charm", x: 470, y: 95 },
      { id: "H", sub: "Got hired", x: 300, y: 250 },
    ],
    edges: [
      ["X", "H"],
      ["Y", "H"],
    ],
    x: "X",
    y: "Y",
    goal: "Is coding skill linked to charm? (Truth: neither causes the other.)",
  },
  puzzle: {
    nodes: [
      { id: "Z1", sub: "", x: 120, y: 70 },
      { id: "Z2", sub: "", x: 480, y: 70 },
      { id: "Z3", sub: "", x: 300, y: 160 },
      { id: "X", sub: "Treatment", x: 120, y: 270 },
      { id: "Y", sub: "Outcome", x: 480, y: 270 },
    ],
    edges: [
      ["Z1", "X"],
      ["Z1", "Z3"],
      ["Z2", "Z3"],
      ["Z2", "Y"],
      ["Z3", "X"],
      ["Z3", "Y"],
      ["X", "Y"],
    ],
    x: "X",
    y: "Y",
    goal: "Control for as few dots as you can to block every backdoor path.",
  },
};

type PathKind = "causal" | "backdoor" | "noncausal";
type PathInfo = { nodes: string[]; edgeKeys: string[]; kind: PathKind; open: boolean; reason: string; arrows: string };

const hasEdge = (d: Dag, a: string, b: string) => d.edges.some(([u, v]) => u === a && v === b);

function descendantsOf(d: Dag, v: string): Set<string> {
  const out = new Set<string>();
  const stack = [v];
  while (stack.length) {
    const cur = stack.pop() as string;
    for (const [a, b] of d.edges)
      if (a === cur && !out.has(b)) {
        out.add(b);
        stack.push(b);
      }
  }
  return out;
}

function allPaths(d: Dag): string[][] {
  const adj = new Map<string, string[]>();
  for (const n of d.nodes) adj.set(n.id, []);
  for (const [u, v] of d.edges) {
    adj.get(u)?.push(v);
    adj.get(v)?.push(u);
  }
  const out: string[][] = [];
  const walk = (path: string[]) => {
    const last = path[path.length - 1];
    if (last === d.y) {
      out.push(path);
      return;
    }
    for (const nb of adj.get(last) ?? []) if (!path.includes(nb)) walk([...path, nb]);
  };
  walk([d.x]);
  return out;
}

function analyzePaths(d: Dag, cond: ReadonlySet<string>): PathInfo[] {
  return allPaths(d)
    .map((nodes) => {
      const fwd = nodes.slice(1).map((b, i) => hasEdge(d, nodes[i], b));
      const edgeKeys = nodes.slice(1).map((b, i) => (fwd[i] ? `${nodes[i]}>${b}` : `${b}>${nodes[i]}`));
      const kind: PathKind = fwd.every(Boolean) ? "causal" : !fwd[0] ? "backdoor" : "noncausal";
      let open = true;
      let reason = kind === "causal" ? "open: carries the real effect" : "open: carries a false link";
      let opened = "";
      for (let i = 1; i < nodes.length - 1; i++) {
        const v = nodes[i];
        const collider = fwd[i - 1] && !fwd[i];
        if (collider) {
          const desc = descendantsOf(d, v);
          const active = cond.has(v) || [...desc].some((w) => cond.has(w));
          if (!active) {
            open = false;
            reason = `blocked: ${v} is a collider and you did not control for it`;
            break;
          }
          opened = v;
        } else if (cond.has(v)) {
          open = false;
          reason = `blocked: you controlled for ${v}`;
          break;
        }
      }
      if (open && opened) reason = `open: controlling for collider ${opened} opened it`;
      const arrows = nodes.map((n, i) => (i === 0 ? n : `${fwd[i - 1] ? "→" : "←"} ${n}`)).join(" ");
      return { nodes, edgeKeys, kind, open, reason, arrows };
    })
    .sort((a, b) => (a.kind === "causal" ? 0 : 1) - (b.kind === "causal" ? 0 : 1) || a.nodes.length - b.nodes.length);
}

const NODE_R = 25;

function DagEdge({ x1, y1, x2, y2, color, width, dash, flow }: { x1: number; y1: number; x2: number; y2: number; color: string; width: number; dash?: string; flow: boolean }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const sx = x1 + ux * (NODE_R + 3);
  const sy = y1 + uy * (NODE_R + 3);
  const ex = x2 - ux * (NODE_R + 5);
  const ey = y2 - uy * (NODE_R + 5);
  const h = 12;
  const bx = ex - ux * h;
  const by = ey - uy * h;
  const w = 6.5;
  return (
    <g>
      <line x1={sx} y1={sy} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={flow ? "9 6" : dash} strokeLinecap="round" style={{ transition: "stroke 300ms" }}>
        {flow && <animate attributeName="stroke-dashoffset" from="30" to="0" dur="0.9s" repeatCount="indefinite" />}
      </line>
      <path d={`M${ex},${ey}L${bx - uy * w},${by + ux * w}L${bx + uy * w},${by - ux * w}Z`} fill={color} style={{ transition: "fill 300ms" }} />
    </g>
  );
}

export function ConfounderDag() {
  const [key, setKey] = useState<DagKey>("confounder");
  const [cond, setCond] = useState<string[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const d = DAGS[key];
  const condSet = useMemo(() => new Set(cond), [cond]);
  const paths = useMemo(() => analyzePaths(d, condSet), [d, condSet]);
  const pos = useMemo(() => new Map(d.nodes.map((n) => [n.id, n])), [d]);
  const descX = useMemo(() => descendantsOf(d, d.x), [d]);

  function choose(k: DagKey) {
    setKey(k);
    setCond([]);
    setHover(null);
  }

  function toggle(id: string) {
    if (id === d.x || id === d.y) return;
    setCond(cond.includes(id) ? cond.filter((c) => c !== id) : [...cond, id]);
  }

  function onKey(e: KeyboardEvent<SVGGElement>, id: string) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle(id);
    }
  }

  const spuriousOpen = paths.filter((p) => p.kind !== "causal" && p.open);
  const causalBlocked = paths.filter((p) => p.kind === "causal" && !p.open);
  const overControl = cond.filter((v) => descX.has(v));
  const verdict =
    spuriousOpen.length > 0
      ? {
          tone: "red" as const,
          head: "Biased (wrong answer)",
          text: `${spuriousOpen.length} false path${spuriousOpen.length > 1 ? "s are" : " is"} open (${spuriousOpen.map((p) => p.arrows).join(";  ")}). The link between X and Y mixes the real effect with a false one.`,
        }
      : overControl.length > 0
        ? {
            tone: "amber" as const,
            head: "Controlled too much",
            text: `${overControl.join(", ")} is caused by X. Controlling for it ${causalBlocked.length ? "blocks part of the very effect you want to measure" : "can bend the answer"}.`,
          }
        : {
            tone: "green" as const,
            head: "Unbiased",
            text:
              paths.some((p) => p.kind === "causal")
                ? `Every false path is blocked${cond.length ? ` by {${cond.join(", ")}}` : ""}, so the link left between X and Y is the real effect.`
                : "No open path joins X and Y, so they show no link, which is correct.",
          };

  const edgeState = (k: string) => {
    if (hover !== null && paths[hover]?.edgeKeys.includes(k)) {
      const p = paths[hover];
      return p.open ? (p.kind === "causal" ? "causal" : "spurious") : "blocked-hl";
    }
    if (spuriousOpen.some((p) => p.edgeKeys.includes(k))) return "spurious";
    if (paths.some((p) => p.kind === "causal" && p.open && p.edgeKeys.includes(k))) return "causal";
    return "idle";
  };

  return (
    <Figure
      title="Causal graph: block the backdoor paths"
      caption={
        <>
          Click a dot to <strong>control for</strong> it; it turns into a box. Red moving arrows are open false paths. Green arrows carry the real
          effect. Point at a path in the list to trace it. In the puzzle, controlling for Z3 alone is a trap: Z3 is also a collider.
        </>
      }
      controls={
        <Segmented
          label="Graph"
          value={key}
          onChange={choose}
          options={[
            { value: "confounder", label: "Confounder" },
            { value: "mediator", label: "Mediator" },
            { value: "collider", label: "Collider" },
            { value: "puzzle", label: "Puzzle" },
          ]}
        />
      }
    >
      <div className="rounded-xl bg-zinc-50 px-4 py-2.5 text-[13.5px] text-zinc-700 ring-1 ring-zinc-200">
        <span className="font-semibold text-zinc-900">Goal:</span> {d.goal}
      </div>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg viewBox="0 0 600 330" className="block h-auto w-full" role="img" aria-label="Causal graph. Click dots to control for them.">
            {d.edges.map(([u, v]) => {
              const a = pos.get(u);
              const b = pos.get(v);
              if (!a || !b) return null;
              const st = edgeState(`${u}>${v}`);
              const color = st === "spurious" ? C.red : st === "causal" ? C.aqua : st === "blocked-hl" ? C.muted : "#b4b4bc";
              return (
                <DagEdge
                  key={`${u}>${v}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  color={color}
                  width={st === "idle" ? 2 : 3.2}
                  dash={st === "blocked-hl" ? "3 5" : undefined}
                  flow={st === "spurious" || st === "causal"}
                />
              );
            })}
            {d.nodes.map((n) => {
              const isEnd = n.id === d.x || n.id === d.y;
              const on = condSet.has(n.id);
              return (
                <g
                  key={n.id}
                  role="button"
                  tabIndex={isEnd ? -1 : 0}
                  aria-pressed={on}
                  aria-label={`${n.id}${n.sub ? ` (${n.sub})` : ""}${isEnd ? "" : on ? ", controlled. Click to release." : ". Click to control for it."}`}
                  onClick={() => toggle(n.id)}
                  onKeyDown={(e) => onKey(e, n.id)}
                  style={{ cursor: isEnd ? "default" : "pointer", outline: "none" }}
                >
                  {on ? (
                    <rect x={n.x - NODE_R - 3} y={n.y - NODE_R - 3} width={2 * NODE_R + 6} height={2 * NODE_R + 6} rx={8} fill="#eef2ff" stroke={C.indigo} strokeWidth={2.5} className="pi-pop" />
                  ) : (
                    <circle cx={n.x} cy={n.y} r={NODE_R} fill={isEnd ? (n.id === d.x ? "#e8f1fd" : "#fef0e8") : "#ffffff"} stroke={isEnd ? (n.id === d.x ? C.blue : C.orange) : C.text} strokeWidth={2} />
                  )}
                  <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.ink}>
                    {n.id}
                  </text>
                  {n.sub && (
                    <text x={n.x} y={n.y + NODE_R + 18} textAnchor="middle" fontSize={12} fill={C.text} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
                      {n.sub}
                    </text>
                  )}
                  {!isEnd && (
                    <text x={n.x} y={n.y - NODE_R - 9} textAnchor="middle" fontSize={10} fill={on ? C.indigo : C.faint} fontWeight={600}>
                      {on ? "controlled" : "click"}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="min-w-0">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Paths between X and Y</div>
          <ul className="space-y-1.5">
            {paths.map((p, i) => (
              <li
                key={p.arrows}
                tabIndex={0}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className={`rounded-lg border px-3 py-2 text-[13px] transition-colors ${hover === i ? "border-indigo-300 bg-indigo-50/60" : "border-zinc-200 bg-white"}`}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[13px] font-semibold text-zinc-900">{p.arrows}</span>
                  <span className="flex-1" />
                  <Chip tone={p.kind === "causal" ? "green" : "zinc"}>{p.kind === "causal" ? "causal" : p.kind === "backdoor" ? "backdoor" : "not causal"}</Chip>
                  <Chip tone={p.open ? (p.kind === "causal" ? "green" : "red") : "zinc"}>{p.open ? "open" : "blocked"}</Chip>
                </div>
                <div className="mt-0.5 text-[12px] text-zinc-500">{p.reason}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div
        className={`pi-pop mt-3 rounded-xl px-4 py-3 text-[14px] leading-relaxed ring-1 ${
          verdict.tone === "red" ? "bg-rose-50 text-rose-950 ring-rose-200" : verdict.tone === "amber" ? "bg-amber-50 text-amber-950 ring-amber-200" : "bg-emerald-50 text-emerald-950 ring-emerald-200"
        }`}
        key={`${key}-${cond.join(",")}`}
      >
        <span className="font-semibold">{verdict.head}. </span>
        {verdict.text}
        {key === "puzzle" && verdict.tone === "green" && <span className="font-semibold"> Solved{cond.length === 2 ? " with a minimal set" : ""}!</span>}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Randomization breaks confounding: the same patients, two assignment rules.
// ------------------------------------------------------------------

const N_PATIENTS = 60;
const TRUE_EFFECT = 5;

type SimPatient = { severe: boolean; tObs: boolean; tRct: boolean };
type Study = { patients: SimPatient[]; obs: number; rct: number };

function runStudy(rng: Rng): Study {
  const patients: SimPatient[] = [];
  const acc = { o1: 0, n1: 0, o0: 0, n0: 0, r1: 0, m1: 0, r0: 0, m0: 0 };
  for (let i = 0; i < N_PATIENTS; i++) {
    const severe = rng() < 0.5;
    const tObs = rng() < (severe ? 0.8 : 0.2);
    const tRct = rng() < 0.5;
    const base = 60 - 15 * (severe ? 1 : 0) + randn(rng, 0, 6);
    const yObs = base + (tObs ? TRUE_EFFECT : 0);
    const yRct = base + (tRct ? TRUE_EFFECT : 0);
    if (tObs) {
      acc.o1 += yObs;
      acc.n1++;
    } else {
      acc.o0 += yObs;
      acc.n0++;
    }
    if (tRct) {
      acc.r1 += yRct;
      acc.m1++;
    } else {
      acc.r0 += yRct;
      acc.m0++;
    }
    patients.push({ severe, tObs, tRct });
  }
  const obs = acc.n1 && acc.n0 ? acc.o1 / acc.n1 - acc.o0 / acc.n0 : NaN;
  const rct = acc.m1 && acc.m0 ? acc.r1 / acc.m1 - acc.r0 / acc.m0 : NaN;
  return { patients, obs, rct };
}

const FIRST_STUDY = runStudy(mulberry32(2024));

function ArmRow({ label, ps, color }: { label: string; ps: SimPatient[]; color: string }) {
  const sorted = ps.slice().sort((a, b) => Number(b.severe) - Number(a.severe));
  const share = ps.length ? ps.filter((p) => p.severe).length / ps.length : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[12px]">
        <span className="font-semibold" style={{ color }}>
          {label} <span className="font-normal text-zinc-500">(n = {ps.length})</span>
        </span>
        <span className="font-mono tabular-nums text-zinc-700">{pct(share, 0)} severe</span>
      </div>
      <div className="mt-1 flex min-h-[1.5rem] flex-wrap gap-[3px]">
        {sorted.map((p, i) => (
          <span key={i} className="pi-pop size-2.5 rounded-full" style={{ background: p.severe ? C.magenta : C.aqua }} />
        ))}
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${share * 100}%`, background: C.magenta }} />
      </div>
    </div>
  );
}

function DesignPanel({ title, study, which, color }: { title: string; study: Study; which: "obs" | "rct"; color: string }) {
  const treated = study.patients.filter((p) => (which === "obs" ? p.tObs : p.tRct));
  const control = study.patients.filter((p) => !(which === "obs" ? p.tObs : p.tRct));
  const est = which === "obs" ? study.obs : study.rct;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3">
      <div className="text-[13px] font-semibold" style={{ color }}>
        {title}
      </div>
      <div className="mt-2 space-y-3">
        <ArmRow label="Treated" ps={treated} color={C.ink} />
        <ArmRow label="Untreated" ps={control} color={C.ink} />
      </div>
      <div className="mt-3 flex items-baseline justify-between border-t border-zinc-100 pt-2 text-[12.5px]">
        <span className="text-zinc-600">Estimated effect (treated − untreated)</span>
        <span className="font-mono text-[15px] font-semibold tabular-nums" style={{ color }}>
          {signed(est, 1)}
        </span>
      </div>
    </div>
  );
}

export function RandomizationSim() {
  const [obs, setObs] = useState<number[]>([FIRST_STUDY.obs]);
  const [rct, setRct] = useState<number[]>([FIRST_STUDY.rct]);
  const [last, setLast] = useState<Study>(FIRST_STUDY);
  const [queue, setQueue] = useState(0);

  function addStudies(k: number) {
    const rng = mulberry32(newSeed());
    const batch = Array.from({ length: k }, () => runStudy(rng));
    setObs([...obs, ...batch.map((b) => b.obs).filter(Number.isFinite)]);
    setRct([...rct, ...batch.map((b) => b.rct).filter(Number.isFinite)]);
    setLast(batch[batch.length - 1]);
  }

  useInterval(queue > 0, 45, () => {
    const k = Math.min(5, queue);
    addStudies(k);
    setQueue(queue - k);
  });

  const bObs = histBars(obs, -16, 16, 32, false, C.orange);
  const bRct = histBars(rct, -16, 16, 32, false, C.blue);
  const ymax = Math.max(4, ...bObs.map((b) => b.y), ...bRct.map((b) => b.y)) * 1.12;
  const harmful = obs.filter((v) => v < 0).length / Math.max(1, obs.length);

  return (
    <Figure
      title="Simulation: why a coin flip works"
      caption={
        <>
          Each study splits 60 patients two ways. About half are severe (pink), which lowers recovery by 15 points. The drug adds 5 for everyone. A
          doctor treats severe patients 80% of the time and mild ones 20%, so the treated group is mostly pink and the drug usually looks harmful. A
          coin balances severity, and everything else, on average.
        </>
      }
      controls={
        <div className="space-y-4">
          <Readouts cols={4}>
            <Readout label="Studies run" value={obs.length} />
            <Readout label="Doctor decides: avg" value={signed(mean(obs), 2)} color={C.orange} />
            <Readout label="Coin flip: avg" value={signed(mean(rct), 2)} color={C.blue} />
            <Readout label="Doctor studies saying 'harmful'" value={pct(harmful, 0)} sub={`true effect ${signed(TRUE_EFFECT, 0)}`} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => addStudies(1)} disabled={queue > 0}>
              Run 1 study
            </Button>
            <Button onClick={() => setQueue(200)} variant="primary" disabled={queue > 0}>
              Run 200 studies
            </Button>
            <div className="flex-1" />
            <Button
              onClick={() => {
                setQueue(0);
                setObs([FIRST_STUDY.obs]);
                setRct([FIRST_STUDY.rct]);
                setLast(FIRST_STUDY);
              }}
              variant="ghost"
            >
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <DesignPanel title="Doctor decides (observational)" study={last} which="obs" color={C.orange} />
        <DesignPanel title="Coin flip (randomized)" study={last} which="rct" color={C.blue} />
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Severe patient", color: C.magenta, shape: "dot" },
          { label: "Mild patient", color: C.aqua, shape: "dot" },
        ]}
      />
      <div className="mt-4">
        <Plot x={[-16, 16]} y={[0, ymax]} height={250} xLabel="Effect found in one study" yLabel="Studies" ariaLabel="Bars showing how often each effect was found, for the doctor and for the coin">
          {(s) => (
            <>
              <Bars s={s} data={bObs} opacity={0.6} gap={1} />
              <Bars s={s} data={bRct} opacity={0.6} gap={1} />
              <VLine s={s} x={TRUE_EFFECT} color={C.ink} dash="" width={2} />
              <VLine s={s} x={0} color={C.faint} />
              <Label s={s} x={TRUE_EFFECT} y={ymax * 0.93} dx={6} color={C.ink} size={11.5}>
                true effect +5
              </Label>
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: "Doctor decides", color: C.orange, shape: "box" },
            { label: "Coin flip", color: C.blue, shape: "box" },
            { label: "True effect", color: C.ink },
          ]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 6. Collider bias (Berkson's paradox): selecting on a common effect.
// ------------------------------------------------------------------

const PEOPLE = (() => {
  const rng = mulberry32(99);
  return Array.from({ length: 360 }, () => [randn(rng), randn(rng)] as [number, number]);
})();

export function ColliderSelection() {
  const [t, setT] = useState(1.3);
  const [onlyFamous, setOnlyFamous] = useState(false);
  const famous = useMemo(() => PEOPLE.filter(([a, b]) => a + b > t), [t]);
  const allFit = useMemo(
    () =>
      linearFit(
        PEOPLE.map((p) => p[0]),
        PEOPLE.map((p) => p[1]),
      ),
    [],
  );
  const rAll = useMemo(
    () =>
      pearson(
        PEOPLE.map((p) => p[0]),
        PEOPLE.map((p) => p[1]),
      ),
    [],
  );
  const ok = famous.length >= 3;
  const famFit = ok
    ? linearFit(
        famous.map((p) => p[0]),
        famous.map((p) => p[1]),
      )
    : null;
  const rFam = ok
    ? pearson(
        famous.map((p) => p[0]),
        famous.map((p) => p[1]),
      )
    : NaN;

  return (
    <Figure
      title="Collider bias: a filter creates a link"
      caption={
        <>
          360 made-up people, with talent and looks unrelated. You are famous when talent plus looks passes a bar (drag the handle or the slider). Among
          the famous the two are <strong>negatively</strong> linked: with little talent you must have looks. Fame is a collider (talent → fame ← looks).
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Fame bar: talent + looks >" value={t} min={-1} max={2.8} step={0.05} onChange={setT} format={(v) => fmt(v, 2)} />
            <div className="flex items-end">
              <Toggle label="Show only famous people" checked={onlyFamous} onChange={setOnlyFamous} />
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Correlation r, everyone" value={fmt(rAll, 2)} color={C.blue} sub="near 0: no link" />
            <Readout label="Correlation r, famous only" value={ok ? fmt(rFam, 2) : "—"} color={C.orange} sub="made by the filter" />
            <Readout label="Famous" value={`${famous.length} / ${PEOPLE.length}`} />
          </Readouts>
        </div>
      }
    >
      <Plot x={[-3.2, 3.2]} y={[-3.2, 3.2]} equal height={400} xLabel="Talent (0 = average)" yLabel="Looks (0 = average)" ariaLabel="Dots of talent against looks, with a bar that picks who is famous">
        {(s) => (
          <>
            <Area s={s} f={() => 4} base={(x) => t - x} color={C.orange} opacity={0.07} />
            <FnPath s={s} f={(x) => t - x} color={C.orange} dash="6 5" width={1.75} />
            {PEOPLE.map(([a, b], i) => {
              const f = a + b > t;
              return (
                <circle
                  key={i}
                  cx={s.x(a)}
                  cy={s.y(b)}
                  r={f ? 4.2 : 3.4}
                  stroke="#fff"
                  strokeWidth={1}
                  style={{ fill: f ? C.orange : C.faint, opacity: f ? 1 : onlyFamous ? 0 : 0.55, transition: "opacity 350ms, fill 250ms" }}
                />
              );
            })}
            {!onlyFamous && <FnPath s={s} f={(x) => allFit.intercept + allFit.slope * x} color={C.blue} width={2.25} dash="8 5" />}
            {famFit && <FnPath s={s} f={(x) => famFit.intercept + famFit.slope * x} color={C.orange} width={3} from={-3.2} to={3.2} />}
            <HLine s={s} y={0} color={C.grid} dash="" />
            <DragPoint s={s} x={t / 2} y={t / 2} label="Fame bar" color={C.orange} onChange={(nx, ny) => setT(Math.max(-1, Math.min(2.8, nx + ny)))} />
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "Famous", color: C.orange, shape: "dot" },
          { label: "Not famous", color: C.faint, shape: "dot" },
          { label: "Best line, everyone", color: C.blue, dash: true },
          { label: "Best line, famous only", color: C.orange },
        ]}
      />
    </Figure>
  );
}
