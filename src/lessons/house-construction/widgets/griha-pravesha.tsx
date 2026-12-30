"use client";

import Link from "next/link";
import { useState } from "react";
import { HousePlan } from "@/components/build/house-plan";
import { HouseSection, SECTION_LAST, SECTION_STAGES, type SectionPart } from "@/components/build/house-section";
import { VSrcChip } from "@/components/build/sources";
import { Button } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { LESSON_TITLE, READY_CHECKS, READY_KIND_LABEL, RITES, VASTU_AT_STAGE, type ReadyKind } from "@/lib/build/rules";
import { DOORS, ROOMS, STRUCT_NOTE, clearSize, type SampleDoor, type SampleRoom } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";

const GOOD = "#008a17";
const WARN = "#a16207";
const BAD = "#c02626";

/* ---------------------------------------------------------------- 1. ready to enter? */

export function ReadyToEnter() {
  const [done, setDone] = useState<boolean[]>(() => READY_CHECKS.map(() => false));
  const count = (kind: ReadyKind) => READY_CHECKS.filter((c, i) => c.kind === kind && done[i]).length;
  const total = (kind: ReadyKind) => READY_CHECKS.filter((c) => c.kind === kind).length;
  const oldOk = count("old") === total("old");
  const open = READY_CHECKS.length - done.filter(Boolean).length;
  const colour = !oldOk ? BAD : open > 0 ? WARN : GOOD;

  return (
    <Figure title="Ready to enter?" caption="Tick only what you have seen yourself. The chip shows what each item rests on: the old text, present-day guides, or these lessons' own check (no source). The old text here is Narada Purana 1.56.619.">
      <div className="space-y-2">
        {READY_CHECKS.map((c, i) => (
          <label key={c.check} className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-700">
            <input type="checkbox" className="mt-1 h-4 w-4 shrink-0" checked={done[i]} onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))} />
            <span className="min-w-0 flex-1">
              <span className="block">{c.check}</span>
              <span className="mt-1 block">
                {c.kind === "old" ? <VSrcChip src="old" /> : <span className="rounded-full border border-zinc-300 px-2 py-0.5 text-xs dark:border-zinc-600">{READY_KIND_LABEL[c.kind]}</span>}
              </span>
            </span>
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => setDone(READY_CHECKS.map(() => true))}>
          Tick all
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setDone(READY_CHECKS.map(() => false))}>
          Clear
        </Button>
      </div>
      <Readouts cols={3}>
        {(Object.keys(READY_KIND_LABEL) as ReadyKind[]).map((k) => (
          <Readout key={k} label={READY_KIND_LABEL[k]} value={`${count(k)} of ${total(k)}`} />
        ))}
      </Readouts>
      <div className="mt-3 rounded-lg border-2 p-3 text-sm" style={{ borderColor: colour }} aria-live="polite">
        {!oldOk && (
          <>
            <strong style={{ color: colour }}>Do not fix the entry yet.</strong> The house must have its door leaves and its roof. The old text names both.
          </>
        )}
        {oldOk && open > 0 && (
          <>
            <strong style={{ color: colour }}>Doors and roof are in place, but {open} {open === 1 ? "item is" : "items are"} open.</strong> The old text also asks for the offering and the
            feeding before anyone enters. Close the rest of the list too: what present-day guides add, and these lessons&apos; own checks.
          </>
        )}
        {oldOk && open === 0 && (
          <>
            <strong style={{ color: colour }}>Ready by this list.</strong> By the old text, the offering and the feeding still come before entry. Your priest names the day and conducts the rite.
          </>
        )}
      </div>
    </Figure>
  );
}

/* ---------------------------------------------------------------- 2. the walk */

function touches(room: SampleRoom, d: SampleDoor): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.01;
  const [edgeA, edgeB, lo, hi] = d.vertical ? [room.x, room.x + room.w, room.y, room.y + room.d] : [room.y, room.y + room.d, room.x, room.x + room.w];
  return (near(d.at, edgeA) || near(d.at, edgeB)) && d.from >= lo - 0.01 && d.to <= hi + 0.01;
}

const VENTILATOR_ROOMS = ["tc", "ta", "store", "pooja"];

