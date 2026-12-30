"use client";

import { useState } from "react";
import { Button } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { FitLegend, ZoneMap } from "@/components/vastu/zone-map";
import { DIRECTION, FIT_COLOR, FIT_LABEL, FIT_RANK, ROOM_RULE, ROOM_RULES, STAIRS, ZONE_GRID, type Fit, type RoomKind } from "@/lib/vastu/rules";
import type { Zone } from "@/lib/vastu/types";

const ZONES: Zone[] = ZONE_GRID.flat();

function zoneName(z: Zone): string {
  return z === "C" ? "Centre" : DIRECTION[z].name;
}

function bestZones(kind: RoomKind): string {
  return ZONES.filter((z) => ROOM_RULE[kind].fit[z] === "best")
    .map(zoneName)
    .join(", ");
}

function FitTag({ fit }: { fit: Fit }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900">
      <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: FIT_COLOR[fit] }} />
      {FIT_LABEL[fit]}
    </span>
  );
}

/* ------------------------------------------------------------------ room picker */

export function RoomFitExplorer() {
  const [kind, setKind] = useState<RoomKind>("kitchen");
  const [zone, setZone] = useState<Zone>("NE");
  const room = ROOM_RULE[kind];

  return (
    <Figure title="One room, nine zones" caption="Pick a room. The map takes the colours of its row in the table. Tap a zone for the verdict.">
      <div className="flex flex-wrap justify-center gap-2">
        {ROOM_RULES.map((r) => (
          <Button key={r.kind} size="sm" variant={r.kind === kind ? "primary" : "secondary"} onClick={() => setKind(r.kind)}>
            {r.label}
          </Button>
        ))}
      </div>
      <div className="mt-4">
        <ZoneMap fit={room.fit} value={zone} onPick={setZone} />
      </div>
      <div className="mt-2">
        <FitLegend />
      </div>
      <p className="mt-3 text-center text-sm text-zinc-700">
        {room.label} in the {zoneName(zone).toLowerCase()}: <FitTag fit={room.fit[zone]} />
      </p>
      <div className="mt-4 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm leading-relaxed text-zinc-700">
        <p>
          <strong>Rule:</strong> {room.rule}
        </p>
        {room.conflict ? (
          <p>
            <strong>Guides disagree:</strong> {room.conflict}
          </p>
        ) : (
          <p>
            <strong>Guides disagree:</strong> no disagreement is recorded for this room.
          </p>
        )}
        <p>
          <strong>Old texts:</strong> {room.old}
        </p>
        <p className="text-zinc-500">
          <strong>Basis:</strong> {room.basis}. (BS = Brihat Samhita; common = most guides that were opened.)
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ conflicts */

const CONFLICTS = ROOM_RULES.filter((r) => r.conflict);

export function ConflictExplorer() {
  const [kind, setKind] = useState<RoomKind>(CONFLICTS[0].kind);
  const room = ROOM_RULE[kind];

  return (
    <Figure title={`${CONFLICTS.length} rooms where the sources disagree`} caption="Tap a room to see both sides. The map shows the table this lesson scores with.">
      <div className="flex flex-wrap justify-center gap-2">
        {CONFLICTS.map((r) => (
          <Button key={r.kind} size="sm" variant={r.kind === kind ? "primary" : "secondary"} onClick={() => setKind(r.kind)}>
            {r.label}
          </Button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 text-sm leading-relaxed text-zinc-700 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <div className="font-semibold text-zinc-900">The main rule</div>
          <p className="mt-1">{room.rule}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
          <div className="font-semibold text-zinc-900">The other view</div>
          <p className="mt-1">{room.conflict}</p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 sm:col-span-2">
          <div className="font-semibold text-zinc-900">What the old texts say</div>
          <p className="mt-1">{room.old}</p>
        </div>
      </div>
      <div className="mt-4">
        <ZoneMap fit={room.fit} size={260} />
      </div>
      <Narration>
        Top of the table for {room.label.toLowerCase()}: {bestZones(kind)}.
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ neighbours */

const CASES: { text: string; ok: boolean; why: string }[] = [
  { text: "The toilet shares a wall with the kitchen.", ok: false, why: "Guides say no toilet wall should touch the kitchen." },
  { text: "Upstairs, a toilet sits right above the pooja room.", ok: false, why: "No toilet above or below the pooja room or the kitchen." },
  { text: "The dining space is next to the kitchen.", ok: true, why: "The dining rule itself places it next to the kitchen." },
  { text: "The pooja room is under the staircase.", ok: false, why: "The pooja room is not placed under a staircase." },
  { text: "Ordinary things are stored under the staircase.", ok: true, why: STAIRS.under },
  { text: "A money locker is kept under the staircase.", ok: false, why: STAIRS.under },
  { text: "The kitchen faces the main door.", ok: false, why: "Guides say the kitchen should not face the main door." },
  { text: "The staircase faces the main door.", ok: false, why: "Guides say a staircase should not face the main door." },
  { text: "A wash area sits beside a south-east kitchen.", ok: true, why: ROOM_RULE.utility.rule },
];

export function NeighbourCheck() {
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [right, setRight] = useState(0);
  const item = CASES[i];
  const done = answer !== null;
  const last = i === CASES.length - 1;

  const choose = (a: boolean) => {
    if (done) return;
    setAnswer(a);
    if (a === item.ok) setRight((n) => n + 1);
  };
  const next = () => {
    setAnswer(null);
    if (last) {
      setI(0);
      setRight(0);
    } else setI(i + 1);
  };

  return (
    <Figure title="Good neighbours or not?" caption="Read the case, then judge it.">
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-center">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Case {i + 1} of {CASES.length} · score {right}
        </div>
        <p className="mt-2 text-base font-semibold text-zinc-900">{item.text}</p>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button variant={answer === true ? "primary" : "secondary"} onClick={() => choose(true)} disabled={done && answer !== true}>
          Fine
        </Button>
        <Button variant={answer === false ? "primary" : "secondary"} onClick={() => choose(false)} disabled={done && answer !== false}>
          Avoid it
        </Button>
      </div>
      {done ? (
        <div className="mt-3 text-center text-sm leading-relaxed text-zinc-700">
          <p className="font-semibold" style={{ color: answer === item.ok ? FIT_COLOR.best : FIT_COLOR.never }}>
            {answer === item.ok ? "Right." : "Not quite."} The answer is “{item.ok ? "Fine" : "Avoid it"}”.
          </p>
          <p className="mt-1">{item.why}</p>
          <div className="mt-3">
            <Button size="sm" onClick={next}>
              {last ? "Start again" : "Next case"}
            </Button>
          </div>
        </div>
      ) : null}
    </Figure>
  );
}

/* ------------------------------------------------------------------ placement game */

const GAME: { kind: RoomKind; short: string }[] = [
  { kind: "kitchen", short: "Kitchen" },
  { kind: "pooja", short: "Pooja" },
  { kind: "master", short: "Master bed" },
  { kind: "bed", short: "Bedroom" },
  { kind: "toilet", short: "Toilet" },
  { kind: "dining", short: "Dining" },
  { kind: "store", short: "Store" },
  { kind: "living", short: "Living" },
];

/** Highest total when every game room gets its own zone: tries every set of used zones. */
function bestScore(): number {
  const memo = new Map<number, number>();
  const solve = (i: number, used: number): number => {
    if (i === GAME.length) return 0;
    const key = i * 512 + used;
    const known = memo.get(key);
    if (known !== undefined) return known;
    let best = -Infinity;
    ZONES.forEach((z, k) => {
      if (used & (1 << k)) return;
      best = Math.max(best, FIT_RANK[ROOM_RULE[GAME[i].kind].fit[z]] + solve(i + 1, used | (1 << k)));
    });
    memo.set(key, best);
    return best;
  };
  return solve(0, 0);
}

const BEST = bestScore();

type Placed = Partial<Record<RoomKind, Zone>>;

export function PlacementGame() {
  const [placed, setPlaced] = useState<Placed>({});
  const [kind, setKind] = useState<RoomKind>(GAME[0].kind);
  const [last, setLast] = useState<RoomKind | null>(null);

  const fit: Partial<Record<Zone, Fit>> = {};
  const text: Partial<Record<Zone, string>> = {};
  let score = 0;
  let count = 0;
  let nevers = 0;
  for (const g of GAME) {
    const z = placed[g.kind];
    if (!z) continue;
    const f = ROOM_RULE[g.kind].fit[z];
    fit[z] = f;
    text[z] = g.short;
    score += FIT_RANK[f];
    count += 1;
    if (f === "never") nevers += 1;
  }

  const place = (zone: Zone) => {
    const next: Placed = { ...placed };
    for (const g of GAME) if (next[g.kind] === zone) delete next[g.kind];
    next[kind] = zone;
    setPlaced(next);
    setLast(kind);
    const free = GAME.find((g) => !next[g.kind]);
    if (free) setKind(free.kind);
  };
  const reset = () => {
    setPlaced({});
    setKind(GAME[0].kind);
    setLast(null);
  };

  const lastZone = last ? placed[last] : undefined;
  const full = count === GAME.length;

  return (
    <Figure
      title="Place the rooms"
      caption={`Pick a room, then tap a zone. One room per zone, so one zone stays empty. Points: ${(Object.keys(FIT_RANK) as Fit[])
        .map((f) => `${FIT_LABEL[f]} ${FIT_RANK[f]}`)
        .join(", ")}.`}
    >
      <div className="flex flex-wrap justify-center gap-2">
        {GAME.map((g) => (
          <Button key={g.kind} size="sm" variant={g.kind === kind ? "primary" : "secondary"} onClick={() => setKind(g.kind)}>
            {g.short}
            {placed[g.kind] ? ` · ${placed[g.kind]}` : ""}
          </Button>
        ))}
      </div>
      <div className="mt-4">
        <ZoneMap fit={fit} text={text} onPick={place} size={320} />
      </div>
      <div className="mt-2">
        <FitLegend />
      </div>
      <Readouts cols={3}>
        <Readout label="Your score" value={`${score}`} />
        <Readout label="Best possible" value={`${BEST}`} />
        <Readout label="Rooms placed" value={`${count} of ${GAME.length}`} />
      </Readouts>
      <p className="mt-3 text-center text-sm leading-relaxed text-zinc-700" aria-live="polite">
        {last && lastZone ? (
          <>
            {ROOM_RULE[last].label} in the {zoneName(lastZone).toLowerCase()}: <FitTag fit={ROOM_RULE[last].fit[lastZone]} />.{" "}
            {ROOM_RULE[last].fit[lastZone] === "best" ? "" : `Its best: ${bestZones(last)}.`}
          </>
        ) : (
          "Start with the kitchen. Which corner does fire get?"
        )}
      </p>
      {full ? (
        <Narration>
          {score === BEST
            ? "You reached the best possible score."
            : nevers > 0
              ? `${nevers} of your rooms sit in a "Never" zone. Move those first.`
              : `You are ${BEST - score} points short. Pick a room and tap a new zone.`}
        </Narration>
      ) : null}
      <div className="mt-3 flex justify-center">
        <Button size="sm" variant="ghost" onClick={reset}>
          Reset
        </Button>
      </div>
    </Figure>
  );
}
