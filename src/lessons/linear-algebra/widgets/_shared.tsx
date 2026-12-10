"use client";

// Drawing helpers and hooks shared by the linear-algebra widgets.

import { useState } from "react";
import { Label, Polyline, Seg, type Scale } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { useAnimationFrame } from "@/components/viz/stepper";
import { C, mix } from "@/components/viz/colors";
import { lerpMat2, mulVec, type Mat2, type Vec2 } from "@/lib/linalg";
import { mapPts, smooth } from "./_math";

/** Basis-vector colors: î and ĵ (and the matching matrix columns). */
export const I_COLOR = C.blue;
export const J_COLOR = C.orange;
export const SHAPE_COLOR = C.aqua;

/** Tinted background for column j of a 2-column matrix display. */
export const colTint = (j: number) => ({ bg: mix(j === 0 ? I_COLOR : J_COLOR, "#ffffff", 0.82), color: C.ink });

/** An asymmetric letter F (so rotations and reflections are obvious). */
export const F_SHAPE: Vec2[] = [
  [0, 0],
  [0, 1.5],
  [1, 1.5],
  [1, 1.2],
  [0.3, 1.2],
  [0.3, 0.9],
  [0.8, 0.9],
  [0.8, 0.6],
  [0.3, 0.6],
  [0.3, 0],
];

/** Grid lines x = k and y = k carried through M (straight lines stay straight under a linear map). */
export function GridLines({
  s,
  M,
  n = 10,
  color = C.blue,
  opacity = 0.32,
  width = 1,
  axisColor,
}: {
  s: Scale;
  M: Mat2;
  n?: number;
  color?: string;
  opacity?: number;
  width?: number;
  axisColor?: string;
}) {
  const lines = [];
  for (let k = -n; k <= n; k++) {
    const isAxis = k === 0;
    const a1 = mulVec(M, [k, -n]);
    const a2 = mulVec(M, [k, n]);
    const b1 = mulVec(M, [-n, k]);
    const b2 = mulVec(M, [n, k]);
    const col = isAxis && axisColor ? axisColor : color;
    const op = isAxis ? Math.min(1, opacity * 2.2) : opacity;
    const w = isAxis ? width * 1.6 : width;
    lines.push(<Seg key={`v${k}`} s={s} x1={a1[0]} y1={a1[1]} x2={a2[0]} y2={a2[1]} color={col} opacity={op} width={w} />);
    lines.push(<Seg key={`h${k}`} s={s} x1={b1[0]} y1={b1[1]} x2={b2[0]} y2={b2[1]} color={col} opacity={op} width={w} />);
  }
  return <g>{lines}</g>;
}

/** A closed polygon carried through M. */
export function Shape({
  s,
  M,
  pts = F_SHAPE,
  color = SHAPE_COLOR,
  fillOpacity = 0.35,
  width = 2,
  dash,
  opacity = 1,
}: {
  s: Scale;
  M: Mat2;
  pts?: readonly Vec2[];
  color?: string;
  fillOpacity?: number;
  width?: number;
  dash?: string;
  opacity?: number;
}) {
  return <Polyline s={s} points={mapPts(M, pts)} closed fill={color} fillOpacity={fillOpacity} color={color} width={width} dash={dash} opacity={opacity} />;
}

/** Right-angle marker at `at`, with legs along directions d1 and d2 (any length; normalized here). */
export function RightAngle({ s, at, d1, d2, size = 0.25, color = C.ink }: { s: Scale; at: Vec2; d1: Vec2; d2: Vec2; size?: number; color?: string }) {
  const n1 = Math.hypot(d1[0], d1[1]);
  const n2 = Math.hypot(d2[0], d2[1]);
  if (n1 < 1e-9 || n2 < 1e-9) return null;
  const a: Vec2 = [at[0] + (d1[0] / n1) * size, at[1] + (d1[1] / n1) * size];
  const b: Vec2 = [a[0] + (d2[0] / n2) * size, a[1] + (d2[1] / n2) * size];
  const c: Vec2 = [at[0] + (d2[0] / n2) * size, at[1] + (d2[1] / n2) * size];
  return <Polyline s={s} points={[a, b, c]} color={color} width={1.4} />;
}

/** Arc at the origin between the directions of a and b (the smaller angle), with an optional label. */
export function AngleArc({
  s,
  a,
  b,
  r = 0.7,
  color = C.ink,
  label,
  center = [0, 0],
}: {
  s: Scale;
  a: Vec2;
  b: Vec2;
  r?: number;
  color?: string;
  label?: string;
  center?: Vec2;
}) {
  if (Math.hypot(a[0], a[1]) < 1e-9 || Math.hypot(b[0], b[1]) < 1e-9) return null;
  const t1 = Math.atan2(a[1], a[0]);
  let d = Math.atan2(b[1], b[0]) - t1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  const pts: Vec2[] = Array.from({ length: 33 }, (_, k) => {
    const t = t1 + (d * k) / 32;
    return [center[0] + r * Math.cos(t), center[1] + r * Math.sin(t)];
  });
  const mid = t1 + d / 2;
  return (
    <g>
      <Polyline s={s} points={pts} color={color} width={1.6} />
      {label && (
        <Label s={s} x={center[0] + (r + 0.38) * Math.cos(mid)} y={center[1] + (r + 0.38) * Math.sin(mid)} dy={4} anchor="middle" color={color} size={12} weight={600}>
          {label}
        </Label>
      )}
    </g>
  );
}

