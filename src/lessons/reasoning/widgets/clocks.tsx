"use client";

import { useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { Dot, FnPath, HLine, Label, Plot } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";

/* ---------- small helpers ---------- */

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const pad2 = (n: number) => String(n).padStart(2, "0");
const hr = (h: number) => (((h % 12) + 12) % 12 === 0 ? 12 : ((h % 12) + 12) % 12);
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Exact mixed fraction num/den, e.g. frac(240, 11) = "21 9/11". */
function frac(num: number, den: number): string {
  const g = gcd(num, den) || 1;
  const n = num / g;
  const d = den / g;
  if (d === 1) return `${n}`;
  const w = Math.floor(n / d);
  const r = n - w * d;
  return w === 0 ? `${r}/${d}` : `${w} ${r}/${d}`;
}

/** v2 is twice a value; print the value (halves allowed). */
function half(v2: number): string {
  return v2 % 2 === 0 ? `${v2 / 2}` : `${(v2 - 1) / 2}.5`;
}

/** Smaller angle (doubled) between hands from a doubled raw difference. */
function ang2(x: number): number {
  const m = ((x % 720) + 720) % 720;
  return m > 360 ? 720 - m : m;
}

function pt(a: number, r: number, cx = 100, cy = 100): [number, number] {
  const rad = (a * Math.PI) / 180;
  return [r3(cx + r * Math.sin(rad)), r3(cy - r * Math.cos(rad))];
}

function arcPath(a1: number, a2: number, r: number): string {
  const span = (((a2 - a1) % 360) + 360) % 360;
  const [x1, y1] = pt(a1, r);
  const [x2, y2] = pt(a2, r);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${span > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}

function clock12(totalMin: number): string {
  const m = ((totalMin % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  return `${hr(h24)}:${pad2(mm)} ${h24 < 12 ? "AM" : "PM"}`;
}

/* ---------- the clock face (shared) ---------- */

type Flip = "none" | "mirror" | "water";

/** t = minutes after 12:00 (0 to 720, fractions allowed). */
export function ClockFace({
  t,
  flip = "none",
  arcs = false,
  onAngle,
  size = 220,
  label,
}: {
  t: number;
  flip?: Flip;
  arcs?: boolean;
  onAngle?: (deg: number) => void;
  size?: number;
  label?: string;
}) {
  const tt = ((t % 720) + 720) % 720;
  const ha = 0.5 * tt;
  const ma = 6 * (tt % 60);
  const f = (a: number) => (flip === "mirror" ? -a : flip === "water" ? 180 - a : a);
  const [hx, hy] = pt(f(ha), 48);
  const [mx, my] = pt(f(ma), 74);
  const diff = (((ma - ha) % 360) + 360) % 360;
  const small = diff <= 180 ? arcPath(ha, ma, 30) : arcPath(ma, ha, 30);
  const reflex = diff <= 180 ? arcPath(ma, ha, 40) : arcPath(ha, ma, 40);

  function handle(e: React.PointerEvent<SVGSVGElement>) {
    if (!onAngle) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - (rect.left + rect.width / 2);
    const y = e.clientY - (rect.top + rect.height / 2);
    let a = (Math.atan2(x, -y) * 180) / Math.PI;
    if (a < 0) a += 360;
    onAngle(a);
  }

  return (
    <svg
      viewBox="0 0 200 200"
      style={{ width: "100%", maxWidth: size, touchAction: onAngle ? "none" : undefined, cursor: onAngle ? "grab" : undefined }}
      role="img"
      aria-label={label ?? "Clock face"}
      onPointerDown={(e) => {
        if (!onAngle) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        handle(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons) handle(e);
      }}
    >
      <circle cx={100} cy={100} r={94} fill="#ffffff" stroke={C.muted} strokeWidth={2} />
      {Array.from({ length: 60 }, (_, i) => {
        const major = i % 5 === 0;
        const [x1, y1] = pt(i * 6, major ? 82 : 87);
        const [x2, y2] = pt(i * 6, 92);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={major ? C.text : C.faint} strokeWidth={major ? 2 : 1} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const [x, y] = pt(f(n * 30), 70);
        return (
          <text key={n} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={600} fill={C.text}>
            {n}
          </text>
        );
      })}
      {arcs && diff > 0.01 && diff < 359.99 ? (
        <>
          <path d={reflex} fill="none" stroke={C.violet} strokeWidth={2} strokeDasharray="3 3" />
          <path d={small} fill="none" stroke={C.green} strokeWidth={4} />
        </>
      ) : null}
      <line x1={100} y1={100} x2={hx} y2={hy} stroke={C.blue} strokeWidth={6} strokeLinecap="round" />
      <line x1={100} y1={100} x2={mx} y2={my} stroke={C.orange} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={100} cy={100} r={5} fill={C.ink} />
    </svg>
  );
}

/* ---------- Figure 1: live clock and angles ---------- */

export function ClockExplorer() {
  const [t, setT] = useState(10 * 60 + 10);
  const H = Math.floor(t / 60);
  const M = t % 60;
  const hh = H === 0 ? 12 : H;
  const raw2 = Math.abs(60 * hh - 11 * M);
  const th2 = ang2(raw2);

  function onAngle(a: number) {
    const m = Math.round(a / 6) % 60;
    setT((prev) => {
      const old = prev % 60;
      let d = m - old;
      if (d < -30) d += 60;
      if (d > 30) d -= 60;
      return (((prev + d) % 720) + 720) % 720;
    });
  }

  return (
    <Figure
      title="Drag the minute hand"
      caption="Drag anywhere on the clock face, or use the sliders. The blue hand is the hour hand; it creeps forward as the minutes pass."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Hour" value={hh} onChange={(v) => setT((v % 12) * 60 + M)} min={1} max={12} step={1} />
          <Slider label="Minute" value={M} onChange={(v) => setT(H * 60 + v)} min={0} max={59} step={1} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => setT(3 * 60)}>
              3:00
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setT(6 * 60)}>
              6:00
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setT(0)}>
              12:00
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setT(9 * 60 + 30)}>
              9:30
            </Button>
          </div>
        </ControlGrid>
      }
    >
      <div className="mx-auto w-full max-w-[16rem]">
        <ClockFace t={t} arcs onAngle={onAngle} size={256} label={`Clock showing ${hh}:${pad2(M)}`} />
      </div>
      <Readouts cols={4}>
        <Readout label="Time" value={`${hh}:${pad2(M)}`} />
        <Readout label="Hour hand" value={`${half(60 * H + M)}°`} color={C.blue} sub="30H + 0.5M" />
        <Readout label="Minute hand" value={`${6 * M}°`} color={C.orange} sub="6M" />
        <Readout label="Angle between" value={`${half(th2)}°`} color={C.green} sub={`other way: ${half(720 - th2)}°`} />
      </Readouts>
      <Narration>
        {`|30 × ${hh} − 5.5 × ${M}| = ${half(raw2)}°`}
        {raw2 > 360 ? ` (more than 180°, so the smaller angle is 360 − ${half(raw2)} = ${half(th2)}°)` : ""}
      </Narration>
    </Figure>
  );
}

