"use client";

import { useState } from "react";
import { HouseSection, SECTION_STAGES, type SectionPart } from "@/components/build/house-section";
import { Button } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { DRAWINGS, LESSON_TITLE, RITES, STAGES, stageWeeks, type LessonSlug } from "@/lib/build/rules";
import { COLUMNS, GRID_SIZE, LEVELS, OPEN_SPACE, STRUCT, STRUCT_NOTE, TANK } from "@/lib/build/sample";
import { ftIn } from "@/lib/vastu/rules";

/* ------------------------------------------------------------------ 1. the house grows */

/** One entry for each drawing stage of SECTION_STAGES, in the same order. */
const GROW: { built: string; lesson: LessonSlug; hot: SectionPart[] }[] = [
  { built: "Nothing yet. The faint lines show what is coming.", lesson: "marking-out", hot: [] },
  {
    built: `${COLUMNS.length} pits, one for each column, each ${ftIn(STRUCT.footingFt)} square and ${ftIn(STRUCT.pitDepthFt)} deep. The cut shows three of them.`,
    lesson: "foundation",
    hot: ["pit"],
  },
  {
    built: `A ${STRUCT.pccIn} inch bed of lean (weak, low-cement) concrete in each pit. On it sits a footing: a concrete pad ${ftIn(STRUCT.footingThickFt)} thick.`,
    lesson: "foundation",
    hot: ["pcc", "footing"],
  },
  {
    built: `Short columns rise from the footings. The plinth beam ties them together at floor level, ${ftIn(LEVELS.floor)} above the ground.`,
    lesson: "columns-and-plinth",
    hot: ["stub", "plinthBeam"],
  },
  { built: "Earth goes back into the pits and under the floor. It is rammed (beaten hard), and a concrete bed is laid on top.", lesson: "columns-and-plinth", hot: ["fill", "floor"] },
  { built: `The ground-floor columns, ${STRUCT.columnIn[0]} × ${STRUCT.columnIn[1]} inches in the sample.`, lesson: "slab-and-beams", hot: ["gcol"] },
  { built: `Beams and a ${STRUCT.slabIn} inch slab. Its top is the first floor, ${ftIn(LEVELS.firstFloor)} above the ground.`, lesson: "slab-and-beams", hot: ["gslab"] },
  { built: "The columns carry on upwards for the first floor.", lesson: "upper-floors-and-terrace", hot: ["fcol"] },
  { built: `The roof beams and roof slab, ${ftIn(LEVELS.roof)} above the ground. The frame is now complete, and there is still no brick wall.`, lesson: "upper-floors-and-terrace", hot: ["roof"] },
  { built: "Now the brick walls fill the spaces, with sills under the windows and lintels (short beams) over the openings.", lesson: "walls-and-doors", hot: ["walls"] },
  {
    built: `A parapet (low wall round the roof) ${ftIn(LEVELS.parapetTop - LEVELS.roof)} high. The ${TANK.litres.toLocaleString("en-IN")} litre tank stands over the south-west.`,
    lesson: "upper-floors-and-terrace",
    hot: ["parapet", "tank"],
  },
  { built: "Plaster, floors, doors, windows and paint. Then the final checks and the house-warming.", lesson: "finishes", hot: [] },
];

