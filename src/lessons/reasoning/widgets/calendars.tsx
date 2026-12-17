"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts, Narration } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";

/* ---------- calendar maths (pure, module level) ---------- */

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MON3 = MONTHS.map((m) => m.slice(0, 3));
const CENT_ODD = [0, 5, 3, 1];

function isLeap(y: number): boolean {
  return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
}
function monthLen(y: number, m: number): number {
  if (m === 2) return isLeap(y) ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}
/** Days since 1970-01-01 (proleptic Gregorian). Independent of the odd-day method. */
function daysFromCivil(y0: number, m: number, d: number): number {
  const y = y0 - (m <= 2 ? 1 : 0);
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}
/** 0 = Sunday ... 6 = Saturday, by days since the epoch (1 Jan 1970 was a Thursday). */
function realWeekday(y: number, m: number, d: number): number {
  return (((daysFromCivil(y, m, d) + 4) % 7) + 7) % 7;
}
function daysBefore(y: number, m: number): number {
  let s = 0;
  for (let i = 1; i < m; i++) s += monthLen(y, i);
  return s;
}
/** The exam method, step by step. */
function method(y: number, m: number, d: number) {
  const N = y - 1;
  const c = Math.floor(N / 100);
  const r = N % 100;
  const centOdd = CENT_ODD[c % 4];
  const leaps = Math.floor(r / 4);
  const yearsRaw = r + leaps;
  const yearOdd = yearsRaw % 7;
  const monthDays = daysBefore(y, m);
  const monthOdd = monthDays % 7;
  const dayOdd = d % 7;
  const total = (centOdd + yearOdd + monthOdd + dayOdd) % 7;
  return { N, c, r, centOdd, leaps, yearsRaw, yearOdd, monthDays, monthOdd, dayOdd, total };
}
function oddDaysInYears(n: number): number {
  const leaps = Math.floor(n / 4) - Math.floor(n / 100) + Math.floor(n / 400);
  return (n + leaps) % 7;
}
function nextSame(y: number, after = y): number {
  for (let z = after + 1; z < after + 80; z++) {
    if (isLeap(z) === isLeap(y) && realWeekday(z, 1, 1) === realWeekday(y, 1, 1)) return z;
  }
  return -1;
}

/* ---------- 1. week wheel ---------- */

const WHEEL_ADD = [
  { n: 1, label: "+1 day" },
  { n: 7, label: "+7 days" },
  { n: 30, label: "+30 days" },
  { n: 365, label: "+365 (ordinary year)" },
  { n: 366, label: "+366 (leap year)" },
];

function pt(cx: number, cy: number, rad: number, k: number): [number, number] {
  const a = (-90 + (k * 360) / 7) * (Math.PI / 180);
  return [Math.round((cx + rad * Math.cos(a)) * 100) / 100, Math.round((cy + rad * Math.sin(a)) * 100) / 100];
}

