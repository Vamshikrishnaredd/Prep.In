"use client";

import { useMemo, useState } from "react";
import { C } from "@/components/viz/colors";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { fmt } from "@/lib/format";

const NEUTRAL = "rgba(127,127,127,0.16)";
const TINT_YELLOW = "rgba(250,204,21,0.30)";
const TINT_RED = "rgba(239,68,68,0.28)";
const TINT_GREEN = "rgba(34,197,94,0.28)";
const rnd = (v: number) => Math.round(v * 1000) / 1000;
const L = (n: number) => String.fromCharCode(64 + n);
const wrap = (n: number) => ((((n - 1) % 26) + 26) % 26) + 1;
const seqN = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
const inputCls =
  "w-full rounded-lg border border-black/20 bg-transparent px-3 py-2 text-base tabular-nums dark:border-white/25";

function diffsOf(r: number[]) {
  return r.slice(1).map((v, i) => v - r[i]);
}
function ratiosOf(r: number[]) {
  return r.slice(1).map((v, i) => (r[i] === 0 ? NaN : v / r[i]));
}

/* ---------------------------------------------------------------- 1. Difference table */

function parse(t: string): number[] {
  return t
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number)
    .filter((v) => Number.isFinite(v))
    .slice(0, 8);
}

function analyse(s: number[]) {
  const rows: number[][] = [s];
  let k = -1;
  for (let lvl = 0; lvl <= 4; lvl++) {
    const r = rows[lvl];
    if (r.length >= 2 && r.every((v) => v === r[0])) {
      k = lvl;
      break;
    }
    if (r.length < 2 || lvl === 4) break;
    rows.push(diffsOf(r));
  }
  const geo =
    k < 0 &&
    s.length >= 3 &&
    s[0] !== 0 &&
    s.every((v, i) => i === 0 || v * s[0] === s[i - 1] * s[1]) &&
    s[1] !== 0;
  const r = geo ? s[1] / s[0] : 0;
  const ext = rows.map((x) => x.slice());
  let next: number | null = null;
  if (k >= 0) {
    ext[k].push(rows[k][0]);
    for (let j = k - 1; j >= 0; j--) ext[j].push(ext[j][ext[j].length - 1] + ext[j + 1][ext[j + 1].length - 1]);
    next = ext[0][ext[0].length - 1];
  } else if (geo) {
    next = s[s.length - 1] * r;
  }
  const maxStep = k >= 0 ? k + 1 : geo ? 1 : 0;
  return { rows, ext, k, geo, r, next, maxStep };
}

const DIFF_PRESETS = [
  { value: "7, 12, 17, 22, 27", label: "+5" },
  { value: "2, 5, 10, 17, 26", label: "n²+1" },
  { value: "1, 8, 27, 64, 125", label: "cubes" },
  { value: "3, 6, 12, 24, 48", label: "×2" },
];
const LEVEL_NAMES = ["Series", "1st diff", "2nd diff", "3rd diff", "4th diff"];

