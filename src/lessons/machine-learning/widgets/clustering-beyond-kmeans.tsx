"use client";

import { useMemo, useState } from "react";
import type { PointerEvent } from "react";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { C, mix, textOn } from "@/components/viz/colors";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Plot, Polyline, HLine, Dot, type Scale } from "@/components/viz/plot";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { fmt } from "@/lib/format";
import { mulberry32 } from "@/lib/rng";
import { blobs, kmeansBest, moons, silhouettes } from "./_shared-b";

// ------------------------------------------------------------------
// Shared helpers
// ------------------------------------------------------------------

type Pt = { x: number; y: number };
type LPt = Pt & { c: number };

const CL = [C.blue, C.orange, C.aqua, C.magenta, C.green, C.violet, C.yellow, C.red] as const;
const cc = (k: number): string => CL[((k % CL.length) + CL.length) % CL.length];
const GREY = "#9aa3ad";

function dist(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function hexRgb(h: string): [number, number, number] {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

function softColor(w: readonly number[]): string {
  let r = 0;
  let g = 0;
  let b = 0;
  w.forEach((wi, j) => {
    const [cr, cg, cb] = hexRgb(cc(j));
    r += wi * cr;
    g += wi * cg;
    b += wi * cb;
  });
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Adjusted Rand index between two labelings (noise = its own group). */
function ari(a: readonly number[], b: readonly number[]): number {
  const comb = (x: number) => (x * (x - 1)) / 2;
  const cont = new Map<string, number>();
  const ra = new Map<number, number>();
  const rb = new Map<number, number>();
  a.forEach((la, i) => {
    const key = `${la}|${b[i]}`;
    cont.set(key, (cont.get(key) ?? 0) + 1);
    ra.set(la, (ra.get(la) ?? 0) + 1);
    rb.set(b[i], (rb.get(b[i]) ?? 0) + 1);
  });
  let sc = 0;
  cont.forEach((v) => (sc += comb(v)));
  let sa = 0;
  ra.forEach((v) => (sa += comb(v)));
  let sb = 0;
  rb.forEach((v) => (sb += comb(v)));
  const total = comb(a.length);
  const expected = (sa * sb) / total;
  const max = (sa + sb) / 2;
  return max === expected ? 1 : (sc - expected) / (max - expected);
}

/** Mean silhouette ignoring noise (label -1); NaN if fewer than 2 clusters. */
function meanSilhouette(pts: readonly Pt[], labels: readonly number[]): number {
  const keep: number[] = [];
  labels.forEach((l, i) => {
    if (l >= 0) keep.push(i);
  });
  const ids = Array.from(new Set(keep.map((i) => labels[i])));
  if (ids.length < 2 || keep.length < 3) return NaN;
  const map = new Map(ids.map((id, j) => [id, j]));
  const s = silhouettes(
    keep.map((i) => pts[i]),
    keep.map((i) => map.get(labels[i])!),
    ids.length,
  );
  return s.reduce((p, q) => p + q, 0) / s.length;
}

function bounds(pts: readonly Pt[], pad = 0.3): { x: [number, number]; y: [number, number] } {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of pts) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y);
    y1 = Math.max(y1, p.y);
  }
  return { x: [Math.floor((x0 - pad) * 10) / 10, Math.ceil((x1 + pad) * 10) / 10], y: [Math.floor((y0 - pad) * 10) / 10, Math.ceil((y1 + pad) * 10) / 10] };
}

// ------------------------------------------------------------------
// DBSCAN
// ------------------------------------------------------------------

/** status: 0 unvisited, 1 core, 2 border, 3 noise. labels: -2 unvisited, -1 noise, >=0 cluster. */
type DStep = { cur: number; labels: number[]; status: number[]; msg: string; nbr: number[] };

