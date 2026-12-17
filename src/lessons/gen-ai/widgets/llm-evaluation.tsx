"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Segmented, Slider, Toggle, Button } from "@/components/viz/controls";
import { Dot, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { fmt, pct } from "@/lib/format";
import {
  ANSWERS,
  JUDGE_ITEMS,
  KAPPA_PRESETS,
  NEXT_LABEL,
  SC_ITEMS,
  SOURCE_SENTENCES,
  groundedness,
  judgeStats,
  judgeWinner,
  kappaStats,
  naivePassAtK,
  passAtK,
  scSummary,
  type ClaimLabel,
  type JudgeMode,
} from "./llm-evaluation-core";

// ---------------- Figure 1: pass@k ----------------
export function PassAtKFigure() {
  const [n, setN] = useState(10);
  const [c0, setC] = useState(2);
  const [k0, setK] = useState(5);
  const c = Math.min(c0, n);
  const k = Math.min(k0, n);
  const exact = passAtK(n, c, k);
  const naive = naivePassAtK(n, c, k);
  const ks = Array.from({ length: n }, (_, i) => i + 1);
  const exactPts: [number, number][] = ks.map((kk) => [kk, passAtK(n, c, kk)]);
  const naivePts: [number, number][] = ks.map((kk) => [kk, naivePassAtK(n, c, kk)]);
  return (
    <Figure
      title="pass@k calculator"
      caption={`Toy numbers: you sampled n = ${n} programs for one task and ${c} passed the unit tests. How likely is it that at least one of k = ${k} samples passes?`}
      layout="side"
      controls={
        <>
          <Slider label="n (samples drawn)" value={n} onChange={setN} min={1} max={50} step={1} format={(v) => String(v)} />
          <Slider label="c (samples that passed)" value={c} onChange={setC} min={0} max={n} step={1} format={(v) => String(v)} />
          <Slider label="k (attempts allowed)" value={k} onChange={setK} min={1} max={n} step={1} format={(v) => String(v)} />
        </>
      }
    >
      <Readouts cols={3}>
        <Readout label="Unbiased pass@k" value={pct(exact, 1)} color={C.blue} sub="1 - C(n-c,k) / C(n,k)" />
        <Readout label="Naive 1-(1-c/n)^k" value={pct(naive, 1)} color={C.orange} sub={naive < exact ? "too low here" : "close"} />
        <Readout label="pass@1 = c/n" value={pct(n === 0 ? 0 : c / n, 1)} color={C.muted} sub={`gap ${fmt(Math.abs(exact - naive) * 100, 1)} points`} />
      </Readouts>
      <Plot x={[1, Math.max(2, n)]} y={[0, 1]} ariaLabel="pass at k as k grows, exact and naive" xLabel="k" yLabel="pass@k" height={260} grid>
        {(s) => (
          <>
            <Polyline s={s} points={naivePts} color={C.orange} width={2} dash="5 4" />
            <Polyline s={s} points={exactPts} color={C.blue} width={2.5} />
            <VLine s={s} x={k} />
            <Dot s={s} x={k} y={exact} color={C.blue} />
            <Dot s={s} x={k} y={naive} color={C.orange} r={4} />
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "unbiased pass@k", color: C.blue },
          { label: "naive estimate", color: C.orange, dash: true },
        ]}
      />
    </Figure>
  );
}

// ---------------- Figure 2: LLM judge ----------------
const WIN_COLOR = { good: "#0f766e", bad: "#b91c1c", none: "#71717a" } as const;

