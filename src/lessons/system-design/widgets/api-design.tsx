"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Toggle } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { usePhone } from "@/components/viz/use-phone";
import { C } from "@/components/viz/colors";
import { ArchCanvas, type ArchEdge, type ArchNode, type Packet } from "./_shared-b";

// ------------------------------------------------------------------
// Figure 1: build a request
// ------------------------------------------------------------------

type Action = "list" | "one" | "create" | "note" | "replace" | "delete";

const ACTIONS: { value: Action; label: string }[] = [
  { value: "list", label: "See all orders" },
  { value: "one", label: "See order 7" },
  { value: "create", label: "Create an order" },
  { value: "note", label: "Change its note" },
  { value: "replace", label: "Replace order 7" },
  { value: "delete", label: "Delete order 7" },
];

type Reply = { status: string; effect: string; orders: number[] };

/** One request against the list of order numbers. For example delete on [7, 8] gives 204 and [8]; sent again, 404 and [8]. */
function handle(action: Action, orders: number[]): Reply {
  const has7 = orders.includes(7);
  const missing: Reply = { status: "404 Not Found", effect: "There is no order 7. Nothing changes.", orders };
  if (action === "list") return { status: "200 OK", effect: `You get the list: ${orders.join(", ")}. Nothing changes.`, orders };
  if (action === "create") {
    const id = Math.max(...orders) + 1;
    return { status: "201 Created", effect: `A new order, number ${id}, is made.`, orders: [...orders, id] };
  }
  if (!has7) return missing;
  if (action === "one") return { status: "200 OK", effect: "You get order 7. Nothing changes.", orders };
  if (action === "note") return { status: "200 OK", effect: "The note of order 7 is now “less sugar”.", orders };
  if (action === "replace") return { status: "200 OK", effect: "Order 7 is now exactly what you sent: one coffee, no note.", orders };
  return { status: "204 No Content", effect: "Order 7 is gone. The answer has no body.", orders: orders.filter((n) => n !== 7) };
}

const SHAPE: Record<Action, { method: string; path: string; body: string; safe: string; idem: string; why: string }> = {
  list: { method: "GET", path: "/orders", body: "", safe: "yes", idem: "yes", why: "GET only reads." },
  one: { method: "GET", path: "/orders/7", body: "", safe: "yes", idem: "yes", why: "GET only reads." },
  create: { method: "POST", path: "/orders", body: '{"item": "tea"}', safe: "no", idem: "no", why: "Each POST may make one more thing." },
  note: { method: "PATCH", path: "/orders/7", body: '{"note": "less sugar"}', safe: "no", idem: "not promised", why: "Setting a note twice is harmless here. But a PATCH such as “add one cup” is not." },
  replace: { method: "PUT", path: "/orders/7", body: '{"item": "coffee", "note": ""}', safe: "no", idem: "yes", why: "Putting the same thing twice leaves the same thing." },
  delete: { method: "DELETE", path: "/orders/7", body: "", safe: "no", idem: "yes", why: "After one delete or two, order 7 is gone. The answer may differ." },
};

function Tag({ label, value }: { label: string; value: string }) {
  const color = value === "yes" ? C.green : value === "no" ? C.red : C.orange;
  return (
    <span className="rounded-full border bg-white px-3 py-1 text-xs font-semibold text-zinc-800" style={{ borderColor: color }}>
      {value === "yes" ? "✓" : value === "no" ? "✗" : "?"} {label}: {value}
    </span>
  );
}

export function BuildRequest() {
  const [action, setAction] = useState<Action>("create");
  const [exists, setExists] = useState(true);
  const start = exists ? [7, 8] : [8];
  const first = handle(action, start);
  const second = handle(action, first.orders);
  const s = SHAPE[action];

  return (
    <Figure
      title="Build a request"
      caption="Pick what you want to do, and whether order 7 exists. Read what happens the first and the second time."
      controls={
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ACTIONS.map((a) => (
              <Button key={a.value} size="sm" variant={a.value === action ? "primary" : "secondary"} onClick={() => setAction(a.value)}>
                {a.label}
              </Button>
            ))}
          </div>
          <Toggle label="Order 7 exists" checked={exists} onChange={setExists} />
        </div>
      }
    >
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-sm break-words">
        <div>
          <strong>{s.method}</strong> {s.path}
        </div>
        {s.body && <div className="text-zinc-600">{s.body}</div>}
      </div>
      <div className="my-3 flex flex-wrap gap-2">
        <Tag label="safe" value={s.safe} />
        <Tag label="idempotent" value={s.idem} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[first, second].map((r, i) => (
          <div key={i} className="rounded-xl border border-zinc-200 bg-white p-3 text-sm">
            <div className="text-xs font-semibold text-zinc-500">{i === 0 ? "First time" : "Same request again"}</div>
            <div className="font-semibold text-zinc-900">{r.status}</div>
            <div className="text-zinc-700">{r.effect}</div>
            <div className="mt-1 text-xs text-zinc-500">Orders now: {r.orders.join(", ")}</div>
          </div>
        ))}
      </div>
      <Narration>{s.why}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 2: the answer got lost
