"use client";

import { useMemo, useState } from "react";
import { Button, ControlGrid, Segmented } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { CodePane, OutputPane } from "./_shared-a";

const POP = { transformBox: "fill-box", transformOrigin: "center" } as const;

// ------------------------------------------------------------------
// 1. Attribute lookup: instance __dict__ -> class -> bases.
// ------------------------------------------------------------------

type Who = "rex" | "fido";
type BoxId = "inst" | "Dog" | "Animal" | "object";
type AttrVisit = { box: BoxId; verdict: "hit" | "miss" | "skip" };
const ATTRS = ["name", "sound", "speak", "kind", "tricks", "legs", "__repr__", "age"] as const;
type Attr = (typeof ATTRS)[number];

const ANIMAL_CODE = [
  "class Animal:",
  '    kind = "animal"',
  "    @property",
  "    def legs(self): return 4",
  '    def speak(self): return "..."',
  "",
  "class Dog(Animal):",
  '    sound = "woof"',
  "    tricks = []            # class attribute: ONE list",
  "    def __init__(self, name):",
  "        self.name = name",
  "    def speak(self): return self.sound",
  "",
  'rex, fido = Dog("Rex"), Dog("Fido")',
];

const listRepr = (xs: string[]) => `[${xs.map((x) => `'${x}'`).join(", ")}]`;

