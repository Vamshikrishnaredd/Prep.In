"use client";

import { useState } from "react";
import { C, diverging, textOn } from "@/components/viz/colors";
import { Button, Segmented, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Arrow, Dot, Label, Plot } from "@/components/viz/plot";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { sigmoid, softmax } from "@/lib/stats";

/* All numbers on this page come from tiny hand-made toy models, not from a real language model. */

const percent = (p: number) => `${(100 * p).toFixed(1)}%`;
/** Multiply and add: the score of one list of numbers against another. */
const multiplyAdd = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0);

/* ---------- (a) logit lens: the note after every layer ---------- */

const WORDS = ["a", "Rome", "Paris"];
const WORD_COLORS = [C.aqua, C.orange, C.blue];
const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [-1, 1],
];
const NOTES = [
  [2, 0],
  [1, 2],
  [-1, 2],
];
const LAYER_STORY = [
  "After layer 1 the best guess is the filler word “a”. The note has not found a city yet.",
  "After layer 2 the note has turned towards cities. “Rome” leads: the right kind of word, but the wrong one.",
  "After layer 3 “Paris” leads. This is the only reading a normal model would actually print.",
];

export function NoteByLayer() {
  const st = useStepper(NOTES.length, { interval: 1600 });
  const note = NOTES[st.i];
  const scores = DIRECTIONS.map((d) => multiplyAdd(d, note));
  const probs = softmax(scores);
  const top = probs.indexOf(Math.max(...probs));

  return (
    <Figure
      title="Read the note after every layer"
      caption="Toy model made for this page. “The Eiffel Tower is in ___”, with 3 possible words and a note of 2 numbers."
      controls={<StepControls stepper={st} />}
    >
      <p className="mb-2 text-sm">
        Press Play or step forward. The black arrow is the note. The coloured arrows are the three words. Watch which bar is longest.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Plot x={[-2.5, 2.5]} y={[-1, 3]} width={360} height={300} equal axes="origin" ariaLabel="The note and one direction for each word in a plane">
          {(s) => (
            <>
              {DIRECTIONS.map((d, k) => (
                <g key={WORDS[k]}>
                  <Arrow s={s} to={[d[0], d[1]]} color={WORD_COLORS[k]} />
                  <Label s={s} x={d[0]} y={d[1]} dy={-8} anchor="middle" color={WORD_COLORS[k]}>
                    {WORDS[k]}
                  </Label>
                </g>
              ))}
              {NOTES.slice(0, st.i).map((n, k) => (
                <Dot key={k} s={s} x={n[0]} y={n[1]} r={4} color={C.faint} />
              ))}
              <Arrow s={s} to={[note[0], note[1]]} color={C.ink} />
              <Label s={s} x={note[0]} y={note[1]} dy={-10} anchor="middle" color={C.ink}>
                note
              </Label>
            </>
          )}
        </Plot>
        <div className="flex flex-col justify-center gap-3">
          <p className="text-sm font-medium">
            Layer {st.i + 1} of 3 · note = ({note[0]}, {note[1]})
          </p>
          {WORDS.map((w, k) => (
            <div key={w}>
              <div className="flex justify-between text-sm">
                <span>
                  {w} <span className="opacity-70">(score {scores[k]})</span>
                </span>
                <span className="tabular-nums">{percent(probs[k])}</span>
              </div>
              <div className="h-3 rounded bg-zinc-500/15">
                <div className="h-3 rounded" style={{ width: `${(100 * probs[k]).toFixed(2)}%`, backgroundColor: WORD_COLORS[k] }} />
              </div>
            </div>
          ))}
          <p className="text-sm">
            Top word now: <strong>{WORDS[top]}</strong>
          </p>
        </div>
      </div>
      <Narration>{LAYER_STORY[st.i]}</Narration>
    </Figure>
  );
}

/* ---------- (b) attention: two patterns, one answer ---------- */

const TOKENS = ["The", "Eiffel", "Tower", "is", "in"];
/** How much "this is the Eiffel Tower" each word's note carries. Earlier layers copied it from "Eiffel". */
const CARRIES = [0, 4, 4, 4, 0];
/** Where each word looks. Only earlier words and itself. */
const EARLIER_ROWS = [[1], [0.2, 0.8], [0.05, 0.75, 0.2], [0.05, 0.15, 0.6, 0.2]];
const LAST_ROW = {
  A: [0.05, 0.7, 0.1, 0.05, 0.1],
  B: [0.1, 0.05, 0.4, 0.4, 0.05],
};
type PatternKey = keyof typeof LAST_ROW;

