"use client";

import { useState } from "react";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { choices, pick, PracticeDrill, ri } from "@/components/viz/drill";
import type { Rng } from "@/components/viz/drill";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { useInterval } from "@/components/viz/stepper";

/* ---------- shared helpers ---------- */

const NAMES = ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"];
const SHORT = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const r9 = (v: number) => Math.round(v * 1e9) / 1e9;
const mod8 = (n: number) => ((n % 8) + 8) % 8;
const mod360 = (n: number) => ((n % 360) + 360) % 360;

/** unit vector (east, north) for compass index h (0 = N, clockwise, 45 degrees each) */
function vec(h: number): [number, number] {
  const a = (h * Math.PI) / 4;
  return [r9(Math.sin(a)), r9(Math.cos(a))];
}

/** compass angle in degrees (0 = N, clockwise) to a point on a circle around (cx, cy) */
function pt(cx: number, cy: number, deg: number, r: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [r3(cx + r * Math.sin(a)), r3(cy - r * Math.cos(a))];
}

function nearestName(deg: number): string {
  return NAMES[mod8(Math.round(mod360(deg) / 45))];
}

function km(v: number): string {
  return `${Math.round(v * 100) / 100}`;
}

/* ---------- 1. Path builder ---------- */

type Step = { k: "walk"; d: number } | { k: "turn"; q: number };
type Pose = { x: number; y: number; h: number };

function simulate(steps: Step[]): Pose[] {
  const out: Pose[] = [{ x: 0, y: 0, h: 0 }];
  let x = 0;
  let y = 0;
  let h = 0;
  for (const s of steps) {
    if (s.k === "walk") {
      const v = vec(h);
      x += v[0] * s.d;
      y += v[1] * s.d;
    } else {
      h = mod8(h + s.q);
    }
    out.push({ x: r9(x), y: r9(y), h });
  }
  return out;
}

function stepLabel(s: Step): string {
  if (s.k === "walk") return `Walk ${s.d} km`;
  return `${s.q > 0 ? "Right" : "Left"} ${Math.abs(s.q) * 45}°`;
}

const W = (d: number): Step => ({ k: "walk", d });
const R = (q = 2): Step => ({ k: "turn", q });
const L = (q = 2): Step => ({ k: "turn", q: -q });

const PRESETS: { label: string; text: string; steps: Step[] }[] = [
  { label: "5 N, right, 12", text: "Ravi walks 5 km north, turns right and walks 12 km.", steps: [W(5), R(), W(12)] },
  { label: "3 N, left, 4", text: "Meena walks 3 km north, turns left and walks 4 km.", steps: [W(3), L(), W(4)] },
  {
    label: "10, right, 6, right, 10",
    text: "Anil walks 10 km north, turns right, walks 6 km, turns right again and walks 10 km. Trap: he is NOT back at the start.",
    steps: [W(10), R(), W(6), R(), W(10)],
  },
  {
    label: "Round trip",
    text: "Kavya walks 8 km north, then turns left three times, walking 6 km, 8 km and 6 km. She ends where she began.",
    steps: [W(8), L(), W(6), L(), W(8), L(), W(6)],
  },
];

