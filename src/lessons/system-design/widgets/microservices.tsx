"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Legend, Plot, Polyline, Dot } from "@/components/viz/plot";
import { usePhone } from "@/components/viz/use-phone";
import { C } from "@/components/viz/colors";
import { ArchCanvas, type ArchEdge, type ArchNode } from "./_shared-b";

// ------------------------------------------------------------------
// Pure logic
// ------------------------------------------------------------------

type Mode = "one" | "many";
type Happening = "calm" | "deploy" | "crash" | "load";
const PARTS = ["search", "orders", "payments"] as const;
type Part = (typeof PARTS)[number];
const TITLE: Record<Part, string> = { search: "Search", orders: "Orders", payments: "Payments" };

// Example: many + load => copies search 10, orders 1, payments 1 => 12 units.
// one + load => 10 copies of the whole app => 30 units.
function world(mode: Mode, event: Happening) {
  let down: Part[] = [];
  if (event === "deploy") down = mode === "one" ? [...PARTS] : ["payments"];
  if (event === "crash") down = mode === "one" ? [...PARTS] : ["search"];
  const copies: Record<Part, number> = { search: 1, orders: 1, payments: 1 };
  if (event === "load") {
    copies.search = 10;
    if (mode === "one") {
      copies.orders = 10;
      copies.payments = 10;
    }
  }
  const units = copies.search + copies.orders + copies.payments;
  return { down, copies, units, working: PARTS.length - down.length };
}

function story(mode: Mode, event: Happening): string {
  if (event === "calm") {
    return mode === "one"
      ? "All three parts live in one program. One copy of it uses 3 units of memory."
      : "Each part is its own program. One copy of each uses 1 unit, so 3 units in total.";
  }
  if (event === "deploy") {
    return mode === "one"
      ? "To release new payment code you restart the whole program. Search and orders stop too."
      : "You restart only payments. Search and orders keep answering. An order that needs payment must still wait.";
  }
  if (event === "crash") {
    return mode === "one"
      ? "A bug in search crashes the program. Orders and payments live in the same program, so they stop too."
      : "Search stops. Orders and payments keep running, if they were built to cope without search.";
  }
  return mode === "one"
    ? "Search needs 10 copies. A copy holds the whole app, so you run 10 copies of all three parts: 30 units."
    : "Search needs 10 copies. You copy only search: 10 + 1 + 1 = 12 units.";
}

export function chain(n: number, uptime: number, callMs: number, extraMs: number, together: boolean) {
  const whole = uptime ** n;
  return {
    whole,
    downMinutes: (1 - whole) * 24 * 60,
    totalMs: (together ? callMs : n * callMs) + extraMs,
  };
}
// Example: chain(10, 0.99, 20, 0, false) => whole 0.9044, down 137.7 min a day, 200 ms.

const STEPS = [
  { name: "Create order", undo: "Cancel order" },
  { name: "Take ₹200", undo: "Refund ₹200" },
  { name: "Reserve 1 cake", undo: "Free the cake" },
  { name: "Book delivery", undo: "Cancel delivery" },
] as const;

type StepState = "waiting" | "done" | "failed" | "undone";
type Snap = {
  steps: StepState[];
  wallet: number;
  stock: number;
  order: "none" | "pending" | "confirmed" | "cancelled";
  statement: string[];
  text: string;
};