/* ---------- Figure 2: when do the hands meet? ---------- */

type Kind = "coincide" | "opposite" | "right";
const BASE: Record<Kind, number[]> = { coincide: [0], opposite: [180], right: [90, 270] };
const KIND_NAME: Record<Kind, string> = { coincide: "overlap (0°)", opposite: "opposite (180°)", right: "right angle (90°)" };

type Ev = { H: number; N: number; d: number };

/** Meetings between H and H+1 o'clock: minute = N/11. Solves 5.5M = 30H + d. */
function eventsAt(kind: Kind, H: number): Ev[] {
  const out: Ev[] = [];
  for (const b of BASE[kind]) {
    for (const d of [b, b - 360]) {
      const N = 60 * H + 2 * d;
      if (N >= 0 && N < 660) out.push({ H, N, d });
    }
  }
  return out.sort((a, b) => a.N - b.N);
}

function evLabel(H: number, N: number): string {
  const whole = Math.floor(N / 11);
  const rem = N % 11;
  return `${hr(H)}:${pad2(whole)}${rem ? ` ${rem}/11` : ""}`;
}

export function MeetingExplorer() {
  const [kind, setKind] = useState<Kind>("coincide");
  const [H, setH] = useState(4);
  const [idx, setIdx] = useState(0);
  const [p, setP] = useState(1);
  const [running, setRunning] = useState(false);

  useAnimationFrame(running && p < 1, (dt) => {
    setP((prev) => Math.min(1, prev + dt / 4));
  });

  const evs = eventsAt(kind, H);
  const ev = evs.length > 0 ? evs[Math.min(idx, evs.length - 1)] : undefined;
  const all: Ev[] = [];
  for (let h = 0; h < 12; h++) all.push(...eventsAt(kind, h));
  const tClock = ev ? 60 * H + (ev.N / 11) * p : 60 * H;
  const X = (min: number) => r3(20 + (min * 600) / 720);

  return (
    <Figure
      title="When do the hands meet?"
      caption="Pick what you want the hands to do and the hour. The dots on the line show every such moment in 12 hours."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Segmented
            label="Hands are"
            value={kind}
            onChange={(v) => {
              setKind(v as Kind);
              setIdx(0);
              setP(1);
            }}
            options={[
              { value: "coincide", label: "Together" },
              { value: "opposite", label: "Opposite" },
              { value: "right", label: "At 90°" },
            ]}
          />
          <Slider
            label="Between this hour and the next"
            value={H}
            onChange={(v) => {
              setH(v);
              setIdx(0);
              setP(1);
            }}
            min={0}
            max={11}
            step={1}
            format={(v) => `${hr(v)} and ${hr(v + 1)}`}
          />
          {evs.length > 1 ? (
            <Segmented
              label="Which time"
              value={String(Math.min(idx, evs.length - 1))}
              onChange={(v) => {
                setIdx(Number(v));
                setP(1);
              }}
              options={[
                { value: "0", label: "1st" },
                { value: "1", label: "2nd" },
              ]}
            />
          ) : null}
          <Button
            size="sm"
            disabled={!ev}
            onClick={() => {
              setP(0);
              setRunning(true);
            }}
          >
            Watch the hands move
          </Button>
        </ControlGrid>
      }
    >
      <div className="mx-auto w-full max-w-[13rem]">
        <ClockFace t={tClock} arcs size={208} label="Clock animating towards the meeting time" />
      </div>
      <svg viewBox="0 0 640 84" style={{ width: "100%" }} role="img" aria-label={`All ${all.length} moments in 12 hours when the hands are ${KIND_NAME[kind]}`}>
        <rect x={X(60 * H)} y={24} width={r3(50)} height={30} fill={C.blue} opacity={0.12} />
        <rect x={20} y={37} width={600} height={4} rx={2} fill={C.grid} />
        {Array.from({ length: 13 }, (_, i) => (
          <g key={i}>
            <line x1={X(i * 60)} y1={32} x2={X(i * 60)} y2={46} stroke={C.muted} strokeWidth={1} />
            <text x={X(i * 60)} y={64} textAnchor="middle" fontSize={11} fill={C.muted}>
              {hr(i)}
            </text>
          </g>
        ))}
        {all.map((e) => {
          const sel = ev !== undefined && e.H === ev.H && e.N === ev.N;
          return (
            <circle key={`${e.H}-${e.N}`} cx={X(60 * e.H + e.N / 11)} cy={39} r={sel ? 7 : 4} fill={sel ? C.red : C.orange} stroke={sel ? C.ink : "none"} strokeWidth={1.5}>
              <title>{`${evLabel(e.H, e.N)}`}</title>
            </circle>
          );
        })}
      </svg>
      <Readouts cols={3}>
        <Readout label="Time" value={ev ? evLabel(H, ev.N) : "none"} color={C.red} sub={ev ? "minutes past the hour" : `not between ${hr(H)} and ${hr(H + 1)}`} />
        <Readout label="In 12 hours" value={`${all.length} times`} />
        <Readout label="Gap between" value={`${frac(720, all.length)} min`} sub="720 ÷ count" />
      </Readouts>
      <Narration>
        {ev
          ? `5.5 × M = 30 × ${H} + (${ev.d}), so M = (60 × ${H} + 2 × ${ev.d}) ÷ 11 = ${ev.N} ÷ 11 = ${frac(ev.N, 11)} minutes past ${hr(H)}.`
          : `Between ${hr(H)} and ${hr(H + 1)} this never happens. Check the hour just before or just after: the meeting falls exactly on the hour.`}
      </Narration>
    </Figure>
  );
}

