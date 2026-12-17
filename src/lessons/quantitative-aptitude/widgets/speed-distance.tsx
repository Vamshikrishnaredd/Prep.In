"use client";

import { useState } from "react";
import { Figure, Readout, Readouts, Narration } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { Dot, FnPath, Label, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { fmt } from "@/lib/format";

const r1 = (v: number) => Math.round(v * 10) / 10;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/* ------------------------------------------------------------------ */
/* 1. Trains                                                           */
/* ------------------------------------------------------------------ */

type TrainMode = "two-opp" | "two-same" | "pole" | "platform";

function Train({ x0, x1, y, color, frontRight, label }: { x0: number; x1: number; y: number; color: string; frontRight: boolean; label: string }) {
  const w = Math.max(2, x1 - x0);
  const nose = Math.min(10, w / 2);
  const noseX = frontRight ? x1 - nose : x0;
  return (
    <g>
      <rect x={x0} y={y} width={w} height={30} rx={5} fill={color} opacity={0.9} />
      <rect x={noseX} y={y} width={nose} height={30} rx={4} fill="#000" opacity={0.28} />
      <text x={(x0 + x1) / 2} y={y + 20} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff">{label}</text>
    </g>
  );
}

export function TrainsFigure() {
  const [mode, setMode] = useState<TrainMode>("two-opp");
  const [L1, setL1] = useState(200);
  const [L2, setL2] = useState(150);
  const [plat, setPlat] = useState(250);
  const [v1, setV1] = useState(72);
  const [v2, setV2] = useState(54);
  const [prog, setProg] = useState(0);
  const [playing, setPlaying] = useState(false);

  useAnimationFrame(playing && prog < 1, (dt) => setProg((p) => Math.min(1, p + dt / 7)));

  const two = mode === "two-opp" || mode === "two-same";
  const rel = mode === "two-opp" ? v1 + v2 : mode === "two-same" ? v1 - v2 : v1;
  const dist = two ? L1 + L2 : mode === "pole" ? L1 : L1 + plat;
  const valid = rel > 0;
  const a = v1 / 3.6;
  const b = v2 / 3.6;
  const T = valid ? dist / (rel / 3.6) : 10;
  const tau0 = Math.max(2, T * 0.3);

  const aAt = (t: number): [number, number] => [a * t - L1, a * t];
  const oAt = (t: number): [number, number] =>
    mode === "two-opp" ? [-b * t, -b * t + L2] : mode === "two-same" ? [b * t, b * t + L2] : mode === "pole" ? [-1.5, 1.5] : [0, plat];
  const ends = [-tau0, T + tau0];
  const all = ends.flatMap((t) => [...aAt(t), ...oAt(t)]);
  const xmin = Math.min(...all) - 10;
  const xmax = Math.max(...all) + 10;
  const W = 600;
  const PAD = 16;
  const scale = (W - 2 * PAD) / (xmax - xmin);
  const px = (m: number) => Math.round((PAD + (m - xmin) * scale) * 100) / 100;

  const tau = -tau0 + prog * (T + 2 * tau0);
  const elapsed = Math.max(0, Math.min(T, tau));
  const [aLo, aHi] = aAt(tau);
  const [oLo, oHi] = oAt(tau);
  const status = !valid ? "never" : tau < 0 ? "approaching" : tau <= T ? "crossing" : "done";
  const laneA = two ? 44 : 50;
  const laneB = 104;

  const relMs = rel / 3.6;
  return (
    <Figure
      title="Cross it: trains, poles and platforms"
      caption="Press play. The clock runs only while the crossing is going on. Change a length or a speed and the answer changes at once."
      controls={
        <div className="space-y-3">
          <Segmented
            label="What is crossed?"
            value={mode}
            onChange={(v) => { setMode(v as TrainMode); setProg(0); setPlaying(false); }}
            options={[
              { value: "two-opp", label: "Train, opposite way" },
              { value: "two-same", label: "Train, same way" },
              { value: "pole", label: "Pole" },
              { value: "platform", label: "Platform" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider label="Train A length" value={L1} onChange={setL1} min={50} max={400} step={10} format={(v) => `${v} m`} />
            <Slider label="Train A speed" value={v1} onChange={setV1} min={18} max={126} step={9} format={(v) => `${v} km/h`} />
            {two && <Slider label="Train B length" value={L2} onChange={setL2} min={50} max={400} step={10} format={(v) => `${v} m`} />}
            {two && <Slider label="Train B speed" value={v2} onChange={setV2} min={18} max={126} step={9} format={(v) => `${v} km/h`} />}
            {mode === "platform" && <Slider label="Platform length" value={plat} onChange={setPlat} min={50} max={500} step={10} format={(v) => `${v} m`} />}
            <Slider label="Scrub the clock" value={prog} onChange={(v) => { setProg(v); setPlaying(false); }} min={0} max={1} step={0.005} format={(v) => `${Math.round(v * 100)}%`} />
          </ControlGrid>
          <Button
            onClick={() => {
              if (prog >= 1) { setProg(0); setPlaying(true); } else setPlaying((p) => !p);
            }}
            disabled={!valid}
          >
            {playing && prog < 1 ? "Pause" : prog >= 1 ? "Replay" : "Play"}
          </Button>
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} 160`} className="w-full" role="img" aria-label="Animated trains crossing each other, a pole or a platform">
        <rect x={0} y={0} width={W} height={160} fill="#f8fafc" rx={8} />
        <rect x={0} y={laneA + 30} width={W} height={4} fill="#94a3b8" />
        {two && <rect x={0} y={laneB + 30} width={W} height={4} fill="#94a3b8" />}
        {mode === "platform" && (
          <g>
            <rect x={px(0)} y={laneA + 36} width={Math.max(2, px(plat) - px(0))} height={18} fill="#cbd5e1" stroke="#64748b" />
            <text x={(px(0) + px(plat)) / 2} y={laneA + 49} textAnchor="middle" fontSize={11} fill="#334155">{`Platform ${plat} m`}</text>
          </g>
        )}
        {mode === "pole" && (
          <g>
            <rect x={px(0) - 2} y={laneA - 22} width={4} height={80} fill="#334155" />
            <text x={px(0) + 8} y={laneA - 10} fontSize={11} fill="#334155">pole</text>
          </g>
        )}
        <Train x0={px(aLo)} x1={px(aHi)} y={laneA} color={C.blue} frontRight label={`A ${L1} m`} />
        {two && (
          <Train
            x0={px(oLo)}
            x1={px(oHi)}
            y={laneB}
            color={C.orange}
            frontRight={mode === "two-same"}
            label={`B ${L2} m`}
          />
        )}
        <rect x={PAD} y={146} width={W - 2 * PAD} height={6} rx={3} fill="#e2e8f0" />
        <rect x={PAD} y={146} width={Math.round((W - 2 * PAD) * clamp01(valid ? elapsed / T : 0) * 100) / 100} height={6} rx={3} fill={C.green} />
      </svg>
      <Readouts cols={4}>
        <Readout label="Relative speed" value={valid ? `${rel} km/h` : "none"} sub={valid ? `${fmt(relMs, 2)} m/s (× 5/18)` : "A is not faster than B"} color={C.blue} />
        <Readout label="Distance to cover" value={`${dist} m`} sub={two ? "L1 + L2" : mode === "pole" ? "just the train" : "train + platform"} color={C.orange} />
        <Readout label="Time to cross" value={valid ? `${fmt(T, 2)} s` : "never"} sub="distance ÷ speed" color={C.green} />
        <Readout label="Clock" value={`${fmt(elapsed, 1)} s`} sub={status} />
      </Readouts>
      <Narration>
        {valid
          ? `Speed in m/s: ${v1} × 5/18 = ${fmt(a, 2)}${two ? `, and ${v2} × 5/18 = ${fmt(b, 2)}` : ""}. ${
              mode === "two-opp" ? "Opposite way: speeds ADD." : mode === "two-same" ? "Same way: speeds SUBTRACT." : ""
            } ${dist} m ÷ ${fmt(relMs, 2)} m/s = ${fmt(T, 2)} s.`
          : "Train A is slower than or as fast as train B, so A never overtakes. Raise A's speed or lower B's."}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Average speed                                                    */
/* ------------------------------------------------------------------ */

export function AverageSpeedFigure() {
  const [mode, setMode] = useState<"dist" | "time">("dist");
  const [a, setA] = useState(40);
  const [b, setB] = useState(60);

  const equalDist = mode === "dist";
  const d1 = equalDist ? 60 : a;
  const d2 = equalDist ? 60 : b;
  const t1 = equalDist ? 60 / a : 1;
  const t2 = equalDist ? 60 / b : 1;
  const total = d1 + d2;
  const T = t1 + t2;
  const avg = total / T;
  const naive = (a + b) / 2;
  const harmonic = (2 * a * b) / (a + b);

  return (
    <Figure
      title="Why average speed is not the simple mean"
      caption="Blue is the real trip. The green dashed line is one steady speed that covers the same distance in the same time. That steady speed is the average speed."
      controls={
        <div className="space-y-3">
          <Segmented
            label="The two legs have equal"
            value={mode}
            onChange={(v) => setMode(v as "dist" | "time")}
            options={[
              { value: "dist", label: "Distance (60 km each)" },
              { value: "time", label: "Time (1 hour each)" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider label="Speed on leg 1" value={a} onChange={setA} min={10} max={100} step={5} format={(v) => `${v} km/h`} />
            <Slider label="Speed on leg 2" value={b} onChange={setB} min={10} max={100} step={5} format={(v) => `${v} km/h`} />
          </ControlGrid>
        </div>
      }
    >
      <Plot x={[0, T * 1.08]} y={[0, total * 1.08]} ariaLabel="Distance against time for a two-leg trip" xLabel="time (hours)" yLabel="distance (km)" height={300}>
        {(s) => (
          <>
            <FnPath s={s} f={(t) => naive * t} from={0} to={T} color={C.red} dash="5 4" width={1.5} />
            <FnPath s={s} f={(t) => avg * t} from={0} to={T} color={C.green} dash="7 4" width={2.5} />
            <Polyline s={s} points={[[0, 0], [t1, d1], [T, total]]} color={C.blue} />
            <Dot s={s} x={t1} y={d1} color={C.blue} r={5} title="end of leg 1" />
            <Dot s={s} x={T} y={total} color={C.green} r={5} title="end of trip" />
            <VLine s={s} x={T / 2} color={C.faint} />
            <Label s={s} x={T / 2} y={total * 1.02} dx={4} anchor="start" size={11}>half the time</Label>
          </>
        )}
      </Plot>
      <Legend
        items={[
          { label: "Real trip (two legs)", color: C.blue },
          { label: "True average speed", color: C.green, dash: true },
          { label: "Simple mean (a+b)/2", color: C.red, dash: true },
        ]}
      />
      <Readouts cols={4}>
        <Readout label="Total distance" value={`${fmt(total, 0)} km`} />
        <Readout label="Total time" value={`${fmt(T, 2)} h`} />
        <Readout label="True average" value={`${fmt(avg, 2)} km/h`} color={C.green} sub="total distance ÷ total time" />
        <Readout label="Simple mean" value={`${fmt(naive, 2)} km/h`} color={C.red} sub={equalDist ? "wrong here" : "correct here"} />
      </Readouts>
      <Narration>
        {equalDist
          ? `Equal distances: the slow leg takes MORE time, so it pulls the average down. Formula 2ab/(a+b) = 2 × ${a} × ${b} ÷ ${a + b} = ${fmt(harmonic, 2)} km/h. Move both speeds to the same value and the two lines meet.`
          : `Equal times: each leg lasts 1 hour, so the speeds count equally. Average = (${a} + ${b}) ÷ 2 = ${fmt(naive, 2)} km/h. The simple mean is right only in this case.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Boats and streams                                                */
/* ------------------------------------------------------------------ */

function Arrow({ x, y, len, color }: { x: number; y: number; len: number; color: string }) {
  const dir = len >= 0 ? 1 : -1;
  const l = Math.abs(len);
  const x2 = Math.round((x + dir * l) * 100) / 100;
  const hx = Math.round((x2 - dir * 7) * 100) / 100;
  return (
    <g>
      <line x1={x} y1={y} x2={hx} y2={y} stroke={color} strokeWidth={3} />
      <polygon points={`${x2},${y} ${hx},${y - 5} ${hx},${y + 5}`} fill={color} />
    </g>
  );
}

export function BoatFigure() {
  const [u, setU] = useState(12);
  const [v, setV] = useState(3);
  const [D, setD] = useState(36);
  const [trip, setTrip] = useState<"down" | "up" | "round">("round");
  const [s, setS] = useState(0);
  const [playing, setPlaying] = useState(false);

  const down = u + v;
  const up = u - v;
  const td = D / down;
  const tu = D / up;
  const total = trip === "down" ? td : trip === "up" ? tu : td + tu;
  const rate = (td + tu) / 8;

  useAnimationFrame(playing && s < total, (dt) => setS((x) => Math.min(total, x + dt * rate)));

  let frac: number;
  let goingDown: boolean;
  if (trip === "down") { frac = (down * s) / D; goingDown = true; }
  else if (trip === "up") { frac = 1 - (up * s) / D; goingDown = false; }
  else if (s < td) { frac = (down * s) / D; goingDown = true; }
  else { frac = 1 - (up * (s - td)) / D; goingDown = false; }
  frac = clamp01(frac);
  const bx = Math.round((70 + frac * 460) * 100) / 100;
  const dir = goingDown ? 1 : -1;

  return (
    <Figure
      title="A boat on a river"
      caption="The river flows left to right. Going down, the stream helps. Going up, it fights the boat."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Trip"
            value={trip}
            onChange={(t) => { setTrip(t as "down" | "up" | "round"); setS(0); setPlaying(false); }}
            options={[
              { value: "down", label: "Downstream A→B" },
              { value: "up", label: "Upstream B→A" },
              { value: "round", label: "Round trip" },
            ]}
          />
          <ControlGrid cols={3}>
            <Slider label="Boat speed in still water (u)" value={u} onChange={(x) => { setU(x); setS(0); }} min={10} max={30} step={1} format={(x) => `${x} km/h`} />
            <Slider label="Stream speed (v)" value={v} onChange={(x) => { setV(x); setS(0); }} min={0} max={6} step={1} format={(x) => `${x} km/h`} />
            <Slider label="Distance A to B" value={D} onChange={(x) => { setD(x); setS(0); }} min={12} max={60} step={6} format={(x) => `${x} km`} />
          </ControlGrid>
          <Button onClick={() => { if (s >= total) { setS(0); setPlaying(true); } else setPlaying((p) => !p); }}>
            {playing && s < total ? "Pause" : s >= total ? "Replay" : "Play"}
          </Button>
        </div>
      }
    >
      <svg viewBox="0 0 600 190" className="w-full" role="img" aria-label="A boat travelling down and up a river">
        <rect x={0} y={0} width={600} height={190} fill="#f8fafc" rx={8} />
        <rect x={0} y={0} width={600} height={55} fill="#bbf7d0" />
        <rect x={0} y={145} width={600} height={45} fill="#bbf7d0" />
        <rect x={0} y={55} width={600} height={90} fill="#bae6fd" />
        <text x={40} y={32} fontSize={14} fontWeight={700} fill="#166534">Port A</text>
        <text x={500} y={32} fontSize={14} fontWeight={700} fill="#166534">Port B</text>
        <rect x={66} y={40} width={8} height={15} fill="#166534" />
        <rect x={526} y={40} width={8} height={15} fill="#166534" />
        {[0, 1, 2].map((i) => (
          <Arrow key={i} x={110 + i * 170} y={160 + 0} len={v * 12 + 4} color={C.aqua} />
        ))}
        <text x={20} y={182} fontSize={11} fill="#0369a1">{`stream ${v} km/h`}</text>
        <g transform={`translate(${bx} 100)`}>
          <polygon points="-26,-4 26,-4 18,14 -18,14" fill={C.orange} stroke="#9a3412" />
          <rect x={-3} y={-24} width={6} height={20} fill="#7c2d12" />
          <polygon points={`0,-24 ${dir * 18},-8 0,-8`} fill="#fff" stroke="#94a3b8" />
        </g>
        <Arrow x={bx} y={78} len={dir * (u * 3 + 8) + (goingDown ? 0 : 0)} color={C.orange} />
        <text x={bx} y={70} textAnchor="middle" fontSize={11} fill="#9a3412">{`ground speed ${goingDown ? down : up} km/h`}</text>
      </svg>
      <Readouts cols={4}>
        <Readout label="Downstream" value={`${down} km/h`} sub="u + v" color={C.blue} />
        <Readout label="Upstream" value={`${up} km/h`} sub="u − v" color={C.red} />
        <Readout label="Time down" value={`${fmt(td, 2)} h`} sub={`${D} ÷ ${down}`} />
        <Readout label="Time up" value={`${fmt(tu, 2)} h`} sub={`${D} ÷ ${up}`} />
      </Readouts>
      <Narration>
        {`Work backwards: if you only know down = ${down} and up = ${up}, then u = (${down} + ${up}) ÷ 2 = ${fmt((down + up) / 2, 1)} and v = (${down} − ${up}) ÷ 2 = ${fmt((down - up) / 2, 1)}. Clock: ${fmt(s, 2)} h of ${fmt(total, 2)} h.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Meeting point                                                    */
/* ------------------------------------------------------------------ */

export function MeetingFigure() {
  const [mode, setMode] = useState<"toward" | "chase">("toward");
  const [vA, setVA] = useState(40);
  const [vB, setVB] = useState(60);
  const [D, setD] = useState(240);
  const [tBt, setTBt] = useState(0);
  const [tBc, setTBc] = useState(2);

  const toward = mode === "toward";
  const tB = toward ? tBt : tBc;
  const setTB = toward ? setTBt : setTBc;

  let meetT = NaN;
  let meetX = NaN;
  let msg = "";
  if (toward) {
    if (D < vA * tB) msg = "A reaches B's town before B even starts. Reduce the delay.";
    else { meetT = (D + vB * tB) / (vA + vB); meetX = vA * meetT; }
  } else if (vB <= vA) msg = "B is not faster than A, so B never catches A.";
  else { meetT = (vB * tB) / (vB - vA); meetX = vA * meetT; }
  const ok = Number.isFinite(meetT);

  const H = toward ? Math.max(D / vA, tB + D / vB) * 1.05 : ok ? meetT * 1.4 : tB + 6;
  const Y = toward ? D * 1.05 : Math.max(vA * H, vB * Math.max(0, H - tB)) * 1.03;
  const lineA: [number, number][] = toward ? [[0, 0], [D / vA, D]] : [[0, 0], [H, vA * H]];
  const lineB: [number, number][] = toward ? [[0, D], [tB, D], [tB + D / vB, 0]] : [[0, 0], [tB, 0], [H, vB * (H - tB)]];

  return (
    <Figure
      title="Meeting and chasing on a distance-time graph"
      caption="Each person is a straight line. Where the lines cross, they are at the same place at the same time. Drag the orange handle to change the start time of B."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Story"
            value={mode}
            onChange={(m) => setMode(m as "toward" | "chase")}
            options={[
              { value: "toward", label: "Walk towards each other" },
              { value: "chase", label: "One chases the other" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider label="Speed of A" value={vA} onChange={setVA} min={20} max={80} step={5} format={(x) => `${x} km/h`} />
            <Slider label="Speed of B" value={vB} onChange={setVB} min={20} max={80} step={5} format={(x) => `${x} km/h`} />
            {toward && <Slider label="Distance between towns" value={D} onChange={setD} min={120} max={480} step={20} format={(x) => `${x} km`} />}
            <Slider label="B starts later by" value={tB} onChange={setTB} min={0} max={4} step={0.25} format={(x) => `${x} h`} />
          </ControlGrid>
        </div>
      }
    >
      <Plot x={[0, H]} y={[0, Y]} ariaLabel="Distance against time for two travellers" xLabel="time since A started (hours)" yLabel="distance from town A (km)" height={300}>
        {(s) => (
          <>
            <Polyline s={s} points={lineA} color={C.blue} />
            <Polyline s={s} points={lineB} color={C.orange} />
            {ok && <Dot s={s} x={meetT} y={meetX} r={6} color={C.green} title="they meet" />}
            {ok && <VLine s={s} x={meetT} color={C.faint} />}
            <DragPoint s={s} label="B starts" x={tB} y={toward ? D : 0} lock="x" xRange={[0, 4]} step={0.25} color={C.orange} onChange={(x) => setTB(x)} />
          </>
        )}
      </Plot>
      <Legend items={[{ label: "A", color: C.blue }, { label: "B", color: C.orange }, { label: "Meeting point", color: C.green, shape: "dot" }]} />
      <Readouts cols={4}>
        <Readout label="Closing speed" value={toward ? `${vA + vB} km/h` : vB > vA ? `${vB - vA} km/h` : "none"} sub={toward ? "speeds add" : "speeds subtract"} color={C.blue} />
        <Readout label="Meet after" value={ok ? `${fmt(meetT, 2)} h` : "never"} sub="since A started" color={C.green} />
        <Readout label="From town A" value={ok ? `${fmt(meetX, 1)} km` : "-"} color={C.blue} />
        <Readout label={toward ? "From town B" : "B has ridden"} value={ok ? `${fmt(toward ? D - meetX : meetX, 1)} km` : "-"} color={C.orange} />
      </Readouts>
      <Narration>
        {msg
          ? msg
          : toward
            ? `At the moment B starts, A has covered ${fmt(vA * tB, 1)} km, so the gap is ${fmt(D - vA * tB, 1)} km. Gap ÷ closing speed = ${fmt((D - vA * tB) / (vA + vB), 2)} h after B starts. Total ${fmt(meetT, 2)} h.`
            : `Head start of A = ${vA} × ${tB} = ${fmt(vA * tB, 1)} km. B gains ${vB - vA} km every hour, so B needs ${fmt((vA * tB) / (vB - vA), 2)} h after starting to catch A.`}
      </Narration>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Practice drill                                                   */
/* ------------------------------------------------------------------ */

function gcd(a: number, b: number): number { return b === 0 ? a : gcd(b, a % b); }
function lcm(a: number, b: number): number { return (a / gcd(a, b)) * b; }

function genSpeed(rng: Rng): DrillQuestion {
  const kind = ri(rng, 0, 6);

  if (kind === 0) {
    const v = pick(rng, [36, 54, 72, 90, 108]);
    const s = (v * 5) / 18;
    const t = ri(rng, 4, 18);
    const L = s * t;
    const c = choices(rng, t, [r1(L / (v * 3.6)), r1(L / v), t + ri(rng, 1, 3)]);
    return {
      prompt: <>A train {L} m long runs at {v} km/h. In how many seconds does it cross a pole?</>,
      options: c.options,
      answer: c.answer,
      solution: <>{v} km/h = {v} × 5/18 = {s} m/s. To pass a pole the train covers its own length: {L} ÷ {s} = {t} s.</>,
      shortcut: <>Convert with × 5/18 first. Pole: distance = length of train only.</>,
    };
  }

  if (kind === 1) {
    const s = pick(rng, [10, 15, 20, 25]);
    const L = 50 * ri(rng, 2, 6);
    let t = ri(rng, 15, 40);
    while (s * t - L < 50) t++;
    const total = s * t;
    const P = total - L;
    const c = choices(rng, P, [total, total + L, P + 50]);
    return {
      prompt: <>A train {L} m long runs at {s * 3.6} km/h and crosses a platform in {t} seconds. Find the platform length in metres.</>,
      options: c.options,
      answer: c.answer,
      solution: <>Speed = {s * 3.6} × 5/18 = {s} m/s. Distance in {t} s = {s} × {t} = {total} m. This is train + platform, so platform = {total} − {L} = {P} m.</>,
      shortcut: <>Crossing a platform: distance = train + platform. Do not forget to subtract the train.</>,
    };
  }

  if (kind === 2) {
    const S = 18 * ri(rng, 3, 8);
    const ms = (S * 5) / 18;
    const t = ri(rng, 4, 12);
    const total = ms * t;
    const L1 = 5 * ri(rng, Math.ceil(total / 20), Math.floor(total / 8));
    const L2 = total - L1;
    const k = pick(rng, [3, 6, 9]);
    const v1 = S / 2 - k;
    const v2 = S / 2 + k;
    const c = choices(rng, t, [r1(total / (((v2 - v1) * 5) / 18)), r1(total / S), r1(L1 / ms)]);
    return {
      prompt: <>Two trains, {L1} m and {L2} m long, run on parallel tracks in opposite directions at {v1} km/h and {v2} km/h. In how many seconds do they cross each other?</>,
      options: c.options,
      answer: c.answer,
      solution: <>Opposite way: speeds add. {v1} + {v2} = {S} km/h = {ms} m/s. Distance = {L1} + {L2} = {total} m. Time = {total} ÷ {ms} = {t} s.</>,
      shortcut: <>Opposite: add speeds. Same way: subtract. Distance is always the sum of the two lengths.</>,
    };
  }

  if (kind === 3) {
    const R = 18 * ri(rng, 1, 4);
    const rs = (R * 5) / 18;
    const t = ri(rng, 8, 30);
    const total = rs * t;
    const L1 = 5 * ri(rng, Math.ceil(total / 20), Math.floor(total / 8));
    const L2 = total - L1;
    const v2 = pick(rng, [36, 54, 72]);
    const v1 = v2 + R;
    const c = choices(rng, t, [r1(total / (((v1 + v2) * 5) / 18)), r1(total / R), t + 2]);
    return {
      prompt: <>A train {L1} m long at {v1} km/h overtakes another train {L2} m long going the same way at {v2} km/h. How many seconds does the overtaking take?</>,
      options: c.options,
      answer: c.answer,
      solution: <>Same way: speeds subtract. {v1} − {v2} = {R} km/h = {rs} m/s. Distance = {L1} + {L2} = {total} m. Time = {total} ÷ {rs} = {t} s.</>,
      shortcut: <>Relative speed in km/h, then × 5/18 once.</>,
    };
  }

  if (kind === 4) {
    const [p, q, avg] = pick(rng, [[40, 60, 48], [30, 60, 40], [20, 30, 24], [60, 90, 72], [40, 120, 60], [50, 75, 60], [30, 45, 36], [45, 90, 60], [20, 60, 30], [36, 60, 45], [60, 120, 80], [24, 40, 30]]);
    const c = choices(rng, avg, [(p + q) / 2, avg + 3, avg - 3]);
    return {
      prompt: <>A bus goes from town X to town Y at {p} km/h and comes back by the same road at {q} km/h. What is the average speed for the whole trip (km/h)?</>,
      options: c.options,
      answer: c.answer,
      solution: <>Equal distances, so use 2ab/(a+b) = 2 × {p} × {q} ÷ {p + q} = {avg} km/h. Not ({p} + {q}) ÷ 2 = {(p + q) / 2}.</>,
      shortcut: <>Same distance each way: 2ab/(a+b). Same time each leg: simple mean.</>,
    };
  }

  if (kind === 5) {
    const w = pick(rng, [4, 6, 8, 10]);
    const v = ri(rng, 1, 4);
    const d = w + 2 * v;
    const D = lcm(w, d) * ri(rng, 1, 2);
    const tu = D / w;
    const td = D / d;
    const c = choices(rng, td, [tu, r1(D / (w + v)), tu - 1]);
    return {
      prompt: <>A boat takes {tu} hours to go {D} km upstream. The stream runs at {v} km/h. How many hours will it take to go {D} km downstream?</>,
      options: c.options,
      answer: c.answer,
      solution: <>Upstream speed = {D} ÷ {tu} = {w} km/h = u − {v}, so u = {w + v}. Downstream speed = {w + v} + {v} = {d} km/h. Time = {D} ÷ {d} = {td} h.</>,
      shortcut: <>Downstream speed = upstream speed + 2 × stream.</>,
    };
  }

  // meeting
  const a = 5 * ri(rng, 4, 10);
  const b = a + 5 * ri(rng, 1, 4);
  const t = ri(rng, 2, 8);
  if (ri(rng, 0, 1) === 0) {
    const D = (a + b) * t;
    const c = choices(rng, t, [r1(D / b), r1(D / (b - a)), t + 1]);
    return {
      prompt: <>Towns P and Q are {D} km apart. Two cars leave P and Q at the same time towards each other at {a} km/h and {b} km/h. After how many hours do they meet?</>,
      options: c.options,
      answer: c.answer,
      solution: <>They close the gap at {a} + {b} = {a + b} km/h. Time = {D} ÷ {a + b} = {t} h.</>,
      shortcut: <>Towards each other: time = distance ÷ (sum of speeds).</>,
    };
  }
  const h = ri(rng, 1, 3);
  const D = a * h + (a + b) * t;
  const c = choices(rng, t, [r1(D / (a + b)), t + h, t + 2]);
  return {
    prompt: <>Towns P and Q are {D} km apart. A car leaves P at {a} km/h. {h} hour{h > 1 ? "s" : ""} later a car leaves Q towards P at {b} km/h. How many hours after the second car starts do they meet?</>,
    options: c.options,
    answer: c.answer,
    solution: <>In {h} h the first car covers {a * h} km. Gap left = {D} − {a * h} = {D - a * h} km. Closing speed = {a + b} km/h. Time = {D - a * h} ÷ {a + b} = {t} h after the second car starts.</>,
    shortcut: <>Remove the head start from the distance first, then divide by the sum of speeds.</>,
  };
}

export function SpeedDrill() {
  return <PracticeDrill generate={genSpeed} title="Speed, distance and time: 10 quick questions" />;
}

