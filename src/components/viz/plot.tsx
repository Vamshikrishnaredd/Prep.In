// SVG plotting primitives. Everything except <Plot> is hook-free, so marks and helpers work inside
// server and client components alike. <Plot> itself must be rendered from a client component: it
// redraws at phone proportions on small screens (see phoneSize). Pattern:
//
//   <Plot x={[-3, 3]} y={[0, 1]} ariaLabel="Normal density">
//     {(s) => <FnPath s={s} f={(x) => normalPdf(x)} />}
//   </Plot>
//
// Everything drawn in the render function is clipped to the plot area. Use `overlay` for
// things that may stick out (labels near edges). Always position things through the scale `s`
// (s.x, s.left, s.width…), never with fixed pixel numbers: the size changes on phones.

import type { MouseEvent as ReactMouseEvent, ReactNode, SVGProps } from "react";
import { C } from "./colors";
import { usePhone } from "./use-phone";

export type Margin = { top: number; right: number; bottom: number; left: number };

export type Scale = {
  /** data -> SVG pixels */
  x: (v: number) => number;
  y: (v: number) => number;
  /** SVG pixels -> data */
  ix: (px: number) => number;
  iy: (py: number) => number;
  xDomain: [number, number];
  yDomain: [number, number];
  /** Plot-area bounds in SVG pixels. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Full SVG size. */
  width: number;
  height: number;
  /** Pixels per data unit along x and y. */
  kx: number;
  ky: number;
};

export function makeScale(
  xDomain: [number, number],
  yDomain: [number, number],
  width: number,
  height: number,
  m: Margin,
  equal = false,
): Scale {
  let [x0, x1] = xDomain;
  let [y0, y1] = yDomain;
  const pw = width - m.left - m.right;
  const ph = height - m.top - m.bottom;
  if (equal) {
    // Same pixels-per-unit on both axes; grow whichever domain is too small.
    const k = Math.min(pw / (x1 - x0), ph / (y1 - y0));
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const hw = pw / k / 2;
    const hh = ph / k / 2;
    [x0, x1] = [cx - hw, cx + hw];
    [y0, y1] = [cy - hh, cy + hh];
  }
  const kx = pw / (x1 - x0);
  const ky = ph / (y1 - y0);
  return {
    // Rounded to 0.001 px so server and browser render identical attributes (no hydration mismatch).
    x: (v) => Math.round((m.left + (v - x0) * kx) * 1000) / 1000,
    y: (v) => Math.round((m.top + (y1 - v) * ky) * 1000) / 1000,
    ix: (px) => x0 + (px - m.left) / kx,
    iy: (py) => y1 - (py - m.top) / ky,
    xDomain: [x0, x1],
    yDomain: [y0, y1],
    left: m.left,
    right: width - m.right,
    top: m.top,
    bottom: height - m.bottom,
    width,
    height,
    kx,
    ky,
  };
}

function niceStep(range: number, count: number): number {
  const raw = range / Math.max(1, count);
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  const nice = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
  return nice * p;
}

/** Round-number ticks covering [lo, hi]. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!(hi > lo)) return [lo];
  const step = niceStep(hi - lo, count);
  const out: number[] = [];
  const start = Math.ceil(lo / step - 1e-9) * step;
  for (let v = start; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
  return out;
}

export function defaultTickFormat(v: number): string {
  if (v === 0) return "0";
  const a = Math.abs(v);
  let s: string;
  if (a >= 10000) s = `${+(v / 1000).toFixed(1)}k`;
  else if (a >= 100) s = String(Math.round(v));
  else s = String(+v.toFixed(3));
  return s.replace("-", "−");
}

/** Convert a pointer position to data coordinates. Call from event handlers only. */
export function clientToData(svg: SVGSVGElement, clientX: number, clientY: number, s: Scale): [number, number] {
  const ctm = svg.getScreenCTM();
  if (!ctm) return [NaN, NaN];
  const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  return [s.ix(p.x), s.iy(p.y)];
}