/* ---------- Figure 3: fast and slow clocks ---------- */

export function FastSlowClock() {
  const [k, setK] = useState(4);
  const [T, setT] = useState(24);
  const shownMin = T * (60 + k);
  const trueMin = T * 60;
  const kk = Math.abs(k);
  const X = kk === 0 ? 3 : Math.max(3, ((720 / kk) / 24) * 1.15);
  const errH = (kk * T) / 60;
  return (
    <Figure
      title="A clock that gains or loses time"
      caption="Both clocks start at 12:00 noon. Slide the hours and watch the gap grow. The shown clock is right again only when the gap is a full 12 hours."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Minutes gained per hour (negative = loses)" value={k} onChange={setK} min={-10} max={10} step={1} format={(v) => (v > 0 ? `+${v}` : `${v}`)} />
          <Slider label="True hours passed" value={T} onChange={setT} min={0} max={72} step={1} format={(v) => `${v} h`} />
        </ControlGrid>
      }
    >
      <div className="flex flex-wrap justify-center gap-4">
        <div className="min-w-[8rem] max-w-[11rem] flex-1 text-center">
          <ClockFace t={trueMin % 720} size={176} label="True clock" />
          <div className="mt-1 text-sm font-semibold">True: {clock12(720 + trueMin)}</div>
        </div>
        <div className="min-w-[8rem] max-w-[11rem] flex-1 text-center">
          <ClockFace t={((shownMin % 720) + 720) % 720} size={176} label="Faulty clock" />
          <div className="mt-1 text-sm font-semibold">Shows: {clock12(720 + shownMin)}</div>
        </div>
      </div>
      <Readouts cols={3}>
        <Readout label="Gap" value={`${k * T > 0 ? "+" : ""}${k * T} min`} color={k >= 0 ? C.orange : C.blue} sub={k >= 0 ? "ahead of true time" : "behind true time"} />
        <Readout label="Right again after" value={kk === 0 ? "always right" : `${frac(720, kk)} h`} sub={kk === 0 ? "" : `= ${frac(30, kk)} days`} color={C.green} />
        <Readout label="Clock speed" value={`${60 + k} : 60`} sub="shown minutes per true hour" />
      </Readouts>
      <Plot x={[0, X]} y={[0, 13]} ariaLabel="Error of the faulty clock in hours against days passed" xLabel="days passed" yLabel="error (hours)" width={560} height={240}>
        {(s) => (
          <>
            <FnPath s={s} f={(x: number) => 0.4 * kk * x} />
            <HLine s={s} y={12} />
            <Label s={s} x={X * 0.02} y={12.6} anchor="start">
              12 hours off = right time again
            </Label>
            {kk > 0 ? <Dot s={s} x={720 / kk / 24} y={12} r={6} color={C.green} title="Shows the right time again" /> : null}
            <Dot s={s} x={T / 24} y={errH} r={5} color={C.red} title="Now" />
          </>
        )}
      </Plot>
    </Figure>
  );
}