export function WeekWheel() {
  const [start, setStart] = useState(1);
  const [total, setTotal] = useState(0);
  const [last, setLast] = useState(0);
  const rem = total % 7;
  const at = (start + rem) % 7;
  const cx = 130;
  const cy = 130;
  const [px, py] = pt(cx, cy, 70, at);
  return (
    <Figure
      title="The week wheel"
      caption="Every 7 days brings you back to the same weekday. Only the remainder after dividing by 7 moves the pointer. That remainder is called odd days."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Start day"
            options={SHORT.map((s, i) => ({ value: String(i), label: s }))}
            value={String(start)}
            onChange={(v) => setStart(Number(v))}
          />
          <div className="flex flex-wrap gap-2">
            {WHEEL_ADD.map((a) => (
              <Button
                key={a.n}
                variant="secondary"
                size="sm"
                onClick={() => {
                  setTotal((t) => t + a.n);
                  setLast(a.n);
                }}
              >
                {a.label}
              </Button>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setTotal(0);
                setLast(0);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <svg viewBox="0 0 260 260" className="h-64 w-64 shrink-0" role="img" aria-label="Week wheel with seven days">
          {DAYS.map((_, k) => {
            const [x1, y1] = pt(cx, cy, 118, k - 0.5);
            const [x2, y2] = pt(cx, cy, 118, k + 0.5);
            const isStart = k === start;
            const isAt = k === at;
            return (
              <path
                key={k}
                d={`M ${cx} ${cy} L ${x1} ${y1} A 118 118 0 0 1 ${x2} ${y2} Z`}
                fill={isAt ? C.blue : isStart ? C.yellow : "transparent"}
                fillOpacity={isAt ? 0.85 : 0.35}
                stroke={C.muted}
                strokeWidth={1}
              />
            );
          })}
          {SHORT.map((s, k) => {
            const [tx, ty] = pt(cx, cy, 92, k);
            return (
              <text key={s} x={tx} y={ty + 4} textAnchor="middle" fontSize={13} fontWeight={k === at ? 700 : 500} fill={k === at ? "#fff" : C.text}>
                {s}
              </text>
            );
          })}
          <line x1={cx} y1={cy} x2={px} y2={py} stroke={C.red} strokeWidth={3} strokeLinecap="round" />
          <circle cx={cx} cy={cy} r={6} fill={C.red} />
        </svg>
        <div className="w-full max-w-xs">
          <Readouts cols={2}>
            <Readout label="Days added" value={String(total)} />
            <Readout label="Odd days" value={String(rem)} color={C.orange} sub={`${total} = ${Math.floor(total / 7)} x 7 + ${rem}`} />
            <Readout label="Start" value={DAYS[start]} />
            <Readout label="Lands on" value={DAYS[at]} color={C.blue} />
          </Readouts>
        </div>
      </div>
      <Narration>
        {last === 0
          ? "Press a button. The yellow sector is where you started and the blue sector is where the pointer lands."
          : `You added ${last} days. ${last} = ${Math.floor(last / 7)} x 7 + ${last % 7}, so this step moves the pointer by ${last % 7}. ${
              last === 365 ? "An ordinary year has 1 odd day." : last === 366 ? "A leap year has 2 odd days." : ""
            }`}
      </Narration>
    </Figure>
  );
}

/* ---------- 2. leap-year checker ---------- */

function Box({ text, state }: { text: string; state: "on" | "off" | "yes" | "no" }) {
  const bg = state === "yes" ? C.green : state === "no" ? C.red : state === "on" ? C.blue : "transparent";
  const lit = state !== "off";
  return (
    <div
      className="rounded-lg border px-3 py-2 text-center text-sm font-medium"
      style={{ backgroundColor: bg, color: lit ? "#fff" : C.muted, borderColor: lit ? bg : C.grid, opacity: lit ? 1 : 0.6 }}
    >
      {text}
    </div>
  );
}

export function LeapChecker() {
  const [y, setY] = useState(1900);
  const by100 = y % 100 === 0;
  const by400 = y % 400 === 0;
  const by4 = y % 4 === 0;
  const leap = isLeap(y);
  const reason = by100
    ? by400
      ? `${y} is a century year and divisible by 400, so it IS a leap year.`
      : `${y} is a century year but not divisible by 400, so it is NOT a leap year.`
    : by4
      ? `${y} is not a century year and is divisible by 4, so it IS a leap year.`
      : `${y} is not divisible by 4, so it is NOT a leap year.`;
  const step = (n: number) => setY((v) => Math.min(2400, Math.max(1600, v + n)));
  return (
    <Figure
      title="Leap-year checker"
      caption="Century years (ending in 00) follow a stricter rule: they must be divisible by 400."
      controls={
        <div className="space-y-3">
          <Slider label="Year" value={y} onChange={setY} min={1600} max={2400} step={1} />
          <div className="flex flex-wrap gap-2">
            {[-100, -4, -1, 1, 4, 100].map((n) => (
              <Button key={n} variant="secondary" size="sm" onClick={() => step(n)}>
                {n > 0 ? `+${n}` : String(n)}
              </Button>
            ))}
            {[1900, 2000, 2024, 2100].map((n) => (
              <Button key={n} variant="ghost" size="sm" onClick={() => setY(n)}>
                {n}
              </Button>
            ))}
          </div>
        </div>
      }
    >
      <div className="mx-auto grid max-w-md gap-2">
        <Box text={`Does ${y} end in 00 ?`} state="on" />
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-2">
            <p className="text-center text-xs font-semibold" style={{ color: by100 ? C.green : C.muted }}>
              YES: century year
            </p>
            <Box text="Divisible by 400 ?" state={by100 ? "on" : "off"} />
            <Box text="LEAP (366)" state={by100 && by400 ? "yes" : "off"} />
            <Box text="NOT leap (365)" state={by100 && !by400 ? "no" : "off"} />
          </div>
          <div className="space-y-2">
            <p className="text-center text-xs font-semibold" style={{ color: !by100 ? C.green : C.muted }}>
              NO: ordinary year
            </p>
            <Box text="Divisible by 4 ?" state={!by100 ? "on" : "off"} />
            <Box text="LEAP (366)" state={!by100 && by4 ? "yes" : "off"} />
            <Box text="NOT leap (365)" state={!by100 && !by4 ? "no" : "off"} />
          </div>
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Year" value={String(y)} />
        <Readout label="Days" value={leap ? "366" : "365"} color={leap ? C.green : C.red} />
        <Readout label="Odd days" value={leap ? "2" : "1"} color={C.orange} />
      </Readouts>
      <Narration>{reason}</Narration>
    </Figure>
  );
}

/* ---------- 3. day finder ---------- */

const PRESETS = [
  { label: "15 Aug 1947", d: 15, m: 8, y: 1947 },
  { label: "26 Jan 1950", d: 26, m: 1, y: 1950 },
  { label: "1 Jan 2000", d: 1, m: 1, y: 2000 },
  { label: "1 Mar 1900", d: 1, m: 3, y: 1900 },
];

export function DayFinder() {
  const [d0, setD] = useState(15);
  const [m, setM] = useState(8);
  const [y, setY] = useState(1947);
  const st = useStepper(5, { interval: 1600 });
  const d = Math.min(d0, monthLen(y, m));
  const r = useMemo(() => method(y, m, d), [y, m, d]);
  const real = realWeekday(y, m, d);
  const shown = st.i;
  const partial = [r.centOdd, r.centOdd + r.yearOdd, r.centOdd + r.yearOdd + r.monthOdd, r.centOdd + r.yearOdd + r.monthOdd + r.dayOdd, r.total];
  const running = partial[shown] % 7;
  const codes = MONTHS.map((_, i) => daysBefore(y, i + 1) % 7);
  const rows: { label: string; detail: string; odd: number }[] = [
    {
      label: "1. Complete centuries",
      detail: `${r.N} years done = ${r.c} x 100 + ${r.r}. ${r.c * 100} years leave ${r.centOdd} odd days (400 years = 0, 300 = 1, 200 = 3, 100 = 5).`,
      odd: r.centOdd,
    },
    {
      label: "2. Remaining years",
      detail: `${r.r} years have ${r.leaps} leap years. ${r.r} + ${r.leaps} = ${r.yearsRaw}, and ${r.yearsRaw} mod 7 = ${r.yearOdd}.`,
      odd: r.yearOdd,
    },
    {
      label: "3. Months of this year",
      detail: `Days before ${MONTHS[m - 1]} in ${y}: ${r.monthDays}. ${r.monthDays} mod 7 = ${r.monthOdd}.`,
      odd: r.monthOdd,
    },
    { label: "4. The day itself", detail: `${d} mod 7 = ${r.dayOdd}.`, odd: r.dayOdd },
    {
      label: "5. Add and divide by 7",
      detail: `${r.centOdd} + ${r.yearOdd} + ${r.monthOdd} + ${r.dayOdd} = ${r.centOdd + r.yearOdd + r.monthOdd + r.dayOdd}. Remainder ${r.total}. 0 = Sunday, 1 = Monday ... 6 = Saturday.`,
      odd: r.total,
    },
  ];
  return (
    <Figure
      title="Find the weekday of any date"
      caption="Pick a date, then step through the odd-day method. A second, independent calendar calculation checks the answer."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={3}>
            <Slider label="Day" value={d} onChange={setD} min={1} max={monthLen(y, m)} step={1} />
            <Slider label="Month" value={m} onChange={setM} min={1} max={12} step={1} format={(v) => MON3[v - 1]} />
            <Slider label="Year" value={y} onChange={setY} min={1600} max={2400} step={1} />
          </ControlGrid>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p.label}
                variant="ghost"
                size="sm"
                onClick={() => {
                  setD(p.d);
                  setM(p.m);
                  setY(p.y);
                }}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <StepControls stepper={st} />
        </div>
      }
    >
      <div className="space-y-2">
        {rows.map((row, k) => {
          const on = k <= shown;
          const now = k === shown;
          return (
            <div
              key={row.label}
              className="rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: now ? C.blue : C.grid, opacity: on ? 1 : 0.35, backgroundColor: now ? "rgba(59,130,246,0.08)" : "transparent" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{row.label}</span>
                <span className="rounded px-2 py-0.5 text-xs font-bold" style={{ backgroundColor: C.orange, color: "#fff" }}>
                  {on ? `${row.odd} odd` : "?"}
                </span>
              </div>
              {on ? <p className="mt-1 text-xs" style={{ color: C.muted }}>{row.detail}</p> : null}
            </div>
          );
        })}
      </div>
      <div className="mt-3">
        <p className="mb-1 text-xs font-semibold" style={{ color: C.muted }}>
          Month codes for {y} (days before the month, mod 7)
        </p>
        <div className="grid grid-cols-6 gap-1 text-center text-xs sm:grid-cols-12">
          {MON3.map((n, i) => (
            <div
              key={n}
              className="rounded border px-1 py-1"
              style={{
                borderColor: i + 1 === m ? C.orange : C.grid,
                backgroundColor: i + 1 === m ? C.orange : "transparent",
                color: i + 1 === m ? "#fff" : C.text,
                opacity: shown >= 2 || i + 1 === m ? 1 : 0.6,
              }}
            >
              <div className="font-semibold">{n}</div>
              <div>{codes[i]}</div>
            </div>
          ))}
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Date" value={`${d} ${MON3[m - 1]} ${y}`} />
        <Readout label={shown === 4 ? "Odd days total" : "Running total"} value={String(running)} color={C.orange} />
        <Readout
          label="Weekday"
          value={shown === 4 ? DAYS[r.total] : "..."}
          color={C.blue}
          sub={shown === 4 ? (r.total === real ? "Real calendar agrees" : "MISMATCH") : "press Next"}
        />
      </Readouts>
      <Narration>
        {`${y} ${isLeap(y) ? "is" : "is not"} a leap year, so February has ${monthLen(y, 2)} days${isLeap(y) ? " and every month after February is one day later in the count" : ""}.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 4. same calendar ---------- */

function MonthGrid({ y, m }: { y: number; m: number }) {
  const first = realWeekday(y, m, 1);
  const len = monthLen(y, m);
  const cells: (number | null)[] = [];
  for (let i = 0; i < first; i++) cells.push(null);
  for (let dd = 1; dd <= len; dd++) cells.push(dd);
  return (
    <div className="rounded-lg border p-2" style={{ borderColor: C.grid }}>
      <p className="mb-1 text-center text-xs font-semibold">
        {MON3[m - 1]} {y}
      </p>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] leading-4">
        {SHORT.map((s) => (
          <span key={s} style={{ color: C.muted }}>
            {s.slice(0, 2)}
          </span>
        ))}
        {cells.map((c, i) => (
          <span key={i} style={{ color: i % 7 === 0 ? C.red : C.text }}>
            {c ?? ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export function SameCalendar() {
  const [y, setY] = useState(2015);
  const [m, setM] = useState(2);
  const list = useMemo(() => {
    const out = [y];
    let cur = y;
    for (let k = 0; k < 3; k++) {
      const nx = nextSame(y, cur);
      if (nx < 0) break;
      out.push(nx);
      cur = nx;
    }
    return out;
  }, [y]);
  const nx = list[1];
  const gap = nx - y;
  const leap = isLeap(y);
  let all = true;
  for (let mm = 1; mm <= 12; mm++) {
    if (realWeekday(y, mm, 1) !== realWeekday(nx, mm, 1) || monthLen(y, mm) !== monthLen(nx, mm)) all = false;
  }
  const shift = (a: number, b: number) => {
    let s = 0;
    for (let z = a; z < b; z++) s += isLeap(z) ? 2 : 1;
    return s;
  };
  return (
    <Figure
      title="Years with the same calendar"
      caption="Two years share a calendar when they are both leap or both ordinary, and 1 January falls on the same weekday. The code scans forward year by year to find the next match."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Year" value={y} onChange={setY} min={1901} max={2090} step={1} />
          <Slider label="Month to compare" value={m} onChange={setM} min={1} max={12} step={1} format={(v) => MON3[v - 1]} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Year" value={String(y)} sub={leap ? "leap" : "ordinary"} />
        <Readout label="1 Jan falls on" value={SHORT[realWeekday(y, 1, 1)]} />
        <Readout label="Next same" value={String(nx)} color={C.blue} sub={`after ${gap} years`} />
        <Readout label="All 12 months match" value={all ? "Yes" : "No"} color={all ? C.green : C.red} />
      </Readouts>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <MonthGrid y={y} m={m} />
        <MonthGrid y={nx} m={m} />
      </div>
      <Narration>
        {`From ${y} to ${nx - 1} the odd days add up to ${shift(y, nx)}, which is ${shift(y, nx) / 7} full weeks, so the weekday comes back. The chain is ${list.join(" > ")}. Gaps of 6, 11 and 28 years are the common ones.`}
      </Narration>
    </Figure>
  );
}

/* ---------- 5. drill ---------- */

function genWeekday(rng: Rng): DrillQuestion {
  const y = ri(rng, 1850, 2050);
  const m = ri(rng, 1, 12);
  const d = ri(rng, 1, monthLen(y, m));
  const r = method(y, m, d);
  const others = DAYS.filter((_, i) => i !== r.total);
  const { options, answer } = choices(rng, DAYS[r.total], others);
  return {
    prompt: `What day of the week was ${d} ${MONTHS[m - 1]} ${y}?`,
    options,
    answer,
    solution: `Centuries: ${r.c * 100} years give ${r.centOdd}. Remaining ${r.r} years: ${r.r} + ${r.leaps} leap = ${r.yearsRaw}, mod 7 = ${r.yearOdd}. Months before ${MON3[m - 1]}: ${r.monthDays} days, mod 7 = ${r.monthOdd}. Day: ${r.dayOdd}. Total ${r.centOdd} + ${r.yearOdd} + ${r.monthOdd} + ${r.dayOdd} gives ${r.total}, so it was ${DAYS[r.total]}.`,
    shortcut: "Use 0 = Sunday. Reduce each part mod 7 before adding.",
  };
}

function genAfter(rng: Rng): DrillQuestion {
  const w = ri(rng, 0, 6);
  const n = ri(rng, 15, 400);
  const k = n % 7;
  const ans = (w + k) % 7;
  const { options, answer } = choices(
    rng,
    DAYS[ans],
    DAYS.filter((_, i) => i !== ans),
  );
  return {
    prompt: `Today is ${DAYS[w]}. What day will it be after ${n} days?`,
    options,
    answer,
    solution: `${n} = ${Math.floor(n / 7)} x 7 + ${k}. Only the ${k} odd days matter. ${DAYS[w]} + ${k} = ${DAYS[ans]}.`,
    shortcut: "Divide by 7 and keep only the remainder.",
  };
}

function genOdd(rng: Rng): DrillQuestion {
  const n = 25 * ri(rng, 5, 36);
  const leaps = Math.floor(n / 4) - Math.floor(n / 100) + Math.floor(n / 400);
  const ans = oddDaysInYears(n);
  const { options, answer } = choices(rng, ans, [n % 7, (n + Math.floor(n / 4)) % 7, leaps % 7, (ans + 1) % 7, (ans + 6) % 7]);
  return {
    prompt: `How many odd days are there in ${n} years?`,
    options,
    answer,
    solution: `Leap years in ${n} years = ${Math.floor(n / 4)} - ${Math.floor(n / 100)} + ${Math.floor(n / 400)} = ${leaps}. Odd days = (${n} + ${leaps}) mod 7 = ${ans}.`,
    shortcut: "Leap years = n/4 - n/100 + n/400 (whole numbers). Odd days = (n + leap years) mod 7.",
  };
}

function genNext(rng: Rng): DrillQuestion {
  const y = ri(rng, 2001, 2069);
  const ans = nextSame(y);
  const { options, answer } = choices(rng, ans, [y + 5, y + 6, y + 7, y + 11, y + 12, y + 28]);
  return {
    prompt: `Which is the next year with the same calendar as ${y}?`,
    options,
    answer,
    solution: `${y} is ${isLeap(y) ? "a leap" : "an ordinary"} year. Add the odd days year by year (1 for ordinary, 2 for leap) until the total is a multiple of 7 and the next year is the same type. That happens at ${ans}, after ${ans - y} years.`,
    shortcut: "Gaps are 6, 11 or 28 years inside one century, depending on where the leap years fall.",
  };
}

function genJan(rng: Rng): DrillQuestion {
  const x = ri(rng, 2001, 2030);
  const yy = x + ri(rng, 2, 9);
  const w = realWeekday(x, 1, 1);
  let leaps = 0;
  for (let z = x; z < yy; z++) if (isLeap(z)) leaps++;
  const shift = (yy - x + leaps) % 7;
  const ans = (w + shift) % 7;
  const { options, answer } = choices(
    rng,
    DAYS[ans],
    DAYS.filter((_, i) => i !== ans),
  );
  return {
    prompt: `1 January ${x} was a ${DAYS[w]}. What day was 1 January ${yy}?`,
    options,
    answer,
    solution: `From ${x} to ${yy - 1} there are ${yy - x} years with ${leaps} leap years. Odd days = ${yy - x} + ${leaps} = ${yy - x + leaps}, mod 7 = ${shift}. ${DAYS[w]} + ${shift} = ${DAYS[ans]}.`,
    shortcut: "Each year moves 1 January forward by 1 day, or 2 days if the year just passed was a leap year.",
  };
}

const GENS = [genWeekday, genAfter, genOdd, genNext, genJan];
function genCalendar(rng: Rng): DrillQuestion {
  return pick(rng, GENS)(rng);
}

export function CalendarDrill() {
  return <PracticeDrill generate={genCalendar} count={8} target={60} title="Calendar drill" caption="Mixed questions: weekdays, odd days, same calendars." />;
}
