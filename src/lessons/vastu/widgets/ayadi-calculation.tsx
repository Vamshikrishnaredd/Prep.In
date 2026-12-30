"use client";

import { useState } from "react";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { AREA_AYADI, AYADI, FIT_COLOR, GAJA_IN, GOOD_VARA, HASTA_IN, WEEKDAYS, YONIS, areaAyadi, ayadi, ftIn, remainder } from "@/lib/vastu/rules";

const GOOD = FIT_COLOR.best;
const BAD = FIT_COLOR.never;
const STEP_FT = 0.25; // 3 inches

const short = (v: number) => String(Math.round(v * 100) / 100);

type Unit = "hasta" | "gaja";
const UNIT_IN: Record<Unit, number> = { hasta: HASTA_IN, gaja: GAJA_IN };
const UNIT_NAME: Record<Unit, string> = { hasta: "hastas", gaja: "gajas" };
const UNIT_OPTIONS: { value: Unit; label: string }[] = [
  { value: "hasta", label: `Hastas (${HASTA_IN} in)` },
  { value: "gaja", label: `Gajas (${GAJA_IN} in)` },
];

function Verdict({ good, children }: { good: boolean; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-2 px-3 py-2 text-sm" style={{ borderColor: good ? GOOD : BAD }}>
      <span className="font-bold" style={{ color: good ? GOOD : BAD }}>{good ? "✓ Passes. " : "✗ Fails. "}</span>
      {children}
    </div>
  );
}

/** One sum written out: value × multiplier, ÷ divisor, remainder. */
function SumCard({ name, meaning, from, value, times, mod, result }: {
  name: string; meaning: string; from: string; value: number; times: number; mod: number; result: number;
}) {
  const product = value * times;
  const whole = Math.round(product + 1e-9);
  const quotient = Math.floor(whole / mod);
  const left = whole - quotient * mod;
  const exact = Math.abs(product - whole) < 1e-9;
  return (
    <div className="min-w-0 rounded-lg border border-current/15 px-3 py-2 text-sm">
      <div className="flex items-baseline justify-between gap-2">
        <span><b>{name}</b> <span className="opacity-70">({meaning})</span></span>
        <span className="text-xl font-bold tabular-nums">{result}</span>
      </div>
      <div className="tabular-nums opacity-80">
        {from} {short(value)} × {times} = {short(product)}{exact ? "" : `, taken as ${whole}`}
      </div>
      <div className="tabular-nums opacity-80">
        {whole} ÷ {mod} = {quotient}, left over {left}{left === 0 ? `, so it counts as ${mod}` : ""}
      </div>
    </div>
  );
}

export function SixFormulaCalculator() {
  const [length, setLength] = useState(30);
  const [breadth, setBreadth] = useState(22.5);
  const [hasta, setHasta] = useState(HASTA_IN);
  const r = ayadi(length, breadth, hasta);

  return (
    <Figure
      title="The six-formula calculator"
      caption="Slide the size in steps of 3 inches. The distance all round is worked out from the length and the breadth. Then change only the hasta and watch the results move. The 18 inch hasta is the one most guides use. Other sizes on this slider are only for testing the effect."
    >
      <ControlGrid cols={2}>
        <Slider label="Length" value={length} onChange={setLength} min={10} max={60} step={STEP_FT} format={ftIn} />
        <Slider label="Breadth" value={breadth} onChange={setBreadth} min={10} max={60} step={STEP_FT} format={ftIn} />
        <Slider label="One hasta" value={hasta} onChange={setHasta} min={16} max={22} step={0.5} format={(v) => `${v} in`} />
      </ControlGrid>

      <Readouts cols={3}>
        <Readout label="Length in hastas" value={short(r.hastas.length)} />
        <Readout label="Breadth in hastas" value={short(r.hastas.breadth)} />
        <Readout label="All round, in hastas" value={short(r.hastas.perimeter)} />
      </Readouts>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {AYADI.map((f) => (
          <SumCard key={f.key} name={f.name} meaning={f.meaning} from={f.of} value={r.hastas[f.of]} times={f.times} mod={f.mod} result={f.key === "yoni" ? r.yoni.n : r[f.key]} />
        ))}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Verdict good={r.ayaBeatsVyaya}>
          Aya {r.aya} {r.aya > r.vyaya ? "is larger than" : r.aya === r.vyaya ? "is equal to" : "is smaller than"} Vyaya {r.vyaya}. Income must be larger than expense.
        </Verdict>
        <Verdict good={r.yoni.good}>
          Yoni {r.yoni.n}: {r.yoni.name} ({r.yoni.meaning}). {r.yoni.note}
        </Verdict>
        <Verdict good={GOOD_VARA.includes(r.vara)}>
          Vara {r.vara}: {WEEKDAYS[r.vara - 1]}. The Manasara counts Monday, Wednesday, Thursday and Friday as good.
        </Verdict>
      </div>
    </Figure>
  );
}