// ------------------------------------------------------------------

type Loss = "nothing" | "request" | "answer";
type Shop = { sends: number; teas: number; saved: boolean; heard: boolean; lost: Loss; story: string };

const SHOP0: Shop = { sends: 0, teas: 0, saved: false, heard: false, lost: "nothing", story: "No slip sent yet." };
const PRICE = 20;
const MAX_SENDS = 4;

/** One send of Asha's slip. The loss hits only the first try. Key off, answer lost, two sends: 2 teas. Key on: 1 tea. */
function send(s: Shop, hasKey: boolean, firstLoss: Loss): Shop {
  const sends = s.sends + 1;
  const lost: Loss = sends === 1 ? firstLoss : "nothing";
  if (lost === "request") {
    return { ...s, sends, lost, story: `Try ${sends}: the slip was lost on the way. The shop never saw it, and Asha hears nothing.` };
  }
  const replay = hasKey && s.saved;
  const teas = replay ? s.teas : s.teas + 1;
  const did = replay ? "The shop finds key 7, makes no new tea and sends the first answer again." : "The shop makes a tea and writes it down.";
  const end = lost === "answer" ? "The answer is lost, so Asha does not know." : "Asha gets the answer.";
  return { sends, teas, saved: hasKey, heard: s.heard || lost === "nothing", lost, story: `Try ${sends}: ${did} ${end}` };
}

type Hop = { from: string; to: string; color: string; label: string; end: number };
type Anim = { hops: Hop[]; i: number; t: number } | null;

function hopsFor(next: Shop, replay: boolean): Hop[] {
  const ask: Hop = { from: "asha", to: "shop", color: C.blue, label: "7", end: next.lost === "request" ? 0.5 : 1 };
  if (next.lost === "request") return [ask];
  const look: Hop = { from: "shop", to: "book", color: replay ? C.violet : C.orange, label: "7", end: 1 };
  const back: Hop = { from: "book", to: "shop", color: C.green, label: "ok", end: 1 };
  const answer: Hop = { from: "shop", to: "asha", color: C.green, label: "ok", end: next.lost === "answer" ? 0.5 : 1 };
  return [ask, look, back, answer];
}

function stepAnim(a: Anim, dt: number): Anim {
  if (!a) return a;
  const t = a.t + dt / 0.5;
  if (t < a.hops[a.i].end) return { ...a, t };
  return a.i + 1 < a.hops.length ? { ...a, i: a.i + 1, t: 0 } : null;
}

