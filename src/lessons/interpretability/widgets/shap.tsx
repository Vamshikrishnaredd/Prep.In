"use client";

import { useMemo, useState, type MouseEvent } from "react";
import { C, mix } from "@/components/viz/colors";
import { Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Dot, eventToData, Legend, Plot, type Scale } from "@/components/viz/plot";
import { usePhone } from "@/components/viz/use-phone";
import { mean } from "@/lib/stats";
import { APPLICANTS, approved, ASHA, chance, FEATURE, FEATURES, KEYS, PEOPLE, shapley, type Applicant, type FeatureKey } from "../loan-model";

/** SHAP values of all 240 applicants against everyone. Computed once. */
const ALL = APPLICANTS.map((a) => shapley(a));

const percent = (v: number) => `${(100 * v).toFixed(1)}%`;
/** A SHAP value in percentage points, with its sign. */
const points = (v: number) => {
  const n = (100 * v).toFixed(1);
  if (n === "0.0" || n === "-0.0") return "0.0";
  return v > 0 ? `+${n}` : `−${n.slice(1)}`;
};
const at = (v: number) => `${(100 * v).toFixed(2)}%`;

// ---------- the walk (shared by two figures) ----------

/** One row of the walk: a label, a number and a bar on a 0% to 100% track with the approval line at 50%. */
function Row({ label, detail, value, from, to, color }: { label: string; detail?: string; value: string; from: number; to: number; color: string }) {
  const left = Math.min(from, to);
  const width = Math.abs(to - from);
  return (
    <div className="py-1.5">
      <div className="flex items-baseline justify-between gap-2 text-[13px]">
        <span className="min-w-0 font-medium text-zinc-800">
          {label}
          {detail && <span className="font-normal text-zinc-500"> · {detail}</span>}
        </span>
        <span className="shrink-0 font-mono font-semibold tabular-nums text-zinc-900">{value}</span>
      </div>
      <div className="relative mt-1 h-4 rounded bg-zinc-100">
        <div className="absolute inset-y-0 rounded" style={{ left: at(left), width: at(width), minWidth: "2px", backgroundColor: color }} />
        <div className="absolute -inset-y-0.5 w-px bg-zinc-500" style={{ left: "50%" }} />
      </div>
    </div>
  );
}

function Walk({ a, result, sorted, baseLabel, endLabel }: { a: Applicant; result: ReturnType<typeof shapley>; sorted: boolean; baseLabel: string; endLabel: string }) {
  const order = sorted ? [...KEYS].sort((p, q) => Math.abs(result.values[q]) - Math.abs(result.values[p])) : KEYS;
  const steps = order.map((key, i) => {
    const from = result.base + order.slice(0, i).reduce((sum, k) => sum + result.values[k], 0);
    return { key, from, to: from + result.values[key] };
  });
  return (
    <div>
      <Row label={baseLabel} detail="start" value={percent(result.base)} from={0} to={result.base} color={C.faint} />
      {steps.map(({ key, from, to }) => (
        <Row
          key={key}
          label={FEATURE[key].label}
          detail={FEATURE[key].format(a[key])}
          value={`${result.values[key] >= 0 ? "▶" : "◀"} ${points(result.values[key])}`}
          from={from}
          to={to}
          color={FEATURE[key].color}
        />
      ))}
      <Row label={endLabel} detail="end" value={percent(result.chance)} from={0} to={result.chance} color={result.chance >= 0.5 ? C.green : C.red} />
      <div className="flex justify-between text-[11px] text-zinc-500">
        <span>0%</span>
        <span>50%: approval line</span>
        <span>100%</span>
      </div>
    </div>
  );
}

// ---------- figure 1: waterfall ----------

type Who = "0" | "1" | "2" | "own";

