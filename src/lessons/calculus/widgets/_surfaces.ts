// 2D test surfaces with analytic gradients, shared by the multivariable calculus widgets.

import type { Fn2, Pt } from "./_shared";

export type Surface = {
  label: string;
  formula: string;
  f: Fn2;
  grad: (x: number, y: number) => Pt;
  x: Pt;
  y: Pt;
  levels: number[];
  /** Typical gradient size, used to scale drawn arrows. */
  gscale: number;
  /** Values have both signs: use a diverging heat map centered on 0. */
  signed?: boolean;
};

const gauss = (x: number, y: number, a: number, b: number, s: number, A: number) => A * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / s);

export const SURFACES = {
  hills: {
    label: "Two hills",
    formula: "2e^(−((x−1)²+(y−0.5)²)/1.2) + 1.4e^(−((x+1.3)²+(y+0.8)²)/0.8)",
    f: (x: number, y: number) => gauss(x, y, 1, 0.5, 1.2, 2) + gauss(x, y, -1.3, -0.8, 0.8, 1.4),
    grad: (x: number, y: number): Pt => {
      const g1 = gauss(x, y, 1, 0.5, 1.2, 2);
      const g2 = gauss(x, y, -1.3, -0.8, 0.8, 1.4);
      return [(-2 * (x - 1) * g1) / 1.2 + (-2 * (x + 1.3) * g2) / 0.8, (-2 * (y - 0.5) * g1) / 1.2 + (-2 * (y + 0.8) * g2) / 0.8];
    },
    x: [-3, 3] as Pt,
    y: [-2.6, 2.6] as Pt,
    levels: [0.15, 0.4, 0.7, 1.0, 1.3, 1.6, 1.9],
    gscale: 1.4,
  },
  bowl: {
    label: "Tilted bowl",
    formula: "0.6x² + 0.5xy + 1.2y²",
    f: (x: number, y: number) => 0.6 * x * x + 0.5 * x * y + 1.2 * y * y,
    grad: (x: number, y: number): Pt => [1.2 * x + 0.5 * y, 0.5 * x + 2.4 * y],
    x: [-3, 3] as Pt,
    y: [-2.6, 2.6] as Pt,
    levels: [0.25, 0.75, 1.5, 2.5, 3.75, 5.25, 7, 9, 12, 15],
    gscale: 4,
  },
  saddle: {
    label: "Saddle",
    formula: "0.5(x² − y²)",
    f: (x: number, y: number) => 0.5 * (x * x - y * y),
    grad: (x: number, y: number): Pt => [x, -y],
    x: [-3, 3] as Pt,
    y: [-2.6, 2.6] as Pt,
    levels: [-3, -2, -1, -0.4, 0, 0.4, 1, 2, 3, 4],
    gscale: 2,
    signed: true,
  },
  ripple: {
    label: "Ripples",
    formula: "sin x · cos y",
    f: (x: number, y: number) => Math.sin(x) * Math.cos(y),
    grad: (x: number, y: number): Pt => [Math.cos(x) * Math.cos(y), -Math.sin(x) * Math.sin(y)],
    x: [-3.3, 3.3] as Pt,
    y: [-2.9, 2.9] as Pt,
    levels: [-0.85, -0.6, -0.35, -0.1, 0.1, 0.35, 0.6, 0.85],
    gscale: 0.8,
    signed: true,
  },
  banana: {
    label: "Banana valley",
    formula: "(1 − x)² + 4(y − x²)²",
    f: (x: number, y: number) => (1 - x) ** 2 + 4 * (y - x * x) ** 2,
    grad: (x: number, y: number): Pt => [-2 * (1 - x) - 16 * x * (y - x * x), 8 * (y - x * x)],
    x: [-2, 2] as Pt,
    y: [-1.2, 3] as Pt,
    levels: [0.1, 0.4, 1, 2, 4, 8, 16, 32],
    gscale: 6,
  },
} satisfies Record<string, Surface>;

export type SurfaceKey = keyof typeof SURFACES;
export const SURFACE_KEYS = Object.keys(SURFACES) as SurfaceKey[];

/** Normalization for heat maps: signed surfaces center 0 at t = 0.5, others use a sqrt ramp. */
export function surfaceNorm(S: Surface) {
  return (v: number, g: { min: number; max: number }) => {
    if (S.signed) {
      const m = Math.max(Math.abs(g.min), Math.abs(g.max)) || 1;
      return 0.5 + v / (2 * m);
    }
    const t = (v - g.min) / (g.max - g.min || 1);
    return Math.sqrt(Math.max(0, t));
  };
}
