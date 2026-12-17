"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Button, ControlGrid, Segmented, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { CodePane, OutputPane } from "./_shared-a";

// ------------------------------------------------------------------
// 1. LEGB: watch Python search the scopes.
// ------------------------------------------------------------------

type Scope = "L" | "E" | "G" | "B";
type Decl = "none" | "nonlocal" | "global";
type Stmt = "read" | "inc";
type Visit = { scope: Scope; verdict: "hit" | "miss" | "skip" | "unbound" };
type LegbResult = { visits: Visit[]; output?: string; error?: string; explain: string };

const SCOPE_INFO: Record<Scope, { title: string; sub: string; ring: string; bg: string }> = {
  B: { title: "Built-in", sub: "builtins module", ring: "border-zinc-300", bg: "bg-zinc-100/70" },
  G: { title: "Global", sub: "module namespace", ring: "border-sky-300", bg: "bg-sky-50/70" },
  E: { title: "Enclosing", sub: "outer()'s locals", ring: "border-violet-300", bg: "bg-violet-50/70" },
  L: { title: "Local", sub: "inner()'s locals", ring: "border-amber-300", bg: "bg-amber-50/70" },
};

const VALUE: Record<"L" | "E" | "G", number> = { L: 3, E: 2, G: 1 };

function legbResolve(name: string, defs: Record<"L" | "E" | "G", boolean>, stmt: Stmt, decl: Decl): LegbResult {
  const isLen = name === "len";
  const builtin = isLen ? "<built-in function len>" : null;
  if (decl === "nonlocal") {
    if (!defs.E)
      return {
        visits: [],
        error: `SyntaxError: no binding for nonlocal '${name}' found`,
        explain: "nonlocal is checked at compile time: it must name a variable assigned in an enclosing function. outer() has none, so the code never even runs.",
      };
    const v = stmt === "inc" ? VALUE.E + 1 : VALUE.E;
    return {
      visits: [
        { scope: "L", verdict: "skip" },
        { scope: "E", verdict: "hit" },
      ],
      output: String(v),
      explain:
        stmt === "inc"
          ? `nonlocal makes ${name} refer to outer()'s variable, so += 1 rebinds it there: outer's ${name} is now ${v}.`
          : `nonlocal sends the lookup straight to the enclosing function: ${VALUE.E}.`,
    };
  }
  if (decl === "global") {
    if (defs.G) {
      const v = stmt === "inc" ? VALUE.G + 1 : VALUE.G;
      return {
        visits: [
          { scope: "L", verdict: "skip" },
          { scope: "E", verdict: "skip" },
          { scope: "G", verdict: "hit" },
        ],
        output: String(v),
        explain: `global skips the function scopes and binds ${name} in the module${stmt === "inc" ? `: the module-level ${name} becomes ${v}` : ""}.`,
      };
    }
    if (isLen)
      return {
        visits: [
          { scope: "L", verdict: "skip" },
          { scope: "E", verdict: "skip" },
          { scope: "G", verdict: "miss" },
          { scope: "B", verdict: "hit" },
        ],
        output: builtin ?? "",
        explain: "Global lookups fall back to builtins, so even with 'global len' you get the built-in function.",
      };
    return {
      visits: [
        { scope: "L", verdict: "skip" },
        { scope: "E", verdict: "skip" },
        { scope: "G", verdict: "miss" },
        { scope: "B", verdict: "miss" },
      ],
      error: `NameError: name '${name}' is not defined`,
      explain: `global ${name} points at the module namespace, but nothing assigned ${name} there (and it isn't a built-in).`,
    };
  }
  // no declaration
  if (stmt === "inc") {
    if (defs.L)
      return { visits: [{ scope: "L", verdict: "hit" }], output: String(VALUE.L + 1), explain: `${name} is local to inner() and already has a value, so += 1 works on the local copy: ${VALUE.L + 1}.` };
    return {
      visits: [{ scope: "L", verdict: "unbound" }],
      error: `UnboundLocalError: cannot access local variable '${name}' where it is not associated with a value`,
      explain: `The compiler saw an assignment to ${name} (+= assigns) inside inner(), so ${name} is local for the whole function, even on the line that reads it first. It never looks outward. Fix: declare nonlocal ${name} or global ${name}. (Before Python 3.11 the message read "local variable '${name}' referenced before assignment".)`,
    };
  }
  const order: ("L" | "E" | "G")[] = ["L", "E", "G"];
  const visits: Visit[] = [];
  for (const sc of order) {
    if (defs[sc]) {
      visits.push({ scope: sc, verdict: "hit" });
      return { visits, output: String(VALUE[sc]), explain: `Found in the ${SCOPE_INFO[sc].title.toLowerCase()} scope first, so the search stops there: ${VALUE[sc]}. Outer bindings are shadowed, not changed.` };
    }
    visits.push({ scope: sc, verdict: "miss" });
  }
  if (isLen) {
    visits.push({ scope: "B", verdict: "hit" });
    return { visits, output: builtin ?? "", explain: "Nobody shadowed len, so the search reaches the built-ins. Assigning len = 1 anywhere on the path would hide it." };
  }
  visits.push({ scope: "B", verdict: "miss" });
  return { visits, error: `NameError: name '${name}' is not defined`, explain: "Searched all four scopes, found nothing." };
}

function legbCode(name: string, defs: Record<"L" | "E" | "G", boolean>, stmt: Stmt, decl: Decl): string[] {
  const out: string[] = [];
  if (defs.G) out.push(`${name} = 1`);
  out.push("def outer():");
  if (defs.E) out.push(`    ${name} = 2`);
  out.push("    def inner():");
  if (decl !== "none") out.push(`        ${decl} ${name}`);
  if (defs.L && decl === "none") out.push(`        ${name} = 3`);
  if (stmt === "inc") out.push(`        ${name} += 1`);
  out.push(`        print(${name})`);
  out.push("    inner()");
  out.push("outer()");
  return out;
}

