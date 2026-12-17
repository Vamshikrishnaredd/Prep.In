"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { StepControls, useAnimationFrame, useStepper } from "@/components/viz/stepper";
import { Legend } from "@/components/viz/plot";
import { C, mix } from "@/components/viz/colors";

// ------------------------------------------------------------------
// Shared bits: tester figure, bottle shape, binary helpers.
// ------------------------------------------------------------------

const WINE = mix(C.violet, "#ffffff", 0.7);
const WINE_DARK = mix(C.violet, "#ffffff", 0.35);
const SIP = mix(C.blue, "#ffffff", 0.25);

const bit = (b: number, t: number) => (b >> t) & 1;
const toBin = (b: number, k: number) => b.toString(2).padStart(k, "0");
const ceilLog2 = (n: number) => Math.max(1, Math.ceil(Math.log2(n)));

type TesterState = "idle" | "dead" | "alive";

function TesterIcon({ state, size = 34 }: { state: TesterState; size?: number }) {
  const dead = state === "dead";
  const body = dead ? "#a1a1aa" : state === "alive" ? C.aqua : C.blue;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="mx-auto block">
      <circle cx="16" cy="10" r="6.5" fill={body} style={{ transition: "fill 500ms" }} />
      <path d="M4.5 31c0-7.5 5.2-11.5 11.5-11.5S27.5 23.5 27.5 31z" fill={body} style={{ transition: "fill 500ms" }} />
      {dead ? (
        <path d="M11.6 8l2.6 2.6M14.2 8l-2.6 2.6M17.8 8l2.6 2.6M20.4 8l-2.6 2.6M13 14h6" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="13.6" cy="9.4" r="1.15" fill="#ffffff" />
          <circle cx="18.4" cy="9.4" r="1.15" fill="#ffffff" />
          <path d="M13.4 12.8q2.6 1.8 5.2 0" stroke="#ffffff" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function TesterCard({
  name,
  weight,
  state,
  focused,
  marked,
  onClick,
  children,
}: {
  name: string;
  weight: string;
  state: TesterState;
  focused?: boolean;
  /** Red outline: e.g. "this tester sips the poisoned bottle". */
  marked?: boolean;
  onClick?: () => void;
  children?: ReactNode;
}) {
  const ring = focused ? "ring-2 ring-indigo-500" : marked ? "ring-2 ring-rose-400" : "ring-1 ring-zinc-200";
  const bg = state === "dead" ? "bg-zinc-100" : "bg-white";
  const body = (
    <>
      <TesterIcon state={state} />
      <span className="mt-1 font-mono text-[12px] font-semibold text-zinc-800">{name}</span>
      <span className="font-mono text-[10.5px] text-zinc-500">{weight}</span>
      {children}
    </>
  );
  const base = `flex min-w-0 flex-col items-center rounded-xl px-1 py-2 text-center transition-colors ${ring} ${bg}`;
  // Only a clickable card is a button; a display-only one must not look or announce itself as one.
  if (!onClick) return <div className={base}>{body}</div>;
  return (
    <button type="button" onClick={onClick} aria-pressed={focused} className={`${base} hover:bg-indigo-50/60`}>
      {body}
    </button>
  );
}

const COLS_CLASS: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  6: "grid-cols-3 sm:grid-cols-6",
  8: "grid-cols-4 sm:grid-cols-8",
  10: "grid-cols-5 sm:grid-cols-10",
};

/** A wine bottle drawn inside a w×h box at (x, y). */
function BottleShape({ x, y, w, h, fill, stroke, strokeWidth = 1 }: { x: number; y: number; w: number; h: number; fill: string; stroke?: string; strokeWidth?: number }) {
  return (
    <g style={{ transition: "opacity 300ms" }}>
      <rect x={x + w * 0.38} y={y} width={w * 0.24} height={h * 0.34} rx={w * 0.05} fill={fill} stroke={stroke} strokeWidth={stroke ? strokeWidth : 0} />
      <rect x={x + w * 0.16} y={y + h * 0.26} width={w * 0.68} height={h * 0.74} rx={w * 0.16} fill={fill} stroke={stroke} strokeWidth={stroke ? strokeWidth : 0} />
      <rect x={x + w * 0.16} y={y + h * 0.52} width={w * 0.68} height={h * 0.2} fill="#ffffff" fillOpacity={0.55} />
    </g>
  );
}

// ------------------------------------------------------------------
// 1. Design the tasting plan (small case, by hand).
// ------------------------------------------------------------------

const LETTERS = "ABCDEFGHIJ";

export function TastingPlanGame() {
  const [nB, setNB] = useState(8);
  const [k, setK] = useState(3);
  const [codes, setCodes] = useState<number[]>(() => Array.from({ length: 10 }, () => 0));

  const mask = (1 << k) - 1;
  const col = codes.slice(0, nB).map((c) => c & mask);
  const groups = new Map<number, number[]>();
  for (let b = 0; b < col.length; b++) groups.set(col[b], [...(groups.get(col[b]) ?? []), b]);
  const clash = col.map((c) => (groups.get(c)?.length ?? 0) > 1);
  const distinct = groups.size;
  const solved = distinct === nB;
  const impossible = nB > 2 ** k;
  const firstClash = [...groups.values()].find((g) => g.length > 1);

  function toggle(t: number, b: number) {
    setCodes(codes.map((c, j) => (j === b ? c ^ (1 << t) : c)));
  }

  const msg = impossible ? (
    <>
      <strong>Impossible, whatever you click.</strong> {k} testers can only produce 2<sup>{k}</sup> = {2 ** k} different death patterns, but there are {nB}{" "}
      bottles, so at least two bottles must share a pattern (the pigeonhole principle). Add a tester or remove a bottle.
    </>
  ) : solved ? (
    <>
      <strong>Solved.</strong> Every bottle has its own column, so whichever testers die point to exactly one bottle. Read each column top to bottom as a
      binary number: your plan is just a way of giving each bottle a different {k}-bit label.
    </>
  ) : (
    <>
      Bottles <strong>{firstClash?.map((b) => LETTERS[b]).join(" and ")}</strong> have the same column. If either is poisoned exactly the same testers die,
      so you could not tell them apart. Click cells until every column is different.
    </>
  );

  return (
    <Figure
      title="Game: design the tasting plan"
      caption={
        <>
          Rows are testers, columns are bottles. Click a cell to make that tester sip that bottle. The column under a bottle is the set of testers who die
          if <em>that</em> bottle is poisoned. Win by making every column unique. Then try 9 bottles with 3 testers.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Bottles" value={nB} min={2} max={10} step={1} onChange={setNB} />
            <Slider label="Testers" value={k} min={1} max={4} step={1} onChange={setK} hint={`${k} testers → at most ${2 ** k} distinct patterns`} />
          </ControlGrid>
          <Readouts cols={3}>
            <Readout label="Distinct columns" value={`${distinct} / ${nB}`} color={solved ? C.aqua : C.red} />
            <Readout label="Patterns possible" value={2 ** k} sub={`2^${k}`} />
            <Readout label="Clashing bottles" value={clash.filter(Boolean).length} />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setCodes(codes.map(() => 0))}>
              Clear
            </Button>
            <div className="flex-1" />
            <Button onClick={() => setCodes(codes.map(() => Math.floor(Math.random() * 16)))}>Random plan</Button>
            <Button variant="primary" onClick={() => setCodes(codes.map((_, b) => b))}>
              Fill with binary
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{msg}</Narration>
      <div className="mt-4 overflow-x-auto">
        <table className="mx-auto border-separate border-spacing-1.5">
          <thead>
            <tr>
              <th />
              {col.map((_, b) => (
                <th key={b} className="text-center">
                  <svg width="30" height="38" viewBox="0 0 30 38" aria-hidden className="mx-auto block">
                    <BottleShape x={0} y={0} w={30} h={38} fill={clash[b] ? mix(C.red, "#ffffff", 0.35) : solved ? mix(C.aqua, "#ffffff", 0.3) : WINE} />
                  </svg>
                  <span className="font-mono text-[12px] font-semibold text-zinc-700">{LETTERS[b]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: k }, (_, r) => k - 1 - r).map((t) => (
              <tr key={t}>
                <th className="pr-1 text-right font-mono text-[12px] font-semibold text-zinc-600">T{t}</th>
                {col.map((c, b) => {
                  const on = bit(c, t) === 1;
                  return (
                    <td key={b} className="p-0">
                      <button
                        type="button"
                        aria-label={`Tester T${t} ${on ? "sips" : "does not sip"} bottle ${LETTERS[b]}`}
                        aria-pressed={on}
                        onClick={() => toggle(t, b)}
                        className={`flex size-9 items-center justify-center rounded-lg text-[11px] font-bold transition-colors ${
                          on ? "bg-blue-600 text-white shadow-sm" : "bg-zinc-100 text-zinc-400 hover:bg-zinc-200"
                        }`}
                      >
                        {on ? "sip" : "·"}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <th className="pr-1 text-right text-[11px] font-medium text-zinc-500">code</th>
              {col.map((c, b) => (
                <td key={b} className={`text-center font-mono text-[11.5px] font-semibold ${clash[b] ? "text-rose-600" : "text-zinc-600"}`}>
                  {toBin(c, k)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. The full bottle lab: 8 / 64 / 256 / 1000 bottles.
// ------------------------------------------------------------------

type LabSize = 8 | 64 | 256 | 1000;
type Spec = { n: number; cols: number; rowH: number; bw: number; bh: number; label: "full" | "num" | "none" };

const SPECS: Record<LabSize, Spec> = {
  8: { n: 8, cols: 8, rowH: 138, bw: 54, bh: 88, label: "full" },
  64: { n: 64, cols: 16, rowH: 58, bw: 28, bh: 38, label: "num" },
  256: { n: 256, cols: 32, rowH: 26, bw: 16, bh: 22, label: "none" },
  1000: { n: 1000, cols: 40, rowH: 16, bw: 14, bh: 14, label: "none" },
};
const GRID_W = 640;

type LabPhase = 0 | 1 | 2 | 3;

export function BottleLab() {
  const [size, setSize] = useState<LabSize>(64);
  const [poison, setPoison] = useState<number | null>(null);
  const [secret, setSecret] = useState(false);
  const [phase, setPhase] = useState<LabPhase>(0);
  const [clock, setClock] = useState(0);
  const [focus, setFocus] = useState<number | null>(null);
  const [typed, setTyped] = useState("");

  const spec = SPECS[size];
  const n = spec.n;
  const k = ceilLog2(n);
  const cw = GRID_W / spec.cols;
  const rows = Math.ceil(n / spec.cols);
  const H = rows * spec.rowH + 4;
  const testers = Array.from({ length: k }, (_, i) => k - 1 - i); // MSB first

  useAnimationFrame(phase === 2, (dt) => {
    const c = clock + dt / 1.8;
    if (c >= 1) {
      setClock(1);
      setPhase(3);
    } else setClock(c);
  });

  function reset(nextSize: LabSize = size) {
    setSize(nextSize);
    setPoison(null);
    setSecret(false);
    setPhase(0);
    setClock(0);
    setFocus(null);
    setTyped("");
  }

  function choose(b: number, hidden: boolean) {
    setPoison(b);
    setSecret(hidden);
    setPhase(0);
    setClock(0);
  }

  function onGridClick(e: MouseEvent<SVGGElement>) {
    if (phase !== 0) return;
    const el = (e.target as Element).closest("[data-b]");
    if (!el) return;
    const b = Number(el.getAttribute("data-b"));
    if (Number.isFinite(b)) choose(b, false);
  }

  const dead = (t: number) => poison !== null && phase === 3 && bit(poison, t) === 1;
  const decoded = poison ?? 0;
  const showPoison = poison !== null && (!secret || phase === 3);
  const sipsOf = (t: number) => {
    let c = 0;
    for (let b = 0; b < n; b++) c += bit(b, t);
    return c;
  };
  const deadList = testers.filter((t) => poison !== null && bit(poison, t) === 1);

  let narration: ReactNode;
  if (phase === 0 && poison === null)
    narration = (
      <>
        Click any bottle to poison it, or hide one in secret. Tap a tester to light up their list: tester <strong>T{"t"}</strong> sips from every bottle
        whose label has a <strong>1 in bit t</strong>.
      </>
    );
  else if (phase === 0 && poison !== null)
    narration = secret ? (
      <>A bottle has been poisoned in secret. You only get to see who dies. Pour the sips.</>
    ) : (
      <>
        Bottle <strong>#{poison}</strong> = <span className="font-mono">{toBin(poison, k)}₂</span>.{" "}
        {deadList.length ? (
          <>
            Its 1-bits are at positions {deadList.join(", ")}, so testers {deadList.map((t) => `T${t}`).join(", ")} will sip it (outlined in red).
          </>
        ) : (
          <>It has no 1-bits, so nobody sips it at all.</>
        )}
      </>
    );
  else if (phase === 1)
    narration = (
      <>
        Every tester has sipped from their whole list at the same moment (T0 drinks all {sipsOf(0)} odd-numbered bottles, T{k - 1} drinks the top{" "}
        {sipsOf(k - 1)}). One shared 24-hour wait is all it takes.
      </>
    );
  else if (phase === 2) narration = <>Waiting for the poison to act… hour {Math.floor(clock * 24)} of 24.</>;
  else
    narration = deadList.length ? (
      <>
        {deadList.map((t) => `T${t}`).join(", ")} died. Read dead = 1 and alive = 0 from T{k - 1} down to T0:{" "}
        <span className="font-mono">{toBin(decoded, k)}₂</span> = {deadList.map((t) => 2 ** t).join(" + ")} = <strong>{decoded}</strong>. Bottle #{decoded}{" "}
        is the poisoned one{secret ? ", exactly the bottle that was hidden" : ""}.
      </>
    ) : (
      <>
        Nobody died. The pattern is all zeros, which is bottle <strong>#0</strong>: the one bottle nobody tasted. Silence is information too.
      </>
    );

  const step = (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" onClick={() => reset()}>
        Reset
      </Button>
      <div className="flex-1" />
      {phase === 0 && (
        <>
          <Button onClick={() => choose(Math.floor(Math.random() * n), true)}>Poison one in secret</Button>
          <Button variant="primary" disabled={poison === null} onClick={() => setPhase(1)}>
            Pour the sips →
          </Button>
        </>
      )}
      {phase === 1 && (
        <Button variant="primary" onClick={() => setPhase(2)}>
          Wait 24 hours →
        </Button>
      )}
      {phase === 2 && (
        <Button variant="primary" disabled>
          Waiting…
        </Button>
      )}
      {phase === 3 && (
        <Button variant="primary" onClick={() => choose(Math.floor(Math.random() * n), true)}>
          Again, with a secret bottle
        </Button>
      )}
    </div>
  );

  return (
    <Figure
      title="The tasting lab"
      caption={
        <>
          Start with 8 bottles to see every label, then jump to 1000. Tap testers to see their lists: T0 takes every other bottle, T1 takes pairs, T2 takes
          blocks of four, and so on. The lists overlap in exactly the way that gives every bottle a unique set of tasters.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Bottles"
              value={size}
              onChange={(v) => reset(v)}
              options={[
                { value: 8, label: "8" },
                { value: 64, label: "64" },
                { value: 256, label: "256" },
                { value: 1000, label: "1000" },
              ]}
            />
            <label className="text-[13px] font-medium text-zinc-700">
              Poison bottle #
              <input
                type="text"
                inputMode="numeric"
                value={typed}
                disabled={phase !== 0}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                  setTyped(v);
                  const b = Number(v);
                  if (v !== "" && b < n) choose(b, false);
                }}
                placeholder={`0–${n - 1}`}
                className="ml-2 w-20 rounded-lg border border-zinc-300 bg-white px-2 py-1 font-mono text-[13px] disabled:opacity-50"
              />
            </label>
          </div>
          <Readouts cols={4}>
            <Readout label="Bottles" value={n} />
            <Readout label="Testers needed" value={k} sub={`⌈log₂ ${n}⌉`} color={C.blue} />
            <Readout label="Poisoned" value={poison === null ? "—" : showPoison ? `#${poison}` : "secret"} color={C.red} />
            <Readout label="Deaths" value={phase === 3 ? deadList.length : "?"} />
          </Readouts>
          {step}
        </div>
      }
    >
      <Narration>{narration}</Narration>

      <div className={`mt-4 grid gap-2 ${COLS_CLASS[k]}`}>
        {testers.map((t) => {
          const drinksPoison = poison !== null && !secret && bit(poison, t) === 1 && phase < 3;
          return (
            <TesterCard
              key={t}
              name={`T${t}`}
              weight={`= ${2 ** t}`}
              state={phase === 3 ? (dead(t) ? "dead" : "alive") : "idle"}
              focused={focus === t}
              marked={drinksPoison}
              onClick={() => setFocus(focus === t ? null : t)}
            >
              <span className="mt-1 flex items-end gap-1">
                <span className="relative block h-5 w-3.5 overflow-hidden rounded-b-md border border-zinc-300 bg-white">
                  <span
                    className="absolute inset-x-0 bottom-0 block transition-[height] duration-700"
                    style={{ height: phase >= 1 ? "75%" : "0%", background: drinksPoison ? C.red : WINE_DARK }}
                  />
                </span>
                <span className="font-mono text-[10px] text-zinc-500">{sipsOf(t)}</span>
              </span>
            </TesterCard>
          );
        })}
      </div>

      {phase === 2 && (
        <div className="pi-pop mt-3 flex items-center justify-center gap-3">
          <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden>
            <circle cx="22" cy="22" r="19" fill="#fff" stroke={C.ink} strokeWidth="2" />
            <path d={describeArc(22, 22, 16, clock)} fill={mix(C.indigo, "#ffffff", 0.6)} />
            <line x1="22" y1="22" x2={22 + 13 * Math.sin(clock * 4 * Math.PI)} y2={22 - 13 * Math.cos(clock * 4 * Math.PI)} stroke={C.ink} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="22" cy="22" r="2" fill={C.ink} />
          </svg>
          <span className="font-mono text-sm font-semibold text-zinc-700">hour {Math.floor(clock * 24)} / 24</span>
        </div>
      )}

      {phase === 3 && (
        <div className="pi-pop mt-4 overflow-x-auto">
          <div className="mx-auto flex w-max items-end gap-1.5">
            {testers.map((t) => (
              <div key={t} className="flex w-11 flex-col items-center">
                <span className="font-mono text-[10px] text-zinc-500">{2 ** t}</span>
                <span
                  className={`mt-0.5 flex size-9 items-center justify-center rounded-lg font-mono text-lg font-bold ${
                    dead(t) ? "bg-rose-600 text-white" : "bg-zinc-100 text-zinc-400"
                  }`}
                >
                  {dead(t) ? 1 : 0}
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-zinc-500">T{t}</span>
              </div>
            ))}
            <div className="ml-2 flex h-[3.6rem] items-center font-mono text-xl font-bold text-zinc-900">= #{decoded}</div>
          </div>
        </div>
      )}

      <div className={`mt-4 ${size === 1000 ? "max-h-[440px] overflow-auto" : ""}`}>
        <svg viewBox={`0 0 ${GRID_W} ${H}`} className="block h-auto w-full select-none" role="img" aria-label={`Grid of ${n} bottles`}>
          <g onClick={onGridClick} style={{ cursor: phase === 0 ? "pointer" : "default" }}>
            {Array.from({ length: n }, (_, b) => {
              const cx = (b % spec.cols) * cw;
              const cy = Math.floor(b / spec.cols) * spec.rowH;
              const inFocus = focus !== null && bit(b, focus) === 1;
              const isPoison = showPoison && b === poison;
              const isAnswer = phase === 3 && b === decoded;
              const fill = isPoison || isAnswer ? C.red : inFocus ? SIP : WINE;
              const faded = phase === 3 && !isAnswer;
              const bx = cx + (cw - spec.bw) / 2;
              return (
                <g key={b} data-b={b} opacity={faded ? 0.35 : 1}>
                  <title>{`Bottle #${b} = ${toBin(b, k)}`}</title>
                  <rect x={cx} y={cy} width={cw} height={spec.rowH} fill="transparent" />
                  {spec.label === "none" ? (
                    <rect x={bx} y={cy + (spec.rowH - spec.bh) / 2} width={spec.bw} height={spec.bh} rx={size === 1000 ? 2.5 : 3.5} fill={fill} />
                  ) : (
                    <BottleShape x={bx} y={cy + 4} w={spec.bw} h={spec.bh} fill={fill} />
                  )}
                  {spec.label === "num" && (
                    <text x={cx + cw / 2} y={cy + spec.bh + 15} textAnchor="middle" fontSize={9.5} fill={C.muted} fontFamily="ui-monospace, monospace">
                      {b}
                    </text>
                  )}
                  {spec.label === "full" && (
                    <>
                      <text x={cx + cw / 2} y={cy + spec.bh + 22} textAnchor="middle" fontSize={14} fontWeight={600} fill={C.ink}>
                        #{b}
                      </text>
                      <text x={cx + cw / 2} y={cy + spec.bh + 40} textAnchor="middle" fontSize={14} fontFamily="ui-monospace, monospace">
                        {toBin(b, k)
                          .split("")
                          .map((ch, i) => {
                            const t = k - 1 - i;
                            return (
                              <tspan key={i} fill={focus === t ? C.blue : ch === "1" ? C.ink : C.faint} fontWeight={focus === t ? 800 : 500}>
                                {ch}
                              </tspan>
                            );
                          })}
                      </text>
                    </>
                  )}
                  {(isPoison || isAnswer) && (
                    <rect
                      className="pi-pop"
                      x={cx + 1}
                      y={cy + 1}
                      width={cw - 2}
                      height={spec.rowH - 2}
                      rx={4}
                      fill="none"
                      stroke={C.ink}
                      strokeWidth={size === 1000 ? 1.5 : 2}
                    />
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Bottle", color: WINE, shape: "box" },
          { label: focus === null ? "Selected tester's list (tap a tester)" : `T${focus}'s list (bit ${focus} = 1)`, color: SIP, shape: "box" },
          { label: "Poisoned", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}

function describeArc(cx: number, cy: number, r: number, frac: number): string {
  if (frac <= 0) return "";
  if (frac >= 0.9999) return `M${cx - r},${cy}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
  const a = frac * 2 * Math.PI;
  const x = cx + r * Math.sin(a);
  const y = cy - r * Math.cos(a);
  return `M${cx},${cy}L${cx},${cy - r}A${r},${r} 0 ${frac > 0.5 ? 1 : 0},1 ${x.toFixed(2)},${y.toFixed(2)}Z`;
}

// ------------------------------------------------------------------
// 3. Decode / encode challenge.
// ------------------------------------------------------------------

const K10 = 10;
const T10 = Array.from({ length: K10 }, (_, i) => K10 - 1 - i);

export function DecodeChallenge() {
  const [mode, setMode] = useState<"decode" | "encode">("decode");
  const [target, setTarget] = useState(637);
  const [typed, setTyped] = useState("");
  const [marks, setMarks] = useState(0);
  const [result, setResult] = useState<null | boolean>(null);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [played, setPlayed] = useState(0);

  const weights = T10.filter((t) => bit(target, t) === 1).map((t) => 2 ** t);
  const explain = (
    <>
      <span className="font-mono">#{target}</span> = <span className="font-mono">{toBin(target, K10)}₂</span> = {weights.length ? weights.join(" + ") : "0"}.
    </>
  );

  function check() {
    const ok = mode === "decode" ? typed !== "" && Number(typed) === target : marks === target;
    setResult(ok);
    setPlayed(played + 1);
    const s = ok ? streak + 1 : 0;
    setStreak(s);
    setBest(Math.max(best, s));
  }

  function next(m = mode) {
    setMode(m);
    setTarget(Math.floor(Math.random() * 1000));
    setTyped("");
    setMarks(0);
    setResult(null);
  }

  return (
    <Figure
      title="Challenge: be the royal decoder"
      tag="Game"
      caption={
        <>
          Decode: the testers below drank the plan, a bottle was poisoned, and you see who died. Name the bottle. Encode: you are told the bottle; mark who
          will die. Keep the streak going: after a few rounds binary stops feeling like a trick.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Mode"
              value={mode}
              onChange={(m) => next(m)}
              options={[
                { value: "decode", label: "Deaths → bottle" },
                { value: "encode", label: "Bottle → deaths" },
              ]}
            />
            <Readouts cols={3}>
              <Readout label="Streak" value={streak} color={C.aqua} />
              <Readout label="Best" value={best} />
              <Readout label="Played" value={played} />
            </Readouts>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mode === "decode" ? (
              <input
                type="text"
                inputMode="numeric"
                aria-label="Bottle number"
                value={typed}
                disabled={result !== null}
                onChange={(e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, 4))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && result === null) check();
                }}
                placeholder="bottle #"
                className="w-28 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-mono text-[14px] disabled:opacity-60"
              />
            ) : (
              <Button variant="ghost" onClick={() => setMarks(0)} disabled={result !== null}>
                Clear marks
              </Button>
            )}
            <div className="flex-1" />
            {result === null ? (
              <Button variant="primary" onClick={check} disabled={mode === "decode" && typed === ""}>
                Check
              </Button>
            ) : (
              <Button variant="primary" onClick={() => next()}>
                Next bottle →
              </Button>
            )}
          </div>
        </div>
      }
    >
      <Narration>
        {result === null ? (
          mode === "decode" ? (
            <>Who died tells you the bottle. Add up the weights of the dead testers.</>
          ) : (
            <>
              Bottle <strong className="font-mono">#{target}</strong> was poisoned. Click every tester who will die.
            </>
          )
        ) : result ? (
          <>
            <strong className="text-emerald-700">Correct.</strong> {explain}
          </>
        ) : (
          <>
            <strong className="text-rose-700">Not this time.</strong> {explain} {mode === "encode" ? "Exactly the testers at those weights die." : ""}
          </>
        )}
      </Narration>
      {mode === "encode" && (
        <div className="mt-3 text-center font-mono text-4xl font-bold tabular-nums text-zinc-900">
          #{target}
          {result !== null && <span className="ml-3 text-lg text-zinc-500">{toBin(target, K10)}₂</span>}
        </div>
      )}
      <div className={`mt-4 grid gap-2 ${COLS_CLASS[10]}`}>
        {T10.map((t) => {
          const truth = bit(target, t) === 1;
          const marked = bit(marks, t) === 1;
          const state: TesterState = mode === "decode" || result !== null ? (truth ? "dead" : "alive") : marked ? "dead" : "idle";
          return (
            <TesterCard
              key={t}
              name={`T${t}`}
              weight={`${2 ** t}`}
              state={state}
              marked={mode === "encode" && result !== null && marked !== truth}
              onClick={mode === "encode" && result === null ? () => setMarks(marks ^ (1 << t)) : undefined}
            >
              {mode === "encode" && result === null && <span className="mt-0.5 text-[10px] font-medium text-zinc-500">{marked ? "dies" : "tap"}</span>}
            </TesterCard>
          );
        })}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Two rounds: ternary encoding.
// ------------------------------------------------------------------

type TernSize = 9 | 27 | 81;
const TERN_K: Record<TernSize, number> = { 9: 2, 27: 3, 81: 4 };
const DAY1 = C.orange;
const DAY2 = C.blue;

const digit3 = (b: number, t: number) => Math.floor(b / 3 ** t) % 3;
const toTern = (b: number, k: number) => b.toString(3).padStart(k, "0");

export function TwoRoundsTernary() {
  const [size, setSize] = useState<TernSize>(27);
  const [poison, setPoison] = useState<number | null>(null);
  const st = useStepper(5, { interval: 1300 });
  const k = TERN_K[size];
  const testers = Array.from({ length: k }, (_, i) => k - 1 - i);
  const cols = size === 81 ? 27 : 9;
  const cw = 640 / cols;
  const rowH = size === 9 ? 120 : size === 27 ? 76 : 40;
  const rows = Math.ceil(size / cols);
  const step = poison === null ? 0 : st.i;

  const d = (t: number) => (poison === null ? 0 : digit3(poison, t));
  const status = (t: number): { label: string; state: TesterState } => {
    if (poison === null || step < 2) return { label: step === 1 ? `sips ${countDigit(size, t, 2)}` : "waiting", state: "idle" };
    if (d(t) === 2) return { label: "died day 1", state: "dead" };
    if (step < 4) return { label: step === 3 ? `sips ${countDigit(size, t, 1)}` : "survived day 1", state: "idle" };
    if (d(t) === 1) return { label: "died day 2", state: "dead" };
    return { label: "survived", state: "alive" };
  };

  const pick = (b: number) => {
    setPoison(b);
    st.reset();
  };

  const NARR = [
    poison === null ? (
      <>Pick the poisoned bottle. Each label is written in base 3: one digit per tester, from T{k - 1} on the left to T0 on the right.</>
    ) : (
      <>
        Bottle <strong>#{poison}</strong> = <span className="font-mono">{toTern(poison, k)}₃</span>. Press Next to run day 1.
      </>
    ),
    <>
      <strong>Day 1.</strong> Every tester sips each bottle whose digit for them is <strong style={{ color: DAY1 }}>2</strong> (orange digits).
    </>,
    <>
      24 hours later: testers whose digit for the poisoned bottle is 2 are dead. Their digit is now <em>known</em> to be 2, so it doesn&apos;t matter that
      they can&apos;t drink tomorrow.
    </>,
    <>
      <strong>Day 2.</strong> Survivors sip every bottle whose digit for them is <strong style={{ color: DAY2 }}>1</strong> (blue digits).
    </>,
    <>
      Read each tester as a digit: died on day 1 → 2, died on day 2 → 1, survived → 0. That spells{" "}
      <span className="font-mono">{poison === null ? "" : toTern(poison, k)}₃</span> ={" "}
      {testers.map((t) => `${d(t)}·${3 ** t}`).join(" + ")} = <strong>{poison}</strong>.
    </>,
  ];

  return (
    <Figure
      title="Two days, three outcomes per tester"
      caption={
        <>
          With two rounds each tester can end in three distinguishable states, so k testers name 3<sup>k</sup> bottles instead of 2<sup>k</sup>. For 1000
          bottles that is 7 testers (3⁷ = 2187) instead of 10.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Segmented
              label="Bottles"
              value={size}
              onChange={(v) => {
                setSize(v);
                setPoison(null);
                st.reset();
              }}
              options={[
                { value: 9, label: "9" },
                { value: 27, label: "27" },
                { value: 81, label: "81" },
              ]}
            />
            <Readouts cols={3}>
              <Readout label="Two rounds" value={`${k} testers`} color={C.blue} sub={`3^${k} = ${3 ** k}`} />
              <Readout label="One round" value={`${ceilLog2(size)} testers`} sub={`2^${ceilLog2(size)} = ${2 ** ceilLog2(size)}`} />
              <Readout label="Saved" value={ceilLog2(size) - k} />
            </Readouts>
          </div>
          {poison === null ? (
            <div className="flex flex-wrap gap-2">
              <div className="flex-1" />
              <Button variant="primary" onClick={() => pick(Math.floor(Math.random() * size))}>
                Pick one for me
              </Button>
            </div>
          ) : (
            <StepControls stepper={st} label={["Choose", "Day 1: sips", "Day 1: results", "Day 2: sips", "Day 2: decode"][step]} />
          )}
        </div>
      }
    >
      <Narration>{NARR[step]}</Narration>
      <div className={`mt-4 grid gap-2 ${COLS_CLASS[k]}`}>
        {testers.map((t) => {
          const s = status(t);
          return (
            <TesterCard key={t} name={`T${t}`} weight={`digit × ${3 ** t}`} state={s.state}>
              <span className="mt-0.5 text-[10.5px] font-medium text-zinc-600">{s.label}</span>
              {step === 4 && <span className="pi-pop mt-0.5 font-mono text-lg font-bold text-zinc-900">{d(t)}</span>}
            </TesterCard>
          );
        })}
      </div>
      <svg viewBox={`0 0 640 ${rows * rowH + 4}`} className="mt-4 block h-auto w-full select-none" role="img" aria-label={`${size} bottles with base-3 labels`}>
        {Array.from({ length: size }, (_, b) => {
          const x = (b % cols) * cw;
          const y = Math.floor(b / cols) * rowH;
          const isP = b === poison;
          const today = step === 1 || step === 2 ? 2 : step === 3 ? 1 : -1;
          const sippedToday = today > 0 && testers.some((t) => digit3(b, t) === today && (today === 2 || d(t) !== 2));
          const bw = size === 81 ? 16 : size === 27 ? 34 : 50;
          const bh = size === 81 ? 26 : size === 27 ? 40 : 70;
          const fill = isP ? C.red : sippedToday ? (today === 2 ? mix(DAY1, "#ffffff", 0.35) : mix(DAY2, "#ffffff", 0.35)) : WINE;
          return (
            <g key={b} onClick={() => pick(b)} style={{ cursor: "pointer" }}>
              <title>{`Bottle #${b} = ${toTern(b, k)} (base 3)`}</title>
              <rect x={x} y={y} width={cw} height={rowH} fill="transparent" />
              <BottleShape x={x + (cw - bw) / 2} y={y + 3} w={bw} h={bh} fill={fill} stroke={isP ? C.ink : undefined} strokeWidth={1.5} />
              {size !== 81 && (
                <>
                  <text x={x + cw / 2} y={y + bh + 16} textAnchor="middle" fontSize={size === 9 ? 13 : 10.5} fontWeight={600} fill={C.text}>
                    #{b}
                  </text>
                  <text x={x + cw / 2} y={y + bh + (size === 9 ? 34 : 29)} textAnchor="middle" fontSize={size === 9 ? 14 : 11.5} fontFamily="ui-monospace, monospace" fontWeight={700}>
                    {toTern(b, k)
                      .split("")
                      .map((ch, i) => (
                        <tspan key={i} fill={ch === "2" ? DAY1 : ch === "1" ? DAY2 : C.faint}>
                          {ch}
                        </tspan>
                      ))}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
      <Legend
        className="mt-2"
        items={[
          { label: "digit 2: sip on day 1", color: DAY1, shape: "box" },
          { label: "digit 1: sip on day 2", color: DAY2, shape: "box" },
          { label: "digit 0: never sip", color: C.faint, shape: "box" },
          { label: "Poisoned", color: C.red, shape: "box" },
        ]}
      />
    </Figure>
  );
}

function countDigit(n: number, t: number, v: number): number {
  let c = 0;
  for (let b = 0; b < n; b++) if (digit3(b, t) === v) c++;
  return c;
}

// ------------------------------------------------------------------
// 5. Two poisoned bottles break the binary code.
// ------------------------------------------------------------------

type Scheme = "binary" | "complement";
const N16 = 16;

function deathsOf(a: number, b: number, scheme: Scheme): number {
  if (scheme === "binary") return a | b;
  let m = 0;
  for (let t = 0; t < 4; t++) {
    if (bit(a, t) || bit(b, t)) m |= 1 << t; // T{t}+ sips bit = 1
    if (!bit(a, t) || !bit(b, t)) m |= 1 << (t + 4); // T{t}− sips bit = 0
  }
  return m;
}

export function TwoPoisons() {
  const [scheme, setScheme] = useState<Scheme>("binary");
  const [picks, setPicks] = useState<number[]>([1, 2]);

  const ready = picks.length === 2;
  const observed = ready ? deathsOf(picks[0], picks[1], scheme) : 0;
  const matches: [number, number][] = [];
  if (ready)
    for (let a = 0; a < N16; a++)
      for (let b = a + 1; b < N16; b++) if (deathsOf(a, b, scheme) === observed) matches.push([a, b]);
  const suspects = new Set(matches.flat());
  const testerIds = scheme === "binary" ? [3, 2, 1, 0] : [3, 2, 1, 0, 7, 6, 5, 4];
  const testerName = (id: number) => (scheme === "binary" ? `T${id}` : id < 4 ? `T${id}+` : `T${id - 4}−`);
  const testerSub = (id: number) => (scheme === "binary" ? `bit ${id} = 1` : id < 4 ? `bit ${id} = 1` : `bit ${id - 4} = 0`);

  function toggle(b: number) {
    if (picks.includes(b)) setPicks(picks.filter((x) => x !== b));
    else setPicks(picks.length >= 2 ? [picks[1], b] : [...picks, b]);
  }

  const differ = ready ? toBin(picks[0] ^ picks[1], 4).split("").filter((c) => c === "1").length : 0;

  return (
    <Figure
      title="Two poisoned bottles break the binary plan"
      caption={
        <>
          Click two bottles to poison them. With plain binary the deaths are the bitwise OR of the two labels, and many pairs share the same OR. Adding a
          &quot;complement&quot; tester for every bit (one sips the 1s, one sips the 0s) helps, but still leaves 2<sup>m−1</sup> pairs when the labels differ in
          m bits.
        </>
      }
      controls={
        <div className="space-y-4">
          <Segmented
            label="Tasting plan"
            value={scheme}
            onChange={setScheme}
            options={[
              { value: "binary", label: "Binary (4 testers)" },
              { value: "complement", label: "Bit + complement (8 testers)" },
            ]}
          />
          <Readouts cols={4}>
            <Readout label="Possible pairs" value="120" sub="C(16, 2)" />
            <Readout label="Death patterns" value={scheme === "binary" ? "16" : "256"} sub={scheme === "binary" ? "2⁴" : "2⁸"} />
            <Readout label="Pairs matching" value={ready ? matches.length : "—"} color={ready && matches.length === 1 ? C.aqua : C.red} />
            <Readout label="Labels differ in" value={ready ? `${differ} bits` : "—"} />
          </Readouts>
        </div>
      }
    >
      <Narration>
        {!ready ? (
          <>Pick two bottles.</>
        ) : matches.length === 1 ? (
          <>
            <strong>Identified.</strong> Only the pair {`{${matches[0][0]}, ${matches[0][1]}}`} produces these deaths. Lucky: the labels differ in a single bit,
            so there is nothing to swap.
          </>
        ) : (
          <>
            <strong>{matches.length} different pairs</strong> kill exactly the same testers. Even knowing there are exactly two poisoned bottles, you
            can&apos;t say which pair it was.
            {scheme === "binary"
              ? " The OR of two labels throws away which bottle each 1 came from."
              : ` You learn which bits agree, but not which bottle owns which side of the ${differ} disagreeing bits: 2^${differ - 1} = ${2 ** (differ - 1)} pairs.`}
          </>
        )}
      </Narration>
      <div className={`mt-4 grid gap-2 ${scheme === "binary" ? "grid-cols-4" : "grid-cols-4 sm:grid-cols-8"}`}>
        {testerIds.map((id) => (
          <TesterCard key={id} name={testerName(id)} weight={testerSub(id)} state={ready ? (bit(observed, id) ? "dead" : "alive") : "idle"} />
        ))}
      </div>
      <svg viewBox="0 0 640 196" className="mt-4 block h-auto w-full select-none" role="img" aria-label="Sixteen bottles; click two to poison">
        {Array.from({ length: N16 }, (_, b) => {
          const x = (b % 8) * 80;
          const y = Math.floor(b / 8) * 98;
          const picked = picks.includes(b);
          const sus = suspects.has(b) && !picked;
          return (
            <g key={b} onClick={() => toggle(b)} style={{ cursor: "pointer" }}>
              <rect x={x + 2} y={y + 2} width={76} height={94} rx={10} fill={sus ? mix(C.orange, "#ffffff", 0.82) : "transparent"} stroke={sus ? C.orange : "none"} strokeDasharray="4 3" />
              <BottleShape x={x + 24} y={y + 8} w={32} h={50} fill={picked ? C.red : WINE} />
              <text x={x + 40} y={y + 74} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={C.ink}>
                #{b}
              </text>
              <text x={x + 40} y={y + 89} textAnchor="middle" fontSize={11.5} fontFamily="ui-monospace, monospace" fill={C.muted}>
                {toBin(b, 4)}
              </text>
            </g>
          );
        })}
      </svg>
      <Legend
        className="mt-1"
        items={[
          { label: "Poisoned (your picks)", color: C.red, shape: "box" },
          { label: "Also in a pair that matches the deaths", color: C.orange, shape: "box" },
        ]}
      />
      {ready && matches.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {matches.slice(0, 40).map(([a, b]) => {
            const mine = picks.includes(a) && picks.includes(b);
            return (
              <span
                key={`${a}-${b}`}
                className={`rounded-md px-2 py-0.5 font-mono text-[11.5px] ring-1 ${mine ? "bg-rose-50 font-bold text-rose-800 ring-rose-300" : "bg-white text-zinc-600 ring-zinc-200"}`}
              >
                {`{${a}, ${b}}`}
              </span>
            );
          })}
        </div>
      )}
    </Figure>
  );
}