export function DifferenceTable() {
  const [text, setText] = useState("2, 5, 10, 17, 26");
  const [step, setStep] = useState(0);
  const s = useMemo(() => parse(text), [text]);
  const an = useMemo(() => analyse(s), [s]);
  const done = an.maxStep > 0 && step >= an.maxStep;
  const ratios = an.geo ? ratiosOf(s) : [];

  const change = (t: string) => {
    setText(t);
    setStep(0);
  };

  let note = "Type at least 4 numbers. Use commas or spaces.";
  if (s.length >= 3) {
    if (an.k >= 0) {
      note = an.k === 0 ? "Every term is the same." : `The ${LEVEL_NAMES[an.k]} row is constant. That is where the pattern lives.`;
    } else if (an.geo) {
      note = "The differences keep changing, but every ratio is the same. It is a multiply pattern.";
    } else {
      note = "No constant row and no constant ratio. Try more terms, or look for two interleaved series or a ×k+c rule.";
    }
  }

  return (
    <Figure
      title="Difference table builder"
      caption="Build the triangle, find the level that stops changing, then climb back up to get the next term."
      controls={
        <div className="space-y-3">
          <label className="block text-sm font-medium">
            Your series
            <input
              className={inputCls + " mt-1"}
              value={text}
              onChange={(e) => change(e.target.value)}
              inputMode="text"
              aria-label="Series of numbers"
            />
          </label>
          <Segmented
            label="Or pick one"
            options={DIFF_PRESETS}
            value={DIFF_PRESETS.some((p) => p.value === text) ? text : ""}
            onChange={(v) => change(v)}
          />
          <div className="flex gap-2">
            <Button onClick={() => setStep((x) => Math.min(an.maxStep, x + 1))} disabled={an.maxStep === 0 || done}>
              Predict next
            </Button>
            <Button variant="secondary" onClick={() => setStep(0)} disabled={step === 0}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="overflow-x-auto pb-1">
        <div className="min-w-max space-y-1">
          {an.ext.map((row, j) => {
            const baseLen = an.rows[j].length;
            const showNew = an.k >= 0 && step >= an.k - j + 1;
            const cells = row.filter((_, i) => i < baseLen || showNew);
            return (
              <div key={j} className="flex items-center gap-1">
                <span className="w-14 shrink-0 text-xs" style={{ color: C.muted }}>
                  {LEVEL_NAMES[j]}
                </span>
                <div className="flex gap-1" style={{ marginLeft: `${j * 1.5}rem` }}>
                  {cells.map((v, i) => {
                    const isNew = i >= baseLen;
                    const isConst = j === an.k;
                    return (
                      <span
                        key={i}
                        className="inline-flex h-9 w-11 shrink-0 items-center justify-center rounded-md text-sm font-semibold tabular-nums"
                        style={{
                          backgroundColor: isNew ? TINT_GREEN : isConst ? TINT_YELLOW : NEUTRAL,
                          outline: isNew ? `2px solid ${C.green}` : undefined,
                        }}
                      >
                        {rnd(v)}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {an.geo ? (
            <div className="flex items-center gap-1">
              <span className="w-14 shrink-0 text-xs" style={{ color: C.muted }}>
                Ratio
              </span>
              <div className="flex gap-1" style={{ marginLeft: "1.5rem" }}>
                {ratios.concat(step >= 1 ? [an.r] : []).map((v, i) => (
                  <span
                    key={i}
                    className="inline-flex h-9 w-11 shrink-0 items-center justify-center rounded-md text-sm font-semibold tabular-nums"
                    style={{
                      backgroundColor: i >= ratios.length ? TINT_GREEN : TINT_YELLOW,
                      outline: i >= ratios.length ? `2px solid ${C.green}` : undefined,
                    }}
                  >
                    {fmt(v, 2)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
      <Readouts cols={2}>
        <Readout label="Pattern found" value={an.k >= 0 ? LEVEL_NAMES[an.k] + " constant" : an.geo ? "Constant ratio" : "None yet"} color={C.blue} />
        <Readout label="Next term" value={done && an.next !== null ? String(rnd(an.next)) : "?"} color={C.green} />
      </Readouts>
      <Narration>
        {note}
        {an.maxStep > 0 && step === 0 ? " Press Predict next to climb back up." : ""}
        {an.k >= 0 && step > 0 && !done ? ` Step ${step}: copy the constant, then add upward.` : ""}
        {done ? " Each new cell = the cell to its left + the new cell below it." : ""}
      </Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- 2. Pattern gallery */

type Fam = { name: string; terms: number[]; rule: string; tip: string; split?: boolean };

const FAMS: Fam[] = [
  { name: "+k", terms: seqN(7, (i) => 7 + 5 * i), rule: "Add 5 each time.", tip: "1st differences are all equal." },
  { name: "×k", terms: seqN(7, (i) => 3 * 2 ** i), rule: "Multiply by 2 each time.", tip: "Ratios are all equal." },
  {
    name: "×k+c",
    terms: seqN(7, (i) => 3 * 2 ** i + (2 ** i - 1)),
    rule: "Multiply by 2, then add 1.",
    tip: "Differences double: 4, 8, 16, 32 ...",
  },
  { name: "n²+k", terms: seqN(7, (i) => (i + 2) ** 2 + 1), rule: "n² + 1 for n = 2, 3, 4, ...", tip: "Differences are odd numbers going up by 2." },
  { name: "n³−k", terms: seqN(7, (i) => (i + 1) ** 3 - 1), rule: "n³ − 1 for n = 1, 2, 3, ...", tip: "Look for 1, 8, 27, 64, 125 hiding behind the numbers." },
  { name: "Primes", terms: [2, 3, 5, 7, 11, 13, 17], rule: "Prime numbers in order.", tip: "Gaps are uneven. Think of primes first." },
  {
    name: "Two series",
    terms: seqN(7, (i) => (i % 2 === 0 ? 2 + i : 50 - 5 * ((i - 1) / 2))),
    rule: "Odd places: 2, 4, 6, 8 (+2). Even places: 50, 45, 40 (−5).",
    tip: "Numbers jump up and down? Split into odd and even places.",
    split: true,
  },
  {
    name: "Fibonacci",
    terms: (() => {
      const t = [1, 2];
      while (t.length < 7) t.push(t[t.length - 1] + t[t.length - 2]);
      return t;
    })(),
    rule: "Each term = sum of the two before it.",
    tip: "Differences repeat the series itself.",
  },
  { name: "n²+n", terms: seqN(7, (i) => (i + 1) ** 2 + (i + 1)), rule: "n × (n+1): 1×2, 2×3, 3×4, ...", tip: "Products of two neighbours. Differences: 4, 6, 8, 10 ..." },
];

export function PatternGallery() {
  const [sel, setSel] = useState(0);
  const [guess, setGuess] = useState("");
  const [shown, setShown] = useState(false);
  const fam = FAMS[sel];
  const answer = fam.terms[6];
  const given = fam.terms.slice(0, 6);
  const right = guess.trim() !== "" && Number(guess) === answer;
  const diffs = diffsOf(fam.terms);

  const pickFam = (i: number) => {
    setSel(i);
    setGuess("");
    setShown(false);
  };

  return (
    <Figure
      title="Pattern gallery: guess first, then see the rule"
      caption="Pick a family. Type your guess for the missing term before you reveal."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {FAMS.map((f, i) => (
              <button
                key={f.name}
                type="button"
                onClick={() => pickFam(i)}
                className="rounded-full border px-3 py-1 text-sm font-medium"
                style={{
                  borderColor: i === sel ? C.blue : "rgba(127,127,127,0.4)",
                  backgroundColor: i === sel ? "rgba(59,130,246,0.18)" : "transparent",
                }}
              >
                {f.name}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <label className="block flex-1 text-sm font-medium">
              Your guess for ?
              <input
                className={inputCls + " mt-1"}
                value={guess}
                onChange={(e) => {
                  setGuess(e.target.value);
                  setShown(false);
                }}
                inputMode="numeric"
                aria-label="Your guess"
              />
            </label>
            <Button onClick={() => setShown(true)}>{guess.trim() === "" ? "Reveal" : "Check"}</Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {given.map((v, i) => (
          <span
            key={i}
            className="inline-flex h-10 min-w-11 items-center justify-center rounded-md px-2 text-base font-semibold tabular-nums"
            style={{
              backgroundColor: shown && fam.split ? (i % 2 === 0 ? "rgba(59,130,246,0.30)" : "rgba(249,115,22,0.30)") : NEUTRAL,
            }}
          >
            {v}
          </span>
        ))}
        <span
          className="inline-flex h-10 min-w-11 items-center justify-center rounded-md px-2 text-base font-bold tabular-nums"
          style={{
            backgroundColor: shown ? (guess.trim() === "" ? TINT_YELLOW : right ? TINT_GREEN : TINT_RED) : TINT_YELLOW,
            outline: `2px solid ${shown ? (right ? C.green : C.yellow) : C.yellow}`,
          }}
        >
          {shown ? answer : "?"}
        </span>
      </div>
      {shown ? (
        <>
          <Readouts cols={2}>
            <Readout label="Answer" value={String(answer)} color={C.green} sub={guess.trim() === "" ? undefined : right ? "Your guess is right" : "Your guess: " + guess}
            />
            <Readout label="Family" value={fam.name} color={C.blue} />
          </Readouts>
          <Narration>
            <strong>Rule:</strong> {fam.rule} <strong>Clue:</strong> {fam.tip}
            {fam.split ? " Blue = odd places, orange = even places." : ` Differences: ${diffs.slice(0, 5).join(", ")} ...`}
          </Narration>
        </>
      ) : (
        <Narration>Look at the gaps between terms. Do they stay the same, double, grow by 2, or jump up and down?</Narration>
      )}
    </Figure>
  );
}

/* ---------------------------------------------------------------- 3. Wrong term */

type Scene = { series: number[]; wrong: number; right: number; rule: string };
function scene(good: number[], wrong: number, val: number, rule: string): Scene {
  const series = good.slice();
  const right = series[wrong];
  series[wrong] = val;
  return { series, wrong, right, rule };
}
const SCENES: Scene[] = [
  scene(seqN(7, (i) => 3 + 4 * i), 4, 20, "Add 4 each time."),
  scene(seqN(6, (i) => 2 ** (i + 1)), 4, 30, "Double each time."),
  scene(seqN(7, (i) => (i + 1) ** 2), 4, 24, "Perfect squares 1², 2², 3² ..."),
  scene([5, 11, 23, 47, 95, 191], 3, 46, "Multiply by 2, add 1."),
];

export function WrongTermHunt() {
  const [idx, setIdx] = useState(0);
  const [tries, setTries] = useState<number[]>([]);
  const sc = SCENES[idx];
  const found = tries.includes(sc.wrong);
  const d1 = diffsOf(sc.series);
  const d2 = diffsOf(d1);
  const rt = ratiosOf(sc.series);
  const w = sc.wrong;
  const hit = (level: number, i: number) => {
    if (!found) return false;
    if (level === 1) return i === w - 1 || i === w;
    if (level === 2) return i >= w - 2 && i <= w;
    return i === w - 1 || i === w;
  };

  return (
    <Figure
      title="Find the wrong term"
      caption="One number does not fit. Tap the one you think is wrong. The difference rows then show the break."
      controls={
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              setIdx((x) => (x + 1) % SCENES.length);
              setTries([]);
            }}
          >
            Next series
          </Button>
          <span className="self-center text-sm" style={{ color: C.muted }}>
            Series {idx + 1} of {SCENES.length}
          </span>
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {sc.series.map((v, i) => {
          const tapped = tries.includes(i);
          const good = tapped && i === w;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setTries((t) => (t.includes(i) ? t : [...t, i]))}
              className="inline-flex h-10 min-w-11 items-center justify-center rounded-md px-2 text-base font-semibold tabular-nums"
              style={{
                backgroundColor: good ? TINT_GREEN : tapped ? TINT_RED : NEUTRAL,
                outline: good ? `2px solid ${C.green}` : tapped ? `2px solid ${C.red}` : undefined,
              }}
              aria-label={`Term ${i + 1}: ${v}`}
            >
              {v}
            </button>
          );
        })}
      </div>
      {tries.length > 0 ? (
        <div className="mt-3 overflow-x-auto">
          <div className="min-w-max space-y-1">
            {[
              { name: "1st diff", vals: d1, level: 1, ind: 0 },
              { name: "2nd diff", vals: d2, level: 2, ind: 1.5 },
              { name: "Ratio", vals: rt, level: 3, ind: 0 },
            ].map((r) => (
              <div key={r.name} className="flex items-center gap-1">
                <span className="w-14 shrink-0 text-xs" style={{ color: C.muted }}>
                  {r.name}
                </span>
                <div className="flex gap-1" style={{ marginLeft: `${r.ind}rem` }}>
                  {r.vals.map((v, i) => (
                    <span
                      key={i}
                      className="inline-flex h-8 w-11 shrink-0 items-center justify-center rounded-md text-sm tabular-nums"
                      style={{ backgroundColor: hit(r.level, i) ? TINT_RED : NEUTRAL }}
                    >
                      {Number.isFinite(v) ? fmt(v, 2) : "-"}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <Narration>
        {found
          ? `Yes. ${sc.series[w]} breaks the pattern: it should be ${sc.right}. Rule: ${sc.rule} Red cells show where the differences go wrong.`
          : tries.length > 0
            ? "Not that one. Look at the rows above: which differences or ratios look odd? Try again."
            : "Tap a number. Do not worry about being right, the rows will guide you."}
      </Narration>
    </Figure>
  );
}

/* ---------------------------------------------------------------- 4. Letters */

const EJOTY = [5, 10, 15, 20, 25];
type Path = { pos: number[]; color: string; labels?: string[]; dash?: boolean };

function Strip({ paths }: { paths: Path[] }) {
  const cell = 22;
  const cx = (p: number) => rnd((p - 1) * cell + cell / 2);
  return (
    <div className="min-w-0">
      <svg viewBox="0 0 572 128" className="w-full" role="img" aria-label="Alphabet strip A to Z with letter positions">
        {Array.from({ length: 26 }, (_, i) => {
          const p = i + 1;
          const mark = EJOTY.includes(p);
          return (
            <g key={p}>
              <rect
                x={i * cell + 1}
                y={80}
                width={cell - 2}
                height={28}
                rx={4}
                fill={mark ? "rgba(250,204,21,0.35)" : "rgba(127,127,127,0.16)"}
              />
              <text x={cx(p)} y={99} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
                {L(p)}
              </text>
              <text x={cx(p)} y={122} textAnchor="middle" fontSize={9} fill={C.muted}>
                {p}
              </text>
            </g>
          );
        })}
        {paths.map((path, pi) =>
          path.pos.map((p, k) => {
            const dot = <circle key={`d${pi}-${k}`} cx={cx(p)} cy={76} r={3.5} fill={path.color} />;
            if (k === 0) return dot;
            const x1 = cx(path.pos[k - 1]);
            const x2 = cx(p);
            const dist = Math.abs(x2 - x1);
            const rise = Math.min(100, dist * 0.9 + 14 + pi * 8);
            const ctrlY = rnd(76 - rise);
            const midX = rnd((x1 + x2) / 2);
            const apexY = rnd(76 - rise / 2);
            return (
              <g key={`a${pi}-${k}`}>
                <path
                  d={`M ${x1} 76 Q ${midX} ${ctrlY} ${x2} 76`}
                  fill="none"
                  stroke={path.color}
                  strokeWidth={2}
                  strokeDasharray={path.dash ? "5 3" : undefined}
                />
                {dot}
                {path.labels?.[k - 1] ? (
                  <text x={midX} y={rnd(apexY - 3)} textAnchor="middle" fontSize={11} fontWeight={700} fill={path.color}>
                    {path.labels[k - 1]}
                  </text>
                ) : null}
              </g>
            );
          }),
        )}
      </svg>
    </div>
  );
}

type Mode = "jumps" | "groups" | "blanks";
const BLANK_SETS = [
  { unit: "abc", len: 12, blanks: [1, 5, 9] },
  { unit: "aab", len: 12, blanks: [2, 4, 10] },
  { unit: "abbc", len: 12, blanks: [2, 5, 10] },
];

export function LetterSeries() {
  const [mode, setMode] = useState<Mode>("jumps");
  const [start, setStart] = useState(2);
  const [stepSz, setStepSz] = useState(3);
  const [grow, setGrow] = useState(false);
  const [a, setA] = useState(1);
  const [b, setB] = useState(26);
  const [sa, setSa] = useState(1);
  const [sb, setSb] = useState(-1);
  const [bset, setBset] = useState(0);
  const [fills, setFills] = useState<Record<number, string>>({});
  const [active, setActive] = useState<number | null>(null);

  // jumps
  const jumpPos: number[] = [start];
  const jumpLabels: string[] = [];
  for (let k = 0; k < 5; k++) {
    const st = stepSz + (grow ? k : 0);
    jumpPos.push(wrap(jumpPos[k] + st));
    jumpLabels.push((st >= 0 ? "+" : "") + st);
  }
  // groups
  const gA = seqN(5, (k) => wrap(a + k * sa));
  const gB = seqN(5, (k) => wrap(b + k * sb));
  // blanks
  const bs = BLANK_SETS[bset];
  const full = seqN(bs.len, (i) => bs.unit[i % bs.unit.length]);
  const letters = Array.from(new Set(bs.unit.split(""))).concat("d");
  const allRight = bs.blanks.every((i) => fills[i] === full[i]);

  const modeControls =
    mode === "jumps" ? (
      <ControlGrid cols={1}>
        <Slider label="Start letter" value={start} onChange={setStart} min={1} max={26} step={1} format={(v) => `${L(v)} (${v})`} />
        <Slider label="Jump each time" value={stepSz} onChange={setStepSz} min={-5} max={8} step={1} format={(v) => (v > 0 ? `+${v}` : String(v))} />
        <Toggle label="Jump grows by 1 each time" checked={grow} onChange={setGrow} />
      </ControlGrid>
    ) : mode === "groups" ? (
      <ControlGrid cols={1}>
        <Slider label="First letter starts at" value={a} onChange={setA} min={1} max={26} step={1} format={(v) => `${L(v)} (${v})`} />
        <Slider label="Second letter starts at" value={b} onChange={setB} min={1} max={26} step={1} format={(v) => `${L(v)} (${v})`} />
        <Slider label="First letter moves" value={sa} onChange={setSa} min={-3} max={3} step={1} format={(v) => (v > 0 ? `+${v}` : String(v))} />
        <Slider label="Second letter moves" value={sb} onChange={setSb} min={-3} max={3} step={1} format={(v) => (v > 0 ? `+${v}` : String(v))} />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setA(1);
            setB(26);
            setSa(1);
            setSb(-1);
          }}
        >
          Preset: AZ, BY, CX
        </Button>
      </ControlGrid>
    ) : (
      <div className="flex flex-wrap gap-2">
        {BLANK_SETS.map((_, i) => (
          <Button
            key={i}
            variant={i === bset ? "primary" : "secondary"}
            size="sm"
            onClick={() => {
              setBset(i);
              setFills({});
              setActive(null);
            }}
          >
            Puzzle {i + 1}
          </Button>
        ))}
      </div>
    );

  return (
    <Figure
      title="Letter series on the A to Z strip"
      caption="Yellow cells are E, J, O, T, Y (positions 5, 10, 15, 20, 25): your landmarks."
      controls={
        <div className="space-y-3">
          <Segmented
            options={[
              { value: "jumps", label: "Jumps" },
              { value: "groups", label: "Groups" },
              { value: "blanks", label: "Blanks" },
            ]}
            value={mode}
            onChange={(v) => setMode(v as Mode)}
          />
          {modeControls}
        </div>
      }
    >
      {mode === "jumps" ? (
        <>
          <Strip paths={[{ pos: jumpPos, color: C.blue, labels: jumpLabels }]} />
          <div className="flex flex-wrap gap-1.5">
            {jumpPos.slice(0, 5).map((p, i) => (
              <span key={i} className="inline-flex h-10 min-w-11 flex-col items-center justify-center rounded-md px-2 text-sm font-bold" style={{ backgroundColor: NEUTRAL }}>
                {L(p)}
                <span className="text-[10px] font-normal" style={{ color: C.muted }}>{p}</span>
              </span>
            ))}
            <span className="inline-flex h-10 min-w-11 items-center justify-center rounded-md px-2 text-base font-bold" style={{ backgroundColor: TINT_YELLOW, outline: `2px solid ${C.yellow}` }}>
              ?
            </span>
          </div>
          <Readouts cols={2}>
            <Readout label="Next letter" value={`${L(jumpPos[5])} (${jumpPos[5]})`} color={C.green} />
            <Readout label="Rule" value={grow ? `+${stepSz}, +${stepSz + 1}, ...` : `${stepSz > 0 ? "+" : ""}${stepSz} each time`} color={C.blue} />
          </Readouts>
          <Narration>Turn letters into numbers, find the jump, then turn back. Past Z the strip wraps round to A.</Narration>
        </>
      ) : mode === "groups" ? (
        <>
          <Strip
            paths={[
              { pos: gA, color: C.blue },
              { pos: gB, color: C.orange, dash: true },
            ]}
          />
          <div className="flex flex-wrap gap-1.5">
            {gA.slice(0, 4).map((p, i) => (
              <span key={i} className="inline-flex h-10 min-w-14 flex-col items-center justify-center rounded-md px-2 text-sm font-bold" style={{ backgroundColor: NEUTRAL }}>
                {L(p) + L(gB[i])}
                <span className="text-[10px] font-normal" style={{ color: C.muted }}>{p}+{gB[i]}={p + gB[i]}</span>
              </span>
            ))}
            <span className="inline-flex h-10 min-w-14 items-center justify-center rounded-md px-2 text-base font-bold" style={{ backgroundColor: TINT_YELLOW, outline: `2px solid ${C.yellow}` }}>
              ?
            </span>
          </div>
          <Readouts cols={2}>
            <Readout label="Next group" value={L(gA[4]) + L(gB[4])} color={C.green} />
            <Readout label="Positions add up to" value={gA.every((p, i) => p + gB[i] === gA[0] + gB[0]) ? String(gA[0] + gB[0]) : "not constant"} color={C.blue} sub="27 means mirror letters" />
          </Readouts>
          <Narration>Follow each letter on its own. Blue line = first letters, orange dashed = second letters. Mirror pairs always add to 27.</Narration>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-1">
            {full.map((ch, i) => {
              const isBlank = bs.blanks.includes(i);
              const f = fills[i];
              const ok = f === ch;
              return isBlank ? (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActive(i)}
                  className="inline-flex h-10 w-9 items-center justify-center rounded-md font-mono text-lg font-bold"
                  style={{
                    backgroundColor: f ? (ok ? TINT_GREEN : TINT_RED) : TINT_YELLOW,
                    outline: `2px solid ${active === i ? C.blue : f ? (ok ? C.green : C.red) : C.yellow}`,
                  }}
                  aria-label={`Blank at place ${i + 1}`}
                >
                  {f ?? "_"}
                </button>
              ) : (
                <span key={i} className="inline-flex h-10 w-9 items-center justify-center rounded-md font-mono text-lg font-semibold" style={{ backgroundColor: NEUTRAL }}>
                  {ch}
                </span>
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm" style={{ color: C.muted }}>
              {active === null ? "Tap a yellow blank, then a letter:" : `Fill place ${active + 1} with:`}
            </span>
            {letters.map((ch) => (
              <Button
                key={ch}
                variant="secondary"
                size="sm"
                disabled={active === null}
                onClick={() => {
                  if (active !== null) setFills((f) => ({ ...f, [active]: ch }));
                }}
              >
                {ch}
              </Button>
            ))}
          </div>
          <Narration>
            {allRight
              ? `All correct. The block "${bs.unit}" repeats every ${bs.unit.length} places. Find the block from the stretch with no blanks, then copy it.`
              : "Find the short block that repeats. Look at a stretch with no blanks, then use the block to fill each gap."}
          </Narration>
        </>
      )}
    </Figure>
  );
}

/* ---------------------------------------------------------------- 5. Drill */

type Rng = Parameters<typeof ri>[0];

function genSeries(rng: Rng) {
  const t = ri(rng, 0, 7);
  if (t === 0) {
    const a = ri(rng, 3, 30);
    const d = ri(rng, 3, 9);
    const s = seqN(5, (i) => a + i * d);
    const ans = a + 5 * d;
    const ch = choices(rng, ans, [ans + 1, ans - 1, ans + d, ans - d]);
    return {
      prompt: `What comes next? ${s.join(", ")}, ?`,
      ...ch,
      solution: `Each gap is ${d}. Next = ${s[4]} + ${d} = ${ans}.`,
      shortcut: "Equal gaps: add the gap to the last term.",
    };
  }
  if (t === 1) {
    const a = ri(rng, 1, 5);
    const r = ri(rng, 2, 4);
    const s = seqN(4, (i) => a * r ** i);
    const ans = a * r ** 4;
    const ch = choices(rng, ans, [s[3] + (s[3] - s[2]), ans + r, ans - r, s[3] * (r + 1)]);
    return {
      prompt: `What comes next? ${s.join(", ")}, ?`,
      ...ch,
      solution: `Each term is ${r} times the one before (${s[1]} ÷ ${s[0]} = ${r}). Next = ${s[3]} × ${r} = ${ans}.`,
      shortcut: "Gaps keep growing? Test the ratio.",
    };
  }
  if (t === 2) {
    const x0 = ri(rng, 1, 5);
    const k = ri(rng, 2, 3);
    const c = ri(rng, 1, 4);
    const s = [x0];
    for (let i = 0; i < 3; i++) s.push(s[i] * k + c);
    const ans = s[3] * k + c;
    const ch = choices(rng, ans, [s[3] * k, ans + 1, ans - 1, s[3] * k + 2 * c]);
    return {
      prompt: `What comes next? ${s.join(", ")}, ?`,
      ...ch,
      solution: `${s[0]} × ${k} + ${c} = ${s[1]}, ${s[1]} × ${k} + ${c} = ${s[2]}. So next = ${s[3]} × ${k} + ${c} = ${ans}.`,
      shortcut: "Gaps grow but ratios are not equal? Try ×k then ±c.",
    };
  }
  if (t === 3) {
    const n0 = ri(rng, 2, 6);
    const kk = pick(rng, [-1, 1, 2, -2, 3]);
    const s = seqN(5, (i) => (n0 + i) ** 2 + kk);
    const ans = (n0 + 5) ** 2 + kk;
    const ch = choices(rng, ans, [(n0 + 5) ** 2, ans - 2, ans + 2, ans + 2 * n0]);
    return {
      prompt: `What comes next? ${s.join(", ")}, ?`,
      ...ch,
      solution: `${kk >= 0 ? `Subtract ${kk}` : `Add ${-kk}`} to each term: ${s.map((v) => v - kk).join(", ")} are squares (${n0}², ${n0 + 1}², ...). Next = ${n0 + 5}² ${kk >= 0 ? "+" : "−"} ${Math.abs(kk)} = ${ans}.`,
      shortcut: "Gaps are odd numbers rising by 2? Squares.",
    };
  }
  if (t === 4) {
    const a = ri(rng, 2, 9);
    const p = ri(rng, 2, 5);
    const b = ri(rng, 40, 60);
    const q = ri(rng, 3, 6);
    const s = seqN(6, (i) => (i % 2 === 0 ? a + p * (i / 2) : b - q * ((i - 1) / 2)));
    const ans = a + 3 * p;
    const ch = choices(rng, ans, [b - 3 * q, ans + p, ans - p, ans + 1]);
    return {
      prompt: `What comes next? ${s.join(", ")}, ?`,
      ...ch,
      solution: `Odd places: ${s[0]}, ${s[2]}, ${s[4]} (+${p}). Even places: ${s[1]}, ${s[3]}, ${s[5]} (−${q}). The 7th term is an odd place: ${s[4]} + ${p} = ${ans}.`,
      shortcut: "Up-down jumps: split into two series. Count which place is missing.",
    };
  }
  if (t === 5) {
    const a = ri(rng, 2, 15);
    const d = ri(rng, 3, 8);
    const w = ri(rng, 1, 4);
    const good = seqN(6, (i) => a + i * d);
    const bad = good[w] + pick(rng, [1, -1, 2, -2]);
    const s = good.slice();
    s[w] = bad;
    const others = s.filter((_, i) => i !== w);
    const ch = choices(rng, bad, [others[0], others[2], others[4]]);
    return {
      prompt: `One number is wrong. Which one? ${s.join(", ")}`,
      ...ch,
      solution: `The gap should be ${d} every time. ${bad} breaks it; it should be ${good[w]}.`,
      shortcut: "Take first differences; the wrong term spoils two neighbouring gaps.",
    };
  }
  if (t === 6) {
    const s0 = ri(rng, 1, 5);
    const d = ri(rng, 2, 4);
    const s = seqN(4, (i) => s0 + i * d);
    const pos = s0 + 4 * d;
    const ch = choices<string>(rng, L(pos), [L(pos + 1), L(pos - 1), L(pos + 2), L(pos - 2), L(s0 + 5 * d)]);
    return {
      prompt: `What comes next? ${s.map(L).join(", ")}, ?`,
      ...ch,
      solution: `Positions: ${s.join(", ")}. Jump = +${d}. Next position = ${s[3]} + ${d} = ${pos}, which is ${L(pos)}.`,
      shortcut: "Letters to numbers first. Use E, J, O, T, Y as landmarks.",
    };
  }
  const a = ri(rng, 1, 6);
  const shown = seqN(3, (i) => L(a + i) + L(27 - (a + i)));
  const ans = L(a + 3) + L(24 - a);
  const ch = choices<string>(rng, ans, [
    L(a + 3) + L(25 - a),
    L(a + 4) + L(24 - a),
    L(a + 2) + L(25 - a),
    L(a + 4) + L(23 - a),
    L(a + 3) + L(23 - a),
  ]);
  return {
    prompt: `What comes next? ${shown.join(", ")}, ?`,
    ...ch,
    solution: `First letters go forward: ${L(a)}, ${L(a + 1)}, ${L(a + 2)}, ${L(a + 3)}. Second letters go back: ${L(27 - a)}, ${L(26 - a)}, ${L(25 - a)}, ${L(24 - a)}. Next group = ${ans}.`,
    shortcut: "Mirror letters: the two positions always add up to 27.",
  };
}

export function SeriesDrill() {
  return <PracticeDrill generate={genSeries} title="Series drill" caption="Mixed numbers and letters. Aim for under 40 seconds a question." />;
}