function dbscanTrace(pts: readonly Pt[], eps: number, minPts: number): DStep[] {
  const n = pts.length;
  const nb: number[][] = pts.map((p) => {
    const r: number[] = [];
    pts.forEach((q, j) => {
      if (dist(p, q) <= eps) r.push(j);
    });
    return r;
  });
  const labels = new Array<number>(n).fill(-2);
  const status = new Array<number>(n).fill(0);
  const steps: DStep[] = [
    { cur: -1, labels: labels.slice(), status: status.slice(), nbr: [], msg: "Nothing visited yet. DBSCAN goes through the points in order. Each new point asks: are there at least minPts points (myself included) within eps of me?" },
  ];
  const snap = (cur: number, msg: string) => steps.push({ cur, labels: labels.slice(), status: status.slice(), nbr: nb[cur], msg });
  let cl = -1;
  for (let i = 0; i < n; i++) {
    if (labels[i] !== -2) continue;
    if (nb[i].length < minPts) {
      labels[i] = -1;
      status[i] = 3;
      snap(i, `Point ${i}: only ${nb[i].length} point(s) in its circle, fewer than ${minPts}. Not a core point, so it is noise for now (a cluster may still take it later as a border point).`);
      continue;
    }
    cl++;
    labels[i] = cl;
    status[i] = 1;
    snap(i, `Point ${i}: ${nb[i].length} points in its circle, at least ${minPts}, so it is a core point. It starts cluster ${cl + 1}; every point in the circle waits its turn.`);
    const queue = nb[i].filter((j) => j !== i);
    for (let h = 0; h < queue.length; h++) {
      const q = queue[h];
      if (labels[q] === -1) {
        labels[q] = cl;
        status[q] = 2;
        snap(q, `Point ${q} was marked as noise, but it is in the circle of a core point of cluster ${cl + 1}. It becomes a border point: it joins, but does not grow the cluster.`);
        continue;
      }
      if (labels[q] !== -2) continue;
      labels[q] = cl;
      if (nb[q].length >= minPts) {
        status[q] = 1;
        for (const r of nb[q]) if (labels[r] < 0) queue.push(r);
        snap(q, `Point ${q} joins cluster ${cl + 1} and is a core point too (${nb[q].length} within eps), so its neighbours also wait their turn. The cluster keeps growing.`);
      } else {
        status[q] = 2;
        snap(q, `Point ${q} joins cluster ${cl + 1} but has only ${nb[q].length} points in its circle: a border point. The cluster does not grow through it.`);
      }
    }
  }
  return steps;
}

function dbscanFinal(pts: readonly Pt[], eps: number, minPts: number): DStep {
  const t = dbscanTrace(pts, eps, minPts);
  return t[t.length - 1];
}

function PointMarks({ s, pts, labels, status, r = 5 }: { s: Scale; pts: readonly Pt[]; labels: readonly number[]; status?: readonly number[]; r?: number }) {
  return (
    <g>
      {pts.map((p, i) => {
        const l = labels[i];
        const st = status ? status[i] : 1;
        const cx = s.x(p.x);
        const cy = s.y(p.y);
        if (l === -1 || st === 3) {
          return (
            <g key={i} stroke={C.red} strokeWidth={1.8} strokeLinecap="round">
              <line x1={cx - 3.5} y1={cy - 3.5} x2={cx + 3.5} y2={cy + 3.5} />
              <line x1={cx - 3.5} y1={cy + 3.5} x2={cx + 3.5} y2={cy - 3.5} />
            </g>
          );
        }
        if (l === -2) return <circle key={i} cx={cx} cy={cy} r={3.2} fill={GREY} opacity={0.55} />;
        const col = cc(l);
        if (st === 2) return <circle key={i} cx={cx} cy={cy} r={r} fill={mix(col, "#ffffff", 0.75)} stroke={col} strokeWidth={2} />;
        return <circle key={i} cx={cx} cy={cy} r={r} fill={col} stroke="#ffffff" strokeWidth={0.8} />;
      })}
    </g>
  );
}

// Seeded data for the DBSCAN figures: two noisy moons plus uniform background noise.
const DB_PTS: LPt[] = (() => {
  const base = moons(11, 70, 0.06);
  const rng = mulberry32(7);
  for (let i = 0; i < 8; i++) base.push({ x: -1.2 + rng() * 3.4, y: -0.75 + rng() * 2.0, c: 2 });
  return base;
})();
const DB_BOUNDS = { x: [-1.4, 2.4] as [number, number], y: [-0.9, 1.3] as [number, number] };

