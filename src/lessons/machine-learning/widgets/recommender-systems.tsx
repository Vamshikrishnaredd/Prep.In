"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { useInterval } from "@/components/viz/stepper";
import { Dot, Label, Legend, Plot, Polyline, Rect } from "@/components/viz/plot";
import { Heatmap } from "@/components/viz/matrix";
import { C, diverging, seq, textOn } from "@/components/viz/colors";
import { mulberry32, randn } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* Shared synthetic data: 10 users x 12 movies, two hidden genres      */
/* ------------------------------------------------------------------ */

const NU = 10;
const NM = 12;
const MOVIES = [
  "Starfall",
  "Iron Pursuit",
  "Nova Raiders",
  "Cyber Heist",
  "Orbit Zero",
  "Dark Matter",
  "Paris Letters",
  "Last Waltz",
  "Summer Vows",
  "Quiet Harbor",
  "Autumn Hearts",
  "Still Water",
];
const GENRE = MOVIES.map((_, m) => (m < 6 ? 0 : 1));
const GENRE_NAMES = ["Sci-fi / action", "Romance / drama"];
const GENRE_COLORS = [C.blue, C.orange];
const MISSING_BG = "#d9d9de";

type Rating = { u: number; m: number; r: number };

function buildData() {
  const rng = mulberry32(2024);
  const taste: number[] = [];
  for (let u = 0; u < NU; u++) taste.push((u < 5 ? 1 : -1) * (0.45 + 0.55 * rng()));
  const quality: number[] = [];
  for (let m = 0; m < NM; m++) quality.push(rng() * 2 - 1);
  const full: number[][] = [];
  const obs: boolean[][] = [];
  const held: boolean[][] = [];
  const train: Rating[] = [];
  const test: Rating[] = [];
  for (let u = 0; u < NU; u++) {
    full.push([]);
    obs.push([]);
    held.push([]);
    for (let m = 0; m < NM; m++) {
      const g = m < 6 ? 1 : -1;
      const strength = 0.7 + (0.3 * ((m * 7) % 5)) / 4;
      const raw = 3.1 + 1.5 * taste[u] * g * strength + 0.45 * quality[m] + 0.45 * randn(rng);
      const r = Math.max(1, Math.min(5, Math.round(raw)));
      full[u].push(r);
      const o = rng() < 0.6;
      obs[u].push(o);
      const h = o && rng() < 0.18;
      held[u].push(h);
      if (o) (h ? test : train).push({ u, m, r });
    }
  }
  return { taste, full, obs, held, train, test };
}

const DATA = buildData();
const FULL = DATA.full;
const OBS = DATA.obs;
const HELD = DATA.held;
const TRAIN = DATA.train;
const TEST = DATA.test;
const TASTE = DATA.taste;
const MU = TRAIN.reduce((s, x) => s + x.r, 0) / TRAIN.length;
const BASELINE_RMSE = Math.sqrt(TEST.reduce((s, x) => s + (x.r - MU) ** 2, 0) / TEST.length);

const USER_MEAN: number[] = FULL.map((row, u) => {
  let s = 0;
  let n = 0;
  for (let m = 0; m < NM; m++) {
    if (OBS[u][m]) {
      s += row[m];
      n++;
    }
  }
  return n ? s / n : MU;
});
const ITEM_MEAN: number[] = MOVIES.map((_, m) => {
  let s = 0;
  let n = 0;
  for (let u = 0; u < NU; u++) {
    if (OBS[u][m]) {
      s += FULL[u][m];
      n++;
    }
  }
  return n ? s / n : MU;
});

type Sim = { sim: number; n: number };
type SimMode = "raw" | "adj";

function simOf(i: number, j: number, mode: SimMode): Sim {
  let dot = 0;
  let ni = 0;
  let nj = 0;
  let n = 0;
  for (let u = 0; u < NU; u++) {
    const oi = OBS[u][i];
    const oj = OBS[u][j];
    if (oi && oj) n++;
    if (mode === "raw") {
      const x = oi ? FULL[u][i] : 0;
      const y = oj ? FULL[u][j] : 0;
      dot += x * y;
      ni += x * x;
      nj += y * y;
    } else if (oi && oj) {
      const x = FULL[u][i] - USER_MEAN[u];
      const y = FULL[u][j] - USER_MEAN[u];
      dot += x * y;
      ni += x * x;
      nj += y * y;
    }
  }
  const ok = ni > 0 && nj > 0 && (mode === "raw" || n >= 2);
  return { sim: ok ? dot / Math.sqrt(ni * nj) : NaN, n };
}

