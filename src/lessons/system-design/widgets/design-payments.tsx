"use client";

import { useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { useAnimationFrame } from "@/components/viz/stepper";
import { usePhone } from "@/components/viz/use-phone";
import { mulberry32, newSeed, shuffle } from "@/lib/rng";
import { ArchCanvas, type ArchEdge, type ArchNode, type Packet, type Tone } from "./_shared-b";

// ------------------------------------------------------------------
// Figure A: pay, and a message gets lost
// ------------------------------------------------------------------

type Lost = "none" | "toApp" | "fromPsp";
type Status = "none" | "pending" | "paid";
type Screen = "nothing yet" | "no answer" | "pending" | "unknown" | "paid" | "already done";
type Hop = { from: string; to: string; lost?: boolean };
type PayState = { presses: number; taken: number; booked: number; status: Status; screen: Screen; hops: Hop[]; note: string };

const START_BALANCE = 500;
const PRICE = 100;
const MAX_PRESSES = START_BALANCE / PRICE;
const PAY0: PayState = { presses: 0, taken: 0, booked: 0, status: "none", screen: "nothing yet", hops: [], note: "Press Pay. Then press it again, as Asha would when the screen freezes." };

// Expected: lost = "toApp". With a key, two presses take the money 1 time (balance 400).
// Without a key, two presses take it 2 times (balance 300).
function press(s: PayState, lost: Lost, useKey: boolean): PayState {
  const hops: Hop[] = [{ from: "app", to: "svc" }];
  let { taken, booked, status } = s;
  let note: string;
  let answered = true;

  if (useKey && status === "paid") {
    note = "The service finds no. 7 already paid. It does not call the PSP. No money moves.";
  } else {
    const asking = useKey && status === "pending";
    hops.push({ from: "svc", to: "psp" });
    if (!asking) taken += 1;
    hops.push({ from: "psp", to: "svc", lost: lost === "fromPsp" });
    if (lost === "fromPsp") {
      answered = false;
      if (useKey) {
        status = "pending";
        note = asking
          ? "The service asks about no. 7 again. The answer is lost again. No money moves, and it stays pending."
          : "The PSP took ₹100, but its answer is lost. The service keeps no. 7 as pending, because it does not know.";
      } else {
        note = "The PSP took ₹100, but its answer is lost. With no key, the service writes nothing and cannot ask about it.";
      }
    } else {
      booked += 1;
      status = "paid";
      hops.push({ from: "svc", to: "book" });
      note = asking
        ? "The service asks the PSP about no. 7. It was paid. The service writes it in the book, without a new charge."
        : useKey
          ? "The PSP took ₹100 and said yes. The service wrote no. 7 in the book."
          : "No key, so this looks like a new payment. The PSP took ₹100 and the service wrote it in the book.";
    }
  }

  hops.push({ from: "svc", to: "app", lost: lost === "toApp" });
  let screen: Screen;
  if (lost === "toApp") {
    screen = "no answer";
    note += " The reply to Asha's app is lost, so her screen shows nothing.";
  } else if (!answered) {
    screen = useKey ? "pending" : "unknown";
  } else {
    screen = useKey && s.status === "paid" ? "already done" : "paid";
  }
  return { presses: s.presses + 1, taken, booked, status: useKey ? status : "none", screen, hops, note };
}

type Anim = { i: number; t: number } | null;

function stepAnim(a: Anim, dt: number, count: number): Anim {
  if (!a) return a;
  const t = a.t + dt / 0.55;
  if (t < 1) return { i: a.i, t };
  return a.i + 1 >= count ? null : { i: a.i + 1, t: 0 };
}

export function LostAnswer() {
  const [lost, setLost] = useState<Lost>("toApp");
  const [useKey, setUseKey] = useState(true);
  const [s, setS] = useState<PayState>(PAY0);
  const [anim, setAnim] = useState<Anim>(null);
  const phone = usePhone();

  useAnimationFrame(anim !== null, (dt) => setAnim((a) => stepAnim(a, dt, s.hops.length)));

  const hop = anim ? s.hops[anim.i] : undefined;
  const lostHops = s.hops.filter((h) => h.lost);
  const edgeTone = (a: string, b: string): ArchEdge["tone"] =>
    lostHops.some((h) => (h.from === a && h.to === b) || (h.from === b && h.to === a)) ? "cut" : "normal";
  const tone = (id: string): Tone => (hop?.to === id ? "active" : "normal");

  const pos = phone
    ? { app: [90, 34], svc: [90, 128], psp: [264, 128], book: [90, 222] }
    : { app: [90, 50], svc: [330, 50], psp: [580, 50], book: [330, 158] };
  const nodes: ArchNode[] = [
    { id: "app", x: pos.app[0], y: pos.app[1], w: 128, label: "Asha's app", sub: useKey ? "sends no. 7" : "sends no key", kind: "client", color: C.blue, tone: tone("app") },
    { id: "svc", x: pos.svc[0], y: pos.svc[1], w: 150, label: "Payment service", sub: useKey ? s.status === "none" ? "no record" : s.status : "no memory", kind: "service", color: C.green, tone: tone("svc") },
    { id: "psp", x: pos.psp[0], y: pos.psp[1], w: 108, label: "PSP", sub: "pay company", kind: "gateway", color: C.violet, tone: tone("psp") },
    { id: "book", x: pos.book[0], y: pos.book[1], w: 120, label: "Our book", sub: `₹${s.booked * PRICE} written`, kind: "db", color: C.orange, tone: tone("book") },
  ];
  const edges: ArchEdge[] = [
    { from: "app", to: "svc", both: true, tone: edgeTone("app", "svc") },
    { from: "svc", to: "psp", both: true, tone: edgeTone("svc", "psp") },
    { from: "svc", to: "book" },
  ];
  // A lost message stops half way along its line.
  const packets: Packet[] =
    hop && anim
      ? [{ id: "p", from: hop.from, to: hop.to, t: Math.min(1, anim.t) * (hop.lost ? 0.5 : 1), color: hop.lost ? C.red : C.blue, r: 6, shape: hop.lost ? "square" : "dot" }]
      : [];

  const onPress = () => {
    setS(press(s, lost, useKey));
    setAnim({ i: 0, t: 0 });
  };
  const restart = () => {
    setS(PAY0);
    setAnim(null);
  };

  return (
    <Figure
      title="Pay, and the answer gets lost"
      caption="Choose which message gets lost, press Pay twice, then turn the key off and compare."
      controls={
        <div className="space-y-3">
          <Segmented
            label="What gets lost"
            value={lost}
            onChange={setLost}
            options={[
              { value: "none", label: "nothing" },
              { value: "toApp", label: "reply to app" },
              { value: "fromPsp", label: "reply from PSP" },
            ]}
          />
          <Toggle
            label="Send a payment number (key)"
            checked={useKey}
            onChange={(v) => {
              setUseKey(v);
              restart();
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={onPress} disabled={s.presses >= MAX_PRESSES}>
              {s.presses === 0 ? "Press Pay" : "Press Pay again"}
            </Button>
            <Button variant="secondary" onClick={restart} disabled={s.presses === 0}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <ArchCanvas width={phone ? 340 : 700} height={phone ? 262 : 196} nodes={nodes} edges={edges} packets={packets} ariaLabel="Asha's app talks to the payment service, which talks to the PSP and writes in the book. A lost message shows as a cross on its line." />
      <Readouts cols={4}>
        <Readout label="Presses" value={s.presses} />
        <Readout label="Money taken" value={`${s.taken} ${s.taken === 1 ? "time" : "times"}`} color={s.taken > 1 ? C.red : C.green} sub={s.taken > 1 ? "too often" : undefined} />
        <Readout label="Asha has" value={`₹${START_BALANCE - s.taken * PRICE}`} />
        <Readout label="App shows" value={s.screen} />
      </Readouts>
      <Narration>{s.note}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure B: every side in the book (all amounts in whole paise)
// ------------------------------------------------------------------

type Who = "Asha" | "Ben" | "app";
type Line = { id: number; pay: number; kind: "pay" | "refund"; who: Who; paise: number };
type Book = { lines: Line[]; next: number; note: string };

const WHOS: Who[] = ["Asha", "Ben", "app"];
const OPENING: Record<Who, number> = { Asha: 50000, Ben: 0, app: 0 };
const MAX_LINES = 15;
const BOOK0: Book = { lines: [], next: 1, note: "The book is empty, so the sum is 0. Press Pay ₹100." };

const total = (lines: Line[]) => lines.reduce((a, l) => a + l.paise, 0);
const balance = (lines: Line[], who: Who) => OPENING[who] + total(lines.filter((l) => l.who === who));
const rupees = (paise: number) => `${paise < 0 ? "−" : ""}₹${Math.abs(paise) / 100}`;
const signed = (paise: number) => `${paise > 0 ? "+" : paise < 0 ? "−" : ""}${Math.abs(paise) / 100}`;

/** The newest payment that has all three lines and no refund line yet. */
function refundable(lines: Line[]): number | null {
  for (let i = lines.length - 1; i >= 0; i--) {
    const p = lines[i].pay;
    const mine = lines.filter((l) => l.pay === p);
    if (mine.length === 3 && mine.every((l) => l.kind === "pay")) return p;
  }
  return null;
}

function write(b: Book, pay: number, kind: Line["kind"], amounts: number[], crash: boolean, atomic: boolean): Book {
  const all: Line[] = amounts.map((paise, i) => ({ id: b.lines.length + i + 1, pay, kind, who: WHOS[i], paise }));
  const saved = crash ? (atomic ? [] : all.slice(0, 1)) : all;
  const lines = [...b.lines, ...saved];
  const what = kind === "pay" ? `Payment ${pay}` : `Refund of payment ${pay}`;
  const note = !crash
    ? `${what}: three lines added. Old lines are not touched.`
    : atomic
      ? `${what}: the crash came after the first line. The transaction undid it, so nothing was saved.`
      : `${what}: the crash came after the first line. Only ${WHOS[0]}'s line was saved, so the other sides are missing.`;
  return { lines, next: kind === "pay" && saved.length > 0 ? b.next + 1 : b.next, note };
}

// Expected: fee ₹2, one payment: lines −100, +98, +2 and sum 0. Crash without a transaction: sum −100.
function payBook(b: Book, fee: number, crash: boolean, atomic: boolean): Book {
  return write(b, b.next, "pay", [-10000, 10000 - fee * 100, fee * 100], crash, atomic);
}

function refundBook(b: Book, crash: boolean, atomic: boolean): Book {
  const p = refundable(b.lines);
  if (p === null) return b;
  const old = b.lines.filter((l) => l.pay === p);
  return write(b, p, "refund", old.map((l) => -l.paise), crash, atomic);
}

export function LedgerBook() {
  const [fee, setFee] = useState(2);
  const [atomic, setAtomic] = useState(true);
  const [crash, setCrash] = useState(false);
  const [b, setB] = useState<Book>(BOOK0);
  const sum = total(b.lines);
  const full = b.lines.length + 3 > MAX_LINES;

  return (
    <Figure
      title="Every side in the book"
      caption="Pay and refund, change the fee, then switch on the crash with and without the transaction."
      controls={
        <div className="space-y-3">
          <Slider label="Fee the app keeps" value={fee} onChange={setFee} min={0} max={10} step={1} format={(v) => `₹${v}`} />
          <Toggle label="All or nothing (one transaction)" checked={atomic} onChange={setAtomic} />
          <Toggle label="Crash after the first line" checked={crash} onChange={setCrash} />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setB(payBook(b, fee, crash, atomic))} disabled={full || balance(b.lines, "Asha") < 10000}>
              Pay ₹100
            </Button>
            <Button variant="secondary" onClick={() => setB(refundBook(b, crash, atomic))} disabled={full || refundable(b.lines) === null}>
              Refund the latest
            </Button>
            <Button variant="ghost" onClick={() => setB(BOOK0)} disabled={b === BOOK0}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="max-h-64 overflow-y-auto rounded-xl border border-zinc-200">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-zinc-500">
            <tr>
              <th className="px-3 py-1.5 text-left font-medium">Entry</th>
              <th className="px-3 py-1.5 text-left font-medium">Who</th>
              <th className="px-3 py-1.5 text-right font-medium">Change (₹)</th>
            </tr>
          </thead>
          <tbody>
            {b.lines.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-2 text-zinc-500">
                  no lines yet
                </td>
              </tr>
            )}
            {b.lines.map((l) => (
              <tr key={l.id} className="border-t border-zinc-100">
                <td className="px-3 py-1">
                  {l.kind} {l.pay}
                </td>
                <td className="px-3 py-1">{l.who}</td>
                <td className="px-3 py-1 text-right font-mono">{signed(l.paise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Readouts cols={4}>
        {WHOS.map((w) => (
          <Readout key={w} label={`${w} has`} value={rupees(balance(b.lines, w))} />
        ))}
        <Readout label="Sum of lines" value={rupees(sum)} color={sum === 0 ? C.green : C.red} sub={sum === 0 ? "balanced" : "NOT balanced"} />
      </Readouts>
      <Narration>
        {b.note}
        {sum !== 0 && ` The book cannot explain ${rupees(Math.abs(sum))}.`}
      </Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure C: the life of a payment
// ------------------------------------------------------------------

type PState = "created" | "pending" | "paid" | "failed" | "refunded";
type PEvent = "send" | "yes" | "no" | "timeout" | "ask" | "refund";
type Life = { state: PState; waiting: boolean; note: string };

const LIFE0: Life = { state: "created", waiting: false, note: "The payment is saved with its key. Nothing is sent yet." };

const EVENTS: { id: PEvent; label: string }[] = [
  { id: "send", label: "Send to the PSP" },
  { id: "yes", label: "PSP says yes" },
  { id: "no", label: "PSP says no" },
  { id: "timeout", label: "No answer" },
  { id: "ask", label: "Ask again, same key" },
  { id: "refund", label: "Refund" },
];

function allowed(l: Life, e: PEvent): boolean {
  if (e === "send") return l.state === "created";
  if (e === "yes" || e === "no" || e === "timeout") return l.state === "pending" && l.waiting;
  if (e === "ask") return l.state === "pending" && !l.waiting;
  return l.state === "paid";
}

// Expected: send, timeout, ask, yes → paid. After timeout the state is still pending.
function move(l: Life, e: PEvent): Life {
  if (!allowed(l, e)) return l;
  if (e === "send") return { state: "pending", waiting: true, note: "Saved as pending first, then sent. Now you wait." };
  if (e === "yes") return { state: "paid", waiting: false, note: "A clear yes. Write the ledger lines and mark it paid." };
  if (e === "no") return { state: "failed", waiting: false, note: "A clear no. No money moved, so there are no ledger lines." };
  if (e === "timeout") return { state: "pending", waiting: false, note: "Time ran out. This is not a no. The state stays pending." };
  if (e === "ask") return { state: "pending", waiting: true, note: "You ask about the same key, so this cannot make a second charge. Now you wait." };
  return { state: "refunded", waiting: false, note: "New ledger lines give the money back. (A real refund can also be pending for a while.)" };
}

const VIEW: Record<PState, { sees: string; again: string }> = {
  created: { sees: "The Pay button", again: "yes, nothing sent" },
  pending: { sees: "“Checking. Do not pay again.”", again: "no, result unknown" },
  paid: { sees: "“Paid ₹100”", again: "no, already paid" },
  failed: { sees: "“Failed. Try again.”", again: "yes, with a new key" },
  refunded: { sees: "“₹100 returned”", again: "yes, as a new payment" },
};

const PLACES: { id: PState; x: number; y: number }[] = [
  { id: "created", x: 170, y: 26 },
  { id: "pending", x: 170, y: 96 },
  { id: "paid", x: 80, y: 172 },
  { id: "failed", x: 260, y: 172 },
  { id: "refunded", x: 80, y: 244 },
];

export function PaymentLife() {
  const [l, setL] = useState<Life>(LIFE0);
  return (
    <Figure
      title="The life of a payment"
      caption="Press events in order. Grey buttons are moves that the current state does not allow."
      controls={
        <div className="flex flex-wrap gap-2">
          {EVENTS.map((e) => (
            <Button key={e.id} size="sm" onClick={() => setL(move(l, e.id))} disabled={!allowed(l, e.id)}>
              {e.label}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setL(LIFE0)} disabled={l === LIFE0}>
            Start over
          </Button>
        </div>
      }
    >
      <svg viewBox="0 0 340 270" className="mx-auto block h-auto w-full max-w-sm" role="img" aria-label={`States of a payment. The current state is ${l.state}.`}>
        <path d="M170 44V76M165 70L170 77L175 70M140 114L96 152M98 144L95 153L104 153M200 114L244 152M236 153L245 153L242 144M80 190V224M75 218L80 225L85 218" fill="none" stroke="#71717a" strokeWidth={1.5} />
        {PLACES.map((p) => {
          const on = p.id === l.state;
          return (
            <g key={p.id}>
              <rect x={p.x - 55} y={p.y - 18} width={110} height={36} rx={9} fill={on ? "#eef2ff" : "#fff"} stroke={on ? "#4f46e5" : "#d4d4d8"} strokeWidth={on ? 2.5 : 1.25} />
              <text x={p.x} y={p.y + (on ? 0 : 4)} textAnchor="middle" fontSize={13} fontWeight={600} fill="#18181b">
                {p.id}
              </text>
              {on && (
                <text x={p.x} y={p.y + 13} textAnchor="middle" fontSize={10} fill="#4338ca">
                  ● now
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <Readouts cols={2}>
        <Readout label="Buyer sees" value={VIEW[l.state].sees} />
        <Readout label="Safe to pay again?" value={VIEW[l.state].again} />
      </Readouts>
      <Narration>{l.note}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure D: the evening check
// ------------------------------------------------------------------

type Row = { no: number; amount: number };
type Kind = "noBank" | "noOurs" | "amount";
type Day = { ours: Row[]; bank: Row[]; diffs: Record<number, Kind> };

const AMOUNTS = [30, 50, 60, 80, 100, 120, 200, 250];
const FIRST_SEED = 7;

// Expected for any seed: 7 payments, 6 lines in each list, 3 differences (one of each kind).
function makeDay(seed: number): Day {
  const rng = mulberry32(seed);
  const amounts = shuffle(rng, AMOUNTS).slice(0, 7);
  const all: Row[] = amounts.map((amount, i) => ({ no: i + 1, amount }));
  const [a, b, c] = shuffle(rng, all.map((r) => r.no));
  const ours = all.filter((r) => r.no !== b);
  const bank = shuffle(
    rng,
    all.filter((r) => r.no !== a).map((r) => (r.no === c ? { no: r.no, amount: r.amount - 10 } : r)),
  );
  return { ours, bank, diffs: { [a]: "noBank", [b]: "noOurs", [c]: "amount" } };
}

const ADVICE: Record<Kind, string> = {
  noBank: "in our book, not at the bank. It may settle later. Ask the PSP for its status; do not charge again.",
  noOurs: "at the bank, not in our book. Find out what it was, then add the missing lines. Do not charge again.",
  amount: "the two amounts differ. Find the reason (a fee, a part refund, a bug) and fix with new lines.",
};

const sumRows = (rows: Row[]) => rows.reduce((a, r) => a + r.amount, 0);

function List({ title, rows, marked, onTap }: { title: string; rows: Row[]; marked: number[]; onTap: (no: number) => void }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-[13px] font-semibold text-zinc-700">{title}</div>
      <div className="space-y-1.5">
        {rows.map((r) => {
          const on = marked.includes(r.no);
          return (
            <button
              key={r.no}
              type="button"
              aria-pressed={on}
              onClick={() => onTap(r.no)}
              className={`flex w-full items-center justify-between gap-1 rounded-lg border px-2 py-2 text-[13px] ${on ? "border-indigo-600 bg-indigo-50 font-semibold" : "border-zinc-200 bg-white"}`}
            >
              <span>
                {on ? "✓ " : ""}no. {r.no}
              </span>
              <span className="font-mono">₹{r.amount}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 text-[13px] text-zinc-600">Total ₹{sumRows(rows)}</div>
    </div>
  );
}

export function EveningCheck() {
  const [seed, setSeed] = useState(FIRST_SEED);
  const [marked, setMarked] = useState<number[]>([]);
  const [show, setShow] = useState(false);
  const day = makeDay(seed);

  const found = marked.filter((n) => day.diffs[n]);
  const wrong = marked.filter((n) => !day.diffs[n]);
  const listed = (show ? Object.keys(day.diffs).map(Number) : found).slice().sort((x, y) => x - y);
  const tap = (no: number) => setMarked((m) => (m.includes(no) ? m.filter((n) => n !== no) : [...m, no]));

  return (
    <Figure
      title="Evening check"
      caption="Tap every payment number that does not match between the two lists. Tap again to unmark."
      controls={
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            onClick={() => {
              setSeed(newSeed());
              setMarked([]);
              setShow(false);
            }}
          >
            New day
          </Button>
          <Button variant="secondary" onClick={() => setShow(true)} disabled={show}>
            Show answers
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setMarked([]);
              setShow(false);
            }}
            disabled={marked.length === 0 && !show}
          >
            Clear
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <List title="Our book" rows={day.ours} marked={marked} onTap={tap} />
        <List title="Bank list" rows={day.bank} marked={marked} onTap={tap} />
      </div>
      <Readouts cols={2}>
        <Readout label="Differences found" value={`${found.length} of 3`} />
        <Readout label="Wrong marks" value={wrong.length} />
      </Readouts>
      <Narration>
        {listed.length === 0 && wrong.length === 0 && "Look for a number that is on one side only, or has two different amounts."}
        {listed.map((n) => (
          <span key={n} className="block">
            <strong>No. {n}:</strong> {ADVICE[day.diffs[n]]}
          </span>
        ))}
        {wrong.length > 0 && <span className="block">These match, so unmark them: {wrong.map((n) => `no. ${n}`).join(", ")}.</span>}
        {found.length === 3 && wrong.length === 0 && <span className="block">All three found.</span>}
      </Narration>
    </Figure>
  );
}