function parisChance(attention: number[], blank: number) {
  // Blanking "Eiffel" also removes the copies of its information in the later words.
  const carried = CARRIES.map((v, i) => (blank === 1 || i === blank ? 0 : v));
  return sigmoid(multiplyAdd(attention, carried) - 1);
}

export function AttentionTwoWays() {
  const [looker, setLooker] = useState(4);
  const [pattern, setPattern] = useState<PatternKey>("A");
  const [blank, setBlank] = useState(-1);

  const row = looker === 4 ? LAST_ROW[pattern] : EARLIER_ROWS[looker];
  const chance = parisChance(LAST_ROW[pattern], blank);
  const before = parisChance(LAST_ROW[pattern], -1);
  const change = chance - before;

  return (
    <Figure
      title="Two very different attention patterns, one answer"
      caption="Toy model made for this page: one head, and the chance of “Paris” against “Rome”. Blanking keeps the attention fixed and empties that word's note."
      controls={
        <Segmented<PatternKey>
          label="Attention pattern of the last word"
          options={[
            { value: "A", label: "Pattern A" },
            { value: "B", label: "Pattern B" },
          ]}
          value={pattern}
          onChange={setPattern}
        />
      }
    >
      <p className="mb-2 text-sm">Tap a word to see where it looks. Then switch the pattern and watch the answer.</p>
      <div className="flex flex-wrap gap-1.5">
        {TOKENS.map((t, i) => (
          <Button key={t} size="sm" variant={i === looker ? "primary" : "secondary"} onClick={() => setLooker(i)}>
            {t}
          </Button>
        ))}
      </div>
      <p className="mt-3 text-sm font-medium">“{TOKENS[looker]}” takes its information from:</p>
      <div className="mt-1 space-y-1">
        {TOKENS.map((t, i) => {
          const a = i < row.length ? row[i] : 0;
          return (
            <div key={t} className="flex items-center gap-2 text-sm">
              <span className={i === blank ? "w-14 line-through opacity-50" : "w-14"}>{t}</span>
              <div className="h-4 flex-1 rounded bg-zinc-500/15">
                <div className="h-4 rounded" style={{ width: `${(100 * a).toFixed(2)}%`, backgroundColor: C.violet }} />
              </div>
              <span className="w-10 text-right tabular-nums">{Math.round(100 * a)}%</span>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-sm font-medium">Now test a word: blank it out and see whether the answer really changes.</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        <Button size="sm" variant={blank === -1 ? "primary" : "secondary"} onClick={() => setBlank(-1)}>
          keep all
        </Button>
        {TOKENS.map((t, i) => (
          <Button key={t} size="sm" variant={blank === i ? "primary" : "secondary"} onClick={() => setBlank(i)}>
            blank {t}
          </Button>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="Chance of “Paris”" value={percent(chance)} color={C.blue} />
        <Readout label="Last word looks at “Eiffel”" value={`${Math.round(100 * LAST_ROW[pattern][1])}%`} color={C.violet} />
        <Readout
          label="Effect of blanking"
          value={blank === -1 ? "none yet" : Math.abs(change) < 0.0005 ? "no change" : `${(100 * change).toFixed(1)} points`}
        />
      </Readouts>
      <Narration>
        {blank === -1
          ? `Answer unchanged: pattern A and pattern B both give ${percent(before)} for “Paris”, although they look at very different words.`
          : blank === 1
            ? `Without “Eiffel” the chance falls to ${percent(chance)}, even in pattern B, which gives that word only 5%.`
            : Math.abs(change) < 0.0005
              ? `Blanking “${TOKENS[blank]}” changes nothing in this pattern.`
              : `Blanking “${TOKENS[blank]}” moves the chance from ${percent(before)} to ${percent(chance)}.`}
      </Narration>
    </Figure>
  );
}

/* ---------- (c) activation patching ---------- */

const RUN1_WORDS = ["The", "Eiffel", "Tower", "is", "in"];
const RUN2_WORDS = ["The", "Roman", "Colos\u00adseum", "is", "in"];
const RUN1_START = [0, 1, 1, 0, 0];
const RUN2_START = [0, -1, -1, 0, 0];
const ROW_NAMES = ["start", "layer 1", "layer 2", "layer 3", "layer 4"];

type Patch = { layer: number; pos: number };

/** The toy network. Layer 1 joins the name at position 2; layer 3 carries it to the last word. */
function runNetwork(start: number[], patch: Patch | null, donor: number[][] | null) {
  const grid: number[][] = [];
  for (let layer = 0; layer < ROW_NAMES.length; layer++) {
    const before = layer === 0 ? start : grid[layer - 1];
    const row = [...before];
    if (layer === 1) row[2] = before[2] + before[1];
    if (layer === 3) row[4] = before[4] + before[2];
    if (patch && donor && patch.layer === layer) row[patch.pos] = donor[layer][patch.pos];
    grid.push(row);
  }
  return grid;
}

const parisFrom = (grid: number[][]) => sigmoid(2 * grid[grid.length - 1][4]);

const RUN1 = runNetwork(RUN1_START, null, null);
const RUN2 = runNetwork(RUN2_START, null, null);
const EVERY_PATCH = RUN2.map((row, layer) => row.map((_, pos) => parisFrom(runNetwork(RUN2_START, { layer, pos }, RUN1))));

const signedNumber = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");

function GridHeader({ words }: { words: string[] }) {
  return (
    <div className="grid grid-cols-[3rem_repeat(5,minmax(0,1fr))] gap-1">
      <span />
      {words.map((w, i) => (
        <span key={i} className="text-center text-[10px] leading-tight">
          {w}
        </span>
      ))}
    </div>
  );
}

export function PatchLab() {
  const [patch, setPatch] = useState<Patch | null>(null);
  const [all, setAll] = useState(false);
  const grid = runNetwork(RUN2_START, patch, RUN1);
  const chance = parisFrom(grid);
  const verdict = chance > 0.9 ? "flipped to Paris" : chance > 0.4 ? "undecided" : "still Rome";

  return (
    <Figure
      title="Copy one inner number and see if the answer flips"
      caption="Toy network made for this page. Positive numbers lean to Paris, negative ones to Rome. The answer is read from the last word after layer 4."
      controls={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setAll((v) => !v)}>
            {all ? "Hide results" : "Try all 25 cells"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPatch(null)}>
            Reset
          </Button>
        </div>
      }
    >
      <p className="mb-3 text-sm">Tap a cell in run 2. It receives the number from the same cell of run 1. Find the cells that flip the answer.</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-sm font-medium">Run 1 (answer: Paris)</p>
          <GridHeader words={RUN1_WORDS} />
          {RUN1.map((row, layer) => (
            <div key={layer} className="mt-1 grid grid-cols-[3rem_repeat(5,minmax(0,1fr))] gap-1">
              <span className="self-center text-[10px]">{ROW_NAMES[layer]}</span>
              {row.map((v, pos) => {
                const bg = diverging(v / 2);
                const chosen = patch?.layer === layer && patch.pos === pos;
                return (
                  <div
                    key={pos}
                    className={chosen ? "rounded py-2 text-center text-xs ring-2 ring-violet-500" : "rounded py-2 text-center text-xs"}
                    style={{ backgroundColor: bg, color: textOn(bg) }}
                  >
                    {signedNumber(v)}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">Run 2 (answer: Rome)</p>
          <GridHeader words={RUN2_WORDS} />
          {grid.map((row, layer) => (
            <div key={layer} className="mt-1 grid grid-cols-[3rem_repeat(5,minmax(0,1fr))] gap-1">
              <span className="self-center text-[10px]">{ROW_NAMES[layer]}</span>
              {row.map((v, pos) => {
                const bg = diverging(v / 2);
                const chosen = patch?.layer === layer && patch.pos === pos;
                const effect = EVERY_PATCH[layer][pos];
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setPatch({ layer, pos })}
                    aria-label={`Patch ${ROW_NAMES[layer]}, word ${pos + 1}`}
                    className={chosen ? "rounded py-2 text-center text-xs ring-2 ring-violet-500" : "rounded py-2 text-center text-xs"}
                    style={{
                      backgroundColor: bg,
                      color: textOn(bg),
                      outline: all && effect > 0.4 ? `3px ${effect > 0.9 ? "solid" : "dashed"} ${C.green}` : "none",
                      outlineOffset: "-3px",
                    }}
                  >
                    {signedNumber(v)}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4">
        <div className="flex justify-between text-sm">
          <span>Run 2: chance of “Paris”</span>
          <span className="tabular-nums">{percent(chance)}</span>
        </div>
        <div className="h-4 rounded bg-zinc-500/15">
          <div className="h-4 rounded" style={{ width: `${(100 * chance).toFixed(2)}%`, backgroundColor: C.blue }} />
        </div>
      </div>
      <Narration>
        {all
          ? "Solid green border: copying that cell alone flips the answer. Dashed: it only gets halfway. The important cells sit at the subject word early, then at the last word."
          : patch
            ? `Copied ${ROW_NAMES[patch.layer]} of word ${patch.pos + 1} (“${RUN1_WORDS[patch.pos]}” in run 1): the answer is ${verdict}.`
            : `Nothing copied yet. Run 2 says “Paris” with only ${percent(chance)}.`}
      </Narration>
    </Figure>
  );
}

/* ---------- (d) superposition: 5 ideas in 2 numbers ---------- */

const IDEAS = ["cat", "rain", "money", "bridge", "music"];
const IDEA_COLORS = [C.blue, C.orange, C.aqua, C.magenta, C.violet];
const IDEA_DIRS = IDEAS.map((_, k) => {
  const angle = ((90 + 72 * k) * Math.PI) / 180;
  return [Math.round(Math.cos(angle) * 1000000) / 1000000, Math.round(Math.sin(angle) * 1000000) / 1000000];
});

const sumOf = (set: number[]) => set.reduce((acc, k) => [acc[0] + IDEA_DIRS[k][0], acc[1] + IDEA_DIRS[k][1]], [0, 0]);

/** Every way to have at most two ideas on: none, one, or a pair. */
const SMALL_SETS: number[][] = [
  [],
  ...IDEAS.map((_, i) => [i]),
  ...IDEAS.flatMap((_, i) => IDEAS.map((__, j) => [i, j]).filter(([a, b]) => a < b)),
];

function sparseRead(point: number[]) {
  const miss = (set: number[]) => Math.hypot(sumOf(set)[0] - point[0], sumOf(set)[1] - point[1]);
  return SMALL_SETS.reduce((best, set) => (miss(set) < miss(best) - 1e-4 ? set : best));
}

/** Two decimals, without printing "-0.00". */
const two = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);

const names = (set: number[]) => (set.length ? set.map((k) => IDEAS[k]).join(", ") : "nothing");

export function TooManyIdeas() {
  const [on, setOn] = useState([true, false, false, false, false]);
  const [sparse, setSparse] = useState(false);
  const truth = IDEAS.map((_, k) => k).filter((k) => on[k]);
  const point = sumOf(truth);
  const scores = IDEA_DIRS.map((d) => multiplyAdd(d, point));
  const read = sparse ? sparseRead(point) : IDEAS.map((_, k) => k).filter((k) => scores[k] > 0.5);
  const right = read.join() === truth.join();

  return (
    <Figure
      title="Five ideas squeezed into two numbers"
      caption="Toy made for this page. Each idea is an arrow of length 1. The dot is the sum of the arrows that are on."
      controls={<Toggle label="Sparse reader (assume at most 2 ideas are on)" checked={sparse} onChange={setSparse} />}
    >
      <p className="mb-2 text-sm">Switch ideas on and off. Check whether the reader can tell which ones you chose. Then try the sparse reader.</p>
      <div className="flex flex-wrap gap-1.5">
        {IDEAS.map((idea, k) => (
          <Button key={idea} size="sm" variant={on[k] ? "primary" : "secondary"} onClick={() => setOn((prev) => prev.map((v, i) => (i === k ? !v : v)))}>
            {idea}
          </Button>
        ))}
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Plot x={[-2, 2]} y={[-2, 2]} width={340} height={340} equal axes="origin" ariaLabel="Five idea arrows and the dot that is the sum of the arrows that are on">
          {(s) => (
            <>
              {IDEA_DIRS.map((d, k) => (
                <g key={IDEAS[k]} opacity={on[k] ? 1 : 0.35}>
                  <Arrow s={s} to={[d[0], d[1]]} color={IDEA_COLORS[k]} />
                  <Label s={s} x={1.3 * d[0]} y={1.3 * d[1]} dy={4} anchor="middle" color={IDEA_COLORS[k]}>
                    {IDEAS[k]}
                  </Label>
                </g>
              ))}
              <Dot s={s} x={point[0]} y={point[1]} r={7} color={C.ink} />
            </>
          )}
        </Plot>
        <div className="flex flex-col justify-center gap-1 text-sm">
          <p className="font-medium">
            The note: ({two(point[0])}, {two(point[1])})
          </p>
          {IDEAS.map((idea, k) => (
            <div key={idea} className="flex justify-between gap-2">
              <span style={{ color: IDEA_COLORS[k] }}>{idea}</span>
              <span className="tabular-nums">
                {sparse ? "" : `score ${two(scores[k])} → `}
                {read.includes(k) ? "ON" : "off"}
              </span>
            </div>
          ))}
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="You switched on" value={names(truth)} />
        <Readout label="Reader says" value={names(read)} />
        <Readout label="Verdict" value={right ? "correct" : "wrong"} color={right ? C.green : C.red} />
      </Readouts>
      <Narration>
        {sparse
          ? truth.length <= 2
            ? "With at most two ideas on, the sparse reader finds exactly the right ones."
            : "Three or more ideas break the assumption. No small set fits, so the reader is wrong. Sparsity is the price of squeezing."
          : right
            ? "The simple reader (score above 0.5 means on) is right here."
            : "The arrows overlap, so ideas leak into each other's scores and the simple reader is fooled."}
      </Narration>
    </Figure>
  );
}