function roomTests(r: SampleRoom): string[] {
  const doors = DOORS.filter((d) => touches(r, d));
  const shutters = doors.filter((d) => d.kind !== "opening").length;
  const out: string[] = [];
  if (doors.some((d) => d.kind === "main")) out.push("Main door: shuts, locks, and does not swing open or shut by itself (the Matsya Purana, 255.15–16, calls that a fault).");
  if (shutters > 0) out.push(`Doors with a shutter here: ${shutters}. Open, close and lock each one.`);
  if (shutters < doors.length) out.push("Open doorway with no shutter: look at the frame edges and the plaster.");
  if (VENTILATOR_ROOMS.includes(r.id)) out.push("Ventilator: open and shut it.");
  else if (r.id !== "lobby") out.push("Windows, where the room has them: open, close and latch each one.");
  out.push("Switches and sockets: try every switch, light and fan. Test each socket.");
  if (r.id === "tc" || r.id === "ta") {
    out.push("Every tap and the flush run. Every drain empties.");
    out.push("Pour a bucket of water. It must run to the floor trap and leave no pool.");
    out.push("On the upper floor, look at the ceiling below for damp.");
  } else if (r.id === "kitchen") {
    out.push("Sink tap runs and the drain empties. You can cook here.");
    out.push("Pour water on the floor where it may get wet. See where it goes.");
  } else {
    out.push("Floor: look for broken or unfinished tiles.");
  }
  out.push("Walls and ceiling: cracks, damp patches, unfinished paint.");
  return out;
}