export function PathBuilder() {
  const [steps, setSteps] = useState<Step[]>(PRESETS[0].steps);
  const [shown, setShown] = useState(PRESETS[0].steps.length);
  const [d, setD] = useState(5);
  const [playing, setPlaying] = useState(false);

  useInterval(playing && shown < steps.length, 700, () => setShown((s) => Math.min(s + 1, steps.length)));

  const poses = simulate(steps);
  const k = Math.min(shown, steps.length);
  const cur = poses[k];

  const add = (s: Step) => {
    const next = [...steps, s];
    setSteps(next);
    setShown(next.length);
    setPlaying(false);
  };
  const load = (next: Step[]) => {
    setSteps(next);
    setShown(next.length);
    setPlaying(false);
  };

  let ext = 0;
  for (const p of poses) ext = Math.max(ext, Math.abs(p.x), Math.abs(p.y));
  const unit = 140 / Math.max(ext + 0.6, 4);
  const gstep = ext > 20 ? 5 : ext > 10 ? 2 : 1;
  const gn = Math.ceil(Math.max(ext, 4) / gstep) * gstep;
  const gridVals: number[] = [];
  for (let v = -gn; v <= gn; v += gstep) gridVals.push(v);
  const cx = 180;
  const cy = 180;
  const sx = (x: number) => r3(cx + x * unit);
  const sy = (y: number) => r3(cy - y * unit);

  const dist = Math.hypot(cur.x, cur.y);
  const ang = mod360((Math.atan2(cur.x, cur.y) * 180) / Math.PI);
  const idx = mod8(Math.round(ang / 45));
  const exact = Math.abs(ang - idx * 45) < 0.5 || Math.abs(ang - idx * 45 - 360) < 0.5;
  const atStart = dist < 0.01;
  const dirText = atStart ? "At the start" : exact ? NAMES[idx] : `About ${NAMES[idx]}`;
  const pyth = `√(${km(Math.abs(cur.x))}² + ${km(Math.abs(cur.y))}²)`;

  const route = poses.slice(0, k + 1).map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ");
  const last = k > 0 ? steps[k - 1] : null;

  return (
    <Figure
      title="Path builder: walk it on the grid"
      caption="Add walks and turns. The walker starts at the centre facing north. Drag the slider or press Play to replay the path."
      controls={
        <div className="space-y-3">
          <Slider label="Distance for the next walk" value={d} onChange={setD} min={1} max={12} step={1} format={(v) => `${v} km`} />
          <ControlGrid cols={3}>
            <Button onClick={() => add(W(d))}>Walk {d} km</Button>
            <Button variant="secondary" onClick={() => add(L())}>Left 90°</Button>
            <Button variant="secondary" onClick={() => add(R())}>Right 90°</Button>
            <Button variant="secondary" size="sm" onClick={() => add(L(1))}>Left 45°</Button>
            <Button variant="secondary" size="sm" onClick={() => add(R(1))}>Right 45°</Button>
            <Button variant="ghost" size="sm" onClick={() => add(R(4))}>About turn</Button>
          </ControlGrid>
          <ControlGrid cols={3}>
            <Button variant="ghost" size="sm" disabled={steps.length === 0} onClick={() => load(steps.slice(0, -1))}>Undo</Button>
            <Button variant="ghost" size="sm" disabled={steps.length === 0} onClick={() => load([])}>Clear</Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={steps.length === 0}
              onClick={() => {
                setShown(0);
                setPlaying(true);
              }}
            >
              Play
            </Button>
          </ControlGrid>
          <Slider label="Show up to step" value={k} onChange={(v) => { setShown(v); setPlaying(false); }} min={0} max={Math.max(steps.length, 1)} step={1} format={(v) => `${v} of ${steps.length}`} disabled={steps.length === 0} />
          <div>
            <div className="mb-1 text-xs font-medium text-neutral-500">Exam puzzles</div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <Button key={p.label} variant="secondary" size="sm" onClick={() => load(p.steps)}>
                  {p.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <svg viewBox="0 0 360 360" className="mx-auto w-full max-w-md" role="img" aria-label="Grid showing the walked path, the walker and the straight line back to the start">
        <rect x={0} y={0} width={360} height={360} rx={12} fill="#fafaf9" stroke={C.grid} />
        {gridVals.map((v) => (
          <g key={v}>
            <line x1={sx(v)} y1={sy(-gn)} x2={sx(v)} y2={sy(gn)} stroke={v === 0 ? C.faint : C.grid} strokeWidth={v === 0 ? 1.2 : 0.6} />
            <line x1={sx(-gn)} y1={sy(v)} x2={sx(gn)} y2={sy(v)} stroke={v === 0 ? C.faint : C.grid} strokeWidth={v === 0 ? 1.2 : 0.6} />
          </g>
        ))}
        {/* compass rose */}
        <g transform="translate(330 38)">
          <circle r={22} fill="#ffffff" stroke={C.grid} />
          <polygon points="0,-18 5,0 -5,0" fill={C.red} />
          <polygon points="0,18 5,0 -5,0" fill={C.faint} />
          <text y={-24} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.ink}>N</text>
        </g>
        {/* straight line back to start */}
        {!atStart && (
          <g>
            <line x1={sx(0)} y1={sy(0)} x2={sx(cur.x)} y2={sy(cur.y)} stroke={C.red} strokeWidth={2} strokeDasharray="6 4" />
            {(() => {
              // Put the distance label beside the dashed line, on the side away from the walked route,
              // so it never sits on top of a leg label.
              const mx = (sx(0) + sx(cur.x)) / 2;
              const my = (sy(0) + sy(cur.y)) / 2;
              const len = Math.hypot(sx(cur.x) - sx(0), sy(cur.y) - sy(0)) || 1;
              let nx = -(sy(cur.y) - sy(0)) / len;
              let ny = (sx(cur.x) - sx(0)) / len;
              const pts = poses.slice(0, k + 1);
              const cx = pts.reduce((t, q) => t + sx(q.x), 0) / pts.length;
              const cy = pts.reduce((t, q) => t + sy(q.y), 0) / pts.length;
              const side = (cx - mx) * nx + (cy - my) * ny;
              if (side > 1 || (Math.abs(side) <= 1 && nx * 6 + ny * 14 > 0)) {
                nx = -nx;
                ny = -ny;
              }
              return (
                <text x={r3(mx + nx * 12)} y={r3(my + ny * 12 + 4)} textAnchor={nx > 0.3 ? "start" : nx < -0.3 ? "end" : "middle"} fontSize={12} fontWeight={700} fill={C.red}>
                  {`${km(dist)} km`}
                </text>
              );
            })()}
          </g>
        )}
        {/* route */}
        <polyline points={route} fill="none" stroke={C.blue} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" />
        {steps.slice(0, k).map((s, i) => {
          if (s.k !== "walk") return null;
          const a = poses[i];
          const b = poses[i + 1];
          return (
            <text key={i} x={r3((sx(a.x) + sx(b.x)) / 2 + 6)} y={r3((sy(a.y) + sy(b.y)) / 2 + 14)} fontSize={11} fill={C.blue}>
              {`${s.d} km`}
            </text>
          );
        })}
        <circle cx={sx(0)} cy={sy(0)} r={6} fill={C.green} />
        <text x={sx(0) - 10} y={sy(0) + 18} fontSize={11} fontWeight={700} fill={C.green} textAnchor="end">Start</text>
        <g transform={`translate(${sx(cur.x)} ${sy(cur.y)}) rotate(${cur.h * 45})`}>
          <polygon points="0,-11 7,8 0,4 -7,8" fill={C.orange} stroke="#ffffff" strokeWidth={1.5} />
        </g>
      </svg>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {steps.length === 0 && <span className="text-sm text-neutral-500">No steps yet. Press Walk, Left or Right.</span>}
        {steps.map((s, i) => (
          <span
            key={i}
            className="rounded-full border px-2 py-0.5 text-xs"
            style={{
              backgroundColor: i < k ? "#e0f2fe" : "#f5f5f4",
              borderColor: i === k - 1 ? C.blue : "#e7e5e4",
              fontWeight: i === k - 1 ? 700 : 400,
            }}
          >
            {`${i + 1}. ${stepLabel(s)}`}
          </span>
        ))}
      </div>

      <p className="mt-3 text-sm text-neutral-700">
        {last === null
          ? "Start: facing North."
          : last.k === "walk"
            ? `Step ${k}: facing ${NAMES[cur.h]}, walk ${last.d} km. The walker moves ${last.d} km towards ${NAMES[cur.h].toLowerCase()}.`
            : `Step ${k}: ${last.q > 0 ? "right" : "left"} turn of ${Math.abs(last.q) * 45}° (${last.q > 0 ? "clockwise" : "anticlockwise"}). Now facing ${NAMES[cur.h]}.`}
      </p>

      <Readouts cols={4}>
        <Readout label="Now facing" value={NAMES[cur.h]} color={C.orange} />
        <Readout label="Distance from start" value={`${km(dist)} km`} color={C.red} sub={atStart ? undefined : pyth} />
        <Readout label="Direction from start" value={dirText} color={C.blue} />
        <Readout label="Position (E, N)" value={`${km(cur.x)}, ${km(cur.y)}`} sub="east, north in km" />
      </Readouts>
      <div className="mt-2 text-xs text-neutral-500">
        {PRESETS.map((p) => p.steps === steps && <p key={p.label}>{p.text}</p>)}
      </div>
    </Figure>
  );
}

/* ---------- 2. Turning compass ---------- */

export function TurnCompass() {
  const [facing, setFacing] = useState("0");
  const [side, setSide] = useState("right");
  const [angle, setAngle] = useState("90");

  const f = Number(facing);
  const a = Number(angle);
  const delta = side === "right" ? a : -a;
  const start = f * 45;
  const end = mod360(start + delta);
  const finalIdx = mod8(f + delta / 45);
  const cw = delta > 0;

  const c = 160;
  const rr = 108;
  const [ox, oy] = pt(c, c, start, 56);
  const [nx, ny] = pt(c, c, end, 56);
  const [ax, ay] = pt(c, c, start, rr - 8);
  const [bx, by] = pt(c, c, end, rr - 8);
  const arc = `M ${ox} ${oy} A 56 56 0 0 ${cw ? 1 : 0} ${nx} ${ny}`;

  return (
    <Figure
      title="Turning compass: left or right, 45° to 180°"
      caption="Right means clockwise. Left means anticlockwise. Each 45° is one compass step."
      controls={
        <div className="space-y-3">
          <div>
            <div className="mb-1 text-xs font-medium text-neutral-500">Start facing</div>
            <Segmented
              value={facing}
              onChange={setFacing}
              options={SHORT.map((s, i) => ({ value: String(i), label: s }))}
            />
          </div>
          <Segmented
            label="Turn"
            value={side}
            onChange={setSide}
            options={[
              { value: "left", label: "Left" },
              { value: "right", label: "Right" },
            ]}
          />
          <Segmented
            label="Angle"
            value={angle}
            onChange={setAngle}
            options={[
              { value: "45", label: "45°" },
              { value: "90", label: "90°" },
              { value: "135", label: "135°" },
              { value: "180", label: "180°" },
            ]}
          />
        </div>
      }
    >
      <svg viewBox="0 0 320 320" className="mx-auto w-full max-w-sm" role="img" aria-label="Compass dial showing the old facing, the turn and the new facing">
        <circle cx={c} cy={c} r={rr} fill="#fafaf9" stroke={C.grid} strokeWidth={2} />
        {SHORT.map((s, i) => {
          const [tx, ty] = pt(c, c, i * 45, rr + 16);
          const [x1, y1] = pt(c, c, i * 45, rr - 6);
          const [x2, y2] = pt(c, c, i * 45, rr);
          return (
            <g key={s}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.muted} strokeWidth={2} />
              <text x={tx} y={r3(ty + 4)} textAnchor="middle" fontSize={i % 2 === 0 ? 14 : 11} fontWeight={i % 2 === 0 ? 700 : 400} fill={i === finalIdx ? C.red : C.text}>
                {s}
              </text>
            </g>
          );
        })}
        <line x1={c} y1={c} x2={ax} y2={ay} stroke={C.faint} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 7" />
        <path d={arc} fill="none" stroke={C.orange} strokeWidth={4} />
        <line x1={c} y1={c} x2={bx} y2={by} stroke={C.red} strokeWidth={5} strokeLinecap="round" />
        <circle cx={bx} cy={by} r={7} fill={C.red} />
        <circle cx={c} cy={c} r={5} fill={C.ink} />
        <text x={c} y={r3(c + 28)} textAnchor="middle" fontSize={11} fill={C.muted}>
          {cw ? "clockwise" : "anticlockwise"}
        </text>
      </svg>
      <Readouts cols={4}>
        <Readout label="Start" value={NAMES[f]} />
        <Readout label="Turn" value={a === 180 ? "About turn 180°" : `${side === "right" ? "Right" : "Left"} ${a}°`} color={C.orange} />
        <Readout label="Direction of turn" value={cw ? "Clockwise" : "Anticlockwise"} />
        <Readout label="Now facing" value={NAMES[finalIdx]} color={C.red} sub={`${f} ${delta >= 0 ? "+" : "−"} ${a / 45} = ${finalIdx} (mod 8)`} />
      </Readouts>
      <p className="mt-2 text-xs text-neutral-500">
        Count in steps of 45°: N is 0, NE 1, E 2, SE 3, S 4, SW 5, W 6, NW 7. Right adds, left subtracts, and 8 brings you back to N.
      </p>
    </Figure>
  );
}