/** Data coordinates of a pointer event fired on (or inside) a <Plot>. */
export function eventToData(e: ReactMouseEvent<Element>, s: Scale): [number, number] {
  const el = e.currentTarget as Element;
  const svg = (el.closest("svg[data-plot]") ?? el) as SVGSVGElement;
  return clientToData(svg, e.clientX, e.clientY, s);
}

/** Chart width on phones, close to the real width of a figure there, so text keeps its size. */
export const PHONE_W = 340;

/**
 * Size of a chart on phones. Shrinking a 560-unit chart into a phone would shrink its text to 6px, so
 * the chart is laid out again at PHONE_W instead. The plot area keeps its shape when units are equal;
 * otherwise it may get relatively taller, so curves stay readable.
 */
export function phoneSize(width: number, height: number, m: Margin, equal: boolean): [number, number] {
  if (width <= PHONE_W) return [width, height];
  const pw = width - m.left - m.right;
  const ph = height - m.top - m.bottom;
  const scaled = (ph * (PHONE_W - m.left - m.right)) / pw;
  const h = equal ? scaled : Math.min(ph, Math.max(scaled, 200));
  return [PHONE_W, Math.round((h + m.top + m.bottom) * 1000) / 1000];
}

/** Every k-th label, with the smallest k that keeps neighbours from touching (labels are about 6.2 units a character). */
function thin(ticks: number[], pos: (v: number) => number, format: (v: number) => string): Set<number> {
  for (let k = 1; k < ticks.length; k++) {
    const kept = ticks.filter((_, i) => i % k === 0);
    const clear = kept.every((v, i) => {
      if (!i) return true;
      const u = kept[i - 1];
      return Math.abs(pos(v) - pos(u)) >= ((format(v).length + format(u).length) / 2) * 6.2 + 4;
    });
    if (clear) return new Set(kept);
  }
  return new Set(ticks.slice(0, 1));
}

export type PlotProps = {
  x: [number, number];
  y: [number, number];
  /** SVG coordinate size on wide screens. The SVG scales to its container width, keeping this aspect ratio. */
  width?: number;
  height?: number;
  /** Height on phones. Give it when the chart stacks several rows that must not get closer together. */
  phoneHeight?: number;
  margin?: Partial<Margin>;
  /** Tick values, or an approximate count. Pass [] to hide. */
  xTicks?: number[] | number;
  yTicks?: number[] | number;
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  xLabel?: string;
  yLabel?: string;
  grid?: boolean;
  /** "frame": axes on the bottom/left edges (charts). "origin": axes cross at (0, 0) (math plots). */
  axes?: "frame" | "origin" | "none";
  /** Equal units on both axes (circles look like circles). */
  equal?: boolean;
  /** Clip children to the plot area (default true). */
  clip?: boolean;
  ariaLabel: string;
  children?: (s: Scale) => ReactNode;
  /** Drawn on top, unclipped. */
  overlay?: (s: Scale) => ReactNode;
  className?: string;
  /** Extra props for the <svg>, e.g. pointer handlers. */
  svgProps?: Omit<SVGProps<SVGSVGElement>, "viewBox" | "children">;
};

