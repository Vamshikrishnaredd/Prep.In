"use client";

import { useMemo, useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Arrow, Dot, Label, Plot, Polyline, Rect } from "@/components/viz/plot";
import { APPLICANTS, APPROVE_AT, ASHA, FEATURE, FEATURES, KEYS, MEENA, approved, chance, type Applicant, type FeatureKey } from "../loan-model";

/* ---------- shared: the cost of a change ---------- */

/** The typical spread (standard deviation) of each fact among the 240 past applicants. */
const SPREAD = Object.fromEntries(
  KEYS.map((k) => {
    const avg = APPLICANTS.reduce((sum, a) => sum + a[k], 0) / APPLICANTS.length;
    return [k, Math.sqrt(APPLICANTS.reduce((sum, a) => sum + (a[k] - avg) ** 2, 0) / APPLICANTS.length)];
  }),
) as Record<FeatureKey, number>;

/** Cost of turning `from` into `to`: each change divided by the spread of that fact, then added up. */
const costOf = (from: Applicant, to: Applicant): number => KEYS.reduce((sum, k) => sum + Math.abs(to[k] - from[k]) / SPREAD[k], 0);

const percent = (p: number) => `${(100 * p).toFixed(1)}%`;

type PersonName = "Asha" | "Meena";
const PERSON: Record<PersonName, Applicant> = { Asha: ASHA, Meena: MEENA };
const PERSON_OPTIONS: { value: PersonName; label: string }[] = [
  { value: "Asha", label: "Asha" },
  { value: "Meena", label: "Meena" },
];

/** One change, in everyday words. */
function changeInWords(key: FeatureKey, from: number, to: number): string {
  if (key === "income") return `raise income from ₹${from}k to ₹${to}k a month`;
  if (key === "debt") return `lower debt load from ${from}% to ${to}%`;
  if (key === "history") return `wait until credit history grows from ${FEATURE.history.format(from)} to ${FEATURE.history.format(to)}`;
  return `have ${FEATURE.late.format(to)} instead of ${from} (old ones must age out)`;
}

/* ---------- the search ---------- */

type Locks = Record<FeatureKey, boolean>;
type Route = { a: Applicant; cost: number; mask: number };
const NO_LOCKS: Locks = { income: false, debt: false, history: false, late: false };

/**
 * Try every whole-number change in the helpful direction (income up, debt down, history up, late payments down).
 * Keep the cheapest approved person for each set of changed facts, then pick up to three different sets.
 */
function findRoutes(p: Applicant, locked: Locks): { routes: Route[]; tried: number } {
  const range = (key: FeatureKey, lo: number, hi: number): [number, number] => (locked[key] ? [p[key], p[key]] : [lo, hi]);
  const [i0, i1] = range("income", p.income, FEATURE.income.max);
  const [d0, d1] = range("debt", FEATURE.debt.min, p.debt);
  const [h0, h1] = range("history", p.history, FEATURE.history.max);
  const [l0, l1] = range("late", FEATURE.late.min, p.late);
  const best: (Route | undefined)[] = new Array(16);
  let tried = 0;
  for (let income = i0; income <= i1; income++)
    for (let debt = d0; debt <= d1; debt++)
      for (let history = h0; history <= h1; history++)
        for (let late = l0; late <= l1; late++) {
          tried++;
          const mask = (income !== p.income ? 1 : 0) | (debt !== p.debt ? 2 : 0) | (history !== p.history ? 4 : 0) | (late !== p.late ? 8 : 0);
          // Add the cost up by hand here: this line runs about 100,000 times.
          const cost =
            (income - p.income) / SPREAD.income + (p.debt - debt) / SPREAD.debt + (history - p.history) / SPREAD.history + (p.late - late) / SPREAD.late;
          const old = best[mask];
          // Ask the model only when this candidate is cheaper than the best one of its kind.
          if (old && old.cost <= cost) continue;
          const a = { income, debt, history, late };
          if (!approved(a)) continue;
          best[mask] = { a, cost, mask };
        }
  const sorted = best.filter((r): r is Route => r !== undefined).sort((x, y) => x.cost - y.cost);
  const routes: Route[] = [];
  for (const r of sorted) {
    // A route that only adds more changes to a cheaper route is not a different route.
    if (routes.length < 3 && !routes.some((c) => (r.mask & c.mask) === c.mask)) routes.push(r);
  }
  return { routes, tried };
}

/* ---------- figure 1: what if ---------- */