/* ---------- 3. Shadows ---------- */

function clock(t: number): string {
  const total = Math.round(t * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m < 10 ? "0" : ""}${m} ${h < 12 ? "AM" : "PM"}`;
}

export function ShadowLab() {
  const [t, setT] = useState(8);
  const [side, setSide] = useState("right");

  const sunAz = 90 + (t - 6) * 15;
  const shadowDir = mod360(sunAz + 180);
  const alt = Math.max(5, 85 * Math.sin((Math.PI * (t - 6)) / 12));
  const len = Math.min(105, Math.max(12, 28 / Math.tan((alt * Math.PI) / 180)));
  const offsets: Record<string, number> = { right: -90, left: 90, front: 0, behind: 180 };
  const face = mod360(shadowDir + offsets[side]);

  const c = 160;
  const [sunX, sunY] = pt(c, c, sunAz, 128);
  const [shX, shY] = pt(c, c, shadowDir, len);
  const [fx, fy] = pt(c, c, face, 26);
  const [f1x, f1y] = pt(c, c, face - 28, 14);
  const [f2x, f2y] = pt(c, c, face + 28, 14);
  const phase = t < 11 ? "Morning" : t < 14 ? "Noon" : "Evening";

  return (
    <Figure
      title="Shadow lab: where does the shadow fall?"
      caption="The view is from above. The sun rises in the east and sets in the west, so the shadow always points away from the sun."
      controls={
        <div className="space-y-3">
          <Slider label="Time of day" value={t} onChange={setT} min={6} max={18} step={0.25} format={clock} />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setT(8)}>Morning 8 AM</Button>
            <Button variant="secondary" size="sm" onClick={() => setT(12)}>Noon</Button>
            <Button variant="secondary" size="sm" onClick={() => setT(17)}>Evening 5 PM</Button>
          </div>
          <Segmented
            label="The shadow falls on the person's"
            value={side}
            onChange={setSide}
            options={[
              { value: "left", label: "Left" },
              { value: "right", label: "Right" },
              { value: "front", label: "Front" },
              { value: "behind", label: "Back" },
            ]}
          />
        </div>
      }
    >
      <svg viewBox="0 0 320 320" className="mx-auto w-full max-w-sm" role="img" aria-label="Top view of a person, the sun and the shadow">
        <rect x={0} y={0} width={320} height={320} rx={12} fill="#fafaf9" stroke={C.grid} />
        <circle cx={c} cy={c} r={128} fill="none" stroke={C.grid} strokeDasharray="3 5" />
        {["N", "E", "S", "W"].map((s, i) => {
          const [tx, ty] = pt(c, c, i * 90, 145);
          return (
            <text key={s} x={tx} y={r3(ty + 5)} textAnchor="middle" fontSize={14} fontWeight={700} fill={C.muted}>
              {s}
            </text>
          );
        })}
        <line x1={sunX} y1={sunY} x2={c} y2={c} stroke={C.yellow} strokeWidth={2} strokeDasharray="4 6" />
        <circle cx={sunX} cy={sunY} r={13} fill={C.yellow} stroke={C.orange} strokeWidth={2} />
        <line x1={c} y1={c} x2={shX} y2={shY} stroke={C.ink} strokeOpacity={0.45} strokeWidth={11} strokeLinecap="round" />
        <polygon points={`${fx},${fy} ${f1x},${f1y} ${f2x},${f2y}`} fill={C.red} />
        <circle cx={c} cy={c} r={11} fill={C.blue} stroke="#ffffff" strokeWidth={2} />
      </svg>
      <Readouts cols={4}>
        <Readout label="Time" value={clock(t)} sub={phase} />
        <Readout label="Sun is in the" value={nearestName(sunAz)} color={C.orange} />
        <Readout label="Shadow falls towards" value={nearestName(shadowDir)} color={C.muted} />
        <Readout label={`Person faces (shadow on ${side === "behind" ? "back" : side})`} value={nearestName(face)} color={C.red} />
      </Readouts>
      <p className="mt-2 text-xs text-neutral-500">
        {t === 12
          ? "At noon the sun is high, so the shadow is very short."
          : "Exam rule: in the morning the shadow falls to the west. In the evening it falls to the east."}
      </p>
    </Figure>
  );
}

/* ---------- 4. Practice drill ---------- */

type Mv = { k: "w"; d: number } | { k: "t"; q: number };

function run(h0: number, mv: Mv[]) {
  let x = 0;
  let y = 0;
  let h = h0;
  const pts: [number, number][] = [[0, 0]];
  for (const m of mv) {
    if (m.k === "w") {
      const v = vec(h);
      x += v[0] * m.d;
      y += v[1] * m.d;
      pts.push([Math.round(x), Math.round(y)]);
    } else {
      h = mod8(h + m.q);
    }
  }
  return { x: Math.round(x), y: Math.round(y), pts, h };
}

function dirWord(x: number, y: number): string {
  if (x === 0 && y === 0) return "back at the start";
  const ns = y > 0 ? "north" : y < 0 ? "south" : "";
  const ew = x > 0 ? "east" : x < 0 ? "west" : "";
  return ns && ew ? `${ns}-${ew}` : ns || ew;
}

function PathSvg({ pts }: { pts: [number, number][] }) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minx = Math.min(...xs);
  const maxx = Math.max(...xs);
  const miny = Math.min(...ys);
  const maxy = Math.max(...ys);
  const w = Math.max(maxx - minx, 1);
  const h = Math.max(maxy - miny, 1);
  const s = Math.min(190 / w, 110 / h);
  const ox = (240 - w * s) / 2;
  const oy = (170 - h * s) / 2;
  const px = (x: number) => r3(ox + (x - minx) * s);
  const py = (y: number) => r3(oy + (maxy - y) * s);
  const last = pts[pts.length - 1];
  return (
    <svg viewBox="0 0 240 170" className="mx-auto my-2 w-full max-w-xs" role="img" aria-label="Sketch of the path with north at the top">
      <text x={8} y={16} fontSize={11} fontWeight={700} fill={C.muted}>N ↑</text>
      <polyline points={pts.map((p) => `${px(p[0])},${py(p[1])}`).join(" ")} fill="none" stroke={C.blue} strokeWidth={3} strokeLinejoin="round" />
      <line x1={px(0)} y1={py(0)} x2={px(last[0])} y2={py(last[1])} stroke={C.red} strokeWidth={2} strokeDasharray="5 4" />
      <circle cx={px(0)} cy={py(0)} r={5} fill={C.green} />
      <circle cx={px(last[0])} cy={py(last[1])} r={5} fill={C.red} />
    </svg>
  );
}

const NAMES_P = ["Ravi", "Meena", "Suresh", "Lakshmi", "Anil", "Kavya", "Ramesh", "Sita"];
const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [6, 8, 10],
  [8, 15, 17],
  [7, 24, 25],
  [9, 12, 15],
];

function distOptions(rng: Rng, x: number, y: number, c: number, wrong: number) {
  const correct = `${c} km ${dirWord(x, y)}`;
  const cand = [
    `${c} km ${dirWord(x, -y)}`,
    `${c} km ${dirWord(-x, y)}`,
    `${wrong} km ${dirWord(x, y)}`,
    `${c} km ${dirWord(-x, -y)}`,
  ];
  return choices(rng, correct, cand);
}

function genDirection(rng: Rng) {
  const t = ri(rng, 0, 4);
  const who = pick(rng, NAMES_P);

  if (t <= 1) {
    // two legs with one turn
    const tr = pick(rng, TRIPLES);
    const k = tr[2] <= 13 ? ri(rng, 1, 2) : 1;
    const a = tr[0] * k;
    const b = tr[1] * k;
    const c = tr[2] * k;
    const h0 = pick(rng, [0, 2, 4, 6]);
    const turn = pick(rng, [2, -2]);
    const res = run(h0, [
      { k: "w", d: a },
      { k: "t", q: turn },
      { k: "w", d: b },
    ]);
    const { options, answer } = distOptions(rng, res.x, res.y, c, a + b);
    return {
      prompt: (
        <>
          Facing {NAMES[h0].toLowerCase()}, {who} walks {a} km, turns {turn > 0 ? "right" : "left"} and walks {b} km. How far is {who} from the start, and in which direction?
        </>
      ),
      options,
      answer,
      solution: (
        <div>
          <p>
            The two legs are at 90°, so use Pythagoras: √({a}² + {b}²) = √{a * a + b * b} = {c} km. A {turn > 0 ? "right" : "left"} turn from {NAMES[h0].toLowerCase()} points {NAMES[mod8(h0 + turn)].toLowerCase()}. Net movement: {dirWord(res.x, res.y)}.
          </p>
          <PathSvg pts={res.pts} />
        </div>
      ),
      shortcut: `Look for a triple: ${tr[0] * k}, ${tr[1] * k}, ${tr[2] * k}.`,
    };
  }

  if (t === 2) {
    // five moves: forward p, turn, q, turn same way, r  (net along first line = p - r)
    const tr = pick(rng, TRIPLES);
    const flip = ri(rng, 0, 1) === 1;
    const u = flip ? tr[1] : tr[0];
    const v = flip ? tr[0] : tr[1];
    const r = ri(rng, 2, 8);
    const p = r + u;
    const h0 = pick(rng, [0, 2, 4, 6]);
    const turn = pick(rng, [2, -2]);
    const side = turn > 0 ? "right" : "left";
    const res = run(h0, [
      { k: "w", d: p },
      { k: "t", q: turn },
      { k: "w", d: v },
      { k: "t", q: turn },
      { k: "w", d: r },
    ]);
    const { options, answer } = distOptions(rng, res.x, res.y, tr[2], p + v + r);
    return {
      prompt: (
        <>
          {who} faces {NAMES[h0].toLowerCase()} and walks {p} km. Then {who} turns {side}, walks {v} km, turns {side} again and walks {r} km. How far from the start, and in which direction?
        </>
      ),
      options,
      answer,
      solution: (
        <div>
          <p>
            Two same-side turns make a U-turn. On the first line {who} goes {p} km and comes back {r} km, so the net is {p} − {r} = {u} km. Sideways the net is {v} km. Distance = √({u}² + {v}²) = {tr[2]} km, towards {dirWord(res.x, res.y)}.
          </p>
          <PathSvg pts={res.pts} />
        </div>
      ),
      shortcut: "Add the moves on the same line with signs: forward is +, backward is −.",
    };
  }

  if (t === 3) {
    // facing after turns
    const h0 = ri(rng, 0, 7);
    const n = ri(rng, 2, 3);
    const qs: number[] = [];
    for (let i = 0; i < n; i++) qs.push(pick(rng, [1, 2, 3, 4]) * pick(rng, [1, -1]));
    const total = qs.reduce((s, q) => s + q, 0);
    const fin = mod8(h0 + total);
    const prio = [mod8(h0 - total), mod8(fin + 4), mod8(fin + 1), mod8(fin - 1)];
    const rest = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => i !== fin && !prio.includes(i));
    const dis = [...prio, ...rest].filter((i) => i !== fin).map((i) => NAMES[i]);
    const { options, answer } = choices(rng, NAMES[fin], dis);
    const words = qs.map((q) => `${q > 0 ? "right" : "left"} ${Math.abs(q) * 45}°`);
    return {
      prompt: (
        <>
          {who} faces {NAMES[h0].toLowerCase()}. Then {who} turns {words.join(", then ")}. Which way does {who} face now?
        </>
      ),
      options,
      answer,
      solution: (
        <p>
          Count in 45° steps from {SHORT[h0]} = {h0}. Right adds, left subtracts: {qs.map((q) => (q > 0 ? `+${q}` : `−${Math.abs(q)}`)).join(" ")} = {total >= 0 ? "+" : "−"}{Math.abs(total)}. {h0} {total >= 0 ? "+" : "−"} {Math.abs(total)} = {h0 + total}, and {h0 + total} mod 8 = {fin}. That is {NAMES[fin].toLowerCase()}.
        </p>
      ),
      shortcut: "N=0, NE=1, E=2 ... NW=7. Right is +, left is −, wrap at 8.",
    };
  }

  // shadow
  const morning = ri(rng, 0, 1) === 0;
  const sides = ["right", "left", "front", "back"] as const;
  const side = pick(rng, sides);
  const s = morning ? 6 : 2;
  const off = side === "right" ? -2 : side === "left" ? 2 : side === "front" ? 0 : 4;
  const fin = mod8(s + off);
  const others = [0, 2, 4, 6].filter((i) => i !== fin);
  const opp = mod8(fin + 4);
  const dis = [opp, ...others.filter((i) => i !== opp)].map((i) => NAMES[i]);
  const { options, answer } = choices(rng, NAMES[fin], dis);
  return {
    prompt: (
      <>
        At {morning ? "8 AM" : "5 PM"}, the shadow of {who} falls on {who}&apos;s {side}. Which direction is {who} facing?
      </>
    ),
    options,
    answer,
    solution: (
      <p>
        {morning ? "In the morning the sun is in the east, so shadows fall to the west." : "In the evening the sun is in the west, so shadows fall to the east."} The shadow points {NAMES[s].toLowerCase()}. {side === "right" ? "Shadow on the right: the person faces 90° anticlockwise from the shadow." : side === "left" ? "Shadow on the left: the person faces 90° clockwise from the shadow." : side === "front" ? "Shadow in front: the person faces the same way as the shadow." : "Shadow behind: the person faces the opposite way to the shadow."} Answer: {NAMES[fin].toLowerCase()}.
      </p>
    ),
    shortcut: "Morning shadow = West. Evening shadow = East. Then turn from there.",
  };
}

export function DirectionDrill() {
  return <PracticeDrill generate={genDirection} title="Direction sense drill" caption="Distance, direction, turns and shadows. Sketch a path on paper first." />;
}