export function AttributeLookup() {
  const [who, setWho] = useState<Who>("rex");
  const [attr, setAttr] = useState<Attr>("sound");
  const [shadow, setShadow] = useState(false);
  const [shared, setShared] = useState<string[]>([]);
  const [own, setOwn] = useState<string[] | null>(null);
  const [k, setK] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);

  const instDict: [string, string][] = [["name", who === "rex" ? "'Rex'" : "'Fido'"]];
  if (who === "rex" && shadow) instDict.push(["sound", "'yip'"]);
  if (who === "rex" && own) instDict.push(["tricks", listRepr(own)]);
  const dicts: Record<BoxId, [string, string][]> = {
    inst: instDict,
    Dog: [
      ["sound", "'woof'"],
      ["tricks", listRepr(shared)],
      ["__init__", "<function>"],
      ["speak", "<function>"],
    ],
    Animal: [
      ["kind", "'animal'"],
      ["legs", "<property>"],
      ["speak", "<function>"],
    ],
    object: [
      ["__init__", "<slot wrapper>"],
      ["__repr__", "<slot wrapper>"],
      ["__eq__", "<slot wrapper>"],
      ["__hash__", "<slot wrapper>"],
    ],
  };

  const order: BoxId[] = ["inst", "Dog", "Animal", "object"];
  let visits: AttrVisit[] = [];
  let hitBox: BoxId | null = null;
  if (attr === "legs") {
    visits = [
      { box: "Dog", verdict: "miss" },
      { box: "Animal", verdict: "hit" },
      { box: "inst", verdict: "skip" },
    ];
    hitBox = "Animal";
  } else {
    for (const b of order) {
      const has = dicts[b].some(([key]) => key === attr);
      visits.push({ box: b, verdict: has ? "hit" : "miss" });
      if (has) {
        hitBox = b;
        break;
      }
    }
  }
  const finished = k >= visits.length;
  useInterval(!finished, 600, () => setK(k + 1));

  const tricksNow = who === "rex" && own ? own : shared;
  let result = "";
  let error = "";
  let explain = "";
  if (attr === "legs") {
    result = "4";
    explain =
      "legs is a property (a data descriptor). It wins over the object's own dict. So Python checks the classes first, finds it on Animal and runs it. Even rex.__dict__['legs'] = 3 would not hide it.";
  } else if (hitBox === null) {
    error = `AttributeError: 'Dog' object has no attribute '${attr}'`;
    explain = "Not on the object, and not in Dog, Animal or object. As a last step Python would call __getattr__, if the class had one.";
  } else {
    const val = dicts[hitBox].find(([key]) => key === attr)?.[1] ?? "";
    if (attr === "speak") {
      result = `<bound method Dog.speak of <Dog object at 0x…>>`;
      explain = "Found on Dog first, so Dog.speak beats Animal.speak. You get a bound method: the function with self already filled in.";
    } else if (attr === "__repr__") {
      result = `<method-wrapper '__repr__' of Dog object at 0x…>`;
      explain = "Dog and Animal have no __repr__, so the search reaches object, the class under every class. Default behavior comes from there.";
    } else {
      result = val;
      if (attr === "sound")
        explain =
          hitBox === "inst"
            ? "rex has its own sound, which hides Dog.sound. fido still sees 'woof'. Writing rex.sound = … changed rex only, not the class."
            : "Not on the object itself, so Python moves on to the class: Dog.sound. Every Dog shares it.";
      else if (attr === "tricks")
        explain =
          hitBox === "inst"
            ? "rex.tricks = [...] gave rex a list of its own, which hides the class list. rex and fido no longer share."
            : `tricks lives on the class: rex and fido see the very same list. Adding through any dog changes that one list (${listRepr(tricksNow)}). The fix: create it in __init__ (self.tricks = []).`;
      else if (attr === "kind") explain = "Not on the object, not on Dog: found one level up on Animal. A parent class makes the search path longer.";
      else explain = "Found right away in the object's own dict. __init__ put it there.";
    }
  }

  const look = (a: Attr) => {
    setAttr(a);
    setK(0);
  };

  const boxTitle: Record<BoxId, string> = { inst: `${who}.__dict__`, Dog: "Dog.__dict__", Animal: "Animal.__dict__", object: "object.__dict__" };
  const shown = visits.slice(0, k);
  const cur = finished ? null : visits[k];

  return (
    <Figure
      title="Where Python finds a name, one box at a time"
      caption={
        <>
          <code>obj.attr</code> searches the object&apos;s own <code>__dict__</code>, then the class, then each parent class, and stops at the first
          hit. <code>obj.attr = v</code> usually writes on the object. One exception: a <code>property</code> on the class wins over the object. Press
          the buttons to change things, then look again.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Segmented
              label="Object"
              value={who}
              onChange={(v) => {
                setWho(v);
                setK(0);
              }}
              options={[
                { value: "rex", label: "rex" },
                { value: "fido", label: "fido" },
              ]}
            />
            <div>
              <div className="mb-1.5 text-[13px] font-medium text-zinc-700">Look up</div>
              <div className="flex flex-wrap gap-1">
                {ATTRS.map((a) => (
                  <Button key={a} size="sm" variant={a === attr ? "primary" : "secondary"} onClick={() => look(a)}>
                    <span className="font-mono">.{a}</span>
                  </Button>
                ))}
              </div>
            </div>
          </ControlGrid>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-medium text-zinc-600">Change:</span>
            <Button
              size="sm"
              onClick={() => {
                setShadow(!shadow);
                setFlash(shadow ? "del rex.sound" : 'rex.sound = "yip"');
                setWho("rex");
                look("sound");
              }}
            >
              <span className="font-mono">{shadow ? "del rex.sound" : 'rex.sound = "yip"'}</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                const t = ["sit", "roll", "beg", "fetch"][(own ?? shared).length % 4];
                if (own) setOwn([...own, t]);
                else setShared([...shared, t]);
                setFlash(`rex.tricks.append("${t}")`);
                setWho("fido");
                look("tricks");
              }}
            >
              <span className="font-mono">rex.tricks.append(…)</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setOwn(["roll"]);
                setFlash('rex.tricks = ["roll"]');
                setWho("rex");
                look("tricks");
              }}
              disabled={own !== null}
            >
              <span className="font-mono">rex.tricks = [&quot;roll&quot;]</span>
            </Button>
            <div className="flex-1" />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setShadow(false);
                setShared([]);
                setOwn(null);
                setFlash(null);
                setK(0);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-3">
          <CodePane lines={ANIMAL_CODE} />
          <OutputPane
            label={flash ? `after ${flash}` : "result"}
            lines={finished && result ? [`>>> ${who}.${attr}`, result] : [`>>> ${who}.${attr}`]}
            error={finished && error ? error : undefined}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          {order.map((b, i) => {
            const v = shown.find((x) => x.box === b)?.verdict ?? (cur?.box === b ? "checking" : null);
            const ring =
              v === "checking"
                ? "border-orange-400 ring-4 ring-orange-200"
                : v === "hit"
                  ? "border-emerald-500 ring-4 ring-emerald-200"
                  : v === "skip"
                    ? "border-dashed border-zinc-300 opacity-60"
                    : v === "miss"
                      ? "border-zinc-300 opacity-80"
                      : "border-zinc-200";
            return (
              <div key={b}>
                {i > 0 && <div className="-my-0.5 pl-6 text-[11px] text-zinc-400">↓ {i === 1 ? "type(obj)" : "next in Dog.__mro__"}</div>}
                <div className={`rounded-xl border-2 bg-white px-3 py-2 transition-all duration-300 ${ring}`}>
                  <div className="flex items-center gap-2">
                    <span className={`font-mono text-[12px] font-bold ${b === "inst" ? "text-amber-700" : "text-violet-700"}`}>{boxTitle[b]}</span>
                    {v && v !== "checking" && (
                      <span
                        className={`pi-pop ml-auto rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                          v === "hit" ? "bg-emerald-600 text-white" : v === "skip" ? "bg-zinc-100 text-zinc-500" : "bg-zinc-200 text-zinc-600"
                        }`}
                      >
                        {v === "hit" ? `found .${attr}` : v === "skip" ? "skipped: the property wins" : `no .${attr}`}
                      </span>
                    )}
                    {v === "checking" && <span className="ml-auto animate-pulse text-[10.5px] font-semibold text-orange-600">checking…</span>}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {dicts[b].map(([key, val]) => (
                      <span
                        key={key}
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] ring-1 ${
                          key === attr && v === "hit" ? "bg-emerald-50 text-emerald-900 ring-emerald-300" : "bg-zinc-50 text-zinc-700 ring-zinc-200"
                        }`}
                      >
                        {key}: {val}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-4">
        <Narration>{finished ? explain : `Looking for .${attr} …`}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. C3 linearization, step by step.
// ------------------------------------------------------------------

type HierKey = "diamond" | "diamondCB" | "wiki" | "bad";
type Hier = { bases: Record<string, string[]>; target: string; pos: Record<string, [number, number]>; code: string[]; label: string };

const HIERS: Record<HierKey, Hier> = {
  diamond: {
    label: "Diamond D(B, C)",
    target: "D",
    bases: { A: ["object"], B: ["A"], C: ["A"], D: ["B", "C"] },
    pos: { object: [300, 26], A: [300, 90], B: [190, 160], C: [410, 160], D: [300, 232] },
    code: ["class A: ...", "class B(A): ...", "class C(A): ...", "class D(B, C): ..."],
  },
  diamondCB: {
    label: "Diamond D(C, B)",
    target: "D",
    bases: { A: ["object"], B: ["A"], C: ["A"], D: ["C", "B"] },
    pos: { object: [300, 26], A: [300, 90], B: [190, 160], C: [410, 160], D: [300, 232] },
    code: ["class A: ...", "class B(A): ...", "class C(A): ...", "class D(C, B): ..."],
  },
  wiki: {
    label: "Bigger: Z(K1, K2, K3)",
    target: "Z",
    bases: { A: ["object"], B: ["object"], C: ["object"], D: ["object"], E: ["object"], K1: ["A", "B", "C"], K2: ["D", "B", "E"], K3: ["D", "A"], Z: ["K1", "K2", "K3"] },
    pos: { object: [300, 22], A: [80, 92], B: [190, 92], C: [300, 92], D: [410, 92], E: [520, 92], K1: [150, 166], K2: [300, 166], K3: [450, 166], Z: [300, 238] },
    code: ["class A: ...   # also B, C, D, E", "class K1(A, B, C): ...", "class K2(D, B, E): ...", "class K3(D, A): ...", "class Z(K1, K2, K3): ..."],
  },
  bad: {
    label: "Impossible: X(A, B)",
    target: "X",
    bases: { A: ["object"], B: ["A"], X: ["A", "B"] },
    pos: { object: [300, 26], A: [300, 96], B: [420, 164], X: [270, 234] },
    code: ["class A: ...", "class B(A): ...", "class X(A, B): ...   # A before its own subclass?"],
  },
};

function linearize(cls: string, bases: Record<string, string[]>): string[] | null {
  if (cls === "object") return ["object"];
  const seqs: string[][] = [];
  for (const b of bases[cls]) {
    const l = linearize(b, bases);
    if (!l) return null;
    seqs.push(l);
  }
  seqs.push(bases[cls]);
  const m = mergeTrace(seqs).result;
  return m ? [cls, ...m] : null;
}

type MStep = { lists: string[][]; out: string[]; cand: string; from: number; blocker: number };

function mergeTrace(seqs: string[][]): { steps: MStep[]; result: string[] | null } {
  let lists = seqs.map((l) => l.slice());
  const out: string[] = [];
  const steps: MStep[] = [];
  while (lists.some((l) => l.length)) {
    let accepted = false;
    for (let i = 0; i < lists.length; i++) {
      if (!lists[i].length) continue;
      const cand = lists[i][0];
      const blocker = lists.findIndex((l) => l.indexOf(cand) > 0);
      steps.push({ lists: lists.map((l) => l.slice()), out: out.slice(), cand, from: i, blocker });
      if (blocker === -1) {
        out.push(cand);
        lists = lists.map((l) => l.filter((x) => x !== cand));
        accepted = true;
        break;
      }
    }
    if (!accepted) return { steps, result: null };
  }
  return { steps, result: out };
}

export function MroLab() {
  const [hk, setHk] = useState<HierKey>("diamond");
  const h = HIERS[hk];
  const { parents, trace, labels } = useMemo(() => {
    const ps = h.bases[h.target];
    const pl = ps.map((p) => linearize(p, h.bases) ?? []);
    const seqs = [...pl, ps];
    return { parents: ps, trace: mergeTrace(seqs), labels: [...ps.map((p) => `L[${p}]`), "bases"] };
  }, [h]);
  const total = trace.steps.length + 2; // intro + steps + verdict
  const st = useStepper(total, { interval: 1300 });
  const si = st.i - 1;
  const step = si >= 0 && si < trace.steps.length ? trace.steps[si] : null;
  const atEnd = st.i === total - 1;
  const out = atEnd ? (trace.result ?? trace.steps[trace.steps.length - 1]?.out ?? []) : step ? step.out : [];
  const lists = step ? step.lists : atEnd ? [] : [...parents.map((p) => linearize(p, h.bases) ?? []), parents];
  const full = atEnd && trace.result ? [h.target, ...trace.result] : [h.target, ...out];

  let note = `Python builds ${h.target}.__mro__ (the search order) once, when the class is created. It is ${h.target}, then a merge of these lists: ${labels.join(", ")}. L[X] means the search order of class X.`;
  if (step) {
    note =
      step.blocker === -1
        ? `${step.cand} is at the front of ${labels[step.from]} and waits behind nothing in any list, so take it.`
        : `${step.cand} is at the front of ${labels[step.from]}, but in ${labels[step.blocker]} something is ahead of it. Skip it and try the front of the next list.`;
  } else if (atEnd) {
    note = trace.result
      ? `${h.target}.__mro__ = (${full.join(", ")}). Each class comes before its parents, and parents stay in the order you wrote them.${hk.startsWith("diamond") ? " Note A comes only once, after both B and C." : ""}`
      : `No front item can be taken: X(A, B) asks for A before B, but B(A) needs B before A. Python refuses: TypeError: Cannot create a consistent method resolution order (MRO) for bases A, B.`;
  }

  const edges: [string, string][] = [];
  for (const [c, bs] of Object.entries(h.bases)) for (const b of bs) edges.push([c, b]);
  const outIdx = new Map(full.map((c, i) => [c, i + 1]));

  return (
    <Figure
      title="C3: how Python orders the parent classes"
      caption={
        <>
          The rule: take the first front item (top list first) that is <strong>not</strong> further back in any list. Repeat. So children come
          before parents, in the order you wrote them. <code>super()</code> means &quot;the next class in this order&quot;, not &quot;my
          parent&quot;.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Hierarchy"
            value={hk}
            onChange={(v) => {
              setHk(v);
              st.reset();
            }}
            options={(Object.keys(HIERS) as HierKey[]).map((key) => ({ value: key, label: HIERS[key].label }))}
          />
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="min-w-0 space-y-3">
          <CodePane lines={h.code} />
          <div className="rounded-xl border border-zinc-200 bg-white p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">merge</div>
            <div className="mt-2 space-y-1.5">
              {lists.map((l, li) => (
                <div key={li} className="flex items-center gap-2">
                  <span className="w-14 shrink-0 font-mono text-[11px] text-zinc-500">{labels[li]}</span>
                  <div className="flex flex-wrap gap-1">
                    {l.length === 0 && <span className="text-[11px] text-zinc-300">empty</span>}
                    {l.map((c, ci) => {
                      const isCand = step && li === step.from && ci === 0;
                      const isBlockTail = step && step.blocker === li && ci > 0 && c === step.cand;
                      const cls = isCand
                        ? step.blocker === -1
                          ? "bg-emerald-600 text-white ring-emerald-600"
                          : "bg-rose-100 text-rose-800 ring-rose-400"
                        : isBlockTail
                          ? "bg-rose-50 text-rose-700 ring-rose-300 ring-2"
                          : ci === 0
                            ? "bg-sky-50 text-sky-900 ring-sky-200"
                            : "bg-zinc-50 text-zinc-600 ring-zinc-200";
                      return (
                        <span key={`${c}-${ci}`} className={`rounded-md px-2 py-0.5 font-mono text-[12px] font-semibold ring-1 transition-colors ${cls}`}>
                          {c}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-zinc-100 pt-2.5">
              <span className="mr-1 font-mono text-[11px] text-zinc-500">L[{h.target}] =</span>
              {full.map((c, i) => (
                <span key={`${c}-${i}`} className={`pi-pop rounded-md px-2 py-0.5 font-mono text-[12px] font-bold ${i === 0 ? "bg-zinc-800 text-white" : "bg-emerald-100 text-emerald-900"}`}>
                  {c}
                </span>
              ))}
              {atEnd && !trace.result && <span className="pi-pop rounded-md bg-rose-600 px-2 py-0.5 font-mono text-[12px] font-bold text-white">TypeError</span>}
            </div>
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-zinc-200 bg-zinc-50/60 p-2">
          <div className="min-w-0">
            <svg viewBox="0 0 600 262" className="block h-auto w-full" role="img" aria-label="Class inheritance graph with MRO order">
              <defs>
                <marker id="mro-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M0,0 L10,5 L0,10 z" fill={C.faint} />
                </marker>
              </defs>
              {edges.map(([c, b]) => {
                const [x1, y1] = h.pos[c];
                const [x2, y2] = h.pos[b];
                const len = Math.hypot(x2 - x1, y2 - y1);
                const ux = (x2 - x1) / len;
                const uy = (y2 - y1) / len;
                return <line key={`${c}-${b}`} x1={x1 + ux * 20} y1={y1 + uy * 20} x2={x2 - ux * 22} y2={y2 - uy * 22} stroke={C.faint} strokeWidth={1.6} markerEnd="url(#mro-head)" />;
              })}
              {Object.entries(h.pos).map(([c, [x, y]]) => {
                const idx = outIdx.get(c);
                const isCand = step?.cand === c;
                const fill = idx ? C.green : c === h.target ? C.ink : "#ffffff";
                const stroke = isCand ? (step?.blocker === -1 ? C.green : C.red) : idx ? C.green : C.muted;
                return (
                  <g key={c}>
                    <circle cx={x} cy={y} r={19} fill={fill} stroke={stroke} strokeWidth={isCand ? 4 : 1.5} />
                    <text x={x} y={y + 4} textAnchor="middle" fontSize={c.length > 2 ? 9.5 : 13} fontWeight={700} fill={idx || c === h.target ? "#fff" : C.ink} fontFamily="ui-monospace, monospace">
                      {c === "object" ? "obj" : c}
                    </text>
                    {idx && (
                      <g key={`b${idx}`} className="pi-pop" style={POP}>
                        <circle cx={x + 17} cy={y - 15} r={9} fill={C.orange} />
                        <text x={x + 17} y={y - 11.5} textAnchor="middle" fontSize={10} fontWeight={700} fill="#fff">
                          {idx}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
          {hk.startsWith("diamond") && atEnd && (
            <div className="pi-pop mx-2 mb-2 rounded-lg bg-white px-3 py-2 text-[12.5px] text-zinc-700 ring-1 ring-zinc-200">
              If each <code>hi()</code> prints its class and calls <code>super().hi()</code>, then <code>D().hi()</code> prints{" "}
              <strong className="font-mono">{full.filter((c) => c !== "object").join(" ")}</strong>. From inside{" "}
              <code>{full[1]}</code>, <code>super()</code> goes to <code>{full[2]}</code>, a class that is not its parent.
            </div>
          )}
        </div>
      </div>
      <div className="mt-4">
        <Narration>{note}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Operators -> dunder methods, with NotImplemented fallback.
// ------------------------------------------------------------------

type Op = "+" | "*" | "==" | "<";
const OPERANDS = ["3", "1.5", "Fraction(1, 2)", "Decimal('0.1')", "Vec(1, 2)"];
const TYPE_NAMES = ["int", "float", "Fraction", "Decimal", "Vec"];
const DUNDER: Record<Op, [string, string]> = { "+": ["__add__", "__radd__"], "*": ["__mul__", "__rmul__"], "==": ["__eq__", "__eq__"], "<": ["__lt__", "__gt__"] };

// Generated by running every combination in CPython 3.10: [a.__op__(b), b.__rop__(a), result of the operator].
const OP_TABLE: Record<Op, [string, string, string][][]> = {
  "+": [
    [["6", "6", "6"], ["NotImplemented", "4.5", "4.5"], ["NotImplemented", "Fraction(7, 2)", "Fraction(7, 2)"], ["NotImplemented", "Decimal('3.1')", "Decimal('3.1')"], ["NotImplemented", "MISSING", "TypeError: unsupported operand type(s) for +: 'int' and 'Vec'"]],
    [["4.5", "NotImplemented", "4.5"], ["3.0", "3.0", "3.0"], ["NotImplemented", "2.0", "2.0"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for +: 'float' and 'decimal.Decimal'"], ["NotImplemented", "MISSING", "TypeError: unsupported operand type(s) for +: 'float' and 'Vec'"]],
    [["Fraction(7, 2)", "NotImplemented", "Fraction(7, 2)"], ["2.0", "NotImplemented", "2.0"], ["Fraction(1, 1)", "Fraction(1, 1)", "Fraction(1, 1)"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for +: 'Fraction' and 'decimal.Decimal'"], ["NotImplemented", "MISSING", "TypeError: unsupported operand type(s) for +: 'Fraction' and 'Vec'"]],
    [["Decimal('3.1')", "NotImplemented", "Decimal('3.1')"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for +: 'decimal.Decimal' and 'float'"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for +: 'decimal.Decimal' and 'Fraction'"], ["Decimal('0.2')", "Decimal('0.2')", "Decimal('0.2')"], ["NotImplemented", "MISSING", "TypeError: unsupported operand type(s) for +: 'decimal.Decimal' and 'Vec'"]],
    [["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for +: 'Vec' and 'int'"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for +: 'Vec' and 'float'"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for +: 'Vec' and 'Fraction'"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for +: 'Vec' and 'decimal.Decimal'"], ["Vec(2, 4)", "MISSING", "Vec(2, 4)"]],
  ],
  "*": [
    [["9", "9", "9"], ["NotImplemented", "4.5", "4.5"], ["NotImplemented", "Fraction(3, 2)", "Fraction(3, 2)"], ["NotImplemented", "Decimal('0.3')", "Decimal('0.3')"], ["NotImplemented", "Vec(3, 6)", "Vec(3, 6)"]],
    [["4.5", "NotImplemented", "4.5"], ["2.25", "2.25", "2.25"], ["NotImplemented", "0.75", "0.75"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for *: 'float' and 'decimal.Decimal'"], ["NotImplemented", "Vec(1.5, 3.0)", "Vec(1.5, 3.0)"]],
    [["Fraction(3, 2)", "NotImplemented", "Fraction(3, 2)"], ["0.75", "NotImplemented", "0.75"], ["Fraction(1, 4)", "Fraction(1, 4)", "Fraction(1, 4)"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for *: 'Fraction' and 'decimal.Decimal'"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for *: 'Fraction' and 'Vec'"]],
    [["Decimal('0.3')", "NotImplemented", "Decimal('0.3')"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for *: 'decimal.Decimal' and 'float'"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for *: 'decimal.Decimal' and 'Fraction'"], ["Decimal('0.01')", "Decimal('0.01')", "Decimal('0.01')"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for *: 'decimal.Decimal' and 'Vec'"]],
    [["Vec(3, 6)", "NotImplemented", "Vec(3, 6)"], ["Vec(1.5, 3.0)", "NotImplemented", "Vec(1.5, 3.0)"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for *: 'Vec' and 'Fraction'"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for *: 'Vec' and 'decimal.Decimal'"], ["NotImplemented", "NotImplemented", "TypeError: unsupported operand type(s) for *: 'Vec' and 'Vec'"]],
  ],
  "==": [
    [["True", "True", "True"], ["NotImplemented", "False", "False"], ["NotImplemented", "False", "False"], ["NotImplemented", "False", "False"], ["NotImplemented", "NotImplemented", "False"]],
    [["False", "NotImplemented", "False"], ["True", "True", "True"], ["NotImplemented", "False", "False"], ["NotImplemented", "False", "False"], ["NotImplemented", "NotImplemented", "False"]],
    [["False", "NotImplemented", "False"], ["False", "NotImplemented", "False"], ["True", "True", "True"], ["NotImplemented", "False", "False"], ["NotImplemented", "NotImplemented", "False"]],
    [["False", "NotImplemented", "False"], ["False", "NotImplemented", "False"], ["False", "NotImplemented", "False"], ["True", "True", "True"], ["NotImplemented", "NotImplemented", "False"]],
    [["NotImplemented", "NotImplemented", "False"], ["NotImplemented", "NotImplemented", "False"], ["NotImplemented", "NotImplemented", "False"], ["NotImplemented", "NotImplemented", "False"], ["True", "True", "True"]],
  ],
  "<": [
    [["False", "False", "False"], ["NotImplemented", "False", "False"], ["NotImplemented", "False", "False"], ["NotImplemented", "False", "False"], ["NotImplemented", "NotImplemented", "TypeError: '<' not supported between instances of 'int' and 'Vec'"]],
    [["True", "NotImplemented", "True"], ["False", "False", "False"], ["NotImplemented", "False", "False"], ["NotImplemented", "False", "False"], ["NotImplemented", "NotImplemented", "TypeError: '<' not supported between instances of 'float' and 'Vec'"]],
    [["True", "NotImplemented", "True"], ["True", "NotImplemented", "True"], ["False", "False", "False"], ["NotImplemented", "False", "False"], ["NotImplemented", "NotImplemented", "TypeError: '<' not supported between instances of 'Fraction' and 'Vec'"]],
    [["True", "NotImplemented", "True"], ["True", "NotImplemented", "True"], ["True", "NotImplemented", "True"], ["False", "False", "False"], ["NotImplemented", "NotImplemented", "TypeError: '<' not supported between instances of 'decimal.Decimal' and 'Vec'"]],
    [["NotImplemented", "NotImplemented", "TypeError: '<' not supported between instances of 'Vec' and 'int'"], ["NotImplemented", "NotImplemented", "TypeError: '<' not supported between instances of 'Vec' and 'float'"], ["NotImplemented", "NotImplemented", "TypeError: '<' not supported between instances of 'Vec' and 'Fraction'"], ["NotImplemented", "NotImplemented", "TypeError: '<' not supported between instances of 'Vec' and 'decimal.Decimal'"], ["NotImplemented", "NotImplemented", "TypeError: '<' not supported between instances of 'Vec' and 'Vec'"]],
  ],
};

const VEC_CODE = [
  "class Vec:",
  "    def __init__(self, x, y): self.x, self.y = x, y",
  "    def __add__(self, o):",
  "        if isinstance(o, Vec): return Vec(self.x + o.x, self.y + o.y)",
  "        return NotImplemented",
  "    def __mul__(self, k):",
  "        if isinstance(k, (int, float)): return Vec(self.x * k, self.y * k)",
  "        return NotImplemented",
  "    __rmul__ = __mul__              # 3 * v works via the fallback",
  "    def __eq__(self, o):",
  "        if isinstance(o, Vec): return (self.x, self.y) == (o.x, o.y)",
  "        return NotImplemented",
];

type DStep = { label: string; value: string; tone: "ok" | "ni" | "missing" | "skip" | "err" };

export function OperatorDispatch() {
  const [op, setOp] = useState<Op>("*");
  const [a, setA] = useState(0);
  const [b, setB] = useState(4);
  const [k, setK] = useState(0);

  const [fwd, refl, final] = OP_TABLE[op][a][b];
  const [fn, rfn] = DUNDER[op];
  const cmp = op === "==" || op === "<";
  const same = a === b;
  const isResult = (v: string) => v !== "NotImplemented" && v !== "MISSING";

  const steps: DStep[] = [];
  steps.push({ label: `${OPERANDS[a]}.${fn}(${OPERANDS[b]})`, value: fwd === "MISSING" ? `${TYPE_NAMES[a]} has no ${fn}` : fwd, tone: isResult(fwd) ? "ok" : fwd === "MISSING" ? "missing" : "ni" });
  if (!isResult(fwd)) {
    if (same && !cmp) steps.push({ label: `${OPERANDS[b]}.${rfn}(${OPERANDS[a]})`, value: "not tried: both values have the same type", tone: "skip" });
    else steps.push({ label: `${OPERANDS[b]}.${rfn}(${OPERANDS[a]})`, value: refl === "MISSING" ? `${TYPE_NAMES[b]} has no ${rfn}` : refl, tone: isResult(refl) ? "ok" : refl === "MISSING" ? "missing" : "ni" });
    const second = steps[1];
    if (second.tone !== "ok") {
      if (op === "==") steps.push({ label: `last check: ${OPERANDS[a]} is ${OPERANDS[b]}`, value: final, tone: "ok" });
      else steps.push({ label: "nobody could do it", value: final, tone: "err" });
    }
  }
  const finished = k >= steps.length;
  useInterval(!finished, 700, () => setK(k + 1));

  const pick = (fnSet: (v: number) => void, v: number) => {
    fnSet(v);
    setK(0);
  };

  const toneCls: Record<DStep["tone"], string> = {
    ok: "border-emerald-400 bg-emerald-50 text-emerald-900",
    ni: "border-amber-300 bg-amber-50 text-amber-900",
    missing: "border-zinc-300 bg-zinc-50 text-zinc-500",
    skip: "border-dashed border-zinc-300 bg-white text-zinc-400",
    err: "border-rose-400 bg-rose-50 text-rose-800",
  };

  let explain = "";
  if (finished) {
    const s0 = steps[0];
    if (s0.tone === "ok") explain = `${TYPE_NAMES[a]}.${fn} knows how to handle a ${TYPE_NAMES[b]}, so Python used its answer.`;
    else if (steps[1].tone === "ok")
      explain = `The left side could not do it ("I don't know this type"), so Python asked the right side with ${rfn}, and that worked.`;
    else if (op === "==") explain = "Both sides said NotImplemented, so == asks: is it the very same object? Two different objects are unequal. No error, unlike < or +.";
    else if (steps[1].tone === "skip") explain = `Same type on both sides, so Python does not try ${rfn}: ${TYPE_NAMES[a]}.${fn} already had its chance. You get a TypeError.`;
    else explain = "Both sides declined (NotImplemented or no method), so Python raises TypeError. Returning NotImplemented, not raising, lets the other side try.";
  }

  return (
    <Figure
      title="Which method does a sign call?"
      caption={
        <>
          <code>a + b</code> calls <code>a.__add__(b)</code>. If that returns <code>NotImplemented</code>, Python tries <code>b.__radd__(a)</code>.
          For <code>a &lt; b</code> it tries <code>b &gt; a</code>. At the end, <code>==</code> asks &quot;same object?&quot;. Every answer here came
          from real CPython, the usual Python. (One more rule: if <code>b</code>&apos;s class is a <em>child</em> of <code>a</code>&apos;s and
          redefines the reflected method, <code>b</code> goes first.)
        </>
      }
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            <Segmented label="left value a" size="sm" value={a} onChange={(v) => pick(setA, v)} options={OPERANDS.map((o, i) => ({ value: i, label: o }))} />
            <Segmented
              label="sign"
              value={op}
              onChange={(v) => {
                setOp(v);
                setK(0);
              }}
              options={(["+", "*", "==", "<"] as Op[]).map((o) => ({ value: o, label: o }))}
            />
            <Segmented label="right value b" size="sm" value={b} onChange={(v) => pick(setB, v)} options={OPERANDS.map((o, i) => ({ value: i, label: o }))} />
          </ControlGrid>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="min-w-0">
          <div className="mb-3 text-center font-mono text-xl font-bold text-zinc-900">
            {OPERANDS[a]} <span className="text-indigo-600">{op}</span> {OPERANDS[b]}
          </div>
          <div className="space-y-2">
            {steps.slice(0, Math.max(1, k)).map((s, i) => (
              <div key={`${op}-${a}-${b}-${i}`} className={`pi-pop rounded-xl border-2 px-3 py-2 ${toneCls[s.tone]}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-[12.5px] font-semibold">
                    {i + 1}. {s.label}
                  </span>
                  <span className="font-mono text-[12.5px] font-bold">→ {s.value}</span>
                </div>
              </div>
            ))}
          </div>
          {finished && (
            <div className={`pi-pop mt-3 rounded-xl px-4 py-2.5 text-center font-mono text-[15px] font-bold ${final.startsWith("TypeError") ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"}`}>
              {final}
            </div>
          )}
        </div>
        <details className="min-w-0 text-[12.5px]" open>
          <summary className="cursor-pointer font-medium text-zinc-700">The Vec class</summary>
          <CodePane lines={VEC_CODE} className="mt-2" />
        </details>
      </div>
      <div className="mt-4">
        <Narration>{finished ? explain : "Python is trying the methods one by one…"}</Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. The __eq__ / __hash__ contract, inside a set.
// ------------------------------------------------------------------

type HMode = "plain" | "dataclass" | "eqhash" | "frozen";
type Pt = { id: number; x: number; y: number; slot: number; storedHash: string };
type Act = "add" | "mutate" | "lookupNew" | "lookupP1";

const H_CODE: Record<HMode, string[]> = {
  plain: ["class Point:", "    def __init__(self, x, y):", "        self.x, self.y = x, y", "# inherits object.__eq__ (identity)", "# and object.__hash__ (from id)"],
  dataclass: ["@dataclass", "class Point:", "    x: int", "    y: int", "# generates __eq__ comparing fields,", "# so __hash__ is set to None"],
  eqhash: [
    "class Point:",
    "    def __init__(self, x, y): self.x, self.y = x, y",
    "    def __eq__(self, o):",
    "        return (self.x, self.y) == (o.x, o.y)",
    "    def __hash__(self):",
    "        return hash((self.x, self.y))   # mutable fields!",
  ],
  frozen: ["@dataclass(frozen=True)", "class Point:", "    x: int", "    y: int", "# __eq__ and __hash__ = hash((x, y));", "# assigning a field raises"],
};

// hash((1, 2)) & 7 == 3 and hash((5, 2)) & 7 == 7 in CPython (int tuples hash deterministically).
const VALUE_SLOT: Record<string, number> = { "1,2": 3, "5,2": 7 };
const VALUE_HASH: Record<string, string> = { "1,2": "-3550055125485641917", "5,2": "-5838399773923454241" };
// Identity hashes come from id(); pretend slots for successive objects.
const ID_SLOTS = [5, 1, 6, 2, 0, 4, 3, 7];

type HState = { pts: Pt[]; made: number; log: { cmd: string; out: string; err?: boolean }[]; path: number[]; hit: number | null };
const H0: HState = { pts: [], made: 0, log: [], path: [], hit: null };

function probe(pts: Pt[], start: number, matches: (p: Pt) => boolean): { path: number[]; found: Pt | null; free: number } {
  const path: number[] = [];
  let i = start;
  for (let n = 0; n < 8; n++) {
    path.push(i);
    const p = pts.find((q) => q.slot === i);
    if (!p) return { path, found: null, free: i };
    if (matches(p)) return { path, found: p, free: -1 };
    i = (i + 1) & 7;
  }
  return { path, found: null, free: -1 };
}

export function HashContract() {
  const [mode, setMode] = useState<HMode>("eqhash");
  const [s, setS] = useState<HState>(H0);

  const valueBased = mode === "eqhash" || mode === "frozen";
  const unhashable = mode === "dataclass";
  const p1 = s.pts.find((p) => p.id === 1) ?? null;

  function run(act: Act) {
    const log = s.log.slice(-6);
    if (act === "add") {
      const id = s.made + 1;
      const cmd = `s.add(Point(1, 2))${s.made === 0 ? "   # p1" : ""}`;
      if (unhashable) {
        setS({ ...s, log: [...log, { cmd, out: "TypeError: unhashable type: 'Point'", err: true }], path: [], hit: null });
        return;
      }
      const start = valueBased ? VALUE_SLOT["1,2"] : ID_SLOTS[(id - 1) % 8];
      const res = probe(s.pts, start, (p) => (valueBased ? p.storedHash === VALUE_HASH["1,2"] && p.x === 1 && p.y === 2 : false));
      if (res.found) {
        setS({ ...s, made: id, log: [...log, { cmd, out: `already present (equal to p${res.found.id}): len(s) stays ${s.pts.length}` }], path: res.path, hit: res.found.slot });
        return;
      }
      if (res.free < 0) return;
      const pt: Pt = { id, x: 1, y: 2, slot: res.free, storedHash: valueBased ? VALUE_HASH["1,2"] : `id-hash #${id}` };
      setS({ pts: [...s.pts, pt], made: id, log: [...log, { cmd, out: `added p${id} to slot ${res.free}: len(s) = ${s.pts.length + 1}` }], path: res.path, hit: res.free });
      return;
    }
    if (act === "mutate") {
      if (!p1) return;
      if (mode === "frozen") {
        setS({ ...s, log: [...log, { cmd: "p1.x = 5", out: "FrozenInstanceError: cannot assign to field 'x'", err: true }], path: [], hit: null });
        return;
      }
      setS({
        ...s,
        pts: s.pts.map((p) => (p.id === 1 ? { ...p, x: 5 } : p)),
        log: [...log, { cmd: "p1.x = 5", out: valueBased ? "allowed… but p1's hash is now different" : "allowed (hash is identity-based, unaffected)" }],
        path: [],
        hit: null,
      });
      return;
    }
    // lookups
    const isP1 = act === "lookupP1";
    const cmd = isP1 ? "p1 in s" : "Point(1, 2) in s";
    if (unhashable) {
      setS({ ...s, log: [...log, { cmd, out: "TypeError: unhashable type: 'Point'", err: true }], path: [], hit: null });
      return;
    }
    if (isP1 && !p1) return;
    let start: number;
    let hashStr: string;
    let px = 1;
    if (isP1 && p1) {
      px = p1.x;
      hashStr = valueBased ? VALUE_HASH[`${p1.x},2`] : `id-hash #1`;
      start = valueBased ? VALUE_SLOT[`${p1.x},2`] : ID_SLOTS[0];
    } else {
      const fresh = s.made + 1;
      hashStr = valueBased ? VALUE_HASH["1,2"] : `id-hash #${fresh}`;
      start = valueBased ? VALUE_SLOT["1,2"] : ID_SLOTS[(fresh - 1) % 8];
    }
    const res = probe(s.pts, start, (p) => {
      if (isP1 && p.id === 1) return true; // identity check comes first
      if (!valueBased) return false;
      return p.storedHash === hashStr && p.x === px && p.y === 2;
    });
    const made = isP1 ? s.made : s.made + 1;
    setS({ ...s, made, log: [...log, { cmd, out: res.found ? "True" : "False" }], path: res.path, hit: res.found ? res.found.slot : null });
  }

  const last = s.log[s.log.length - 1];
  const stale = valueBased && p1 && p1.x !== 1;

  let explain =
    "Add Point(1, 2) twice and search for it. Then change p1 and search again. Try each class version. Equal objects need equal hashes, and a hash must not change while the object is in a set.";
  if (last) {
    if (last.out.startsWith("TypeError"))
      explain = "Writing __eq__ (by hand or with @dataclass) sets __hash__ to None. Equal objects with different hashes would break the set. Add frozen=True (or unsafe_hash=True, or your own __hash__).";
    else if (last.out.startsWith("FrozenInstanceError")) explain = "frozen=True stops changes to the fields, so the hash does not go out of date. This is the safe way to use such objects in sets and as dict keys.";
    else if (mode === "plain" && last.cmd.startsWith("s.add") && s.pts.length > 1)
      explain = "Without __eq__ and __hash__, equal means the very same object. Two Point(1, 2) are two objects, so the set holds both.";
    else if (mode === "plain" && last.cmd.startsWith("Point(1, 2) in"))
      explain = "A new Point(1, 2) is a different object, with a different hash, and it is not equal to the old one: False, though a look-alike is in the set.";
    else if (stale && last.cmd.includes(" in s"))
      explain = last.cmd.startsWith("p1")
        ? "p1 now hashes like (5, 2), so the search starts at slot 7, which is empty: False, though p1 sits in slot 3. Changing a hashed field broke the set."
        : last.out === "True"
          ? `Slot 3 holds p1, but p1 is (5, 2) now, so __eq__ says no. The search moves on and finds the newer Point(1, 2) in slot ${s.hit}: True. p1 itself is still lost.`
          : "Slot 3 holds p1 with the old hash of (1, 2), so the hashes match, but p1 == Point(1, 2) is now False. The search moves on, hits an empty slot: False. p1 cannot be found either way.";
    else if (stale && last.out.startsWith("added"))
      explain = `Slot 3 holds p1, but p1 is (5, 2) now, so __eq__ says it is not a repeat. The new point goes into the next free slot, ${s.hit}.`;
    else if (valueBased && last.out.startsWith("already")) explain = "Same hash, so same slot. The stored hash matches and __eq__ says equal: it is a repeat, so the set keeps one copy.";
    else if (valueBased && last.out === "True") explain = "hash(Point(1, 2)) leads to slot 3, the stored hash matches, and __eq__ agrees: True.";
  }

  return (
    <Figure
      title="__eq__ and __hash__ inside a set"
      caption={
        <>
          A set puts each object in a slot (a box) chosen by its hash, and notes the hash there. To search, it jumps to the slot, compares hashes,
          then calls <code>__eq__</code>. If a slot is taken, it tries the next one. This is a toy with 8 slots. The slots for x, y values are the real{" "}
          <code>hash((x, y)) &amp; 7</code> (the hash cut down to 0–7) from CPython.
        </>
      }
      controls={
        <div className="space-y-3">
          <Segmented
            label="Class version"
            value={mode}
            onChange={(v) => {
              setMode(v);
              setS(H0);
            }}
            options={[
              { value: "plain", label: "plain class" },
              { value: "dataclass", label: "@dataclass" },
              { value: "eqhash", label: "__eq__ + __hash__" },
              { value: "frozen", label: "@dataclass(frozen=True)" },
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => run("add")} disabled={s.pts.length >= 6}>
              <span className="font-mono">s.add(Point(1, 2))</span>
            </Button>
            <Button onClick={() => run("lookupNew")}>
              <span className="font-mono">Point(1, 2) in s</span>
            </Button>
            <Button onClick={() => run("lookupP1")} disabled={!p1}>
              <span className="font-mono">p1 in s</span>
            </Button>
            <Button onClick={() => run("mutate")} disabled={!p1 || (p1.x === 5 && mode !== "frozen")}>
              <span className="font-mono">p1.x = 5</span>
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setS(H0)}>
              Reset
            </Button>
          </div>
          <Readouts cols={3}>
            <Readout label="len(s)" value={s.pts.length} />
            <Readout label="__eq__" value={mode === "plain" ? "same object?" : "compares x, y"} />
            <Readout label="__hash__" value={mode === "plain" ? "from id()" : mode === "dataclass" ? "None" : "hash((x, y))"} color={stale ? C.red : undefined} />
          </Readouts>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-3">
          <CodePane lines={H_CODE[mode]} />
          <div className="rounded-xl bg-zinc-900 px-3.5 py-2.5 font-mono text-[12px] leading-6">
            <div className="mb-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-zinc-500">session</div>
            {s.log.length === 0 && <div className="text-zinc-600">s = set()</div>}
            {s.log.map((l, i) => (
              <div key={i}>
                <div className="text-zinc-300">&gt;&gt;&gt; {l.cmd}</div>
                <div className={l.err ? "text-rose-300" : "text-emerald-300"}>{l.out}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">the set&apos;s 8 slots</div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {Array.from({ length: 8 }, (_, slot) => {
              const p = s.pts.find((q) => q.slot === slot);
              const step = s.path.indexOf(slot);
              const isHit = s.hit === slot;
              const isStale = p && valueBased && p.x !== 1;
              const cls = isHit
                ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200"
                : step >= 0
                  ? "border-orange-400 bg-orange-50"
                  : p
                    ? isStale
                      ? "border-rose-400 bg-rose-50"
                      : "border-sky-300 bg-sky-50"
                    : "border-dashed border-zinc-300 bg-white";
              return (
                <div key={slot} className={`relative flex min-h-24 flex-col items-center justify-center rounded-lg border-2 px-1 py-1.5 text-center transition-colors duration-300 ${cls}`}>
                  <span className="absolute left-1 top-0.5 font-mono text-[9px] text-zinc-400">{slot}</span>
                  {step >= 0 && (
                    <span key={`${s.log.length}-${step}`} className="pi-pop absolute right-1 top-0.5 rounded-full bg-orange-500 px-1 font-mono text-[9px] font-bold text-white">
                      {step + 1}
                    </span>
                  )}
                  {p ? (
                    <>
                      <span className="font-mono text-[12px] font-bold text-zinc-900">p{p.id}</span>
                      <span className="font-mono text-[10px] text-zinc-600">
                        ({p.x}, {p.y})
                      </span>
                      <span className="mt-0.5 font-mono text-[8.5px] leading-tight text-zinc-400" title={p.storedHash}>
                        hash {valueBased ? "of (1, 2)" : `#${p.id}`}
                      </span>
                      {isStale && <span className="mt-0.5 text-[9px] font-semibold text-rose-600">stale: now → 7</span>}
                    </>
                  ) : (
                    <span className="text-[10px] text-zinc-300">empty</span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-2 text-[11px] text-zinc-500">
            orange numbers = order in which slots were checked · green = where it stopped
          </div>
        </div>
      </div>
      <div className="mt-4">
        <Narration>{explain}</Narration>
      </div>
    </Figure>
  );
}
