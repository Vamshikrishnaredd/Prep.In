"use client";

import { useMemo, useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { HLine, Plot, Polyline } from "@/components/viz/plot";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { mulberry32 } from "@/lib/rng";
import { FEATURE, KEYS, PEOPLE, shapley, teamValue, type Applicant, type FeatureKey } from "../loan-model";

/* ---------- shared helpers ---------- */

/** Percentage points with a sign: +3.3, −20.0. */
const points = (v: number) => {
  const t = Math.abs(v * 100).toFixed(1);
  if (t === "0.0") return "0.0";
  return `${v > 0 ? "+" : "−"}${t}`;
};
const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
/** ₹ without a trailing ".0". */
const rupees = (v: number) => `₹${Number.isInteger(Math.round(v * 10) / 10) ? Math.round(v) : v.toFixed(1)}`;
const round = (v: number) => Math.round(v * 1000) / 1000;

/* ---------- (a) TaxiOrders ---------- */

const RIDERS = [
  { name: "Asha", color: C.blue },
  { name: "Ravi", color: C.orange },
  { name: "Meena", color: C.violet },
];

const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

/** For one order of getting in: what each rider adds to the fare. */
function additions(order: number[], alone: number[]) {
  const adds = [0, 0, 0];
  let fare = 0;
  for (const i of order) {
    const next = Math.max(fare, alone[i]);
    adds[i] = next - fare;
    fare = next;
  }
  return adds;
}

export function TaxiOrders() {
  const [alone, setAlone] = useState([60, 120, 420]);
  const st = useStepper(ORDERS.length, { interval: 1600 });

  const rows = ORDERS.map((order) => additions(order, alone));
  const seen = rows.slice(0, st.i + 1);
  const average = RIDERS.map((_, j) => seen.reduce((s, r) => s + r[j], 0) / seen.length);
  const order = ORDERS[st.i];
  const now = rows[st.i];
  const total = Math.max(...alone);
  const longest = 600;
  const roadX = (fare: number) => round(24 + (fare / longest) * 312);

  const setFare = (j: number, v: number) => setAlone((old) => old.map((x, i) => (i === j ? v : x)));
  const story = order
    .map((i, k) => `${k === 0 ? `${RIDERS[i].name} gets in first` : `then ${RIDERS[i].name}`} and adds ${rupees(now[i])}`)
    .join(", ");

  return (
    <Figure
      title="Six orders of getting into one taxi"
      caption="Press Next to try the next order. Watch how much each rider adds, and how the bottom row (the average so far) changes. Move a slider to move a stop."
      controls={
        <div className="space-y-3">
          <StepControls stepper={st} />
          <ControlGrid cols={3}>
            {RIDERS.map((r, j) => (
              <Slider key={r.name} label={`${r.name} alone`} value={alone[j]} onChange={(v) => setFare(j, v)} min={30} max={longest} step={30} format={rupees} />
            ))}
          </ControlGrid>
        </div>
      }
    >
      <svg
        viewBox="0 0 360 150"
        className="mx-auto h-auto w-full max-w-lg"
        role="img"
        aria-label={`A road with three stops. Order ${st.i + 1} of 6: ${story}.`}
      >
        <line x1={24} y1={96} x2={roadX(longest)} y2={96} stroke={C.grid} strokeWidth={10} strokeLinecap="round" />
        <line x1={24} y1={96} x2={roadX(total)} y2={96} stroke={C.muted} strokeWidth={4} />
        <text x={24} y={118} fontSize={10} textAnchor="middle" fill={C.muted}>
          start
        </text>
        {RIDERS.map((r, j) => {
          const x = roadX(alone[j]);
          const y = 22 + j * 24;
          const turn = order.indexOf(j) + 1;
          const lit = now[j] > 0;
          const anchor = x > 250 ? "end" : x < 110 ? "start" : "middle";
          return (
            <g key={r.name}>
              <line x1={x} y1={y + 4} x2={x} y2={96} stroke={r.color} strokeWidth={1.5} strokeDasharray="3 3" />
              <circle cx={x} cy={96} r={6} fill={r.color} />
              <text x={x} y={y} fontSize={12} fontWeight={lit ? 700 : 400} textAnchor={anchor} fill={lit ? r.color : C.muted}>
                {`${turn}. ${r.name} adds ${rupees(now[j])}`}
              </text>
            </g>
          );
        })}
        <text x={24} y={140} fontSize={11} fill={C.text}>
          {`Order ${st.i + 1} of 6. The taxi fare ends at ${rupees(total)}.`}
        </text>
      </svg>

      <Narration>{`${story}. Together: ${rupees(total)}.`}</Narration>

      <div className="overflow-x-auto">
        <table className="w-full text-center text-sm tabular-nums">
          <thead>
            <tr>
              <th className="px-1 py-1 text-left font-medium">Order</th>
              {RIDERS.map((r) => (
                <th key={r.name} className="px-1 py-1 font-semibold" style={{ color: r.color }}>
                  {r.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ORDERS.map((o, k) => (
              <tr key={o.join("")} className={k === st.i ? "font-bold" : ""}>
                <td className="px-1 py-0.5 text-left">{o.map((i) => RIDERS[i].name[0]).join(", ")}</td>
                {RIDERS.map((r, j) => (
                  <td key={r.name} className="px-1 py-0.5">
                    {k <= st.i ? rupees(rows[k][j]) : "·"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Readouts cols={3}>
        {RIDERS.map((r, j) => (
          <Readout
            key={r.name}
            label={`${r.name}: average`}
            value={rupees(average[j])}
            color={r.color}
            sub={st.i === ORDERS.length - 1 ? "fair share" : `after ${st.i + 1} of 6 orders`}
          />
        ))}
      </Readouts>
    </Figure>
  );
}

/* ---------- (b) TeamBuilder ---------- */

const ASHA_PERSON = PEOPLE[0].a;
const maskKeys = (mask: number) => KEYS.filter((_, j) => mask & (1 << j));
/** The model's average answer for every one of the 16 teams of a person's facts. */
const allTeams = (a: Applicant) => Array.from({ length: 16 }, (_, mask) => teamValue(a, maskKeys(mask)));
const ASHA_TEAMS = allTeams(ASHA_PERSON);
const SHORT: Record<FeatureKey, string> = { income: "income", debt: "debt", history: "history", late: "late pay" };

export function TeamBuilder() {
  const [mask, setMask] = useState(0);
  const [joiner, setJoiner] = useState<FeatureKey>("history");

  const j = KEYS.indexOf(joiner);
  const bit = 1 << j;
  const value = ASHA_TEAMS[mask];
  const without = mask & ~bit;
  const gains = Array.from({ length: 16 }, (_, m) => m)
    .filter((m) => !(m & bit))
    .map((m) => ({ m, gain: ASHA_TEAMS[m | bit] - ASHA_TEAMS[m] }));
  const biggest = Math.max(...gains.map((g) => Math.abs(g.gain)));
  const exact = shapley(ASHA_PERSON).values[joiner];
  const known = maskKeys(mask);
  const here = ASHA_TEAMS[without | bit] - ASHA_TEAMS[without];

  return (
    <Figure
      title="Build a team of facts about Asha"
      caption="Switch facts on and off. An unknown fact is filled in from the 240 other applicants, and the answers are averaged. Then pick one fact and compare what it adds to different teams."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            {KEYS.map((k, i) => (
              <Toggle
                key={k}
                label={`Know ${FEATURE[k].label.toLowerCase()} (${FEATURE[k].format(ASHA_PERSON[k])})`}
                checked={(mask & (1 << i)) !== 0}
                onChange={(on) => setMask((old) => (on ? old | (1 << i) : old & ~(1 << i)))}
              />
            ))}
          </ControlGrid>
          <Segmented label="The fact that joins" options={KEYS.map((k) => ({ value: k, label: SHORT[k] }))} value={joiner} onChange={setJoiner} size="sm" />
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="Nothing known" value={percent(ASHA_TEAMS[0])} sub="base value" />
        <Readout label="This team" value={percent(value)} sub={known.length ? known.map((k) => SHORT[k]).join(" + ") : "empty team"} />
        <Readout label="Change from base" value={points(value - ASHA_TEAMS[0])} sub="percentage points" />
      </Readouts>

      <div className="h-3 w-full overflow-hidden rounded-full" style={{ backgroundColor: C.grid }}>
        <div className="h-full rounded-full" style={{ width: `${(value * 100).toFixed(2)}%`, backgroundColor: C.blue }} />
      </div>

      <Narration>{`Add ${FEATURE[joiner].label.toLowerCase()} to ${maskKeys(without).length ? maskKeys(without).map((k) => SHORT[k]).join(" + ") : "an empty team"}: the answer moves ${points(here)} points.`}</Narration>

      <div className="space-y-1">
        <p className="text-sm font-medium">{`What “${FEATURE[joiner].label.toLowerCase()}” adds to each of the 8 teams without it`}</p>
        {gains.map((g) => {
          const active = g.m === without;
          const names = maskKeys(g.m).map((k) => SHORT[k]);
          return (
            <div key={g.m} className={`flex items-center gap-2 text-xs ${active ? "font-bold" : ""}`}>
              <span className="w-36 shrink-0">{names.length ? names.join(" + ") : "nobody yet"}</span>
              <span className="h-3 min-w-0 flex-1">
                <span
                  className="block h-full rounded-sm"
                  style={{
                    width: `${((Math.abs(g.gain) / biggest) * 100).toFixed(2)}%`,
                    backgroundColor: FEATURE[joiner].color,
                    opacity: active ? 1 : 0.45,
                  }}
                />
              </span>
              <span className="w-12 shrink-0 text-right tabular-nums">{points(g.gain)}</span>
            </div>
          );
        })}
      </div>
      <p className="text-sm">
        {`Weighted average over the 8 teams (the Shapley value): `}
        <strong>{`${points(exact)} points`}</strong>
      </p>
    </Figure>
  );
}

/* ---------- (c) OrderSampler ---------- */

const MAX_ORDERS = 2000;
const SAMPLED = PEOPLE.map((p) => ({ name: p.name, teams: allTeams(p.a), exact: shapley(p.a).values, chance: shapley(p.a).chance }));

/** Running averages of each fact's gain over `count` random orders. history[m − 1] is the average after m orders. */
function sampleOrders(teams: number[], count: number, seed: number) {
  const rng = mulberry32(seed);
  const sums = [0, 0, 0, 0];
  const history: number[][] = [];
  let last = [0, 1, 2, 3];
  for (let m = 1; m <= count; m++) {
    const order = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) {
      const k = Math.floor(rng() * (i + 1));
      [order[i], order[k]] = [order[k], order[i]];
    }
    let mask = 0;
    for (const j of order) {
      sums[j] += teams[mask | (1 << j)] - teams[mask];
      mask |= 1 << j;
    }
    history.push(sums.map((s) => s / m));
    last = order;
  }
  return { history, last };
}

export function OrderSampler() {
  const [who, setWho] = useState("Asha");
  const [count, setCount] = useState(1);
  const [seed, setSeed] = useState(5);
  const [n, setN] = useState(4);

  const person = SAMPLED.find((p) => p.name === who) ?? SAMPLED[0];
  const { history, last } = useMemo(() => sampleOrders(person.teams, count, seed), [person, count, seed]);
  const current = history[history.length - 1];
  const worst = Math.max(...KEYS.map((k, j) => Math.abs(current[j] - person.exact[k])));

  const xMax = Math.max(40, count);
  const step = Math.max(1, Math.floor(count / 250));
  const shown = history.map((_, i) => i).filter((i) => i % step === 0 || i === history.length - 1);
  const all = [...shown.flatMap((i) => history[i]), ...KEYS.map((k) => person.exact[k])].map((v) => v * 100);
  const lo = Math.floor(Math.min(...all, 0) / 5) * 5 - 2;
  const hi = Math.ceil(Math.max(...all, 0) / 5) * 5 + 2;

  const add = (k: number) => setCount((c) => Math.min(MAX_ORDERS, c + k));
  const teamCount = 2 ** n;
  const seconds = teamCount / 1000;
  const time =
    seconds < 1
      ? `${teamCount} ms`
      : seconds < 120
        ? `${seconds.toFixed(1)} seconds`
        : seconds < 7200
          ? `${(seconds / 60).toFixed(1)} minutes`
          : seconds < 172800
            ? `${(seconds / 3600).toFixed(1)} hours`
            : seconds < 63072000
              ? `${(seconds / 86400).toFixed(1)} days`
              : `${Math.round(seconds / 31536000).toLocaleString("en-US")} years`;

  return (
    <Figure
      title="Sample random orders instead of trying them all"
      caption="Add random orders. The solid lines are the averages so far. The dashed lines are the exact answers. Watch them meet."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Person"
            options={SAMPLED.map((p) => ({ value: p.name, label: p.name }))}
            value={who}
            onChange={(v) => {
              setWho(v);
              setCount(1);
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => add(1)} disabled={count >= MAX_ORDERS}>
              +1 order
            </Button>
            <Button size="sm" onClick={() => add(10)} disabled={count >= MAX_ORDERS}>
              +10
            </Button>
            <Button size="sm" onClick={() => add(200)} disabled={count >= MAX_ORDERS}>
              +200
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setSeed((s) => s + 1);
                setCount(1);
              }}
            >
              Start again
            </Button>
          </div>
        </div>
      }
    >
      <Plot x={[1, xMax]} y={[lo, hi]} ariaLabel={`Running averages for ${who} after ${count} random orders`} xLabel="random orders used" yLabel="share (points)">
        {(s) => (
          <>
            <HLine s={s} y={0} color={C.grid} />
            {KEYS.map((k, j) => (
              <g key={k}>
                <HLine s={s} y={person.exact[k] * 100} color={FEATURE[k].color} dash="5 4" />
                <Polyline s={s} points={shown.map((i) => [i + 1, history[i][j] * 100] as [number, number])} color={FEATURE[k].color} />
                <circle cx={s.x(count)} cy={s.y(current[j] * 100)} r={3.5} fill={FEATURE[k].color} />
              </g>
            ))}
          </>
        )}
      </Plot>

      <Readouts cols={4}>
        {KEYS.map((k, j) => (
          <Readout key={k} label={FEATURE[k].label} value={points(current[j])} color={FEATURE[k].color} sub={`exact ${points(person.exact[k])}`} />
        ))}
      </Readouts>

      <Narration>{`${count} ${count === 1 ? "order" : "orders"} used (the last one: ${last.map((j) => SHORT[KEYS[j]]).join(" → ")}). Largest gap from exact: ${(worst * 100).toFixed(2)} points. The four averages add up to ${percent(current.reduce((a, b) => a + b, 0) + person.teams[0])} − ${percent(person.teams[0])}, that is, ${who}'s answer minus the base.`}</Narration>

      <div className="space-y-2 border-t pt-3">
        <p className="text-sm font-medium">How fast does the exact method grow? Move the number of facts.</p>
        <Slider label="Facts (n)" value={n} onChange={setN} min={2} max={40} step={1} />
        <Readouts cols={2}>
          <Readout label="Teams needed (2ⁿ)" value={teamCount.toLocaleString("en-US")} />
          <Readout label="Time at 1 ms per team" value={time} sub="an assumed speed" />
        </Readouts>
      </div>
    </Figure>
  );
}
