"use client";

import { useState } from "react";
import { useLang, useT, type T } from "@/components/i18n/lang";
import { Button } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { FitLegend, ZoneMap } from "@/components/vastu/zone-map";
import { mix } from "@/lib/i18n";
import { DIRECTION, FIT_COLOR, FIT_LABEL, FIT_RANK, ROOM_RULE, ROOM_RULES, STAIRS, ZONE_GRID, type Fit, type RoomKind } from "@/lib/vastu/rules";
import type { Zone } from "@/lib/vastu/types";

const ZONES: Zone[] = ZONE_GRID.flat();

function zoneName(z: Zone): string {
  return z === "C" ? "Centre" : DIRECTION[z].name;
}

function bestZones(kind: RoomKind, t: T): string {
  return ZONES.filter((z) => ROOM_RULE[kind].fit[z] === "best")
    .map((z) => t(zoneName(z)))
    .join(", ");
}

function FitTag({ fit }: { fit: Fit }) {
  const t = useT();
  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900">
      <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: FIT_COLOR[fit] }} />
      {t(FIT_LABEL[fit])}
    </span>
  );
}

/* ------------------------------------------------------------------ room picker */

export function RoomFitExplorer() {
  const t = useT();
  const [kind, setKind] = useState<RoomKind>("kitchen");
  const [zone, setZone] = useState<Zone>("NE");
  const room = ROOM_RULE[kind];

  return (
    <Figure title={t("One room, nine zones")} caption={t("Pick a room. The map takes the colours of its row in the table. Tap a zone for the verdict.")}>
      <div className="flex flex-wrap justify-center gap-2">
        {ROOM_RULES.map((r) => (
          <Button key={r.kind} size="sm" variant={r.kind === kind ? "primary" : "secondary"} onClick={() => setKind(r.kind)}>
            {t(r.label)}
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
        {mix(t("{room} in the {zone}: {fit}"), { room: t(room.label), zone: t(zoneName(zone)).toLowerCase(), fit: <FitTag fit={room.fit[zone]} /> })}
      </p>
      <div className="mt-4 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm leading-relaxed text-zinc-700">
        <p>
          <strong>{t("Rule")}:</strong> {t(room.rule)}
        </p>
        {room.conflict ? (
          <p>
            <strong>{t("Guides disagree")}:</strong> {t(room.conflict)}
          </p>
        ) : (
          <p>
            <strong>{t("Guides disagree")}:</strong> {t("no disagreement is recorded for this room.")}
          </p>
        )}
        <p>
          <strong>{t("Old texts")}:</strong> {t(room.old)}
        </p>
        <p className="text-zinc-500">
          <strong>{t("Basis")}:</strong> {t(room.basis)}. {t("(BS = Brihat Samhita; common = most guides that were opened.)")}
        </p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ conflicts */

const CONFLICTS = ROOM_RULES.filter((r) => r.conflict);

export function ConflictExplorer() {
  const t = useT();
  const [kind, setKind] = useState<RoomKind>(CONFLICTS[0].kind);
  const room = ROOM_RULE[kind];

  return (
    <Figure title={t("{n} rooms where the sources disagree", { n: CONFLICTS.length })} caption={t("Tap a room to see both sides. The map shows the table this lesson scores with.")}>
      <div className="flex flex-wrap justify-center gap-2">
        {CONFLICTS.map((r) => (
          <Button key={r.kind} size="sm" variant={r.kind === kind ? "primary" : "secondary"} onClick={() => setKind(r.kind)}>
            {t(r.label)}
          </Button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 text-sm leading-relaxed text-zinc-700 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <div className="font-semibold text-zinc-900">{t("The main rule")}</div>
          <p className="mt-1">{t(room.rule)}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
          <div className="font-semibold text-zinc-900">{t("The other view")}</div>
          <p className="mt-1">{t(room.conflict ?? "")}</p>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 sm:col-span-2">
          <div className="font-semibold text-zinc-900">{t("What the old texts say")}</div>
          <p className="mt-1">{t(room.old)}</p>
        </div>
      </div>
      <div className="mt-4">
        <ZoneMap fit={room.fit} size={260} />
      </div>
      <Narration>
        {t("Top of the table for {room}: {zones}.", { room: t(room.label).toLowerCase(), zones: bestZones(kind, t) })}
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
  const t = useT();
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
    <Figure title={t("Good neighbours or not?")} caption={t("Read the case, then judge it.")}>
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-center">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          {t("Case {n} of {all} · score {score}", { n: i + 1, all: CASES.length, score: right })}
        </div>
        <p className="mt-2 text-base font-semibold text-zinc-900">{t(item.text)}</p>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button variant={answer === true ? "primary" : "secondary"} onClick={() => choose(true)} disabled={done && answer !== true}>
          {t("Fine")}
        </Button>
        <Button variant={answer === false ? "primary" : "secondary"} onClick={() => choose(false)} disabled={done && answer !== false}>
          {t("Avoid it")}
        </Button>
      </div>
      {done ? (
        <div className="mt-3 text-center text-sm leading-relaxed text-zinc-700">
          <p className="font-semibold" style={{ color: answer === item.ok ? FIT_COLOR.best : FIT_COLOR.never }}>
            {answer === item.ok ? t("Right.") : t("Not quite.")} {t("The answer is “{answer}”.", { answer: item.ok ? t("Fine") : t("Avoid it") })}
          </p>
          <p className="mt-1">{t(item.why)}</p>
          <div className="mt-3">
            <Button size="sm" onClick={next}>
              {last ? t("Start again") : t("Next case")}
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
  const t = useT();
  const te = useLang() === "te";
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
    text[z] = t(g.short);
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
      title={t("Place the rooms")}
      caption={t("Pick a room, then tap a zone. One room per zone, so one zone stays empty. Points: {points}.", {
        points: (Object.keys(FIT_RANK) as Fit[]).map((f) => `${t(FIT_LABEL[f])} ${FIT_RANK[f]}`).join(", "),
      })}
    >
      <div className="flex flex-wrap justify-center gap-2">
        {GAME.map((g) => (
          <Button key={g.kind} size="sm" variant={g.kind === kind ? "primary" : "secondary"} onClick={() => setKind(g.kind)}>
            {t(g.short)}
            {placed[g.kind] ? ` · ${te ? t(zoneName(placed[g.kind] as Zone)) : placed[g.kind]}` : ""}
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
        <Readout label={t("Your score")} value={`${score}`} />
        <Readout label={t("Best possible")} value={`${BEST}`} />
        <Readout label={t("Rooms placed")} value={t("{n} of {all}", { n: count, all: GAME.length })} />
      </Readouts>
      <p className="mt-3 text-center text-sm leading-relaxed text-zinc-700" aria-live="polite">
        {last && lastZone ? (
          <>
            {mix(t("{room} in the {zone}: {fit}"), {
              room: t(ROOM_RULE[last].label),
              zone: t(zoneName(lastZone)).toLowerCase(),
              fit: <FitTag fit={ROOM_RULE[last].fit[lastZone]} />,
            })}
            .{" "}
            {ROOM_RULE[last].fit[lastZone] === "best" ? "" : t("Its best: {zones}.", { zones: bestZones(last, t) })}
          </>
        ) : (
          t("Start with the kitchen. Which corner does fire get?")
        )}
      </p>
      {full ? (
        <Narration>
          {score === BEST
            ? t("You reached the best possible score.")
            : nevers > 0
              ? t('{n} of your rooms sit in a "Never" zone. Move those first.', { n: nevers })
              : t("You are {n} points short. Pick a room and tap a new zone.", { n: BEST - score })}
        </Narration>
      ) : null}
      <div className="mt-3 flex justify-center">
        <Button size="sm" variant="ghost" onClick={reset}>
          {t("Reset")}
        </Button>
      </div>
    </Figure>
  );
}