export function ShapWaterfall() {
  const [who, setWho] = useState<Who>("0");
  const [own, setOwn] = useState<Applicant>(ASHA);
  const [sorted, setSorted] = useState(false);
  const a = who === "own" ? own : PEOPLE[Number(who)].a;
  const name = who === "own" ? "Your applicant" : PEOPLE[Number(who)].name;
  const result = useMemo(() => shapley(a), [a]);
  const hurts = KEYS.reduce((b, k) => (result.values[k] < result.values[b] ? k : b));
  const helps = KEYS.reduce((b, k) => (result.values[k] > result.values[b] ? k : b));

  const set = (key: FeatureKey, v: number) => {
    setOwn({ ...a, [key]: v });
    setWho("own");
  };

  return (
    <Figure
      title="The waterfall: one person's walk"
      caption="Each coloured bar is one step. It starts where the bar above it ended. ▶ means the step goes right (helps), ◀ means it goes left (hurts)."
      controls={
        <div>
          <Segmented<Who>
            label="Applicant"
            value={who}
            onChange={(v) => {
              if (v === "own") setOwn(a);
              setWho(v);
            }}
            options={[
              { value: "0", label: "Asha" },
              { value: "1", label: "Ravi" },
              { value: "2", label: "Meena" },
              { value: "own", label: "Your own" },
            ]}
          />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <Slider key={f.key} label={f.label} value={a[f.key]} min={f.min} max={f.max} step={f.step} format={f.format} onChange={(v) => set(f.key, v)} />
            ))}
          </div>
          <div className="mt-3">
            <Toggle label="Biggest step first (as the shap library draws it)" checked={sorted} onChange={setSorted} />
          </div>
        </div>
      }
    >
      <Walk a={a} result={result} sorted={sorted} baseLabel="Average answer" endLabel={name} />
      <Narration>
        {name}: {result.chance >= 0.5 ? "approved" : "refused"} at {percent(result.chance)}.{" "}
        {result.values[hurts] < -0.0005 ? `The fact that pulls down most is ${FEATURE[hurts].label.toLowerCase()} (${points(result.values[hurts])} points).` : "No fact pulls the answer down."}{" "}
        {result.values[helps] > 0.0005 ? `The fact that pushes up most is ${FEATURE[helps].label.toLowerCase()} (${points(result.values[helps])} points).` : "No fact pushes the answer up."}
      </Narration>
    </Figure>
  );
}

// ---------- figure 2: beeswarm ----------

/** Features sorted by global importance: the mean of |SHAP| over all applicants. */
const IMPORTANCE = KEYS.map((key) => ({ key, size: mean(ALL.map((r) => Math.abs(r.values[key]))) })).sort((p, q) => q.size - p.size);

const SWARM_LO = -0.4;
const SWARM_HI = 0.2;
/** Low feature value is blue, high is red, as in the shap library. */
const lowHigh = (key: FeatureKey, v: number) => {
  // Few people have more than 3 late payments, so the colour scale stops there.
  const top = key === "late" ? 3 : FEATURE[key].max;
  const bottom = FEATURE[key].min;
  return mix(C.blue, C.red, Math.min(1, (v - bottom) / (top - bottom)));
};

type Bee = { key: FeatureKey; i: number; x: number; y: number };

/** Stack the dots of each row around its middle line, so that no two overlap. y is in drawing units from the top. */
function swarm(innerWidth: number, d: number) {
  const bees: Bee[] = [];
  const rows: { key: FeatureKey; size: number; label: number; middle: number }[] = [];
  let top = 0;
  for (const { key, size } of IMPORTANCE) {
    const bins = new Map<number, number[]>();
    ALL.forEach((r, i) => {
      const bin = Math.floor((((r.values[key] - SWARM_LO) / (SWARM_HI - SWARM_LO)) * innerWidth) / d);
      const list = bins.get(bin);
      if (list) list.push(i);
      else bins.set(bin, [i]);
    });
    const tallest = Math.max(...[...bins.values()].map((l) => l.length));
    const half = Math.ceil((tallest * d) / 2) + 2;
    const middle = top + 20 + half;
    bins.forEach((list, bin) => {
      // Sorted by feature value, so the colours inside a stack stay in order.
      list.sort((p, q) => APPLICANTS[p][key] - APPLICANTS[q][key]);
      list.forEach((i, n) => {
        bees.push({ key, i, x: SWARM_LO + (((bin + 0.5) * d) / innerWidth) * (SWARM_HI - SWARM_LO), y: middle + ((list.length - 1) / 2 - n) * d });
      });
    });
    rows.push({ key, size, label: top + 13, middle });
    top = middle + half;
  }
  return { bees, rows, height: top };
}