export function LostAnswer() {
  const phone = usePhone();
  const [hasKey, setHasKey] = useState(false);
  const [loss, setLoss] = useState<Loss>("answer");
  const [shop, setShop] = useState<Shop>(SHOP0);
  const [anim, setAnim] = useState<Anim>(null);

  useAnimationFrame(anim !== null, (dt) => setAnim((a) => stepAnim(a, dt)));

  const reset = () => {
    setShop(SHOP0);
    setAnim(null);
  };
  const press = () => {
    const next = send(shop, hasKey, loss);
    setShop(next);
    setAnim({ hops: hopsFor(next, hasKey && shop.saved), i: 0, t: 0 });
  };

  const nodes: ArchNode[] = [
    { id: "asha", x: phone ? 170 : 70, y: phone ? 40 : 60, label: "Asha", sub: shop.heard ? "has answer" : "no answer", kind: "client", color: C.blue },
    { id: "shop", x: phone ? 170 : 260, y: phone ? 140 : 60, label: "Shop", sub: "server", kind: "service", color: C.green },
    { id: "book", x: phone ? 170 : 450, y: phone ? 245 : 60, h: 54, label: "Database", sub: shop.saved ? "key 7 saved" : "no key saved", kind: "db", color: C.orange },
  ];
  const edges: ArchEdge[] = [
    { from: "asha", to: "shop", both: true, tone: shop.lost !== "nothing" && anim === null ? "cut" : "normal" },
    { from: "shop", to: "book", both: true },
  ];
  const hop = anim ? anim.hops[anim.i] : null;
  const packets: Packet[] = anim && hop ? [{ id: "slip", from: hop.from, to: hop.to, t: Math.min(anim.t, hop.end), color: hop.color, label: hop.label, r: 9 }] : [];

  return (
    <Figure
      title="The answer got lost"
      caption="Choose what gets lost on the first try, then send the slip, and send it again. Count the teas."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Lost on the first try"
            value={loss}
            onChange={(v) => {
              setLoss(v as Loss);
              reset();
            }}
            options={[
              { value: "nothing", label: "Nothing" },
              { value: "request", label: "The slip" },
              { value: "answer", label: "The answer" },
            ]}
          />
          <Toggle
            label="The slip has a key (number 7)"
            checked={hasKey}
            onChange={(v) => {
              setHasKey(v);
              reset();
            }}
          />
          <ControlGrid cols={2}>
            <Button onClick={press} disabled={shop.sends >= MAX_SENDS}>
              {shop.sends === 0 ? "Send the slip" : "Send it again"}
            </Button>
            <Button variant="secondary" onClick={reset} disabled={shop.sends === 0}>
              Reset
            </Button>
          </ControlGrid>
        </div>
      }
    >
      <ArchCanvas width={phone ? 340 : 520} height={phone ? 285 : 120} nodes={nodes} edges={edges} packets={packets} ariaLabel="Asha sends an order slip to the shop, which writes it in a database and answers." />
      <Readouts cols={3}>
        <Readout label="Slips sent" value={String(shop.sends)} />
        <Readout label="Teas made" value={String(shop.teas)} color={shop.teas > 1 ? C.red : C.ink} />
        <Readout label="Money taken" value={`₹${shop.teas * PRICE}`} />
      </Readouts>
      <Narration>{shop.story}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 3: two ways to turn the page
// ------------------------------------------------------------------

type Board = { notes: number[]; nextId: number; skip: number[][]; after: number[][] };

const SIZE = 3;
const BOARD0: Board = { notes: [10, 9, 8, 7, 6, 5, 4], nextId: 11, skip: [[10, 9, 8]], after: [[10, 9, 8]] };

/** Offset way: skip 3 notes for every page already read. After a new note 11, page 2 is 8 7 6. */
function skipPage(b: Board): number[] {
  return b.notes.slice(b.skip.length * SIZE, b.skip.length * SIZE + SIZE);
}

/** Cursor way: notes older than the last one read. After a new note 11, page 2 is 7 6 5. */
function cursorPage(b: Board): number[] {
  const last = b.after[b.after.length - 1];
  const cursor = last[last.length - 1];
  return b.notes.filter((n) => n < cursor).slice(0, SIZE);
}

function nextPage(b: Board): Board {
  const s = skipPage(b);
  const c = cursorPage(b);
  return { ...b, skip: s.length ? [...b.skip, s] : b.skip, after: c.length ? [...b.after, c] : b.after };
}

/** Notes still on the board that lie inside the range read so far, but were never shown. */
function missed(b: Board, pages: number[][]): number[] {
  const seen = pages.flat();
  const top = Math.max(...seen);
  const bottom = Math.min(...seen);
  return b.notes.filter((n) => n < top && n > bottom && !seen.includes(n));
}

function PageList({ board, pages, title }: { board: Board; pages: number[][]; title: string }) {
  const flat = pages.flat();
  const gone = missed(board, pages);
  const twice = flat.filter((n, i) => flat.indexOf(n) !== i);
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3">
      <div className="mb-2 text-sm font-semibold text-zinc-900">{title}</div>
      {pages.map((page, p) => (
        <div key={p} className="mb-1 flex flex-wrap items-center gap-1 text-sm">
          <span className="w-14 text-xs text-zinc-500">Page {p + 1}</span>
          {page.map((n, i) => {
            const again = flat.indexOf(n) < pages.slice(0, p).flat().length + i;
            return (
              <span key={n} className="rounded-md border px-2 py-0.5 font-mono" style={{ borderColor: again ? C.red : "#d4d4d8", color: again ? C.red : C.ink }}>
                {n}
                {again ? " again" : ""}
              </span>
            );
          })}
        </div>
      ))}
      <div className="mt-2 text-xs font-semibold" style={{ color: twice.length || gone.length ? C.red : C.green }}>
        {twice.length || gone.length ? `✗ Shown twice: ${twice.join(", ") || "none"}. Missed: ${gone.join(", ") || "none"}.` : "✓ Nothing shown twice, nothing missed."}
      </div>
    </div>
  );
}

