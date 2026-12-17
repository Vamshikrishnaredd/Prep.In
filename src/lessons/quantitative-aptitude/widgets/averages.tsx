"use client";

import { useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Arrow, Bars, Dot, HLine, Label, Plot, Polyline, Seg, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const num = (v: number) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(2));

/* ---------- 1. Balance beam ---------- */

const BEAM_Y = [1.9, 2.8, 3.7, 4.6, 5.5];

export function BalanceBeamFigure() {
  const [vals, setVals] = useState([12, 25, 40, 55, 78]);
  const [fulcrum, setFulcrum] = useState(30);
  const [base, setBase] = useState(40);
  const n = vals.length;
  const sum = vals.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const net = vals.reduce((a, v) => a + (v - fulcrum), 0);
  const tilt = Math.max(-1, Math.min(1, net / 200)) * 0.5;
  const beamY = (x: number) => 0.9 - (tilt * (x - fulcrum)) / 50;
  const devBase = vals.map((v) => v - base);
  const avgDev = devBase.reduce((a, b) => a + b, 0) / n;
  const verdict = Math.abs(net) < 1e-9 ? "Balanced" : net > 0 ? "Tips right" : "Tips left";

  return (
    <Figure
      title="Balance beam: the average is the balance point"
      caption="Drag the weights along the beam. Move the fulcrum and watch the beam tip. It balances only at the average, where the pulls to the left and right cancel."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Fulcrum position" value={fulcrum} onChange={setFulcrum} min={0} max={100} step={1} />
          <Slider label="Assumed mean (base)" value={base} onChange={setBase} min={0} max={100} step={1} />
          <Button onClick={() => setFulcrum(Math.round(mean * 100) / 100)} variant="secondary" size="sm">
            Put fulcrum at the average
          </Button>
        </ControlGrid>
      }
    >
      <Plot x={[0, 100]} y={[0, 6.4]} ariaLabel="Beam with five weights and a fulcrum" height={300}>
        {(s) => (
          <>
            <Polyline s={s} points={[[0, beamY(0)], [100, beamY(100)]]} color={C.ink} />
            <Polyline s={s}
              points={[[fulcrum - 2.5, 0], [fulcrum + 2.5, 0], [fulcrum, r3(beamY(fulcrum))]]}
              color={Math.abs(net) < 1e-9 ? C.green : C.orange}
              fill={Math.abs(net) < 1e-9 ? C.green : C.orange}
              closed
            />
            <VLine s={s} x={base} color={C.violet} />
            <Label s={s} x={base} y={6.1} anchor={base > 80 ? "end" : "start"} dx={base > 80 ? -4 : 0} color={C.violet} size={11}>{`base ${base}`}</Label>
            <Dot s={s} x={mean} y={0.25} r={4} color={C.green} title={`Average ${num(mean)}`} />
            {vals.map((v, i) => (
              <g key={i}>
                <Seg s={s} x1={v} y1={BEAM_Y[i]} x2={v} y2={r3(beamY(v))} color={C.faint} dash="3 3" />
                <Arrow s={s} from={[fulcrum, BEAM_Y[i]]} to={[v, BEAM_Y[i]]} color={v >= fulcrum ? C.green : C.red} />
                <Label s={s} x={v} y={BEAM_Y[i]} dy={-12} size={11}>{String(v)}</Label>
              </g>
            ))}
            {vals.map((v, i) => (
              <DragPoint
                key={`d${i}`}
                s={s}
                x={v}
                y={BEAM_Y[i]}
                lock="x"
                label=""
                step={1}
                xRange={[0, 100]}
                color={C.blue}
                r={8}
                onChange={(nx) => setVals((p) => p.map((q, j) => (j === i ? Math.round(nx) : q)))}
              />
            ))}
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Average" value={num(mean)} color={C.green} sub={`${sum} / ${n}`} />
        <Readout label="Net pull from fulcrum" value={num(net)} color={Math.abs(net) < 1e-9 ? C.green : C.orange} sub={verdict} />
        <Readout label={`Average of gaps from ${base}`} value={num(avgDev)} sub={devBase.map((d) => (d > 0 ? `+${d}` : String(d))).join(" ")} />
        <Readout label={`Base + average gap`} value={num(base + avgDev)} color={C.violet} sub="same average" />
      </Readouts>
    </Figure>
  );
}

/* ---------- 2. Replace a member / new member joins ---------- */

export function ReplaceFigure() {
  const [mode, setMode] = useState<"replace" | "join">("replace");
  const [n, setN] = useState(6);
  const [avg, setAvg] = useState(50);
  const [delta, setDelta] = useState(3);
  const [old, setOld] = useState(40);

  const newAvg = avg + delta;
  const incoming = mode === "replace" ? old + n * delta : avg + (n + 1) * delta;
  const others = (n * avg - old) / (n - 1);
  const top = Math.max(avg, newAvg, old, incoming, 40) + 15;
  const bars: { x0: number; x1: number; y: number; color: string; title: string }[] = [];
  if (mode === "replace") {
    bars.push({ x0: 0.1, x1: 0.5, y: old, color: C.orange, title: `Old member ${old}` });
    bars.push({ x0: 0.5, x1: 0.9, y: Math.max(0, incoming), color: C.green, title: `New member ${num(incoming)}` });
    for (let i = 1; i < n; i++) bars.push({ x0: i + 0.1, x1: i + 0.9, y: others, color: C.blue, title: `Other member ${num(others)}` });
  } else {
    for (let i = 0; i < n; i++) bars.push({ x0: i + 0.1, x1: i + 0.9, y: avg, color: C.blue, title: `Member ${avg}` });
    bars.push({ x0: n + 0.1, x1: n + 0.9, y: Math.max(0, incoming), color: C.green, title: `New member ${num(incoming)}` });
  }
  const bad = incoming < 0 || (mode === "replace" && others < 0);

  return (
    <Figure
      title={mode === "replace" ? "Replace one member: the average moves by delta" : "A new member joins: the average moves by delta"}
      caption={
        mode === "replace"
          ? "Total changes by exactly n times delta, so the new person is the old person plus n times delta (minus if the average falls)."
          : "The new person must be the old average plus (n + 1) times delta. The old members' total does not change."
      }
      controls={
        <ControlGrid cols={2}>
          <Segmented
            options={[{ value: "replace", label: "Replace one" }, { value: "join", label: "New member joins" }]}
            value={mode}
            onChange={(v) => setMode(v as "replace" | "join")}
          />
          <Slider label="Members n" value={n} onChange={setN} min={3} max={9} step={1} />
          <Slider label="Old average" value={avg} onChange={setAvg} min={30} max={80} step={1} />
          <Slider label="Average rises by" value={delta} onChange={setDelta} min={-8} max={8} step={1} format={(v) => (v > 0 ? `+${v}` : String(v))} />
          {mode === "replace" && <Slider label="Old person's value" value={old} onChange={setOld} min={10} max={90} step={1} />}
        </ControlGrid>
      }
    >
      <Plot x={[0, mode === "replace" ? Math.max(n, 6) : n + 1]} y={[0, top]} ariaLabel="Bars for each member and the old and new average lines" height={280}>
        {(s) => (
          <>
            <Bars s={s} data={bars} />
            <HLine s={s} y={avg} color={C.muted} />
            <HLine s={s} y={newAvg} color={C.green} dash="0" />
            <Label s={s} x={s.xDomain[1]} y={newAvg} anchor="end" dy={newAvg >= avg ? -6 : 14} color={C.green} size={11}>{`new average ${newAvg}`}</Label>
            <Label s={s} x={s.xDomain[1]} y={avg} anchor="end" dy={newAvg >= avg ? 14 : -6} color={C.muted} size={11}>{`old average ${avg}`}</Label>
          </>
        )}
      </Plot>
      <Readouts cols={3}>
        <Readout label="Change in total" value={mode === "replace" ? `${n} x ${delta} = ${n * delta}` : `${n + 1} x ${newAvg} - ${n} x ${avg}`} sub={mode === "replace" ? "n x delta" : "new total - old total"} />
        <Readout label="New person's value" value={bad ? "not possible" : num(incoming)} color={bad ? C.red : C.green} sub={mode === "replace" ? `${old} + ${n * delta}` : `${avg} + ${(n + 1) * delta}`} />
        <Readout label="Check: new average" value={num(newAvg)} sub={bad ? "values must stay positive" : "matches the target"} />
      </Readouts>
    </Figure>
  );
}

/* ---------- 3. Weighted average of groups ---------- */

const GROUP_COLORS = [C.blue, C.orange, C.aqua];

export function WeightedFigure() {
  const [groups, setGroups] = useState(3);
  const [sizes, setSizes] = useState([20, 40, 10]);
  const [avgs, setAvgs] = useState([40, 70, 85]);
  const used = groups;
  const totalSize = sizes.slice(0, used).reduce((a, b) => a + b, 0);
  const weighted = sizes.slice(0, used).reduce((a, sz, i) => a + sz * avgs[i], 0) / totalSize;
  const naive = avgs.slice(0, used).reduce((a, b) => a + b, 0) / used;
  const gaps = Array.from({ length: used }, (_, i) => sizes[i] * (avgs[i] - weighted));

  return (
    <Figure
      title="Weighted average: the bigger group pulls harder"
      caption="Each ball is a section. Its size is the weight. Drag a ball to change that section's average. The balance point leans towards the biggest section, not to the middle of the averages."
      controls={
        <ControlGrid cols={3}>
          <Segmented options={[{ value: "2", label: "2 sections" }, { value: "3", label: "3 sections" }]} value={String(groups)} onChange={(v) => setGroups(Number(v))} />
          {[0, 1, 2].slice(0, used).map((i) => (
            <Slider
              key={i}
              label={`Section ${"ABC"[i]} size`}
              value={sizes[i]}
              onChange={(v) => setSizes((p) => p.map((q, j) => (j === i ? v : q)))}
              min={5}
              max={60}
              step={1}
            />
          ))}
        </ControlGrid>
      }
    >
      <Plot x={[20, 100]} y={[0, 4]} ariaLabel="Weighted beam with section averages and the combined average" height={240}>
        {(s) => (
          <>
            <Seg s={s} x1={20} y1={1} x2={100} y2={1} color={C.ink} />
            <Polyline s={s} points={[[weighted - 1.6, 0.1], [weighted + 1.6, 0.1], [weighted, 0.95]]} color={C.green} fill={C.green} closed />
            <VLine s={s} x={naive} color={C.red} />
            <Label s={s} x={naive} y={3.7} color={C.red} size={11}>{`average of averages ${num(naive)}`}</Label>
            {Array.from({ length: used }, (_, i) => (
              <g key={i}>
                <Dot s={s} x={avgs[i]} y={1.9} r={7 + sizes[i] / 4} color={GROUP_COLORS[i]} opacity={0.35} title={`Section ${"ABC"[i]}: ${sizes[i]} students`} />
                <Label s={s} x={avgs[i]} y={1.9} size={12}>{`${"ABC"[i]} (${sizes[i]})`}</Label>
                <DragPoint
                  s={s}
                  x={avgs[i]}
                  y={1.9}
                  lock="x"
                label=""
                  step={1}
                  xRange={[20, 100]}
                  color={GROUP_COLORS[i]}
                  r={5}
                  onChange={(nx) => setAvgs((p) => p.map((q, j) => (j === i ? Math.round(nx) : q)))}
                />
              </g>
            ))}
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Combined average" value={num(weighted)} color={C.green} sub="total marks / total students" />
        <Readout label="Trap answer" value={num(naive)} color={C.red} sub="average of the averages" />
        <Readout label="Students" value={String(totalSize)} sub={sizes.slice(0, used).join(" + ")} />
        <Readout label="Pulls (size x gap)" value={num(gaps.reduce((a, b) => a + b, 0))} sub={gaps.map((g) => num(g)).join("  ")} />
      </Readouts>
    </Figure>
  );
}

/* ---------- 4a. Consecutive numbers ---------- */

export function ConsecutiveFigure() {
  const [first, setFirst] = useState(11);
  const [count, setCount] = useState(7);
  const [step, setStep] = useState(2);
  const terms = Array.from({ length: count }, (_, i) => first + i * step);
  const last = terms[terms.length - 1];
  const avg = terms.reduce((a, b) => a + b, 0) / count;
  const midIdx = (count - 1) / 2;

  return (
    <Figure
      title="A run of equally spaced numbers: the average is the middle"
      caption="Pairs from the two ends always add to the same total (first + last). So the average is (first + last) / 2, and it sits in the middle of the run."
      controls={
        <ControlGrid cols={3}>
          <Slider label="First number" value={first} onChange={setFirst} min={1} max={60} step={1} />
          <Slider label="How many numbers" value={count} onChange={setCount} min={3} max={12} step={1} />
          <Segmented
            options={[{ value: "1", label: "Gap 1" }, { value: "2", label: "Gap 2 (odd or even)" }, { value: "5", label: "Gap 5" }]}
            value={String(step)}
            onChange={(v) => setStep(Number(v))}
          />
        </ControlGrid>
      }
    >
      <div className="flex flex-wrap items-center justify-center gap-2 py-2">
        {terms.map((t, i) => {
          const mid = Math.abs(i - midIdx) < 0.01;
          const pair = count - 1 - i;
          return (
            <div
              key={i}
              className="flex min-w-10 flex-col items-center rounded-lg border px-2 py-1 text-sm font-semibold"
              style={{
                borderColor: mid ? C.green : C.grid,
                backgroundColor: mid ? "#e4f6e9" : "transparent",
                color: C.text,
              }}
              title={`Pairs with ${terms[pair]}`}
            >
              <span>{t}</span>
              <span className="text-[10px] font-normal" style={{ color: C.muted }}>{i < pair ? `+${terms[pair]}` : i === pair ? "mid" : ""}</span>
            </div>
          );
        })}
      </div>
      <Readouts cols={3}>
        <Readout label="First + last" value={`${first} + ${last} = ${first + last}`} />
        <Readout label="Average" value={num(avg)} color={C.green} sub="(first + last) / 2" />
        <Readout label="Sum" value={String(avg * count)} sub={`${num(avg)} x ${count}`} />
      </Readouts>
    </Figure>
  );
}

/* ---------- 4b. Cricket average ---------- */

export function CricketFigure() {
  const [inns, setInns] = useState(10);
  const [avg, setAvg] = useState(40);
  const [raise, setRaise] = useState(2);
  const total = inns * avg;
  const target = avg + raise;
  const need = (inns + 1) * target - total;
  const ymax = Math.max(need, avg, target, 60) + 20;

  return (
    <Figure
      title="Batting average: how many runs in the next innings?"
      caption="Step the target up or down. The new innings must cover the extra runs every old innings needs (raise x n), and the raise for itself too: runs = old average + (n + 1) x raise."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Innings played" value={inns} onChange={setInns} min={4} max={25} step={1} />
          <Slider label="Current average" value={avg} onChange={setAvg} min={15} max={70} step={1} />
          <div className="flex items-center gap-2">
            <Button onClick={() => setRaise((r) => Math.max(-6, r - 1))} variant="secondary" size="sm">- 1</Button>
            <span className="min-w-28 text-center text-sm font-semibold">{`Change average by ${raise > 0 ? "+" : ""}${raise}`}</span>
            <Button onClick={() => setRaise((r) => Math.min(8, r + 1))} variant="secondary" size="sm">+ 1</Button>
          </div>
        </ControlGrid>
      }
    >
      <Plot x={[0, 4]} y={[0, ymax]} ariaLabel="Current average, target average and runs needed" height={240}>
        {(s) => (
          <>
            <Bars s={s}
              data={[
                { x0: 0.3, x1: 1, y: avg, color: C.blue, title: `Current average ${avg}` },
                { x0: 1.3, x1: 2, y: target, color: C.green, title: `Target average ${target}` },
                { x0: 2.3, x1: 3, y: Math.max(0, need), color: C.orange, title: `Runs needed ${need}` },
              ]}
            />
            <Label s={s} x={0.65} y={avg} dy={-8} size={12}>{`avg ${avg}`}</Label>
            <Label s={s} x={1.65} y={target} dy={-8} size={12}>{`target ${target}`}</Label>
            <Label s={s} x={2.65} y={Math.max(0, need)} dy={-8} size={12}>{`next innings ${need}`}</Label>
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Runs so far" value={`${inns} x ${avg} = ${total}`} />
        <Readout label="Total needed" value={`${inns + 1} x ${target} = ${(inns + 1) * target}`} />
        <Readout label="Runs in next innings" value={need < 0 ? "impossible" : String(need)} color={need < 0 ? C.red : C.orange} />
        <Readout label="Shortcut check" value={`${avg} + ${inns + 1} x ${raise} = ${avg + (inns + 1) * raise}`} sub="same answer" />
      </Readouts>
    </Figure>
  );
}

/* ---------- 5. Practice drill ---------- */

function genAverages(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 5);
  if (t === 0) {
    const a = ri(rng, 35, 60);
    const d = [ri(rng, -6, 6), ri(rng, -6, 6), ri(rng, -6, 6), ri(rng, -6, 6)];
    d.push(-d.reduce((x, y) => x + y, 0));
    const nums = d.map((x) => a + x);
    const total = nums.reduce((x, y) => x + y, 0);
    const { options, answer } = choices(rng, a, [a + 1, a - 1, a + 2, a - 2, a + 3]);
    return {
      prompt: `Find the average of ${nums.join(", ")}.`,
      options,
      answer,
      solution: `Sum = ${total}. Average = ${total} / 5 = ${a}.`,
      shortcut: `Take ${a} as the base: the gaps are ${d.map((x) => (x > 0 ? "+" + x : x)).join(", ")} and they add to 0, so the average is ${a}.`,
    };
  }
  if (t === 1) {
    const n = ri(rng, 5, 9);
    const a = ri(rng, 30, 60);
    const dl = ri(rng, 2, 6);
    const o = ri(rng, 20, 50);
    const nw = o + n * dl;
    const { options, answer } = choices(rng, nw, [o + dl, o + (n - 1) * dl, o + (n + 1) * dl, o - n * dl, nw + 5]);
    return {
      prompt: `The average mark of ${n} students is ${a}. A student who scored ${o} is replaced by another, and the average becomes ${a + dl}. What did the new student score?`,
      options,
      answer,
      solution: `Total rises by ${n} x ${dl} = ${n * dl}. New student = ${o} + ${n * dl} = ${nw}.`,
      shortcut: "Replacement: new = old + n x (rise in average).",
    };
  }
  if (t === 2) {
    const n = ri(rng, 5, 9);
    const a = ri(rng, 30, 60);
    const dl = ri(rng, 1, 4);
    const nw = a + (n + 1) * dl;
    const { options, answer } = choices(rng, nw, [a + n * dl, a + dl, a + (n - 1) * dl, a - (n + 1) * dl, nw + 5]);
    return {
      prompt: `The average age of ${n} players is ${a} years. When a new player joins, the average becomes ${a + dl}. How old is the new player?`,
      options,
      answer,
      solution: `New total = ${n + 1} x ${a + dl} = ${(n + 1) * (a + dl)}. Old total = ${n} x ${a} = ${n * a}. New player = ${nw}.`,
      shortcut: "Joins: new = old average + (n + 1) x (rise).",
    };
  }
  if (t === 3) {
    const [p, q] = pick(rng, [[1, 2], [2, 3], [1, 3], [3, 2], [1, 4], [3, 1]] as const);
    const m = ri(rng, 5, 10);
    const c = ri(rng, 50, 70);
    const k = ri(rng, 1, 4);
    const a1 = c - q * k;
    const a2 = c + p * k;
    const s1 = p * m;
    const s2 = q * m;
    const wrong = (a1 + a2) / 2;
    const { options, answer } = choices(rng, c, [wrong, c + 1, c - 1, c + 2, c - 2]);
    return {
      prompt: `Section A has ${s1} students with average ${a1}. Section B has ${s2} students with average ${a2}. Find the combined average.`,
      options,
      answer,
      solution: `Total marks = ${s1} x ${a1} + ${s2} x ${a2} = ${s1 * a1 + s2 * a2}. Students = ${s1 + s2}. Average = ${c}.`,
      shortcut: `Sizes are in the ratio ${p}:${q}. The balance point is nearer the bigger section. Do not take (${a1} + ${a2}) / 2.`,
    };
  }
  if (t === 4) {
    const k = ri(rng, 0, 2);
    if (k === 0) {
      const f = 2 * ri(rng, 5, 25) + 1;
      const n = ri(rng, 5, 9);
      const av = f + n - 1;
      const { options, answer } = choices(rng, av, [f + n, f + n - 2, f + n + 1, f + 2 * n, f + (n - 1) / 2]);
      return {
        prompt: `Find the average of ${n} consecutive odd numbers, the smallest being ${f}.`,
        options,
        answer,
        solution: `The numbers go up by 2, so the largest is ${f} + 2 x ${n - 1} = ${f + 2 * (n - 1)}. Average = (${f} + ${f + 2 * (n - 1)}) / 2 = ${av}.`,
        shortcut: "Equal gaps: average = middle term = (first + last) / 2.",
      };
    }
    if (k === 1) {
      const n = pick(rng, [9, 11, 15, 21, 25, 31]);
      const { options, answer } = choices(rng, (n + 1) / 2, [n / 2, (n + 1) / 2 + 1, (n - 1) / 2, n, (n + 1) / 2 + 2]);
      return {
        prompt: `Find the average of the first ${n} natural numbers.`,
        options,
        answer,
        solution: `Average = (1 + ${n}) / 2 = ${(n + 1) / 2}.`,
        shortcut: "First n natural numbers: average = (n + 1) / 2.",
      };
    }
    const n = ri(rng, 5, 15);
    const { options, answer } = choices(rng, n + 1, [n, n + 2, n - 1, 2 * n, n + 3]);
    return {
      prompt: `Find the average of the first ${n} even natural numbers.`,
      options,
      answer,
      solution: `Numbers: 2, 4, ... , ${2 * n}. Average = (2 + ${2 * n}) / 2 = ${n + 1}.`,
      shortcut: "First n even numbers: average = n + 1.",
    };
  }
  const n = ri(rng, 6, 15);
  const a = ri(rng, 30, 50);
  const dl = ri(rng, 1, 4);
  const need = a + (n + 1) * dl;
  const { options, answer } = choices(rng, need, [a + n * dl, a + dl, a + (n - 1) * dl, need + 10, need - 10]);
  return {
    prompt: `After ${n} innings a batsman averages ${a} runs. How many runs must he score in the next innings to raise his average by ${dl}?`,
    options,
    answer,
    solution: `Runs so far = ${n} x ${a} = ${n * a}. Needed total = ${n + 1} x ${a + dl} = ${(n + 1) * (a + dl)}. Next innings = ${need}.`,
    shortcut: `Next score = ${a} + ${n + 1} x ${dl} = ${need}.`,
  };
}

export function AveragesDrill() {
  return <PracticeDrill generate={genAverages} title="Averages drill" />;
}
