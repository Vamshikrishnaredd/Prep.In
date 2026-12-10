// Helpers shared by the calculus widgets: numeric derivatives, grid sampling, marching-squares
// contour lines and banded heat maps. Heavy geometry is built once (memoize it in the widget) in
// DATA coordinates and drawn through <DataLayer>, which maps data -> pixels with one SVG transform,
// so dragging a point never rebuilds thousands of path segments.
//
// No hooks here: import these from client widgets only.

import type { ReactNode } from "react";
import { Arrow, makeScale, type Scale } from "@/components/viz/plot";

export type Fn1 = (x: number) => number;
export type Fn2 = (x: number, y: number) => number;
export type Pt = [number, number];
export type M2 = [[number, number], [number, number]];

// ---------- numeric calculus ----------

/** Central-difference first derivative. */
export function d1(f: Fn1, x: number, h = 1e-5): number {
  return (f(x + h) - f(x - h)) / (2 * h);
}

/** Central-difference second derivative. */
export function d2(f: Fn1, x: number, h = 1e-4): number {
  return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
}

/** Numerical gradient of f(x, y). */
export function grad2(f: Fn2, x: number, y: number, h = 1e-5): Pt {
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
}

/** Numerical Hessian of f(x, y). */
export function hess2(f: Fn2, x: number, y: number, h = 1e-4): M2 {
  const c = f(x, y);
  const fxx = (f(x + h, y) - 2 * c + f(x - h, y)) / (h * h);
  const fyy = (f(x, y + h) - 2 * c + f(x, y - h)) / (h * h);
  const fxy = (f(x + h, y + h) - f(x + h, y - h) - f(x - h, y + h) + f(x - h, y - h)) / (4 * h * h);
  return [
    [fxx, fxy],
    [fxy, fyy],
  ];
}

/** Integral of f over [a, b] by composite Simpson's rule (n even). */
export function simpson(f: Fn1, a: number, b: number, n = 400): number {
  const m = n % 2 ? n + 1 : n;
  const h = (b - a) / m;
  let s = f(a) + f(b);
  for (let i = 1; i < m; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}

// ---------- plot geometry ----------

/**
 * The domains a <Plot equal> would actually show for these ranges and size (it widens one axis to
 * keep units square). Sample grids on these so heat maps fill the whole plot.
 */
export function equalDomains(x: Pt, y: Pt, width: number, height: number, labels = true): { x: Pt; y: Pt } {
  const m = { top: 14, right: 16, bottom: labels ? 46 : 30, left: labels ? 58 : 42 };
  const s = makeScale(x, y, width, height, m, true);
  return { x: s.xDomain, y: s.yDomain };
}

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

/** Group drawn in data coordinates. Use vectorEffect="non-scaling-stroke" on stroked children. */
export function DataLayer({ s, children, opacity }: { s: Scale; children: ReactNode; opacity?: number }) {
  return (
    <g transform={`matrix(${s.kx} 0 0 ${-s.ky} ${s.x(0)} ${s.y(0)})`} opacity={opacity}>
      {children}
    </g>
  );
}

/** Pixel-space path of many small circles (one SVG element for hundreds of dots). */
export function dotsPath(s: Scale, pts: readonly (readonly [number, number])[], r = 2.5): string {
  let d = "";
  for (const [x, y] of pts) {
    const cx = s.x(x);
    const cy = s.y(y);
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) continue;
    d += `M${(cx - r).toFixed(1)},${cy.toFixed(1)}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`;
  }
  return d;
}

// ---------- grids, contours, heat ----------

export type Grid = {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  nx: number;
  ny: number;
  /** Node values, row-major by y: v[j * (nx + 1) + i] = f(x_i, y_j). */
  v: Float64Array;
  min: number;
  max: number;
};

/** Sample f on an (nx + 1) x (ny + 1) node grid. */
export function sampleGrid(f: Fn2, xr: Pt, yr: Pt, nx: number, ny: number): Grid {
  const v = new Float64Array((nx + 1) * (ny + 1));
  let min = Infinity;
  let max = -Infinity;
  for (let j = 0; j <= ny; j++) {
    const y = yr[0] + ((yr[1] - yr[0]) * j) / ny;
    for (let i = 0; i <= nx; i++) {
      const x = xr[0] + ((xr[1] - xr[0]) * i) / nx;
      const val = f(x, y);
      v[j * (nx + 1) + i] = val;
      if (Number.isFinite(val)) {
        if (val < min) min = val;
        if (val > max) max = val;
      }
    }
  }
  return { x0: xr[0], x1: xr[1], y0: yr[0], y1: yr[1], nx, ny, v, min, max };
}

/**
 * Marching squares: the level set {f = level} as path data in data coordinates.
 * Saddle cells are disambiguated with the cell-center average.
 */
