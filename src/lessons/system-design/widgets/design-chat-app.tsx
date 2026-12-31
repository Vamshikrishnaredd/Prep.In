"use client";

import { useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { usePhone } from "@/components/viz/use-phone";
import { mulberry32, newSeed, shuffle } from "@/lib/rng";
import { ArchCanvas, type ArchEdge, type ArchNode, type Packet } from "./_shared-b";

// ------------------------------------------------------------------
// Figure A: ask again, or keep the line open?
// ------------------------------------------------------------------

type Mode = "poll" | "long" | "open";
type Ask = { t: number; got: number };

const HOUR = 3600;
// Every value divides 3,600, so polling always ends exactly on the hour.
const GAPS = [5, 10, 20, 30, 60, 120, 300, 600];

// Fixed arrival times in seconds. The first one is minute 21, as in Ben's story.
const ARRIVALS: readonly number[] = (() => {
  const rng = mulberry32(7);
  const out = [1260];
  while (out.length < 60) {
    const a = 1 + Math.floor(rng() * (HOUR - 1));
    if (!out.includes(a)) out.push(a);
  }
  return out;
})();

// Expected: ("poll", 600, 1) → 6 asks, 5 empty, wait 540 s.
// ("long", 60, 1) → 60 asks, 59 empty, wait 0. ("open", 600, 1) → 0 asks, wait 0.
function runHour(mode: Mode, gap: number, count: number) {
  const arrivals = ARRIVALS.slice(0, count).sort((a, b) => a - b);
  const asks: Ask[] = [];
  const heard: number[] = [];
  let i = 0;
  if (mode === "poll") {
    for (let t = gap; t <= HOUR; t += gap) {
      let got = 0;
      while (i < arrivals.length && arrivals[i] <= t) {
        heard.push(t);
        got += 1;
        i += 1;
      }
      asks.push({ t, got });
    }
  } else if (mode === "long") {
    let t = 0;
    while (t < HOUR) {
      if (i < arrivals.length && arrivals[i] <= t + gap) {
        t = arrivals[i];
        heard.push(t);
        asks.push({ t, got: 1 });
        i += 1;
      } else {
        t = Math.min(t + gap, HOUR);
        asks.push({ t, got: 0 });
      }
    }
  } else {
    heard.push(...arrivals);
  }
  const wait = heard.reduce((sum, h, k) => sum + (h - arrivals[k]), 0) / arrivals.length;
  return { arrivals, asks, heard, wait, empty: asks.filter((a) => a.got === 0).length };
}

function duration(seconds: number): string {
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) return `${s} s`;
  return s === 0 ? `${m} min` : `${m} min ${s} s`;
}