export function ShapBeeswarm() {
  const phone = usePhone();
  const [picked, setPicked] = useState<number | null>(null);
  const width = phone ? 340 : 560;
  const d = phone ? 3.6 : 4;
  const { bees, rows, height } = useMemo(() => swarm(width - 28, d), [width, d]);
  const total = height + 14 + 46;
  const person = picked === null ? null : APPLICANTS[picked];
  const result = picked === null ? null : ALL[picked];

  const tap = (e: MouseEvent<SVGRectElement>, s: Scale) => {
    const [vx, vy] = eventToData(e, s);
    const px = s.x(vx);
    const py = s.y(vy);
    let best: number | null = null;
    let near = 16 * 16;
    for (const b of bees) {
      const dist = (s.x(b.x) - px) ** 2 + (s.y(height - b.y) - py) ** 2;
      if (dist < near) {
        near = dist;
        best = b.i;
      }
    }
    setPicked(best);
  };

  return (
    <Figure
      title="The beeswarm: everybody at once"
      caption="One dot is one applicant in one row. Left of 0 means that fact pulled their chance down. Right of 0 means it pushed it up. Colour shows the value of the fact: blue is low, red is high."
    >
      <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px] text-zinc-600">
        <span>low value</span>
        <span className="flex h-2.5 w-28 overflow-hidden rounded-full">
          {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
            <span key={t} className="h-full flex-1" style={{ backgroundColor: mix(C.blue, C.red, t) }} />
          ))}
        </span>
        <span>high value</span>
      </div>
      <Plot
        x={[SWARM_LO, SWARM_HI]}
        y={[0, height]}
        width={560}
        height={total}
        phoneHeight={total}
        margin={{ left: 14, right: 14, top: 14, bottom: 46 }}
        xTicks={[-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2]}
        yTicks={[]}
        formatX={(v) => String(Math.round(v * 100)).replace("-", "−")}
        xLabel="SHAP value (percentage points)"
        ariaLabel="Beeswarm plot: four rows of dots, one row for each feature, showing each applicant's SHAP value. Debt load has the widest effect on average."
      >
        {(s) => (
          <>
            <line x1={s.x(0)} x2={s.x(0)} y1={s.top} y2={s.bottom} stroke={C.muted} strokeWidth={1.5} />
            {rows.map((row) => (
              <text key={row.key} x={s.left + 2} y={s.y(height - row.label)} fontSize={12} fontWeight={600} fill={C.ink}>
                {`${FEATURE[row.key].label} · mean |SHAP| ${(100 * row.size).toFixed(1)}`}
              </text>
            ))}
            {bees.map((b) => (
              <circle key={`${b.key}${b.i}`} cx={s.x(b.x)} cy={s.y(height - b.y)} r={d / 2} fill={lowHigh(b.key, APPLICANTS[b.i][b.key])} />
            ))}
            {bees
              .filter((b) => b.i === picked)
              .map((b) => (
                <circle key={`p${b.key}`} cx={s.x(b.x)} cy={s.y(height - b.y)} r={6} fill="none" stroke={C.ink} strokeWidth={2} />
              ))}
            <rect x={s.left} y={s.top} width={s.right - s.left} height={s.bottom - s.top} fill="transparent" onClick={(e) => tap(e, s)} />
          </>
        )}
      </Plot>
      <Narration>
        {person && result && picked !== null ? (
          <>
            <strong>Applicant {picked + 1}</strong>: chance {percent(result.chance)}, {approved(person) ? "approved" : "refused"}. Start {percent(result.base)}.{" "}
            {KEYS.map((k) => `${FEATURE[k].label}: ${FEATURE[k].format(person[k])} (${points(result.values[k])})`).join("; ")}. The same person is circled in all four rows.
          </>
        ) : (
          "Tap any dot to see that person's facts and answer."
        )}
      </Narration>
      <div className="mt-3 rounded-xl border border-zinc-200 px-4 py-3 text-[14px] leading-relaxed text-zinc-700">
        <strong>How to read it. Try these:</strong>
        <ol className="mt-1 list-decimal pl-5">
          <li>Find the two rows where red dots (high values) sit mostly on the left. Those facts push the answer down when they are high.</li>
          <li>Tap the dot furthest to the left in any row. Which fact did it, and what is that person’s value?</li>
          <li>Find a row where many red dots bunch near the same place. More of that fact stopped making a difference.</li>
        </ol>
      </div>
    </Figure>
  );
}

// ---------- figure 3: dependence ----------

const LATE_GROUPS = [
  { label: "0 late", color: C.blue },
  { label: "1 late", color: C.yellow },
  { label: "2 late", color: C.orange },
  { label: "3 or more late", color: C.red },
];
const groupOf = (a: Applicant) => Math.min(a.late, 3);