export function contourPath(g: Grid, level: number): string {
  const { nx, ny, v } = g;
  const dx = (g.x1 - g.x0) / nx;
  const dy = (g.y1 - g.y0) / ny;
  const W = nx + 1;
  const parts: string[] = [];
  const t = (p: number, q: number) => {
    const den = q - p;
    return Math.abs(den) < 1e-300 ? 0.5 : (level - p) / den;
  };
  for (let j = 0; j < ny; j++) {
    const yb = g.y0 + j * dy;
    for (let i = 0; i < nx; i++) {
      const a = v[j * W + i]; // bottom-left
      const b = v[j * W + i + 1]; // bottom-right
      const c = v[(j + 1) * W + i + 1]; // top-right
      const d = v[(j + 1) * W + i]; // top-left
      if (!(Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) && Number.isFinite(d))) continue;
      const code = (a > level ? 1 : 0) | (b > level ? 2 : 0) | (c > level ? 4 : 0) | (d > level ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const xl = g.x0 + i * dx;
      const B: Pt = [xl + t(a, b) * dx, yb];
      const R: Pt = [xl + dx, yb + t(b, c) * dy];
      const T: Pt = [xl + t(d, c) * dx, yb + dy];
      const L: Pt = [xl, yb + t(a, d) * dy];
      const seg = (p: Pt, q: Pt) => parts.push(`M${r4(p[0])} ${r4(p[1])}L${r4(q[0])} ${r4(q[1])}`);
      const center = (a + b + c + d) / 4 > level;
      switch (code) {
        case 1:
        case 14:
          seg(L, B);
          break;
        case 2:
        case 13:
          seg(B, R);
          break;
        case 4:
        case 11:
          seg(R, T);
          break;
        case 8:
        case 7:
          seg(T, L);
          break;
        case 3:
        case 12:
          seg(L, R);
          break;
        case 6:
        case 9:
          seg(B, T);
          break;
        case 5:
          if (center) {
            seg(B, R);
            seg(T, L);
          } else {
            seg(L, B);
            seg(R, T);
          }
          break;
        case 10:
          if (center) {
            seg(L, B);
            seg(R, T);
          } else {
            seg(B, R);
            seg(T, L);
          }
          break;
      }
    }
  }
  return parts.join("");
}

/**
 * Banded heat map: every cell is colored by the mean of its corners, quantized into `bands`
 * buckets, one <path> per bucket. `norm` maps a value to [0, 1]; `color` maps a band center to a hex.
 */
export function heatBands(g: Grid, bands: number, norm: (v: number) => number, color: (t: number) => string): { d: string; color: string }[] {
  const { nx, ny, v } = g;
  const W = nx + 1;
  const dx = (g.x1 - g.x0) / nx;
  const dy = (g.y1 - g.y0) / ny;
  const parts: string[][] = Array.from({ length: bands }, () => []);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const m = (v[j * W + i] + v[j * W + i + 1] + v[(j + 1) * W + i] + v[(j + 1) * W + i + 1]) / 4;
      if (!Number.isFinite(m)) continue;
      const k = Math.max(0, Math.min(bands - 1, Math.floor(norm(m) * bands)));
      parts[k].push(`M${r4(g.x0 + i * dx)} ${r4(g.y0 + j * dy)}h${r4(dx)}v${r4(dy)}h${r4(-dx)}z`);
    }
  }
  return parts.map((p, k) => ({ d: p.join(""), color: color((k + 0.5) / bands) })).filter((p) => p.d);
}

export type Layers = { heat: { d: string; color: string }[]; contours: { level: number; d: string }[]; grid: Grid };

/** Heat bands + contour paths for f over the given domain. Memoize the result. */
export function buildLayers(
  f: Fn2,
  xr: Pt,
  yr: Pt,
  opts: { levels: readonly number[]; nx?: number; bands?: number; norm?: (v: number, g: Grid) => number; color?: (t: number) => string },
): Layers {
  const nx = opts.nx ?? 72;
  const ny = Math.max(8, Math.round((nx * (yr[1] - yr[0])) / (xr[1] - xr[0])));
  const g = sampleGrid(f, xr, yr, nx, ny);
  const norm = opts.norm ?? ((v: number, gg: Grid) => (v - gg.min) / (gg.max - gg.min || 1));
  const color = opts.color ?? heatColor;
  return {
    heat: heatBands(g, opts.bands ?? 16, (v) => norm(v, g), color),
    contours: opts.levels.map((level) => ({ level, d: contourPath(g, level) })),
    grid: g,
  };
}

/** Soft warm-to-cool ramp for function values (low = pale, high = deep). Light enough for arrows on top. */
export function heatColor(t: number): string {
  const stops = ["#f7fbff", "#e3eefa", "#cfe1f6", "#b7d2f1", "#9cc1ea", "#82afe2", "#6a9bd8", "#5687cc"];
  const x = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return mixHex(stops[i], stops[i + 1], x - i);
}

/** Diverging ramp for signed surfaces: warm (negative) -> near-white (0) -> cool (positive). */
export function signedHeat(t: number): string {
  // t in [0, 1], 0.5 = zero.
  const neg = ["#f6c9b4", "#fbe3d6", "#fbf4ef"];
  const pos = ["#f1f6fc", "#d6e6f8", "#b4d0f1"];
  if (t < 0.5) {
    const x = (t / 0.5) * (neg.length - 1);
    const i = Math.min(neg.length - 2, Math.floor(x));
    return mixHex(neg[i], neg[i + 1], x - i);
  }
  const x = ((t - 0.5) / 0.5) * (pos.length - 1);
  const i = Math.min(pos.length - 2, Math.floor(x));
  return mixHex(pos[i], pos[i + 1], x - i);
}