export function Plot({
  x,
  y,
  width: fullWidth = 560,
  height: fullHeight = 340,
  phoneHeight,
  margin,
  xTicks = 6,
  yTicks = 5,
  formatX = defaultTickFormat,
  formatY = defaultTickFormat,
  xLabel,
  yLabel,
  grid = true,
  axes = "frame",
  equal = false,
  clip = true,
  ariaLabel,
  children,
  overlay,
  className = "",
  svgProps,
}: PlotProps) {
  const frame = axes === "frame";
  const m: Margin = {
    top: 14,
    right: 16,
    bottom: frame ? (xLabel ? 46 : 30) : 14,
    left: frame ? (yLabel ? 58 : 42) : 14,
    ...margin,
  };
  const phone = usePhone();
  const small = phoneSize(fullWidth, fullHeight, m, equal);
  if (phoneHeight) small[1] = phoneHeight;
  const [width, height] = phone ? small : [fullWidth, fullHeight];
  const s = makeScale(x, y, width, height, m, equal);
  const [x0, x1] = s.xDomain;
  const [y0, y1] = s.yDomain;
  const xt = (Array.isArray(xTicks) ? xTicks : niceTicks(x0, x1, xTicks)).filter((v) => v >= x0 - 1e-9 && v <= x1 + 1e-9);
  const yt = (Array.isArray(yTicks) ? yTicks : niceTicks(y0, y1, yTicks)).filter((v) => v >= y0 - 1e-9 && v <= y1 + 1e-9);
  const xLabels = phone ? thin(xt, s.x, formatX) : new Set(xt);
  const pw = s.right - s.left;
  const ph = s.bottom - s.top;

  // Origin axes sit at 0 when 0 is visible, otherwise on the nearest edge.
  const ox = axes === "origin" ? s.x(Math.min(Math.max(0, x0), x1)) : s.left;
  const oy = axes === "origin" ? s.y(Math.min(Math.max(0, y0), y1)) : s.bottom;

  return (
    <svg
      data-plot=""
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={ariaLabel}
      className={`pi-plot block h-auto w-full select-none ${className}`}
      // --phone reserves the phone-sized box in the prerendered page, so nothing jumps when it hydrates.
      style={{ fontVariantNumeric: "tabular-nums", ["--phone" as string]: `${small[0]} / ${small[1]}` }}
      {...svgProps}
    >
      {grid && (
        <g stroke={C.grid} strokeWidth={1}>
          {xt.map((v) => (
            <line key={`gx${v}`} x1={s.x(v)} x2={s.x(v)} y1={s.top} y2={s.bottom} />
          ))}
          {yt.map((v) => (
            <line key={`gy${v}`} x1={s.left} x2={s.right} y1={s.y(v)} y2={s.y(v)} />
          ))}
        </g>
      )}

      {axes !== "none" && (
        <g fontSize={11} fill={C.muted}>
          <line x1={s.left} x2={s.right} y1={oy} y2={oy} stroke={C.axis} strokeWidth={1.25} />
          <line x1={ox} x2={ox} y1={s.top} y2={s.bottom} stroke={C.axis} strokeWidth={1.25} />
          {xt.map((v) =>
            !xLabels.has(v) || (axes === "origin" && Math.abs(v) < 1e-12) ? null : (
              <text key={`tx${v}`} x={s.x(v)} y={oy + (frame ? 18 : 15)} textAnchor="middle">
                {formatX(v)}
              </text>
            ),
          )}
          {yt.map((v) =>
            axes === "origin" && Math.abs(v) < 1e-12 ? null : (
              <text key={`ty${v}`} x={ox - 7} y={s.y(v) + 3.5} textAnchor="end">
                {formatY(v)}
              </text>
            ),
          )}
          {xLabel &&
            (frame ? (
              <text x={s.left + pw / 2} y={height - 8} textAnchor="middle" fill={C.text} fontSize={12} fontWeight={500}>
                {xLabel}
              </text>
            ) : (
              <text x={s.right - 2} y={oy - 7} textAnchor="end" fill={C.text} fontSize={12} fontWeight={500}>
                {xLabel}
              </text>
            ))}
          {yLabel &&
            (frame ? (
              <text
                transform={`translate(14 ${s.top + ph / 2}) rotate(-90)`}
                textAnchor="middle"
                fill={C.text}
                fontSize={12}
                fontWeight={500}
              >
                {yLabel}
              </text>
            ) : (
              <text x={ox + 7} y={s.top + 11} fill={C.text} fontSize={12} fontWeight={500}>
                {yLabel}
              </text>
            ))}
        </g>
      )}

      {clip ? (
        <svg x={s.left} y={s.top} width={pw} height={ph} viewBox={`${s.left} ${s.top} ${pw} ${ph}`} overflow="hidden">
          {children?.(s)}
        </svg>
      ) : (
        children?.(s)
      )}
      {overlay?.(s)}
    </svg>
  );
}

// ---------- marks ----------