export function WhatIf() {
  const [who, setWho] = useState<PersonName>("Asha");
  const [a, setA] = useState<Applicant>(ASHA);
  const [mine, setMine] = useState<number | null>(null);
  const start = PERSON[who];
  const target = useMemo(() => findRoutes(PERSON[who], NO_LOCKS).routes[0].cost, [who]);
  const p = chance(a);
  const cost = costOf(start, a);
  const yes = approved(a);

  const pick = (name: PersonName) => {
    setWho(name);
    setA(PERSON[name]);
    setMine(null);
  };
  const change = (key: FeatureKey, v: number) => {
    const next = { ...a, [key]: v };
    setA(next);
    if (approved(next)) {
      const c = costOf(start, next);
      setMine((old) => (old === null ? c : Math.min(old, c)));
    }
  };

  return (
    <Figure
      title="What would have changed the answer?"
      caption="Goal: turn the answer into a yes with the lowest cost. The mark under each slider shows where the person started."
      controls={
        <div className="space-y-3">
          <Segmented options={PERSON_OPTIONS} value={who} onChange={pick} label="Person" />
          {FEATURES.map((f) => {
            const at = (100 * (start[f.key] - f.min)) / (f.max - f.min);
            return (
              <div key={f.key}>
                <Slider label={f.label} value={a[f.key]} onChange={(v) => change(f.key, v)} min={f.min} max={f.max} step={f.step} format={f.format} />
                <div className="relative h-4 text-[10px] text-zinc-500">
                  <span className="absolute top-0 -translate-x-1/2 leading-none" style={{ left: `calc(${at.toFixed(2)}% + ${(8 - at * 0.16).toFixed(2)}px)` }}>
                    ▲
                  </span>
                  <span className="absolute right-0 top-0">started at {f.format(start[f.key])}</span>
                </div>
              </div>
            );
          })}
          <Button variant="secondary" size="sm" onClick={() => pick(who)}>
            Start again
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1 flex justify-between text-sm font-medium">
            <span>Chance of repaying</span>
            <span style={{ color: yes ? C.green : C.red }}>
              {percent(p)} · {yes ? "approved" : "refused"}
            </span>
          </div>
          <div className="relative h-7 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" role="img" aria-label={`Chance ${percent(p)}, approval needs 50%`}>
            <div className="h-full" style={{ width: `${(100 * p).toFixed(2)}%`, backgroundColor: yes ? C.green : C.red }} />
            <div className="absolute inset-y-0 w-0.5 bg-zinc-900 dark:bg-white" style={{ left: `${100 * APPROVE_AT}%` }} />
          </div>
          <div className="mt-1 text-center text-xs text-zinc-500">the line: 50%</div>
        </div>
        <Readouts cols={3}>
          <Readout label="Cost now" value={cost.toFixed(2)} />
          <Readout label="Your cheapest yes" value={mine === null ? "none yet" : mine.toFixed(2)} />
          <Readout label="Cheapest possible" value={target.toFixed(2)} />
        </Readouts>
        <Narration>
          {!yes
            ? "Still a no. Move one slider at a time and watch which one pushes the bar the most."
            : cost <= target + 0.005
              ? "A yes at the lowest possible cost. You found the closest counterfactual."
              : "A yes. Now make it cheaper: move each slider back toward its mark as far as the answer stays yes."}
        </Narration>
      </div>
    </Figure>
  );
}

/* ---------- figure 2: search for the cheapest yes ---------- */

export function CheapestYes() {
  const [who, setWho] = useState<PersonName>("Asha");
  const [locked, setLocked] = useState<Locks>(NO_LOCKS);
  const [result, setResult] = useState<ReturnType<typeof findRoutes> | null>(null);
  const start = PERSON[who];

  return (
    <Figure
      title="Let the computer search"
      caption="Lock the facts that cannot change, then search. Income only goes up, debt only goes down, history only grows, late payments only drop."
      controls={
        <div className="space-y-3">
          <Segmented
            options={PERSON_OPTIONS}
            value={who}
            onChange={(v) => {
              setWho(v);
              setResult(null);
            }}
            label="Person"
          />
          {FEATURES.map((f) => (
            <Toggle
              key={f.key}
              label={`Cannot change: ${f.label.toLowerCase()}`}
              checked={locked[f.key]}
              onChange={(v) => {
                setLocked({ ...locked, [f.key]: v });
                setResult(null);
              }}
            />
          ))}
          <Button onClick={() => setResult(findRoutes(start, locked))}>Search for the cheapest yes</Button>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-sm">
          {who} today: {FEATURES.map((f) => f.format(start[f.key])).join(", ")}. Chance {percent(chance(start))}, refused.
        </p>
        {result === null && <Narration>Press the button. The computer will try every allowed mix of whole numbers.</Narration>}
        {result !== null && result.routes.length === 0 && (
          <Narration>No route exists. With these facts locked, no allowed change reaches 50%. An honest system must say so.</Narration>
        )}
        {result !== null && result.routes.length > 0 && (
          <ol className="space-y-2">
            {result.routes.map((r, i) => (
              <li key={r.mask} className="rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                <div className="mb-1 font-semibold">
                  Route {i + 1} · cost {r.cost.toFixed(2)} · new chance {percent(chance(r.a))}
                </div>
                <ul className="list-disc pl-5">
                  {KEYS.filter((k) => r.a[k] !== start[k]).map((k) => (
                    <li key={k} style={{ color: FEATURE[k].color }}>
                      <span className="text-zinc-800 dark:text-zinc-200">{changeInWords(k, start[k], r.a[k])}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
        {result !== null && <p className="text-xs text-zinc-500">{result.tried.toLocaleString("en-IN")} candidate people checked.</p>}
      </div>
    </Figure>
  );
}

/* ---------- figure 3: the map ---------- */

const PRICES = [0.1, 0.15, 0.25, 0.5, 1, 1.5, 2, 3, 4];
const INCOME_STEP = 3;
const DEBT_STEP = 2.5;

/** The cheapest approved (income, debt) pair, with history and late payments kept as they are. */
function nearestOnMap(p: Applicant, price: number): Applicant | null {
  let best: Applicant | null = null;
  let bestCost = Infinity;
  for (let income = FEATURE.income.min; income <= FEATURE.income.max; income++)
    for (let debt = FEATURE.debt.min; debt <= FEATURE.debt.max; debt++) {
      const cost = (price * Math.abs(income - p.income)) / SPREAD.income + Math.abs(debt - p.debt) / SPREAD.debt;
      if (cost >= bestCost) continue;
      const a = { ...p, income, debt };
      if (!approved(a)) continue;
      best = a;
      bestCost = cost;
    }
  return best;
}

export function CounterfactualMap() {
  const [who, setWho] = useState<PersonName>("Asha");
  const [priceIndex, setPriceIndex] = useState(4);
  const person = PERSON[who];
  const price = PRICES[priceIndex];

  const { cells, border } = useMemo(() => {
    const p = PERSON[who];
    const cells: { x: number; y: number; p: number }[] = [];
    for (let x = FEATURE.income.min; x < FEATURE.income.max; x += INCOME_STEP)
      for (let y = FEATURE.debt.min; y < FEATURE.debt.max; y += DEBT_STEP)
        cells.push({ x, y, p: chance({ ...p, income: x + INCOME_STEP / 2, debt: y + DEBT_STEP / 2 }) });
    // The 50% line: for each income, halve the debt range until the chance is 50%.
    const border: [number, number][] = [];
    for (let income = FEATURE.income.min; income <= FEATURE.income.max; income++) {
      let lo = FEATURE.debt.min;
      let hi = FEATURE.debt.max;
      if (chance({ ...p, income, debt: lo }) < APPROVE_AT || chance({ ...p, income, debt: hi }) >= APPROVE_AT) continue;
      for (let k = 0; k < 20; k++) {
        const mid = (lo + hi) / 2;
        if (chance({ ...p, income, debt: mid }) >= APPROVE_AT) lo = mid;
        else hi = mid;
      }
      border.push([income, lo]);
    }
    return { cells, border };
  }, [who]);

  const near = useMemo(() => nearestOnMap(PERSON[who], price), [who, price]);

  return (
    <Figure
      title="The nearest yes on a map"
      caption="Blue: the model says yes. Red: it says no. The black line is 50%. Slide the price of an income change and watch the arrow turn."
      controls={
        <div className="space-y-3">
          <Segmented options={PERSON_OPTIONS} value={who} onChange={setWho} label="Person" />
          <Slider
            label="How hard is extra income?"
            value={priceIndex}
            onChange={setPriceIndex}
            min={0}
            max={PRICES.length - 1}
            step={1}
            format={(v) => `× ${PRICES[v]}`}
            hint="× 1: one spread of income costs as much as one spread of debt."
          />
        </div>
      }
    >
      <Plot
        x={[FEATURE.income.min, FEATURE.income.max]}
        y={[FEATURE.debt.min, FEATURE.debt.max]}
        xLabel="income (₹ thousand a month)"
        yLabel="debt load (%)"
        ariaLabel={`Map of the model's answer by income and debt load for ${who}`}
        grid={false}
      >
        {(s) => (
          <>
            {cells.map((c) => (
              <Rect
                key={`${c.x}-${c.y}`}
                s={s}
                x0={c.x}
                y0={c.y}
                x1={Math.min(c.x + INCOME_STEP, FEATURE.income.max)}
                y1={Math.min(c.y + DEBT_STEP, FEATURE.debt.max)}
                fill={c.p >= APPROVE_AT ? C.blue : C.red}
                opacity={Math.round((0.12 + Math.abs(c.p - APPROVE_AT)) * 100) / 100}
              />
            ))}
            {border.length > 1 && <Polyline s={s} points={border} color={C.ink} />}
            {near && <Arrow s={s} from={[person.income, person.debt]} to={[near.income, near.debt]} color={C.ink} />}
            <Dot s={s} x={person.income} y={person.debt} r={6} color={C.ink} title={who} />
            <Label s={s} x={person.income} y={person.debt} dy={-12} color={C.ink}>
              {who}
            </Label>
          </>
        )}
      </Plot>
      <Narration>
        {near
          ? `Cheapest yes on this map: income ₹${person.income}k → ₹${near.income}k, debt load ${person.debt}% → ${near.debt}%. New chance ${percent(chance(near))}.`
          : `No arrow. With ${FEATURE.history.format(person.history)} of history and ${FEATURE.late.format(person.late)}, no mix of income and debt gets ${who} to 50%.`}
      </Narration>
    </Figure>
  );
}

/* ---------- figure 4: anchors ---------- */

const CONDITIONS: { id: string; label: string; holds: (a: Applicant) => boolean }[] = [
  { id: "debt", label: "debt load over 40%", holds: (a) => a.debt > 40 },
  { id: "late", label: "at least 1 late payment", holds: (a) => a.late >= 1 },
  { id: "history", label: "history under 3 years", holds: (a) => a.history < 3 },
  { id: "income", label: "income under ₹30k", holds: (a) => a.income < 30 },
];
const REFUSED = APPLICANTS.map((a) => !approved(a));

export function AnchorRule() {
  const [on, setOn] = useState<string[]>(["late"]);
  const active = CONDITIONS.filter((c) => on.includes(c.id));
  const match = APPLICANTS.map((a) => active.every((c) => c.holds(a)));
  const matched = match.filter(Boolean).length;
  const agree = match.filter((m, i) => m && REFUSED[i]).length;
  const precision = matched === 0 ? 0 : agree / matched;
  const ashaFits = active.every((c) => c.holds(ASHA));

  return (
    <Figure
      title="Build a rule that is enough for a no"
      caption="Each dot is one past applicant. Lit dots fit your rule. Red: the model refuses them. Blue: the model approves them."
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {CONDITIONS.map((c) => {
            const picked = on.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={picked}
                onClick={() => setOn(picked ? on.filter((id) => id !== c.id) : [...on, c.id])}
                className={
                  picked
                    ? "rounded-full border border-indigo-600 bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white"
                    : "rounded-full border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
                }
              >
                {c.label}
              </button>
            );
          })}
        </div>
        <p className="text-sm font-medium">
          IF {active.length === 0 ? "anything at all" : active.map((c) => c.label).join(" AND ")} THEN refuse
        </p>
        <div
          className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1"
          role="img"
          aria-label={`${matched} of ${APPLICANTS.length} applicants fit the rule and ${agree} of them are refused`}
        >
          {match.map((m, i) => (
            <span
              key={i}
              className="aspect-square rounded-full"
              style={{ backgroundColor: m ? (REFUSED[i] ? C.red : C.blue) : C.grid }}
            />
          ))}
        </div>
        <Readouts cols={3}>
          <Readout label="Precision" value={matched === 0 ? "no one" : percent(precision)} sub={`${agree} of ${matched} refused`} />
          <Readout label="Coverage" value={percent(matched / APPLICANTS.length)} sub={`${matched} of ${APPLICANTS.length} people`} />
          <Readout label="Fits Asha?" value={ashaFits ? "yes" : "no"} sub={ashaFits ? "can explain her no" : "cannot explain her no"} />
        </Readouts>
        <Narration>
          {!ashaFits
            ? "Asha does not fit this rule, so it cannot be her anchor."
            : precision >= 0.95
              ? "This passes a 95% bar and it fits Asha. It is a good anchor for her."
              : "Fewer than 95% of these people are refused. These facts are not yet enough on their own. Add a condition."}
        </Narration>
      </div>
    </Figure>
  );
}
