// Chart colors. Categorical slots are a validated colorblind-safe order: assign them in
// order (series 1 = blue, 2 = orange, 3 = aqua, ...), never cycle, never reuse for status.
// For scatter-style charts where every pair is compared, use at most the first three.

export const C = {
  blue: "#257de0",
  orange: "#f47230",
  aqua: "#00b894",
  yellow: "#f2a600",
  magenta: "#ee7fac",
  green: "#008a17",
  violet: "#6a4ce2",
  red: "#ec4647",
  // UI accent (matches the site's indigo).
  indigo: "#4f46e5",
  // Text and structure inks.
  ink: "#18181b",
  text: "#3f3f46",
  muted: "#71717a",
  faint: "#a1a1aa",
  axis: "#a1a1aa",
  grid: "#ececf0",
  surface: "#ffffff",
  panel: "#f8f8fa",
} as const;

export const SERIES = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet, C.red] as const;

/** Sequential blue ramp, light -> dark (for heatmaps and magnitudes). */
export const SEQ_BLUE = [
  "#eef5fe",
  "#cce3fd",
  "#b6d5f8",
  "#9dc8f7",
  "#84b9f3",
  "#6aabf1",
  "#519ced",
  "#338ced",
  "#257de0",
  "#2370cd",
  "#1b64be",
  "#1757ac",
  "#0f4a96",
  "#0e3d7e",
] as const;

function hexToRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}

/** Interpolate between two hex colors. */
export function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}

/** Sequential color for t in [0, 1] (0 = lightest). */
export function seq(t: number): string {
  const x = Math.max(0, Math.min(1, t)) * (SEQ_BLUE.length - 1);
  const i = Math.floor(x);
  if (i >= SEQ_BLUE.length - 1) return SEQ_BLUE[SEQ_BLUE.length - 1];
  return mix(SEQ_BLUE[i], SEQ_BLUE[i + 1], x - i);
}

const DIV_NEG = "#c93a3b";
const DIV_MID = "#efefef";
const DIV_POS = "#1b64be";

/** Diverging color for t in [-1, 1]: red (negative) -> gray (0) -> blue (positive). */
export function diverging(t: number): string {
  const x = Math.max(-1, Math.min(1, t));
  return x < 0 ? mix(DIV_MID, DIV_NEG, -x) : mix(DIV_MID, DIV_POS, x);
}

/** Best readable text color (dark or white) on a given background hex. */
export function textOn(bg: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(bg)) return C.ink;
  const [r, g, b] = hexToRgb(bg);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.6 ? C.ink : "#ffffff";
}