export function AreaCalculator() {
  const [length, setLength] = useState(33);
  const [breadth, setBreadth] = useState(27);
  const [unit, setUnit] = useState<Unit>("gaja");
  const r = areaAyadi(length, breadth, UNIT_IN[unit]);
  const l = (length * 12) / UNIT_IN[unit];
  const b = (breadth * 12) / UNIT_IN[unit];

  return (
    <Figure
      title="The area calculator"
      caption="It starts at 33' × 27', which is 11 × 9 gajas. Switch to hastas: the house does not change, but the sums do."
    >
      <ControlGrid cols={2}>
        <Slider label="Length" value={length} onChange={setLength} min={10} max={60} step={STEP_FT} format={ftIn} />
        <Slider label="Breadth" value={breadth} onChange={setBreadth} min={10} max={60} step={STEP_FT} format={ftIn} />
      </ControlGrid>
      <div className="mt-2">
        <Segmented label="Measure in" options={UNIT_OPTIONS} value={unit} onChange={setUnit} />
      </div>

      <p className="mt-3 text-sm tabular-nums">
        Area = {short(l)} × {short(b)} = <b>{short(r.area)} square {UNIT_NAME[unit]}</b>
      </p>

      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {AREA_AYADI.map((f) => (
          <SumCard key={f.key} name={f.name} meaning={f.meaning} from="area" value={r.area} times={f.times} mod={f.mod} result={r[f.key]} />
        ))}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Verdict good={r.dhanaBeatsRina}>
          Dhana {r.dhana} {r.dhana > r.rina ? "is larger than" : r.dhana === r.rina ? "is equal to" : "is smaller than"} Rina {r.rina}. Wealth should be larger than debt.
        </Verdict>
        <Verdict good={r.yoni.good}>
          Yoni {r.yoni.n}: {r.yoni.name} ({r.yoni.meaning}). {r.yoni.note}
        </Verdict>
      </div>
    </Figure>
  );
}

const NUDGES_IN = [-9, -6, -3, 0, 3, 6, 9];
const nudgeName = (inches: number) => (inches === 0 ? "same" : `${inches > 0 ? "+" : "−"}${Math.abs(inches)}"`);