// failAt = -1 means nothing fails. Example: failAt 3 => ends with wallet 500, stock 5, 8 snapshots.
export function sagaTrace(failAt: number): Snap[] {
  let s: Snap = {
    steps: ["waiting", "waiting", "waiting", "waiting"],
    wallet: 500,
    stock: 5,
    order: "none",
    statement: [],
    text: "Nothing has happened yet. Your wallet has ₹500 and the shop has 5 cakes. Press Next.",
  };
  const out: Snap[] = [s];
  const push = (change: Partial<Snap>, index: number, state: StepState) => {
    s = { ...s, ...change, steps: s.steps.map((v, i) => (i === index ? state : v)) };
    out.push(s);
  };
  const apply = (i: number, sign: 1 | -1): Partial<Snap> => {
    if (i === 0) return { order: sign === 1 ? "pending" : "cancelled" };
    if (i === 1) return { wallet: s.wallet - sign * 200, statement: [...s.statement, sign === 1 ? "− ₹200 paid" : "+ ₹200 refund"] };
    if (i === 2) return { stock: s.stock - sign };
    return {};
  };
  for (let i = 0; i < STEPS.length; i++) {
    if (i === failAt) {
      push({ text: `“${STEPS[i].name}” fails. It changed nothing. ${i === 0 ? "No earlier step exists, so there is nothing to undo." : "Now undo the finished steps, newest first."}` }, i, "failed");
      for (let j = i - 1; j >= 0; j--) {
        push({ ...apply(j, -1), text: `Undo: ${STEPS[j].undo.toLowerCase()}.${j === 0 ? " The order is closed." : ""}` }, j, "undone");
      }
      return out;
    }
    push({ ...apply(i, 1), text: `${STEPS[i].name}: done and saved by its own service.` }, i, "done");
  }
  s = { ...s, order: "confirmed", text: "All four steps worked. The order is confirmed." };
  out.push(s);
  return out;
}

type Answers = { teams: boolean; load: boolean; pace: boolean; borders: boolean; ops: boolean };

// Example: only load + borders + ops => "Split one part".
export function advise(a: Answers) {
  const reasons: string[] = [];
  if (a.teams) reasons.push("separate teams get in each other’s way");
  if (a.load) reasons.push("one part needs far more machines than the rest");
  if (a.pace) reasons.push("one part must be released much more often");
  if (reasons.length === 0) {
    return { verdict: "Keep one app", reasons, why: "No problem here is solved by splitting. Keep one app with tidy modules." };
  }
  if (!a.borders) {
    return { verdict: "Draw borders first", reasons, why: "There is a reason to split, but the parts are tangled. Make clear modules inside one app first." };
  }
  if (!a.ops) {
    return { verdict: "Prepare first", reasons, why: "Many services need automatic releases, logs, tracing and alerts. Build those before you split." };
  }
  const first = a.load ? "the part with the heavy load" : a.teams ? "the part one team owns" : "the part that changes often";
  return { verdict: "Split one part", reasons, why: `Move out one part, not all of them. Start with ${first}.` };
}

// ------------------------------------------------------------------
// A: one program or services
// ------------------------------------------------------------------

