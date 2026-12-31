"use client";

import { useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Legend } from "@/components/viz/plot";
import { mulberry32, randInt } from "@/lib/rng";
import { ArchCanvas, type ArchEdge, type ArchNode, type Packet } from "./_shared-b";

// Minutes in 30 days.
const MONTH = 43200;

function group(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

/** A length of time given in minutes, in the unit that reads best. */
function timeText(min: number): string {
  if (min <= 0) return "0 seconds";
  if (min >= 1440) return `${+(min / 1440).toFixed(1)} days`;
  if (min >= 60) return `${+(min / 60).toFixed(1)} hours`;
  if (min >= 1) return `${+min.toFixed(1)} minutes`;
  const s = min * 60;
  if (s >= 1) return `${+s.toFixed(1)} seconds`;
  return "under 1 second";
}

// ------------------------------------------------------------------
// A. One more oven
// ------------------------------------------------------------------

/**
 * Share of the time that at least one copy works. Copies fail independently; a shared part
 * (the power plug) must work too. Example: 2 copies of 0.99 with a plug of 0.999 give 0.9989001,
 * which is 47.5 minutes down in 30 days (4.3 minutes without the plug).
 */
function upShare(copies: number, one: number, plug: number): number {
  return plug * (1 - (1 - one) ** copies);
}

function percentText(share: number): string {
  return `${+(share * 100).toFixed(6)}%`;
}

export function OneMoreOven() {
  const [copies, setCopies] = useState(1);
  const [one, setOne] = useState(99);
  const [shared, setShared] = useState(false);
  const [plug, setPlug] = useState("99.9");

  const plugShare = shared ? Number(plug) / 100 : 1;
  const up = upShare(copies, one / 100, plugShare);
  const down = (1 - up) * MONTH;
  const alone = (1 - one / 100) * MONTH;
  const noPlug = (1 - upShare(copies, one / 100, 1)) * MONTH;
  const width = copies * 50 + (copies - 1) * 12;
  const start = (260 - width) / 2;
  const ovens = Array.from({ length: copies }, (_, k) => start + k * 62);

  const note = shared
    ? `${copies === 1 ? "The oven hangs" : `All ${copies} ovens hang`} on one plug. Down time is ${timeText(down)} in 30 days. Without the shared plug it would be ${timeText(noPlug)}. More ovens cannot go below what the plug loses: ${timeText((1 - plugShare) * MONTH)}.`
    : copies === 1
      ? `One oven. It is down ${timeText(down)} in 30 days. Add a copy and watch that number.`
      : `${copies} ovens. You have no bread only when all ${copies} are broken together: ${timeText(down)} in 30 days, instead of ${timeText(alone)} with one oven. This assumes they break independently.`;

  return (
    <Figure
      title="One more oven"
      caption="Add copies, then switch on the shared plug and add copies again. See which number stops falling."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Copies of the oven" value={copies} onChange={setCopies} min={1} max={4} step={1} />
            <Slider label="One oven works" value={one} onChange={setOne} min={90} max={99} step={1} format={(v) => `${v}% of the time`} />
          </ControlGrid>
          <Toggle label="All ovens use the same power plug" checked={shared} onChange={setShared} />
          {shared && (
            <Segmented
              label="The plug works"
              value={plug}
              onChange={setPlug}
              options={[
                { value: "99", label: "99%" },
                { value: "99.9", label: "99.9%" },
                { value: "99.99", label: "99.99%" },
              ]}
            />
          )}
        </div>
      }
    >
      <svg viewBox="0 0 260 110" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={`${copies} ${copies === 1 ? "oven" : "ovens"}${shared ? " on one shared plug" : ", each with its own power"}`}>
        {ovens.map((x, k) => (
          <g key={k}>
            <rect x={x} y={8} width={50} height={46} rx={5} fill="#ffedd5" stroke="#ea580c" />
            <rect x={x + 9} y={24} width={32} height={22} rx={3} fill="#fff" stroke="#ea580c" />
            <text x={x + 25} y={19} textAnchor="middle" fontSize={10} fill="#18181b">
              oven {k + 1}
            </text>
            <path d={shared ? `M${x + 25} 54V66L130 82` : `M${x + 25} 54V82`} fill="none" stroke="#52525b" />
            {!shared && <circle cx={x + 25} cy={84} r={3} fill="#52525b" />}
          </g>
        ))}
        {shared && <rect x={110} y={76} width={40} height={14} rx={3} fill="#fee2e2" stroke="#dc2626" />}
        <text x={130} y={104} textAnchor="middle" fontSize={10} fill={shared ? "#b91c1c" : "#52525b"}>
          {shared ? "one plug for all" : "own power for each"}
        </text>
      </svg>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label="Bread available" value={percentText(up)} color={C.green} sub="share of the time" />
          <Readout label="No bread, in 30 days" value={timeText(down)} color={C.red} />
        </Readouts>
      </div>
      <div className="mt-3">
        <Narration>{note}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// B. Everybody calls again
// ------------------------------------------------------------------

type RetryStyle = "once" | "second" | "longer" | "random";

const SECONDS = 90;
const OUTAGE = 5;
const TOP = 600;

/**
 * Time moves in tenths of a second. 8 new calls arrive per tenth (80 a second). The server has room
 * for 10 calls per tenth; refusing a call costs a tenth of serving one. It is down for the first 5 s.
 * A refused or unanswered call tries again after a wait that depends on the style.
 * Returns calls arriving in each second and the first second from which no call is refused
 * (null if calls are still being refused at the end).
 * Expected: "once" and "second" never recover in 90 s; "longer" and "random" do, "random" sooner.
 */
function simulate(style: RetryStyle): { perSecond: number[]; wellAt: number | null } {
  const rng = mulberry32(7);
  const due = new Map<number, number[]>();
  const perSecond: number[] = Array.from({ length: SECONDS }, () => 0);
  let lastRefused = -1;
  for (let tick = 0; tick < SECONDS * 10; tick++) {
    // Each entry is one call, and holds the number of tries it has already failed.
    const calls = due.get(tick) ?? [];
    due.delete(tick);
    for (let n = 0; n < 8; n++) calls.push(0);
    const second = Math.floor(tick / 10);
    const total = calls.length;
    let served = 0;
    if (tick >= OUTAGE * 10) served = total <= 10 ? total : Math.max(0, Math.floor((100 - total) / 9));
    perSecond[second] += total;
    if (served < total) lastRefused = second;
    // Mix the calls, so that no call is always first in line.
    for (let k = total - 1; k > 0; k--) {
      const j = randInt(rng, 0, k + 1);
      [calls[k], calls[j]] = [calls[j], calls[k]];
    }
    for (let k = served; k < total; k++) {
      const failed = calls[k];
      let wait = style === "once" ? 1 : 10;
      if (style === "longer" || style === "random") wait = 10 * Math.min(2 ** failed, 8);
      if (style === "random") wait += randInt(rng, 0, wait + 1);
      const list = due.get(tick + wait);
      if (list) list.push(failed + 1);
      else due.set(tick + wait, [failed + 1]);
    }
  }
  return { perSecond, wellAt: lastRefused >= SECONDS - 1 ? null : lastRefused + 1 };
}

const STYLES: { value: RetryStyle; label: string; text: string }[] = [
  { value: "once", label: "At once", text: "Each failed call tries again a tenth of a second later." },
  { value: "second", label: "Wait 1 s", text: "Each failed call waits 1 second, every time." },
  { value: "longer", label: "Longer each time", text: "Waits of 1, 2, 4, then 8 seconds (8 at most)." },
  { value: "random", label: "Longer + random", text: "The same waits, each with a random extra of up to as much again." },
];

export function RetryStorm() {
  const [style, setStyle] = useState<RetryStyle>("once");
  const { perSecond, wellAt } = simulate(style);
  const peak = Math.max(...perSecond);
  const chosen = STYLES.find((s) => s.value === style) ?? STYLES[0];
  const y = (v: number) => Math.round((150 - (Math.min(v, TOP) / TOP) * 130) * 10) / 10;

  return (
    <Figure
      title="Everybody calls again"
      caption="Pick how callers retry. Watch the bars against the line at 100, and when the server is well again."
      controls={
        <div className="space-y-2">
          <Segmented label="How a failed call retries" value={style} onChange={setStyle} options={STYLES.map((s) => ({ value: s.value, label: s.label }))} />
          <p className="text-[13px] text-zinc-600">{chosen.text}</p>
        </div>
      }
    >
      <svg viewBox="0 0 340 180" className="mx-auto block h-auto w-full max-w-xl" role="img" aria-label={`Calls arriving each second for 90 seconds, retry style ${chosen.label}. Highest second: ${group(peak)} calls.`}>
        <rect x={34} y={20} width={15} height={130} fill="#fee2e2" />
        {perSecond.map((v, s) => (
          <rect key={s} x={34 + s * 3.3} y={y(v)} width={2.6} height={Math.round((150 - y(v)) * 10) / 10} fill={v > 100 ? C.orange : C.blue} />
        ))}
        {[0, 100, 300, 600].map((v) => (
          <text key={v} x={30} y={y(v) + 3} textAnchor="end" fontSize={10} fill="#52525b">
            {v}
          </text>
        ))}
        <line x1={34} x2={331} y1={y(100)} y2={y(100)} stroke="#18181b" strokeDasharray="4 3" />
        <line x1={34} x2={331} y1={150} y2={150} stroke="#71717a" />
        {[0, 30, 60, 90].map((s) => (
          <text key={s} x={34 + s * 3.3} y={164} textAnchor={s === 90 ? "end" : "middle"} fontSize={10} fill="#52525b">
            {s} s
          </text>
        ))}
        <text x={52} y={13} fontSize={10} fill="#52525b">
          calls per second (chart stops at 600)
        </text>
      </svg>
      <div className="mt-2">
        <Legend
          items={[
            { label: "100 or fewer", color: C.blue, shape: "box" },
            { label: "over 100", color: C.orange, shape: "box" },
            { label: "server room: 100 a second (dashed)", color: C.ink, dash: true },
            { label: "server down (first 5 s)", color: "#fecaca", shape: "box" },
          ]}
        />
      </div>
      <p className="mt-2 text-xs text-zinc-500">The model: 80 new calls a second, and saying no to a call costs the server a tenth of answering it.</p>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label="Busiest second" value={`${group(peak)} calls`} color={C.orange} />
          <Readout label="No more refusals from" value={wellAt === null ? "not by 90 s" : `second ${wellAt}`} color={C.green} />
        </Readouts>
      </div>
      <div className="mt-3">
        <Narration>
          {wellAt === null
            ? "The outage lasted 5 seconds, but the server is still refusing calls 85 seconds later. The retries keep it down."
            : `The outage lasted 5 seconds. From second ${wellAt} on, no call is refused. Longer waits gave the server room to catch up.`}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// C. The fuse (circuit breaker)
// ------------------------------------------------------------------

type Mode = "closed" | "open" | "half";

type Fuse = {
  mode: Mode;
  fails: number;
  /** Seconds spent open. */
  waited: number;
  reached: number;
  spare: number;
  /** Where the last call ended. */
  last: "none" | "answer" | "failed" | "skipped";
  note: string;
};

const LIMIT = 3;
const OPEN_FOR = 30;

const FUSE_START: Fuse = { mode: "closed", fails: 0, waited: 0, reached: 0, spare: 0, last: "none", note: "The breaker is closed, so calls pass through. Switch the other service to broken and send calls." };

/** One call. Example: three calls to a broken service leave the breaker open with 3 calls through. */
function sendCall(f: Fuse, healthy: boolean): Fuse {
  if (f.mode === "open") {
    return { ...f, spare: f.spare + 1, last: "skipped", note: "Open: the call was not sent. You got the spare answer at once, and the broken service got some rest." };
  }
  if (healthy) {
    const note = f.mode === "half" ? "The test call worked, so the breaker closes again." : "The call went through and was answered.";
    return { ...f, mode: "closed", fails: 0, waited: 0, reached: f.reached + 1, last: "answer", note };
  }
  const next = { ...f, reached: f.reached + 1, spare: f.spare + 1, last: "failed" as const };
  if (f.mode === "half") return { ...next, mode: "open", waited: 0, note: "The test call failed, so the breaker opens for 30 more seconds." };
  const fails = f.fails + 1;
  if (fails >= LIMIT) return { ...next, mode: "open", fails, waited: 0, note: `Failure ${fails} in a row. The breaker opens.` };
  return { ...next, fails, note: `The call failed (failure ${fails} of ${LIMIT}). You got the spare answer after waiting for the timeout.` };
}

/** Time passing matters only while the breaker is open. */
function waitTen(f: Fuse): Fuse {
  if (f.mode !== "open") return f;
  const waited = f.waited + 10;
  if (waited >= OPEN_FOR) return { ...f, mode: "half", waited: OPEN_FOR, last: "none", note: "30 seconds are over. The breaker is half-open: the next call is a test." };
  return { ...f, waited, last: "none", note: `Still open. ${OPEN_FOR - waited} seconds to go before a test call.` };
}

const MODE_TEXT: Record<Mode, string> = { closed: "closed", open: "open", half: "half-open" };

export function CircuitFuse() {
  const [healthy, setHealthy] = useState(true);
  const [fuse, setFuse] = useState<Fuse>(FUSE_START);
  const color = fuse.mode === "closed" ? C.green : fuse.mode === "open" ? C.red : C.yellow;
  const through = fuse.last === "answer" || fuse.last === "failed";

  const nodes: ArchNode[] = [
    { id: "you", x: 52, y: 40, w: 88, label: "Your app", kind: "client", color: C.blue },
    { id: "fuse", x: 170, y: 40, w: 96, label: "Breaker", sub: MODE_TEXT[fuse.mode], kind: "gateway", color, tone: fuse.mode === "open" ? "bad" : fuse.mode === "half" ? "warn" : "ok" },
    { id: "other", x: 288, y: 40, w: 88, label: "Payments", sub: healthy ? "healthy" : "broken", kind: "service", color: healthy ? C.green : C.red, tone: healthy ? "normal" : "bad" },
    { id: "spare", x: 170, y: 140, w: 128, label: "Spare answer", sub: "“pay later”", kind: "plain", color: C.violet },
  ];
  const edges: ArchEdge[] = [
    { from: "you", to: "fuse" },
    { from: "fuse", to: "other", tone: fuse.mode === "open" ? "cut" : "normal" },
    { from: "fuse", to: "spare", dashed: true },
  ];
  const packets: Packet[] =
    fuse.last === "none"
      ? []
      : [{ id: "p", from: "fuse", to: through ? "other" : "spare", t: 0.5, color: fuse.last === "answer" ? C.green : fuse.last === "failed" ? C.red : C.violet, r: 5 }];

  return (
    <Figure
      title="The fuse"
      caption="Send calls while the other service is broken. When the breaker opens, wait three times, then mend the service and test."
      controls={
        <div className="space-y-3">
          <Toggle label="The payment service is healthy" checked={healthy} onChange={setHealthy} />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setFuse((f) => sendCall(f, healthy))}>
              Send 1 call
            </Button>
            <Button onClick={() => setFuse(waitTen)} disabled={fuse.mode !== "open"}>
              Wait 10 s
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setFuse(FUSE_START);
                setHealthy(true);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-md">
        <ArchCanvas width={340} height={172} nodes={nodes} edges={edges} packets={packets} ariaLabel={`Your app, a circuit breaker that is ${MODE_TEXT[fuse.mode]}, a payment service that is ${healthy ? "healthy" : "broken"}, and a spare answer.`} />
      </div>
      <div className="mt-3">
        <Narration>{fuse.note}</Narration>
      </div>
      <div className="mt-3">
        <Readouts cols={3}>
          <Readout label="Breaker" value={MODE_TEXT[fuse.mode]} color={color} />
          <Readout label="Calls sent through" value={group(fuse.reached)} color={C.blue} />
          <Readout label="Spare answers" value={group(fuse.spare)} color={C.violet} />
        </Readouts>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// D. Error budget
// ------------------------------------------------------------------

const ERRORS = [0, 0.01, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];

/**
 * burn = failing share ÷ allowed share; a burn of 1 spends the budget in exactly 30 days.
 * Example: a promise of 99.9% and 1% failing give burn 10, so the budget lasts 3 days.
 */
function budget(promise: number, failing: number): { allowedMin: number; burn: number; days: number | null } {
  const allowed = (100 - promise) / 100;
  const burn = Math.round((failing / 100 / allowed) * 1000) / 1000;
  return { allowedMin: allowed * MONTH, burn, days: burn === 0 ? null : 30 / burn };
}

export function ErrorBudget() {
  const [promise, setPromise] = useState("99.9");
  const [index, setIndex] = useState(6);
  const failing = ERRORS[index];
  const { allowedMin, burn, days } = budget(Number(promise), failing);
  const verdict = burn >= 6 ? "Page someone now" : burn > 1 ? "Look tomorrow" : "All is well";
  const color = burn >= 6 ? C.red : burn > 1 ? C.orange : C.green;
  const lasts = days === null ? "for ever" : days > 30 ? "more than 30 days" : days >= 1 ? `${+days.toFixed(1)} days` : timeText(days * 1440);
  // Share of the month's budget that would be spent after 30 days at this rate, capped for the bar.
  const spent = Math.min(100, burn * 100);

  return (
    <Figure
      title="Error budget"
      caption="Choose a promise, then slide the share of failing requests. See how fast the month's budget goes."
      controls={
        <div className="space-y-3">
          <Segmented
            label="The promise (share of good requests)"
            value={promise}
            onChange={setPromise}
            options={[
              { value: "99", label: "99%" },
              { value: "99.5", label: "99.5%" },
              { value: "99.9", label: "99.9%" },
              { value: "99.99", label: "99.99%" },
            ]}
          />
          <Slider label="Requests failing right now" value={index} onChange={setIndex} min={0} max={ERRORS.length - 1} step={1} format={(i) => `${ERRORS[i]}%`} />
        </div>
      }
    >
      <div className="rounded-xl border-2 px-4 py-3 text-center" style={{ borderColor: color }}>
        <div className="text-lg font-semibold text-zinc-900">{verdict}</div>
        <div className="text-[13px] text-zinc-600">{burn === 0 ? "Nothing is being spent." : `Spending ${burn < 10 ? +burn.toFixed(2) : group(burn)} times as fast as the promise allows.`}</div>
      </div>
      <div className="mt-3">
        <div className="text-xs text-zinc-500">Budget used after 30 days at this rate (the bar stops at 100%)</div>
        <div className="mt-1 h-3 overflow-hidden rounded-full bg-zinc-100">
          <div className="h-full" style={{ width: `${spent.toFixed(2)}%`, backgroundColor: color }} />
        </div>
      </div>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label="Budget in 30 days" value={timeText(allowedMin)} color={C.blue} sub="of full outage" />
          <Readout label="Full budget lasts" value={lasts} color={color} />
        </Readouts>
      </div>
      <div className="mt-3">
        <Narration>
          {days === null
            ? "No request is failing, so the budget stays full."
            : `${failing}% fail and ${+(100 - Number(promise)).toFixed(2)}% may fail. At this rate a full budget lasts ${lasts}. The levels used here: page at 6 times or more, look tomorrow above 1 time.`}
        </Narration>
      </div>
    </Figure>
  );
}