type WithScale = { s: Scale };
type Stroke = { color?: string; width?: number; dash?: string; opacity?: number };

/** SVG path data for y = f(x). Breaks the line where f is not finite or jumps far off-screen. */
export function fnPathD(s: Scale, f: (x: number) => number, from?: number, to?: number, samples = 320): string {
  const a = from ?? s.xDomain[0];
  const b = to ?? s.xDomain[1];
  const [y0, y1] = s.yDomain;
  const span = y1 - y0;
  let d = "";
  let pen = false;
  for (let i = 0; i <= samples; i++) {
    const xv = a + ((b - a) * i) / samples;
    const yv = f(xv);
    if (!Number.isFinite(yv) || yv > y1 + 20 * span || yv < y0 - 20 * span) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"}${s.x(xv).toFixed(2)},${s.y(yv).toFixed(2)}`;
    pen = true;
  }
  return d;
}

/** SVG path data through data-space points. */
export function pointsPathD(s: Scale, pts: readonly (readonly [number, number])[], closed = false): string {
  if (!pts.length) return "";
  return pts.map((p, i) => `${i ? "L" : "M"}${s.x(p[0]).toFixed(2)},${s.y(p[1]).toFixed(2)}`).join("") + (closed ? "Z" : "");
}

export function FnPath({
  s,
  f,
  from,
  to,
  samples,
  color = C.blue,
  width = 2.25,
  dash,
  opacity = 1,
}: WithScale & Stroke & { f: (x: number) => number; from?: number; to?: number; samples?: number }) {
  return (
    <path
      d={fnPathD(s, f, from, to, samples)}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeOpacity={opacity}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

/** Parametric curve (x(t), y(t)) for t in [t0, t1]. */
export function ParamPath({
  s,
  fx,
  fy,
  t = [0, 2 * Math.PI],
  samples = 240,
  color = C.blue,
  width = 2,
  dash,
  opacity = 1,
  fill = "none",
  fillOpacity = 0.12,
}: WithScale &
  Stroke & {
    fx: (t: number) => number;
    fy: (t: number) => number;
    t?: [number, number];
    samples?: number;
    fill?: string;
    fillOpacity?: number;
  }) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const tv = t[0] + ((t[1] - t[0]) * i) / samples;
    pts.push([fx(tv), fy(tv)]);
  }
  return (
    <path
      d={pointsPathD(s, pts)}
      fill={fill}
      fillOpacity={fillOpacity}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeOpacity={opacity}
      strokeLinejoin="round"
    />
  );
}