export function KitchenOrStalls() {
  const phone = usePhone();
  const [mode, setMode] = useState<Mode>("one");
  const [event, setEvent] = useState<Happening>("calm");
  const w = world(mode, event);

  const width = phone ? 340 : 560;
  const xs = phone ? [59, 170, 281] : [100, 280, 460];
  const nodeW = phone ? 100 : 140;
  const nodes: ArchNode[] = [{ id: "users", x: width / 2, y: 30, w: 100, label: "Users", kind: "client", color: C.blue }];
  PARTS.forEach((p, i) => {
    const isDown = w.down.includes(p);
    nodes.push({
      id: p,
      x: xs[i],
      y: 160,
      w: nodeW,
      label: TITLE[p],
      sub: isDown ? "DOWN" : "running",
      kind: "service",
      color: C.green,
      tone: isDown ? "bad" : "ok",
      badge: w.copies[p] > 1 ? `×${w.copies[p]}` : undefined,
      badgeColor: C.violet,
    });
  });
  const edges: ArchEdge[] = PARTS.map((p) => ({ from: "users", to: p, dashed: w.down.includes(p) }));

  return (
    <Figure
      title="One program or three services?"
      caption="Pick a design, then press a happening. See which parts stop and how much memory you pay for."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Design"
            value={mode}
            onChange={(v) => setMode(v === "many" ? "many" : "one")}
            options={[
              { value: "one", label: "One program" },
              { value: "many", label: "3 services" },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setEvent("deploy")} disabled={event === "deploy"}>Deploy payments</Button>
            <Button size="sm" onClick={() => setEvent("crash")} disabled={event === "crash"}>Crash in search</Button>
            <Button size="sm" onClick={() => setEvent("load")} disabled={event === "load"}>Search gets 10× load</Button>
            <Button size="sm" variant="ghost" onClick={() => setEvent("calm")} disabled={event === "calm"}>Back to calm</Button>
          </div>
        </div>
      }
    >
      <ArchCanvas
        width={width}
        height={230}
        nodes={nodes}
        edges={edges}
        ariaLabel="Users call search, orders and payments, either inside one program or as three separate services"
        background={() =>
          mode === "one" ? (
            <g>
              <rect x={4} y={115} width={width - 8} height={106} rx={14} fill="#eef2ff" stroke="#6366f1" strokeDasharray="6 4" />
              <text x={width / 2} y={212} textAnchor="middle" fontSize={11} fill="#3730a3">one program, one deploy</text>
            </g>
          ) : (
            <text x={width / 2} y={212} textAnchor="middle" fontSize={11} fill="#3f3f46">three programs, three deploys</text>
          )
        }
      />
      <div className="mt-3">
        <Narration>{story(mode, event)}</Narration>
      </div>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Parts working" value={`${w.working} of 3`} color={C.green} />
          <Readout label="Memory units" value={w.units} color={C.violet} sub="1 per part per copy" />
          <Readout label="Extra over calm" value={w.units - 3} color={C.orange} />
        </Readouts>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// B: a chain of services
// ------------------------------------------------------------------

export function ServiceChain() {
  const [n, setN] = useState(10);
  const [up, setUp] = useState(9900);
  const [ms, setMs] = useState(20);
  const [extra, setExtra] = useState(0);
  const [way, setWay] = useState<"after" | "together">("after");
  const together = way === "together";
  const r = chain(n, up / 10000, ms, extra, together);
  const points: [number, number][] = Array.from({ length: 30 }, (_, i) => [i + 1, 100 * (up / 10000) ** (i + 1)]);
  const pctText = `${(r.whole * 100).toFixed(2)}%`;
  const one = n === 1;

  return (
    <Figure
      title="A chain of services"
      caption="Move the sliders. Then switch between calls one after another and calls at the same time."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Services one request needs" value={n} onChange={setN} min={1} max={30} step={1} />
            <Slider label="Uptime of each" value={up} onChange={setUp} min={9500} max={9999} step={1} format={(v) => `${(v / 100).toFixed(2)}%`} />
            <Slider label="Time of each call" value={ms} onChange={setMs} min={1} max={200} step={1} format={(v) => `${v} ms`} />
            <Slider label="One slow call adds" value={extra} onChange={setExtra} min={0} max={500} step={10} format={(v) => `${v} ms`} />
          </ControlGrid>
          <Segmented
            label="How the calls run"
            value={way}
            onChange={(v) => setWay(v === "together" ? "together" : "after")}
            options={[
              { value: "after", label: "One after another" },
              { value: "together", label: "At the same time" },
            ]}
          />
        </div>
      }
    >
      <Plot x={[1, 30]} y={[0, 100]} xTicks={[1, 5, 10, 15, 20, 25, 30]} xLabel="services needed" yLabel="whole uptime %" ariaLabel="Whole uptime falls as more services are needed">
        {(s) => (
          <>
            <Polyline s={s} points={points} color={C.blue} />
            <Dot s={s} x={n} y={r.whole * 100} r={6} color={C.orange} />
          </>
        )}
      </Plot>
      <Legend
        className="mt-1"
        items={[
          { label: "uptime of the whole chain", color: C.blue },
          { label: "your choice (dot)", color: C.orange, shape: "dot" },
        ]}
      />
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Whole uptime" value={pctText} color={C.blue} />
          <Readout label="Down per day" value={`${r.downMinutes.toFixed(1)} min`} color={C.red} />
          <Readout label="Time of request" value={`${r.totalMs} ms`} color={C.orange} />
        </Readouts>
      </div>
      <div className="mt-3">
        <Narration>
          {one ? "Only 1 service must work, so the request is up" : `All ${n} services must work, so the request is up`} {pctText} of the time.{" "}
          {together
            ? `The calls run together, so you wait ${ms} ms plus the slow extra: ${r.totalMs} ms. Uptime does not change.`
            : `The calls wait for each other, so the times add: ${n} × ${ms} + ${extra} = ${r.totalMs} ms.`}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// C: saga
// ------------------------------------------------------------------

const WORD: Record<StepState, string> = { waiting: "waiting", done: "✓ done", failed: "✗ failed", undone: "↩ undone" };
const BOX: Record<StepState, string> = {
  waiting: "border-zinc-200 bg-white text-zinc-500",
  done: "border-emerald-300 bg-emerald-50 text-emerald-800",
  failed: "border-red-300 bg-red-50 text-red-800",
  undone: "border-amber-300 bg-amber-50 text-amber-800",
};

export function SagaStepper() {
  const [failAt, setFailAt] = useState(3);
  const trace = sagaTrace(failAt);
  const stepper = useStepper(trace.length, { interval: 1200 });
  const snap = trace[stepper.i];

  return (
    <Figure
      title="Undo in the right order"
      caption="Choose which step fails, then press Next until the end. Watch the wallet, the cakes and the order."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Which step fails?"
            value={String(failAt)}
            onChange={(v) => {
              setFailAt(Number(v));
              stepper.reset();
            }}
            options={[
              { value: "-1", label: "None" },
              { value: "0", label: "Order" },
              { value: "1", label: "Money" },
              { value: "2", label: "Cake" },
              { value: "3", label: "Delivery" },
            ]}
          />
          <StepControls stepper={stepper} />
        </div>
      }
    >
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-4">
        {STEPS.map((step, i) => (
          <li key={step.name} className={`rounded-xl border px-3 py-2 text-sm ${BOX[snap.steps[i]]}`}>
            <div className="font-semibold">{i + 1}. {step.name}</div>
            <div>{WORD[snap.steps[i]]}</div>
            <div className="text-xs opacity-80">undo: {step.undo}</div>
          </li>
        ))}
      </ol>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Your wallet" value={`₹${snap.wallet}`} color={C.blue} />
          <Readout label="Cakes free" value={snap.stock} color={C.orange} />
          <Readout label="Order" value={snap.order} color={C.violet} />
        </Readouts>
      </div>
      <p className="mt-3 text-sm text-zinc-700">
        <strong>Bank statement:</strong> {snap.statement.length === 0 ? "empty" : snap.statement.join(", ")}
      </p>
      <div className="mt-2">
        <Narration>{snap.text}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// D: should you split?
// ------------------------------------------------------------------

const NONE: Answers = { teams: false, load: false, pace: false, borders: false, ops: false };

export function ShouldYouSplit() {
  const [a, setA] = useState<Answers>(NONE);
  const r = advise(a);
  const set = (key: keyof Answers) => (value: boolean) => setA((old) => ({ ...old, [key]: value }));
  const untouched = !a.teams && !a.load && !a.pace && !a.borders && !a.ops;

  return (
    <Figure
      title="Should you split?"
      caption="Switch on what is true for your app. Read the advice and the reasons. It is a rule of thumb, not a law."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={1}>
            <Toggle label="Several teams block each other" checked={a.teams} onChange={set("teams")} />
            <Toggle label="One part gets much more load" checked={a.load} onChange={set("load")} />
            <Toggle label="One part changes much more often" checked={a.pace} onChange={set("pace")} />
            <Toggle label="The parts have clear borders and own data" checked={a.borders} onChange={set("borders")} />
            <Toggle label="We can run many services (tools and people)" checked={a.ops} onChange={set("ops")} />
          </ControlGrid>
          <Button variant="ghost" size="sm" onClick={() => setA(NONE)} disabled={untouched}>Reset</Button>
        </div>
      }
    >
      <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
        <div className="text-lg font-bold text-indigo-900">{r.verdict}</div>
        <p className="mt-1 text-sm text-zinc-700">{r.why}</p>
      </div>
      <p className="mt-3 text-sm font-semibold text-zinc-800">
        Reasons to split: {r.reasons.length} of 3
      </p>
      <ul className="list-disc pl-5 text-sm text-zinc-700">
        {r.reasons.length === 0 ? <li>none yet</li> : r.reasons.map((x) => <li key={x}>{x}</li>)}
      </ul>
    </Figure>
  );
}