export function PollingTimeline() {
  const phone = usePhone();
  const [mode, setMode] = useState<Mode>("poll");
  const [gapIndex, setGapIndex] = useState(7);
  const [count, setCount] = useState(1);
  const gap = GAPS[gapIndex];
  const r = runHour(mode, gap, count);
  const width = phone ? 340 : 640;
  const x = (t: number) => Math.round((66 + (t / HOUR) * (width - 78)) * 10) / 10;
  const messages = count === 1 ? "1 message" : `${count} messages`;
  const text =
    mode === "poll"
      ? `Ben’s phone asks every ${duration(gap)}. That is ${r.asks.length} questions in the hour. Empty answers: ${r.empty}. With ${messages}, the average wait is ${duration(r.wait)}.`
      : mode === "long"
        ? `The server holds each question until a message comes, or for ${duration(gap)}. That is ${r.asks.length} questions. Empty answers: ${r.empty}. A message is handed over at once (travel time is ignored).`
        : `One line, opened once. No questions at all. The server speaks as soon as a message comes. The price: the server must hold the line all hour.`;

  return (
    <Figure
      title="Ask again, or keep the line open?"
      caption="Pick a way, then move the sliders. Watch the empty answers and the wait. The picture covers one hour."
      controls={
        <div className="space-y-3">
          <Segmented
            label="How Ben’s phone hears news"
            value={mode}
            onChange={(v) => setMode(v as Mode)}
            options={[
              { value: "poll", label: "Polling" },
              { value: "long", label: "Long polling" },
              { value: "open", label: "Open line" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider
              label={mode === "long" ? "Longest hold of one question" : "Time between questions"}
              value={gapIndex}
              onChange={setGapIndex}
              min={0}
              max={GAPS.length - 1}
              step={1}
              format={(v) => (mode === "open" ? "not used" : duration(GAPS[v]))}
              disabled={mode === "open"}
            />
            <Slider label="Messages in the hour" value={count} onChange={setCount} min={1} max={60} step={1} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Questions asked" value={r.asks.length.toLocaleString("en-US")} />
            <Readout label="Empty answers" value={r.empty.toLocaleString("en-US")} />
            <Readout label="Average wait" value={duration(r.wait)} />
          </Readouts>
        </div>
      }
    >
      <svg viewBox={`0 0 ${width} 132`} role="img" aria-label={text} className="block h-auto w-full">
        <g fontSize={11} fill={C.text}>
          <text x={2} y={24}>arrives</text>
          <text x={2} y={60}>{mode === "open" ? "line" : "questions"}</text>
          <text x={2} y={94}>waiting</text>
          <text x={x(0)} y={126} textAnchor="middle">0</text>
          <text x={x(HOUR / 2)} y={126} textAnchor="middle">30 min</text>
          <text x={width - 2} y={126} textAnchor="end">60 min</text>
        </g>
        <path d={`M${x(0)},108H${x(HOUR)}M${x(0)},104v8M${x(HOUR / 2)},104v8M${x(HOUR)},104v8`} stroke="#a1a1aa" fill="none" />
        {r.arrivals.map((a) => (
          <path key={a} d={`M${x(a)},14l6,6l-6,6l-6,-6Z`} fill={C.blue} />
        ))}
        {mode === "open" ? (
          <g>
            <rect x={x(0)} y={46} width={x(HOUR) - x(0)} height={20} rx={5} fill="#047857" />
            <text x={(x(0) + x(HOUR)) / 2} y={60} textAnchor="middle" fontSize={11} fill="#fff">
              open all hour
            </text>
          </g>
        ) : (
          r.asks.map((a) =>
            a.got === 0 ? (
              <line key={a.t} x1={x(a.t)} x2={x(a.t)} y1={52} y2={62} stroke="#a1a1aa" strokeWidth={1.2} />
            ) : (
              <g key={a.t}>
                <line x1={x(a.t)} x2={x(a.t)} y1={44} y2={68} stroke={C.orange} strokeWidth={2} />
                <circle cx={x(a.t)} cy={44} r={3.5} fill={C.orange} />
              </g>
            ),
          )
        )}
        {r.arrivals.map((a, k) => (
          <line key={a} x1={x(a)} x2={Math.max(x(r.heard[k]), x(a) + 2)} y1={90} y2={90} stroke={C.orange} strokeWidth={5} />
        ))}
      </svg>
      <p className="mt-1 text-[12px] text-zinc-500">Diamond: a message arrives. Short grey mark: empty answer. Tall mark with a dot: answer with news. Bottom bar: the wait.</p>
      <Narration>{text}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure B: one message, all the way
// ------------------------------------------------------------------

type Ticks = "none" | "sent" | "delivered" | "read";
type Hop = [string, string];
type Step = { hops: Hop[]; ticks: Ticks; stored: boolean; benHas: boolean; benOnline: boolean; text: string };

// Expected: Ben online → 9 steps, last ticks "read". Ben offline → 12 steps, ticks stay "sent" until the 11th step.
function messageTrace(online: boolean): Step[] {
  const steps: Step[] = [];
  let state = { ticks: "none" as Ticks, stored: false, benHas: false, benOnline: online };
  const add = (text: string, hops: Hop[] = [], change: Partial<typeof state> = {}) => {
    state = { ...state, ...change };
    steps.push({ ...state, hops, text });
  };
  add("Asha types “Meet at 5?”. Nothing has left her phone yet.");
  add("The message goes up Asha’s open line to gateway 1, the server that holds her line.", [["asha", "gw1"]]);
  add("Gateway 1 passes it to the chat service.", [["gw1", "chat"]]);
  add("The chat service gives it number 42 in this chat and saves it. Save first, then answer.", [["chat", "store"]], { stored: true });
  add("Now it is safe. The server tells Asha’s phone, and one tick appears: sent.", [["chat", "gw1"], ["gw1", "asha"]], { ticks: "sent" });
  if (online) {
    add("The chat service looks up Ben: he is on gateway 2. It sends the message there.", [["chat", "gw2"]]);
    add("Gateway 2 pushes it down Ben’s open line. Ben’s phone has it.", [["gw2", "ben"]], { benHas: true });
  } else {
    add("The table has no gateway for Ben. The chat service asks a push service to show a notice on his phone.", [["chat", "push"]]);
    add("The push service tries to wake the phone. Ben has no network, so he stays offline. The message waits in the store.", [["push", "ben"]]);
    add("Later Ben’s phone connects to gateway 2 and says “I have up to 41 in this chat”.", [["ben", "gw2"], ["gw2", "chat"]], { benOnline: true });
    add("The chat service reads everything after 41 from the store. That is number 42.", [["store", "chat"]]);
    add("The message goes through gateway 2 to Ben. His phone has it.", [["chat", "gw2"], ["gw2", "ben"]], { benHas: true });
  }
  add("Ben’s phone answers “got it”. The answer travels back, and Asha sees two ticks: delivered.", [["ben", "gw2"], ["gw2", "chat"], ["chat", "gw1"], ["gw1", "asha"]], { ticks: "delivered" });
  add("Ben opens the chat. His phone sends “read”, and Asha’s two ticks change to read.", [["ben", "gw2"], ["gw2", "chat"], ["chat", "gw1"], ["gw1", "asha"]], { ticks: "read" });
  return steps;
}

const TICK_TEXT: Record<Ticks, string> = {
  none: "🕓 not sent yet",
  sent: "✓ sent (the server has saved it)",
  delivered: "✓✓ delivered (Ben’s phone has it)",
  read: "✓✓ read (Ben has opened it)",
};

type Spot = { x: number; y: number; w: number };
const WIDE: Record<string, Spot> = {
  asha: { x: 48, y: 50, w: 84 },
  gw1: { x: 176, y: 50, w: 108 },
  chat: { x: 332, y: 50, w: 120 },
  gw2: { x: 488, y: 50, w: 108 },
  ben: { x: 612, y: 50, w: 84 },
  store: { x: 332, y: 164, w: 108 },
  push: { x: 540, y: 164, w: 120 },
};
const TALL: Record<string, Spot> = {
  asha: { x: 110, y: 30, w: 100 },
  gw1: { x: 110, y: 110, w: 112 },
  chat: { x: 110, y: 192, w: 122 },
  gw2: { x: 110, y: 286, w: 112 },
  ben: { x: 110, y: 368, w: 100 },
  store: { x: 278, y: 192, w: 90 },
  push: { x: 270, y: 326, w: 122 },
};

export function MessageJourney() {
  const phone = usePhone();
  const [online, setOnline] = useState(true);
  const steps = messageTrace(online);
  const st = useStepper(steps.length, { interval: 1600 });
  const s = steps[st.i];
  const spots = phone ? TALL : WIDE;
  const busy = new Set(s.hops.flat());
  const node = (id: string, rest: Omit<ArchNode, "id" | "x" | "y" | "w">): ArchNode => ({ id, ...spots[id], ...rest, tone: rest.tone ?? (busy.has(id) ? "active" : "normal") });
  const nodes: ArchNode[] = [
    node("asha", { label: "Asha", sub: "her phone", kind: "client", color: C.blue }),
    node("gw1", { label: "Gateway 1", sub: "holds lines", kind: "gateway", color: C.violet }),
    node("chat", { label: "Chat service", sub: "numbers it", kind: "service", color: C.green }),
    node("gw2", { label: "Gateway 2", sub: "holds lines", kind: "gateway", color: C.violet }),
    node("ben", { label: "Ben", sub: s.benHas ? "has it" : s.benOnline ? "online" : "offline", kind: "client", color: C.blue }),
    node("store", { label: "Store", sub: s.stored ? "has no. 42" : "up to 41", kind: "db", color: C.orange }),
    node("push", { label: "Push service", sub: "wakes phones", kind: "service", color: C.magenta, tone: busy.has("push") ? "active" : "dim" }),
  ];
  const active = (a: string, b: string) => s.hops.some(([from, to]) => (from === a && to === b) || (from === b && to === a));
  const edge = (from: string, to: string, dashed = false): ArchEdge => ({ from, to, dashed, both: !dashed, tone: active(from, to) ? "active" : "normal" });
  const edges = [edge("asha", "gw1"), edge("gw1", "chat"), edge("chat", "store"), edge("chat", "gw2"), edge("gw2", "ben"), edge("chat", "push", true), edge("push", "ben", true)];
  const packets: Packet[] = s.hops.map(([from, to]) => ({ id: `${from}-${to}`, from, to, t: 0.5, color: C.orange, r: 6 }));

  return (
    <Figure
      title="One message, all the way"
      caption="Press Next and watch the ticks under the message. Then turn Ben offline and step through again."
      controls={
        <div className="space-y-3">
          <Toggle
            label="Ben is online at the start"
            checked={online}
            onChange={(v) => {
              setOnline(v);
              st.reset();
            }}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="mx-auto max-w-[420px] sm:max-w-none">
        <ArchCanvas width={phone ? 340 : 660} height={phone ? 400 : 196} nodes={nodes} edges={edges} packets={packets} ariaLabel={s.text} />
      </div>
      <div className="mt-2 flex justify-end">
        <div className="rounded-2xl bg-indigo-50 px-3 py-2 text-right ring-1 ring-indigo-100">
          <div className="text-sm font-medium text-zinc-900">Meet at 5?</div>
          <div className={`text-[12px] ${s.ticks === "read" ? "font-semibold text-blue-700" : "text-zinc-600"}`}>{TICK_TEXT[s.ticks]}</div>
        </div>
      </div>
      <Narration>{s.text}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure C: out of order and twice
// ------------------------------------------------------------------

const NOTES: Record<number, string> = { 1: "Meet at 5?", 2: "Or at 6?", 3: "OK!" };
const FIRST_ORDER = [1, 3, 3, 2];

type Box = { next: number; held: number[]; screen: number[]; dropped: number };

// Expected for 1, 3, 3, 2: shows 1; holds 3; drops the repeat; then shows 2 and 3.
function receive(box: Box, seq: number): Box {
  if (seq < box.next || box.held.includes(seq)) return { ...box, dropped: box.dropped + 1 };
  const held = [...box.held, seq];
  const screen = [...box.screen];
  let next = box.next;
  while (held.includes(next)) {
    held.splice(held.indexOf(next), 1);
    screen.push(next);
    next += 1;
  }
  return { next, held, screen, dropped: box.dropped };
}

function replay(arrived: readonly number[]): Box {
  return arrived.reduce(receive, { next: 1, held: [], screen: [], dropped: 0 });
}

/** A new random order of the three notes plus one repeat, different from the old one. */
function newOrder(old: readonly number[]): number[] {
  const rng = mulberry32(newSeed());
  let order = [...old];
  while (order.join() === old.join()) order = shuffle(rng, [1, 2, 3, 1 + Math.floor(rng() * 3)]);
  return order;
}

function narrate(order: readonly number[], k: number): string {
  if (k === 0) return "Nothing has arrived yet. Press the button to receive the first packet.";
  const seq = order[k - 1];
  const before = replay(order.slice(0, k - 1));
  const after = replay(order.slice(0, k));
  if (after.dropped > before.dropped) return `Number ${seq} came again. Ben with numbers drops it. Ben without numbers shows it twice.`;
  const released = after.screen.length - before.screen.length;
  if (released === 0) return `Number ${seq} came early. Number ${after.next} is missing, so Ben with numbers keeps ${seq} aside.`;
  if (released === 1) return `Number ${seq} is the one Ben was waiting for. It goes on the screen.`;
  return `Number ${seq} fills the gap. ${released} messages go on the screen, in order.`;
}

function PhoneScreen({ title, list, note }: { title: string; list: readonly number[]; note: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-3">
      <div className="text-[13px] font-semibold text-zinc-800">{title}</div>
      <ol className="mt-2 min-h-36 space-y-1.5">
        {list.map((n, i) => (
          <li key={i} className="w-fit rounded-xl bg-zinc-100 px-3 py-1 text-sm text-zinc-900">
            {NOTES[n]}
          </li>
        ))}
      </ol>
      <div className="mt-1 text-[12px] text-zinc-500">{note}</div>
    </div>
  );
}

export function OrderAndRepeats() {
  const [order, setOrder] = useState(FIRST_ORDER);
  const [k, setK] = useState(0);
  const arrived = order.slice(0, k);
  const box = replay(arrived);
  const done = k === order.length;

  return (
    <Figure
      title="Out of order, and twice"
      caption="Deliver the packets one by one and compare Ben’s two screens. A new order gives a new puzzle."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setK((v) => Math.min(v + 1, order.length))} disabled={done}>
              Next packet arrives
            </Button>
            <Button onClick={() => setK(0)} disabled={k === 0}>
              Start again
            </Button>
            <Button
              onClick={() => {
                setOrder(newOrder(order));
                setK(0);
              }}
            >
              New order
            </Button>
          </div>
          <Readouts cols={2}>
            <Readout label="Ben is waiting for" value={box.screen.length === 3 ? "nothing" : `number ${box.next}`} />
            <Readout label="Repeats dropped" value={box.dropped} />
          </Readouts>
        </div>
      }
    >
      <div className="text-[12px] text-zinc-500">The network delivers in this order:</div>
      <div className="mt-1 flex flex-wrap gap-2">
        {order.map((n, i) => (
          <span key={i} className={`rounded-lg border px-2 py-1 text-[12px] ${i < k ? "border-zinc-200 text-zinc-400" : "border-indigo-300 bg-indigo-50 text-zinc-800"}`}>
            no. {n} {i < k ? "arrived" : "on the way"}
          </span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <PhoneScreen title="Ben with numbers" list={box.screen} note={box.held.length > 0 ? `Kept aside: no. ${[...box.held].sort().join(", no. ")}` : "Nothing kept aside."} />
        <PhoneScreen title="Ben without numbers" list={arrived} note="Shows each packet as it lands." />
      </div>
      <Narration>{narrate(order, k)}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure D: how big is the group?
// ------------------------------------------------------------------

const SIZES = [2, 5, 10, 20, 50, 100, 200, 500, 1000, 5000, 10000, 50000, 100000];
/** The largest group this figure still copies for. A design choice, not a law. */
const COPY_LIMIT = 500;

// Assumed for fetching: 1 member in 10 has the chat open and asks every 10 seconds.
// Expected: (100000, 6) → 99,999 per message, copy 9,999.9/s, open 10,000, fetch 1,000/s.
function groupWork(members: number, perMinute: number) {
  const open = Math.ceil(members / 10);
  return { perMessage: members - 1, copy: (perMinute * (members - 1)) / 60, open, fetch: open / 10 };
}

function rate(v: number): string {
  return v.toLocaleString("en-US", { maximumFractionDigits: v < 1 ? 2 : v < 100 ? 1 : 0 });
}

// Above the limit, copying always costs more here: at 1 message a minute it is already (members − 1) / 60.
function advice(members: number, copy: number, fetch: number): string {
  if (members <= COPY_LIMIT) {
    const busy = copy > 100 ? " A group this busy is a reason to draw the line lower." : "";
    return `Copy. This figure copies up to ${COPY_LIMIT} members, because each phone then reads one inbox of its own.${busy}`;
  }
  return `Fetch. Each message would make ${(members - 1).toLocaleString("en-US")} deliveries. Copying means ${rate(copy)} a second for this one group, and fetching about ${rate(fetch)} requests a second.`;
}

export function GroupSize() {
  const [index, setIndex] = useState(2);
  const [perMinute, setPerMinute] = useState(6);
  const members = SIZES[index];
  const w = groupWork(members, perMinute);
  const top = Math.max(w.copy, w.fetch);
  const bars = [
    { name: "Copy to each member", value: w.copy, unit: "deliveries a second", color: C.blue },
    { name: "Store once, members fetch", value: w.fetch, unit: "requests a second", color: C.orange },
  ];

  return (
    <Figure
      title="How big is the group?"
      caption="Slide the group size and the talk speed. Assumed for fetching: 1 member in 10 has the chat open and asks every 10 seconds."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Members" value={index} onChange={setIndex} min={0} max={SIZES.length - 1} step={1} format={(v) => SIZES[v].toLocaleString("en-US")} />
            <Slider label="Messages a minute" value={perMinute} onChange={setPerMinute} min={1} max={120} step={1} />
          </ControlGrid>
          <Readouts cols={2}>
            <Readout label="Copies of one message" value={w.perMessage.toLocaleString("en-US")} />
            <Readout label="Members with it open" value={w.open.toLocaleString("en-US")} />
          </Readouts>
        </div>
      }
    >
      <div className="space-y-3">
        {bars.map((b) => (
          <div key={b.name}>
            <div className="text-[13px] text-zinc-700">
              {b.name}: <strong>{rate(b.value)}</strong> {b.unit}
            </div>
            <div className="mt-1 h-4 rounded bg-zinc-100">
              <div className="h-4 rounded" style={{ width: `${Math.max(1, (100 * b.value) / top).toFixed(1)}%`, backgroundColor: b.color }} />
            </div>
          </div>
        ))}
      </div>
      <Narration>{advice(members, w.copy, w.fetch)}</Narration>
    </Figure>
  );
}