export function Polyline({
  s,
  points,
  color = C.blue,
  width = 2,
  dash,
  opacity = 1,
  fill,
  fillOpacity = 0.15,
  closed = false,
}: WithScale & Stroke & { points: readonly (readonly [number, number])[]; fill?: string; fillOpacity?: number; closed?: boolean }) {
  return (
    <path
      d={pointsPathD(s, points, closed)}
      fill={fill ?? "none"}
      fillOpacity={fillOpacity}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeOpacity={opacity}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

export function Seg({
  s,
  x1,
  y1,
  x2,
  y2,
  color = C.muted,
  width = 1.5,
  dash,
  opacity = 1,
}: WithScale & Stroke & { x1: number; y1: number; x2: number; y2: number }) {
  return (
    <line
      x1={s.x(x1)}
      y1={s.y(y1)}
      x2={s.x(x2)}
      y2={s.y(y2)}
      stroke={color}
      strokeWidth={width}
      strokeDasharray={dash}
      strokeOpacity={opacity}
      strokeLinecap="round"
    />
  );
}

export function HLine({ s, y, color = C.muted, width = 1.25, dash = "4 4", opacity = 1 }: WithScale & Stroke & { y: number }) {
  return <Seg s={s} x1={s.xDomain[0]} x2={s.xDomain[1]} y1={y} y2={y} color={color} width={width} dash={dash} opacity={opacity} />;
}

export function VLine({ s, x, color = C.muted, width = 1.25, dash = "4 4", opacity = 1 }: WithScale & Stroke & { x: number }) {
  return <Seg s={s} x1={x} x2={x} y1={s.yDomain[0]} y2={s.yDomain[1]} color={color} width={width} dash={dash} opacity={opacity} />;
}

export function Dot({
  s,
  x,
  y,
  r = 5,
  color = C.blue,
  stroke = "#ffffff",
  strokeWidth = 1.5,
  opacity = 1,
  title,
}: WithScale & { x: number; y: number; r?: number; color?: string; stroke?: string; strokeWidth?: number; opacity?: number; title?: string }) {
  return (
    <circle cx={s.x(x)} cy={s.y(y)} r={r} fill={color} fillOpacity={opacity} stroke={stroke} strokeWidth={strokeWidth}>
      {title && <title>{title}</title>}
    </circle>
  );
}

/** A vector arrow from `from` to `to` (data coordinates), with an optional label at the tip. */
export function Arrow({
  s,
  from = [0, 0],
  to,
  color = C.blue,
  width = 2.75,
  head = 11,
  dash,
  opacity = 1,
  label,
  labelOffset = [8, -8],
}: WithScale &
  Stroke & {
    from?: readonly [number, number];
    to: readonly [number, number];
    head?: number;
    label?: string;
    labelOffset?: [number, number];
  }) {
  const ax = s.x(from[0]);
  const ay = s.y(from[1]);
  const bx = s.x(to[0]);
  const by = s.y(to[1]);
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 0.5) return <circle cx={ax} cy={ay} r={3} fill={color} />;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const h = Math.min(head, len * 0.6);
  const baseX = bx - ux * h;
  const baseY = by - uy * h;
  const w = h * 0.52;
  return (
    <g opacity={opacity}>
      <line x1={ax} y1={ay} x2={baseX + ux * 0.5} y2={baseY + uy * 0.5} stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
      <path d={`M${bx},${by}L${baseX - uy * w},${baseY + ux * w}L${baseX + uy * w},${baseY - ux * w}Z`} fill={color} />
      {label && (
        <text
          x={bx + labelOffset[0]}
          y={by + labelOffset[1]}
          fill={color}
          fontSize={15}
          fontWeight={700}
          fontStyle="italic"
          fontFamily="KaTeX_Math, Georgia, 'Times New Roman', serif"
          paintOrder="stroke"
          stroke="#ffffff"
          strokeWidth={4}
          strokeLinejoin="round"
        >
          {label}
        </text>
      )}
    </g>
  );
}

/** Shaded area between f(x) and a baseline over [from, to]. */
export function Area({
  s,
  f,
  from,
  to,
  base = 0,
  color = C.blue,
  opacity = 0.2,
  samples = 200,
}: WithScale & { f: (x: number) => number; from?: number; to?: number; base?: number | ((x: number) => number); color?: string; opacity?: number; samples?: number }) {
  const a = Math.max(from ?? s.xDomain[0], s.xDomain[0] - (s.xDomain[1] - s.xDomain[0]));
  const b = Math.min(to ?? s.xDomain[1], s.xDomain[1] + (s.xDomain[1] - s.xDomain[0]));
  if (!(b > a)) return null;
  const g = typeof base === "function" ? base : () => base;
  const top: [number, number][] = [];
  const bot: [number, number][] = [];
  for (let i = 0; i <= samples; i++) {
    const xv = a + ((b - a) * i) / samples;
    const yv = f(xv);
    top.push([xv, Number.isFinite(yv) ? yv : g(xv)]);
    bot.push([xv, g(xv)]);
  }
  return <path d={pointsPathD(s, [...top, ...bot.reverse()], true)} fill={color} fillOpacity={opacity} stroke="none" />;
}

/** Axis-aligned rectangle in data coordinates. */
export function Rect({
  s,
  x0,
  y0,
  x1,
  y1,
  fill = C.blue,
  opacity = 0.15,
  stroke,
  strokeWidth = 1,
  rx = 0,
}: WithScale & { x0: number; y0: number; x1: number; y1: number; fill?: string; opacity?: number; stroke?: string; strokeWidth?: number; rx?: number }) {
  const px = Math.min(s.x(x0), s.x(x1));
  const py = Math.min(s.y(y0), s.y(y1));
  return (
    <rect
      x={px}
      y={py}
      width={Math.abs(s.x(x1) - s.x(x0))}
      height={Math.abs(s.y(y1) - s.y(y0))}
      fill={fill}
      fillOpacity={opacity}
      stroke={stroke}
      strokeWidth={stroke ? strokeWidth : undefined}
      rx={rx}
    />
  );
}

export type BarDatum = { x0: number; x1: number; y: number; color?: string; opacity?: number; title?: string };

/** Bars anchored at a baseline (histograms, pmfs). Top corners rounded, 1-2px gaps between bars. */
export function Bars({
  s,
  data,
  color = C.blue,
  opacity = 1,
  gap = 2,
  base = 0,
}: WithScale & { data: readonly BarDatum[]; color?: string; opacity?: number; gap?: number; base?: number }) {
  return (
    <g>
      {data.map((d, i) => {
        const xa = s.x(d.x0) + gap / 2;
        const xb = s.x(d.x1) - gap / 2;
        const w = Math.max(0.5, xb - xa);
        const yb = s.y(base);
        const yt = s.y(d.y);
        const h = yb - yt;
        if (Math.abs(h) < 0.25) return null;
        const up = h > 0;
        const r = Math.min(3, w / 2, Math.abs(h));
        const top = up ? yt : yb;
        const bottom = up ? yb : yt;
        const dPath = up
          ? `M${xa},${bottom}V${top + r}Q${xa},${top} ${xa + r},${top}H${xb - r}Q${xb},${top} ${xb},${top + r}V${bottom}Z`
          : `M${xa},${top}V${bottom - r}Q${xa},${bottom} ${xa + r},${bottom}H${xb - r}Q${xb},${bottom} ${xb},${bottom - r}V${top}Z`;
        return (
          <path key={i} d={dPath} fill={d.color ?? color} fillOpacity={d.opacity ?? opacity}>
            {d.title && <title>{d.title}</title>}
          </path>
        );
      })}
    </g>
  );
}

/** Text placed at a data coordinate, with a white halo so it stays readable over lines. */
export function Label({
  s,
  x,
  y,
  children,
  dx = 0,
  dy = 0,
  anchor = "start",
  color = C.text,
  size = 12,
  weight = 500,
  italic = false,
  halo = true,
}: WithScale & {
  x: number;
  y: number;
  children: ReactNode;
  dx?: number;
  dy?: number;
  anchor?: "start" | "middle" | "end";
  color?: string;
  size?: number;
  weight?: number;
  italic?: boolean;
  halo?: boolean;
}) {
  return (
    <text
      x={s.x(x) + dx}
      y={s.y(y) + dy}
      textAnchor={anchor}
      fill={color}
      fontSize={size}
      fontWeight={weight}
      fontStyle={italic ? "italic" : undefined}
      paintOrder={halo ? "stroke" : undefined}
      stroke={halo ? "#ffffff" : undefined}
      strokeWidth={halo ? 4 : undefined}
      strokeLinejoin="round"
    >
      {children}
    </text>
  );
}

/** HTML legend row. Use for 2+ series; pass dash for dashed series so identity isn't color alone. */
export function Legend({ items, className = "" }: { items: { label: ReactNode; color: string; dash?: boolean; shape?: "line" | "dot" | "box" }[]; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-600 ${className}`}>
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {it.shape === "dot" ? (
            <span className="size-2.5 rounded-full" style={{ background: it.color }} />
          ) : it.shape === "box" ? (
            <span className="size-3 rounded-[3px]" style={{ background: it.color }} />
          ) : (
            <svg width="20" height="8" aria-hidden>
              <line x1="1" y1="4" x2="19" y2="4" stroke={it.color} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={it.dash ? "4 3" : undefined} />
            </svg>
          )}
          {it.label}
        </span>
      ))}
    </div>
  );
}