/* ---------- Figure 4: mirror and water image ---------- */

export function MirrorClock() {
  const [h, setHr] = useState(4);
  const [m, setM] = useState(35);
  const [mode, setMode] = useState<"mirror" | "water">("mirror");
  const [normal, setNormal] = useState(false);
  const t = (h % 12) * 60 + m;
  const mt = (720 - t) % 720;
  const mirrorLabel = `${hr(Math.floor(mt / 60))}:${pad2(mt % 60)}`;
  const waterH2 = ((360 - (60 * (h % 12) + m)) % 720 + 720) % 720; // 2 x hour-hand angle
  const waterM = (((180 - 6 * m) % 360) + 360) % 360;
  return (
    <Figure
      title="Mirror image of a clock"
      caption="Left: the real clock. Right: what a mirror (or water) shows. In a mirror, 3 swaps with 9, so the hands turn the other way round."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Hour" value={h} onChange={setHr} min={1} max={12} step={1} />
          <Slider label="Minute" value={m} onChange={setM} min={0} max={59} step={1} />
          <Segmented
            label="Image type"
            value={mode}
            onChange={(v) => setMode(v as "mirror" | "water")}
            options={[
              { value: "mirror", label: "Mirror" },
              { value: "water", label: "Water" },
            ]}
          />
          {mode === "mirror" ? <Toggle label="Show the answer on a normal dial" checked={normal} onChange={setNormal} /> : null}
        </ControlGrid>
      }
    >
      <div className="flex flex-wrap justify-center gap-4">
        <div className="min-w-[8rem] max-w-[11rem] flex-1 text-center">
          <ClockFace t={t} size={176} label={`Real clock ${hr(h)}:${pad2(m)}`} />
          <div className="mt-1 text-sm font-semibold">Real: {hr(h)}:{pad2(m)}</div>
        </div>
        <div className="min-w-[8rem] max-w-[11rem] flex-1 text-center">
          {mode === "mirror" && normal ? (
            <ClockFace t={mt} size={176} label={`Normal clock ${mirrorLabel}`} />
          ) : (
            <ClockFace t={t} flip={mode} size={176} label="Image of the clock" />
          )}
          <div className="mt-1 text-sm font-semibold">{mode === "mirror" ? `Image reads: ${mirrorLabel}` : "Water image"}</div>
        </div>
      </div>
      {mode === "mirror" ? (
        <>
          <Readouts cols={3}>
            <Readout label="Real time" value={`${hr(h)}:${pad2(m)}`} />
            <Readout label="Mirror time" value={mirrorLabel} color={C.red} sub="11:60 − time" />
            <Readout label="Sum" value="12:00" sub="real + mirror" />
          </Readouts>
          <Narration>{`11:60 − ${hr(h)}:${pad2(m)} = ${mirrorLabel}. Hour hand turns ${half(60 * (h % 12) + m)}° from 12; in the mirror it is ${half(((720 - (60 * (h % 12) + m)) % 720))}° from 12.`}</Narration>
        </>
      ) : (
        <>
          <Readouts cols={2}>
            <Readout label="Hour hand points at" value={`${half(waterH2)}°`} color={C.blue} sub="180° − real angle" />
            <Readout label="Minute hand points at" value={`${waterM}°`} color={C.orange} sub="180° − real angle" />
          </Readouts>
          <Narration>Water flips the picture top to bottom: 12 goes to 6. Every hand angle becomes 180° minus the real angle. This is rare in exams; the mirror image (left to right) is the one to master.</Narration>
        </>
      )}
    </Figure>
  );
}