export function ShapDependence() {
  const [feature, setFeature] = useState<"late" | "history">("late");
  const [only, setOnly] = useState<"all" | "0" | "1" | "2" | "3">("all");

  const averages = useMemo(() => {
    const pick = (late: number, short: boolean) => {
      const values = ALL.filter((_, i) => APPLICANTS[i].late === late && (short ? APPLICANTS[i].history <= 3 : APPLICANTS[i].history >= 9)).map((r) => r.values[feature]);
      return mean(values);
    };
    return { short0: pick(0, true), short2: pick(2, true), long0: pick(0, false), long2: pick(2, false) };
  }, [feature]);

  const y: [number, number] = feature === "late" ? [-0.4, 0.2] : [-0.3, 0.2];
  const label = feature === "late" ? "late payments" : "credit history";

  return (
    <Figure
      title="The dependence plot: one feature, every person"
      caption="Across: years of credit history. Up: the SHAP value. Colour: how many late payments. Dots are nudged sideways a little so that they do not hide each other."
      controls={
        <div className="flex flex-wrap items-end gap-4">
          <Segmented<"late" | "history">
            label="Up the side: SHAP value of"
            value={feature}
            onChange={setFeature}
            options={[
              { value: "late", label: "Late payments" },
              { value: "history", label: "Credit history" },
            ]}
          />
          <Segmented<"all" | "0" | "1" | "2" | "3">
            label="Show late payments"
            value={only}
            onChange={setOnly}
            options={[
              { value: "all", label: "All" },
              { value: "0", label: "0" },
              { value: "1", label: "1" },
              { value: "2", label: "2" },
              { value: "3", label: "3+" },
            ]}
          />
        </div>
      }
    >
      <Legend items={LATE_GROUPS.map((g) => ({ label: g.label, color: g.color, shape: "dot" as const }))} />
      <Plot
        x={[-1, 21]}
        y={y}
        xLabel="Years of credit history"
        yLabel="SHAP value (points)"
        formatY={(v) => String(Math.round(v * 100)).replace("-", "−")}
        ariaLabel={`Scatter plot of the SHAP value of ${label} against years of credit history, coloured by the number of late payments.`}
      >
        {(s) => (
          <>
            <line x1={s.left} x2={s.right} y1={s.y(0)} y2={s.y(0)} stroke={C.muted} strokeWidth={1.5} />
            {APPLICANTS.map((a, i) => {
              const g = groupOf(a);
              if (only !== "all" && g !== Number(only)) return null;
              return <Dot key={i} s={s} x={a.history + (((i * 7) % 11) - 5) * 0.07} y={ALL[i].values[feature]} r={3} color={LATE_GROUPS[g].color} />;
            })}
          </>
        )}
      </Plot>
      <p className="mt-2 text-[13px] text-zinc-600">Average SHAP value of {label}, in points:</p>
      <Readouts cols={4}>
        <Readout label="0 late, ≤ 3 yrs" value={points(averages.short0)} color={LATE_GROUPS[0].color} />
        <Readout label="2 late, ≤ 3 yrs" value={points(averages.short2)} color={LATE_GROUPS[2].color} />
        <Readout label="0 late, ≥ 9 yrs" value={points(averages.long0)} color={LATE_GROUPS[0].color} />
        <Readout label="2 late, ≥ 9 yrs" value={points(averages.long2)} color={LATE_GROUPS[2].color} />
      </Readouts>
      <Narration>
        {feature === "late"
          ? `Between no late payments and two, the gap is ${(100 * (averages.short0 - averages.short2)).toFixed(1)} points with a short history and ${(100 * (averages.long0 - averages.long2)).toFixed(1)} points with a long one. Late payments matter more when the history is short.`
          : "Follow the dots from left to right. The value climbs until about 8 years and then stays flat. Among people with few years, those with more late payments sit lower."}
      </Narration>
    </Figure>
  );
}

// ---------- figure 4: compared with whom ----------

type Group = "all" | "approved" | "refused";

const GROUPS: Record<Group, { rows: Applicant[]; name: string; question: string }> = {
  all: { rows: APPLICANTS, name: "everyone", question: "Why is Asha’s answer different from the average applicant’s?" },
  approved: { rows: APPLICANTS.filter(approved), name: "approved applicants", question: "Why is Asha’s answer lower than that of people who got the loan?" },
  refused: { rows: APPLICANTS.filter((a) => !approved(a)), name: "refused applicants", question: "Why is Asha’s answer higher than that of other people who were refused?" },
};

export function CompareWith() {
  const [group, setGroup] = useState<Group>("all");
  const { rows, name, question } = GROUPS[group];
  const result = useMemo(() => shapley(ASHA, rows), [rows]);

  return (
    <Figure
      title="Same Asha, three comparisons"
      caption="Asha never changes, and her answer stays the same. Only the group she is compared with changes, so the start and the steps change."
      controls={
        <Segmented<Group>
          label="Compare Asha with"
          value={group}
          onChange={setGroup}
          options={[
            { value: "all", label: "Everyone" },
            { value: "approved", label: "Approved only" },
            { value: "refused", label: "Refused only" },
          ]}
        />
      }
    >
      <Walk a={ASHA} result={result} sorted={false} baseLabel={`Average of ${name}`} endLabel="Asha" />
      <Readouts cols={3}>
        <Readout label="People compared" value={rows.length} />
        <Readout label="Their average" value={percent(mean(rows.map(chance)))} />
        <Readout label="Asha" value={percent(result.chance)} />
      </Readouts>
      <Narration>
        The question being answered: <strong>{question}</strong>
      </Narration>
    </Figure>
  );
}