function mixHex(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p: number, sh: number) => (p >> sh) & 255;
  const m = (sh: number) => Math.round(ch(pa, sh) + (ch(pb, sh) - ch(pa, sh)) * t);
  return `#${[16, 8, 0].map((sh) => m(sh).toString(16).padStart(2, "0")).join("")}`;
}

/** Heat bands and contour lines, drawn in data coordinates. */
export function ContourLayers({
  s,
  layers,
  lineColor = "#3f3f46",
  lineOpacity = 0.38,
  lineWidth = 1,
  highlight,
}: {
  s: Scale;
  layers: Layers;
  lineColor?: string;
  lineOpacity?: number;
  lineWidth?: number;
  /** Index of a contour level to emphasize. */
  highlight?: number;
}) {
  return (
    <DataLayer s={s}>
      {layers.heat.map((h, i) => (
        <path key={`h${i}`} d={h.d} fill={h.color} shapeRendering="crispEdges" />
      ))}
      {layers.contours.map((c, i) => (
        <path
          key={`c${i}`}
          d={c.d}
          fill="none"
          stroke={lineColor}
          strokeOpacity={i === highlight ? 0.95 : lineOpacity}
          strokeWidth={i === highlight ? lineWidth * 2.2 : lineWidth}
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
        />
      ))}
    </DataLayer>
  );
}

/** Arrow of fixed on-screen length `px` pointing along data-space direction (vx, vy). Returns the tip. */
export function screenTip(s: Scale, from: Pt, v: Pt, px: number): Pt {
  const len = Math.hypot(v[0] * s.kx, v[1] * s.ky);
  if (len < 1e-12) return from;
  const t = px / len;
  return [from[0] + v[0] * t, from[1] + v[1] * t];
}

/** Unicode superscript for small integers (x², x¹⁰). */
export function sup(n: number): string {
  const map = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  return String(n)
    .split("")
    .map((ch) => (ch === "-" ? "⁻" : map[Number(ch)] ?? ch))
    .join("");
}

/** Unicode subscript for small integers. */
export function sub(n: number): string {
  const map = "₀₁₂₃₄₅₆₇₈₉";
  return String(n)
    .split("")
    .map((ch) => map[Number(ch)] ?? ch)
    .join("");
}

/** Gradient (or any vector) field as two pixel-space paths: shafts and arrowheads. */
export function quiverPaths(
  s: Scale,
  field: (x: number, y: number) => Pt,
  nx: number,
  ny: number,
  len = 16,
  sign = 1,
): { shafts: string; heads: string } {
  let shafts = "";
  let heads = "";
  const [x0, x1] = s.xDomain;
  const [y0, y1] = s.yDomain;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const x = x0 + ((i + 0.5) * (x1 - x0)) / nx;
      const y = y0 + ((j + 0.5) * (y1 - y0)) / ny;
      const [gx, gy] = field(x, y);
      const px = gx * s.kx * sign;
      const py = -gy * s.ky * sign;
      const m = Math.hypot(px, py);
      if (!(m > 1e-9)) continue;
      const ux = px / m;
      const uy = py / m;
      const cx = s.x(x) - (ux * len) / 2;
      const cy = s.y(y) - (uy * len) / 2;
      const tx = cx + ux * len;
      const ty = cy + uy * len;
      shafts += `M${cx.toFixed(1)},${cy.toFixed(1)}L${(tx - ux * 4).toFixed(1)},${(ty - uy * 4).toFixed(1)}`;
      const bx = tx - ux * 6;
      const by = ty - uy * 6;
      heads += `M${tx.toFixed(1)},${ty.toFixed(1)}L${(bx - uy * 3.2).toFixed(1)},${(by + ux * 3.2).toFixed(1)}L${(bx + uy * 3.2).toFixed(1)},${(by - ux * 3.2).toFixed(1)}Z`;
    }
  }
  return { shafts, heads };
}

/** Arrow with a white halo so it reads on top of heat maps. */
export function HaloArrow({ s, from, to, color, label, width = 3, dash }: { s: Scale; from: Pt; to: Pt; color: string; label?: string; width?: number; dash?: string }) {
  return (
    <>
      <Arrow s={s} from={from} to={to} color="#ffffff" width={width + 3} head={14} opacity={0.9} />
      <Arrow s={s} from={from} to={to} color={color} width={width} head={12} label={label} dash={dash} />
    </>
  );
}

/** Wrap an angle to (−π, π]. */
export function wrapAngle(a: number): number {
  let t = a % (2 * Math.PI);
  if (t > Math.PI) t -= 2 * Math.PI;
  if (t <= -Math.PI) t += 2 * Math.PI;
  return t;
}
