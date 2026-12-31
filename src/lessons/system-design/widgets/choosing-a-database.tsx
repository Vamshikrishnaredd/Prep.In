"use client";

import { useState, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";

// ------------------------------------------------------------------
// The school shop: one set of data for figure A
// ------------------------------------------------------------------

type Who = "Asha" | "Ben";
type Job = "show" | "move" | "teas" | "phone";

const PEOPLE: { name: Who; address: string }[] = [
  { name: "Asha", address: "12 Lake Road" },
  { name: "Ben", address: "5 Hill Street" },
];
const ORDERS: { no: number; name: Who }[] = [
  { no: 101, name: "Asha" },
  { no: 102, name: "Ben" },
  { no: 103, name: "Asha" },
  { no: 104, name: "Asha" },
];
const ITEMS: { no: number; thing: "tea" | "cake"; qty: number }[] = [
  { no: 101, thing: "tea", qty: 2 },
  { no: 101, thing: "cake", qty: 1 },
  { no: 102, thing: "tea", qty: 1 },
  { no: 103, thing: "tea", qty: 3 },
  { no: 104, thing: "cake", qty: 2 },
];

const NEW_ADDRESS = "9 Park Lane";
const PHONE = "90000 12345";

type Touch = {
  people: Who[];
  orders: number[];
  items: number[]; // positions in ITEMS
  folders: number[]; // order numbers
  linesA: number;
  listsA: number;
  writes: boolean;
};

// Pure. Expected: move Asha -> 1 line in 1 list, 3 folders. teas -> 5 lines in 1 list, 4 folders.
// show order 101 -> 4 lines in 3 lists, 1 folder. phone Ben -> 1 line, 1 folder.
function touched(job: Job, who: Who): Touch {
  let people: Who[] = [];
  let orders: number[] = [];
  let items: number[] = [];
  let folders: number[] = [];
  if (job === "show") {
    orders = [101];
    people = ORDERS.filter((o) => o.no === 101).map((o) => o.name);
    items = ITEMS.map((it, i) => (it.no === 101 ? i : -1)).filter((i) => i >= 0);
    folders = [101];
  } else if (job === "teas") {
    items = ITEMS.map((_, i) => i);
    folders = ORDERS.map((o) => o.no);
  } else {
    people = [who];
    folders = ORDERS.filter((o) => o.name === who).map((o) => o.no);
  }
  const listsA = [people, orders, items].filter((l) => l.length > 0).length;
  return { people, orders, items, folders, linesA: people.length + orders.length + items.length, listsA, writes: job === "move" || job === "phone" };
}

function teasSold(): number {
  return ITEMS.filter((it) => it.thing === "tea").reduce((s, it) => s + it.qty, 0);
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

function Line({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <div className={`rounded px-1.5 py-0.5 ${on ? "bg-amber-100 font-semibold text-zinc-900 ring-1 ring-amber-400" : "text-zinc-600"}`}>
      {on ? "▸ " : ""}
      {children}
    </div>
  );
}

function ListBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-2">
      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{title}</div>
      <div className="space-y-0.5 text-[12px]">{children}</div>
    </div>
  );
}

