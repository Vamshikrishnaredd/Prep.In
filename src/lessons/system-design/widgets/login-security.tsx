"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { usePhone } from "@/components/viz/use-phone";
import { C } from "@/components/viz/colors";
import { ArchCanvas, type ArchEdge, type ArchNode, type Packet, type Tone } from "./_shared-b";

// ------------------------------------------------------------------
// A. The list was stolen
// ------------------------------------------------------------------

type Keep = "plain" | "fast" | "fastsalt" | "slowsalt";

const FAST = 1e10; // rough guesses per second against a fast hash
const SLOW = 1e4; // rough guesses per second against a slow hash

const KEEP: { value: Keep; label: string }[] = [
  { value: "plain", label: "As typed" },
  { value: "fast", label: "Fast hash" },
  { value: "fastsalt", label: "Fast + salt" },
  { value: "slowsalt", label: "Slow + salt" },
];

// For 1,000,000,000 guesses and 1,000,000 users:
// fast 0.1 s; fast + salt 100,000 s (28 hours); slow + salt 1e11 s (about 3,169 years).
// One user with slow + salt: 100,000 s (28 hours).
function crackTime(keep: Keep, users: number, guesses: number): { one: number; all: number } {
  if (keep === "plain") return { one: 0, all: 0 };
  const speed = keep === "slowsalt" ? SLOW : FAST;
  const one = guesses / speed;
  const all = keep === "fast" ? one : one * users;
  return { one, all };
}