export function DbscanStepper() {
  const [eps, setEps] = useState(0.2);
  const [minPts, setMinPts] = useState(4);
  const steps = useMemo(() => dbscanTrace(DB_PTS, eps, minPts), [eps, minPts]);
  const st = useStepper(steps.length, { interval: 260 });
  const cur = steps[Math.min(st.i, steps.length - 1)];
  const clusters = Math.max(-1, ...cur.labels) + 1;
  const count = (v: number) => cur.status.filter((x) => x === v).length;
  const visited = cur.status.filter((x) => x !== 0).length;

  const reset = (e: number, m: number) => {
    setEps(e);
    setMinPts(m);
    st.set(0);
  };

  return (
    <Figure
      title="DBSCAN, one point at a time"
      caption="Filled dot = core, ringed dot = border, red x = noise, grey = not visited yet. The shaded circle is the reach (eps) of the current point; yellow rings mark the points it counts."
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider label="eps (radius)" value={eps} onChange={(v) => reset(v, minPts)} min={0.05} max={0.5} step={0.01} format={(v) => v.toFixed(2)} />
            <Slider label="minPts" value={minPts} onChange={(v) => reset(eps, v)} min={2} max={10} step={1} />
          </ControlGrid>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => reset(0.2, 4)}>Start (0.20)</Button>
            <Button size="sm" variant="secondary" onClick={() => reset(0.07, 4)}>eps too small</Button>
            <Button size="sm" variant="secondary" onClick={() => reset(0.5, 4)}>eps too large</Button>
            <Button size="sm" variant="secondary" onClick={() => st.set(steps.length - 1)}>Jump to end</Button>
          </div>
          <div className="mt-2">
            <StepControls stepper={st} />
          </div>
        </>
      }
    >
      <Plot x={DB_BOUNDS.x} y={DB_BOUNDS.y} equal axes="none" width={600} height={380} ariaLabel="DBSCAN stepping through noisy moons">
        {(s) => (
          <>
            {cur.cur >= 0 && (
              <>
                <circle cx={s.x(DB_PTS[cur.cur].x)} cy={s.y(DB_PTS[cur.cur].y)} r={Math.abs(s.x(eps) - s.x(0))} fill={C.blue} fillOpacity={0.1} stroke={C.blue} strokeWidth={1.5} strokeDasharray="5 4" />
                {cur.nbr.map((j) => (
                  <circle key={j} cx={s.x(DB_PTS[j].x)} cy={s.y(DB_PTS[j].y)} r={9} fill="none" stroke={C.yellow} strokeWidth={2} opacity={0.9} />
                ))}
              </>
            )}
            <PointMarks s={s} pts={DB_PTS} labels={cur.labels} status={cur.status} />
            {cur.cur >= 0 && <circle cx={s.x(DB_PTS[cur.cur].x)} cy={s.y(DB_PTS[cur.cur].y)} r={8} fill="none" stroke={C.ink} strokeWidth={2} />}
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Visited" value={`${visited}/${DB_PTS.length}`} />
        <Readout label="Clusters so far" value={String(clusters)} />
        <Readout label="Core / border" value={`${count(1)} / ${count(2)}`} />
        <Readout label="Noise" value={String(count(3))} color={C.red} />
      </Readouts>
      <Narration>{cur.msg}</Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// Agglomerative clustering + dendrogram
// ------------------------------------------------------------------

const AG_PTS: Pt[] = [
  // left tight group
  { x: -3.0, y: 1.0 }, { x: -2.6, y: 1.4 }, { x: -2.4, y: 0.8 }, { x: -3.2, y: 0.4 }, { x: -2.7, y: 0.6 },
  // right tight group
  { x: 2.6, y: 1.2 }, { x: 3.0, y: 0.7 }, { x: 2.4, y: 0.5 }, { x: 3.2, y: 1.4 }, { x: 2.8, y: 0.2 },
  // elongated chain along the bottom
  { x: -2.0, y: -1.9 }, { x: -1.2, y: -1.6 }, { x: -0.4, y: -1.9 }, { x: 0.4, y: -1.6 }, { x: 1.2, y: -1.9 }, { x: 2.0, y: -1.6 },
];

type Linkage = "single" | "complete" | "average" | "ward";
type Merge = { a: number; b: number; h: number; members: number[] };

function agglo(pts: readonly Pt[], link: Linkage): Merge[] {
  const n = pts.length;
  let cl: { id: number; m: number[] }[] = pts.map((_, i) => ({ id: i, m: [i] }));
  const out: Merge[] = [];
  const D = (A: number[], B: number[]): number => {
    if (link === "ward") {
      const ca = { x: A.reduce((s, i) => s + pts[i].x, 0) / A.length, y: A.reduce((s, i) => s + pts[i].y, 0) / A.length };
      const cb = { x: B.reduce((s, i) => s + pts[i].x, 0) / B.length, y: B.reduce((s, i) => s + pts[i].y, 0) / B.length };
      return Math.sqrt((2 * A.length * B.length) / (A.length + B.length)) * dist(ca, cb);
    }
    let mn = Infinity;
    let mx = 0;
    let sum = 0;
    for (const i of A)
      for (const j of B) {
        const d = dist(pts[i], pts[j]);
        mn = Math.min(mn, d);
        mx = Math.max(mx, d);
        sum += d;
      }
    return link === "single" ? mn : link === "complete" ? mx : sum / (A.length * B.length);
  };
  let next = n;
  while (cl.length > 1) {
    let bi = 0;
    let bj = 1;
    let bd = Infinity;
    for (let i = 0; i < cl.length; i++)
      for (let j = i + 1; j < cl.length; j++) {
        const d = D(cl[i].m, cl[j].m);
        if (d < bd) {
          bd = d;
          bi = i;
          bj = j;
        }
      }
    const merged = { id: next++, m: [...cl[bi].m, ...cl[bj].m] };
    out.push({ a: cl[bi].id, b: cl[bj].id, h: bd, members: merged.m });
    cl = cl.filter((_, k) => k !== bi && k !== bj);
    cl.push(merged);
  }
  return out;
}

const LINK_NOTE: Record<Linkage, string> = {
  single: "Distance between two clusters = their closest pair of points. One thin bridge of points is enough to join clusters. This is called chaining: it follows long shapes, but noise can mislead it.",
  complete: "Distance = the farthest pair. Clusters must stay tight, so long chains can get cut into pieces.",
  average: "Distance = the average over all pairs, one point from each cluster (also called UPGMA). In between single and complete.",
  ward: "Join the pair that increases the spread inside clusters the least. Like a tree version of k-means: it favours round clusters of similar size.",
};

const DW = 580;
const DH = 330;
const DML = 42;
const DMR = 12;
const DMT = 14;
const DMB = 30;

export function LinkageDendrogram() {
  const n = AG_PTS.length;
  const [link, setLink] = useState<Linkage>("single");
  const merges = useMemo(() => agglo(AG_PTS, link), [link]);
  const st = useStepper(n, { interval: 650, initial: n - 3 });
  const k = Math.min(st.i, n - 1); // merges performed
  const maxH = merges[merges.length - 1].h * 1.06;

  // leaf order from the root, and node x positions
  const { leafX, nodeX } = useMemo(() => {
    const order: number[] = [];
    const walk = (id: number) => {
      if (id < n) order.push(id);
      else {
        walk(merges[id - n].a);
        walk(merges[id - n].b);
      }
    };
    walk(2 * n - 2);
    const lx = new Array<number>(n).fill(0);
    order.forEach((leaf, pos) => (lx[leaf] = pos));
    const nx: number[] = [...lx];
    merges.forEach((m, j) => (nx[n + j] = (nx[m.a] + nx[m.b]) / 2));
    return { leafX: lx, nodeX: nx };
  }, [merges, n]);

  // cluster labels after k merges
  const state = useMemo(() => {
    const comp = Array.from({ length: n }, (_, i) => i);
    for (let j = 0; j < k; j++) for (const m of merges[j].members) comp[m] = n + j;
    const ids = Array.from(new Set(comp));
    const compact = new Map(ids.map((id, q) => [id, q]));
    const labels = comp.map((c) => compact.get(c)!);
    const size = new Array<number>(ids.length).fill(0);
    labels.forEach((l) => size[l]++);
    const color = new Map<number, string>();
    let nxt = 0;
    labels.forEach((l) => {
      if (size[l] >= 2 && !color.has(l)) color.set(l, cc(nxt++));
    });
    return { labels, size, color, K: ids.length };
  }, [k, merges, n]);

  const sil = state.K >= 2 && state.K <= n - 1 ? meanSilhouette(AG_PTS, state.labels) : NaN;
  const px = (pos: number) => Math.round((DML + ((pos + 0.5) / n) * (DW - DML - DMR)) * 100) / 100;
  const py = (h: number) => Math.round((DH - DMB - (h / maxH) * (DH - DMT - DMB)) * 100) / 100;
  const lo = k > 0 ? merges[k - 1].h : 0;
  const hi = k < merges.length ? merges[k].h : maxH;
  const cutY = py((lo + hi) / 2);
  const colorOfLeaf = (leaf: number) => state.color.get(state.labels[leaf]) ?? GREY;

  const setFromPointer = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const yv = ((e.clientY - r.top) / r.height) * DH;
    const h = ((DH - DMB - yv) / (DH - DMT - DMB)) * maxH;
    let q = 0;
    while (q < merges.length && merges[q].h <= h) q++;
    st.set(q);
  };

  const last = k > 0 ? merges[k - 1] : null;
  const sizeOf = (id: number) => (id < n ? 1 : merges[id - n].members.length);

  return (
    <Figure
      title="Building the tree of joins"
      caption="Every point starts alone, and the two closest clusters are joined again and again. Drag the dashed cut line (or step through the joins) and read off the clusters. The linkage rule decides what 'closest' means."
      controls={
        <>
          <Segmented
            label="Linkage"
            value={link}
            onChange={(v) => {
              setLink(v as Linkage);
              st.set(n - 3);
            }}
            options={[
              { value: "single", label: "Single" },
              { value: "complete", label: "Complete" },
              { value: "average", label: "Average" },
              { value: "ward", label: "Ward" },
            ]}
          />
          <div className="mt-2">
            <StepControls stepper={st} />
          </div>
        </>
      }
      layout="side"
    >
      <div>
        <div className="min-w-0">
          <svg
            viewBox={`0 0 ${DW} ${DH}`}
            className="w-full cursor-row-resize select-none"
            style={{ touchAction: "pan-x" }}
            role="img"
            aria-label="Tree of joins (dendrogram) with a draggable cut line"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setFromPointer(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) setFromPointer(e);
            }}
          >
            <line x1={DML} y1={DH - DMB} x2={DW - DMR} y2={DH - DMB} stroke={C.grid} />
            <line x1={DML} y1={DMT} x2={DML} y2={DH - DMB} stroke={C.grid} />
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const h = f * maxH;
              return (
                <g key={f}>
                  <line x1={DML - 4} y1={py(h)} x2={DML} y2={py(h)} stroke={C.muted} />
                  <text x={DML - 7} y={py(h) + 4} textAnchor="end" fontSize={11} fill={C.muted}>{h.toFixed(1)}</text>
                </g>
              );
            })}
            <text x={12} y={DMT + 4} fontSize={11} fill={C.muted}>join height</text>
            {merges.map((m, j) => {
              const ya = m.a < n ? 0 : merges[m.a - n].h;
              const yb = m.b < n ? 0 : merges[m.b - n].h;
              const done = j < k;
              const col = done ? colorOfLeaf(m.members[0]) : C.faint;
              const d = `M ${px(nodeX[m.a])} ${py(ya)} V ${py(m.h)} H ${px(nodeX[m.b])} V ${py(yb)}`;
              return <path key={j} d={d} fill="none" stroke={col} strokeWidth={done ? 2.4 : 1.4} strokeDasharray={done ? undefined : "3 3"} opacity={done ? 1 : 0.7} />;
            })}
            {leafX.map((pos, leaf) => (
              <text key={leaf} x={px(pos)} y={DH - DMB + 15} textAnchor="middle" fontSize={11} fontWeight={600} fill={colorOfLeaf(leaf)}>{leaf}</text>
            ))}
            <line x1={DML} y1={cutY} x2={DW - DMR} y2={cutY} stroke={C.ink} strokeWidth={1.8} strokeDasharray="6 4" />
            <circle cx={DW - DMR - 8} cy={cutY} r={7} fill={C.ink} />
            <text x={DW - DMR - 14} y={cutY - 8} textAnchor="end" fontSize={11} fontWeight={600} fill={C.ink}>cut: {state.K} clusters</text>
          </svg>
        </div>
        <Plot x={[-4, 4]} y={[-2.8, 2.2]} equal axes="none" width={580} height={260} ariaLabel="Points colored by the clusters at the current cut">
          {(s) => (
            <>
              {AG_PTS.map((p, i) => {
                const col = colorOfLeaf(i);
                return (
                  <g key={i}>
                    <circle cx={s.x(p.x)} cy={s.y(p.y)} r={10} fill={col} stroke="#ffffff" strokeWidth={1} />
                    <text x={s.x(p.x)} y={s.y(p.y) + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={textOn(col)}>{i}</text>
                  </g>
                );
              })}
            </>
          )}
        </Plot>
        <Readouts cols={3}>
          <Readout label="Joins done" value={`${k}/${n - 1}`} />
          <Readout label="Clusters" value={String(state.K)} />
          <Readout label="Mean silhouette" value={Number.isNaN(sil) ? "n/a" : fmt(sil, 2)} sub="Euclidean" />
        </Readouts>
        <Narration>
          {last
            ? `Join ${k}: a cluster of ${sizeOf(last.a)} and a cluster of ${sizeOf(last.b)} join at height ${fmt(last.h, 2)}. `
            : "Every point is its own cluster. "}
          {LINK_NOTE[link]}
        </Narration>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// k-means vs DBSCAN vs GMM
// ------------------------------------------------------------------

type Dataset = "moons" | "stripes" | "density";

const CMP_DATA: Record<Dataset, LPt[]> = {
  moons: moons(21, 150, 0.07),
  stripes: blobs(5, [
    { cx: 0, cy: -1.7, n: 55, c: 0, sx: 1.5, sy: 0.3, rho: 0.85 },
    { cx: 0, cy: 0, n: 55, c: 1, sx: 1.5, sy: 0.3, rho: 0.85 },
    { cx: 0, cy: 1.7, n: 55, c: 2, sx: 1.5, sy: 0.3, rho: 0.85 },
  ]),
  density: blobs(9, [
    { cx: -2.6, cy: -1.2, n: 70, c: 0, sd: 0.3 },
    { cx: 2.2, cy: -1.2, n: 50, c: 1, sd: 0.55 },
    { cx: 0, cy: 2.4, n: 40, c: 2, sd: 0.9 },
  ]),
};
const CMP_K: Record<Dataset, number> = { moons: 2, stripes: 3, density: 3 };
const CMP_EPS: Record<Dataset, number> = { moons: 0.2, stripes: 0.35, density: 0.4 };

type Comp = { w: number; mx: number; my: number; sxx: number; sxy: number; syy: number };

function gmmFit(pts: readonly Pt[], k: number, init: readonly number[]): { resp: number[][]; comps: Comp[] } {
  const n = pts.length;
  let resp: number[][] = pts.map((_, i) => Array.from({ length: k }, (_, j) => (init[i] === j ? 1 : 0)));
  let comps: Comp[] = [];
  const mstep = () => {
    comps = [];
    for (let j = 0; j < k; j++) {
      let nk = 0;
      let mx = 0;
      let my = 0;
      for (let i = 0; i < n; i++) {
        nk += resp[i][j];
        mx += resp[i][j] * pts[i].x;
        my += resp[i][j] * pts[i].y;
      }
      nk = Math.max(nk, 1e-9);
      mx /= nk;
      my /= nk;
      let sxx = 0;
      let sxy = 0;
      let syy = 0;
      for (let i = 0; i < n; i++) {
        const dx = pts[i].x - mx;
        const dy = pts[i].y - my;
        sxx += resp[i][j] * dx * dx;
        sxy += resp[i][j] * dx * dy;
        syy += resp[i][j] * dy * dy;
      }
      comps.push({ w: nk / n, mx, my, sxx: sxx / nk + 1e-3, sxy: sxy / nk, syy: syy / nk + 1e-3 });
    }
  };
  mstep();
  for (let it = 0; it < 60; it++) {
    resp = pts.map((p) => {
      const lp = comps.map((c) => {
        const det = c.sxx * c.syy - c.sxy * c.sxy;
        const dx = p.x - c.mx;
        const dy = p.y - c.my;
        const maha = (c.syy * dx * dx - 2 * c.sxy * dx * dy + c.sxx * dy * dy) / det;
        return Math.log(c.w) - Math.log(2 * Math.PI) - 0.5 * Math.log(det) - 0.5 * maha;
      });
      const mxv = Math.max(...lp);
      const e = lp.map((v) => Math.exp(v - mxv));
      const z = e.reduce((a, b) => a + b, 0);
      return e.map((v) => v / z);
    });
    mstep();
  }
  return { resp, comps };
}

function ellipse(c: Comp, nsig = 2): [number, number][] {
  const tr = (c.sxx + c.syy) / 2;
  const disc = Math.sqrt(((c.sxx - c.syy) / 2) ** 2 + c.sxy ** 2);
  const l1 = tr + disc;
  const l2 = Math.max(tr - disc, 1e-9);
  const th = 0.5 * Math.atan2(2 * c.sxy, c.sxx - c.syy);
  const out: [number, number][] = [];
  for (let q = 0; q <= 48; q++) {
    const t = (q / 48) * 2 * Math.PI;
    const a = nsig * Math.sqrt(l1) * Math.cos(t);
    const b = nsig * Math.sqrt(l2) * Math.sin(t);
    out.push([c.mx + a * Math.cos(th) - b * Math.sin(th), c.my + a * Math.sin(th) + b * Math.cos(th)]);
  }
  return out;
}

export function MethodShowdown() {
  const [ds, setDs] = useState<Dataset>("moons");
  const [k, setK] = useState(2);
  const [eps, setEps] = useState(0.2);
  const pts = CMP_DATA[ds];
  const truth = useMemo(() => pts.map((p) => p.c), [pts]);
  const bb = useMemo(() => bounds(pts), [pts]);

  const km = useMemo(() => kmeansBest(pts, k, 3, 6).labels, [pts, k]);
  const gm = useMemo(() => gmmFit(pts, k, km), [pts, k, km]);
  const gmLabels = useMemo(() => gm.resp.map((r) => r.indexOf(Math.max(...r))), [gm]);
  const db = useMemo(() => dbscanFinal(pts, eps, 5), [pts, eps]);

  const scores = [
    { name: "k-means", ari: ari(km, truth), sil: meanSilhouette(pts, km) },
    { name: "DBSCAN", ari: ari(db.labels, truth), sil: meanSilhouette(pts, db.labels) },
    { name: "GMM (full covariance)", ari: ari(gmLabels, truth), sil: meanSilhouette(pts, gmLabels) },
  ];
  const best = scores.reduce((a, b) => (b.ari > a.ari ? b : a));
  const nNoise = db.labels.filter((l) => l === -1).length;
  const nDb = Math.max(-1, ...db.labels) + 1;

  const pick = (d: string) => {
    const v = d as Dataset;
    setDs(v);
    setK(CMP_K[v]);
    setEps(CMP_EPS[v]);
  };

  return (
    <Figure
      title="Who wins where: k-means vs DBSCAN vs GMM"
      caption="Same points, three methods. ARI compares each result with the true shapes (1 = perfect, about 0 = random). Silhouette never sees the true shapes and can reward a wrong round answer. GMM colors mix by each point's shares; each ellipse marks 2 spreads (2 sigma) from a bell's centre."
      controls={
        <>
          <Segmented
            label="Dataset"
            value={ds}
            onChange={pick}
            options={[
              { value: "moons", label: "Two moons" },
              { value: "stripes", label: "Tilted stripes" },
              { value: "density", label: "Different densities" },
            ]}
          />
          <div className="mt-2">
            <ControlGrid cols={2}>
              <Slider label="k (k-means, GMM)" value={k} onChange={setK} min={2} max={5} step={1} />
              <Slider label="eps (DBSCAN, minPts = 5)" value={eps} onChange={setEps} min={0.1} max={0.9} step={0.01} format={(v) => v.toFixed(2)} />
            </ControlGrid>
          </div>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-3">
        <div>
          <div className="mb-1 text-center text-xs font-semibold" style={{ color: C.muted }}>k-means</div>
          <Plot x={bb.x} y={bb.y} equal axes="none" width={340} height={290} ariaLabel="k-means result">
            {(s) => (
              <>
                {pts.map((p, i) => (
                  <circle key={i} cx={s.x(p.x)} cy={s.y(p.y)} r={3.6} fill={cc(km[i])} stroke="#ffffff" strokeWidth={0.6} />
                ))}
              </>
            )}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-center text-xs font-semibold" style={{ color: C.muted }}>DBSCAN</div>
          <Plot x={bb.x} y={bb.y} equal axes="none" width={340} height={290} ariaLabel="DBSCAN result">
            {(s) => <PointMarks s={s} pts={pts} labels={db.labels} r={3.6} />}
          </Plot>
        </div>
        <div>
          <div className="mb-1 text-center text-xs font-semibold" style={{ color: C.muted }}>Gaussian mixture (EM)</div>
          <Plot x={bb.x} y={bb.y} equal axes="none" width={340} height={290} ariaLabel="Gaussian mixture result">
            {(s) => (
              <>
                {pts.map((p, i) => (
                  <circle key={i} cx={s.x(p.x)} cy={s.y(p.y)} r={3.6} fill={softColor(gm.resp[i])} stroke="#ffffff" strokeWidth={0.6} />
                ))}
                {gm.comps.map((c, j) => (
                  <Polyline s={s} key={j} points={ellipse(c)} color={cc(j)} />
                ))}
              </>
            )}
          </Plot>
        </div>
      </div>
      <Readouts cols={3}>
        {scores.map((r) => (
          <Readout
            key={r.name}
            label={r.name}
            value={`ARI ${fmt(r.ari, 2)}`}
            sub={`silhouette ${Number.isNaN(r.sil) ? "n/a" : fmt(r.sil, 2)}${r.name === "DBSCAN" ? `, ${nDb} clusters, ${nNoise} noise` : ""}`}
            color={r.name === best.name ? C.green : undefined}
          />
        ))}
      </Readouts>
      <Narration>
        Closest match to the true shapes: <b>{best.name}</b>. Try a tiny or huge eps, or change k. k-means and GMM use the k you give them; DBSCAN finds the number of groups from how crowded the points are.
      </Narration>
    </Figure>
  );
}

// ------------------------------------------------------------------
// k-distance plot for choosing eps
// ------------------------------------------------------------------

function kDistances(pts: readonly Pt[], minPts: number): number[] {
  return pts
    .map((p) => {
      const ds = pts.map((q) => dist(p, q)).sort((a, b) => a - b);
      return ds[Math.min(minPts - 1, ds.length - 1)];
    })
    .sort((a, b) => a - b);
}

function kneeIndex(ys: readonly number[]): number {
  const n = ys.length;
  const lo = ys[0];
  const hi = ys[n - 1];
  let best = 0;
  let bv = -Infinity;
  ys.forEach((y, i) => {
    const v = i / (n - 1) - (y - lo) / (hi - lo || 1);
    if (v > bv) {
      bv = v;
      best = i;
    }
  });
  return best;
}

export function KDistanceChooser() {
  const [minPts, setMinPts] = useState(4);
  const [eps, setEps] = useState(0.2);
  const kd = useMemo(() => kDistances(DB_PTS, minPts), [minPts]);
  const knee = useMemo(() => kneeIndex(kd), [kd]);
  const fin = useMemo(() => dbscanFinal(DB_PTS, eps, minPts), [eps, minPts]);
  const nCore = fin.status.filter((v) => v === 1).length;
  const nClusters = Math.max(-1, ...fin.labels) + 1;
  const nNoise = fin.labels.filter((l) => l === -1).length;
  const ymax = Math.ceil(Math.max(...kd) * 10) / 10 + 0.05;

  return (
    <Figure
      title="Choosing eps with a k-distance plot"
      caption={`Each point's distance to its minPts-th nearest point (itself counts as the first), sorted. A point is core exactly when its value is at most eps (the orange line). Look for the knee: before it points sit in crowded places, after it the distances shoot up.`}
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider label="minPts" value={minPts} onChange={setMinPts} min={2} max={10} step={1} />
            <Slider label="eps" value={eps} onChange={setEps} min={0.05} max={0.6} step={0.01} format={(v) => v.toFixed(2)} />
          </ControlGrid>
          <div className="mt-2">
            <Button size="sm" variant="secondary" onClick={() => setEps(Math.round(kd[knee] * 100) / 100)}>Snap eps to the knee ({fmt(kd[knee], 2)})</Button>
          </div>
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Plot x={[0, kd.length]} y={[0, ymax]} axes="frame" grid width={400} height={300} xLabel="points, sorted by distance" yLabel={`distance to ${minPts}th neighbour`} ariaLabel="Sorted k-distance plot">
          {(s) => (
            <>
              <Polyline s={s} points={kd.map((v, i) => [i + 0.5, v] as [number, number])} color={C.blue} />
              <HLine y={eps} s={s} color={C.orange} />
              <Dot s={s} x={knee + 0.5} y={kd[knee]} r={6} color={C.magenta} title="knee" />
            </>
          )}
        </Plot>
        <Plot x={DB_BOUNDS.x} y={DB_BOUNDS.y} equal axes="none" width={400} height={300} ariaLabel="DBSCAN result at the chosen eps">
          {(s) => <PointMarks s={s} pts={DB_PTS} labels={fin.labels} status={fin.status} r={4.2} />}
        </Plot>
      </div>
      <Readouts cols={4}>
        <Readout label="Core points" value={`${nCore}/${DB_PTS.length}`} />
        <Readout label="Clusters" value={String(nClusters)} />
        <Readout label="Noise" value={String(nNoise)} color={C.red} />
        <Readout label="Knee eps" value={fmt(kd[knee], 2)} color={C.magenta} />
      </Readouts>
    </Figure>
  );
}