export function HouseGrows() {
  const st = useStepper(SECTION_STAGES.length, { interval: 1600 });
  const stage = SECTION_STAGES[st.i];
  const g = GROW[st.i];
  return (
    <Figure
      title="The house grows"
      caption={`Press the arrows and watch what is added (orange). ${STRUCT_NOTE}`}
      controls={<StepControls stepper={st} />}
    >
      <HouseSection upTo={st.i} highlight={g.hot} ghost />
      <Readouts cols={2}>
        <Readout label={`Picture ${st.i + 1} of ${SECTION_STAGES.length}`} value={<span className="text-[15px] leading-snug">{stage.label}</span>} />
        <Readout label="Lesson that covers it" value={<span className="text-[15px] leading-snug">{LESSON_TITLE[g.lesson]}</span>} />
      </Readouts>
      <Narration>{g.built}</Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 2. stage timeline */

const MAX_WEEKS = Math.max(...STAGES.map((s) => s.weeks[1]));
const toMonths = (w: number) => ((w * 12) / 52).toFixed(1);
const range = (a: number | string, b: number | string) => (String(a) === String(b) ? `${a}` : `${a} to ${b}`);
const barPct = (w: number) => `${((w / MAX_WEEKS) * 100).toFixed(2)}%`;

export function StageTimeline() {
  const [i, setI] = useState(0);
  const s = STAGES[i];
  const so = STAGES.slice(0, i + 1);
  const low = so.reduce((t, x) => t + x.weeks[0], 0);
  const high = so.reduce((t, x) => t + x.weeks[1], 0);
  const all = stageWeeks();
  return (
    <Figure
      title={`The ${STAGES.length} stages and their weeks`}
      caption="Tap a stage. The dark bar is the least time, the pale part is the extra it may take. The totals add the stages one after another; on a real site some overlap. Where a Vastu note rests on a source, it names the kind in a few words; the lesson for that stage gives the rule in full."
    >
      <div className="flex flex-col gap-1">
        {STAGES.map((x, k) => (
          <button
            key={x.id}
            type="button"
            onClick={() => setI(k)}
            aria-pressed={k === i}
            className={`rounded-lg border px-2.5 py-1.5 text-left ${k === i ? "border-indigo-500 bg-indigo-50" : "border-zinc-200 bg-white hover:bg-zinc-50"}`}
          >
            <span className="flex items-baseline justify-between gap-2 text-[13px] leading-snug">
              <span className="min-w-0 text-zinc-800">
                {k + 1}. {x.title}
              </span>
              <span className="shrink-0 tabular-nums text-zinc-500">{range(x.weeks[0], x.weeks[1])} wk</span>
            </span>
            <span className="relative mt-1 block h-2 overflow-hidden rounded-full bg-zinc-100">
              <span className="absolute inset-y-0 left-0 rounded-full bg-indigo-200" style={{ width: barPct(x.weeks[1]) }} />
              <span className="absolute inset-y-0 left-0 rounded-full bg-indigo-500" style={{ width: barPct(x.weeks[0]) }} />
            </span>
          </button>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="This stage" value={`${range(s.weeks[0], s.weeks[1])} wk`} />
        <Readout label="Total up to here" value={`${range(low, high)} wk`} sub={`${range(toMonths(low), toMonths(high))} months`} />
        <Readout label="Whole list" value={`${range(all[0], all[1])} wk`} sub={`${range(toMonths(all[0]), toMonths(all[1]))} months`} />
      </Readouts>
      <Narration>
        <strong>Work:</strong> {s.work}
        <br />
        <strong>Vastu:</strong> {s.vastu}
        <br />
        <strong>Your check:</strong> {s.check}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 3. which drawing answers it */

const QUESTIONS: { q: string; drawing: string; then: string }[] = [
  { q: "How deep is the footing?", drawing: "Footing and column drawings", then: `The sample's pits are ${ftIn(STRUCT.pitDepthFt)} deep, as an illustration. Your engineer fixes your depth from the soil.` },
  {
    q: "How far is the house from the boundary?",
    drawing: "Site plan",
    then: `In the sample: north ${ftIn(OPEN_SPACE.N)}, east ${ftIn(OPEN_SPACE.E)}, south ${ftIn(OPEN_SPACE.S)}, west ${ftIn(OPEN_SPACE.W)}.`,
  },
  { q: "Where is the bedroom light switch?", drawing: "Electrical drawing", then: "Check it against your furniture plan before plaster, so no switch hides behind a door or a wardrobe." },
  { q: "How many bars go in this beam?", drawing: "Beam, slab and staircase drawings", then: "Count the bars on site against this drawing before the concrete is poured." },
  { q: "Which way does the drain slope, and how much?", drawing: "Plumbing drawing", then: "A drain needs a steady slope (the fall), so that water and solids move along." },
  {
    q: "Where are the centres of the columns?",
    drawing: "Centre-line drawing",
    then: `The sample's outer column centres make a rectangle ${ftIn(GRID_SIZE.w)} × ${ftIn(GRID_SIZE.d)}. It is the rectangle that is pegged on the ground.`,
  },
];

export function WhichDrawing() {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const q = QUESTIONS[i];
  const right = picked === q.drawing;
  const answer = DRAWINGS.find((d) => d.name === q.drawing);
  const chosen = DRAWINGS.find((d) => d.name === picked);
  const next = () => {
    setI((i + 1) % QUESTIONS.length);
    setPicked(null);
  };
  return (
    <Figure title="Which drawing answers it?" caption="Read the question, then tap the drawing you would open. You will learn who draws it.">
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">
          Question {i + 1} of {QUESTIONS.length}
        </div>
        <div className="mt-1 text-[16px] font-semibold text-zinc-900">{q.q}</div>
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {DRAWINGS.map((d) => {
          const mine = picked === d.name;
          const cls = mine
            ? right
              ? "border-green-600 bg-green-50 text-green-900"
              : "border-red-500 bg-red-50 text-red-900"
            : picked && d.name === q.drawing
              ? "border-green-600 bg-white text-green-900"
              : "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50";
          return (
            <button key={d.name} type="button" onClick={() => setPicked(d.name)} aria-pressed={mine} className={`rounded-lg border px-3 py-2 text-left text-[13.5px] leading-snug ${cls}`}>
              {d.name}
            </button>
          );
        })}
      </div>
      <Narration>
        {picked === null || !answer || !chosen ? (
          "Tap a drawing."
        ) : right ? (
          <>
            <strong>Right.</strong> {answer.shows} Drawn by: {answer.by}. {q.then}
          </>
        ) : (
          <>
            <strong>Not this one.</strong> On the {chosen.name.toLowerCase()} you find this: {chosen.shows} Open the <strong>{answer.name.toLowerCase()}</strong> instead. Drawn by: {answer.by}.
          </>
        )}
      </Narration>
      <div>
        <Button onClick={next} disabled={picked === null} variant="primary" size="sm">
          Next question
        </Button>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ 4. the five rites on the road */

export function FiveRites() {
  const [key, setKey] = useState(RITES[0].key);
  const rite = RITES.find((r) => r.key === key) ?? RITES[0];
  const at = STAGES.findIndex((s) => s.lesson === rite.lesson);
  return (
    <Figure title="The five rites on the road" caption="Tap a rite. The orange stage on the road is where this track places it. The numbers in the dots count the rites joined to a stage.">
      <div className="flex flex-wrap gap-1.5">
        {RITES.map((r, k) => (
          <button
            key={r.key}
            type="button"
            onClick={() => setKey(r.key)}
            aria-pressed={r.key === key}
            className={`rounded-full border px-3 py-1.5 text-[13px] ${r.key === key ? "border-orange-500 bg-orange-50 text-orange-900" : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"}`}
          >
            {k + 1}. {r.name}
          </button>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="Sanskrit name" value={<span className="text-[16px]">{rite.sanskrit}</span>} />
        <Readout label="Stage on the road" value={`${at + 1} of ${STAGES.length}`} sub={STAGES[at]?.title} />
        <Readout label="Lesson" value={<span className="text-[14px] leading-snug">{LESSON_TITLE[rite.lesson]}</span>} />
      </Readouts>
      <Narration>
        <strong>Today:</strong> {rite.today}
      </Narration>
      <ol className="flex flex-col gap-1">
        {STAGES.map((s, k) => {
          const count = RITES.filter((r) => r.lesson === s.lesson && STAGES.findIndex((x) => x.lesson === r.lesson) === k).length;
          const on = k === at;
          return (
            <li key={s.id} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 text-[13px] leading-snug ${on ? "border-orange-500 bg-orange-50 font-semibold text-orange-900" : "border-zinc-200 bg-white text-zinc-600"}`}>
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${count ? "bg-orange-500 text-white" : "bg-zinc-100 text-zinc-400"}`}
                aria-label={count ? `${count} ${count === 1 ? "rite" : "rites"}` : "no rite"}
              >
                {count || "·"}
              </span>
              <span className="min-w-0">{s.title}</span>
            </li>
          );
        })}
      </ol>
    </Figure>
  );
}