export function TwoWaysShop() {
  const [job, setJob] = useState<Job>("show");
  const [who, setWho] = useState<Who>("Asha");
  const t = touched(job, who);
  const forPerson = job === "move" || job === "phone";

  const addressOf = (name: Who) => (job === "move" && name === who ? NEW_ADDRESS : PEOPLE.find((p) => p.name === name)!.address);
  const phoneOf = (name: Who) => (job === "phone" && name === who ? `, phone ${PHONE}` : "");

  const says: Record<Job, string> = {
    show: `To show order 101, way A reads ${plural(t.linesA, "line")} from ${plural(t.listsA, "list")} and puts them together. Way B opens ${plural(t.folders.length, "folder")}.`,
    move: `${who} moves to ${NEW_ADDRESS}. Way A changes ${plural(t.linesA, "line")}. Way B must change ${plural(t.folders.length, "folder")}.${t.folders.length > 1 ? " Miss one and two addresses disagree." : ""}`,
    teas: `${teasSold()} teas were sold. Way A reads one list of ${plural(t.linesA, "line")}. Way B opens ${plural(t.folders.length, "folder")}.`,
    phone: `${who}’s new phone number goes into ${plural(t.linesA, "line")} in way A, and into ${plural(t.folders.length, "folder")} in way B.`,
  };

  const jobs: { value: Job; label: string }[] = [
    { value: "show", label: "Show order 101" },
    { value: "move", label: "Someone moves" },
    { value: "teas", label: "Count the teas" },
    { value: "phone", label: "Add a phone number" },
  ];

  return (
    <Figure
      title="One shop, stored two ways"
      caption="Pick a job. Marked lines (▸) are the ones each way has to read or change."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {jobs.map((j) => (
              <Button key={j.value} variant={job === j.value ? "primary" : "secondary"} onClick={() => setJob(j.value)}>
                {j.label}
              </Button>
            ))}
          </div>
          {forPerson && (
            <Segmented
              label="Which customer?"
              value={who}
              onChange={setWho}
              options={[
                { value: "Asha", label: "Asha" },
                { value: "Ben", label: "Ben" },
              ]}
            />
          )}
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="text-[13px] font-semibold" style={{ color: C.blue }}>
            Way A: three lists
          </div>
          <ListBox title="people">
            {PEOPLE.map((p) => (
              <Line key={p.name} on={t.people.includes(p.name)}>
                {p.name}, {addressOf(p.name)}
                {phoneOf(p.name)}
              </Line>
            ))}
          </ListBox>
          <ListBox title="orders">
            {ORDERS.map((o) => (
              <Line key={o.no} on={t.orders.includes(o.no)}>
                {o.no}, {o.name}
              </Line>
            ))}
          </ListBox>
          <ListBox title="items">
            {ITEMS.map((it, i) => (
              <Line key={i} on={t.items.includes(i)}>
                {it.no}, {it.thing}, {it.qty}
              </Line>
            ))}
          </ListBox>
        </div>
        <div className="space-y-2">
          <div className="text-[13px] font-semibold" style={{ color: C.violet }}>
            Way B: one folder per order
          </div>
          {ORDERS.map((o) => {
            const on = t.folders.includes(o.no);
            return (
              <ListBox key={o.no} title={`folder ${o.no}`}>
                <Line on={on}>
                  {o.name}, {addressOf(o.name)}
                  {phoneOf(o.name)}
                </Line>
                <div className="px-1.5 text-zinc-600">
                  {ITEMS.filter((it) => it.no === o.no)
                    .map((it) => `${it.qty} ${it.thing}`)
                    .join(", ")}
                </div>
              </ListBox>
            );
          })}
        </div>
      </div>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label={t.writes ? "Way A lines changed" : "Way A lines read"} value={String(t.linesA)} color={C.blue} sub={`in ${plural(t.listsA, "list")}`} />
          <Readout label={t.writes ? "Way B folders changed" : "Way B folders opened"} value={String(t.folders.length)} color={C.violet} sub="out of 4 folders" />
        </Readouts>
      </div>
      <div className="mt-3">
        <Narration>{says[job]}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure B: power cut in the middle of a money transfer
// ------------------------------------------------------------------

type Cut = "none" | "before" | "between" | "after";

type State = {
  title: string;
  asha: number; // what other readers see
  ben: number;
  pending: { asha: number; ben: number } | null; // unfinished changes inside a transaction
  text: string;
  cut: boolean;
};

const START = { asha: 80, ben: 20 };
const AMOUNT = 50;

// Pure. Expected: no transaction + cut "between" ends at 30 / 20 (total 50).
// transaction + cut "between" ends at 80 / 20. No cut: 30 / 70 either way.
function timeline(tx: boolean, cut: Cut): State[] {
  let saved = { ...START };
  let draft = { ...START };
  const out: State[] = [];
  const push = (title: string, text: string, isCut = false) =>
    out.push({ title, text, cut: isCut, asha: saved.asha, ben: saved.ben, pending: tx && (draft.asha !== saved.asha || draft.ben !== saved.ben) ? { ...draft } : null });
  const crash = () => {
    push("Power cut", tx ? "The power goes off. The transaction has not finished." : "The power goes off. Each write that was done on its own stays done.", true);
    draft = { ...saved };
    push(
      "Restart",
      saved.asha + saved.ben === START.asha + START.ben
        ? saved.asha === START.asha
          ? "The database starts again. Nothing changed, so you can try the transfer again."
          : "The database starts again. Both writes had been saved, so the transfer is complete."
        : `The database starts again. Asha paid ₹${AMOUNT}, but Ben never got it.`,
    );
  };

  push("Start", `Asha has ₹${START.asha} and Ben has ₹${START.ben}. You want to move ₹${AMOUNT} from Asha to Ben.${tx ? " First the database is told: begin a transaction." : ""}`);
  if (cut === "before") {
    crash();
    return out;
  }
  draft.asha -= AMOUNT;
  if (!tx) saved.asha = draft.asha;
  push("Write 1", tx ? `Take ₹${AMOUNT} from Asha. It is noted, but not final yet.` : `Take ₹${AMOUNT} from Asha. It is saved at once.`);
  if (cut === "between") {
    crash();
    return out;
  }
  draft.ben += AMOUNT;
  if (!tx) saved.ben = draft.ben;
  push("Write 2", tx ? `Give ₹${AMOUNT} to Ben. Still not final.` : `Give ₹${AMOUNT} to Ben. It is saved at once.`);
  if (cut === "after") {
    crash();
    return out;
  }
  if (tx) {
    saved = { ...draft };
    push("Commit", "Commit means “finish”: both changes become final together.");
  } else {
    push("Done", "Both writes were saved. This time nothing went wrong.");
  }
  return out;
}

function Person({ name, value, pending }: { name: string; value: number; pending: number | null }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3 text-center">
      <div className="text-[13px] font-medium text-zinc-500">{name}</div>
      <div className="font-mono text-2xl font-semibold text-zinc-900">₹{value}</div>
      <div className="min-h-[1.25rem] text-[12px] text-amber-700">{pending !== null && pending !== value ? `not final: ₹${pending}` : ""}</div>
    </div>
  );
}

export function PowerCut() {
  const [tx, setTx] = useState(false);
  const [cut, setCut] = useState<Cut>("between");
  const states = timeline(tx, cut);
  const st = useStepper(states.length);
  const s = states[Math.min(st.i, states.length - 1)];
  const total = s.asha + s.ben;
  const ok = total === START.asha + START.ben;
  const cuts: { value: Cut; label: string }[] = [
    { value: "none", label: "No power cut" },
    { value: "before", label: "Before write 1" },
    { value: "between", label: "Between the writes" },
    { value: "after", label: tx ? "Before commit" : "After write 2" },
  ];

  return (
    <Figure
      title="Power cut in the middle"
      caption="Choose when the power fails, step through, then switch the transaction on and try again."
      controls={
        <div className="space-y-3">
          <Toggle
            label="Wrap both writes in a transaction"
            checked={tx}
            onChange={(v) => {
              setTx(v);
              st.reset();
            }}
          />
          <div className="flex flex-wrap gap-2">
            {cuts.map((c) => (
              <Button
                key={c.value}
                size="sm"
                variant={cut === c.value ? "primary" : "secondary"}
                onClick={() => {
                  setCut(c.value);
                  st.reset();
                }}
              >
                {c.label}
              </Button>
            ))}
          </div>
          <StepControls stepper={st} label={`Step ${st.i + 1} of ${states.length}: ${s.title}`} />
        </div>
      }
    >
      <div className={`grid grid-cols-2 gap-3 rounded-xl p-2 ${s.cut ? "bg-zinc-200" : "bg-zinc-50"}`}>
        <Person name="Asha" value={s.asha} pending={s.pending ? s.pending.asha : null} />
        <Person name="Ben" value={s.ben} pending={s.pending ? s.pending.ben : null} />
      </div>
      <div className="mt-3">
        <Readouts cols={2}>
          <Readout label="Total that others see" value={`₹${total}`} color={ok ? C.green : C.red} sub={ok ? "correct: no money lost" : `wrong: ₹${START.asha + START.ben - total} is missing right now`} />
          <Readout label="Transaction" value={tx ? "on" : "off"} color={C.violet} sub={tx ? "all or nothing" : "each write on its own"} />
        </Readouts>
      </div>
      <div className="mt-3">
        <Narration>
          <strong>{s.title}.</strong> {s.text}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure C: which family fits?
// ------------------------------------------------------------------

type Family = "relational" | "keyvalue" | "document" | "graph" | "timeseries" | "search" | "column";

type Case = {
  id: string;
  ask: string;
  fits: Family;
  head: string[];
  rows: string[][];
  why: string;
  others: string;
};

const FAMILY_NAME: Record<Family, string> = {
  relational: "Relational (SQL)",
  keyvalue: "Key-value",
  document: "Document",
  graph: "Graph",
  timeseries: "Time series",
  search: "Search index",
  column: "Column store",
};

const READINGS_PER_MINUTE = 1_000_000;

const CASES: Case[] = [
  {
    id: "basket",
    ask: "A shopping basket, by user id",
    fits: "keyvalue",
    head: ["key", "value"],
    rows: [["basket:u42", "tea ×2, cake ×1"], ["basket:u43", "tea ×1"]],
    why: "You always know the key, and you want the whole basket. One look-up does it.",
    others: "A relational table works too. You would use little of what it offers here.",
  },
  {
    id: "money",
    ask: "Money transfers",
    fits: "relational",
    head: ["account", "balance"],
    rows: [["Asha", "₹80"], ["Ben", "₹20"]],
    why: "Two rows must change together, and a rule can forbid a balance below 0.",
    others: "A store that only guarantees one record at a time would leave that to your code.",
  },
  {
    id: "friends",
    ask: "Friends of friends",
    fits: "graph",
    head: ["from", "link", "to"],
    rows: [["Asha", "friend", "Ben"], ["Ben", "friend", "Chen"]],
    why: "The question walks from link to link: Asha, then Ben, then Chen.",
    others: "Relational can do it with a join for each step. That gets heavier as the walk gets longer.",
  },
  {
    id: "sensors",
    ask: "A million sensor readings a minute",
    fits: "timeseries",
    head: ["sensor, time", "value"],
    rows: [["7, 10:00:00", "21.5"], ["7, 10:00:01", "21.6"]],
    why: `That is about ${Math.round(READINGS_PER_MINUTE / 60).toLocaleString("en-US")} new rows a second, added in time order and read by time range. A wide-column store is another good fit.`,
    others: "One ordinary relational table would need careful work to take this load and drop old data.",
  },
  {
    id: "catalogue",
    ask: "Product pages with different fields",
    fits: "document",
    head: ["id", "document"],
    rows: [["p1", "{shirt, size: M}"], ["p2", "{laptop, ram: 16}"]],
    why: "Each product has its own fields, and one page needs one whole record.",
    others: "Relational works with a JSON column (a column holding free-form fields). One fixed column per field would be mostly empty.",
  },
  {
    id: "words",
    ask: "Search for words in articles",
    fits: "search",
    head: ["word", "articles"],
    rows: [["tea", "2, 5"], ["cake", "5"]],
    why: "The index goes from each word to the articles that have it, and can rank them.",
    others: "A plain LIKE '%tea%' usually reads every row. Built-in text search can be enough for a small site.",
  },
  {
    id: "report",
    ask: "The monthly sales report",
    fits: "column",
    head: ["column", "values, stored together"],
    rows: [["amount", "20, 15, 30, …"], ["month", "Jan, Jan, Feb, …"]],
    why: "The report reads two columns of very many rows. It can skip all other columns.",
    others: "The live order database could do it, but a big report may slow down paying customers.",
  },
];

export function FamilyPicker() {
  const [sel, setSel] = useState("basket");
  const c = CASES.find((x) => x.id === sel) ?? CASES[0];
  return (
    <Figure
      title="Which family fits?"
      caption="Pick a real question and look at the shape that answers it. These are usual choices, not the only ones."
      controls={
        <div className="flex flex-wrap gap-2">
          {CASES.map((x) => (
            <Button key={x.id} size="sm" variant={sel === x.id ? "primary" : "secondary"} onClick={() => setSel(x.id)}>
              {x.ask}
            </Button>
          ))}
        </div>
      }
    >
      <div className="text-[13px] font-semibold text-zinc-900">
        Usual fit: <span style={{ color: C.blue }}>{FAMILY_NAME[c.fits]}</span>
      </div>
      <div className="mt-2 overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <table className="w-full text-left text-[12.5px]">
          <thead>
            <tr className="bg-zinc-100 text-zinc-600">
              {c.head.map((h) => (
                <th key={h} className="px-2 py-1 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {c.rows.map((r, i) => (
              <tr key={i} className="border-t border-zinc-100 font-mono">
                {r.map((cell, j) => (
                  <td key={j} className="px-2 py-1">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3">
        <Narration>
          <strong>Why:</strong> {c.why} <strong>And the others?</strong> {c.others}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Figure D: choose for your app
// ------------------------------------------------------------------

type Store = "relational" | "keyvalue" | "document" | "wide";

type Needs = {
  money: boolean;
  joins: boolean;
  differ: boolean;
  keyOnly: boolean;
  writes: number; // thousands of writes per second
};

const HEAVY = 20; // thousand writes a second: a rough line used by this figure only

const STORE_NAME: Record<Store, string> = {
  relational: "Relational",
  keyvalue: "Key-value",
  document: "Document",
  wide: "Wide-column",
};

const STORES: Store[] = ["relational", "keyvalue", "document", "wide"];

type Reason = { points: number; text: string };

// Pure. Expected: nothing on, 1 thousand writes -> relational 3, document 2, key-value 1, wide 1.
// money + joins on -> relational 9, document 2, key-value 0, wide 0.
// keyOnly on, 50 thousand -> key-value 8, wide 7, document 4, relational 2.
function reasons(store: Store, n: Needs): Reason[] {
  const out: Reason[] = [];
  const add = (points: number, text: string) => out.push({ points, text });
  const heavy = n.writes >= HEAVY;
  if (store === "relational") {
    add(3, "a safe place to start");
    if (n.money) add(3, "changing several rows together is its core job");
    if (n.joins) add(3, "joins answer new questions across tables");
    if (heavy) add(-1, "one main copy takes all writes until you split the data");
  } else if (store === "keyvalue") {
    add(1, "very plain to run and to split");
    if (n.money) add(-1, "rules across many keys are limited");
    if (n.joins) add(-1, "no joins: your code puts records together");
    if (n.differ) add(1, "the value can hold anything");
    if (n.keyOnly) add(4, "finding by one key is exactly what it does");
    if (heavy) add(3, "keys spread well over many machines");
  } else if (store === "document") {
    add(2, "one record holds what one page needs");
    if (n.money) add(1, "some offer transactions across documents");
    if (n.joins) add(-1, "joining is possible but not its strength");
    if (n.differ) add(3, "each document can have its own fields");
    if (n.keyOnly) add(1, "finding by id is quick");
    if (heavy) add(1, "many can split data over machines");
  } else {
    add(1, "built to run on many machines");
    if (n.money) add(-1, "not made for many-row transactions");
    if (n.joins) add(-1, "no joins: one table per question");
    if (n.keyOnly) add(2, "fine when you always know the key");
    if (heavy) add(4, "takes a very high stream of writes");
  }
  return out;
}

function score(store: Store, n: Needs): number {
  const sum = reasons(store, n).reduce((s, r) => s + r.points, 0);
  return Math.max(0, Math.min(10, sum));
}

const NEEDS0: Needs = { money: false, joins: false, differ: false, keyOnly: false, writes: 1 };

export function ChooseForYourApp() {
  const [needs, setNeeds] = useState<Needs>(NEEDS0);
  const scores = STORES.map((s) => ({ s, v: score(s, needs) }));
  const best = Math.max(...scores.map((x) => x.v));
  const winners = scores.filter((x) => x.v === best).map((x) => x.s);
  const changed = (Object.keys(NEEDS0) as (keyof Needs)[]).some((k) => needs[k] !== NEEDS0[k]);
  const clash = needs.keyOnly && needs.joins;

  return (
    <Figure
      title="Choose for your app"
      caption="Switch on what your app needs and watch the bars. The points are a rule of thumb made for this lesson, not a measurement."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Toggle label="Money or stock must be exact" checked={needs.money} onChange={(v) => setNeeds((n) => ({ ...n, money: v }))} />
            <Toggle label="Many questions across tables" checked={needs.joins} onChange={(v) => setNeeds((n) => ({ ...n, joins: v }))} />
            <Toggle label="Records have different fields" checked={needs.differ} onChange={(v) => setNeeds((n) => ({ ...n, differ: v }))} />
            <Toggle label="You only find by one key" checked={needs.keyOnly} onChange={(v) => setNeeds((n) => ({ ...n, keyOnly: v }))} />
          </ControlGrid>
          <Slider
            label="Writes per second"
            value={needs.writes}
            onChange={(v) => setNeeds((n) => ({ ...n, writes: v }))}
            min={1}
            max={100}
            step={1}
            format={(v) => `${v},000`}
            hint={`From ${HEAVY},000 up, this figure counts the load as heavy. That line is rough.`}
          />
          <Button variant="ghost" onClick={() => setNeeds(NEEDS0)} disabled={!changed}>
            Reset
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {scores.map(({ s, v }) => (
          <div key={s}>
            <div className="flex items-baseline justify-between gap-2 text-[13px]">
              <span className="font-semibold text-zinc-900">
                {STORE_NAME[s]}
                {v === best ? " ★" : ""}
              </span>
              <span className="font-mono text-zinc-600">{v} of 10</span>
            </div>
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-zinc-100">
              <div className="h-full rounded-full" style={{ width: `${v * 10}%`, backgroundColor: v === best ? C.blue : C.faint }} />
            </div>
            <div className="mt-1 text-[12px] leading-snug text-zinc-500">
              {reasons(s, needs)
                .map((r) => `${r.points > 0 ? "+" : "−"}${Math.abs(r.points)} ${r.text}`)
                .join("; ")}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <Narration>
          {winners.length === 1 ? `Start by looking at ${STORE_NAME[winners[0]].toLowerCase()}.` : `A tie between ${winners.map((w) => STORE_NAME[w].toLowerCase()).join(" and ")}. Look at your most frequent question.`}
          {clash ? " You chose both “across tables” and “only by one key”. Check which one is true for your main questions." : ""}
        </Narration>
      </div>
    </Figure>
  );
}