const SIMS: Record<SimMode, Sim[][]> = {
  raw: MOVIES.map((_, i) => MOVIES.map((__, j) => simOf(i, j, "raw"))),
  adj: MOVIES.map((_, i) => MOVIES.map((__, j) => simOf(i, j, "adj"))),
};

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

/* ------------------------------------------------------------------ */
/* Figure 1: the matrix, a "you" row and item-based recommendations    */
/* ------------------------------------------------------------------ */

type Rec = { m: number; pred: number; pop: number; why: { j: number; w: number } | null };

function recommend(you: number[]): Rec[] {
  const out: Rec[] = [];
  for (let i = 0; i < NM; i++) {
    if (you[i] > 0) continue;
    const cands: { j: number; s: number }[] = [];
    for (let j = 0; j < NM; j++) {
      if (you[j] > 0 && Number.isFinite(SIMS.adj[i][j].sim)) cands.push({ j, s: SIMS.adj[i][j].sim });
    }
    cands.sort((a, b) => b.s - a.s);
    const top = cands.slice(0, 5);
    let num = 0;
    let den = 0;
    let why: { j: number; w: number } | null = null;
    for (const c of top) {
      const contrib = c.s * (you[c.j] - ITEM_MEAN[c.j]);
      num += contrib;
      den += Math.abs(c.s);
      if (!why || Math.abs(contrib) > Math.abs(why.w)) why = { j: c.j, w: contrib };
    }
    const pred = den > 0 ? clamp(ITEM_MEAN[i] + num / den, 1, 5) : ITEM_MEAN[i];
    out.push({ m: i, pred, pop: ITEM_MEAN[i], why });
  }
  out.sort((a, b) => b.pred - a.pred);
  return out;
}

function MovieHeader() {
  return (
    <tr>
      <th />
      {MOVIES.map((t, m) => (
        <th key={m} className="p-0 align-bottom font-normal">
          <div
            className="mx-auto h-24 w-8 pb-1 text-[11px] whitespace-nowrap"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", color: C.muted }}
          >
            {`${m + 1}. ${t}`}
          </div>
        </th>
      ))}
    </tr>
  );
}