export function DefectWalk() {
  const [sel, setSel] = useState("living");
  const [walked, setWalked] = useState<string[]>([]);
  const room = ROOMS.find((r) => r.id === sel) ?? ROOMS[0];
  const size = clearSize(room);
  const isWalked = walked.includes(room.id);
  const all = walked.length === ROOMS.length;

  return (
    <Figure title="The walk, room by room" caption="Tap a room on the plan (or its name). Test what is listed, then mark the room as walked. Both floors have the same rooms, so walk both.">
      <HousePlan width={300} ariaLabel="Plan of one floor of the sample house; tap a room to list its tests">
        {ROOMS.map((r) => (
          <rect
            key={r.id}
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.d}
            fill={walked.includes(r.id) ? GOOD : "#000000"}
            fillOpacity={walked.includes(r.id) ? 0.22 : 0}
            stroke={r.id === sel ? "#ea580c" : "none"}
            strokeWidth={0.45}
            style={{ cursor: "pointer" }}
            onClick={() => setSel(r.id)}
          />
        ))}
      </HousePlan>
      <div className="mt-3 flex flex-wrap justify-center gap-1.5">
        {ROOMS.map((r) => (
          <Button key={r.id} size="sm" variant={r.id === sel ? "primary" : "secondary"} onClick={() => setSel(r.id)}>
            {r.name}
            {walked.includes(r.id) ? " ✓" : ""}
          </Button>
        ))}
      </div>
      <div className="mt-3 rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-700">
        <p className="font-semibold">
          {room.name}: {ftIn(size.w)} × {ftIn(size.d)} inside
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {roomTests(room).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="mt-3">
          <Button size="sm" onClick={() => setWalked((w) => (w.includes(room.id) ? w.filter((x) => x !== room.id) : [...w, room.id]))}>
            {isWalked ? "Undo: not walked yet" : "Mark this room as walked"}
          </Button>
        </div>
      </div>
      <Narration>
        <span style={{ color: all ? GOOD : WARN }}>
          {all
            ? "All rooms of one floor are walked. Now walk the other floor, the stairs, the stair-head room, the terrace and the plot."
            : `${walked.length} of ${ROOMS.length} rooms walked. ${ROOMS.length - walked.length} to go.`}
        </span>
      </Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- 3. five rites on the build */

const RITE_VIEW: Record<string, { upTo: number; parts: SectionPart[]; place: string }> = {
  cord: { upTo: 0, parts: [], place: "The plot is bare. The house is only a set of lines on the ground." },
  pillar: { upTo: 3, parts: ["stub"], place: "The footings are in and the first columns rise to floor level." },
  door: { upTo: 9, parts: ["walls", "roof"], place: "The drawing shows the walls in and the roof on." },
  entry: { upTo: SECTION_LAST, parts: [], place: "The house is finished and checked. The family enters." },
  calm: { upTo: SECTION_LAST, parts: [], place: "The drawing shows the finished house." },
};

export function FiveRites() {
  const [key, setKey] = useState(RITES[0].key);
  const i = Math.max(0, RITES.findIndex((r) => r.key === key));
  const rite = RITES[i];
  const view = RITE_VIEW[rite.key];

  return (
    <Figure title="Five rites, five moments" caption={`Matsya Purana 256.10–11 names ${RITES.length} times for the Vastu worship. Tap each one to see where the house stood at that moment. ${STRUCT_NOTE}`}>
      <div className="flex flex-wrap justify-center gap-1.5">
        {RITES.map((r, n) => (
          <Button key={r.key} size="sm" variant={r.key === key ? "primary" : "secondary"} onClick={() => setKey(r.key)}>
            {n + 1}. {r.name}
          </Button>
        ))}
      </div>
      <div className="mt-3">
        <HouseSection width={340} upTo={view.upTo} highlight={view.parts} />
      </div>
      <Readouts cols={2}>
        <Readout label="Rite" value={`${i + 1} of ${RITES.length}`} sub={rite.sanskrit} />
        <Readout label="Stage in the drawing" value={`${view.upTo + 1} of ${SECTION_STAGES.length}`} sub={SECTION_STAGES[view.upTo].label} />
      </Readouts>
      <Narration>
        <strong>{rite.name}.</strong> Today: {rite.today} {view.place}{" "}
        {rite.lesson === "griha-pravesha" ? (
          <span>This is the lesson you are reading.</span>
        ) : (
          <Link className="underline" href={`/house-construction/${rite.lesson}`}>
            Read: {LESSON_TITLE[rite.lesson]}
          </Link>
        )}
      </Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- 4. which entry is it? */

type Entry = "apurva" | "sapurva" | "dvandva";
const ENTRIES: Entry[] = ["apurva", "sapurva", "dvandva"];
const ENTRY_MEANS: Record<Entry, string> = {
  apurva: "the first entry into a new house",
  sapurva: "a return after a long absence",
  dvandva: "a return after rebuilding or damage",
};
const CASES: { story: string; answer: Entry }[] = [
  { story: "Lakshmi and Ravi have just finished building their first house. No one has lived in it.", answer: "apurva" },
  { story: "A family worked abroad for two years. The house stayed locked. Now they are back.", answer: "sapurva" },
  { story: "A fire damaged a house. It has been rebuilt, and the family is moving back.", answer: "dvandva" },
];

export function WhichEntry() {
  const [picks, setPicks] = useState<(Entry | null)[]>(() => CASES.map(() => null));
  const right = CASES.filter((c, i) => picks[i] === c.answer).length;
  const source = VASTU_AT_STAGE["griha-pravesha"].find((r) => r.rule.startsWith("Three kinds"));

  return (
    <Figure title="Which entry is it?" caption="Read each case and pick the kind of entry. The verdict shows at once.">
      {source && (
        <div className="mb-3 text-sm">
          <VSrcChip src={source.src} /> <span>{source.rule}</span>
        </div>
      )}
      <div className="space-y-3">
        {CASES.map((c, i) => {
          const p = picks[i];
          return (
            <div key={c.story} className="rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-700">
              <p>{c.story}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ENTRIES.map((e) => (
                  <Button key={e} size="sm" variant={p === e ? "primary" : "secondary"} onClick={() => setPicks((all) => all.map((v, j) => (j === i ? e : v)))}>
                    {e}
                  </Button>
                ))}
              </div>
              {p && (
                <p className="mt-2 font-medium" style={{ color: p === c.answer ? GOOD : BAD }} aria-live="polite">
                  {p === c.answer ? `Yes. ${p}: ${ENTRY_MEANS[p]}.` : `Not this one. ${p} means ${ENTRY_MEANS[p]}.`}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <Narration>
        {right} of {CASES.length} correct.
      </Narration>
    </Figure>
  );
}
