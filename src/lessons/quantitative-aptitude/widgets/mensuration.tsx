"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { C } from "@/components/viz/colors";
import { ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { PracticeDrill, choices, ri } from "@/components/viz/drill";
import { Figure, Readout, Readouts } from "@/components/viz/figure";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const PI = 22 / 7;
const rd = (v: number) => Math.round(v * 1000) / 1000;

function num(x: number): string {
  const [ip, fp] = Math.abs(x).toFixed(2).split(".");
  const grouped = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = fp.replace(/0+$/, "");
  const neg = x < 0 && Number(ip + "." + fp) !== 0;
  return (neg ? "-" : "") + grouped + (frac ? "." + frac : "");
}

function T({
  x,
  y,
  children,
  anchor = "middle",
  size = 12,
  color,
}: {
  x: number;
  y: number;
  children: string;
  anchor?: "start" | "middle" | "end";
  size?: number;
  color?: string;
}) {
  return (
    <text x={rd(x)} y={rd(y)} fontSize={size} textAnchor={anchor} fill={color ?? C.muted}>
      {children}
    </text>
  );
}

function Lines({ rows }: { rows: [string, string][] }) {
  return (
    <div className="mt-3 space-y-1 text-sm">
      {rows.map(([k, v]) => (
        <div key={k}>
          <span className="font-semibold">{k}: </span>
          <span className="opacity-80">{v}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. 2D shapes                                                        */
/* ------------------------------------------------------------------ */

type ShapeKey = "rect" | "tri" | "circle" | "trap" | "rhombus";

const SHAPE_OPTIONS: { value: ShapeKey; label: string }[] = [
  { value: "rect", label: "Rectangle" },
  { value: "tri", label: "Triangle" },
  { value: "circle", label: "Circle" },
  { value: "trap", label: "Trapezium" },
  { value: "rhombus", label: "Rhombus" },
];

const SHAPE_CFG: Record<ShapeKey, { label: string; min: number; max: number }[]> = {
  rect: [
    { label: "Length", min: 2, max: 20 },
    { label: "Breadth", min: 2, max: 20 },
  ],
  tri: [
    { label: "Base", min: 2, max: 20 },
    { label: "Height", min: 2, max: 20 },
  ],
  circle: [{ label: "Radius", min: 1, max: 21 }],
  trap: [
    { label: "Top side a", min: 2, max: 20 },
    { label: "Bottom side b", min: 2, max: 20 },
    { label: "Height h", min: 2, max: 20 },
  ],
  rhombus: [
    { label: "Diagonal d1", min: 4, max: 20 },
    { label: "Diagonal d2", min: 4, max: 20 },
  ],
};

const SHAPE_INIT: Record<ShapeKey, number[]> = {
  rect: [12, 8, 0],
  tri: [12, 8, 0],
  circle: [7, 0, 0],
  trap: [6, 14, 8],
  rhombus: [16, 12, 0],
};

interface ShapeInfo {
  area: number;
  perim: number;
  perimName: string;
  areaF: string;
  perimF: string;
  areaW: string;
  perimW: string;
}

function shapeInfo(k: ShapeKey, p: number[]): ShapeInfo {
  const [p1, p2, p3] = p;
  switch (k) {
    case "rect": {
      const area = p1 * p2;
      const perim = 2 * (p1 + p2);
      return {
        area,
        perim,
        perimName: "Perimeter",
        areaF: "length × breadth",
        perimF: "2 × (length + breadth)",
        areaW: `${p1} × ${p2} = ${num(area)}`,
        perimW: `2 × (${p1} + ${p2}) = ${num(perim)}`,
      };
    }
    case "tri": {
      const area = (p1 * p2) / 2;
      const side = Math.sqrt((p1 / 2) ** 2 + p2 ** 2);
      const perim = p1 + 2 * side;
      return {
        area,
        perim,
        perimName: "Perimeter",
        areaF: "½ × base × height",
        perimF: "base + 2 × equal side (isosceles)",
        areaW: `½ × ${p1} × ${p2} = ${num(area)}`,
        perimW: `${p1} + 2 × ${num(side)} = ${num(perim)}`,
      };
    }
    case "circle": {
      const area = PI * p1 * p1;
      const perim = 2 * PI * p1;
      return {
        area,
        perim,
        perimName: "Circumference",
        areaF: "π × r × r  (π = 22/7)",
        perimF: "2 × π × r",
        areaW: `22/7 × ${p1} × ${p1} = ${num(area)}`,
        perimW: `2 × 22/7 × ${p1} = ${num(perim)}`,
      };
    }
    case "trap": {
      const area = ((p1 + p2) * p3) / 2;
      const leg = Math.sqrt(((p2 - p1) / 2) ** 2 + p3 ** 2);
      const perim = p1 + p2 + 2 * leg;
      return {
        area,
        perim,
        perimName: "Perimeter",
        areaF: "½ × (a + b) × h",
        perimF: "a + b + 2 × slant side (isosceles)",
        areaW: `½ × (${p1} + ${p2}) × ${p3} = ${num(area)}`,
        perimW: `${p1} + ${p2} + 2 × ${num(leg)} = ${num(perim)}`,
      };
    }
    default: {
      const area = (p1 * p2) / 2;
      const side = Math.sqrt((p1 / 2) ** 2 + (p2 / 2) ** 2);
      const perim = 4 * side;
      return {
        area,
        perim,
        perimName: "Perimeter",
        areaF: "½ × d1 × d2",
        perimF: "4 × side, side = √((d1/2)² + (d2/2)²)",
        areaW: `½ × ${p1} × ${p2} = ${num(area)}`,
        perimW: `4 × ${num(side)} = ${num(perim)}`,
      };
    }
  }
}

function ShapeSvg({ shape, p }: { shape: ShapeKey; p: number[] }) {
  const [p1, p2, p3] = p;
  const S = 8;
  const cx = 280;
  const cy = 105;
  const st = { fill: C.blue, fillOpacity: 0.3, stroke: C.blue, strokeWidth: 2 };
  let body: ReactNode = null;
  if (shape === "rect") {
    const w = p1 * S;
    const h = p2 * S;
    body = (
      <>
        <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} {...st} />
        <T x={cx} y={cy + h / 2 + 17}>{`length = ${p1}`}</T>
        <T x={cx + w / 2 + 8} y={cy + 4} anchor="start">{`breadth = ${p2}`}</T>
      </>
    );
  } else if (shape === "tri") {
    const w = p1 * S;
    const h = p2 * S;
    const yb = cy + h / 2;
    const yt = cy - h / 2;
    body = (
      <>
        <polygon points={`${cx - w / 2},${yb} ${cx + w / 2},${yb} ${cx},${yt}`} {...st} />
        <line x1={cx} y1={yt} x2={cx} y2={yb} stroke={C.orange} strokeWidth={2} strokeDasharray="5 4" />
        <rect x={cx} y={yb - 9} width={9} height={9} fill="none" stroke={C.orange} />
        <T x={cx} y={yb + 17}>{`base = ${p1}`}</T>
        <T x={cx + 8} y={cy + 4} anchor="start" color={C.orange}>{`height = ${p2}`}</T>
      </>
    );
  } else if (shape === "circle") {
    const s = 4.5;
    const r = p1 * s;
    body = (
      <>
        <circle cx={cx} cy={cy} r={r} {...st} />
        <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke={C.orange} strokeWidth={2} />
        <circle cx={cx} cy={cy} r={3} fill={C.orange} />
        <T x={cx + r / 2} y={cy - 7} color={C.orange}>{`r = ${p1}`}</T>
      </>
    );
  } else if (shape === "trap") {
    const a = p1 * S;
    const b = p2 * S;
    const h = p3 * S;
    const yt = cy - h / 2;
    const yb = cy + h / 2;
    body = (
      <>
        <polygon
          points={`${cx - a / 2},${yt} ${cx + a / 2},${yt} ${cx + b / 2},${yb} ${cx - b / 2},${yb}`}
          {...st}
        />
        <line x1={cx} y1={yt} x2={cx} y2={yb} stroke={C.orange} strokeWidth={2} strokeDasharray="5 4" />
        <T x={cx} y={yt - 7}>{`a = ${p1}`}</T>
        <T x={cx} y={yb + 17}>{`b = ${p2}`}</T>
        <T x={cx + 8} y={cy + 4} anchor="start" color={C.orange}>{`h = ${p3}`}</T>
      </>
    );
  } else {
    const w = p1 * S;
    const h = p2 * S;
    body = (
      <>
        <polygon points={`${cx - w / 2},${cy} ${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2}`} {...st} />
        <line x1={cx - w / 2} y1={cy} x2={cx + w / 2} y2={cy} stroke={C.orange} strokeWidth={2} strokeDasharray="5 4" />
        <line x1={cx} y1={cy - h / 2} x2={cx} y2={cy + h / 2} stroke={C.orange} strokeWidth={2} strokeDasharray="5 4" />
        <T x={cx + w / 4} y={cy - 6} color={C.orange}>{`d1 = ${p1}`}</T>
        <T x={cx + 8} y={cy + h / 4} anchor="start" color={C.orange}>{`d2 = ${p2}`}</T>
      </>
    );
  }
  return (
    <div className="min-w-0">
      <svg viewBox="0 0 560 220" className="h-auto w-full" role="img" aria-label="Selected 2D shape with its dimensions">
        {body}
      </svg>
    </div>
  );
}

export function ShapesFigure() {
  const [shape, setShape] = useState<ShapeKey>("rect");
  const [vals, setVals] = useState<number[]>(SHAPE_INIT.rect);
  const info = shapeInfo(shape, vals);
  const cfg = SHAPE_CFG[shape];
  function pickShape(k: ShapeKey) {
    setShape(k);
    setVals(SHAPE_INIT[k]);
  }
  function setVal(i: number, v: number) {
    setVals((old) => old.map((o, j) => (j === i ? v : o)));
  }
  return (
    <Figure
      title="Pick a shape, drag the sizes"
      caption="Area and perimeter follow your sliders. Read the working line to see which formula was used."
      controls={
        <>
          <Segmented options={SHAPE_OPTIONS} value={shape} onChange={(v) => pickShape(v as ShapeKey)} label="Shape" />
          <ControlGrid cols={3}>
            {cfg.map((c, i) => (
              <Slider
                key={`${shape}-${c.label}`}
                label={c.label}
                value={vals[i]}
                onChange={(v) => setVal(i, v)}
                min={c.min}
                max={c.max}
                step={1}
              />
            ))}
          </ControlGrid>
        </>
      }
    >
      <ShapeSvg shape={shape} p={vals} />
      <Readouts cols={2}>
        <Readout label="Area" value={num(info.area)} color={C.blue} sub="square units" />
        <Readout label={info.perimName} value={num(info.perim)} color={C.orange} sub="units" />
      </Readouts>
      <Lines
        rows={[
          ["Area", `${info.areaF}  →  ${info.areaW}`],
          [info.perimName, `${info.perimF}  →  ${info.perimW}`],
        ]}
      />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 1b. Circle unrolled                                                 */
/* ------------------------------------------------------------------ */

export function CircleUnrollFigure() {
  const [n, setN] = useState(8);
  const [r, setR] = useState(7);
  const R = 46;
  const a = Math.PI / n;
  const sa = R * Math.sin(a);
  const ca = R * Math.cos(a);
  const c = 2 * sa;
  const half = n / 2;
  const W = (c * (n + 1)) / 2;
  const x0 = 280 - W / 2 + c / 2;
  const yb = 165;
  const yt = yb - ca;
  const sectors: { d: string; up: boolean; k: string }[] = [];
  for (let j = 0; j < half; j++) {
    const x = x0 + j * c;
    const d = `M ${rd(x)} ${rd(yb)} L ${rd(x - sa)} ${rd(yb - ca)} A ${R} ${R} 0 0 1 ${rd(x + sa)} ${rd(yb - ca)} Z`;
    sectors.push({ d, up: true, k: `u${j}` });
  }
  for (let j = 0; j < half; j++) {
    const x = x0 + c / 2 + j * c;
    const d = `M ${rd(x)} ${rd(yt)} L ${rd(x + sa)} ${rd(yt + ca)} A ${R} ${R} 0 0 1 ${rd(x - sa)} ${rd(yt + ca)} Z`;
    sectors.push({ d, up: false, k: `d${j}` });
  }
  const widthRatio = (n * Math.sin(Math.PI / n)) / Math.PI;
  const width = PI * r;
  const area = width * r;
  return (
    <Figure
      title="Unroll a circle into a rectangle"
      caption="Cut the circle into equal slices and lay them head to tail. More slices make the zigzag edges flatter, and the shape becomes a rectangle."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Number of slices" value={n} onChange={setN} min={4} max={60} step={2} />
          <Slider label="Radius r" value={r} onChange={setR} min={7} max={21} step={7} />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 560 215" className="h-auto w-full" role="img" aria-label="Circle slices rearranged into a near rectangle">
        <rect
          x={rd(280 - (Math.PI * R) / 2)}
          y={yb - R}
          width={rd(Math.PI * R)}
          height={R}
          fill="none"
          stroke={C.red}
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
        {sectors.map((s) => (
          <path
            key={s.k}
            d={s.d}
            fill={s.up ? C.blue : C.aqua}
            fillOpacity={0.7}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeWidth={1}
          />
        ))}
        <T x={280} y={yb + 22} color={C.red}>{`width = half the circumference = π × r`}</T>
        <T x={rd(280 + (Math.PI * R) / 2 + 8)} y={yb - R / 2 + 4} anchor="start" color={C.red}>{`height = r`}</T>
      </svg>
      <Readouts cols={3}>
        <Readout label="Slices" value={`${n}`} color={C.blue} sub={`${half} point up, ${half} point down`} />
        <Readout label="Width / (π r)" value={`${(widthRatio * 100).toFixed(1)}%`} color={C.red} sub="goes to 100% as slices grow" />
        <Readout label="Area = πr × r" value={num(area)} color={C.orange} sub={`22/7 × ${r} × ${r}`} />
      </Readouts>
      <Lines
        rows={[
          ["Why", `Rectangle width = ${num(width)}, height = ${r}, so area = ${num(width)} × ${r} = ${num(area)} = π r²`],
        ]}
      />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Paths and borders                                                */
/* ------------------------------------------------------------------ */

export function PathFigure() {
  const [L, setL] = useState(20);
  const [B, setB] = useState(15);
  const [w, setW] = useState(2);
  const [outside, setOutside] = useState(true);
  const [tile, setTile] = useState(50);
  const [fence, setFence] = useState(40);
  const we = outside ? w : Math.min(w, Math.floor((Math.min(L, B) - 1) / 2));
  const outW = outside ? L + 2 * we : L;
  const outH = outside ? B + 2 * we : B;
  const inW = outside ? L : L - 2 * we;
  const inH = outside ? B : B - 2 * we;
  const outer = outW * outH;
  const inner = inW * inH;
  const path = outer - inner;
  const fenceLen = 2 * (outW + outH);
  const short = outside ? 2 * we * (L + B + 2 * we) : 2 * we * (L + B - 2 * we);
  const S = 4.5;
  const cx = 280;
  const cy = 108;
  return (
    <Figure
      title="A path around a garden"
      caption="The path is shaded orange. Method: path area = outer area minus inner area. Fencing runs along the outer edge."
      controls={
        <>
          <Toggle label="Path is outside the garden (off = path inside)" checked={outside} onChange={setOutside} />
          <ControlGrid cols={3}>
            <Slider label="Length (m)" value={L} onChange={setL} min={8} max={40} step={1} />
            <Slider label="Breadth (m)" value={B} onChange={setB} min={6} max={30} step={1} />
            <Slider label="Path width w (m)" value={w} onChange={setW} min={1} max={5} step={1} />
            <Slider label="Tiling rate (₹ per m²)" value={tile} onChange={setTile} min={20} max={200} step={10} />
            <Slider label="Fencing rate (₹ per m)" value={fence} onChange={setFence} min={10} max={100} step={5} />
          </ControlGrid>
        </>
      }
    >
      <svg viewBox="0 0 560 216" className="h-auto w-full" role="img" aria-label="Rectangular garden with a path of width w">
        <rect
          x={rd(cx - (outW * S) / 2)}
          y={rd(cy - (outH * S) / 2)}
          width={outW * S}
          height={outH * S}
          fill={C.orange}
          fillOpacity={0.55}
          stroke={C.orange}
          strokeWidth={2}
        />
        <rect
          x={rd(cx - (inW * S) / 2)}
          y={rd(cy - (inH * S) / 2)}
          width={inW * S}
          height={inH * S}
          fill={C.green}
          fillOpacity={0.4}
          stroke={C.green}
          strokeWidth={2}
        />
        <T x={cx - (outW * S) / 2 + (we * S) / 2} y={cy + 4} size={11}>{`w`}</T>
        {/* A narrow garden cannot hold its label: put it to the left of the plot instead. */}
        {(() => {
          const g = `garden ${inW} × ${inH}`;
          const fits = g.length * 6.6 + 8 < inW * S;
          return (
            <T x={fits ? cx : rd(cx - (outW * S) / 2 - 8)} y={cy + 4} anchor={fits ? "middle" : "end"} color={C.green}>
              {g}
            </T>
          );
        })()}
        <T x={cx} y={cy - (outH * S) / 2 - 6}>{`${outW} m`}</T>
        <T x={cx + (outW * S) / 2 + 8} y={cy + 4} anchor="start">{`${outH} m`}</T>
      </svg>
      {!outside && we < w ? (
        <p className="text-sm opacity-80">The path cannot be wider than half the smaller side, so w is limited to {we} m here.</p>
      ) : null}
      <Readouts cols={3}>
        <Readout label="Outer area" value={`${num(outer)} m²`} color={C.orange} sub={`${outW} × ${outH}`} />
        <Readout label="Inner area" value={`${num(inner)} m²`} color={C.green} sub={`${inW} × ${inH}`} />
        <Readout label="Path area" value={`${num(path)} m²`} color={C.red} sub="outer − inner" />
        <Readout label="Tiling cost" value={`₹${num(path * tile)}`} color={C.blue} sub={`${num(path)} × ${tile}`} />
        <Readout label="Fence length" value={`${num(fenceLen)} m`} color={C.violet} sub={`2 × (${outW} + ${outH})`} />
        <Readout label="Fencing cost" value={`₹${num(fenceLen * fence)}`} color={C.magenta} sub={`${num(fenceLen)} × ${fence}`} />
      </Readouts>
      <Lines
        rows={[
          [
            "Shortcut check",
            outside
              ? `2w(L + B + 2w) = 2 × ${we} × (${L} + ${B} + ${2 * we}) = ${num(short)} m²`
              : `2w(L + B − 2w) = 2 × ${we} × (${L} + ${B} − ${2 * we}) = ${num(short)} m²`,
          ],
        ]}
      />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Solids and nets                                                  */
/* ------------------------------------------------------------------ */

type Kind = "cube" | "cuboid" | "cylinder" | "cone" | "sphere" | "hemi";
interface Dims {
  a: number;
  l: number;
  b: number;
  h: number;
  r: number;
}
interface DimCfg {
  key: keyof Dims;
  label: string;
  min: number;
  max: number;
  step: number;
}

const KIND_OPTIONS: { value: Kind; label: string }[] = [
  { value: "cube", label: "Cube" },
  { value: "cuboid", label: "Cuboid" },
  { value: "cylinder", label: "Cylinder" },
  { value: "cone", label: "Cone" },
  { value: "sphere", label: "Sphere" },
  { value: "hemi", label: "Hemisphere" },
];

const KIND_CFG: Record<Kind, { dims: DimCfg[]; init: Dims; netNote: string }> = {
  cube: {
    dims: [{ key: "a", label: "Side a", min: 2, max: 14, step: 1 }],
    init: { a: 6, l: 6, b: 6, h: 6, r: 7 },
    netNote: "Six equal squares. Four walls (orange) make the lateral surface; top and bottom (blue) complete the total.",
  },
  cuboid: {
    dims: [
      { key: "l", label: "Length l", min: 2, max: 14, step: 1 },
      { key: "b", label: "Breadth b", min: 2, max: 14, step: 1 },
      { key: "h", label: "Height h", min: 2, max: 14, step: 1 },
    ],
    init: { a: 6, l: 10, b: 6, h: 5, r: 7 },
    netNote: "Three pairs of rectangles. The four walls (orange) form one long strip of width 2(l + b) and height h.",
  },
  cylinder: {
    dims: [
      { key: "r", label: "Radius r", min: 7, max: 21, step: 7 },
      { key: "h", label: "Height h", min: 2, max: 30, step: 1 },
    ],
    init: { a: 6, l: 10, b: 6, h: 10, r: 7 },
    netNote: "The curved surface unrolls into a rectangle of width 2πr and height h. Add two circles for the total.",
  },
  cone: {
    dims: [
      { key: "r", label: "Radius r", min: 7, max: 21, step: 7 },
      { key: "h", label: "Height h", min: 2, max: 30, step: 1 },
    ],
    init: { a: 6, l: 10, b: 6, h: 24, r: 7 },
    netNote: "The curved surface unrolls into a sector of radius l (slant height). Its arc is the base circumference 2πr.",
  },
  sphere: {
    dims: [{ key: "r", label: "Radius r", min: 7, max: 21, step: 7 }],
    init: { a: 6, l: 10, b: 6, h: 10, r: 7 },
    netNote: "A sphere cannot be flattened, but its surface area equals exactly four circles of radius r.",
  },
  hemi: {
    dims: [{ key: "r", label: "Radius r", min: 7, max: 21, step: 7 }],
    init: { a: 6, l: 10, b: 6, h: 10, r: 7 },
    netNote: "Curved part = two circles (orange). The flat lid is one more circle (blue). Total = three circles.",
  },
};

interface SolidCalc {
  latName: string;
  lat: number;
  latF: string;
  latW: string;
  tot: number;
  totF: string;
  totW: string;
  vol: number;
  volF: string;
  volW: string;
  slant?: number;
}

function solidCalc(k: Kind, d: Dims): SolidCalc {
  const { a, l, b, h, r } = d;
  switch (k) {
    case "cube":
      return {
        latName: "Lateral surface",
        lat: 4 * a * a,
        latF: "4a²",
        latW: `4 × ${a} × ${a}`,
        tot: 6 * a * a,
        totF: "6a²",
        totW: `6 × ${a} × ${a}`,
        vol: a ** 3,
        volF: "a³",
        volW: `${a} × ${a} × ${a}`,
      };
    case "cuboid":
      return {
        latName: "Lateral surface",
        lat: 2 * h * (l + b),
        latF: "2h(l + b)",
        latW: `2 × ${h} × (${l} + ${b})`,
        tot: 2 * (l * b + b * h + h * l),
        totF: "2(lb + bh + hl)",
        totW: `2 × (${l * b} + ${b * h} + ${h * l})`,
        vol: l * b * h,
        volF: "l × b × h",
        volW: `${l} × ${b} × ${h}`,
      };
    case "cylinder":
      return {
        latName: "Curved surface (CSA)",
        lat: 2 * PI * r * h,
        latF: "2πrh",
        latW: `2 × 22/7 × ${r} × ${h}`,
        tot: 2 * PI * r * (r + h),
        totF: "2πr(r + h)",
        totW: `2 × 22/7 × ${r} × (${r} + ${h})`,
        vol: PI * r * r * h,
        volF: "πr²h",
        volW: `22/7 × ${r} × ${r} × ${h}`,
      };
    case "cone": {
      const sl = Math.sqrt(r * r + h * h);
      return {
        latName: "Curved surface (CSA)",
        lat: PI * r * sl,
        latF: "πrl",
        latW: `22/7 × ${r} × ${num(sl)}`,
        tot: PI * r * (r + sl),
        totF: "πr(r + l)",
        totW: `22/7 × ${r} × (${r} + ${num(sl)})`,
        vol: (PI * r * r * h) / 3,
        volF: "⅓πr²h",
        volW: `⅓ × 22/7 × ${r} × ${r} × ${h}`,
        slant: sl,
      };
    }
    case "sphere":
      return {
        latName: "Curved surface = total",
        lat: 4 * PI * r * r,
        latF: "4πr²",
        latW: `4 × 22/7 × ${r} × ${r}`,
        tot: 4 * PI * r * r,
        totF: "4πr²",
        totW: `4 × 22/7 × ${r} × ${r}`,
        vol: (4 * PI * r ** 3) / 3,
        volF: "⁴⁄₃πr³",
        volW: `4/3 × 22/7 × ${r}³`,
      };
    default:
      return {
        latName: "Curved surface (CSA)",
        lat: 2 * PI * r * r,
        latF: "2πr²",
        latW: `2 × 22/7 × ${r} × ${r}`,
        tot: 3 * PI * r * r,
        totF: "3πr²",
        totW: `3 × 22/7 × ${r} × ${r}`,
        vol: (2 * PI * r ** 3) / 3,
        volF: "⅔πr³",
        volW: `2/3 × 22/7 × ${r}³`,
      };
  }
}

function cornerDims(kind: Kind): Dims[] {
  const cfg = KIND_CFG[kind];
  let out: Dims[] = [cfg.init];
  for (const dc of cfg.dims) {
    out = out.flatMap((o) => [
      { ...o, [dc.key]: dc.min },
      { ...o, [dc.key]: dc.max },
    ]);
  }
  return out;
}

function sectorBox(l: number, phi: number) {
  let x0 = 0;
  let x1 = 0;
  let y0 = 0;
  let y1 = 0;
  for (let i = 0; i <= 24; i++) {
    const t = -phi / 2 + (phi * i) / 24;
    const x = l * Math.sin(t);
    const y = l * Math.cos(t);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { x0, y0, w: x1 - x0, h: y1 - y0 };
}

function netExtent(k: Kind, d: Dims): { w: number; h: number } {
  switch (k) {
    case "cube":
      return { w: 4 * d.a, h: 3 * d.a };
    case "cuboid":
      return { w: 2 * d.l + 2 * d.b, h: d.h + 2 * d.b };
    case "cylinder":
      return { w: Math.max(2 * PI * d.r, 2 * d.r), h: d.h + 4 * d.r };
    case "cone": {
      const l = Math.sqrt(d.r * d.r + d.h * d.h);
      const bx = sectorBox(l, (2 * Math.PI * d.r) / l);
      return { w: bx.w + 3 + 2 * d.r, h: Math.max(bx.h, 2 * d.r) };
    }
    case "sphere":
      return { w: 4 * d.r, h: 4 * d.r };
    default:
      return { w: 6 * d.r, h: 2 * d.r };
  }
}

function solidExtent(k: Kind, d: Dims): { w: number; h: number } {
  switch (k) {
    case "cube":
      return { w: 1.45 * d.a, h: 1.45 * d.a };
    case "cuboid":
      return { w: d.l + 0.45 * d.b, h: d.h + 0.45 * d.b };
    case "cylinder":
      return { w: 2 * d.r, h: d.h + 0.7 * d.r };
    case "cone":
      return { w: 2 * d.r, h: d.h + 0.35 * d.r };
    case "sphere":
      return { w: 2 * d.r, h: 2 * d.r };
    default:
      return { w: 2 * d.r, h: 1.35 * d.r };
  }
}

function fitScale(kind: Kind, f: (k: Kind, d: Dims) => { w: number; h: number }, bw: number, bh: number): number {
  let w = 0;
  let h = 0;
  for (const d of cornerDims(kind)) {
    const e = f(kind, d);
    w = Math.max(w, e.w);
    h = Math.max(h, e.h);
  }
  return Math.min(bw / w, bh / h);
}

function NetSvg({ kind, d }: { kind: Kind; d: Dims }) {
  const sc = fitScale(kind, netExtent, 280, 190);
  const ext = netExtent(kind, d);
  const ox = 150 - (ext.w * sc) / 2;
  const oy = 110 - (ext.h * sc) / 2;
  const wall = { fill: C.orange, fillOpacity: 0.5, stroke: C.orange, strokeWidth: 1.5 };
  const cap = { fill: C.blue, fillOpacity: 0.45, stroke: C.blue, strokeWidth: 1.5 };
  let body: ReactNode = null;
  if (kind === "cube" || kind === "cuboid") {
    const l = kind === "cube" ? d.a : d.l;
    const b = kind === "cube" ? d.a : d.b;
    const h = kind === "cube" ? d.a : d.h;
    const faces: { x: number; y: number; w: number; h: number; top: boolean; k: string }[] = [
      { x: 0, y: 0, w: l, h: b, top: true, k: "top" },
      { x: 0, y: b, w: l, h, top: false, k: "front" },
      { x: l, y: b, w: b, h, top: false, k: "right" },
      { x: l + b, y: b, w: l, h, top: false, k: "back" },
      { x: 2 * l + b, y: b, w: b, h, top: false, k: "left" },
      { x: 0, y: b + h, w: l, h: b, top: true, k: "bottom" },
    ];
    body = faces.map((f) => (
      <rect
        key={f.k}
        x={rd(ox + f.x * sc)}
        y={rd(oy + f.y * sc)}
        width={rd(f.w * sc)}
        height={rd(f.h * sc)}
        {...(f.top ? cap : wall)}
      />
    ));
  } else if (kind === "cylinder") {
    const rw = 2 * PI * d.r;
    const W = ext.w;
    body = (
      <>
        <rect x={rd(ox + ((W - rw) / 2) * sc)} y={rd(oy + 2 * d.r * sc)} width={rd(rw * sc)} height={rd(d.h * sc)} {...wall} />
        <circle cx={rd(ox + (W / 2) * sc)} cy={rd(oy + d.r * sc)} r={rd(d.r * sc)} {...cap} />
        <circle cx={rd(ox + (W / 2) * sc)} cy={rd(oy + (3 * d.r + d.h) * sc)} r={rd(d.r * sc)} {...cap} />
      </>
    );
  } else if (kind === "cone") {
    const l = Math.sqrt(d.r * d.r + d.h * d.h);
    const phi = (2 * Math.PI * d.r) / l;
    const bx = sectorBox(l, phi);
    const ax = ox + -bx.x0 * sc;
    const ay = oy + ((ext.h - bx.h) / 2 - bx.y0) * sc;
    const sx = ax + l * Math.sin(-phi / 2) * sc;
    const sy = ay + l * Math.cos(-phi / 2) * sc;
    const ex = ax + l * Math.sin(phi / 2) * sc;
    const ey = ay + l * Math.cos(phi / 2) * sc;
    const large = phi > Math.PI ? 1 : 0;
    body = (
      <>
        <path
          d={`M ${rd(ax)} ${rd(ay)} L ${rd(sx)} ${rd(sy)} A ${rd(l * sc)} ${rd(l * sc)} 0 ${large} 0 ${rd(ex)} ${rd(ey)} Z`}
          {...wall}
        />
        <circle cx={rd(ox + (bx.w + 3 + d.r) * sc)} cy={rd(oy + (ext.h / 2) * sc)} r={rd(d.r * sc)} {...cap} />
      </>
    );
  } else if (kind === "sphere") {
    const pts: [number, number][] = [
      [1, 1],
      [3, 1],
      [1, 3],
      [3, 3],
    ];
    body = pts.map(([px, py]) => (
      <circle
        key={`${px}-${py}`}
        cx={rd(ox + px * d.r * sc)}
        cy={rd(oy + py * d.r * sc)}
        r={rd(d.r * sc)}
        {...wall}
      />
    ));
  } else {
    const pts = [1, 3, 5];
    body = pts.map((px) => (
      <circle
        key={px}
        cx={rd(ox + px * d.r * sc)}
        cy={rd(oy + d.r * sc)}
        r={rd(d.r * sc)}
        {...(px === 5 ? cap : wall)}
      />
    ));
  }
  return (
    <svg viewBox="0 0 300 220" className="h-auto w-full" role="img" aria-label="Flat net of the solid">
      {body}
    </svg>
  );
}

function SolidSvg({ kind, d }: { kind: Kind; d: Dims }) {
  const s = fitScale(kind, solidExtent, 250, 180);
  const ext = solidExtent(kind, d);
  const cx = 150;
  const ox = cx - (ext.w * s) / 2;
  const oy = 110 - (ext.h * s) / 2;
  const f1 = { fill: C.blue, fillOpacity: 0.4, stroke: C.blue, strokeWidth: 1.5 };
  const f2 = { fill: C.blue, fillOpacity: 0.2, stroke: C.blue, strokeWidth: 1.5 };
  const f3 = { fill: C.blue, fillOpacity: 0.6, stroke: C.blue, strokeWidth: 1.5 };
  let body: ReactNode = null;
  if (kind === "cube" || kind === "cuboid") {
    const l = kind === "cube" ? d.a : d.l;
    const b = kind === "cube" ? d.a : d.b;
    const h = kind === "cube" ? d.a : d.h;
    const off = 0.45 * b * s;
    const W = l * s;
    const H = h * s;
    body = (
      <>
        <rect x={rd(ox)} y={rd(oy + off)} width={rd(W)} height={rd(H)} {...f1} />
        <polygon
          points={`${rd(ox)},${rd(oy + off)} ${rd(ox + off)},${rd(oy)} ${rd(ox + off + W)},${rd(oy)} ${rd(ox + W)},${rd(oy + off)}`}
          {...f2}
        />
        <polygon
          points={`${rd(ox + W)},${rd(oy + off)} ${rd(ox + W + off)},${rd(oy)} ${rd(ox + W + off)},${rd(oy + H)} ${rd(ox + W)},${rd(oy + off + H)}`}
          {...f3}
        />
      </>
    );
  } else if (kind === "cylinder") {
    const rx = d.r * s;
    const ry = 0.35 * rx;
    const yTop = oy + ry;
    const yBot = yTop + d.h * s;
    body = (
      <>
        <path
          d={`M ${rd(cx - rx)} ${rd(yTop)} L ${rd(cx - rx)} ${rd(yBot)} A ${rd(rx)} ${rd(ry)} 0 0 0 ${rd(cx + rx)} ${rd(yBot)} L ${rd(cx + rx)} ${rd(yTop)} Z`}
          {...f1}
        />
        <ellipse cx={cx} cy={rd(yTop)} rx={rd(rx)} ry={rd(ry)} {...f2} />
      </>
    );
  } else if (kind === "cone") {
    const rx = d.r * s;
    const ry = 0.35 * rx;
    const yTop = oy;
    const yBot = yTop + d.h * s;
    body = (
      <>
        <path
          d={`M ${rd(cx - rx)} ${rd(yBot)} L ${cx} ${rd(yTop)} L ${rd(cx + rx)} ${rd(yBot)} A ${rd(rx)} ${rd(ry)} 0 0 1 ${rd(cx - rx)} ${rd(yBot)} Z`}
          {...f1}
        />
        <line x1={cx} y1={rd(yTop)} x2={cx} y2={rd(yBot)} stroke={C.orange} strokeWidth={1.5} strokeDasharray="4 3" />
        <line x1={cx} y1={rd(yBot)} x2={rd(cx + rx)} y2={rd(yBot)} stroke={C.orange} strokeWidth={1.5} strokeDasharray="4 3" />
      </>
    );
  } else if (kind === "sphere") {
    const R = d.r * s;
    body = (
      <>
        <circle cx={cx} cy={110} r={rd(R)} {...f1} />
        <ellipse cx={cx} cy={110} rx={rd(R)} ry={rd(0.3 * R)} fill="none" stroke={C.blue} strokeWidth={1.2} strokeDasharray="4 3" />
        <line x1={cx} y1={110} x2={rd(cx + R)} y2={110} stroke={C.orange} strokeWidth={1.5} />
      </>
    );
  } else {
    const R = d.r * s;
    const ry = 0.35 * R;
    const yb = oy + R;
    body = (
      <>
        <path
          d={`M ${rd(cx - R)} ${rd(yb)} A ${rd(R)} ${rd(R)} 0 0 1 ${rd(cx + R)} ${rd(yb)} A ${rd(R)} ${rd(ry)} 0 0 1 ${rd(cx - R)} ${rd(yb)} Z`}
          {...f1}
        />
        <ellipse cx={cx} cy={rd(yb)} rx={rd(R)} ry={rd(ry)} fill="none" stroke={C.blue} strokeWidth={1.2} strokeDasharray="4 3" />
      </>
    );
  }
  return (
    <svg viewBox="0 0 300 220" className="h-auto w-full" role="img" aria-label="Drawing of the solid">
      {body}
    </svg>
  );
}

export function SolidsFigure() {
  const [kind, setKind] = useState<Kind>("cylinder");
  const [d, setD] = useState<Dims>(KIND_CFG.cylinder.init);
  const cfg = KIND_CFG[kind];
  const info = solidCalc(kind, d);
  function pickKind(k: Kind) {
    setKind(k);
    setD(KIND_CFG[k].init);
  }
  return (
    <Figure
      title="Solids, nets and formulas (π = 22/7)"
      caption="Left: the solid. Right: its surface unfolded flat. Use r = 7, 14, 21 so that 22/7 cancels cleanly."
      controls={
        <>
          <Segmented options={KIND_OPTIONS} value={kind} onChange={(v) => pickKind(v as Kind)} label="Solid" />
          <ControlGrid cols={3}>
            {cfg.dims.map((c) => (
              <Slider
                key={`${kind}-${c.key}`}
                label={c.label}
                value={d[c.key]}
                onChange={(v) => setD((old) => ({ ...old, [c.key]: v }))}
                min={c.min}
                max={c.max}
                step={c.step}
              />
            ))}
          </ControlGrid>
        </>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <SolidSvg kind={kind} d={d} />
        <NetSvg kind={kind} d={d} />
      </div>
      <p className="text-sm opacity-80">{cfg.netNote}</p>
      <Readouts cols={3}>
        <Readout label={info.latName} value={num(info.lat)} color={C.orange} sub={info.latF} />
        <Readout label="Total surface" value={num(info.tot)} color={C.blue} sub={info.totF} />
        <Readout label="Volume" value={num(info.vol)} color={C.green} sub={info.volF} />
      </Readouts>
      <Lines
        rows={[
          [info.latName, `${info.latF} = ${info.latW} = ${num(info.lat)}`],
          ["Total surface", `${info.totF} = ${info.totW} = ${num(info.tot)}`],
          ["Volume", `${info.volF} = ${info.volW} = ${num(info.vol)}`],
          ...(info.slant !== undefined
            ? ([["Slant height", `l = √(r² + h²) = √(${d.r}² + ${d.h}²) = ${num(info.slant)}  (try r = 7, h = 24: l = 25)`]] as [string, string][])
            : []),
        ]}
      />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Melt and recast                                                  */
/* ------------------------------------------------------------------ */

type Scn = "sphere" | "cyl" | "cuboid";

function VolBar({ label, pct, color, value }: { label: string; pct: number; color: string; value: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-semibold">{value}</span>
      </div>
      <div className="h-4 w-full rounded bg-black/10">
        <div className="h-4 rounded" style={{ width: `${pct.toFixed(2)}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function MeltFigure() {
  const [sc, setSc] = useState<Scn>("sphere");
  const [sR, setSR] = useState(21);
  const [sr, setSr] = useState(7);
  const [cR, setCR] = useState(14);
  const [cH, setCH] = useState(15);
  const [kr, setKr] = useState(7);
  const [kh, setKh] = useState(6);
  const [bl, setBl] = useState(12);
  const [bb, setBb] = useState(9);
  const [bh, setBh] = useState(6);
  const [ba, setBa] = useState(3);

  let big = 0;
  let small = 1;
  let bigName = "";
  let smallName = "";
  let rule = "";
  let tileColor: string = C.aqua;
  if (sc === "sphere") {
    big = (4 * PI * sR ** 3) / 3;
    small = (4 * PI * sr ** 3) / 3;
    bigName = `Sphere, radius ${sR}`;
    smallName = `Small sphere, radius ${sr}`;
    rule = `(4/3 π × ${sR}³) ÷ (4/3 π × ${sr}³) = (${sR}/${sr})³`;
    tileColor = C.violet;
  } else if (sc === "cyl") {
    big = PI * cR * cR * cH;
    small = (PI * kr * kr * kh) / 3;
    bigName = `Cylinder of water, r = ${cR}, h = ${cH}`;
    smallName = `Cone, r = ${kr}, h = ${kh}`;
    rule = `(π × ${cR}² × ${cH}) ÷ (⅓ π × ${kr}² × ${kh}) = 3 × ${cR * cR} × ${cH} ÷ (${kr * kr} × ${kh})`;
    tileColor = C.orange;
  } else {
    big = bl * bb * bh;
    small = ba ** 3;
    bigName = `Cuboid ${bl} × ${bb} × ${bh}`;
    smallName = `Cube, side ${ba}`;
    rule = `(${bl} × ${bb} × ${bh}) ÷ ${ba}³ = ${num(big)} ÷ ${num(small)}`;
    tileColor = C.green;
  }
  const count = big / small;
  const whole = Math.floor(count + 1e-9);
  const shown = Math.max(0, Math.min(whole, 60));
  const tiles = Array.from({ length: shown }, (_, i) => i);
  return (
    <Figure
      title="Melt it, pour it, count the pieces"
      caption="Melting or pouring never changes the volume. So: number of pieces = big volume ÷ volume of one small piece."
      controls={
        <>
          <Segmented
            options={[
              { value: "sphere", label: "Sphere → spheres" },
              { value: "cyl", label: "Cylinder → cones" },
              { value: "cuboid", label: "Cuboid → cubes" },
            ]}
            value={sc}
            onChange={(v) => setSc(v as Scn)}
            label="Scenario"
          />
          {sc === "sphere" ? (
            <ControlGrid cols={2}>
              <Slider label="Big sphere radius R" value={sR} onChange={setSR} min={7} max={28} step={7} />
              <Slider label="Small sphere radius r" value={sr} onChange={setSr} min={1} max={14} step={1} />
            </ControlGrid>
          ) : null}
          {sc === "cyl" ? (
            <ControlGrid cols={2}>
              <Slider label="Cylinder radius" value={cR} onChange={setCR} min={7} max={21} step={7} />
              <Slider label="Cylinder height" value={cH} onChange={setCH} min={3} max={30} step={1} />
              <Slider label="Cone radius" value={kr} onChange={setKr} min={1} max={21} step={1} />
              <Slider label="Cone height" value={kh} onChange={setKh} min={1} max={30} step={1} />
            </ControlGrid>
          ) : null}
          {sc === "cuboid" ? (
            <ControlGrid cols={2}>
              <Slider label="Length" value={bl} onChange={setBl} min={6} max={24} step={1} />
              <Slider label="Breadth" value={bb} onChange={setBb} min={6} max={24} step={1} />
              <Slider label="Height" value={bh} onChange={setBh} min={3} max={24} step={1} />
              <Slider label="Small cube side" value={ba} onChange={setBa} min={1} max={6} step={1} />
            </ControlGrid>
          ) : null}
        </>
      }
    >
      <div className="space-y-3">
        <VolBar label={bigName} pct={100} color={C.blue} value={num(big)} />
        <VolBar label={smallName} pct={Math.max((small / big) * 100, 0.8)} color={tileColor} value={num(small)} />
        <VolBar
          label={`${num(whole)} whole small pieces together`}
          pct={Math.min(100, (whole * small * 100) / big)}
          color={tileColor}
          value={num(whole * small)}
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-1" aria-label="Small pieces">
        {tiles.map((i) => (
          <div key={i} className="h-4 w-4 rounded-sm" style={{ backgroundColor: tileColor }} />
        ))}
      </div>
      {whole > 60 ? <p className="text-sm opacity-80">Showing 60 of {num(whole)} pieces.</p> : null}
      <Readouts cols={3}>
        <Readout label="Big volume" value={num(big)} color={C.blue} sub="cubic units" />
        <Readout label="One small piece" value={num(small)} color={tileColor} sub="cubic units" />
        <Readout label="Number of pieces" value={num(count)} color={C.red} sub={count - whole > 1e-9 ? `${num(whole)} whole pieces` : "exact"} />
      </Readouts>
      <Lines rows={[["Count", `${rule} = ${num(count)}`]]} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Scaling                                                          */
/* ------------------------------------------------------------------ */

function Sq({ x, y, k }: { x: number; y: number; k: number }) {
  const u = 32;
  const side = u * k;
  const lines: number[] = [];
  if (Number.isInteger(k)) {
    for (let i = 1; i < k; i++) lines.push(i);
  }
  return (
    <>
      <rect x={x} y={rd(y - side)} width={rd(side)} height={rd(side)} fill={C.blue} fillOpacity={0.3} stroke={C.blue} strokeWidth={2} />
      {lines.map((i) => (
        <g key={i}>
          <line x1={x + i * u} y1={rd(y - side)} x2={x + i * u} y2={y} stroke={C.blue} strokeOpacity={0.6} />
          <line x1={x} y1={y - i * u} x2={rd(x + side)} y2={y - i * u} stroke={C.blue} strokeOpacity={0.6} />
        </g>
      ))}
    </>
  );
}

function Cube3({ x, y, k }: { x: number; y: number; k: number }) {
  const s = 32 * k;
  const off = 0.45 * s;
  const top = y - s - off;
  return (
    <>
      <rect x={x} y={rd(top + off)} width={rd(s)} height={rd(s)} fill={C.orange} fillOpacity={0.4} stroke={C.orange} strokeWidth={1.5} />
      <polygon
        points={`${x},${rd(top + off)} ${rd(x + off)},${rd(top)} ${rd(x + off + s)},${rd(top)} ${rd(x + s)},${rd(top + off)}`}
        fill={C.orange}
        fillOpacity={0.2}
        stroke={C.orange}
        strokeWidth={1.5}
      />
      <polygon
        points={`${rd(x + s)},${rd(top + off)} ${rd(x + s + off)},${rd(top)} ${rd(x + s + off)},${rd(top + s)} ${rd(x + s)},${rd(top + off + s)}`}
        fill={C.orange}
        fillOpacity={0.6}
        stroke={C.orange}
        strokeWidth={1.5}
      />
    </>
  );
}

export function ScaleFigure() {
  const [k, setK] = useState(2);
  const k2 = k * k;
  const k3 = k * k * k;
  return (
    <Figure
      title="Scale every length by k"
      caption="Lengths grow k times, areas k² times, volumes k³ times. Count the small unit squares inside the big square."
      controls={<Slider label="Scale factor k" value={k} onChange={setK} min={0.5} max={4} step={0.5} hint="Try k = 2, then 3" />}
    >
      <svg viewBox="0 0 560 215" className="h-auto w-full" role="img" aria-label="A square and a cube scaled by k">
        <Sq x={14} y={190} k={1} />
        <Sq x={62} y={190} k={k} />
        <Cube3 x={300} y={190} k={1} />
        <Cube3 x={355} y={190} k={k} />
        <T x={120} y={208}>{`area × ${num(k2)}`}</T>
        <T x={430} y={208}>{`volume × ${num(k3)}`}</T>
      </svg>
      <div className="mt-2 space-y-2">
        <VolBar label="Length ×k" pct={Math.max((k / 4) * 100, 1.5)} color={C.green} value={`× ${num(k)}`} />
        <VolBar label="Area ×k²" pct={Math.max((k2 / 16) * 100, 1.5)} color={C.blue} value={`× ${num(k2)}`} />
        <VolBar label="Volume ×k³" pct={Math.max((k3 / 64) * 100, 1.5)} color={C.orange} value={`× ${num(k3)}`} />
      </div>
      <Readouts cols={3}>
        <Readout label="Side or radius" value={`× ${num(k)}`} color={C.green} sub={`${num((k - 1) * 100)}% change`} />
        <Readout label="Area" value={`× ${num(k2)}`} color={C.blue} sub={`${num((k2 - 1) * 100)}% change`} />
        <Readout label="Volume" value={`× ${num(k3)}`} color={C.orange} sub={`${num((k3 - 1) * 100)}% change`} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Drill                                                            */
/* ------------------------------------------------------------------ */

type Rng = Parameters<typeof ri>[0];

function genMensuration(rng: Rng) {
  const t = ri(rng, 0, 5);
  if (t === 0) {
    const L = ri(rng, 10, 30);
    const B = ri(rng, 8, 24);
    const w = ri(rng, 1, 3);
    const correct = 2 * w * (L + B + 2 * w);
    const { options, answer } = choices(rng, correct, [
      2 * w * (L + B),
      2 * w * (L + B + w),
      w * (L + B + w),
      (L + 2 * w) * (B + 2 * w),
    ]);
    return {
      prompt: `A garden is ${L} m long and ${B} m wide. A path ${w} m wide runs all around it, outside. Find the area of the path (in m²).`,
      options,
      answer,
      solution: `Outer = (${L} + ${2 * w}) × (${B} + ${2 * w}) = ${(L + 2 * w) * (B + 2 * w)}. Inner = ${L} × ${B} = ${L * B}. Path = outer − inner = ${correct} m².`,
      shortcut: `Path area outside = 2w(L + B + 2w) = 2 × ${w} × ${L + B + 2 * w} = ${correct}.`,
    };
  }
  if (t === 1) {
    const k = ri(rng, 1, 4);
    const r = 7 * k;
    if (ri(rng, 0, 1) === 0) {
      const correct = 154 * k * k;
      const { options, answer } = choices(rng, correct, [44 * k, 22 * k, 308 * k * k, 616 * k * k]);
      return {
        prompt: `Find the area of a circle of radius ${r} cm (π = 22/7, answer in cm²).`,
        options,
        answer,
        solution: `Area = π r² = 22/7 × ${r} × ${r} = 22 × ${r / 7 * r} = ${correct} cm².`,
        shortcut: "With r a multiple of 7, cancel the 7 first.",
      };
    }
    const correct = 44 * k;
    const { options, answer } = choices(rng, correct, [22 * k, 154 * k * k, 88 * k, 308 * k]);
    return {
      prompt: `Find the circumference of a circle of radius ${r} cm (π = 22/7, answer in cm).`,
      options,
      answer,
      solution: `Circumference = 2πr = 2 × 22/7 × ${r} = 2 × 22 × ${k} = ${correct} cm.`,
      shortcut: "Circumference = 44k when r = 7k.",
    };
  }
  if (t === 2) {
    const k = ri(rng, 1, 3);
    const r = 7 * k;
    const h = ri(rng, 2, 15);
    if (ri(rng, 0, 1) === 0) {
      const correct = 154 * k * k * h;
      const { options, answer } = choices(rng, correct, [44 * k * h, 154 * k * h, 308 * k * k * h, 44 * k * (7 * k + h)]);
      return {
        prompt: `A cylinder has radius ${r} cm and height ${h} cm. Find its volume (π = 22/7, in cm³).`,
        options,
        answer,
        solution: `V = π r² h = 22/7 × ${r} × ${r} × ${h} = ${correct} cm³.`,
        shortcut: "Square the radius, not the height. Cancel 22/7 with a 7.",
      };
    }
    const correct = 44 * k * h;
    const { options, answer } = choices(rng, correct, [154 * k * k * h, 22 * k * h, 44 * k * (7 * k + h), 88 * k * h]);
    return {
      prompt: `A cylinder has radius ${r} cm and height ${h} cm. Find its curved surface area (π = 22/7, in cm²).`,
      options,
      answer,
      solution: `CSA = 2π r h = 2 × 22/7 × ${r} × ${h} = ${correct} cm².`,
      shortcut: "CSA is the rolled-out rectangle: circumference × height.",
    };
  }
  if (t === 3) {
    if (ri(rng, 0, 1) === 0) {
      const k = ri(rng, 1, 3);
      const m = ri(rng, 1, 5);
      const r = 7 * k;
      const h = 3 * m;
      const correct = 154 * k * k * m;
      const { options, answer } = choices(rng, correct, [462 * k * k * m, 231 * k * k * m, 154 * k * m, 308 * k * k * m]);
      return {
        prompt: `A cone has base radius ${r} cm and height ${h} cm. Find its volume (π = 22/7, in cm³).`,
        options,
        answer,
        solution: `V = ⅓ π r² h = ⅓ × 22/7 × ${r} × ${r} × ${h} = 22/7 × ${r} × ${r} × ${m} = ${correct} cm³.`,
        shortcut: "A cone is one third of the cylinder with the same base and height.",
      };
    }
    const k = ri(rng, 1, 3);
    const r = 7 * k;
    const correct = 616 * k * k;
    const { options, answer } = choices(rng, correct, [308 * k * k, 154 * k * k, 88 * k, 1232 * k * k]);
    return {
      prompt: `Find the total surface area of a sphere of radius ${r} cm (π = 22/7, in cm²).`,
      options,
      answer,
      solution: `Surface = 4π r² = 4 × 22/7 × ${r} × ${r} = 4 × 22 × ${7 * k * k} = ${correct} cm².`,
      shortcut: "Sphere surface = 4 circles of the same radius.",
    };
  }
  if (t === 4) {
    if (ri(rng, 0, 1) === 0) {
      const r = ri(rng, 1, 3);
      const m = ri(rng, 2, 5);
      const R = m * r;
      const correct = m * m * m;
      const { options, answer } = choices(rng, correct, [m * m, 3 * m, 2 * m * m * m, m * m * m - m]);
      return {
        prompt: `A solid metal sphere of radius ${R} cm is melted and recast into small spheres of radius ${r} cm. How many small spheres are made?`,
        options,
        answer,
        solution: `Count = (R/r)³ because 4/3 π cancels. R/r = ${m}, so count = ${m}³ = ${correct}.`,
        shortcut: "Spheres into spheres: cube of the radius ratio.",
      };
    }
    const a = ri(rng, 2, 4);
    const p = ri(rng, 2, 5);
    const q = ri(rng, 2, 4);
    const s = ri(rng, 2, 4);
    const correct = p * q * s;
    const { options, answer } = choices(rng, correct, [correct + p, correct - q, p + q + s, a * correct]);
    return {
      prompt: `A solid cuboid ${a * p} cm × ${a * q} cm × ${a * s} cm is cut into cubes of side ${a} cm. How many cubes?`,
      options,
      answer,
      solution: `Along each edge: ${a * p}/${a} = ${p}, ${a * q}/${a} = ${q}, ${a * s}/${a} = ${s}. Cubes = ${p} × ${q} × ${s} = ${correct}.`,
      shortcut: "Divide each edge by the cube side, then multiply the three counts.",
    };
  }
  if (ri(rng, 0, 1) === 0) {
    const x = ri(rng, 1, 5) * 10;
    const y = ri(rng, 1, 4) * 10;
    const correct = x - y - (x * y) / 100;
    const { options, answer } = choices(rng, correct, [x - y, x + y, x - y + (x * y) / 100, y - x]);
    return {
      prompt: `The length of a rectangle is increased by ${x}% and its breadth is decreased by ${y}%. What is the percentage change in its area? (+ means increase, − means decrease)`,
      options,
      answer,
      solution: `Net change = x − y − xy/100 = ${x} − ${y} − ${x}×${y}/100 = ${correct}%. Check: ${1 + x / 100} × ${1 - y / 100} = ${num((1 + x / 100) * (1 - y / 100))}.`,
      shortcut: "Use x + y + xy/100 with a minus sign for a decrease.",
    };
  }
  const p = ri(rng, 1, 5) * 10;
  const correct = 2 * p + (p * p) / 100;
  const { options, answer } = choices(rng, correct, [p, 2 * p, 2 * p - (p * p) / 100, p + (p * p) / 100]);
  return {
    prompt: `The radius of a circle is increased by ${p}%. By what percent does its area increase?`,
    options,
    answer,
    solution: `Radius becomes ${1 + p / 100} times, so area becomes ${num((1 + p / 100) ** 2)} times. Increase = ${correct}%.`,
    shortcut: "Same quantity twice: p + p + p²/100.",
  };
}

export function MensurationDrill() {
  return <PracticeDrill generate={genMensuration} title="Mensuration drill" caption="Area, circle, cylinder, cone and sphere, melting, and percentage change. Use π = 22/7." />;
}