export function LegbLookup() {
  const [name, setName] = useState<"x" | "len">("x");
  const [defs, setDefs] = useState<Record<"L" | "E" | "G", boolean>>({ L: false, E: true, G: true });
  const [stmt, setStmt] = useState<Stmt>("read");
  const [decl, setDecl] = useState<Decl>("none");
  const [k, setK] = useState(0);

  const effStmt: Stmt = name === "len" ? "read" : stmt;
  const res = useMemo(() => legbResolve(name, defs, effStmt, decl), [name, defs, effStmt, decl]);
  const code = legbCode(name, defs, effStmt, decl);
  const total = res.visits.length;
  const finished = k >= total;

  useInterval(!finished, 650, () => setK(k + 1));

  const restart = () => setK(0);
  const shown = res.visits.slice(0, k);
  const current = finished ? null : res.visits[k];
  const stateOf = (sc: Scope) => shown.find((v) => v.scope === sc)?.verdict ?? (current?.scope === sc ? "checking" : null);

  const names: Record<Scope, string[]> = {
    B: ["len", "print", "range", "sum", "…"],
    G: [...(defs.G ? [`${name} = 1`] : []), "outer"],
    E: [...(defs.E ? [`${name} = 2`] : []), "inner"],
    L: defs.L && decl === "none" ? [`${name} = 3`] : effStmt === "inc" && decl === "none" ? [`${name} (no value yet)`] : [],
  };

  const box = (sc: Scope, inner?: ReactNode) => {
    const s = stateOf(sc);
    const info = SCOPE_INFO[sc];
    const ring =
      s === "checking"
        ? "border-orange-400 ring-4 ring-orange-200"
        : s === "hit"
          ? "border-emerald-500 ring-4 ring-emerald-200"
          : s === "unbound"
            ? "border-rose-500 ring-4 ring-rose-200"
            : s === "skip"
              ? "border-dashed border-zinc-300 opacity-60"
              : info.ring;
    return (
      <div className={`rounded-2xl border-2 p-2.5 transition-all duration-300 sm:p-3 ${info.bg} ${ring}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[12px] font-bold text-zinc-800">{sc}</span>
          <span className="text-[12px] font-semibold text-zinc-700">{info.title}</span>
          <span className="text-[11px] text-zinc-400">{info.sub}</span>
          {s && s !== "checking" && (
            <span
              className={`pi-pop ml-auto rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                s === "hit" ? "bg-emerald-600 text-white" : s === "miss" ? "bg-zinc-200 text-zinc-600" : s === "skip" ? "bg-zinc-100 text-zinc-500" : "bg-rose-600 text-white"
              }`}
            >
              {s === "hit" ? `found ${name}` : s === "miss" ? `no ${name}` : s === "skip" ? "skipped" : "local, unbound"}
            </span>
          )}
          {s === "checking" && <span className="ml-auto animate-pulse text-[10.5px] font-semibold text-orange-600">looking for {name}…</span>}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {names[sc].map((t) => (
            <span key={t} className="rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 ring-1 ring-zinc-200">
              {t}
            </span>
          ))}
        </div>
        {inner && <div className="mt-2.5">{inner}</div>}
      </div>
    );
  };

  const setDef = (sc: "L" | "E" | "G", v: boolean) => {
    setDefs({ ...defs, [sc]: v });
    restart();
  };

  return (
    <Figure
      title="LEGB: where does a name come from?"
      caption={
        <>
          To read a name, Python searches <strong>L</strong>ocal → <strong>E</strong>nclosing → <strong>G</strong>lobal → <strong>B</strong>uilt-in
          and stops at the first hit. But <em>whether</em> a name is local is decided at compile time: any assignment in a function makes the name
          local there unless declared <code>global</code> or <code>nonlocal</code>. Toggle the definitions and declarations and predict the output
          before the search finishes.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={3}>
            <Segmented
              label="Name"
              value={name}
              onChange={(v) => {
                setName(v);
                restart();
              }}
              options={[
                { value: "x", label: "x" },
                { value: "len", label: "len" },
              ]}
            />
            <Segmented
              label="inner() does"
              value={effStmt}
              onChange={(v) => {
                setStmt(v);
                restart();
              }}
              options={[
                { value: "read", label: `print(${name})` },
                ...(name === "x" ? [{ value: "inc" as const, label: "x += 1" }] : []),
              ]}
            />
            <Segmented
              label="Declaration in inner()"
              value={decl}
              onChange={(v) => {
                setDecl(v);
                restart();
              }}
              options={[
                { value: "none", label: "none" },
                { value: "nonlocal", label: "nonlocal" },
                { value: "global", label: "global" },
              ]}
            />
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Toggle label={`${name} = 1 at module level`} checked={defs.G} onChange={(v) => setDef("G", v)} />
            <Toggle label={`${name} = 2 in outer()`} checked={defs.E} onChange={(v) => setDef("E", v)} />
            {decl === "none" && <Toggle label={`${name} = 3 in inner()`} checked={defs.L} onChange={(v) => setDef("L", v)} />}
            <div className="flex-1" />
            <Button onClick={restart} variant="primary">
              Run again
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-3">
          <CodePane lines={code} active={code.findIndex((l) => l.trim() === `print(${name})` || l.trim() === `${name} += 1`) + 1} tone={finished && res.error ? "rose" : "indigo"} />
          <OutputPane lines={finished && res.output ? [res.output] : []} error={finished ? res.error : undefined} />
        </div>
        <div className="min-w-0">{box("B", box("G", box("E", box("L"))))}</div>
      </div>
      <div className="mt-4">
        <Narration>{finished ? res.explain : current ? `Checking the ${SCOPE_INFO[current.scope].title.toLowerCase()} scope…` : "…"}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Closures: functions that carry a cell.
// ------------------------------------------------------------------

const COUNTER_CODE = [
  "def make_counter():",
  "    count = 0",
  "    def inc():",
  "        nonlocal count",
  "        count += 1",
  "        return count",
  "    return inc",
];

const CNAMES = ["c1", "c2", "c3"];

export function ClosureCounters() {
  const [counts, setCounts] = useState<number[]>([0, 0]);
  const [flash, setFlash] = useState<{ i: number; t: number } | null>(null);
  const [log, setLog] = useState<string[][]>([
    [">>> c1 = make_counter()"],
    [">>> c2 = make_counter()"],
  ]);

  function call(i: number) {
    const next = counts.map((c, j) => (j === i ? c + 1 : c));
    setCounts(next);
    setFlash({ i, t: (flash?.t ?? 0) + 1 });
    setLog([...log, [`>>> ${CNAMES[i]}()`, String(next[i])]].slice(-8));
  }

  return (
    <Figure
      title="Each closure carries its own cell"
      caption={
        <>
          When <code>inc</code> uses <code>count</code> from <code>make_counter</code>, Python stores <code>count</code> in a <strong>cell</strong>{" "}
          object instead of the stack frame. <code>inc</code> keeps a reference to that cell in <code>inc.__closure__</code>, so the cell outlives the
          call that created it. Each call to <code>make_counter()</code> creates a fresh cell: counters never interfere.
        </>
      }
      controls={
        <div className="flex flex-wrap items-center gap-2">
          {counts.map((_, i) => (
            <Button key={i} variant="primary" onClick={() => call(i)}>
              <span className="font-mono">{CNAMES[i]}()</span>
            </Button>
          ))}
          {counts.length < 3 && (
            <Button
              onClick={() => {
                setCounts([...counts, 0]);
                setLog([...log, [">>> c3 = make_counter()"]].slice(-8));
              }}
            >
              <span className="font-mono">c3 = make_counter()</span>
            </Button>
          )}
          <div className="flex-1" />
          <Button
            variant="ghost"
            onClick={() => {
              setCounts([0, 0]);
              setFlash(null);
              setLog([[">>> c1 = make_counter()"], [">>> c2 = make_counter()"]]);
            }}
          >
            Reset
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-3">
          <CodePane lines={COUNTER_CODE} active={flash ? 5 : null} />
          <div className="rounded-xl bg-zinc-900 px-3.5 py-2.5 font-mono text-[12.5px] leading-6">
            {log.map((entry, i) => (
              <div key={i}>
                <div className="text-zinc-300">{entry[0]}</div>
                {entry[1] && <div className="text-emerald-300">{entry[1]}</div>}
              </div>
            ))}
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">
          {counts.map((c, i) => {
            const hot = flash?.i === i;
            return (
              <div key={i} className="pi-pop flex flex-col items-center">
                <span className="rounded-lg border border-zinc-300 bg-white px-3 py-1 font-mono text-sm font-bold text-zinc-900">{CNAMES[i]}</span>
                <span className="my-1 text-zinc-400">↓</span>
                <div className="w-full rounded-xl border border-violet-200 bg-violet-50/60 px-2.5 py-2 text-center">
                  <div className="font-mono text-[11.5px] font-semibold text-violet-700">function inc</div>
                  <div className="mt-0.5 font-mono text-[10.5px] text-zinc-500">__closure__[0]</div>
                </div>
                <span className="my-1 text-zinc-400">↓</span>
                <div
                  key={hot ? `h${flash?.t}` : "cold"}
                  className={`w-full rounded-xl border-2 px-2.5 py-2 text-center transition-colors duration-300 ${
                    hot ? "pi-pop border-orange-400 bg-orange-50" : "border-sky-300 bg-sky-50"
                  }`}
                >
                  <div className="font-mono text-[10.5px] text-zinc-500">cell</div>
                  <div className="font-mono text-[13px] text-zinc-800">
                    count = <span className="text-lg font-bold">{c}</span>
                  </div>
                </div>
                <div className="mt-1.5 text-center font-mono text-[10px] leading-4 text-zinc-400">
                  {CNAMES[i]}.__closure__[0]
                  <br />
                  .cell_contents == {c}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-4">
        <Narration>
          {flash
            ? `${CNAMES[flash.i]}() ran 'count += 1' on its own cell (now ${counts[flash.i]}). make_counter() finished long ago; its frame is gone, but the cell lives on because the function still references it.`
            : "Two counters, two cells. Click them in any order and watch only one cell change."}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. The late-binding trap, step by step.
// ------------------------------------------------------------------

type LBMode = "bug" | "default" | "factory";
type LBStep = { line: number; i: number | null; funcs: number; cellVals: number[]; calling: boolean; out: string | null; note: string };

const LB_CODE: Record<LBMode, string[]> = {
  bug: ["def make_funcs():", "    funcs = []", "    for i in range(3):", "        funcs.append(lambda: i)", "    return funcs", "", "print([f() for f in make_funcs()])"],
  default: ["def make_funcs():", "    funcs = []", "    for i in range(3):", "        funcs.append(lambda i=i: i)", "    return funcs", "", "print([f() for f in make_funcs()])"],
  factory: [
    "def make_getter(n):",
    "    return lambda: n",
    "def make_funcs():",
    "    funcs = []",
    "    for i in range(3):",
    "        funcs.append(make_getter(i))",
    "    return funcs",
    "print([f() for f in make_funcs()])",
  ],
};

function lbSteps(mode: LBMode): LBStep[] {
  const loopLine = mode === "factory" ? 5 : 3;
  const appendLine = mode === "factory" ? 6 : 4;
  const retLine = mode === "factory" ? 7 : 5;
  const callLine = mode === "factory" ? 8 : 7;
  const steps: LBStep[] = [{ line: 0, i: null, funcs: 0, cellVals: [], calling: false, out: null, note: "Predict the printed list before you step." }];
  const cells: number[] = [];
  for (let i = 0; i < 3; i++) {
    const curCells = mode === "bug" ? [i] : [...cells];
    steps.push({
      line: loopLine,
      i,
      funcs: i,
      cellVals: curCells,
      calling: false,
      out: null,
      note:
        mode === "bug"
          ? i === 0
            ? "i is used by an inner function, so it lives in a cell: one box that the loop keeps overwriting."
            : `The loop rebinds i to ${i}. It is the same cell, so every lambda made so far now 'sees' ${i}.`
          : `i = ${i}.`,
    });
    if (mode === "factory") cells.push(i);
    steps.push({
      line: appendLine,
      i,
      funcs: i + 1,
      cellVals: mode === "bug" ? [i] : mode === "factory" ? [...cells] : [],
      calling: false,
      out: null,
      note:
        mode === "bug"
          ? `lambda #${i} is created. It stores a reference to the cell, not the value ${i}.`
          : mode === "default"
            ? `lambda #${i} is created and its default i=i is evaluated right now: __defaults__ = (${i},). A snapshot, not a reference.`
            : `make_getter(${i}) runs in a new frame with its own n = ${i}; the returned lambda closes over that fresh cell.`,
    });
  }
  const final = mode === "bug" ? [2] : mode === "factory" ? [0, 1, 2] : [];
  steps.push({
    line: retLine,
    i: 2,
    funcs: 3,
    cellVals: final,
    calling: false,
    out: null,
    note: mode === "bug" ? "make_funcs returns. Its frame is gone, but the cell (holding 2, the last value) survives because all three lambdas reference it." : "make_funcs returns three functions.",
  });
  const out = mode === "bug" ? "[2, 2, 2]" : "[0, 1, 2]";
  steps.push({
    line: callLine,
    i: 2,
    funcs: 3,
    cellVals: final,
    calling: true,
    out,
    note:
      mode === "bug"
        ? "Only now are the lambdas called. Each one looks inside the shared cell at call time and finds 2. Closures bind late: by variable, not by value."
        : mode === "default"
          ? "Each lambda returns its own default. Works, but it changes the signature: f(99) would return 99."
          : "Each lambda reads its own cell. The cleanest fix: one scope (and so one cell) per function.",
  });
  return steps;
}