export function JudgeFigure() {
  const [mode, setMode] = useState<JudgeMode>("ab");
  const [showLen, setShowLen] = useState(false);
  const st = judgeStats(JUDGE_ITEMS, mode);
  return (
    <Figure
      title="A toy judge: position bias and verbosity bias"
      caption="Scripted data, not a real model. Each row: a pair of answers (A, B), the winner a careful human picked, and what the toy judge said when it saw A first, then B first."
      controls={
        <>
          <Segmented
            label="How we use the judge"
            value={mode}
            onChange={setMode}
            options={[
              { value: "ab", label: "A first only" },
              { value: "ba", label: "B first only" },
              { value: "both", label: "Both orders" },
            ]}
          />
          <Toggle label="Show answer lengths (words)" checked={showLen} onChange={setShowLen} />
        </>
      }
    >
      <Readouts cols={4}>
        <Readout label="Agrees with human" value={`${st.correct} / ${st.decided}`} color={C.blue} sub={mode === "both" ? "only decided items" : "all items decided"} />
        <Readout label="Same winner both orders" value={`${st.consistent} / ${JUDGE_ITEMS.length}`} color={C.orange} sub={pct(st.consistent / JUDGE_ITEMS.length, 0)} />
        <Readout label="Picked the first slot" value={`${st.firstSlot} / ${st.verdicts}`} color={C.magenta} sub={pct(st.firstSlot / st.verdicts, 0) + " of verdicts"} />
        <Readout label="Picked the longer answer" value={`${st.pickedLonger} / ${st.verdicts}`} color={C.violet} sub={`${st.trapPickedLonger} / ${st.trapVerdicts} when longer was worse`} />
      </Readouts>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
              <th className="py-1 pr-2">#</th>
              <th className="py-1 pr-2">Task</th>
              <th className="py-1 pr-2">Human</th>
              {showLen && <th className="py-1 pr-2">Words A / B</th>}
              <th className="py-1 pr-2">A first</th>
              <th className="py-1 pr-2">B first</th>
              <th className="py-1 pr-2">Used</th>
            </tr>
          </thead>
          <tbody>
            {JUDGE_ITEMS.map((it) => {
              const w = judgeWinner(it, mode);
              const flip = it.abVerdict !== it.baVerdict;
              const ok = w === null ? null : w === it.truth;
              return (
                <tr key={it.id} className="border-t border-zinc-200" style={flip ? { backgroundColor: "#fff7ed" } : undefined}>
                  <td className="py-1 pr-2 text-zinc-500">{it.id}</td>
                  <td className="py-1 pr-2">{it.q}</td>
                  <td className="py-1 pr-2 font-semibold">{it.truth}</td>
                  {showLen && (
                    <td className="py-1 pr-2 tabular-nums">
                      {it.lenA} / {it.lenB}
                    </td>
                  )}
                  <td className="py-1 pr-2 font-semibold">{it.abVerdict}</td>
                  <td className="py-1 pr-2 font-semibold">{it.baVerdict}</td>
                  <td className="py-1 pr-2 font-semibold" style={{ color: ok === null ? WIN_COLOR.none : ok ? WIN_COLOR.good : WIN_COLOR.bad }}>
                    {w === null ? "tie (flipped)" : `${w} ${ok ? "✓" : "✗"}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        Shaded rows are verdicts that flipped when we only swapped the order. In &quot;Both orders&quot; mode a flipped row counts as a tie instead of a
        coin toss: fewer decisions, but the ones left are more trustworthy.
      </p>
    </Figure>
  );
}

// ---------------- Figure 3: Cohen's kappa ----------------
export function KappaFigure() {
  const [a, setA] = useState<boolean[]>(KAPPA_PRESETS.skewed.a);
  const [b, setB] = useState<boolean[]>(KAPPA_PRESETS.skewed.b);
  const [preset, setPreset] = useState<"skewed" | "balanced" | "perfect">("skewed");
  const st = kappaStats(a, b);
  const toggle = (who: "a" | "b", i: number) => {
    const upd = (arr: boolean[]) => arr.map((v, j) => (j === i ? !v : v));
    if (who === "a") setA(upd);
    else setB(upd);
  };
  const row = (who: "a" | "b", arr: boolean[], name: string) => (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-xs font-semibold text-zinc-600">{name}</span>
      <div className="grid flex-1 grid-cols-10 gap-1">
        {arr.map((v, i) => {
          const agree = a[i] === b[i];
          return (
            <button
              key={i}
              type="button"
              aria-label={`${name} item ${i + 1}: ${v ? "good" : "bad"}. Click to flip.`}
              onClick={() => toggle(who, i)}
              className="h-7 rounded text-xs font-bold"
              style={{
                backgroundColor: v ? "#d1fae5" : "#fee2e2",
                color: v ? "#065f46" : "#991b1b",
                outline: agree ? "none" : "2px solid #f59e0b",
              }}
            >
              {v ? "G" : "B"}
            </button>
          );
        })}
      </div>
    </div>
  );
  const verdict =
    st.kappa < 0.2 ? "barely better than chance" : st.kappa < 0.4 ? "weak" : st.kappa < 0.6 ? "moderate" : st.kappa < 0.8 ? "substantial" : "strong";
  return (
    <Figure
      title="Two raters, 20 items: agreement vs kappa"
      caption="Scripted labels (G = good answer, B = bad answer). Click any cell to flip it. Orange outlines mark items where the raters disagree."
      controls={
        <Segmented
          label="Start from"
          value={preset}
          onChange={(v) => {
            setPreset(v);
            setA(KAPPA_PRESETS[v].a);
            setB(KAPPA_PRESETS[v].b);
          }}
          options={[
            { value: "skewed", label: "Mostly good" },
            { value: "balanced", label: "Balanced" },
            { value: "perfect", label: "Perfect" },
          ]}
        />
      }
    >
      <div className="space-y-2">
        {row("a", a, "Rater A")}
        {row("b", b, "Rater B")}
      </div>
      <Readouts cols={4}>
        <Readout label="Observed agreement p_o" value={pct(st.po, 0)} color={C.blue} sub={`${st.both + st.neither} of ${st.n} items`} />
        <Readout label="Chance agreement p_e" value={pct(st.pe, 0)} color={C.orange} sub={`A says G ${st.aGood}x, B ${st.bGood}x`} />
        <Readout label="Cohen's kappa" value={fmt(st.kappa, 2)} color={C.magenta} sub={verdict} />
        <Readout label="Counts GG / GB / BG / BB" value={`${st.both} / ${st.aOnly} / ${st.bOnly} / ${st.neither}`} color={C.muted} sub="A / B labels" />
      </Readouts>
      <div className="flex justify-end">
        <Button variant="ghost" size="sm" onClick={() => { setA(KAPPA_PRESETS[preset].a); setB(KAPPA_PRESETS[preset].b); }}>
          Reset
        </Button>
      </div>
    </Figure>
  );
}

// ---------------- Figure 4: grounding checker ----------------
const LABEL_STYLE: Record<ClaimLabel, { bg: string; fg: string; text: string }> = {
  supported: { bg: "#d1fae5", fg: "#065f46", text: "supported" },
  contradicted: { bg: "#fee2e2", fg: "#991b1b", text: "contradicts source" },
  missing: { bg: "#fef3c7", fg: "#92400e", text: "not in source" },
};

export function GroundingFigure() {
  const [which, setWhich] = useState("messy");
  const [overrides, setOverrides] = useState<Record<string, ClaimLabel>>({});
  const ans = ANSWERS.find((x) => x.id === which) ?? ANSWERS[0];
  const labels = ans.claims.map((cl, i) => overrides[`${ans.id}-${i}`] ?? cl.label);
  const g = groundedness(labels);
  const evidenceSet = new Set(
    ans.claims.map((cl, i) => (labels[i] === "missing" ? null : cl.evidence)).filter((e): e is number => e !== null),
  );
  return (
    <Figure
      title="A grounding checker"
      caption="Labels are scripted by hand, not computed by a model (a real checker uses an entailment model or an LLM judge for this step). Click a claim to change its label and watch the score move."
      controls={
        <Segmented
          label="Answer to check"
          value={which}
          onChange={(v) => setWhich(v)}
          options={ANSWERS.map((x) => ({ value: x.id, label: x.name }))}
        />
      }
    >
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm">
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Source passage</div>
        {SOURCE_SENTENCES.map((sent, i) => (
          <span key={i} className="mr-1 rounded px-1" style={{ backgroundColor: evidenceSet.has(i) ? "#dbeafe" : "transparent" }}>
            {sent}
          </span>
        ))}
      </div>
      <div className="mt-3 space-y-1.5">
        {ans.claims.map((cl, i) => {
          const lab = labels[i];
          const stl = LABEL_STYLE[lab];
          return (
            <button
              key={`${ans.id}-${i}`}
              type="button"
              onClick={() => setOverrides((o) => ({ ...o, [`${ans.id}-${i}`]: NEXT_LABEL[lab] }))}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-zinc-200 px-3 py-1.5 text-left text-sm"
            >
              <span>{cl.text}</span>
              <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: stl.bg, color: stl.fg }}>
                {stl.text}
              </span>
            </button>
          );
        })}
      </div>
      <Readouts cols={4}>
        <Readout label="Groundedness" value={pct(g.score, 0)} color={C.blue} sub={`${g.supported} supported / ${g.total} claims`} />
        <Readout label="Intrinsic errors" value={String(g.contradicted)} color={C.red} sub="contradict the source" />
        <Readout label="Extrinsic claims" value={String(g.missing)} color={C.yellow} sub="not in the source" />
        <Readout label="Verdict" value={g.contradicted > 0 ? "unsafe" : g.missing > 0 ? "unverified" : "grounded"} color={C.muted} sub="any contradiction fails" />
      </Readouts>
    </Figure>
  );
}

// ---------------- Figure 5: self-consistency ----------------
export function ConsistencyFigure() {
  const [thr, setThr] = useState(0.6);
  const rows = SC_ITEMS.map((it) => ({ it, ...scSummary(it) }));
  const answered = rows.filter((r) => r.agreement >= thr - 1e-9);
  const right = answered.filter((r) => r.correct).length;
  return (
    <Figure
      title="Self-consistency: ask five times, abstain when the answers disagree"
      caption="Scripted samples, not a real model. Agreement = share of the 5 samples that match the most common answer. Raise the bar and see coverage fall and accuracy rise, until the last row fools it."
      controls={<Slider label="Answer only if agreement is at least" value={thr} onChange={setThr} min={0.2} max={1} step={0.2} format={(v) => pct(v, 0)} />}
    >
      <Readouts cols={3}>
        <Readout label="Answered" value={`${answered.length} / ${rows.length}`} color={C.blue} sub="coverage" />
        <Readout label="Correct among answered" value={answered.length === 0 ? "-" : `${right} / ${answered.length}`} color={C.green} sub={answered.length === 0 ? "" : pct(right / answered.length, 0)} />
        <Readout label="Abstained" value={String(rows.length - answered.length)} color={C.muted} sub={'"I am not sure"'} />
      </Readouts>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
              <th className="py-1 pr-2">Question</th>
              <th className="py-1 pr-2">5 samples</th>
              <th className="py-1 pr-2">Agree</th>
              <th className="py-1 pr-2">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const take = r.agreement >= thr - 1e-9;
              return (
                <tr key={r.it.q} className="border-t border-zinc-200" style={{ opacity: take ? 1 : 0.45 }}>
                  <td className="py-1 pr-2">{r.it.q}</td>
                  <td className="py-1 pr-2 tabular-nums text-zinc-600">{r.it.samples.join(", ")}</td>
                  <td className="py-1 pr-2 tabular-nums">{pct(r.agreement, 0)}</td>
                  <td className="py-1 pr-2 font-semibold" style={{ color: !take ? WIN_COLOR.none : r.correct ? WIN_COLOR.good : WIN_COLOR.bad }}>
                    {take ? `${r.modal} ${r.correct ? "✓" : "✗"}` : "abstain"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Figure>
  );
}
