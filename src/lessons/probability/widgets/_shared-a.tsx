// Helpers shared by the part-A probability lessons (counting, conditional probability, random
// variables, Bayes, discrete distributions). No hooks and no "use client", so the components
// render inside server and client components alike.

import { C, textOn } from "@/components/viz/colors";

// ---------- exact integer combinatorics (exact below 2^53) ----------

export function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/** n! / (n - k)!: ordered selections without replacement. */
export function perm(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r *= n - i;
  return r;
}

/** Binomial coefficient C(n, k), computed exactly with the multiplicative formula. */
export function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const m = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= m; i++) r = (r * (n - m + i)) / i;
  return Math.round(r);
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

/** "3/36" -> "1/12". */
export function reduced(num: number, den: number): string {
  if (den === 0) return "undefined";
  if (num === 0) return "0";
  const g = gcd(num, den);
  return den / g === 1 ? String(num / g) : `${num / g}/${den / g}`;
}

/** 1234567 -> "1,234,567" (deterministic on server and client). */
export function fmtInt(n: number): string {
  const s = String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return n < 0 ? `−${s}` : s;
}

/** Subscript digits for labels like x₁. */
export function sub(n: number): string {
  return String(n)
    .split("")
    .map((d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)] ?? d)
    .join("");
}

// ---------- colored balls ----------

export const BALL_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet, C.red] as const;
export const BALL_NAMES = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;

/** A lettered, colored ball (HTML). Letters keep identity readable without color. */
export function Ball({ i, size = 18, className = "" }: { i: number; size?: number; className?: string }) {
  const bg = BALL_COLORS[i % BALL_COLORS.length];
  return (
    <span
      title={`Ball ${BALL_NAMES[i % BALL_NAMES.length]}`}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold leading-none shadow-[inset_0_-2px_0_rgba(0,0,0,0.15)] ${className}`}
      style={{ width: size, height: size, background: bg, color: textOn(bg), fontSize: Math.max(8, size * 0.52) }}
    >
      {BALL_NAMES[i % BALL_NAMES.length]}
    </span>
  );
}

// ---------- dice ----------

const PIPS: Record<number, [number, number][]> = {
  1: [[0.5, 0.5]],
  2: [
    [0.28, 0.28],
    [0.72, 0.72],
  ],
  3: [
    [0.27, 0.27],
    [0.5, 0.5],
    [0.73, 0.73],
  ],
  4: [
    [0.28, 0.28],
    [0.72, 0.28],
    [0.28, 0.72],
    [0.72, 0.72],
  ],
  5: [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.5, 0.5],
    [0.27, 0.73],
    [0.73, 0.73],
  ],
  6: [
    [0.28, 0.24],
    [0.28, 0.5],
    [0.28, 0.76],
    [0.72, 0.24],
    [0.72, 0.5],
    [0.72, 0.76],
  ],
};

/** A die face as a standalone SVG. */
export function DieFace({
  value,
  size = 28,
  bg = "#ffffff",
  pip = C.ink,
  ring = C.faint,
  className = "",
}: {
  value: number;
  size?: number;
  bg?: string;
  pip?: string;
  ring?: string;
  className?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 1 1" role="img" aria-label={`die showing ${value}`} className={className}>
      <rect x={0.04} y={0.04} width={0.92} height={0.92} rx={0.18} fill={bg} stroke={ring} strokeWidth={0.06} />
      {(PIPS[value] ?? []).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={0.085} fill={pip} />
      ))}
    </svg>
  );
}

// ---------- small HTML bar used for probability meters ----------

/** A horizontal 0..1 meter with a colored fill (animated width). */
export function Meter({ value, color = C.blue, className = "" }: { value: number; color?: string; className?: string }) {
  const w = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className={`h-2.5 overflow-hidden rounded-full bg-zinc-200 ${className}`}>
      <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${w}%`, background: color }} />
    </div>
  );
}