const FX = [100, 300, 500];
const POP = { transformBox: "fill-box", transformOrigin: "center" } as const;

export function LateBinding() {
  const [mode, setMode] = useState<LBMode>("bug");
  const steps = useMemo(() => lbSteps(mode), [mode]);
  const st = useStepper(steps.length, { interval: 1500 });
  const s = steps[st.i];

  return (
    <Figure
      title="The late-binding trap"
      caption={
        <>
          Closures capture <strong>variables</strong> (cells), not values. Every lambda made in one loop shares the loop variable&apos;s single cell,
          so they all see its final value. Fix it by snapshotting the value (a default argument) or by giving each function its own scope (a factory
          function).
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Version"
            value={mode}
            onChange={(v) => {
              setMode(v);
              st.reset();
            }}
            options={[
              { value: "bug", label: "lambda: i  (bug)" },
              { value: "default", label: "lambda i=i: i" },
              { value: "factory", label: "factory function" },
            ]}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="min-w-0 space-y-3">
          <CodePane lines={LB_CODE[mode]} active={s.line || null} />
          <OutputPane lines={s.out ? [s.out] : []} />
        </div>
        <div className="min-w-0 rounded-xl border border-zinc-200 bg-zinc-50/60 p-2">
          <svg viewBox="0 0 600 260" className="block h-auto w-full" role="img" aria-label="Lambdas and the cells they reference">
            <defs>
              <marker id="lb-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M0,0 L10,5 L0,10 z" fill={C.indigo} />
              </marker>
            </defs>
            {s.i !== null && mode !== "factory" && (
              <text x={590} y={18} textAnchor="end" fontSize={13} fontFamily="ui-monospace, monospace" fill={C.muted}>
                loop variable i = {s.i}
              </text>
            )}
            {FX.map((x, k) => {
              if (k >= s.funcs) return null;
              const result = s.calling ? (mode === "bug" ? 2 : k) : null;
              return (
                <g key={`${mode}-${k}`} className="pi-pop" style={POP}>
                  <rect x={x - 80} y={34} width={160} height={64} rx={12} fill="#fff" stroke={C.violet} strokeWidth={1.5} />
                  <text x={x} y={56} textAnchor="middle" fontSize={13} fontWeight={700} fontFamily="ui-monospace, monospace" fill={C.violet}>
                    lambda #{k}
                  </text>
                  <text x={x} y={78} textAnchor="middle" fontSize={11.5} fontFamily="ui-monospace, monospace" fill={C.muted}>
                    {mode === "default" ? `__defaults__ = (${k},)` : "__closure__ →"}
                  </text>
                  {result !== null && (
                    <g>
                      <rect x={x - 34} y={4} width={68} height={24} rx={12} fill={mode === "bug" ? C.red : C.green} />
                      <text x={x} y={21} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#fff" fontFamily="ui-monospace, monospace">
                        f() → {result}
                      </text>
                    </g>
                  )}
                  {mode === "bug" && (
                    <path d={`M${x},98 C${x},140 300,${140} 300,176`} fill="none" stroke={C.indigo} strokeWidth={2} markerEnd="url(#lb-head)" />
                  )}
                  {mode === "factory" && <line x1={x} y1={98} x2={x} y2={174} stroke={C.indigo} strokeWidth={2} markerEnd="url(#lb-head)" />}
                </g>
              );
            })}
            {mode === "bug" && s.cellVals.length > 0 && (
              <g>
                <rect x={220} y={180} width={160} height={62} rx={12} fill="#eff6ff" stroke={C.blue} strokeWidth={2} />
                <text x={300} y={202} textAnchor="middle" fontSize={11.5} fill={C.muted} fontFamily="ui-monospace, monospace">
                  cell for i (shared)
                </text>
                <text key={s.cellVals[0]} className="pi-pop" style={POP} x={300} y={230} textAnchor="middle" fontSize={22} fontWeight={700} fill={C.ink} fontFamily="ui-monospace, monospace">
                  {s.cellVals[0]}
                </text>
              </g>
            )}
            {mode === "factory" &&
              s.cellVals.map((v, k) => (
                <g key={k} className="pi-pop" style={POP}>
                  <rect x={FX[k] - 70} y={180} width={140} height={62} rx={12} fill="#eff6ff" stroke={C.blue} strokeWidth={2} />
                  <text x={FX[k]} y={202} textAnchor="middle" fontSize={11.5} fill={C.muted} fontFamily="ui-monospace, monospace">
                    cell for n
                  </text>
                  <text x={FX[k]} y={230} textAnchor="middle" fontSize={22} fontWeight={700} fill={C.ink} fontFamily="ui-monospace, monospace">
                    {v}
                  </text>
                </g>
              ))}
            {mode === "default" && s.funcs > 0 && (
              <text x={300} y={200} textAnchor="middle" fontSize={12.5} fill={C.muted}>
                no cells: each value was copied into the function when it was created
              </text>
            )}
          </svg>
        </div>
      </div>
      <div className="mt-4">
        <Narration>{s.note}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Decorators: a call travelling through timer + lru_cache layers.
// ------------------------------------------------------------------

type FibNode = { id: number; k: number; parent: number | null; depth: number; hit: boolean; value: number };
type FibEvent = { t: "enter" | "return"; id: number };

function simulateFib(n: number, cache: boolean): { nodes: FibNode[]; events: FibEvent[] } {
  const nodes: FibNode[] = [];
  const events: FibEvent[] = [];
  const memo = new Map<number, number>();
  function call(k: number, parent: number | null, depth: number): number {
    const id = nodes.length;
    nodes.push({ id, k, parent, depth, hit: false, value: 0 });
    events.push({ t: "enter", id });
    if (cache && memo.has(k)) {
      nodes[id].hit = true;
      nodes[id].value = memo.get(k) ?? 0;
      events.push({ t: "return", id });
      return nodes[id].value;
    }
    const v = k < 2 ? k : call(k - 1, id, depth + 1) + call(k - 2, id, depth + 1);
    if (cache) memo.set(k, v);
    nodes[id].value = v;
    events.push({ t: "return", id });
    return v;
  }
  call(n, null, 0);
  return { nodes, events };
}

function treeLayout(nodes: FibNode[]): { x: number[]; leaves: number; depth: number } {
  const kids: number[][] = nodes.map(() => []);
  for (const nd of nodes) if (nd.parent !== null) kids[nd.parent].push(nd.id);
  const x = new Array<number>(nodes.length).fill(0);
  let leaf = 0;
  const place = (id: number) => {
    if (kids[id].length === 0) {
      x[id] = leaf++;
      return;
    }
    for (const c of kids[id]) place(c);
    x[id] = kids[id].reduce((a, c) => a + x[c], 0) / kids[id].length;
  };
  if (nodes.length) place(0);
  return { x, leaves: leaf, depth: Math.max(0, ...nodes.map((nd) => nd.depth)) };
}

const DECO_CODE = (timer: boolean, cache: boolean) => [
  "def timer(fn):",
  "    @wraps(fn)",
  "    def wrapper(*args, **kwargs):",
  "        t0 = time.perf_counter()",
  "        result = fn(*args, **kwargs)",
  '        print(f"{fn.__name__}{args} took …")',
  "        return result",
  "    return wrapper",
  "",
  timer ? "@timer" : "# @timer",
  cache ? "@lru_cache(maxsize=None)" : "# @lru_cache(maxsize=None)",
  "def fib(n):",
  "    return n if n < 2 else fib(n - 1) + fib(n - 2)",
];

export function DecoratorLayers() {
  const [n, setN] = useState(5);
  const [timer, setTimer] = useState(true);
  const [cache, setCache] = useState(true);
  const [fast, setFast] = useState(false);
  const sim = useMemo(() => simulateFib(n, cache), [n, cache]);
  const layout = useMemo(() => treeLayout(sim.nodes), [sim]);
  const st = useStepper(sim.events.length + 1, { interval: fast ? 160 : 650 });

  const upto = st.i; // number of events applied
  const applied = sim.events.slice(0, upto);
  const entered = new Set(applied.filter((e) => e.t === "enter").map((e) => e.id));
  const returned = new Set(applied.filter((e) => e.t === "return").map((e) => e.id));
  const ev = upto > 0 ? sim.events[upto - 1] : null;
  const cur = ev ? sim.nodes[ev.id] : null;
  const hits = sim.nodes.filter((nd) => returned.has(nd.id) && nd.hit).length;
  const misses = cache ? sim.nodes.filter((nd) => entered.has(nd.id) && !nd.hit).length : 0;
  const timerLines = timer ? sim.nodes.filter((nd) => returned.has(nd.id)) : [];
  const cacheEntries = cache
    ? sim.nodes.filter((nd) => returned.has(nd.id) && !nd.hit).map((nd) => [nd.k, nd.value] as [number, number])
    : [];
  const stack: FibNode[] = [];
  for (const nd of sim.nodes) if (entered.has(nd.id) && !returned.has(nd.id)) stack.push(nd);

  // Which layer is lit for the current event.
  const phase = !ev || !cur ? "idle" : ev.t === "enter" ? (cur.hit ? "hit" : "miss") : cur.hit ? "hit-return" : "return";
  const litTimer = timer && phase !== "idle";
  const litCache = cache && phase !== "idle";
  const litBody = phase === "miss" || phase === "return";

  const W = Math.max(320, layout.leaves * 34 + 40);
  const H = (layout.depth + 1) * 52 + 30;
  const px = (i: number) => 20 + 17 + layout.x[i] * 34;
  const py = (d: number) => 26 + d * 52;

  let narration = `Press Play. fib(${n}) is called through ${timer && cache ? "two wrapper layers" : timer || cache ? "one wrapper layer" : "no wrappers"}.`;
  if (cur && ev) {
    if (ev.t === "enter")
      narration = cur.hit
        ? `fib(${cur.k}) ${timer ? "enters timer (t0 started), then " : ""}hits lru_cache: fib(${cur.k}) = ${cur.value} is already stored, so the body never runs.`
        : `fib(${cur.k}) ${timer ? "enters timer (t0 started), " : ""}${cache ? "misses the cache, " : ""}and the body runs${cur.k >= 2 ? `: it needs fib(${cur.k - 1}) + fib(${cur.k - 2}). Note the recursive calls use the global name fib, the outermost wrapper, so they pass through every layer again.` : ` (base case, returns ${cur.k}).`}`;
    else
      narration = `fib(${cur.k}) returns ${cur.value}${cache && !cur.hit ? ` and lru_cache stores it` : ""}${timer ? `; timer prints a line for this call` : ""}.`;
  }
  if (st.atEnd) {
    const calls = sim.nodes.length;
    narration = `Done: fib(${n}) = ${sim.nodes[0].value} after ${calls} calls${cache ? ` (cache_info: hits=${hits}, misses=${misses})` : ""}.${timer ? ` timer printed ${calls} lines, not 1: decorating a recursive function wraps every recursive call too.` : ""}${!cache && n >= 5 ? " Without the cache the same subproblems are recomputed again and again." : ""}`;
  }

  const layerCls = (on: boolean, color: "violet" | "sky" | "amber") =>
    on
      ? color === "violet"
        ? "border-violet-500 ring-4 ring-violet-200"
        : color === "sky"
          ? "border-sky-500 ring-4 ring-sky-200"
          : "border-amber-500 ring-4 ring-amber-200"
      : "border-zinc-200";

  return (
    <Figure
      title="Decorators: a call passes through the layers"
      caption={
        <>
          <code>@timer</code> on top of <code>@lru_cache</code> means <code>fib = timer(lru_cache(fib))</code>: a call enters the timer wrapper,
          then the cache wrapper, and only reaches the real body on a cache miss. Turn the cache off to watch the call tree explode (fib(n) makes{" "}
          2·F(n+1) − 1 calls), and count the timer&apos;s printed lines.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="n"
              value={n}
              onChange={(v) => {
                setN(v);
                st.reset();
              }}
              options={[3, 4, 5, 6, 7].map((v) => ({ value: v, label: String(v) }))}
            />
            <div className="flex flex-wrap items-end gap-x-5 gap-y-2">
              <Toggle
                label="@timer"
                checked={timer}
                onChange={(v) => {
                  setTimer(v);
                  st.reset();
                }}
              />
              <Toggle
                label="@lru_cache"
                checked={cache}
                onChange={(v) => {
                  setCache(v);
                  st.reset();
                }}
              />
              <Toggle label="Fast" checked={fast} onChange={setFast} />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="calls so far" value={entered.size} />
            <Readout label="cache hits" value={cache ? hits : "—"} color={C.green} />
            <Readout label="cache misses" value={cache ? misses : "—"} color={C.blue} />
            <Readout label="timer lines" value={timer ? timerLines.length : "—"} color={C.violet} />
          </Readouts>
          <StepControls stepper={st} label={`Event ${st.i} of ${sim.events.length}`} />
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="min-w-0 space-y-3">
          <div className={`rounded-2xl border-2 p-2.5 transition-all duration-200 ${timer ? `bg-violet-50/50 ${layerCls(litTimer, "violet")}` : "border-dashed border-zinc-200 opacity-50"}`}>
            <div className="flex items-center justify-between font-mono text-[11.5px] font-semibold text-violet-700">
              <span>timer.wrapper</span>
              <span className="font-sans font-normal text-zinc-500">{timer ? (phase === "return" || phase === "hit-return" ? "prints elapsed time" : phase === "idle" ? "" : "t0 = perf_counter()") : "not applied"}</span>
            </div>
            <div className={`mt-2 rounded-xl border-2 p-2.5 transition-all duration-200 ${cache ? `bg-sky-50/60 ${layerCls(litCache, "sky")}` : "border-dashed border-zinc-200 opacity-50"}`}>
              <div className="flex items-center justify-between font-mono text-[11.5px] font-semibold text-sky-700">
                <span>lru_cache wrapper</span>
                {cache && cur && phase !== "idle" && (
                  <span
                    key={st.i}
                    className={`pi-pop rounded-full px-2 py-0.5 font-sans text-[10.5px] font-semibold ${
                      phase === "hit" || phase === "hit-return" ? "bg-emerald-600 text-white" : phase === "miss" ? "bg-orange-500 text-white" : "bg-sky-600 text-white"
                    }`}
                  >
                    {phase === "hit" || phase === "hit-return" ? `HIT fib(${cur.k})` : phase === "miss" ? `MISS fib(${cur.k})` : `store fib(${cur.k}) = ${cur.value}`}
                  </span>
                )}
              </div>
              {cache && (
                <div className="mt-1.5 flex min-h-6 flex-wrap gap-1">
                  {cacheEntries.length === 0 && <span className="text-[11px] text-zinc-400">cache empty</span>}
                  {cacheEntries
                    .slice()
                    .sort((a, b) => a[0] - b[0])
                    .map(([k, v]) => (
                      <span key={k} className="pi-pop rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] text-sky-900 ring-1 ring-sky-200">
                        {k}→{v}
                      </span>
                    ))}
                </div>
              )}
              <div className={`mt-2 rounded-lg border-2 bg-amber-50/60 p-2.5 transition-all duration-200 ${layerCls(litBody, "amber")}`}>
                <div className="font-mono text-[11.5px] font-semibold text-amber-800">fib body</div>
                <div className="mt-0.5 font-mono text-[11px] text-zinc-600">
                  {litBody && cur ? (cur.k < 2 ? `return ${cur.k}` : `fib(${cur.k - 1}) + fib(${cur.k - 2})`) : "n if n < 2 else fib(n-1) + fib(n-2)"}
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-xl bg-zinc-900 px-3 py-2 font-mono text-[11.5px] leading-5">
            <div className="font-sans text-[10px] font-semibold uppercase tracking-wider text-zinc-500">call stack (innermost last)</div>
            <div className="text-zinc-300">{stack.length ? stack.map((nd) => `fib(${nd.k})`).join(" → ") : "empty"}</div>
            {timer && (
              <div className="mt-1 max-h-24 overflow-y-auto text-emerald-300">
                {timerLines.slice(-6).map((nd) => (
                  <div key={nd.id}>fib({nd.k},) took …</div>
                ))}
              </div>
            )}
          </div>
          <details className="text-[12.5px] text-zinc-600">
            <summary className="cursor-pointer font-medium text-zinc-700">Show the code</summary>
            <CodePane lines={DECO_CODE(timer, cache)} className="mt-2" />
          </details>
        </div>
        <div className="min-w-0 overflow-x-auto rounded-xl border border-zinc-200 bg-white p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" style={{ minWidth: Math.min(W, 520) }} role="img" aria-label={`Call tree of fib(${n})`}>
            {sim.nodes.map((nd) =>
              nd.parent !== null && entered.has(nd.id) ? (
                <line key={`e${nd.id}`} x1={px(nd.parent)} y1={py(nd.depth - 1) + 13} x2={px(nd.id)} y2={py(nd.depth) - 13} stroke={C.faint} strokeWidth={1.5} />
              ) : null,
            )}
            {sim.nodes.map((nd) => {
              if (!entered.has(nd.id)) return null;
              const done = returned.has(nd.id);
              const isCur = cur?.id === nd.id;
              const fill = nd.hit ? C.green : done ? C.blue : "#ffffff";
              return (
                <g key={nd.id} className="pi-pop" style={POP}>
                  <circle cx={px(nd.id)} cy={py(nd.depth)} r={13} fill={fill} stroke={isCur ? C.orange : nd.hit ? C.green : C.blue} strokeWidth={isCur ? 3.5 : 1.5} />
                  <text x={px(nd.id)} y={py(nd.depth) + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={done || nd.hit ? "#fff" : C.ink}>
                    {nd.k}
                  </text>
                  {done && (
                    <text x={px(nd.id)} y={py(nd.depth) + 26} textAnchor="middle" fontSize={10} fill={C.muted}>
                      ={nd.value}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 pb-1 text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: C.blue }} /> computed (miss)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: C.green }} /> cache hit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full border-2" style={{ borderColor: C.orange }} /> current call
            </span>
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Narration>{narration}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. *args / **kwargs: how arguments bind to parameters.
// ------------------------------------------------------------------

type Arg = { kind: "pos"; v: string } | { kind: "star" } | { kind: "kw"; k: string; v: string } | { kind: "dstar" };

const NUMS_V = ["5", "6"];
const OPTS: [string, string][] = [
  ["key", "'o'"],
  ["y", "0"],
];

const POS_CHOICES = ["1", "2", "3", "4"];
const KW_CHOICES: [string, string][] = [
  ["a", "7"],
  ["b", "8"],
  ["key", "'k'"],
  ["flag", "True"],
  ["x", "9"],
];

type Src = "positional" | "keyword" | "default" | "*nums" | "**opts";
type Bound = { v: string; src: Src };

type Binding =
  | { ok: true; a: Bound; b: Bound; args: Bound[]; key: Bound; flag: Bound; kwargs: [string, Bound][] }
  | { ok: false; error: string; why: string };

function bind(call: Arg[]): Binding {
  const P: Bound[] = [];
  const K: [string, Bound][] = [];
  for (const a of call) {
    if (a.kind === "pos") P.push({ v: a.v, src: "positional" });
    else if (a.kind === "star") for (const v of NUMS_V) P.push({ v, src: "*nums" });
  }
  for (const a of call) if (a.kind === "kw") K.push([a.k, { v: a.v, src: "keyword" }]);
  if (call.some((a) => a.kind === "dstar"))
    for (const [k, v] of OPTS) {
      if (K.some(([kk]) => kk === k))
        return { ok: false, error: `TypeError: f() got multiple values for keyword argument '${k}'`, why: `**opts also contains '${k}', which you passed explicitly. The call site builds one keyword dict and refuses duplicates before f even starts.` };
      K.push([k, { v, src: "**opts" }]);
    }
  const slots: Record<string, Bound | undefined> = { a: P[0], b: P[1] };
  const args = P.slice(2);
  let key: Bound | undefined;
  let flag: Bound | undefined;
  const kwargs: [string, Bound][] = [];
  for (const [k, v] of K) {
    if (k === "a" || k === "b") {
      if (slots[k])
        return { ok: false, error: `TypeError: f() got multiple values for argument '${k}'`, why: `'${k}' was already filled by position, and then a keyword tried to fill it again.` };
      slots[k] = v;
    } else if (k === "key") key = v;
    else if (k === "flag") flag = v;
    else kwargs.push([k, v]);
  }
  if (!slots.a) return { ok: false, error: "TypeError: f() missing 1 required positional argument: 'a'", why: "a has no default and nothing filled it, by position or by name." };
  if (!key)
    return { ok: false, error: "TypeError: f() missing 1 required keyword-only argument: 'key'", why: "Parameters after *args are keyword-only: key can only be passed as key=..., and it has no default." };
  return {
    ok: true,
    a: slots.a,
    b: slots.b ?? { v: "10", src: "default" },
    args,
    key,
    flag: flag ?? { v: "False", src: "default" },
    kwargs,
  };
}

const SRC_COLOR: Record<Src, string> = { positional: C.blue, keyword: C.orange, default: C.faint, "*nums": C.aqua, "**opts": C.yellow };

const pyTuple = (xs: string[]) => (xs.length === 0 ? "()" : xs.length === 1 ? `(${xs[0]},)` : `(${xs.join(", ")})`);

const argText = (a: Arg) => (a.kind === "pos" ? a.v : a.kind === "star" ? "*nums" : a.kind === "kw" ? `${a.k}=${a.v}` : "**opts");

const PRESETS: { label: string; call: Arg[] }[] = [
  { label: "f(1, key=2)", call: [{ kind: "pos", v: "1" }, { kind: "kw", k: "key", v: "2" }] },
  {
    label: "f(1, 2, 3, 4, key=5, x=6)",
    call: [{ kind: "pos", v: "1" }, { kind: "pos", v: "2" }, { kind: "pos", v: "3" }, { kind: "pos", v: "4" }, { kind: "kw", k: "key", v: "5" }, { kind: "kw", k: "x", v: "6" }],
  },
  { label: "f(*nums, **opts)", call: [{ kind: "star" }, { kind: "dstar" }] },
  { label: "f(1, a=2, key=3)", call: [{ kind: "pos", v: "1" }, { kind: "kw", k: "a", v: "2" }, { kind: "kw", k: "key", v: "3" }] },
  { label: "f(b=5, key=1)", call: [{ kind: "kw", k: "b", v: "5" }, { kind: "kw", k: "key", v: "1" }] },
  { label: "f(1, key='k', **opts)", call: [{ kind: "pos", v: "1" }, { kind: "kw", k: "key", v: "'k'" }, { kind: "dstar" }] },
];

function ParamRow({ name, kind, children }: { name: string; kind: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 border-b border-zinc-100 py-1.5 last:border-0">
      <div>
        <div className="font-mono text-[13px] font-bold text-zinc-900">{name}</div>
        <div className="text-[10.5px] text-zinc-400">{kind}</div>
      </div>
      <div className="flex min-h-7 flex-wrap items-center gap-1">{children}</div>
    </div>
  );
}

function Val({ b }: { b: Bound }) {
  return (
    <span className="pi-pop inline-flex items-center gap-1.5 rounded-md bg-white px-2 py-0.5 font-mono text-[12.5px] font-semibold text-zinc-900 ring-1 ring-zinc-200">
      <span className="size-2 rounded-full" style={{ background: SRC_COLOR[b.src] }} />
      {b.v}
      <span className="font-sans text-[10px] font-normal text-zinc-400">{b.src}</span>
    </span>
  );
}

export function ArgsBinder() {
  const [call, setCall] = useState<Arg[]>(PRESETS[1].call);
  const res = bind(call);
  const pos = call.filter((a) => a.kind === "pos" || a.kind === "star");
  const kws = call.filter((a) => a.kind === "kw" || a.kind === "dstar");
  const ordered = [...pos, ...kws];
  const hasKw = (k: string) => call.some((a) => a.kind === "kw" && a.k === k);

  const MAX_ARGS = 9;
  const full = call.length >= MAX_ARGS;
  const add = (a: Arg) => setCall([...call, a].slice(0, MAX_ARGS));
  const removeAt = (i: number) => setCall(ordered.filter((_, j) => j !== i));

  return (
    <Figure
      title="Packing and unpacking arguments"
      caption={
        <>
          Build a call to <code>def f(a, b=10, *args, key, flag=False, **kwargs)</code>. Positionals fill <code>a</code> and <code>b</code> left to
          right and any extras are <strong>packed</strong> into the tuple <code>args</code>; keywords fill by name and unknown names are packed into
          the dict <code>kwargs</code>. At the call site, <code>*nums</code> and <code>**opts</code> <strong>unpack</strong> a list and a dict into
          separate arguments. Click a chip in the call to remove it.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 text-[12px] font-medium text-zinc-600">positional</span>
            {POS_CHOICES.map((v) => (
              <Button key={v} size="sm" onClick={() => add({ kind: "pos", v })} disabled={full}>
                <span className="font-mono">{v}</span>
              </Button>
            ))}
            <Button size="sm" onClick={() => add({ kind: "star" })} disabled={full || call.some((a) => a.kind === "star")}>
              <span className="font-mono">*nums</span>
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 text-[12px] font-medium text-zinc-600">keyword</span>
            {KW_CHOICES.map(([k, v]) => (
              <Button key={k} size="sm" onClick={() => add({ kind: "kw", k, v })} disabled={full || hasKw(k)}>
                <span className="font-mono">
                  {k}={v}
                </span>
              </Button>
            ))}
            <Button size="sm" onClick={() => add({ kind: "dstar" })} disabled={full || call.some((a) => a.kind === "dstar")}>
              <span className="font-mono">**opts</span>
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-20 text-[12px] font-medium text-zinc-600">try</span>
            {PRESETS.map((p) => (
              <Button key={p.label} size="sm" variant="ghost" onClick={() => setCall(p.call)}>
                <span className="font-mono">{p.label}</span>
              </Button>
            ))}
            <Button size="sm" variant="ghost" onClick={() => setCall([])}>
              clear
            </Button>
          </div>
        </div>
      }
    >
      <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2.5">
        <div className="font-mono text-[11px] text-zinc-500">nums = [5, 6]&nbsp;&nbsp;&nbsp; opts = {"{"}&apos;key&apos;: &apos;o&apos;, &apos;y&apos;: 0{"}"}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1 font-mono text-[15px] font-semibold text-zinc-900">
          f(
          {ordered.map((a, i) => (
            <span key={`${i}-${argText(a)}`} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => removeAt(i)}
                title="Remove"
                className={`pi-pop rounded-md px-1.5 py-0.5 ring-1 transition-colors hover:bg-rose-50 hover:ring-rose-300 ${
                  a.kind === "pos" ? "bg-sky-50 ring-sky-200" : a.kind === "kw" ? "bg-orange-50 ring-orange-200" : a.kind === "star" ? "bg-emerald-50 ring-emerald-200" : "bg-amber-50 ring-amber-200"
                }`}
              >
                {argText(a)}
              </button>
              {i < ordered.length - 1 && <span className="text-zinc-400">,</span>}
            </span>
          ))}
          )
        </div>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className={`rounded-xl border px-3 py-1 ${res.ok ? "border-zinc-200 bg-white" : "border-rose-200 bg-rose-50/40"}`}>
          {res.ok ? (
            <>
              <ParamRow name="a" kind="positional-or-keyword">
                <Val b={res.a} />
              </ParamRow>
              <ParamRow name="b=10" kind="positional-or-keyword">
                <Val b={res.b} />
              </ParamRow>
              <ParamRow name="*args" kind="packs extra positionals">
                <span className="font-mono text-[12px] text-zinc-500">{pyTuple(res.args.map((x) => x.v))}</span>
                {res.args.map((x, i) => (
                  <Val key={i} b={x} />
                ))}
              </ParamRow>
              <ParamRow name="key" kind="keyword-only, required">
                <Val b={res.key} />
              </ParamRow>
              <ParamRow name="flag=False" kind="keyword-only">
                <Val b={res.flag} />
              </ParamRow>
              <ParamRow name="**kwargs" kind="packs extra keywords">
                <span className="font-mono text-[12px] text-zinc-500">{`{${res.kwargs.map(([k, b]) => `'${k}': ${b.v}`).join(", ")}}`}</span>
                {res.kwargs.map(([k, b]) => (
                  <Val key={k} b={{ ...b, v: `${k}=${b.v}` }} />
                ))}
              </ParamRow>
            </>
          ) : (
            <div className="py-6 text-center">
              <div className="pi-pop font-mono text-[13px] font-semibold text-rose-700">{res.error}</div>
              <div className="mx-auto mt-2 max-w-md text-[13px] text-zinc-600">{res.why}</div>
            </div>
          )}
        </div>
        <div className="space-y-2 text-[12.5px] text-zinc-600">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">binding rules, in order</div>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Expand <code>*iterable</code> and <code>**mapping</code> at the call site; a duplicate keyword is an error.</li>
            <li>Positionals fill a, b in order; the rest go into <code>args</code>.</li>
            <li>Keywords fill parameters by name; a name already filled is an error; unknown names go into <code>kwargs</code>.</li>
            <li>Missing parameters take defaults, or raise TypeError.</li>
          </ol>
          <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px]">
            {(Object.keys(SRC_COLOR) as Src[]).map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: SRC_COLOR[k] }} />
                {k}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}