export function RatingMatrix() {
  const [you, setYou] = useState<number[]>(() =>
    MOVIES.map((_, m) => (m === 0 ? 5 : m === 1 ? 4 : m === 6 ? 1 : 0)),
  );
  const recs = useMemo(() => recommend(you), [you]);
  const nRated = you.filter((v) => v > 0).length;
  const cycle = (m: number) => setYou((y) => y.map((v, i) => (i === m ? (v + 1) % 6 : v)));
  const density = (TRAIN.length + TEST.length) / (NU * NM);

  return (
    <Figure
      title="Ten people, twelve movies, and your row"
      caption="Tap a box in the You row to change your rating: ? then 1 to 5, then ? again. Picks come from movies similar to the ones you rated, judged by the other ten people."
      controls={
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setYou(MOVIES.map(() => 0))}>
            Clear my row
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setYou(MOVIES.map((_, m) => (m === 6 ? 5 : m === 8 ? 5 : m === 0 ? 1 : 0)))}
          >
            Be a romance fan
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setYou(MOVIES.map((_, m) => (m === 0 ? 5 : m === 1 ? 4 : m === 6 ? 1 : 0)))}
          >
            Be a sci-fi fan
          </Button>
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="border-separate border-spacing-0.5 text-xs">
          <thead>
            <MovieHeader />
          </thead>
          <tbody>
            {FULL.map((row, u) => (
              <tr key={u}>
                <td className="pr-2 text-right" style={{ color: C.muted }}>
                  {`u${u + 1}`}
                </td>
                {row.map((r, m) => {
                  const bg = OBS[u][m] ? seq((r - 1) / 4) : MISSING_BG;
                  return (
                    <td key={m} className="p-0">
                      <div
                        className="flex h-7 w-8 items-center justify-center rounded-sm tabular-nums"
                        style={{ backgroundColor: bg, color: OBS[u][m] ? textOn(bg) : C.muted }}
                      >
                        {OBS[u][m] ? r : "?"}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <td className="pr-2 pt-1 text-right font-semibold">You</td>
              {you.map((r, m) => {
                const bg = r > 0 ? seq((r - 1) / 4) : "transparent";
                return (
                  <td key={m} className="p-0 pt-1">
                    <button
                      type="button"
                      onClick={() => cycle(m)}
                      aria-label={`Rate ${MOVIES[m]}, currently ${r > 0 ? r : "unrated"}`}
                      className="flex h-7 w-8 cursor-pointer items-center justify-center rounded-sm border border-dashed tabular-nums"
                      style={{
                        backgroundColor: bg,
                        borderColor: r > 0 ? bg : C.muted,
                        color: r > 0 ? textOn(bg) : C.muted,
                      }}
                    >
                      {r > 0 ? r : "?"}
                    </button>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs" style={{ color: C.muted }}>
        {`Only ${(density * 100).toFixed(0)}% of the boxes for the ten people are filled. Real systems are often 99.9% empty or more, so a model has to guess from very little.`}
      </p>

      <div className="mt-4">
        <div className="mb-1 text-sm font-semibold">
          {nRated === 0 ? "Rate at least one movie to get your own picks" : "Recommended for you (guessed rating)"}
        </div>
        {nRated > 0 && (
          <div className="space-y-1">
            {recs.map((r, idx) => (
              <div key={r.m} className="flex items-center gap-2 text-sm">
                <span className="w-28 shrink-0 truncate">{MOVIES[r.m]}</span>
                <div className="relative h-4 flex-1 rounded-sm" style={{ backgroundColor: C.grid }}>
                  <div
                    className="absolute inset-y-0 left-0 rounded-sm"
                    style={{
                      width: `${(((r.pred - 1) / 4) * 100).toFixed(2)}%`,
                      backgroundColor: idx < 3 ? C.green : C.faint,
                    }}
                  />
                  <div
                    className="absolute inset-y-[-2px] w-0.5"
                    style={{ left: `${(((r.pop - 1) / 4) * 100).toFixed(2)}%`, backgroundColor: C.ink }}
                    title={`Average rating ${r.pop.toFixed(2)}`}
                  />
                </div>
                <span className="w-10 text-right tabular-nums">{r.pred.toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
        {nRated > 0 && recs[0] && (
          <p className="mt-2 text-xs" style={{ color: C.muted }}>
            {`Dark tick = the movie's plain average rating (how popular it is). Top pick is ${MOVIES[recs[0].m]}${
              recs[0].why
                ? `, mostly because of your rating of ${MOVIES[recs[0].why.j]} (similarity ${SIMS.adj[recs[0].m][recs[0].why.j].sim.toFixed(2)}).`
                : "."
            }`}
          </p>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: item-item cosine similarity                               */
/* ------------------------------------------------------------------ */

export function ItemSimilarity() {
  const [sel, setSel] = useState(0);
  const [mode, setMode] = useState<SimMode>("adj");
  const [reveal, setReveal] = useState(false);

  const rows = useMemo(() => {
    const list: { j: number; sim: number; n: number }[] = [];
    for (let j = 0; j < NM; j++) {
      if (j === sel) continue;
      const s = SIMS[mode][sel][j];
      list.push({ j, sim: s.sim, n: s.n });
    }
    list.sort((a, b) => (Number.isFinite(b.sim) ? b.sim : -9) - (Number.isFinite(a.sim) ? a.sim : -9));
    return list;
  }, [sel, mode]);

  let same = 0;
  let nSame = 0;
  let other = 0;
  let nOther = 0;
  for (const r of rows) {
    if (!Number.isFinite(r.sim)) continue;
    if (GENRE[r.j] === GENRE[sel]) {
      same += r.sim;
      nSame++;
    } else {
      other += r.sim;
      nOther++;
    }
  }

  return (
    <Figure
      title="Which movies are alike?"
      caption="Pick a movie. Each bar is the similarity between its column of ratings and another movie's column. Switch to raw cosine to see what goes wrong when ? counts as 0 and nobody's average is taken away."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Similarity"
            value={mode}
            onChange={(v) => setMode(v as SimMode)}
            options={[
              { value: "adj", label: "Adjusted (averages removed)" },
              { value: "raw", label: "Raw (? = 0)" },
            ]}
          />
          <Toggle label="Show the true genres" checked={reveal} onChange={setReveal} />
        </ControlGrid>
      }
    >
      <div className="mb-3 flex flex-wrap gap-1.5">
        {MOVIES.map((t, m) => (
          <button
            key={m}
            type="button"
            onClick={() => setSel(m)}
            className="cursor-pointer rounded-full border px-2.5 py-0.5 text-xs"
            style={{
              borderColor: m === sel ? C.ink : C.grid,
              backgroundColor: m === sel ? C.ink : "transparent",
              color: m === sel ? "#fff" : C.text,
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <Readouts cols={2}>
        <Readout label="Average, same genre" value={nSame ? (same / nSame).toFixed(2) : "n/a"} color={GENRE_COLORS[GENRE[sel]]} />
        <Readout label="Average, other genre" value={nOther ? (other / nOther).toFixed(2) : "n/a"} color={C.muted} />
      </Readouts>
      <div className="mt-3 space-y-1">
        {rows.map((r) => {
          const ok = Number.isFinite(r.sim);
          const w = ok ? Math.abs(r.sim) * 50 : 0;
          const color = reveal ? GENRE_COLORS[GENRE[r.j]] : r.sim >= 0 ? C.blue : C.red;
          return (
            <div key={r.j} className="flex items-center gap-2 text-sm">
              <span className="w-28 shrink-0 truncate">{MOVIES[r.j]}</span>
              <div className="relative h-4 flex-1 rounded-sm" style={{ backgroundColor: C.grid }}>
                <div className="absolute inset-y-0 w-px" style={{ left: "50%", backgroundColor: C.muted }} />
                {ok && (
                  <div
                    className="absolute inset-y-0 rounded-sm"
                    style={{
                      width: `${w.toFixed(2)}%`,
                      left: r.sim >= 0 ? "50%" : `${(50 - w).toFixed(2)}%`,
                      backgroundColor: color,
                    }}
                  />
                )}
              </div>
              <span className="w-12 text-right tabular-nums">{ok ? r.sim.toFixed(2) : "n/a"}</span>
              <span className="w-16 text-right text-xs tabular-nums" style={{ color: C.muted }}>
                {`${r.n} rated both`}
              </span>
            </div>
          );
        })}
      </div>
      {reveal && (
        <div className="mt-3">
          <Legend items={GENRE_NAMES.map((label, g) => ({ label, color: GENRE_COLORS[g] }))} />
        </div>
      )}
      <p className="mt-2 text-xs" style={{ color: C.muted }}>
        Watch the “rated both” count: a similarity built from two or three people is mostly luck. Real systems therefore pull such scores toward zero.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Matrix factorisation by SGD, shared by figures 3 and 4              */
/* ------------------------------------------------------------------ */

const MAX_EPOCH = 150;
const LR = 0.05;

type Model = { k: number; epoch: number; U: number[][]; V: number[][]; tr: number[]; te: number[] };

function dotVec(a: number[], b: number[]) {
  let s = 0;
  for (let f = 0; f < a.length; f++) s += a[f] * b[f];
  return s;
}

function rmseOn(U: number[][], V: number[][], set: Rating[]) {
  let s = 0;
  for (const x of set) s += (x.r - (MU + dotVec(U[x.u], V[x.m]))) ** 2;
  return Math.sqrt(s / set.length);
}

function initModel(k: number): Model {
  const rng = mulberry32(7 + k);
  const U: number[][] = [];
  const V: number[][] = [];
  for (let u = 0; u < NU; u++) U.push(Array.from({ length: k }, () => 0.3 * randn(rng)));
  for (let m = 0; m < NM; m++) V.push(Array.from({ length: k }, () => 0.3 * randn(rng)));
  return { k, epoch: 0, U, V, tr: [rmseOn(U, V, TRAIN)], te: [rmseOn(U, V, TEST)] };
}

function stepModel(model: Model, lam: number): Model {
  const { k } = model;
  const U = model.U.map((r) => r.slice());
  const V = model.V.map((r) => r.slice());
  const rng = mulberry32(1000 + model.epoch);
  const order = TRAIN.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = order[i];
    order[i] = order[j];
    order[j] = t;
  }
  for (const idx of order) {
    const { u, m, r } = TRAIN[idx];
    const err = r - (MU + dotVec(U[u], V[m]));
    for (let f = 0; f < k; f++) {
      const uf = U[u][f];
      const vf = V[m][f];
      U[u][f] = uf + LR * (err * vf - lam * uf);
      V[m][f] = vf + LR * (err * uf - lam * vf);
    }
  }
  return {
    k,
    epoch: model.epoch + 1,
    U,
    V,
    tr: [...model.tr, rmseOn(U, V, TRAIN)],
    te: [...model.te, rmseOn(U, V, TEST)],
  };
}

function useMF(k0: number) {
  const [model, setModel] = useState<Model>(() => initModel(k0));
  const [lam, setLam] = useState(0.1);
  const [playing, setPlaying] = useState(false);
  const running = playing && model.epoch < MAX_EPOCH;
  useInterval(running, 50, () => setModel((m) => (m.epoch < MAX_EPOCH ? stepModel(m, lam) : m)));
  return {
    model,
    lam,
    setLam,
    running,
    toggle: () => setPlaying((p) => !p),
    step: () => {
      setPlaying(false);
      setModel((m) => (m.epoch < MAX_EPOCH ? stepModel(m, lam) : m));
    },
    reset: (k: number) => {
      setPlaying(false);
      setModel(initModel(k));
    },
  };
}

/* ------------------------------------------------------------------ */
/* Figure 3: live training, factor heatmaps and RMSE curves            */
/* ------------------------------------------------------------------ */

export function MFTrainer() {
  const mf = useMF(2);
  const { model, lam } = mf;
  const k = model.k;
  const trainCell = useMemo(() => {
    const g: number[][] = Array.from({ length: NU }, () => Array.from({ length: NM }, () => -1));
    for (const x of TRAIN) g[x.u][x.m] = x.r;
    return g;
  }, []);
  const pred = model.U.map((ur) => model.V.map((vm) => clamp(MU + dotVec(ur, vm), 1, 5)));
  const Vt = Array.from({ length: k }, (_, f) => model.V.map((v) => v[f]));
  let maxAbs = 0.5;
  for (const row of model.U) for (const v of row) maxAbs = Math.max(maxAbs, Math.abs(v));
  for (const row of model.V) for (const v of row) maxAbs = Math.max(maxAbs, Math.abs(v));
  const userLabels = Array.from({ length: NU }, (_, u) => `u${u + 1}`);
  const movieLabels = Array.from({ length: NM }, (_, m) => `${m + 1}`);
  const factorLabels = Array.from({ length: k }, (_, f) => `f${f + 1}`);
  const tr = model.tr[model.tr.length - 1];
  const te = model.te[model.te.length - 1];
  const bestTe = Math.min(...model.te);
  let note = "Press Train and watch both curves fall.";
  if (model.epoch > 0 && model.epoch < 8) note = "First rounds: the taste numbers are still close to their random start.";
  if (model.epoch >= 8) {
    if (te - tr > 0.35) note = "Overfitting: the miss on training ratings is far below the miss on hidden ones. Raise lambda or lower k.";
    else if (tr > 0.75) note = "Underfitting: even the training ratings are guessed badly. Lower lambda or raise k.";
    else note = "A healthy fit: both misses are close and well under the “guess the average” score.";
  }
  if (te > bestTe + 0.04 && model.epoch >= 30) note += " The miss on hidden ratings is climbing again, so stopping earlier would have helped.";

  return (
    <Figure
      title="The computer learns the taste numbers"
      caption="Each guess is mu (the average rating) plus a person's numbers times a movie's numbers. Ringed boxes are hidden from training, so they test the guesses. RMSE is the typical miss, in rating points."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider
              label="Taste numbers each (k)"
              value={k}
              onChange={(v) => mf.reset(Math.round(v))}
              min={1}
              max={8}
              step={1}
              format={(v) => `${v}`}
            />
            <Slider label="Penalty on big numbers (lambda)" value={lam} onChange={mf.setLam} min={0} max={1.5} step={0.01} format={(v) => v.toFixed(2)} />
          </ControlGrid>
          <div className="flex gap-2">
            <Button onClick={mf.toggle} disabled={model.epoch >= MAX_EPOCH}>
              {mf.running ? "Pause" : "Train"}
            </Button>
            <Button variant="secondary" onClick={mf.step} disabled={model.epoch >= MAX_EPOCH}>
              One round
            </Button>
            <Button variant="ghost" onClick={() => mf.reset(k)}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Round (epoch)" value={`${model.epoch}`} sub={`of ${MAX_EPOCH}`} />
        <Readout label="Training miss" value={tr.toFixed(2)} color={C.blue} />
        <Readout label="Hidden miss" value={te.toFixed(2)} color={C.orange} />
        <Readout label="Guess the average" value={BASELINE_RMSE.toFixed(2)} color={C.muted} />
      </Readouts>
      <p className="mt-2 text-sm">{note}</p>

      <div className="mt-4 flex flex-wrap items-start gap-x-4 gap-y-5 overflow-x-auto">
        <div>
          <div className="mb-1 text-xs font-semibold">Known ratings (training)</div>
          <Heatmap
            data={trainCell}
            color={(v) => (v < 0 ? MISSING_BG : seq((v - 1) / 4))}
            format={(v) => (v < 0 ? "?" : `${v}`)}
            rowLabels={userLabels}
            colLabels={movieLabels}
            cellSize={22}
            showValues
            highlight={(i, j) => HELD[i][j]}
          />
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold">Every box guessed</div>
          <Heatmap
            data={pred}
            color={(v) => seq((v - 1) / 4)}
            format={(v) => v.toFixed(1)}
            rowLabels={userLabels}
            colLabels={movieLabels}
            cellSize={22}
            showValues
            highlight={(i, j) => HELD[i][j]}
          />
        </div>
        <div>
          <div className="mb-1 text-xs font-semibold">{`People’s numbers, U (${k} each)`}</div>
          <Heatmap
            data={model.U}
            color={(v) => diverging(clamp(v / maxAbs, -1, 1))}
            format={(v) => v.toFixed(1)}
            rowLabels={userLabels}
            colLabels={factorLabels}
            cellSize={26}
            showValues
          />
          <div className="mb-1 mt-3 text-xs font-semibold">{`Movies’ numbers, Vᵀ (${k} each)`}</div>
          <Heatmap
            data={Vt}
            color={(v) => diverging(clamp(v / maxAbs, -1, 1))}
            format={(v) => v.toFixed(1)}
            rowLabels={factorLabels}
            colLabels={movieLabels}
            cellSize={22}
            showValues
          />
        </div>
      </div>

      <div className="mt-5">
        <Plot
          x={[0, MAX_EPOCH]}
          y={[0, 1.4]}
          ariaLabel="Typical miss on training and hidden ratings, round by round"
          height={240}
          xLabel="round (epoch)"
          yLabel="typical miss (RMSE)"
          axes="frame"
          grid
        >
          {(s) => (
            <>
              <Polyline s={s} points={model.tr.map((v, i) => [i, v] as [number, number])} color={C.blue} />
              <Polyline s={s} points={model.te.map((v, i) => [i, v] as [number, number])} color={C.orange} />
            </>
          )}
        </Plot>
        <Legend
          items={[
            { label: "Training ratings", color: C.blue },
            { label: "Hidden ratings", color: C.orange },
          ]}
        />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: the 2-D latent space, plus fold-in for a new user         */
/* ------------------------------------------------------------------ */

function foldIn(V: number[][], picks: number[], lam: number): [number, number] {
  let a = lam + 0.05;
  let b = 0;
  let c = lam + 0.05;
  let y0 = 0;
  let y1 = 0;
  for (let i = 0; i < picks.length; i++) {
    if (picks[i] === 0) continue;
    const p = V[i][0];
    const q = V[i][1];
    a += p * p;
    b += p * q;
    c += q * q;
    y0 += p * (picks[i] - MU);
    y1 += q * (picks[i] - MU);
  }
  const det = a * c - b * b;
  if (picks.every((x) => x === 0)) return [0, 0];
  return [(c * y0 - b * y1) / det, (a * y1 - b * y0) / det];
}

export function LatentMap() {
  const mf = useMF(2);
  const { model, lam } = mf;
  const [reveal, setReveal] = useState(false);
  const [picks, setPicks] = useState<number[]>(() => MOVIES.map(() => 0));
  const cyclePick = (m: number) => setPicks((p) => p.map((v, i) => (i === m ? (v === 0 ? 5 : v === 5 ? 1 : 0) : v)));
  const you = foldIn(model.V, picks, lam);
  const hasPicks = picks.some((x) => x !== 0);
  const youRecs = MOVIES.map((_, m) => ({ m, s: MU + you[0] * model.V[m][0] + you[1] * model.V[m][1] }))
    .filter((x) => picks[x.m] === 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3);
  const half = 0.07;

  return (
    <Figure
      title="A map of taste (k = 2)"
      caption="Squares are movies, circles are people. A person likes a movie when both lie in the same direction from the centre. Train, then show the genres the model was never told."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Penalty on big numbers (lambda)" value={lam} onChange={mf.setLam} min={0} max={1.5} step={0.01} format={(v) => v.toFixed(2)} />
            <Toggle label="Show true genres and tastes" checked={reveal} onChange={setReveal} />
          </ControlGrid>
          <div className="flex gap-2">
            <Button onClick={mf.toggle} disabled={model.epoch >= MAX_EPOCH}>
              {mf.running ? "Pause" : "Train"}
            </Button>
            <Button variant="secondary" onClick={mf.step} disabled={model.epoch >= MAX_EPOCH}>
              One round
            </Button>
            <Button variant="ghost" onClick={() => mf.reset(2)}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Plot
        x={[-2.5, 2.5]}
        y={[-2.5, 2.5]}
        equal
        grid
        axes="origin"
        height={380}
        ariaLabel="People and movies placed on a flat map by their two taste numbers"
      >
        {(s) => (
          <>
            {model.U.map((p, u) => (
              <g key={`u${u}`}>
                <Dot
                  s={s}
                  x={p[0]}
                  y={p[1]}
                  r={6}
                  color={reveal ? (TASTE[u] > 0 ? C.blue : C.orange) : C.muted}
                  title={`user ${u + 1}`}
                />
                <Label s={s} x={p[0]} y={p[1]} dy={-9} size={10} color={C.muted}>
                  {`u${u + 1}`}
                </Label>
              </g>
            ))}
            {model.V.map((p, m) => (
              <g key={`m${m}`}>
                <Rect
                  s={s}
                  x0={p[0] - half}
                  y0={p[1] - half}
                  x1={p[0] + half}
                  y1={p[1] + half}
                  fill={reveal ? GENRE_COLORS[GENRE[m]] : C.ink}
                  rx={2}
                />
                <Label s={s} x={p[0]} y={p[1]} dy={14} size={10} color={C.text}>
                  {MOVIES[m]}
                </Label>
              </g>
            ))}
            {hasPicks && (
              <g>
                <Dot s={s} x={you[0]} y={you[1]} r={9} color={C.red} title="you" />
                <Label s={s} x={you[0]} y={you[1]} dy={-13} size={12} color={C.red}>
                  you
                </Label>
              </g>
            )}
          </>
        )}
      </Plot>
      {reveal && (
        <div className="mt-2">
          <Legend items={GENRE_NAMES.map((label, g) => ({ label: `${label} (fans and movies)`, color: GENRE_COLORS[g] }))} />
        </div>
      )}
      <p className="mt-2 text-xs" style={{ color: C.muted }}>
        {`Round ${model.epoch}. The two axes have no names (turning the whole map changes no guess). What counts is direction and distance from the centre. Opposite directions mean dislike.`}
      </p>

      <div className="mt-4">
        <div className="mb-1 text-sm font-semibold">Add yourself: a new person with no row yet</div>
        <p className="mb-2 text-xs" style={{ color: C.muted }}>
          Tap movies to mark them loved (5), hated (1) or unseen. Your two numbers are worked out from the movies’ numbers. With no picks you sit at the centre and every guess is the average rating. That is the cold start problem.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {MOVIES.map((t, m) => (
            <button
              key={m}
              type="button"
              onClick={() => cyclePick(m)}
              className="cursor-pointer rounded-full border px-2.5 py-0.5 text-xs"
              style={{
                borderColor: picks[m] === 5 ? C.green : picks[m] === 1 ? C.red : C.grid,
                backgroundColor: picks[m] === 5 ? C.green : picks[m] === 1 ? C.red : "transparent",
                color: picks[m] === 0 ? C.text : "#fff",
              }}
            >
              {picks[m] === 5 ? `${t} (loved)` : picks[m] === 1 ? `${t} (hated)` : t}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm">
          {!hasPicks
            ? "No ratings yet: every guess equals the average rating. Fall back to popular movies or movie details."
            : model.epoch < 10
              ? "Train for at least 10 rounds first. Random movie numbers tell you nothing."
              : `Top picks: ${youRecs.map((x) => `${MOVIES[x.m]} (${clamp(x.s, 1, 5).toFixed(1)})`).join(", ")}.`}
        </p>
      </div>
    </Figure>
  );
}