/* ---------- Figure 5: drill ---------- */

function angleDistractors(H: number, M: number): string[] {
  const out: string[] = [];
  out.push(`${half(ang2(Math.abs(60 * H - 12 * M)))}°`); // minute hand = 6 degrees, hour hand fixed at 30H
  out.push(`${half(720 - ang2(Math.abs(60 * H - 11 * M)))}°`); // reflex
  out.push(`${half(ang2(Math.abs(60 * H - 10 * M)))}°`); // minute hand at 5 deg per minute
  out.push(`${half(ang2(60 * H + 11 * M))}°`); // added instead of subtracted
  out.push(`${half(ang2(Math.abs(60 * H - 11 * M)) + 30)}°`);
  return out;
}

function genClock(rng: Rng): DrillQuestion {
  const kind = ri(rng, 0, 5);

  if (kind === 0) {
    const H = ri(rng, 1, 11);
    const M = ri(rng, 1, 59);
    const raw2 = Math.abs(60 * H - 11 * M);
    const th2 = ang2(raw2);
    const correct = `${half(th2)}°`;
    const { options, answer } = choices<string>(rng, correct, angleDistractors(H, M));
    return {
      prompt: `What is the angle between the hands at ${H}:${pad2(M)}?`,
      options,
      answer,
      solution: `Angle = |30 × ${H} − 5.5 × ${M}| = ${half(raw2)}°.${raw2 > 360 ? ` That is more than 180°, so take 360 − ${half(raw2)} = ${half(th2)}°.` : ""}`,
      shortcut: "Use |30H − 5.5M|. If the answer is above 180°, subtract it from 360°.",
    };
  }

  if (kind === 1) {
    const H = ri(rng, 1, 10);
    const N = 60 * H;
    const correct = `${frac(N, 11)} min past ${H}`;
    const { options, answer } = choices<string>(rng, correct, [
      `${5 * H} min past ${H}`,
      `${frac(60 * (H - 1), 11)} min past ${H}`,
      `${frac(N, 13)} min past ${H}`,
      `${frac(N + 30, 11)} min past ${H}`,
      `${frac(N + 60, 11)} min past ${H}`,
    ]);
    return {
      prompt: `At what time between ${H} and ${H + 1} o'clock do the hands of a clock coincide?`,
      options,
      answer,
      solution: `The minute hand must gain ${30 * H}° on the hour hand. It gains 5.5° a minute. M = ${30 * H} ÷ 5.5 = ${N}/11 = ${frac(N, 11)} minutes.`,
      shortcut: "Hands overlap at (60H ÷ 11) minutes past H.",
    };
  }

  if (kind === 2) {
    const H = pick(rng, [1, 2, 3, 4, 7, 8, 9, 10, 11]);
    const N = H < 5 ? 60 * H + 360 : 60 * H - 360;
    const correct = `${frac(N, 11)} min past ${H}`;
    const { options, answer } = choices<string>(rng, correct, [
      `${frac(60 * H, 11)} min past ${H}`,
      `${frac(Math.abs(60 * H - 360), 11)} min past ${H}`,
      `${frac(60 * H + 180, 11)} min past ${H}`,
      `${5 * H + 30} min past ${H}`,
      `${frac(60 * H + 720, 11)} min past ${H}`,
    ]);
    return {
      prompt: `At what time between ${H} and ${H + 1} o'clock are the hands exactly opposite each other?`,
      options,
      answer,
      solution: H < 5
        ? `The minute hand must be 180° ahead: 5.5M = 30 × ${H} + 180. M = ${60 * H + 360}/11 = ${frac(N, 11)} minutes.`
        : `The minute hand must be 180° behind: 5.5M = 30 × ${H} − 180. M = ${60 * H - 360}/11 = ${frac(N, 11)} minutes.`,
      shortcut: "Opposite: (60H + 360) ÷ 11 if H is below 6, else (60H − 360) ÷ 11.",
    };
  }

  if (kind === 3) {
    const cands: Ev[][] = [];
    for (let H = 1; H <= 10; H++) {
      const e = eventsAt("right", H).filter((x) => x.N > 0);
      if (e.length > 0) cands.push(e);
    }
    const evs = pick(rng, cands);
    const which = ri(rng, 0, evs.length - 1);
    const ev = evs[which];
    const H = ev.H;
    const other = evs.length > 1 ? evs[1 - which] : undefined;
    const correct = `${frac(ev.N, 11)} min past ${H}`;
    const dist = [
      `${frac(60 * H, 11)} min past ${H}`,
      `${frac(60 * H + 90, 11)} min past ${H}`,
      `${frac(Math.abs(60 * H - 90), 11)} min past ${H}`,
      `${frac(60 * H + 360, 11)} min past ${H}`,
    ];
    if (other) dist.unshift(`${frac(other.N, 11)} min past ${H}`);
    const { options, answer } = choices<string>(rng, correct, dist);
    const ord = evs.length > 1 ? (which === 0 ? " for the first time" : " for the second time") : "";
    return {
      prompt: `At what time between ${H} and ${H + 1} o'clock are the hands at right angles${ord}?`,
      options,
      answer,
      solution: `5.5M − 30 × ${H} = ${ev.d}, so M = (60 × ${H} + 2 × ${ev.d}) ÷ 11 = ${ev.N}/11 = ${frac(ev.N, 11)} minutes.`,
      shortcut: "Right angles: (60H ± 180) ÷ 11 and (60H ± 540) ÷ 11. Keep the answers between 0 and 60.",
    };
  }

  if (kind === 4) {
    const H = ri(rng, 1, 11);
    const M = ri(rng, 1, 59);
    const correct = `${hr(11 - H)}:${pad2(60 - M)}`;
    const { options, answer } = choices<string>(rng, correct, [
      `${hr(12 - H)}:${pad2(M)}`,
      `${hr(11 - H)}:${pad2(M)}`,
      `${hr(12 - H)}:${pad2(60 - M)}`,
      `${hr(H)}:${pad2(60 - M)}`,
      `${hr(6 - H)}:${pad2(M)}`,
    ]);
    return {
      prompt: `What time does the mirror image of a clock showing ${H}:${pad2(M)} read?`,
      options,
      answer,
      solution: `Mirror time = 11:60 − ${H}:${pad2(M)} = ${hr(11 - H)}:${pad2(60 - M)}.`,
      shortcut: "Subtract from 11:60. Real time + mirror time = 12:00.",
    };
  }

  if (ri(rng, 0, 1) === 0) {
    const k = ri(rng, 2, 6);
    const s = ri(rng, 6, 9);
    const e = pick(rng, [6, 8, 10, 12]);
    const trueMin = (s + e) * 60;
    const correct = clock12(trueMin + e * k);
    const { options, answer } = choices<string>(rng, correct, [
      clock12(trueMin - e * k),
      clock12(trueMin + (e * k) / 2),
      clock12(trueMin + (e + 1) * k),
      clock12(trueMin + k),
      clock12(trueMin + e * (60 + k)),
    ]);
    return {
      prompt: `A clock is set right at ${s}:00 AM. It gains ${k} minutes every hour. What does it show when the true time is ${clock12(trueMin)}?`,
      options,
      answer,
      solution: `${e} hours pass. The clock gains ${e} × ${k} = ${e * k} minutes. It shows ${clock12(trueMin)} + ${e * k} min = ${correct}.`,
      shortcut: "Gain = hours passed × gain per hour. Add it to the true time.",
    };
  }
  const k = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15]);
  const correct = `${720 / k} hours`;
  const { options, answer } = choices<string>(rng, correct, [
    `${frac(1440, k)} hours`,
    `${frac(360, k)} hours`,
    `${frac(720, k + 1)} hours`,
    `${frac(60, k)} hours`,
    `${frac(12, k)} hours`,
  ]);
  return {
    prompt: `A clock gains ${k} minutes every hour. It is correct now. After how many hours will it show the correct time again?`,
    options,
    answer,
    solution: `It must gain a full 12 hours = 720 minutes. Time = 720 ÷ ${k} = ${720 / k} hours (${frac(30, k)} days).`,
    shortcut: "A faulty clock is right again after 720 ÷ (minutes gained per hour) hours.",
  };
}

export function ClockDrill() {
  return <PracticeDrill generate={genClock} title="Clock drill" caption="Angles, meetings, mirror images and gaining clocks. Beat 40 seconds a question." />;
}