/** Two big polygons shading the half-planes x·n > 0 and x·n < 0. */
export function HalfPlanes({ s, n, pos, neg, opacity = 1 }: { s: Scale; n: Vec2; pos: string; neg: string; opacity?: number }) {
  const len = Math.hypot(n[0], n[1]);
  if (len < 1e-9) return null;
  const u: Vec2 = [n[0] / len, n[1] / len];
  const p: Vec2 = [-u[1], u[0]];
  const L = 200;
  const poly = (sgn: number): Vec2[] => [
    [p[0] * L, p[1] * L],
    [p[0] * L + sgn * u[0] * L, p[1] * L + sgn * u[1] * L],
    [-p[0] * L + sgn * u[0] * L, -p[1] * L + sgn * u[1] * L],
    [-p[0] * L, -p[1] * L],
  ];
  return (
    <g opacity={opacity}>
      <Polyline s={s} points={poly(1)} closed fill={pos} fillOpacity={1} color="none" width={0} />
      <Polyline s={s} points={poly(-1)} closed fill={neg} fillOpacity={1} color="none" width={0} />
    </g>
  );
}

/** A full line through the origin along direction d (clipped by the plot). */
export function SpanLine({ s, d, color = C.faint, width = 1.5, dash = "6 5", offset = [0, 0] }: { s: Scale; d: Vec2; color?: string; width?: number; dash?: string; offset?: Vec2 }) {
  const len = Math.hypot(d[0], d[1]);
  if (len < 1e-9) return null;
  const L = 200 / len;
  return <Seg s={s} x1={offset[0] - d[0] * L} y1={offset[1] - d[1] * L} x2={offset[0] + d[0] * L} y2={offset[1] + d[1] * L} color={color} width={width} dash={dash} />;
}

/** Draggable tips for the two columns of M (where î and ĵ land). */
export function BasisHandles({
  s,
  M,
  onChange,
  snap = 0.1,
  range = 3.6,
}: {
  s: Scale;
  M: Mat2;
  onChange: (m: Mat2) => void;
  snap?: number;
  range?: number;
}) {
  return (
    <>
      <DragPoint
        s={s}
        x={M[0][0]}
        y={M[1][0]}
        snap={snap}
        step={snap}
        xRange={[-range, range]}
        yRange={[-range, range]}
        color={I_COLOR}
        label="Tip of î (first column)"
        onChange={(x, y) => onChange([
          [x, M[0][1]],
          [y, M[1][1]],
        ])}
      />
      <DragPoint
        s={s}
        x={M[0][1]}
        y={M[1][1]}
        snap={snap}
        step={snap}
        xRange={[-range, range]}
        yRange={[-range, range]}
        color={J_COLOR}
        label="Tip of ĵ (second column)"
        onChange={(x, y) => onChange([
          [M[0][0], x],
          [M[1][0], y],
        ])}
      />
    </>
  );
}

/**
 * A matrix that morphs smoothly to new targets. `shown` is what to draw this frame.
 */
export function useMorph(initial: Mat2, duration = 0.9) {
  const [target, setTarget] = useState<Mat2>(initial);
  const [anim, setAnim] = useState<{ from: Mat2; t: number } | null>(null);
  useAnimationFrame(anim !== null, (dt) => {
    setAnim((a) => {
      if (!a) return null;
      const t = a.t + dt / duration;
      return t >= 1 ? null : { from: a.from, t };
    });
  });
  const shown: Mat2 = anim ? lerpMat2(anim.from, target, smooth(anim.t)) : target;
  return {
    target,
    shown,
    animating: anim !== null,
    /** Jump without animation (e.g. while dragging). */
    set: (m: Mat2) => {
      setAnim(null);
      setTarget(m);
    },
    /** Animate from `from` (default: what is on screen now) to m. */
    animateTo: (m: Mat2, from?: Mat2) => {
      setAnim({ from: from ?? shown, t: 0 });
      setTarget(m);
    },
  };
}

/**
 * A playhead t in [0, stages] that glides toward a goal stage. Use floor/frac of t to build
 * multi-stage animations (e.g. apply B, then A).
 */
export function usePlayhead(stages: number, secondsPerStage = 1) {
  const [t, setT] = useState(0);
  const [goal, setGoal] = useState<number | null>(null);
  useAnimationFrame(goal !== null, (dt) => {
    if (goal === null) return;
    const step = dt / secondsPerStage;
    const nt = t < goal ? Math.min(goal, t + step) : Math.max(goal, t - step);
    setT(nt);
    if (nt === goal) setGoal(null);
  });
  return {
    t,
    playing: goal !== null,
    playTo: (g: number) => setGoal(Math.max(0, Math.min(stages, g))),
    jump: (g: number) => {
      setGoal(null);
      setT(Math.max(0, Math.min(stages, g)));
    },
    stop: () => setGoal(null),
  };
}

/** Matrix entries as a nested array for MatrixView. */
export const m2rows = (M: Mat2) => [
  [M[0][0], M[0][1]],
  [M[1][0], M[1][1]],
];
