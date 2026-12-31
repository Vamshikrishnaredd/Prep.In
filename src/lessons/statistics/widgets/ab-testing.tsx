"use client";

import { useMemo, useState } from "react";
import { Area, Bars, Dot, FnPath, HLine, Label, Legend, Plot, Polyline, Rect, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { chi2Pdf, mean, normalCdf, normalInv, normalPdf } from "@/lib/stats";
import { binomial, mulberry32, newSeed, randn, type Rng } from "@/lib/rng";
import { fmt, pct, signed } from "@/lib/format";
import { pIs } from "./_shared-a";
import { Chip, chi2Sf, fmtInt, fmtP, histBars, twoPropTest } from "./_shared-b";

// ------------------------------------------------------------------
// 1. Sample-size calculator with the two sampling distributions.
// ------------------------------------------------------------------

function requiredN(p1: number, p2: number, alpha: number, power: number, sides: 1 | 2): number {
  const za = normalInv(1 - alpha / sides);
  const zb = normalInv(power);
  const pbar = (p1 + p2) / 2;
  const d = Math.abs(p2 - p1);
  return Math.ceil((za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (d * d));
}

function powerAt(n: number, p1: number, p2: number, alpha: number, sides: 1 | 2) {
  const pbar = (p1 + p2) / 2;
  const se0 = Math.sqrt((2 * pbar * (1 - pbar)) / n);
  const se1 = Math.sqrt((p1 * (1 - p1) + p2 * (1 - p2)) / n);
  const c = normalInv(1 - alpha / sides) * se0;
  const d = p2 - p1;
  const up = 1 - normalCdf((c - d) / se1);
  return { power: sides === 2 ? up + normalCdf((-c - d) / se1) : up, se0, se1, c, d };
}

export function SampleSizeCalculator() {
  const [p1, setP1] = useState(0.1);
  const [lift, setLift] = useState(0.1);
  const [alpha, setAlpha] = useState(0.05);
  const [target, setTarget] = useState(0.8);
  const [sides, setSides] = useState<1 | 2>(2);
  const [traffic, setTraffic] = useState(20000);
  const [lock, setLock] = useState(true);
  const [nLog, setNLog] = useState(4);

  const p2 = Math.min(0.999, p1 * (1 + lift));
  const nReq = requiredN(p1, p2, alpha, target, sides);
  const n = lock ? nReq : Math.round(10 ** nLog);
  const { power, se0, se1, c, d } = powerAt(n, p1, p2, alpha, sides);
  const thumb = Math.ceil((16 * p1 * (1 - p1)) / (d * d));
  const days = Math.ceil((2 * nReq) / traffic);

  const x0 = -4.2 * se0;
  const x1 = d + 4.2 * se1;
  const ymax = Math.max(normalPdf(0, 0, se0), normalPdf(0, 0, se1)) * 1.18;
  const h0 = (x: number) => normalPdf(x, 0, se0);
  const h1 = (x: number) => normalPdf(x, d, se1);

  return (
    <Figure
      title="How many users? Two worlds, one line"
      caption={
        <>
          Blue: the gaps you would see if the change did nothing (H₀). Orange: the gaps you would see if the true
          gain were exactly the smallest one worth finding (H₁). You call it a win when the gap lands right of the dashed
          line. The blue area past a line is your false alarm rate α. The orange area past the right line is your power.
          More users make both humps narrow, so they overlap less. Halve the smallest gap and the users needed grow about
          four times.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Share that buys now" value={p1} min={0.01} max={0.5} step={0.005} onChange={setP1} format={(v) => pct(v, 1)} />
            <Slider
              label="Smallest gain worth finding (relative)"
              value={lift}
              min={0.01}
              max={0.5}
              step={0.005}
              onChange={setLift}
              format={(v) => `+${pct(v, 1)}`}
              hint={`${pct(p1, 1)} → ${pct(p2, 2)}: a gap of ${fmt(d * 100, 2)} percentage points`}
            />
            <Slider label="Power: chance of noticing a real gain" value={target} min={0.5} max={0.95} step={0.01} onChange={setTarget} format={(v) => pct(v, 0)} />
            <Slider label="Visitors a day (both groups)" value={traffic} min={1000} max={200000} step={1000} onChange={setTraffic} format={(v) => fmtInt(v)} />
            <Segmented
              label="False alarm rate α"
              value={alpha}
              onChange={setAlpha}
              options={[
                { value: 0.01, label: "0.01" },
                { value: 0.05, label: "0.05" },
                { value: 0.1, label: "0.10" },
              ]}
            />
            <Segmented
              label="Test"
              value={sides}
              onChange={setSides}
              options={[
                { value: 2, label: "Two-sided" },
                { value: 1, label: "One-sided" },
              ]}
            />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Users per group" value={fmtInt(nReq)} color={C.indigo} sub={`quick rule 16p(1−p)/δ²: ${fmtInt(thumb)}`} />
            <Readout label="Total users" value={fmtInt(2 * nReq)} />
            <Readout label="Days needed" value={days} sub={days < 7 ? "still run ≥ 1 full week" : "round up to whole weeks"} />
            <Readout label={`Power at n = ${fmtInt(n)}`} value={pct(power, 1)} color={C.orange} />
          </Readouts>
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
            <Slider
              label="Try another number of users per group"
              value={lock ? Math.min(6.5, Math.log10(nReq)) : nLog}
              min={2.5}
              max={6.5}
              step={0.01}
              onChange={(v) => {
                setLock(false);
                setNLog(v);
              }}
              format={(v) => fmtInt(10 ** v)}
              hint={lock ? "Showing the users needed. Drag to see a test that is too small." : "Power changes with the users. The number needed does not."}
            />
            <Button onClick={() => setLock(true)} disabled={lock}>
              Use users needed
            </Button>
          </div>
        </div>
      }
    >
      <Plot
        x={[x0, x1]}
        y={[0, ymax]}
        height={300}
        yTicks={[]}
        formatX={(v) => fmt(v * 100, 2, true)}
        xLabel="Gap seen, B − A (percentage points)"
        ariaLabel="Gaps you could see if the change does nothing, and if it works"
      >
        {(s) => (
          <>
            <Area s={s} f={h1} from={x0} to={c} color={C.orange} opacity={0.1} />
            <Area s={s} f={h1} from={c} to={x1} color={C.orange} opacity={0.38} />
            <Area s={s} f={h0} from={c} to={x1} color={C.blue} opacity={0.5} />
            {sides === 2 && <Area s={s} f={h0} from={x0} to={-c} color={C.blue} opacity={0.5} />}
            <FnPath s={s} f={h0} color={C.blue} width={2.5} />
            <FnPath s={s} f={h1} color={C.orange} width={2.5} />
            <VLine s={s} x={c} color={C.ink} dash="6 4" width={1.75} />
            {sides === 2 && <VLine s={s} x={-c} color={C.ink} dash="6 4" width={1.25} opacity={0.5} />}
            <Label s={s} x={0} y={h0(0) * 1.03} anchor="middle" color={C.blue} size={12} weight={600}>
              H₀: no effect
            </Label>
            <Label s={s} x={d} y={h1(d) * 1.03} anchor="middle" color={C.orange} size={12} weight={600}>
              H₁: it works
            </Label>
            <Label s={s} x={c} y={ymax * 0.1} dx={6} color={C.ink} size={11}>
              call a win →
            </Label>
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "α (false alarm)", color: C.blue, shape: "box" },
          { label: `Power ${pct(power, 0)}`, color: C.orange, shape: "box" },
          { label: `β (missed gain) ${pct(1 - power, 0)}`, color: "#fde3d5", shape: "box" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Peeking: daily p-values of A/A tests.
// ------------------------------------------------------------------

const AA_P = 0.1;
const AA_DAYS = 28;
const AA_PER_DAY = 250;

function aaTrajectory(rng: Rng): number[] {
  let cA = 0;
  let cB = 0;
  let n = 0;
  const out: number[] = [];
  for (let d = 0; d < AA_DAYS; d++) {
    cA += binomial(rng, AA_PER_DAY, AA_P);
    cB += binomial(rng, AA_PER_DAY, AA_P);
    n += AA_PER_DAY;
    out.push(twoPropTest(cA, n, cB, n).p);
  }
  return out;
}

// Seed chosen so the demo run dips below 0.05 mid-test and ends far from significance.
const AA_DEMO = aaTrajectory(mulberry32(287));

type Schedule = "daily" | "weekly" | "end";
const LOOKS: Record<Schedule, number[]> = {
  daily: Array.from({ length: AA_DAYS }, (_, i) => i),
  weekly: [6, 13, 20, 27],
  end: [27],
};
const firstAlarm = (traj: readonly number[], looks: readonly number[]) => looks.find((d) => traj[d] < 0.05);

export function PeekingSimulator() {
  const [traj, setTraj] = useState<number[]>(AA_DEMO);
  const [shown, setShown] = useState(AA_DAYS);
  const [batch, setBatch] = useState<number[][]>([]);
  const [pending, setPending] = useState(0);
  const [schedule, setSchedule] = useState<Schedule>("daily");

  useInterval(shown < AA_DAYS, 80, () => setShown(Math.min(AA_DAYS, shown + 1)));
  useInterval(pending > 0, 60, () => {
    const k = Math.min(20, pending);
    const rng = mulberry32(newSeed());
    setBatch([...batch, ...Array.from({ length: k }, () => aaTrajectory(rng))]);
    setPending(pending - k);
  });

  const looks = LOOKS[schedule];
  const alarm = firstAlarm(traj, looks);
  const done = shown >= AA_DAYS;
  const final = traj[AA_DAYS - 1];
  const fixedFP = batch.filter((t) => t[AA_DAYS - 1] < 0.05).length;
  const peekFP = batch.filter((t) => firstAlarm(t, looks) !== undefined).length;
  const nb = Math.max(1, batch.length);
  const sq = (p: number) => Math.sqrt(p);

  const story = !done
    ? `Day ${shown}: ${pIs(traj[shown - 1])}. ${alarm !== undefined && alarm < shown ? `A peeker already stopped on day ${alarm + 1} and shipped "the winner".` : "Both groups see the same thing, so every dip is luck."}`
    : alarm !== undefined && final >= 0.05
      ? `Both groups see the same thing, yet on day ${alarm + 1} the p-value dipped to ${fmtP(traj[alarm])}. Someone who checks ${
          schedule === "daily" ? "daily" : "weekly"
        } and stops at the first p < 0.05 ships a fake win. Wait for the planned day 28 and ${pIs(final)}: no effect, which is right.`
      : alarm !== undefined
        ? `This run ends below 0.05 (${pIs(final)}). About 5% of A/A tests do, even if you wait to the end. That is the α you accepted.`
        : `This run never went below 0.05 at a planned look. Run 200 tests to see how often peeking fools you.`;

  return (
    <Figure
      title="Try it: the peeking problem"
      caption={
        <>
          Each line is the p-value of one A/A test as the days pass (both groups see the same thing, 10% buy, 250
          users per group per day). The red band is p &lt; 0.05. The p-value wanders, so the more often you look, the
          more likely you catch it in the band. Compare &quot;stop at the first p &lt; 0.05&quot; with &quot;decide once, on day
          28&quot;.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="How often the peeker checks"
              value={schedule}
              onChange={setSchedule}
              options={[
                { value: "daily", label: "Every day" },
                { value: "weekly", label: "Every week" },
                { value: "end", label: "Only day 28" },
              ]}
            />
            <div className="flex flex-wrap items-end gap-2">
              <Button
                onClick={() => {
                  setTraj(aaTrajectory(mulberry32(newSeed())));
                  setShown(1);
                }}
                disabled={!done}
              >
                Run 1 A/A test
              </Button>
              <Button onClick={() => setPending(200)} variant="primary" disabled={pending > 0}>
                Run 200 A/A tests
              </Button>
              <Button
                onClick={() => {
                  setBatch([]);
                  setPending(0);
                }}
                variant="ghost"
              >
                Clear
              </Button>
            </div>
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="A/A tests run" value={batch.length} />
            <Readout label="False alarms: decide on day 28" value={batch.length ? pct(fixedFP / nb, 1) : "—"} color={C.blue} sub="should be ≈ 5%" />
            <Readout label="False alarms: stop at first p < .05" value={batch.length ? pct(peekFP / nb, 1) : "—"} color={C.red} sub={`checking ${schedule === "daily" ? "28" : schedule === "weekly" ? "4" : "1"}×`} />
          </Readouts>
          {batch.length > 0 && (
            <div className="space-y-1.5">
              {[
                { label: "Wait to end", v: fixedFP / nb, color: C.blue },
                { label: "Peeking", v: peekFP / nb, color: C.red },
              ].map((r) => (
                <div key={r.label} className="flex items-center gap-2 text-[12px]">
                  <span className="w-24 font-medium text-zinc-600">{r.label}</span>
                  <div className="relative h-3 flex-1 rounded-full bg-zinc-100">
                    <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.min(100, (r.v / 0.4) * 100)}%`, background: r.color }} />
                    <div className="absolute inset-y-[-3px] w-0.5 bg-zinc-800" style={{ left: `${(0.05 / 0.4) * 100}%` }} title="5%" />
                  </div>
                  <span className="w-12 text-right font-mono tabular-nums">{pct(r.v, 1)}</span>
                </div>
              ))}
              <div className="text-[11px] text-zinc-500">Black tick = the 5% you expect. Bar scale 0–40%.</div>
            </div>
          )}
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-3">
        <Plot
          x={[0.5, AA_DAYS + 0.5]}
          y={[0, 1]}
          height={320}
          xTicks={[1, 7, 14, 21, 28]}
          yTicks={[0.01, 0.05, 0.2, 0.5, 1].map(sq)}
          formatY={(v) => String(+(v * v).toFixed(2))}
          xLabel="Day of experiment"
          yLabel="p-value (√ scale)"
          ariaLabel="p-value of A/A tests, day by day"
        >
          {(s) => (
            <>
              <Rect s={s} x0={0.5} x1={AA_DAYS + 0.5} y0={0} y1={sq(0.05)} fill={C.red} opacity={0.1} />
              <HLine s={s} y={sq(0.05)} color={C.red} width={1.25} />
              {batch.map((t, i) => (
                <Polyline key={i} s={s} points={t.map((p, d) => [d + 1, sq(p)] as [number, number])} color={C.blue} width={1} opacity={0.13} />
              ))}
              {batch.map((t, i) => {
                const a = firstAlarm(t, looks);
                return a === undefined ? null : <Dot key={`a${i}`} s={s} x={a + 1} y={sq(t[a])} r={2.4} color={C.red} stroke="none" opacity={0.6} />;
              })}
              {schedule !== "daily" &&
                looks.map((d) => (d < shown ? <VLine key={`l${d}`} s={s} x={d + 1} color={C.faint} dash="3 4" width={1.25} /> : null))}
              <Polyline s={s} points={traj.slice(0, shown).map((p, d) => [d + 1, sq(p)] as [number, number])} color={C.ink} width={2.75} />
              {looks
                .filter((d) => d < shown)
                .map((d) => (
                  <Dot key={`p${d}`} s={s} x={d + 1} y={sq(traj[d])} r={3.2} color="#fff" stroke={C.ink} strokeWidth={1.5} />
                ))}
              {alarm !== undefined && alarm < shown && (
                <g className="pi-pop">
                  <Dot s={s} x={alarm + 1} y={sq(traj[alarm])} r={7} color={C.red} />
                  <Label s={s} x={alarm + 1} y={sq(traj[alarm])} dx={10} dy={16} color={C.red} size={12} weight={700}>
                    peeker stops: &quot;B wins!&quot;
                  </Label>
                </g>
              )}
              {done && (
                <g className="pi-pop">
                  <Dot s={s} x={AA_DAYS} y={sq(final)} r={6} color={final < 0.05 ? C.red : C.blue} />
                  <Label s={s} x={AA_DAYS} y={sq(final)} dx={-8} dy={-10} anchor="end" color={C.ink} size={12} weight={600}>
                    day 28: {pIs(final)}
                  </Label>
                </g>
              )}
            </>
          )}
        </Plot>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Highlighted run", color: C.ink },
          ...(batch.length ? [{ label: `${fmtInt(batch.length)} other A/A runs`, color: C.blue }] : []),
          { label: "First false alarm at a scheduled look", color: C.red, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Novelty effect / change aversion: when to stop.
// ------------------------------------------------------------------

const NOV_DAYS = 42;
const NOV_NOISE = (() => {
  const rng = mulberry32(17);
  return Array.from({ length: NOV_DAYS }, () => randn(rng, 0, 0.9));
})();

export function NoveltyEffect() {
  const [mode, setMode] = useState<"novelty" | "aversion" | "none">("novelty");
  const [size, setSize] = useState(6);
  const [half, setHalf] = useState(4);
  const [longRun, setLongRun] = useState(1);
  const [stop, setStop] = useState(7);

  const sign = mode === "novelty" ? 1 : mode === "aversion" ? -1 : 0;
  const daily = (t: number) => longRun + sign * size * Math.pow(2, -(t - 1) / half);
  const cum = (d: number) => {
    const k = Math.max(1, Math.round(d));
    let s = 0;
    for (let t = 1; t <= k; t++) s += daily(t);
    return s / k;
  };
  const reported = cum(stop);
  const err = reported - longRun;

  return (
    <Figure
      title="Novelty effect: the gain that fades"
      caption={
        <>
          Orange: the true gain each day. It is a lasting part plus a short-lived bump that halves every few days (people
          tap the shiny new thing, or dislike the change). Dots: noisy daily readings. Blue: the average so far, which is
          what you would report if you stopped that day. Drag the blue handle to choose the day you stop.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="First reaction"
              value={mode}
              onChange={setMode}
              options={[
                { value: "novelty", label: "Novelty" },
                { value: "aversion", label: "Change aversion" },
                { value: "none", label: "None" },
              ]}
            />
            <Slider label="Stop the test on day" value={stop} min={1} max={NOV_DAYS} step={1} onChange={setStop} format={(v) => String(v)} />
            <Slider label="Size of the first bump" value={size} min={0} max={8} step={0.5} onChange={setSize} format={(v) => `${fmt(v, 1)}%`} />
            <Slider label="Days for the bump to halve" value={half} min={1} max={14} step={0.5} onChange={setHalf} format={(v) => `${fmt(v, 1)} days`} />
            <Slider label="True lasting gain" value={longRun} min={-1} max={3} step={0.1} onChange={setLongRun} format={(v) => `${signed(v, 1)}%`} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label={`Gain you report (day ${stop})`} value={`${signed(reported, 2)}%`} color={C.blue} />
            <Readout label="Lasting gain" value={`${signed(longRun, 2)}%`} color={C.ink} />
            <Readout label="Error" value={`${signed(err, 2)} pp`} sub={Math.abs(err) < 0.25 ? "close enough" : err > 0 ? "too high" : "too low"} />
          </Readouts>
        </div>
      }
    >
      <Plot x={[0.5, NOV_DAYS + 0.5]} y={[-9, 11]} height={330} xTicks={[1, 7, 14, 21, 28, 35, 42]} xLabel="Day of experiment" yLabel="Gain of B over A (%)" ariaLabel="Daily gain and average gain so far, over time">
        {(s) => (
          <>
            {[7, 14, 21, 28, 35].map((d) => (
              <VLine key={d} s={s} x={d + 0.5} color={C.grid} dash="" />
            ))}
            <HLine s={s} y={0} color={C.axis} dash="" />
            <HLine s={s} y={longRun} color={C.ink} dash="6 5" width={1.5} />
            {NOV_NOISE.map((e, i) => (
              <Dot key={i} s={s} x={i + 1} y={daily(i + 1) + e} r={3} color={C.orange} opacity={0.35} stroke="none" />
            ))}
            <FnPath s={s} f={daily} from={1} to={NOV_DAYS} color={C.orange} width={2.5} />
            <Polyline s={s} points={Array.from({ length: NOV_DAYS }, (_, i) => [i + 1, cum(i + 1)] as [number, number])} color={C.blue} width={2.75} />
            <Area s={s} f={() => 11} from={stop} to={NOV_DAYS + 0.5} base={-9} color={C.faint} opacity={0.12} />
            <VLine s={s} x={stop} color={C.blue} dash="4 4" />
            <Label s={s} x={NOV_DAYS} y={longRun} dy={-7} anchor="end" color={C.ink} size={11}>
              true lasting gain
            </Label>
            <DragPoint s={s} x={stop} y={reported} label="Stop day" color={C.blue} step={1} onChange={(nx) => setStop(Math.max(1, Math.min(NOV_DAYS, Math.round(nx))))} />
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "True daily gain", color: C.orange },
          { label: "Noisy daily reading", color: C.orange, shape: "dot" },
          { label: "Average so far, if you stop here", color: C.blue },
          { label: "Lasting gain", color: C.ink, dash: true },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Sample ratio mismatch: chi-square goodness of fit.
// ------------------------------------------------------------------

const SRM_PRESETS = [
  { label: "Looks fine", nLog: 5, share: 0.5015 },
  { label: "0.5% off at 1M users", nLog: 6, share: 0.505 },
  { label: "Small test, big gap", nLog: Math.log10(2000), share: 0.515 },
];

export function SrmCheck() {
  const [nLog, setNLog] = useState(5);
  const [share, setShare] = useState(0.5015);
  const N = Math.round(10 ** nLog);
  const nT = Math.round(N * share);
  const nC = N - nT;
  const E = N / 2;
  const chi = ((nT - E) ** 2 + (nC - E) ** 2) / E;
  const p = chi2Sf(chi, 1);
  const srm = p < 0.001;
  const xmax = Math.max(8, Math.min(chi * 1.2, 40));
  const shown = Math.min(chi, xmax * 0.97);

  return (
    <Figure
      title="Sample ratio mismatch (SRM) check"
      caption={
        <>
          You set a 50/50 split. If the coin toss and the logging work, the counts differ from 50/50 only by luck. Then
          the χ² score mostly lands where the curve is high (near 0). A tiny gap in percent is luck at 2,000 users and a
          red alarm at a million: a share of 50.5% then means 5,000 more users than expected in one group.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Total users in the test" value={nLog} min={3} max={7} step={0.01} onChange={setNLog} format={(v) => fmtInt(10 ** v)} />
            <Slider label="Share of users seen in treatment" value={share} min={0.47} max={0.53} step={0.0005} onChange={setShare} format={(v) => pct(v, 2)} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            {SRM_PRESETS.map((ps) => (
              <Button
                key={ps.label}
                size="sm"
                onClick={() => {
                  setNLog(ps.nLog);
                  setShare(ps.share);
                }}
              >
                {ps.label}
              </Button>
            ))}
          </div>
          <Readouts cols={4}>
            <Readout label="Control" value={fmtInt(nC)} color={C.blue} sub={`expected ${fmtInt(E)}`} />
            <Readout label="Treatment" value={fmtInt(nT)} color={C.orange} sub={`expected ${fmtInt(E)}`} />
            <Readout label="χ² score" value={fmt(chi, 2)} />
            <Readout label="p-value" value={fmtP(p)} sub={srm ? "SRM: don't trust results" : "no sign of SRM"} />
          </Readouts>
        </div>
      }
    >
      <div className={`pi-pop mb-3 rounded-xl px-4 py-2.5 text-[14px] ring-1 ${srm ? "bg-rose-50 text-rose-950 ring-rose-200" : "bg-emerald-50 text-emerald-950 ring-emerald-200"}`} key={String(srm)}>
        <span className="font-semibold">{srm ? "SRM alarm. " : "Split looks healthy. "}</span>
        {srm
          ? "Something other than luck decides who ends up in the data (a redirect that drops users, a bot filter, a crash in one group). Trust no number until it is found and fixed."
          : "A fair coin can make a gap like this. Go on to the metrics."}
      </div>
      <div className="mb-3">
        <div className="flex h-7 overflow-hidden rounded-lg text-[11px] font-semibold text-white">
          <div className="flex items-center justify-center transition-[width] duration-300" style={{ width: `${(nC / N) * 100}%`, background: C.blue }}>
            Control {pct(nC / N, 2)}
          </div>
          <div className="flex items-center justify-center transition-[width] duration-300" style={{ width: `${(nT / N) * 100}%`, background: C.orange }}>
            Treatment {pct(nT / N, 2)}
          </div>
        </div>
        <div className="relative h-2">
          <div className="absolute left-1/2 top-0 h-2 w-0.5 -translate-x-1/2 bg-zinc-800" />
        </div>
      </div>
      <Plot x={[0, xmax]} y={[0, 1.3]} height={240} xLabel="χ² score (1 degree of freedom)" yLabel="how often" ariaLabel="Chi-square curve with your score marked">
        {(s) => (
          <>
            <Area s={s} f={(x) => chi2Pdf(x, 1)} from={Math.max(0.005, shown)} to={xmax} color={srm ? C.red : C.blue} opacity={0.3} />
            <FnPath s={s} f={(x) => chi2Pdf(x, 1)} from={0.005} to={xmax} color={C.blue} width={2.25} />
            <VLine s={s} x={shown} color={srm ? C.red : C.ink} dash="" width={2} />
            <Label s={s} x={shown} y={1.15} dx={chi > xmax ? -6 : 6} anchor={chi > xmax ? "end" : "start"} color={srm ? C.red : C.ink} size={12} weight={600}>
              {chi > xmax ? `χ² = ${fmt(chi, 1)} (off the chart) →` : `χ² = ${fmt(chi, 2)}`}
            </Label>
          </>
        )}
      </Plot>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Multiple testing: Bonferroni vs Benjamini-Hochberg.
// ------------------------------------------------------------------

const MT_M = 20;
const MT_REAL = 4;
const MT_ALPHA = 0.05;
type MtPoint = { p: number; real: boolean };
type Method = "none" | "bonferroni" | "bh";

function mtBatch(rng: Rng): MtPoint[] {
  return Array.from({ length: MT_M }, (_, i) => {
    const real = i < MT_REAL;
    const z = randn(rng) + (real ? 3 : 0);
    return { p: Math.max(1e-6, 2 * (1 - normalCdf(Math.abs(z)))), real };
  }).sort((a, b) => a.p - b.p);
}

function rejectCount(sorted: readonly MtPoint[], method: Method): number {
  const m = sorted.length;
  if (method === "none") return sorted.filter((q) => q.p < MT_ALPHA).length;
  if (method === "bonferroni") return sorted.filter((q) => q.p < MT_ALPHA / m).length;
  let k = 0;
  for (let i = 0; i < m; i++) if (sorted[i].p <= ((i + 1) * MT_ALPHA) / m) k = i + 1;
  return k;
}

const LOG_TICK: Record<string, string> = { "-5": "1e-5", "-4": "1e-4", "-3": "0.001", "-2": "0.01", "-1": "0.1", "0": "1" };
const fmtLog = (v: number) => LOG_TICK[String(v)] ?? "";

const METHOD_LABEL: Record<Method, string> = { none: "No correction", bonferroni: "Bonferroni", bh: "Benjamini–Hochberg" };

export function MultipleTesting() {
  const [seed, setSeed] = useState(8);
  const [method, setMethod] = useState<Method>("none");
  const [reveal, setReveal] = useState(false);
  const pts = useMemo(() => mtBatch(mulberry32(seed)), [seed]);
  const k = rejectCount(pts, method);
  const rejected = pts.slice(0, k);
  const falseD = rejected.filter((q) => !q.real).length;
  const trueD = k - falseD;

  const longRun = useMemo(() => {
    const rng = mulberry32(2025);
    const R = 2000;
    const acc: Record<Method, { fwer: number; fdp: number; power: number }> = {
      none: { fwer: 0, fdp: 0, power: 0 },
      bonferroni: { fwer: 0, fdp: 0, power: 0 },
      bh: { fwer: 0, fdp: 0, power: 0 },
    };
    for (let r = 0; r < R; r++) {
      const b = mtBatch(rng);
      for (const m of ["none", "bonferroni", "bh"] as const) {
        const kk = rejectCount(b, m);
        const fd = b.slice(0, kk).filter((q) => !q.real).length;
        acc[m].fwer += fd > 0 ? 1 : 0;
        acc[m].fdp += kk ? fd / kk : 0;
        acc[m].power += (kk - fd) / MT_REAL;
      }
    }
    for (const m of ["none", "bonferroni", "bh"] as const) {
      acc[m].fwer /= R;
      acc[m].fdp /= R;
      acc[m].power /= R;
    }
    return acc;
  }, []);

  const lg = (p: number) => Math.log10(p);

  return (
    <Figure
      title="Many metrics: 20 checked, 4 really moved"
      caption={
        <>
          One test, 20 metrics, sorted from the smallest p-value (log scale: each step down is 10 times smaller). Four
          really moved and sixteen did not. Dots that pass the chosen rule are filled: they are your wins. Reveal the
          truth to count false wins, then switch rules. Bonferroni (α/m) guards against any false win but misses real
          effects. Benjamini–Hochberg (largest i with p₍ᵢ₎ ≤ iα/m) limits the share of wins that are false.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Correction"
              value={method}
              onChange={setMethod}
              options={[
                { value: "none", label: "None" },
                { value: "bonferroni", label: "Bonferroni" },
                { value: "bh", label: "BH (FDR)" },
              ]}
            />
            <div className="flex flex-wrap items-end gap-3">
              <Toggle label="Reveal which effects are real" checked={reveal} onChange={setReveal} />
              <Button onClick={() => setSeed(newSeed())}>New experiment</Button>
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Wins called" value={k} />
            <Readout label="Real ones" value={reveal ? trueD : "?"} color={C.orange} sub={`of ${MT_REAL} real effects`} />
            <Readout label="False ones" value={reveal ? falseD : "?"} color={C.blue} />
            <Readout label="Share of wins that are false" value={reveal ? (k ? pct(falseD / k, 0) : "—") : "?"} />
          </Readouts>
        </div>
      }
    >
      <Plot
        x={[0.3, MT_M + 0.7]}
        y={[-5, 0.15]}
        height={320}
        xTicks={[1, 5, 10, 15, 20]}
        yTicks={[-5, -4, -3, -2, -1, 0]}
        formatY={fmtLog}
        xLabel="Rank i (smallest p-value first)"
        yLabel="p-value (log scale)"
        ariaLabel="Sorted p-values with the Bonferroni and Benjamini-Hochberg limits"
      >
        {(s) => (
          <>
            <HLine s={s} y={lg(MT_ALPHA)} color={C.ink} dash="" width={method === "none" ? 2.25 : 1} opacity={method === "none" ? 1 : 0.3} />
            <HLine s={s} y={lg(MT_ALPHA / MT_M)} color={C.violet} dash="7 4" width={method === "bonferroni" ? 2.25 : 1} opacity={method === "bonferroni" ? 1 : 0.35} />
            <FnPath s={s} f={(i) => lg((i * MT_ALPHA) / MT_M)} from={0.5} to={MT_M + 0.7} color={C.green} dash="2 4" width={method === "bh" ? 2.5 : 1} opacity={method === "bh" ? 1 : 0.35} />
            {pts.map((q, i) => {
              const rej = i < k;
              const col = reveal ? (q.real ? C.orange : C.blue) : C.text;
              return (
                <circle
                  key={i}
                  cx={s.x(i + 1)}
                  cy={s.y(lg(q.p))}
                  r={rej ? 6 : 5}
                  strokeWidth={2}
                  style={{ fill: rej ? col : "#fff", stroke: col, transition: "fill 300ms, stroke 300ms" }}
                />
              );
            })}
            <Label s={s} x={MT_M + 0.6} y={lg(MT_ALPHA)} dy={-6} anchor="end" color={C.ink} size={11}>
              α = 0.05
            </Label>
            <Label s={s} x={MT_M + 0.6} y={lg(MT_ALPHA / MT_M)} dy={14} anchor="end" color={C.violet} size={11}>
              Bonferroni α/m
            </Label>
            <Label s={s} x={8} y={lg((8 * MT_ALPHA) / MT_M)} dx={6} dy={14} color={C.green} size={11}>
              BH: iα/m
            </Label>
          </>
        )}
      </Plot>
      <Legend
        className="mt-2"
        items={[
          { label: "Real effect (after reveal)", color: C.orange, shape: "dot" },
          { label: "No effect (after reveal)", color: C.blue, shape: "dot" },
          { label: "Filled = called a win", color: C.text, shape: "dot" },
        ]}
      />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-[13px]">
          <thead>
            <tr className="border-b border-zinc-200 text-[11px] uppercase tracking-wide text-zinc-500">
              <th className="py-1.5 pr-3 font-semibold">Over 2,000 simulated experiments</th>
              <th className="py-1.5 pr-3 font-semibold">Chance of any false win</th>
              <th className="py-1.5 pr-3 font-semibold">Average share of false wins</th>
              <th className="py-1.5 font-semibold">Power (real effects found)</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {(["none", "bonferroni", "bh"] as const).map((m) => (
              <tr key={m} className={`border-b border-zinc-100 ${m === method ? "bg-indigo-50/60" : ""}`}>
                <td className="py-1.5 pr-3 font-sans font-medium text-zinc-800">{METHOD_LABEL[m]}</td>
                <td className="py-1.5 pr-3">{pct(longRun[m].fwer, 1)}</td>
                <td className="py-1.5 pr-3">{pct(longRun[m].fdp, 1)}</td>
                <td className="py-1.5">{pct(longRun[m].power, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 6. CUPED: subtract what the pre-period already predicts.
// ------------------------------------------------------------------

const CU_N = 200;
const CU_TAU = 0.4;
const CU_SD = 2;
const CU_BASE = (() => {
  const rng = mulberry32(31);
  return Array.from({ length: 2 * CU_N }, (_, i) => ({ zx: randn(rng), e: randn(rng), t: i % 2 === 1 }));
})();

function cupedExperiment(units: readonly { zx: number; e: number; t: boolean }[], rho: number) {
  const xs = units.map((u) => 10 + CU_SD * u.zx);
  const ys = units.map((u) => 10 + (u.t ? CU_TAU : 0) + CU_SD * (rho * u.zx + Math.sqrt(1 - rho * rho) * u.e));
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  const theta = sxy / sxx;
  const adj = ys.map((y, i) => y - theta * (xs[i] - mx));
  const diff = (v: readonly number[]) => {
    let s1 = 0;
    let s0 = 0;
    let n1 = 0;
    let n0 = 0;
    units.forEach((u, i) => {
      if (u.t) {
        s1 += v[i];
        n1++;
      } else {
        s0 += v[i];
        n0++;
      }
    });
    return s1 / n1 - s0 / n0;
  };
  return { xs, ys, adj, theta, raw: diff(ys), cuped: diff(adj) };
}

export function CupedDemo() {
  const [rho, setRho] = useState(0.7);
  const [apply, setApply] = useState(false);
  const one = useMemo(() => cupedExperiment(CU_BASE, rho), [rho]);
  const sims = useMemo(() => {
    const rng = mulberry32(77);
    const raw: number[] = [];
    const cup: number[] = [];
    for (let r = 0; r < 300; r++) {
      const units = Array.from({ length: 2 * CU_N }, (_, i) => ({ zx: randn(rng), e: randn(rng), t: i % 2 === 1 }));
      const res = cupedExperiment(units, rho);
      raw.push(res.raw);
      cup.push(res.cuped);
    }
    return { raw, cup };
  }, [rho]);

  const seRaw = CU_SD * Math.sqrt(2 / CU_N);
  const seCup = seRaw * Math.sqrt(1 - rho * rho);
  const powerOf = (se: number) => 1 - normalCdf(1.96 - CU_TAU / se) + normalCdf(-1.96 - CU_TAU / se);
  const sigRaw = sims.raw.filter((d) => Math.abs(d / seRaw) > 1.96).length / sims.raw.length;
  const sigCup = sims.cup.filter((d) => Math.abs(d / seCup) > 1.96).length / sims.cup.length;
  const yv = apply ? one.adj : one.ys;
  const m1 = mean(yv.filter((_, i) => CU_BASE[i].t));
  const m0 = mean(yv.filter((_, i) => !CU_BASE[i].t));
  const hRaw = histBars(sims.raw, -0.6, 1.4, 40, true, C.faint);
  const hCup = histBars(sims.cup, -0.6, 1.4, 40, true, C.indigo);
  const hmax = Math.max(...hCup.map((b) => b.y), ...hRaw.map((b) => b.y)) * 1.1;

  return (
    <Figure
      title="CUPED: compare each user with their past"
      caption={
        <>
          Left: each dot is a user, with their number before the test (x) and during it (y). Much of the spread in y is
          because heavy users stay heavy, which has nothing to do with the change. Switch CUPED on to replace y with
          y − θ(x − x̄). The dots squeeze up and down, while the gap between the group averages hardly moves. Right:
          the estimated effect in 300 repeated tests, without and with CUPED. Same centre, much less spread.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="ρ: how closely the past predicts the test period" value={rho} min={0} max={0.95} step={0.01} onChange={setRho} format={(v) => fmt(v, 2)} />
            <div className="flex items-end">
              <Toggle label="Apply CUPED adjustment" checked={apply} onChange={setApply} />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="Variance removed" value={pct(rho * rho, 0)} sub="= ρ²" />
            <Readout label="Same power as raw with" value={`${fmt(1 / (1 - rho * rho), 2)}× users`} sub="= 1 / (1 − ρ²)" />
            <Readout label="Wins found, raw" value={pct(sigRaw, 0)} color={C.faint} sub={`theory ${pct(powerOf(seRaw), 0)}`} />
            <Readout label="Wins found, CUPED" value={pct(sigCup, 0)} color={C.indigo} sub={`theory ${pct(powerOf(seCup), 0)}`} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Plot x={[3, 17]} y={[1, 19]} width={420} height={340} xLabel="Before the test, x" yLabel={apply ? "Adjusted metric y − θ(x − x̄)" : "During the test, y"} ariaLabel="Each user before the test and during it">
            {(s) => (
              <>
                {one.xs.map((x, i) => (
                  <circle
                    key={i}
                    cx={s.x(x)}
                    cy={s.y(yv[i])}
                    r={2.6}
                    fill={CU_BASE[i].t ? C.orange : C.blue}
                    fillOpacity={0.55}
                    style={{ transition: "cy 600ms cubic-bezier(.2,.8,.2,1)" }}
                  />
                ))}
                <HLine s={s} y={m0} color={C.blue} dash="" width={2.5} />
                <HLine s={s} y={m1} color={C.orange} dash="" width={2.5} />
                {!apply && <FnPath s={s} f={(x) => mean(one.ys) + one.theta * (x - mean(one.xs))} color={C.ink} dash="5 4" width={1.5} />}
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "Control user / average", color: C.blue },
              { label: "Treatment user / average", color: C.orange },
              { label: `slope θ = ${fmt(one.theta, 2)}`, color: C.ink, dash: true },
            ]}
          />
        </div>
        <div>
          <Plot x={[-0.6, 1.4]} y={[0, hmax]} width={420} height={340} yTicks={[]} xLabel="Estimated effect (true = 0.4)" ariaLabel="Spread of estimated effects, raw and CUPED">
            {(s) => (
              <>
                <Bars s={s} data={hRaw} opacity={0.55} gap={1} />
                <Bars s={s} data={hCup} opacity={0.6} gap={1} />
                <VLine s={s} x={CU_TAU} color={C.ink} dash="" width={2} />
                <VLine s={s} x={0} color={C.red} width={1.5} />
                <Label s={s} x={0} y={hmax * 0.92} dx={-5} anchor="end" color={C.red} size={11}>
                  no effect
                </Label>
              </>
            )}
          </Plot>
          <Legend
            className="mt-1"
            items={[
              { label: "Raw gap in averages", color: C.faint, shape: "box" },
              { label: "CUPED estimate", color: C.indigo, shape: "box" },
              { label: "True effect", color: C.ink },
            ]}
          />
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 7. Guardrails: read the scorecard, make the call.
// ------------------------------------------------------------------

type Decision = "ship" | "no" | "stop";
type MetricRow = { name: string; kind: "Primary" | "Guardrail" | "Sanity"; est: number; lo: number; hi: number; good: "up" | "down"; tol?: number; text?: string };

const SCENARIOS: { title: string; rows: MetricRow[]; answer: Decision; why: string }[] = [
  {
    title: "New search ranking",
    rows: [
      { name: "Searches with a click (OEC)", kind: "Primary", est: 2.1, lo: 0.8, hi: 3.4, good: "up" },
      { name: "Revenue per user", kind: "Guardrail", est: 1.2, lo: -0.1, hi: 2.5, good: "up", tol: -1 },
      { name: "Page load time", kind: "Guardrail", est: 0.3, lo: -0.5, hi: 1.1, good: "down", tol: 2 },
      { name: "Sample ratio (SRM p = 0.62)", kind: "Sanity", est: 0, lo: 0, hi: 0, good: "up", text: "OK" },
    ],
    answer: "ship",
    why: "The main metric went up and its whole interval is above zero. No guardrail passes its limit (page load stays well under +2%), and the split is healthy. Ship.",
  },
  {
    title: "Infinite scroll on the feed",
    rows: [
      { name: "Sessions per user (OEC)", kind: "Primary", est: 3.0, lo: 1.6, hi: 4.4, good: "up" },
      { name: "Page load time", kind: "Guardrail", est: 4.2, lo: 3.1, hi: 5.3, good: "down", tol: 2 },
      { name: "Crash rate", kind: "Guardrail", est: 0.1, lo: -0.9, hi: 1.1, good: "down", tol: 2 },
      { name: "Sample ratio (SRM p = 0.41)", kind: "Sanity", est: 0, lo: 0, hi: 0, good: "up", text: "OK" },
    ],
    answer: "no",
    why: "The win is real, but pages load 3–5% slower, past the +2% limit. Guardrails stop one win from quietly making the product worse. Fix the speed and test again.",
  },
  {
    title: "Redesigned checkout",
    rows: [
      { name: "Purchase conversion (OEC)", kind: "Primary", est: 4.5, lo: 3.0, hi: 6.0, good: "up" },
      { name: "Refund rate", kind: "Guardrail", est: -0.4, lo: -1.6, hi: 0.8, good: "down", tol: 2 },
      { name: "Sample ratio (SRM p = 0.00001)", kind: "Sanity", est: 0, lo: 0, hi: 0, good: "up", text: "FAIL" },
    ],
    answer: "stop",
    why: "The split is broken (SRM p = 0.00001). Something other than luck removed users from one group, such as a redirect that loses slow phones. A big, clean-looking win on top of SRM is the classic trap. Find the bug before reading any metric.",
  },
  {
    title: "Bigger 'Buy' button on ads",
    rows: [
      { name: "Ad click-through (OEC)", kind: "Primary", est: 5.2, lo: 3.9, hi: 6.5, good: "up" },
      { name: "Revenue per user", kind: "Guardrail", est: -2.0, lo: -3.1, hi: -0.9, good: "up", tol: -1 },
      { name: "Unsubscribe rate", kind: "Guardrail", est: 0.6, lo: -0.6, hi: 1.8, good: "down", tol: 2 },
      { name: "Sample ratio (SRM p = 0.77)", kind: "Sanity", est: 0, lo: 0, hi: 0, good: "up", text: "OK" },
    ],
    answer: "no",
    why: "Clicks went up but revenue per user went down. Its whole interval is below zero and reaches well past the −1% limit. Clicks by accident make a bad main metric. Don't ship, and pick a better one.",
  },
];

const AX = [-6, 7] as const;
function ciX(v: number) {
  return ((v - AX[0]) / (AX[1] - AX[0])) * 300;
}

function MetricBar({ r }: { r: MetricRow }) {
  if (r.kind === "Sanity") {
    return <Chip tone={r.text === "OK" ? "green" : "red"}>{r.text === "OK" ? "split healthy" : "sample ratio mismatch"}</Chip>;
  }
  const breach = r.tol !== undefined && (r.good === "down" ? r.hi > r.tol : r.lo < r.tol);
  const sig = r.lo > 0 || r.hi < 0;
  const good = r.good === "up" ? r.est > 0 : r.est < 0;
  const color = breach ? C.red : sig ? (good ? C.aqua : C.red) : C.muted;
  return (
    <svg viewBox="0 0 300 26" className="block h-7 w-full" aria-label={`${r.name}: ${signed(r.est, 1)}% [${signed(r.lo, 1)}, ${signed(r.hi, 1)}]`}>
      {r.tol !== undefined && (
        <rect x={r.good === "down" ? ciX(r.tol) : 0} y={2} width={r.good === "down" ? 300 - ciX(r.tol) : ciX(r.tol)} height={22} fill={C.red} opacity={0.08} />
      )}
      {r.tol !== undefined && <line x1={ciX(r.tol)} x2={ciX(r.tol)} y1={2} y2={24} stroke={C.red} strokeDasharray="3 3" strokeWidth={1} />}
      <line x1={ciX(0)} x2={ciX(0)} y1={0} y2={26} stroke={C.axis} strokeWidth={1.25} />
      <line x1={ciX(r.lo)} x2={ciX(r.hi)} y1={13} y2={13} stroke={color} strokeWidth={4} strokeLinecap="round" />
      <circle cx={ciX(r.est)} cy={13} r={5} fill="#fff" stroke={color} strokeWidth={2.5} />
    </svg>
  );
}

export function ShipItScorecard() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<Decision | null>(null);
  const [score, setScore] = useState(0);
  const sc = SCENARIOS[idx];

  function pick(d: Decision) {
    if (picked) return;
    setPicked(d);
    if (d === sc.answer) setScore(score + 1);
  }

  return (
    <Figure
      title="Game: read the report, make the call"
      caption={
        <>
          Each row is a change in percent (treatment compared with control). The bar is its 95% confidence interval:
          the likely range. Shaded red areas are beyond a guardrail limit: more harm than you agreed to accept. You
          decide: ship, don&apos;t ship, or stop because the test itself is broken.
        </>
      }
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Readouts cols={2}>
            <Readout label="Score" value={`${score} / ${SCENARIOS.length}`} />
            <Readout label="Experiment" value={`${idx + 1} of ${SCENARIOS.length}`} />
          </Readouts>
          <div className="flex-1" />
          <Button
            variant="ghost"
            onClick={() => {
              setIdx(0);
              setPicked(null);
              setScore(0);
            }}
          >
            Restart
          </Button>
        </div>
      }
    >
      <div key={idx} className="pi-pop">
        <div className="text-[15px] font-semibold text-zinc-900">{sc.title}</div>
        <div className="mt-3 space-y-2">
          {sc.rows.map((r) => (
            <div key={r.name} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_4.5rem] items-center gap-3 rounded-lg border border-zinc-100 px-3 py-1.5">
              <div className="min-w-0">
                <div className="truncate text-[13px] font-medium text-zinc-800 max-sm:whitespace-normal max-sm:leading-tight">{r.name}</div>
                <div className="text-[11px] text-zinc-500">
                  {r.kind}
                  {r.tol !== undefined ? ` · limit ${signed(r.tol, 0)}%` : ""}
                </div>
              </div>
              <MetricBar r={r} />
              <div className="text-right font-mono text-[12px] tabular-nums text-zinc-800">{r.kind === "Sanity" ? "" : `${signed(r.est, 1)}%`}</div>
            </div>
          ))}
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_4.5rem] gap-3 px-3 text-[10.5px] text-zinc-400">
            <span />
            <div className="relative h-3">
              {[-5, 0, 5].map((v) => (
                <span key={v} className="absolute -translate-x-1/2" style={{ left: `${(ciX(v) / 300) * 100}%` }}>
                  {signed(v, 0)}%
                </span>
              ))}
            </div>
            <span />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              ["ship", "Ship it"],
              ["no", "Don't ship"],
              ["stop", "Stop: experiment is broken"],
            ] as const
          ).map(([d, label]) => {
            const style = !picked
              ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40"
              : d === sc.answer
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : d === picked
                  ? "border-rose-300 bg-rose-50 text-rose-900"
                  : "border-zinc-200 bg-white opacity-50";
            return (
              <button key={d} type="button" disabled={picked !== null} onClick={() => pick(d)} className={`rounded-xl border px-4 py-2 text-[14px] font-semibold transition-colors ${style}`}>
                {label}
              </button>
            );
          })}
        </div>
        {picked && (
          <div className={`pi-pop mt-3 rounded-xl px-4 py-3 text-[14px] leading-relaxed ${picked === sc.answer ? "bg-emerald-50 text-emerald-950" : "bg-amber-50 text-amber-950"}`}>
            <span className="font-semibold">{picked === sc.answer ? "Right call. " : "Not quite. "}</span>
            {sc.why}
            {idx < SCENARIOS.length - 1 && (
              <div className="mt-3">
                <Button
                  variant="primary"
                  onClick={() => {
                    setIdx(idx + 1);
                    setPicked(null);
                  }}
                >
                  Next experiment →
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Figure>
  );
}

