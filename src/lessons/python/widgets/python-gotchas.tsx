"use client";

import { useId, useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { CodePane, OutputPane } from "./_shared-a";

const P = [C.blue, C.orange, C.aqua, C.magenta, C.violet, C.green];

/* ------------------------------------------------------------------ */
/* Figure 1: predict the output                                        */
/* ------------------------------------------------------------------ */

/** [name, what it points at, colour index] -- same colour means the same object. */
type Bind = readonly [string, string, number];
type Frame = { line: number; note: string; binds: readonly Bind[] };
type Gotcha = {
  id: string;
  title: string;
  code: readonly string[];
  options: readonly string[];
  answer: number;
  out: string;
  why: string;
  fix: string;
  frames: readonly Frame[];
};

const GOTCHAS: readonly Gotcha[] = [
  {
    id: "mutable-default",
    title: "Mutable default",
    code: ["def add(x, bag=[]):", "    bag.append(x)", "    return bag", "add(1); add(2)", "print(add(3))"],
    options: ["[3]", "[1, 2, 3]", "[1, 2]", "TypeError"],
    answer: 1,
    out: "[1, 2, 3]",
    why: "A default is built once, when def runs, and kept on the function. Every call without a bag shares that one list.",
    fix: "Use bag=None and make the list inside: if bag is None: bag = [].",
    frames: [
      { line: 1, note: "def runs once. The [] default is built now and kept on the function.", binds: [["add.__defaults__[0]", "[]", 0]] },
      { line: 4, note: "add(1): no bag handed in, so bag is the kept list. append changes that list.", binds: [["bag", "[1]", 0], ["add.__defaults__[0]", "[1]", 0]] },
      { line: 4, note: "add(2): the same list again, now [1, 2]. Nothing was emptied between calls.", binds: [["bag", "[1, 2]", 0], ["add.__defaults__[0]", "[1, 2]", 0]] },
      { line: 5, note: "add(3) appends to that same list and returns it: [1, 2, 3].", binds: [["bag", "[1, 2, 3]", 0], ["add.__defaults__[0]", "[1, 2, 3]", 0]] },
    ],
  },
  {
    id: "late-binding",
    title: "Functions made in a loop",
    code: ["fns = []", "for i in range(3):", "    fns.append(lambda: i)", "print([f() for f in fns])"],
    options: ["[0, 1, 2]", "[3, 3, 3]", "[2, 2, 2]", "NameError"],
    answer: 2,
    out: "[2, 2, 2]",
    why: "lambda makes a small function with no name. It remembers the name i, not the value. It looks i up when called, after the loop has ended.",
    fix: "Save the value now with a default: lambda i=i: i. functools.partial also works.",
    frames: [
      { line: 3, note: "There are three separate functions, but all of them read the one name i.", binds: [["fns[0]", "lambda: reads i", 2], ["fns[1]", "lambda: reads i", 3], ["fns[2]", "lambda: reads i", 4], ["i", "0 (so far)", 1]] },
      { line: 2, note: "The loop ends with i = 2. range(3) gives 0, 1, 2, so i is never 3.", binds: [["fns[0]", "lambda: reads i", 2], ["fns[1]", "lambda: reads i", 3], ["fns[2]", "lambda: reads i", 4], ["i", "2", 1]] },
      { line: 4, note: "Only now are the functions called. Each looks up i and finds 2.", binds: [["f() for fns[0]", "2", 1], ["f() for fns[1]", "2", 1], ["f() for fns[2]", "2", 1]] },
    ],
  },
  {
    id: "shallow-copy",
    title: "Shallow copy",
    code: ["a = [[1, 2], [3, 4]]", "b = a.copy()", "b[0].append(9)", "b.append([5])", "print(a)"],
    options: ["[[1, 2], [3, 4]]", "[[1, 2], [3, 4], [5]]", "[[1, 2, 9], [3, 4], [5]]", "[[1, 2, 9], [3, 4]]"],
    answer: 3,
    out: "[[1, 2, 9], [3, 4]]",
    why: "copy() builds a new outer list with the same inner lists. Changing an inner list shows through both names. Adding to the outer list does not.",
    fix: "Use copy.deepcopy(a) when the items can change and you need your own copy.",
    frames: [
      { line: 1, note: "One outer list holds two inner lists.", binds: [["a", "outer list", 0], ["a[0]", "[1, 2]", 1], ["a[1]", "[3, 4]", 2]] },
      { line: 2, note: "b is a new outer list, but b[0] and b[1] point at the same inner lists as a.", binds: [["a", "outer list", 0], ["b", "new outer list", 3], ["a[0] and b[0]", "[1, 2]", 1], ["a[1] and b[1]", "[3, 4]", 2]] },
      { line: 3, note: "b[0] is a shared inner list, so a shows the 9 too.", binds: [["a", "outer list", 0], ["b", "new outer list", 3], ["a[0] and b[0]", "[1, 2, 9]", 1], ["a[1] and b[1]", "[3, 4]", 2]] },
      { line: 4, note: "append on b changes only b's outer list. a has no third item.", binds: [["a", "outer list (2 items)", 0], ["b", "new outer list (3 items)", 3], ["a[0] and b[0]", "[1, 2, 9]", 1], ["a[1] and b[1]", "[3, 4]", 2], ["b[2]", "[5]", 4]] },
      { line: 5, note: "print(a) shows the 9 but not the [5].", binds: [["a", "[[1, 2, 9], [3, 4]]", 0]] },
    ],
  },
  {
    id: "is-vs-eq",
    title: "is vs ==",
    code: ['a = int("256"); b = int("256")', 'c = int("257"); d = int("257")', "print(a is b, c is d)"],
    options: ["True True", "True False", "False False", "False True"],
    answer: 1,
    out: "True False",
    why: "is asks for the same object. CPython (the usual Python) keeps one object for each int from -5 to 256. Here each larger int is made new. This is an inner detail, not a language rule.",
    fix: "Use == for values. Keep is for one-of-a-kind objects: x is None, x is True.",
    frames: [
      { line: 1, note: "int('256') hands back the ready-made 256, so a and b are the same object.", binds: [["a", "int 256 (cached)", 0], ["b", "int 256 (cached)", 0]] },
      { line: 2, note: "257 has no ready-made object, so each call makes a new one. Same value, two objects.", binds: [["c", "int 257 (object #1)", 1], ["d", "int 257 (object #2)", 2]] },
      { line: 3, note: "a is b is True, c is d is False. Meanwhile c == d is True.", binds: [["a is b", "True", 5], ["c is d", "False", 3], ["c == d", "True", 5]] },
    ],
  },
  {
    id: "mutate-while-iterating",
    title: "Mutating while iterating",
    code: ["nums = [2, 4, 6, 7]", "for n in nums:", "    if n % 2 == 0:", "        nums.remove(n)", "print(nums)"],
    options: ["[7]", "[]", "[4, 7]", "RuntimeError"],
    answer: 2,
    out: "[4, 7]",
    why: "The loop walks by position number. Removing an item shifts the rest left, so the next one is skipped. Dicts and sets raise RuntimeError here. Lists give no warning.",
    fix: "Loop over a copy (for n in nums[:]) or build a new list: [n for n in nums if n % 2].",
    frames: [
      { line: 2, note: "The loop will visit position 0, 1, 2 and so on of this one list.", binds: [["nums", "[2, 4, 6, 7]", 0], ["index", "0", 1], ["n", "2", 2]] },
      { line: 4, note: "n % 2 is what is left after dividing by 2, so 0 means even. 2 is removed. 4 moves to position 0.", binds: [["nums", "[4, 6, 7]", 0], ["index", "0", 1], ["n", "2", 2]] },
      { line: 2, note: "The loop moves to position 1 and finds 6. The 4 was jumped over.", binds: [["nums", "[4, 6, 7]", 0], ["index", "1", 1], ["n", "6", 2]] },
      { line: 4, note: "6 is removed, leaving [4, 7].", binds: [["nums", "[4, 7]", 0], ["index", "1", 1], ["n", "6", 2]] },
      { line: 2, note: "The next position is 2, but the list has 2 items, so the loop ends. The 4 survived.", binds: [["nums", "[4, 7]", 0], ["index", "2 (out of range)", 1]] },
    ],
  },
  {
    id: "chained-comparison",
    title: "Chained comparisons",
    code: ["print(5 > 3 > 1, 1 < 3 > 2, 3 > 2 > 2)"],
    options: ["False False False", "True True False", "True False False", "SyntaxError"],
    answer: 1,
    out: "True True False",
    why: "a < b < c means (a < b) and (b < c), with b worked out once. Python does not compare the first True or False with c.",
    fix: "Chaining is useful: 0 <= x < n reads like maths. Do not chain unrelated signs, as in a == b in c.",
    frames: [
      { line: 1, note: "5 > 3 > 1 means (5 > 3) and (3 > 1): True and True.", binds: [["5 > 3", "True", 5], ["3 > 1", "True", 5], ["5 > 3 > 1", "True", 5]] },
      { line: 1, note: "1 < 3 > 2 means (1 < 3) and (3 > 2): True and True. The two signs can differ.", binds: [["1 < 3", "True", 5], ["3 > 2", "True", 5], ["1 < 3 > 2", "True", 5]] },
      { line: 1, note: "3 > 2 > 2 means (3 > 2) and (2 > 2): True and False.", binds: [["3 > 2", "True", 5], ["2 > 2", "False", 3], ["3 > 2 > 2", "False", 3]] },
    ],
  },
  {
    id: "round-and-floats",
    title: "round() and decimals",
    code: ["print(round(0.5), round(1.5), round(2.5), 0.1 + 0.2)"],
    options: ["1 2 3 0.3", "0 2 2 0.3", "1 2 3 0.30000000000000004", "0 2 2 0.30000000000000004"],
    answer: 3,
    out: "0 2 2 0.30000000000000004",
    why: "round() sends an exact half to the even neighbour. This is banker's rounding. Also, 0.1 and 0.2 are stored only nearly, so their sum lands just above the stored 0.3.",
    fix: "Compare decimals with math.isclose. Use decimal.Decimal when you need school-style rounding rules.",
    frames: [
      { line: 1, note: "0.5, 1.5 and 2.5 are stored exactly, so each is a true half. round goes to the even neighbour.", binds: [["round(0.5)", "0 (0 is even)", 0], ["round(1.5)", "2 (2 is even)", 1], ["round(2.5)", "2 (2 is even)", 1]] },
      { line: 1, note: "0.1 and 0.2 are stored a little high. Their sum is not the number stored for 0.3, which is a little low.", binds: [["0.1", "0.1000000000000000055...", 2], ["0.2", "0.2000000000000000111...", 3], ["0.1 + 0.2", "0.3000000000000000444...", 4], ["0.3", "0.2999999999999999889...", 5]] },
      { line: 1, note: "Python prints enough digits to tell this number apart from 0.3, so the extra 4 shows.", binds: [["0.1 + 0.2", "0.30000000000000004", 4], ["0.1 + 0.2 == 0.3", "False", 3]] },
    ],
  },
  {
    id: "tuple-iadd",
    title: "Tuple += list",
    code: ["t = ([1], 2)", "try:", "    t[0] += [99]", "except TypeError:", "    pass", "print(t)"],
    options: ["([1], 2)", "([1, 99], 2)", "([99], 2)", "TypeError traceback, prints nothing"],
    answer: 1,
    out: "([1, 99], 2)",
    why: "t[0] += x reads, adds, then stores. The adding changes the list. The storing into the tuple raises TypeError. Both happen.",
    fix: "Use t[0].extend([99]). It adds to the list and never stores into the tuple.",
    frames: [
      { line: 1, note: "A tuple holds a list and a number. The tuple cannot change, but the list inside can.", binds: [["t", "tuple (2 items)", 0], ["t[0]", "[1]", 1], ["t[1]", "2", 2]] },
      { line: 3, note: "Step 1 of t[0] += [99]: read t[0]. Python now holds the list under a spare name, temp.", binds: [["t", "tuple (2 items)", 0], ["t[0] and temp", "[1]", 1], ["t[1]", "2", 2]] },
      { line: 3, note: "Step 2: the list's += (called __iadd__) adds 99 to the list itself. The change is done.", binds: [["t", "tuple (2 items)", 0], ["t[0] and temp", "[1, 99]", 1], ["t[1]", "2", 2]] },
      { line: 3, note: "Step 3: store temp back as t[0]. A tuple does not allow that: TypeError.", binds: [["t", "tuple (2 items)", 0], ["t[0] and temp", "[1, 99]", 1], ["error", "TypeError raised", 3]] },
      { line: 5, note: "The except block catches the error, but it cannot undo the change.", binds: [["t", "tuple (2 items)", 0], ["t[0]", "[1, 99]", 1], ["t[1]", "2", 2]] },
      { line: 6, note: "print(t) shows the changed list inside the same tuple.", binds: [["t", "([1, 99], 2)", 0]] },
    ],
  },
];

function BindPanel({ binds }: { binds: readonly Bind[] }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3">
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Names and things (same colour = same thing)</div>
      <div className="space-y-1.5">
        {binds.map(([name, text, col], k) => (
          <div key={`${name}-${k}`} className="flex items-center gap-2 font-mono text-[12.5px]">
            <span className="min-w-0 shrink-0 text-zinc-800">{name}</span>
            <span aria-hidden className="text-zinc-400">
              {"→"}
            </span>
            <span
              className="rounded-md border px-2 py-0.5 text-zinc-900"
              style={{ borderColor: P[col % P.length], backgroundColor: mix(P[col % P.length], "#ffffff", 0.82) }}
            >
              {text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Reveal({ g, picked }: { g: Gotcha; picked: number }) {
  const st = useStepper(g.frames.length);
  const f = g.frames[st.i];
  const ok = picked === g.answer;
  return (
    <div className="mt-4 space-y-3">
      <div
        className={`rounded-xl border px-3.5 py-2.5 text-sm ${ok ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-rose-300 bg-rose-50 text-rose-900"}`}
      >
        <div className="font-semibold">{ok ? "Correct." : `Not quite. You picked ${g.options[picked]}.`}</div>
        <div className="mt-1">{g.why}</div>
        <div className="mt-1 text-[13px] opacity-80">Fix: {g.fix}</div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-3">
          <CodePane lines={g.code} active={f.line} tone="indigo" title="Step through it" />
          <OutputPane lines={[g.out]} label="Real CPython output" />
        </div>
        <div className="space-y-3">
          <BindPanel binds={f.binds} />
          <Narration>{f.note}</Narration>
          <StepControls stepper={st} />
        </div>
      </div>
    </div>
  );
}

export function PredictGame() {
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>(() => GOTCHAS.map(() => null));
  const g = GOTCHAS[idx];
  const picked = picks[idx];
  const answered = picks.filter((p) => p !== null).length;
  const score = picks.filter((p, k) => p === GOTCHAS[k].answer).length;
  const done = answered === GOTCHAS.length;

  function pick(o: number) {
    setPicks((prev) => (prev[idx] === null ? prev.map((p, k) => (k === idx ? o : p)) : prev));
  }

  return (
    <Figure
      title="Predict the output"
      caption="Read the code, pick an answer, then step through what Python does."
      controls={
        <div className="flex flex-wrap items-center gap-1.5">
          {GOTCHAS.map((x, k) => {
            const p = picks[k];
            const state = p === null ? "bg-white text-zinc-600 border-zinc-300" : p === x.answer ? "bg-emerald-100 text-emerald-800 border-emerald-400" : "bg-rose-100 text-rose-800 border-rose-400";
            return (
              <button
                key={x.id}
                type="button"
                onClick={() => setIdx(k)}
                aria-label={`Snippet ${k + 1}: ${x.title}`}
                className={`h-8 w-8 rounded-lg border text-xs font-semibold ${state} ${k === idx ? "ring-2 ring-indigo-500" : ""}`}
              >
                {k + 1}
              </button>
            );
          })}
          <span className="ml-auto text-sm font-semibold text-zinc-700">
            Score {score} / {GOTCHAS.length}
          </span>
        </div>
      }
    >
      <div className="text-sm font-semibold text-zinc-800">
        {idx + 1}. {g.title}
      </div>
      <div className="mt-2 grid gap-3 md:grid-cols-2">
        <CodePane lines={g.code} active={null} title="What does this print?" />
        <div className="grid content-start gap-2" role="group" aria-label="Answer options">
          {g.options.map((o, k) => {
            let cls = "border-zinc-300 bg-white text-zinc-800 hover:border-indigo-400 hover:bg-indigo-50";
            if (picked !== null) {
              if (k === g.answer) cls = "border-emerald-400 bg-emerald-50 text-emerald-900";
              else if (k === picked) cls = "border-rose-400 bg-rose-50 text-rose-900";
              else cls = "border-zinc-200 bg-zinc-50 text-zinc-400";
            }
            return (
              <button
                key={o}
                type="button"
                disabled={picked !== null}
                onClick={() => pick(k)}
                className={`rounded-lg border px-3 py-2 text-left font-mono text-[13px] transition-colors ${cls}`}
              >
                {o}
              </button>
            );
          })}
        </div>
      </div>
      {picked !== null && <Reveal key={g.id} g={g} picked={picked} />}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" disabled={idx === 0} onClick={() => setIdx((i) => Math.max(0, i - 1))}>
          Previous
        </Button>
        <Button variant="primary" size="sm" disabled={idx === GOTCHAS.length - 1} onClick={() => setIdx((i) => Math.min(GOTCHAS.length - 1, i + 1))}>
          Next snippet
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setPicks(GOTCHAS.map(() => null))}>
          Reset game
        </Button>
        {done && (
          <span className="text-sm text-zinc-700">
            Finished: {score} of {GOTCHAS.length}.{" "}
            {score === GOTCHAS.length ? "Interview ready." : score >= 5 ? "Good. Read again the ones you missed." : "Step through the red ones again."}
          </span>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: mutable default argument, call by call                    */
/* ------------------------------------------------------------------ */

const BUG_CODE = ["def add(x, bag=[]):", "    bag.append(x)", "    return bag"];
const FIX_CODE = ["def add(x, bag=None):", "    if bag is None:", "        bag = []", "    bag.append(x)", "    return bag"];

export function MutableDefaultCalls() {
  const [mode, setMode] = useState<"bug" | "fix">("bug");
  const [n, setN] = useState(0);
  const [stale, setStale] = useState(false);
  const bug = mode === "bug";
  const rows = Array.from({ length: n }, (_, k) => {
    const returned = bug ? Array.from({ length: k + 1 }, (_, j) => j + 1) : [k + 1];
    const now = bug ? Array.from({ length: n }, (_, j) => j + 1) : [k + 1];
    return { call: k + 1, shown: stale ? now : returned };
  });
  const defaults = bug ? `([${Array.from({ length: n }, (_, j) => j + 1).join(", ")}],)` : "(None,)";
  return (
    <Figure
      title="One default list, many calls"
      caption="With bag=[] every call hands back the same list. Tick the box to see your saved results later."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Function"
            options={[
              { value: "bug", label: "bag=[]" },
              { value: "fix", label: "bag=None" },
            ]}
            value={mode}
            onChange={(v) => setMode(v as "bug" | "fix")}
          />
          <Button variant="primary" size="sm" disabled={n >= 6} onClick={() => setN((v) => Math.min(6, v + 1))}>
            {`Call add(${n + 1})`}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setN(0)}>
            Reset
          </Button>
          <Toggle label="Look at saved results now" checked={stale} onChange={setStale} />
        </div>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-3">
          <CodePane lines={bug ? BUG_CODE : FIX_CODE} active={null} title="The function" />
          <Readouts cols={2}>
            <Readout label="add.__defaults__" value={defaults} color={bug ? C.orange : C.green} sub={bug ? "one list, kept on the function" : "cannot change, safe to share"} />
            <Readout label="Calls so far" value={String(n)} />
          </Readouts>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-3">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Call log</div>
          {rows.length === 0 && <div className="text-sm text-zinc-500">Press the call button.</div>}
          <div className="space-y-1.5">
            {rows.map((r) => (
              <div key={r.call} className="flex items-center gap-2 font-mono text-[12.5px]">
                <span className="w-24 shrink-0 text-zinc-700">{`r${r.call} = add(${r.call})`}</span>
                <span aria-hidden className="text-zinc-400">
                  {"→"}
                </span>
                <span
                  className="rounded-md border px-2 py-0.5 text-zinc-900"
                  style={{ borderColor: bug ? C.orange : C.green, backgroundColor: mix(bug ? C.orange : C.green, "#ffffff", 0.85) }}
                >{`[${r.shown.join(", ")}]`}</span>
              </div>
            ))}
          </div>
          {rows.length > 1 && (
            <div className="mt-3 text-[13px] text-zinc-600">
              {bug ? "Every r is a name for the same list, so they all change together." : "Each call builds a new list, so the results stay separate."}
            </div>
          )}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: alias vs shallow vs deep copy                             */
/* ------------------------------------------------------------------ */

type CopyMode = "alias" | "shallow" | "deep";
type Op = "inner" | "outer" | "rebind";
const INNER_ORDER = ["I0", "I1", "J0", "J1", "R", "N"];
const INNER_COLOR: Record<string, string> = { I0: C.blue, I1: C.blue, J0: C.orange, J1: C.orange, R: C.green, N: C.green };

function simulate(mode: CopyMode, ops: readonly Op[]) {
  const inners: Record<string, number[]> = { I0: [1, 2], I1: [3, 4] };
  const A = ["I0", "I1"];
  let B: string[];
  if (mode === "alias") B = A;
  else if (mode === "shallow") B = [...A];
  else {
    inners.J0 = [1, 2];
    inners.J1 = [3, 4];
    B = ["J0", "J1"];
  }
  for (const op of ops) {
    if (op === "inner") inners[B[0]] = [...inners[B[0]], 9];
    else if (op === "outer") {
      inners.N = [5];
      B.push("N");
    } else {
      inners.R = [7];
      B[0] = "R";
    }
  }
  return { inners, A, B };
}

const fmtList = (xs: readonly number[]) => `[${xs.join(", ")}]`;

export function CopyDiagram() {
  const [mode, setMode] = useState<CopyMode>("shallow");
  const [ops, setOps] = useState<Op[]>([]);
  const mid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const sim = useMemo(() => simulate(mode, ops), [mode, ops]);
  const alias = mode === "alias";
  const reach = new Set([...sim.A, ...sim.B]);
  const slots = INNER_ORDER.filter((id) => reach.has(id));
  const slotX = (id: string) => 20 + slots.indexOf(id) * 122;
  const boxW = 106;
  const innerY = 120;
  const innerH = 44;
  const cellW = 40;
  const outerX = (k: number) => 80 + k * 44;
  const aText = `[${sim.A.map((id) => fmtList(sim.inners[id])).join(", ")}]`;
  const bText = `[${sim.B.map((id) => fmtList(sim.inners[id])).join(", ")}]`;
  const sharedFirst = sim.A[0] === sim.B[0];

  function apply(op: Op) {
    setOps((prev) => (prev.includes(op) ? prev : [...prev, op]));
  }

  return (
    <Figure
      title="Names, outer lists, inner lists"
      caption="Pick how b was made. Then change things through b and watch a."
      controls={
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="b ="
            options={[
              { value: "alias", label: "a" },
              { value: "shallow", label: "a.copy()" },
              { value: "deep", label: "deepcopy(a)" },
            ]}
            value={mode}
            onChange={(v) => {
              setMode(v as CopyMode);
              setOps([]);
            }}
          />
          <Button variant="secondary" size="sm" disabled={ops.includes("inner")} onClick={() => apply("inner")}>
            b[0].append(9)
          </Button>
          <Button variant="secondary" size="sm" disabled={ops.includes("outer")} onClick={() => apply("outer")}>
            b.append([5])
          </Button>
          <Button variant="secondary" size="sm" disabled={ops.includes("rebind")} onClick={() => apply("rebind")}>
            b[0] = [7]
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setOps([])}>
            Reset
          </Button>
        </div>
      }
    >
      <svg viewBox="0 0 780 290" className="w-full" role="img" aria-label="Picture of lists a and b and the inner lists they point at">
        <defs>
          <marker id={`${mid}-arr`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={C.muted} />
          </marker>
        </defs>
        <text x={14} y={alias ? 44 : 44} fontSize={14} fontFamily="monospace" fill={C.ink} fontWeight={700}>
          {alias ? "a, b" : "a"}
        </text>
        {sim.A.map((id, k) => (
          <g key={`A${k}`}>
            <rect x={outerX(k) + 14} y={24} width={cellW} height={30} rx={4} fill="#ffffff" stroke={C.ink} />
            <text x={outerX(k) + 14 + cellW / 2} y={43} fontSize={11} textAnchor="middle" fill={C.muted}>{`[${k}]`}</text>
            <line x1={outerX(k) + 14 + cellW / 2} y1={54} x2={slotX(id) + boxW / 2} y2={innerY - 2} stroke={C.muted} strokeWidth={1.5} markerEnd={`url(#${mid}-arr)`} />
          </g>
        ))}
        {!alias && (
          <>
            <text x={14} y={262} fontSize={14} fontFamily="monospace" fill={C.ink} fontWeight={700}>
              b
            </text>
            {sim.B.map((id, k) => (
              <g key={`B${k}`}>
                <rect x={outerX(k) + 14} y={236} width={cellW} height={30} rx={4} fill="#ffffff" stroke={C.ink} />
                <text x={outerX(k) + 14 + cellW / 2} y={255} fontSize={11} textAnchor="middle" fill={C.muted}>{`[${k}]`}</text>
                <line x1={outerX(k) + 14 + cellW / 2} y1={236} x2={slotX(id) + boxW / 2} y2={innerY + innerH + 2} stroke={C.muted} strokeWidth={1.5} markerEnd={`url(#${mid}-arr)`} />
              </g>
            ))}
          </>
        )}
        {slots.map((id) => (
          <g key={id}>
            <rect x={slotX(id)} y={innerY} width={boxW} height={innerH} rx={8} fill={mix(INNER_COLOR[id], "#ffffff", 0.85)} stroke={INNER_COLOR[id]} strokeWidth={2} />
            <text x={slotX(id) + boxW / 2} y={innerY + 27} fontSize={14} fontFamily="monospace" textAnchor="middle" fill={C.ink}>
              {fmtList(sim.inners[id])}
            </text>
          </g>
        ))}
      </svg>
      <Readouts cols={3}>
        <Readout label="a" value={aText} />
        <Readout label="b" value={bText} />
        <Readout label="a[0] is b[0]" value={sharedFirst ? "True" : "False"} color={sharedFirst ? C.orange : C.green} sub={alias ? "b is a: one outer list" : sharedFirst ? "shared inner list" : "two different lists"} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: is vs == and the small-int cache                          */
/* ------------------------------------------------------------------ */

export function IsExplorer() {
  const [n, setN] = useState(256);
  const [how, setHow] = useState<"runtime" | "literal">("runtime");
  const cached = n >= -5 && n <= 256;
  const same = how === "literal" ? true : cached;
  const lo = -20;
  const hi = 300;
  const pos = (v: number) => `${(((v - lo) / (hi - lo)) * 100).toFixed(2)}%`;
  const width = `${((261 / (hi - lo)) * 100).toFixed(2)}%`;
  const code =
    how === "runtime"
      ? [`a = int("${n}")`, `b = int("${n}")`, "print(a == b, a is b)"]
      : [`a = ${n}; b = ${n}`, "print(a == b, a is b)"];
  return (
    <Figure
      title="When is  is  True?"
      caption="CPython keeps one shared object for each int from -5 to 256. Outside that, it depends on how the numbers were made."
      controls={
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-[220px] flex-1">
            <Slider label="n" value={n} onChange={setN} min={lo} max={hi} step={1} />
          </div>
          <Segmented
            label="Made by"
            options={[
              { value: "runtime", label: "int(text), while running" },
              { value: "literal", label: "typed twice on one line" },
            ]}
            value={how}
            onChange={(v) => setHow(v as "runtime" | "literal")}
          />
        </div>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <CodePane lines={code} active={null} title="Code" />
        <OutputPane lines={[`True ${same ? "True" : "False"}`]} label="Output (CPython)" />
      </div>
      <div className="mt-4">
        <div className="relative h-8 rounded-md bg-zinc-100">
          <div className="absolute top-0 h-8 rounded-md" style={{ left: pos(-5), width, backgroundColor: mix(C.green, "#ffffff", 0.7) }} />
          <div className="absolute top-0 h-8 w-0.5" style={{ left: pos(n), backgroundColor: C.ink }} />
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
          <span>{lo}</span>
          <span>ready-made ints: -5 to 256 (shaded)</span>
          <span>{hi}</span>
        </div>
      </div>
      <Narration>
        {how === "literal"
          ? "In one piece of code, Python stores equal typed numbers once, so both names get that object. It is a shortcut, not a promise."
          : cached
            ? `${n} is in the ready-made range, so both calls hand back the same object.`
            : `${n} is outside the range, so each call makes a new int: equal, but not the same object.`}
      </Narration>
    </Figure>
  );
}