function group(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

function duration(s: number): string {
  if (s < 1) return "under 1 second";
  if (s < 60) return count(s, "second");
  if (s < 3600) return count(s / 60, "minute");
  if (s < 48 * 3600) return count(s / 3600, "hour");
  const days = s / 86400;
  if (days < 365) return count(days, "day");
  const years = days / 365.25;
  if (years < 1e6) return count(years, "year");
  return `${(years / 1e6).toFixed(1)} million years`;
}

function count(v: number, unit: string): string {
  const n = Math.round(v);
  return `${group(n)} ${unit}${n === 1 ? "" : "s"}`;
}

export function StolenList() {
  const [keep, setKeep] = useState<Keep>("fast");
  const [u, setU] = useState(6);
  const [g, setG] = useState(9);
  const users = 10 ** u;
  const guesses = 10 ** g;
  const now = crackTime(keep, users, guesses);
  const show = (k: Keep, t: number) => (k === "plain" ? "no work at all" : duration(t));

  const story: Record<Keep, string> = {
    plain: `The thief reads all ${group(users)} passwords straight from the list. No guessing is needed.`,
    fast: `No salt: one pass over the thief's ${group(guesses)} guesses is compared with all ${group(users)} lines at once. More users cost the thief nothing extra.`,
    fastsalt: `Each user has a different salt, so the thief repeats the whole pass for every user: ${group(users)} passes. Each pass is still quick.`,
    slowsalt: `Each user needs a separate pass, and each guess is slow. One weak password can still fall: trying the whole list on one user takes ${duration(now.one)}.`,
  };

  return (
    <Figure
      title="The list was stolen"
      caption="Choose how the site kept the passwords. Then move the sliders and read how long the thief needs to try every guess. The speeds are rough."
      controls={
        <div className="space-y-3">
          <Segmented label="The site kept passwords" value={keep} onChange={setKeep} options={KEEP} />
          <ControlGrid cols={2}>
            <Slider label="Users in the list" value={u} onChange={setU} min={1} max={7} step={1} format={(v) => group(10 ** v)} />
            <Slider label="Guesses the thief tries" value={g} onChange={setG} min={4} max={12} step={1} format={(v) => group(10 ** v)} />
          </ControlGrid>
        </div>
      }
    >
      <Readouts cols={3}>
        <Readout label="Guesses per second" value={keep === "plain" ? "not needed" : group(keep === "slowsalt" ? SLOW : FAST)} />
        <Readout label="Try all on 1 user" value={show(keep, now.one)} />
        <Readout label="Try all on everyone" value={show(keep, now.all)} color={C.orange} />
      </Readouts>
      <div className="my-3 space-y-1.5">
        {KEEP.map((k) => {
          const t = crackTime(k.value, users, guesses);
          const on = k.value === keep;
          return (
            <div key={k.value} className={`flex flex-wrap justify-between gap-x-3 rounded-lg border px-3 py-1.5 text-[13px] ${on ? "border-indigo-400 bg-indigo-50 font-semibold" : "border-zinc-200"}`}>
              <span>
                {on ? "▶ " : ""}
                {k.label}
              </span>
              <span className="font-mono">everyone: {show(k.value, t.all)}</span>
            </div>
          );
        })}
      </div>
      <Narration>{story[keep]}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// B. Ticket or signed card
// ------------------------------------------------------------------

type Mode = "session" | "token";
type Server = "s1" | "s2";
type Card = { id: string; until: number };
type Login = { mode: Mode; card: Card | null; logins: number; tampered: boolean; loggedOut: boolean; now: number; note: string; ok: boolean | null };
type Act = "login" | "ask1" | "ask2" | "tamper" | "logout" | "wait";

const TICKETS = ["k7Qp2x", "m3Rt9d", "w8Ja4c", "p5Nz6h"];
const LIFE = 15; // minutes a token lasts

const fresh = (mode: Mode): Login => ({
  mode,
  card: null,
  logins: 0,
  tampered: false,
  loggedOut: false,
  now: 0,
  note: "Press “Log in” to get your card.",
  ok: null,
});

const clock = (m: number) => `${10 + Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;

// A toy signature: it mixes a secret key with the text. Real tokens use HMAC or a public-key signature.
function toySign(text: string): string {
  let h = 2166136261;
  for (const ch of `server-key|${text}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h.toString(16).padStart(8, "0").slice(0, 4);
}

function cardText(s: Login): string {
  if (!s.card) return "no card yet";
  if (s.mode === "session") return s.tampered ? `${s.card.id.slice(0, -1)}y` : s.card.id;
  const facts = `user=Asha, ends ${clock(s.card.until)}`;
  const shown = s.tampered ? facts.replace("Asha", "Asia") : facts;
  return `${shown}, signature ${toySign(facts)}`;
}

// Session: log in, ask (yes), log out, ask (no). Token: log in, log out, ask (yes), wait, ask (no).
function act(s: Login, a: Act): Login {
  if (a === "login") {
    const card = { id: TICKETS[s.logins % TICKETS.length], until: s.now + LIFE };
    const note = s.mode === "session" ? "The server wrote a new random number in its list and gave you a copy." : `The server wrote the facts on a card and signed them. It keeps no list. The card ends at ${clock(card.until)}.`;
    return { ...s, card, logins: s.logins + 1, tampered: false, loggedOut: false, note, ok: null };
  }
  if (!s.card) return s;
  if (a === "tamper") return { ...s, tampered: !s.tampered, ok: null, note: s.tampered ? "You put the letter back. Ask a server again." : "You changed one letter on your card. Now ask a server." };
  if (a === "wait") return { ...s, now: s.now + LIFE, ok: null, note: `15 minutes pass. It is now ${clock(s.now + LIFE)}. Ask a server.` };
  if (a === "logout") {
    const note = s.mode === "session" ? "The server crossed your number out of the list. You saved a copy of it, as a thief might. Ask again." : "Your browser threw its card away. No server changed anything. You saved a copy, as a thief might. Ask again.";
    return { ...s, loggedOut: true, ok: null, note };
  }
  const who = a === "ask1" ? "Server 1" : "Server 2";
  if (s.mode === "session") {
    if (s.tampered) return { ...s, ok: false, note: `${who} says NO. That number is not in the list.` };
    if (s.loggedOut) return { ...s, ok: false, note: `${who} says NO. The number was crossed out at log out.` };
    return { ...s, ok: true, note: `${who} says YES. It looked in the list and found your number: this is Asha.` };
  }
  if (s.tampered) return { ...s, ok: false, note: `${who} says NO. The signature does not match the changed text.` };
  if (s.now >= s.card.until) return { ...s, ok: false, note: `${who} says NO. The signature is fine, but the card ended at ${clock(s.card.until)}.` };
  if (s.loggedOut) return { ...s, ok: true, note: `${who} says YES, although you logged out. The signature is right and the end time has not come.` };
  return { ...s, ok: true, note: `${who} says YES. It checked the signature and the end time with its key. No list is read.` };
}

type Flight = { path: string[]; i: number; t: number };

function advance(f: Flight | null, dt: number): Flight | null {
  if (!f) return null;
  const t = f.t + dt / 0.45;
  if (t < 1) return { ...f, t };
  return f.i + 2 < f.path.length ? { ...f, i: f.i + 1, t: 0 } : null;
}

export function TicketOrCard() {
  const phone = usePhone();
  const [s, setS] = useState<Login>(() => fresh("session"));
  const [flight, setFlight] = useState<Flight | null>(null);
  useAnimationFrame(flight !== null, (dt) => setFlight((f) => advance(f, dt)));

  const press = (a: Act) => {
    setS((x) => act(x, a));
    if (a === "login" || a === "ask1" || a === "ask2") {
      const server: Server = a === "ask2" ? "s2" : "s1";
      const path = s.mode === "session" ? ["you", server, "list", server, "you"] : ["you", server, "you"];
      setFlight({ path, i: 0, t: 0 });
    } else setFlight(null);
  };
  const reset = (mode: Mode) => {
    setS(fresh(mode));
    setFlight(null);
  };

  const expired = s.mode === "token" && s.card !== null && s.now >= s.card.until;
  const canLogin = !s.card || s.loggedOut || expired;
  const at = flight ? flight.path[flight.i + 1] : "";
  const tone = (id: string): Tone => (at === id ? "active" : "normal");
  const sub = s.mode === "session" ? "reads the list" : "has the key";
  const pos = phone
    ? { you: { x: 170, y: 36 }, s1: { x: 86, y: 150 }, s2: { x: 254, y: 150 }, list: { x: 170, y: 264 } }
    : { you: { x: 80, y: 130 }, s1: { x: 300, y: 48 }, s2: { x: 300, y: 212 }, list: { x: 530, y: 130 } };

  const nodes: ArchNode[] = [
    { id: "you", ...pos.you, w: 130, label: "Browser", sub: s.card ? "holds a card" : "no card", kind: "client", color: C.blue, tone: tone("you") },
    { id: "s1", ...pos.s1, w: 130, label: "Server 1", sub, kind: "service", color: C.green, tone: tone("s1") },
    { id: "s2", ...pos.s2, w: 130, label: "Server 2", sub, kind: "service", color: C.green, tone: tone("s2") },
  ];
  const edges: ArchEdge[] = [
    { from: "you", to: "s1", both: true },
    { from: "you", to: "s2", both: true },
  ];
  if (s.mode === "session") {
    const live = s.card && !s.loggedOut ? 1 : 0;
    nodes.push({ id: "list", ...pos.list, w: 136, label: "Session list", sub: live ? "1 entry" : "empty", kind: "db", color: C.orange, tone: tone("list") });
    edges.push({ from: "s1", to: "list", both: true }, { from: "s2", to: "list", both: true });
  }
  const packets: Packet[] = flight ? [{ id: "p", from: flight.path[flight.i], to: flight.path[flight.i + 1], t: Math.min(1, flight.t), color: C.blue, r: 6 }] : [];

  return (
    <Figure
      title="Ticket or signed card"
      caption="Log in, then ask each server. Change one letter, log out and ask again. Then switch the kind of card and repeat."
      controls={
        <div className="space-y-3">
          <Segmented
            label="How the site remembers you"
            value={s.mode}
            onChange={(m) => reset(m)}
            options={[
              { value: "session", label: "Session (ticket)" },
              { value: "token", label: "Signed token" },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => press("login")} disabled={!canLogin}>Log in</Button>
            <Button onClick={() => press("ask1")} disabled={!s.card}>Ask server 1</Button>
            <Button onClick={() => press("ask2")} disabled={!s.card}>Ask server 2</Button>
            <Button onClick={() => press("tamper")} disabled={!s.card}>{s.tampered ? "Put the letter back" : "Change one letter"}</Button>
            <Button onClick={() => press("logout")} disabled={!s.card || s.loggedOut}>Log out</Button>
            {s.mode === "token" && (
              <Button onClick={() => press("wait")} disabled={!s.card || expired}>Wait 15 minutes</Button>
            )}
            <Button variant="ghost" onClick={() => reset(s.mode)} disabled={s.logins === 0}>Reset</Button>
          </div>
        </div>
      }
    >
      <ArchCanvas width={phone ? 340 : 640} height={phone ? 300 : 260} nodes={nodes} edges={edges} packets={packets} ariaLabel="A browser, two servers and, for sessions, a shared session list." />
      <div className="my-2 rounded-lg border border-dashed border-zinc-300 px-3 py-2 font-mono text-[13px] [overflow-wrap:anywhere]">
        Your card: {cardText(s)}
      </div>
      <Narration>
        {s.ok !== null && <strong style={{ color: s.ok ? C.green : C.red }}>{s.ok ? "✓ " : "✗ "}</strong>}
        {s.note}
      </Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// C. Sign in with another site
// ------------------------------------------------------------------

type Party = "app" | "browser" | "site";

const PARTIES: { id: Party; name: string }[] = [
  { id: "app", name: "The app (its server)" },
  { id: "browser", name: "Your browser" },
  { id: "site", name: "The login site" },
];

const FLOW: { text: string; learns: Partial<Record<Party, string[]>> }[] = [
  { text: "You press “Sign in with …” on the app. The app and the login site were introduced earlier.", learns: { app: ["app ID", "return address"], site: ["app ID", "return address", "your account"] } },
  { text: "The app makes a random secret, the verifier. It takes a fingerprint (hash) of it, the challenge. It also makes a random “state”.", learns: { app: ["verifier", "challenge", "state"] } },
  { text: "The app sends your browser to the login site with the app ID, return address, challenge and state. The verifier stays at home.", learns: { browser: ["app ID", "return address", "challenge", "state"], site: ["challenge", "state"] } },
  { text: "You type your password on the login site’s own page. The app never sees it.", learns: { browser: ["your password"], site: ["your password is right"] } },
  { text: "The login site sends your browser back to the app with a one-time code and the state.", learns: { browser: ["one-time code"], app: ["one-time code"], site: ["one-time code"] } },
  { text: "The app checks that the state is its own. Then its server sends the code and the verifier straight to the login site.", learns: { site: ["verifier"] } },
  { text: "The login site hashes the verifier and compares it with the challenge. They match, so it hands out the tokens.", learns: { app: ["ID token", "access token"], site: ["ID token", "access token"] } },
  { text: "The app checks the ID token and starts its own session with your browser. You are in.", learns: { browser: ["the app’s session cookie"], app: ["who you are", "its session for you"] } },
];

function known(step: number, p: Party): { item: string; isNew: boolean }[] {
  return FLOW.slice(0, step + 1).flatMap((f, i) => (f.learns[p] ?? []).map((item) => ({ item, isNew: i === step })));
}

export function SignInElsewhere() {
  const st = useStepper(FLOW.length, { interval: 2600 });
  const [thief, setThief] = useState(false);
  const codeExists = st.i >= 4;
  return (
    <Figure
      title="Sign in with another site, step by step"
      caption="Step through and watch who learns what. Words marked “new” arrived in this step. The app here is a website with its own server."
      controls={
        <div className="space-y-3">
          <StepControls stepper={st} />
          <Toggle label="A thief copied the one-time code (works from step 5)" checked={thief} onChange={setThief} />
        </div>
      }
    >
      <Narration>
        <strong>
          Step {st.i + 1} of {FLOW.length}.
        </strong>{" "}
        {FLOW[st.i].text}
      </Narration>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {PARTIES.map((p) => (
          <div key={p.id} className="rounded-xl border border-zinc-200 p-3">
            <div className="mb-1.5 text-[13px] font-semibold">{p.name}</div>
            <ul className="space-y-1">
              {known(st.i, p.id).map((k) => (
                <li key={k.item} className={`rounded px-1.5 text-[12.5px] ${k.isNew ? "bg-indigo-100 font-semibold" : "text-zinc-600"}`}>
                  {k.item}
                  {k.isNew ? " (new)" : ""}
                </li>
              ))}
              {known(st.i, p.id).length === 0 && <li className="px-1.5 text-[12.5px] text-zinc-500">nothing yet</li>}
            </ul>
          </div>
        ))}
      </div>
      {thief && (
        <div className="mt-3 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-[13.5px]">
          {codeExists ? "✗ Refused. The thief has the code but not the verifier, so the login site gives no tokens." : "There is no code to copy yet. Step to number 5."}
        </div>
      )}
    </Figure>
  );
}

// ------------------------------------------------------------------
// D. A box that becomes a command (toy table, tiny matcher, no database)
// ------------------------------------------------------------------

const USERS = ["Asha", "Ben", "O'Brien"];

type Tok = { kind: "text" | "num" | "word" | "eq"; v: string };

// Reads only quoted text, numbers, words, “=” and a “--” comment. Anything else is an error.
function tokens(src: string): Tok[] | null {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === " ") i += 1;
    else if (ch === "-" && src[i + 1] === "-") break;
    else if (ch === "=") {
      out.push({ kind: "eq", v: "=" });
      i += 1;
    } else if (ch === "'") {
      let v = "";
      let j = i + 1;
      for (;;) {
        if (j >= src.length) return null;
        if (src[j] === "'") {
          if (src[j + 1] !== "'") break;
          j += 1;
        }
        v += src[j];
        j += 1;
      }
      out.push({ kind: "text", v });
      i = j + 1;
    } else {
      const m = /^([0-9]+|[A-Za-z_][A-Za-z0-9_]*)/.exec(src.slice(i));
      if (!m) return null;
      out.push({ kind: /^[0-9]/.test(m[0]) ? "num" : "word", v: m[0] });
      i += m[0].length;
    }
  }
  return out;
}

// Returns the matching names, or null for a broken query. Asha → [Asha]; ' OR '1'='1 → all three; O'Brien → null.
function gluedRows(input: string): string[] | null {
  const t = tokens(`name = '${input}'`);
  if (!t) return null;
  const rows: string[] = [];
  for (const name of USERS) {
    let i = 0;
    const value = (): string | null => {
      const k = t[i++];
      if (!k || k.kind === "eq") return null;
      if (k.kind === "word") return k.v.toLowerCase() === "name" ? `t:${name}` : null;
      return `${k.kind === "num" ? "n" : "t"}:${k.v}`;
    };
    const word = (w: string) => t[i]?.kind === "word" && t[i].v.toUpperCase() === w;
    const compare = (): boolean | null => {
      const a = value();
      if (a === null || t[i++]?.kind !== "eq") return null;
      const b = value();
      return b === null ? null : a === b;
    };
    const andPart = (): boolean | null => {
      let r = compare();
      while (r !== null && word("AND")) {
        i += 1;
        const next = compare();
        r = next === null ? null : r && next;
      }
      return r;
    };
    let result = andPart();
    while (result !== null && word("OR")) {
      i += 1;
      const next = andPart();
      result = next === null ? null : result || next;
    }
    if (result === null || i < t.length) return null;
    if (result) rows.push(name);
  }
  return rows;
}

const PRESETS = ["Asha", "O'Brien", "' OR '1'='1"];

export function GluedOrPlaceholder() {
  const [input, setInput] = useState("Asha");
  const [safe, setSafe] = useState(false);
  const rows = safe ? USERS.filter((n) => n === input) : gluedRows(input);
  const n = rows?.length ?? 0;
  const story =
    rows === null
      ? "The database cannot read this query. What you typed broke the command apart."
      : safe
        ? `The box was treated as one value, never as a command. ${n === 0 ? "No name is exactly that text." : "It matched one name."}`
        : n > 1
          ? "What you typed became part of the command. The test is now true for every row, so the page hands out everyone."
          : n === 1
            ? "One row. Glued text looks fine while the input is an ordinary name."
            : "No row matches.";
  return (
    <Figure
      title="A box that becomes a command"
      caption="Pick or type a name, then switch between glued text and a placeholder. This is a toy table inside the page: no real database."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button key={p} size="sm" onClick={() => setInput(p)} disabled={input === p}>
                {p}
              </Button>
            ))}
          </div>
          <label className="block text-[13px] font-medium text-zinc-700">
            Name box
            <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={30} className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-[16px]" />
          </label>
          <Toggle label="Use a placeholder" checked={safe} onChange={setSafe} />
        </div>
      }
    >
      <div className="rounded-lg bg-zinc-900 px-3 py-2 font-mono text-[13px] text-zinc-100 [overflow-wrap:anywhere]">
        SELECT name FROM users WHERE name = {safe ? "?" : `'${input}'`}
        {safe && <div className="text-emerald-300">value sent apart: {JSON.stringify(input)}</div>}
      </div>
      <div className="my-3">
        <Readouts cols={2}>
          <Readout label="Rows returned" value={rows === null ? "error" : `${n} of ${USERS.length}`} color={rows === null || n > 1 ? C.red : C.green} />
          <Readout label="Names" value={rows === null || n === 0 ? "none" : rows.join(", ")} />
        </Readouts>
      </div>
      <Narration>{story}</Narration>
    </Figure>
  );
}