export function TurnThePage() {
  const [board, setBoard] = useState<Board>(BOARD0);
  const more = skipPage(board).length > 0 || cursorPage(board).length > 0;

  return (
    <Figure
      title="Two ways to turn the page"
      caption="Add or delete a note, then ask for the next page. Compare the two readers."
      controls={
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Button size="sm" onClick={() => setBoard(nextPage(board))} disabled={!more}>
            Next page
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setBoard({ ...board, notes: [board.nextId, ...board.notes], nextId: board.nextId + 1 })} disabled={board.notes.length >= 12}>
            A new note arrives
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setBoard({ ...board, notes: board.notes.filter((_, i) => i !== 1) })} disabled={board.notes.length <= 2}>
            Delete 2nd newest
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setBoard(BOARD0)} disabled={board === BOARD0}>
            Reset
          </Button>
        </div>
      }
    >
      <div className="mb-3 text-sm">
        <div className="mb-1 text-xs font-semibold text-zinc-500">The notice board now, newest first</div>
        <div className="flex flex-wrap gap-1">
          {board.notes.map((n) => (
            <span key={n} className="rounded-md border border-zinc-300 bg-zinc-50 px-2 py-0.5 font-mono">
              {n}
            </span>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <PageList board={board} pages={board.skip} title="Offset: “skip the pages I read”" />
        <PageList board={board} pages={board.after} title="Cursor: “older than the last one I saw”" />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure 4: will the old app break?
// ------------------------------------------------------------------

type Change = "add" | "rename" | "remove" | "type" | "required" | "optional";

const CHANGES: { value: Change; label: string }[] = [
  { value: "add", label: "Add a field to the answer" },
  { value: "rename", label: "Rename price to cost" },
  { value: "remove", label: "Remove price" },
  { value: "type", label: "Send price as text" },
  { value: "required", label: "Require a table number" },
  { value: "optional", label: "Accept an optional sugar field" },
];

type Answer = Record<string, string | number>;

function answerFor(change: Change): Answer {
  if (change === "add") return { id: 7, item: "tea", price: 20, size: "small" };
  if (change === "rename") return { id: 7, item: "tea", cost: 20 };
  if (change === "remove") return { id: 7, item: "tea" };
  if (change === "type") return { id: 7, item: "tea", price: "₹20" };
  return { id: 7, item: "tea", price: 20 };
}

/** The old app sends only {"item": "tea"} and shows the price of 2 cups. It works for add and optional only. */
function oldApp(change: Change, newVersionOnly: boolean): { works: boolean; screen: string; answer: Answer; why: string } {
  const live: Change = newVersionOnly ? "optional" : change;
  if (live === "required") {
    return { works: false, screen: "Order failed", answer: { error: "missing_table" }, why: "The old app cannot send a field it has never heard of, so the server answers 400." };
  }
  const answer = answerFor(live);
  const price = answer.price;
  const works = typeof price === "number";
  const screen = typeof price === "number" ? `2 cups: ₹${2 * price}` : "Total: cannot work it out";
  let why = "Everything the old app reads and sends is as before.";
  if (!works) why = change === "type" ? "The app expects a number to multiply and got text." : "The app looks for a field called price and it is not there.";
  else if (newVersionOnly) why = "The old app still calls /v1, which has not changed. Only /v2 has the change.";
  else if (change === "add") why = "This app skips fields it does not know.";
  else if (change === "optional") why = "The old app leaves the new field out, and the server accepts that.";
  return { works, screen, answer, why };
}

export function OldApp() {
  const [change, setChange] = useState<Change>("rename");
  const [v2, setV2] = useState(false);
  const r = oldApp(change, v2);

  return (
    <Figure
      title="Will the old app break?"
      caption="Pick a change to the API. An app that was installed last year and never updated makes the same call."
      controls={
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {CHANGES.map((c) => (
              <Button key={c.value} size="sm" variant={c.value === change ? "primary" : "secondary"} onClick={() => setChange(c.value)}>
                {c.label}
              </Button>
            ))}
          </div>
          <Toggle label="Put the change only in /v2 and keep /v1" checked={v2} onChange={setV2} />
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <div className="text-xs font-semibold text-zinc-500">The server answers the old app</div>
          <div className="font-mono text-sm break-all">{JSON.stringify(r.answer)}</div>
        </div>
        <div className="rounded-xl border-2 bg-white p-3" style={{ borderColor: r.works ? C.green : C.red }}>
          <div className="text-xs font-semibold text-zinc-500">The old app&apos;s screen</div>
          <div className="text-base font-semibold text-zinc-900">{r.screen}</div>
          <div className="text-sm font-semibold" style={{ color: r.works ? C.green : C.red }}>
            {r.works ? "✓ Works" : "✗ Breaks"}
          </div>
        </div>
      </div>
      <Narration>{r.why}</Narration>
    </Figure>
  );
}