export function NudgeTable() {
  const [length, setLength] = useState(33);
  const [breadth, setBreadth] = useState(27);
  const [unit, setUnit] = useState<Unit>("gaja");
  const [pick, setPick] = useState({ dl: 0, db: 0 });

  const at = (dl: number, db: number) => areaAyadi(length + dl / 12, breadth + db / 12, UNIT_IN[unit]);
  const good = NUDGES_IN.reduce((sum, dl) => sum + NUDGES_IN.filter((db) => at(dl, db).yoni.good).length, 0);
  const chosen = at(pick.dl, pick.db);

  return (
    <Figure
      title="Nudge the size"
      caption="Each box is one nearby house: rows change the length, columns change the breadth. Green has a good yoni, red does not. Tap a box. On a phone, scroll the table sideways."
    >
      <ControlGrid cols={2}>
        <Slider label="Length" value={length} onChange={setLength} min={10} max={60} step={STEP_FT} format={ftIn} />
        <Slider label="Breadth" value={breadth} onChange={setBreadth} min={10} max={60} step={STEP_FT} format={ftIn} />
      </ControlGrid>
      <div className="mt-2">
        <Segmented label="Measure in" options={UNIT_OPTIONS} value={unit} onChange={setUnit} />
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="mx-auto border-separate border-spacing-1 text-center text-xs tabular-nums">
          <thead>
            <tr>
              <th className="px-1 text-left font-medium">L ↓ B →</th>
              {NUDGES_IN.map((db) => (
                <th key={db} className="min-w-14 font-medium">
                  {ftIn(breadth + db / 12)}
                  <div className="opacity-60">{nudgeName(db)}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {NUDGES_IN.map((dl) => (
              <tr key={dl}>
                <th className="px-1 text-left font-medium">
                  {ftIn(length + dl / 12)}
                  <div className="opacity-60">{nudgeName(dl)}</div>
                </th>
                {NUDGES_IN.map((db) => {
                  const y = at(dl, db).yoni;
                  const on = pick.dl === dl && pick.db === db;
                  return (
                    <td key={db}>
                      <button
                        type="button"
                        onClick={() => setPick({ dl, db })}
                        aria-pressed={on}
                        aria-label={`${ftIn(length + dl / 12)} by ${ftIn(breadth + db / 12)}: ${y.name}, ${y.good ? "good" : "not good"}`}
                        className={on ? "h-11 w-14 rounded-md font-bold text-white ring-2 ring-current ring-offset-1" : "h-11 w-14 rounded-md text-white"}
                        style={{ backgroundColor: y.good ? GOOD : BAD }}
                      >
                        {y.n}
                        <div className="text-[10px] leading-tight">{y.good ? "✓" : "✗"}</div>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-2 text-sm">
        <b>{good} of {NUDGES_IN.length * NUDGES_IN.length}</b> nearby sizes have a good yoni.
      </p>
      <div className="mt-2">
        <Verdict good={chosen.yoni.good && chosen.dhanaBeatsRina}>
          {ftIn(length + pick.dl / 12)} × {ftIn(breadth + pick.db / 12)} gives {chosen.yoni.name} ({chosen.yoni.n}). Dhana {chosen.dhana}, Rina {chosen.rina}:{" "}
          {chosen.dhanaBeatsRina ? "dhana is larger than rina." : "dhana is not larger than rina."}
        </Verdict>
      </div>
    </Figure>
  );
}

type Divisor = "7" | "8" | "9" | "10" | "12" | "27" | "30";
const DIVISORS: { value: Divisor; label: string }[] = (["7", "8", "9", "10", "12", "27", "30"] as const).map((d) => ({ value: d, label: `÷ ${d}` }));

export function RemainderTrainer() {
  const [n, setN] = useState(160);
  const [divisor, setDivisor] = useState<Divisor>("12");
  const d = Number(divisor);
  const quotient = Math.floor(n / d);
  const left = n - quotient * d;
  const counts = remainder(n, d);

  return (
    <Figure
      title="Remainder trainer"
      caption="Say your answer first, then read it below. Press the button to reach a number that divides exactly."
    >
      <Slider label="Number" value={n} onChange={setN} min={1} max={400} step={1} />
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <Segmented label="Divisor" options={DIVISORS} value={divisor} onChange={setDivisor} size="sm" />
        <Button size="sm" variant="secondary" onClick={() => setN(Math.ceil(n / d) * d > 400 ? d : Math.ceil(n / d) * d)}>
          Make it divide exactly
        </Button>
      </div>

      <div className="mt-3 space-y-1 text-sm tabular-nums">
        <p>1. Divide: {n} ÷ {d} = {short(n / d)}</p>
        <p>2. Keep only the whole part: {quotient}. So {quotient} × {d} = {quotient * d} is used up.</p>
        <p>3. What is left: {n} − {quotient * d} = <b>{left}</b></p>
      </div>

      <div className="mt-2 flex flex-wrap gap-1" aria-hidden="true">
        {Array.from({ length: d }, (_, i) => (
          <span
            key={i}
            className="h-4 w-4 rounded-sm border border-current/30"
            style={{ backgroundColor: i < counts ? (left === 0 ? "#f2a600" : "#2a78d6") : "transparent" }}
          />
        ))}
      </div>

      <div className="mt-3 rounded-lg border-2 border-current/20 px-3 py-2 text-sm">
        {left === 0 ? (
          <>Nothing is left, so this remainder <b>counts as the divisor: {counts}</b>.</>
        ) : (
          <>The remainder is <b>{counts}</b>.</>
        )}
        {d === 8 && (
          <span>
            {" "}As a yoni this is {YONIS[counts - 1].name}: <b style={{ color: YONIS[counts - 1].good ? GOOD : BAD }}>{YONIS[counts - 1].good ? "good" : "not good"}</b>.
          </span>
        )}
      </div>
    </Figure>
  );
}
