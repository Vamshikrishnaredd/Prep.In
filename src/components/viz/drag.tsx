"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { C } from "./colors";
import { eventToData, type Scale } from "./plot";

type DragPointProps = {
  s: Scale;
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
  color?: string;
  r?: number;
  /** Accessible name, e.g. "Point A". Arrow keys move the point when focused. */
  label: string;
  /** Keyboard nudge size in data units. */
  step?: number;
  /** Clamp range (defaults to the plot's domain). */
  xRange?: [number, number];
  yRange?: [number, number];
  /** Round to a multiple of this value. */
  snap?: number;
  /** Lock one axis. */
  lock?: "x" | "y";
};

/**
 * Ref for anything inside an SVG that is dragged by touch. Browsers ignore `touch-action` on SVG children,
 * so without this the first few pixels of a drag turn into page scrolling and the drag is cancelled.
 */
export function noTouchScroll(el: Element | null) {
  if (!el) return;
  const stop = (e: Event) => e.preventDefault();
  el.addEventListener("touchstart", stop, { passive: false });
  return () => el.removeEventListener("touchstart", stop);
}

/**
 * A draggable handle inside a <Plot>. Works with mouse, touch and keyboard.
 * Render it inside the Plot's children (or overlay) and keep the position in state.
 */
export function DragPoint({
  s,
  x,
  y,
  onChange,
  color = C.blue,
  r = 7,
  label,
  step = 0.1,
  xRange,
  yRange,
  snap,
  lock,
}: DragPointProps) {
  const [active, setActive] = useState(false);
  const [focused, setFocused] = useState(false);
  const xr = xRange ?? s.xDomain;
  const yr = yRange ?? s.yDomain;

  function emit(nx: number, ny: number) {
    if (snap) {
      nx = Math.round(nx / snap) * snap;
      ny = Math.round(ny / snap) * snap;
    }
    nx = Math.min(xr[1], Math.max(xr[0], nx));
    ny = Math.min(yr[1], Math.max(yr[0], ny));
    onChange(lock === "x" ? x : nx, lock === "y" ? y : ny);
  }

  function onPointerDown(e: PointerEvent<SVGGElement>) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
  }

  function onPointerMove(e: PointerEvent<SVGGElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const [nx, ny] = eventToData(e, s);
    if (Number.isFinite(nx) && Number.isFinite(ny)) emit(nx, ny);
  }

  function onPointerUp(e: PointerEvent<SVGGElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setActive(false);
  }

  function onKeyDown(e: KeyboardEvent<SVGGElement>) {
    const k = e.shiftKey ? step * 5 : step;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-k, 0],
      ArrowRight: [k, 0],
      ArrowUp: [0, k],
      ArrowDown: [0, -k],
    };
    const mv = moves[e.key];
    if (!mv) return;
    e.preventDefault();
    emit(x + mv[0], y + mv[1]);
  }

  const cx = s.x(x);
  const cy = s.y(y);
  return (
    <g
      ref={noTouchScroll}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuetext={`${label}: x ${x.toFixed(2)}, y ${y.toFixed(2)}`}
      aria-valuenow={lock === "y" ? x : y}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{ cursor: active ? "grabbing" : "grab", touchAction: "none", outline: "none" }}
    >
      <circle cx={cx} cy={cy} r={r + 12} fill="transparent" />
      <circle cx={cx} cy={cy} r={r + 6} fill={color} fillOpacity={active || focused ? 0.22 : 0.12} />
      {focused && <circle cx={cx} cy={cy} r={r + 9} fill="none" stroke={C.indigo} strokeWidth={2} />}
      <circle cx={cx} cy={cy} r={r} fill={color} stroke="#ffffff" strokeWidth={2.5} />
    </g>
  );
}
