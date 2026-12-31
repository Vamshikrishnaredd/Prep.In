"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { useInterval } from "@/components/viz/stepper";
import { Bars, Dot, Label, Plot, VLine } from "@/components/viz/plot";
import { C, mix, textOn } from "@/components/viz/colors";
import { fmt } from "@/lib/format";

const GAMMA = 0.5772156649015329;

function harmonic(n: number): number {
  let h = 0;
  for (let k = 1; k <= n; k++) h += 1 / k;
  return h;
}

/** Expected draws, exact: n * H_n. */
function expectedDraws(n: number): number {
  return n * harmonic(n);
}

/** Exact standard deviation: sqrt(n^2 * sum 1/k^2 - n H_n). */
function sdDraws(n: number): number {
  let s2 = 0;
  for (let k = 1; k <= n; k++) s2 += 1 / (k * k);
  return Math.sqrt(Math.max(0, n * n * s2 - n * harmonic(n)));
}

function runOnce(n: number): number {
  const seen = new Uint8Array(n);
  let remaining = n;
  let t = 0;
  while (remaining > 0) {
    t++;
    const i = Math.floor(Math.random() * n);
    if (seen[i] === 0) {
      seen[i] = 1;
      remaining--;
    }
  }
  return t;
}

/* ------------------------------------------------------------------ */
/* Figure 1: the sticker album                                         */
/* ------------------------------------------------------------------ */

type Album = {
  n: number;
  counts: number[];
  draws: number;
  stageLen: number[]; // draws spent in each finished stage
  cur: number; // draws spent in the current (unfinished) stage
  last: number; // slot of the last draw, -1 if none
};

function freshAlbum(n: number): Album {
  return { n, counts: Array.from({ length: n }, () => 0), draws: 0, stageLen: [], cur: 0, last: -1 };
}

function applyDraws(p: Album, us: number[]): Album {
  const counts = p.counts.slice();
  const stageLen = p.stageLen.slice();
  let cur = p.cur;
  let draws = p.draws;
  let last = p.last;
  let collected = counts.filter((c) => c > 0).length;
  for (const u of us) {
    if (collected >= p.n) break;
    const idx = Math.min(p.n - 1, Math.floor(u * p.n));
    draws++;
    cur++;
    last = idx;
    if (counts[idx] === 0) {
      collected++;
      stageLen.push(cur);
      cur = 0;
    }
    counts[idx]++;
  }
  return { n: p.n, counts, draws, stageLen, cur, last };
}

export function StickerAlbum() {
  const [s, setS] = useState<Album>(() => freshAlbum(6));
  const [auto, setAuto] = useState(false);

  const n = s.n;
  const k = s.counts.filter((c) => c > 0).length;
  const done = k >= n;
  const running = auto && !done;

  const draw = (m: number) => {
    const us = Array.from({ length: m }, () => Math.random());
    setS((p) => applyDraws(p, us));
  };
  useInterval(running, 160, () => draw(1));

  const cols = n <= 12 ? 6 : 10;
  const stageP = done ? 1 : (n - k) / n;
  const exp = expectedDraws(n);

  const expectedBars = Array.from({ length: n }, (_, j) => ({
    x0: j + 0.06,
    x1: j + 0.94,
    y: n / (n - j),
    color: C.blue,
    opacity: 0.3,
    title: `Stage ${j + 1}: ${fmt(n / (n - j), 2)} packs on average`,
  }));
  const actualBars: { x0: number; x1: number; y: number; color: string; opacity: number; title: string }[] = s.stageLen.map((len, j) => ({
    x0: j + 0.26,
    x1: j + 0.74,
    y: len,
    color: C.orange,
    opacity: 0.95,
    title: `Stage ${j + 1}: took ${len} packs`,
  }));
  if (!done && s.cur > 0) {
    actualBars.push({
      x0: k + 0.26,
      x1: k + 0.74,
      y: s.cur,
      color: C.yellow,
      opacity: 0.95,
      title: `Stage ${k + 1}: ${s.cur} packs so far`,
    });
  }
  const yMax = Math.max(n, ...s.stageLen, s.cur) * 1.12;

  return (
    <Figure
      title="Fill the sticker album"
      caption="Each pack holds one random sticker. A stage is the wait for one new sticker. Blue bars: the average wait n/(n-k). Orange bars: what happened to you."
      layout="stack"
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider
              label="Stickers in the album (n)"
              value={n}
              min={2}
              max={50}
              step={1}
              onChange={(v) => {
                setS(freshAlbum(v));
                setAuto(false);
              }}
              hint="6 = a die"
            />
            <div className="flex flex-wrap items-end gap-2">
              <Button onClick={() => draw(1)} disabled={done}>
                Open a pack
              </Button>
              <Button variant="secondary" onClick={() => draw(10)} disabled={done}>
                Open 10
              </Button>
              <Button variant="secondary" onClick={() => setAuto((a) => !a)} disabled={done}>
                {running ? "Pause" : "Auto-play"}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setS(freshAlbum(n));
                  setAuto(false);
                }}
              >
                Reset
              </Button>
            </div>
          </ControlGrid>
        </>
      }
    >
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        role="img"
        aria-label={`Album with ${k} of ${n} stickers collected`}
      >
        {s.counts.map((c, i) => {
          const bg = c > 0 ? mix("#ffffff", C.blue, Math.min(1, 0.45 + 0.1 * c)) : "transparent";
          return (
            <div
              key={i}
              className="flex h-11 flex-col items-center justify-center rounded-md border text-xs font-semibold"
              style={{
                backgroundColor: bg,
                color: c > 0 ? textOn(bg) : C.faint,
                borderColor: c > 0 ? C.blue : C.grid,
                borderStyle: c > 0 ? "solid" : "dashed",
                boxShadow: s.last === i ? `0 0 0 2px ${C.orange}` : "none",
              }}
            >
              <span>{i + 1}</span>
              {c > 1 ? <span className="text-[10px] font-normal opacity-90">{`x${c}`}</span> : null}
            </div>
          );
        })}
      </div>

      <Readouts cols={4}>
        <Readout label="Collected" value={`${k} / ${n}`} color={C.blue} />
        <Readout label="Packs opened" value={String(s.draws)} sub={`average total ${fmt(exp, 1)}`} color={C.orange} />
        <Readout
          label={done ? "Album complete" : "Chance a pack is new"}
          value={done ? "done" : `${n - k}/${n}`}
          sub={done ? `${s.draws} vs ${fmt(exp, 1)} on average` : `new one in ${fmt(1 / stageP, 2)} packs on average`}
          color={C.green}
        />
        <Readout
          label="Repeat packs"
          value={String(s.draws - k)}
          sub={`${s.draws > 0 ? fmt(((s.draws - k) / s.draws) * 100, 0) : 0}% of packs`}
          color={C.magenta}
        />
      </Readouts>

      <Plot
        x={[0, n]}
        y={[0, yMax]}
        ariaLabel="Average and actual packs for each stage of the album"
        xLabel="stage (stickers already collected)"
        yLabel="packs in stage"
        height={260}
      >
        {(sc) => (
          <>
            <Bars s={sc} data={expectedBars} />
            <Bars s={sc} data={actualBars} />
            {!done ? <VLine s={sc} x={k + 0.5} color={C.muted} dash="4 3" /> : null}
          </>
        )}
      </Plot>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: expected wait per stage (the long tail)                   */
/* ------------------------------------------------------------------ */

export function StageTail() {
  const [n, setN] = useState(30);
  const [j, setJ] = useState(5);
  const [sample, setSample] = useState<{ n: number; vals: number[] } | null>(null);

  const jj = Math.min(j, n);
  const total = expectedDraws(n);
  const lastCost = n * harmonic(jj);
  const share = lastCost / total;

  const bars = useMemo(
    () =>
      Array.from({ length: n }, (_, k) => ({
        x0: k + 0.08,
        x1: k + 0.92,
        y: n / (n - k),
        color: k >= n - jj ? C.red : C.blue,
        opacity: 0.9,
        title: `After ${k} collected: wait ${(n / (n - k)).toFixed(2)} draws on average`,
      })),
    [n, jj],
  );

  const vals = sample && sample.n === n ? sample.vals : null;
  const yMax = Math.max(n, ...(vals ?? [0])) * 1.1;

  const roll = () => {
    const out: number[] = [];
    for (let k = 0; k < n; k++) {
      const p = (n - k) / n;
      if (p >= 1) {
        out.push(1);
      } else {
        const u = Math.random();
        out.push(Math.max(1, Math.ceil(Math.log(1 - u) / Math.log(1 - p))));
      }
    }
    setSample({ n, vals: out });
  };

  return (
    <Figure
      title="Where the draws go: n/(n-k) for each new coupon"
      caption="The first waits are about one draw each. The last few are long, so they take a big part of the total."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Album size (n)" value={n} min={5} max={100} step={1} onChange={setN} />
          <Slider
            label="Highlight the last j coupons"
            value={jj}
            min={1}
            max={n}
            step={1}
            onChange={setJ}
          />
          <div className="flex items-end gap-2">
            <Button onClick={roll} variant="secondary">
              Sample one real run
            </Button>
            <Button onClick={() => setSample(null)} variant="ghost" disabled={vals === null}>
              Clear
            </Button>
          </div>
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Total n·Hₙ" value={fmt(total, 1)} color={C.blue} />
        <Readout label={`Last ${jj} stages cost`} value={fmt(lastCost, 1)} sub={`n·H_${jj}`} color={C.red} />
        <Readout label="Share of the total" value={`${fmt(share * 100, 0)}%`} sub={`H_${jj} / H_${n}`} color={C.red} />
        <Readout label="Final stage alone" value={fmt(n, 0)} sub="n draws on average" color={C.orange} />
      </Readouts>
      <Plot
        x={[0, n]}
        y={[0, yMax]}
        ariaLabel="Average number of draws at each stage of the collection"
        xLabel="coupons already collected (k)"
        yLabel="average draws n/(n-k)"
        height={300}
      >
        {(sc) => (
          <>
            <Bars s={sc} data={bars} />
            {vals
              ? vals.map((v, k) => (
                  <Dot s={sc} key={k} x={k + 0.5} y={v} r={3} color={C.yellow} title={`Stage ${k + 1}: ${v} draws`} />
                ))
              : null}
          </>
        )}
      </Plot>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: many runs                                                 */
/* ------------------------------------------------------------------ */

export function RunsHistogram() {
  const [state, setState] = useState<{ n: number; totals: number[] }>({ n: 6, totals: [] });
  const [c, setC] = useState(1.5);

  const { n, totals } = state;
  const mean = expectedDraws(n);
  const sd = sdDraws(n);
  const approx = n * Math.log(n) + GAMMA * n;
  const w = Math.max(1, Math.round(n / 6));
  const xMax = Math.ceil((mean + 4.5 * sd) / w) * w;
  const thresh = n * Math.log(n) + c * n;

  const stats = useMemo(() => {
    const runs = totals.length;
    if (runs === 0) return { runs, m: 0, s: 0, tail: 0, max: 0, bars: [] as { x0: number; x1: number; y: number }[], top: 1 };
    let sum = 0;
    let max = 0;
    let over = 0;
    const bins = new Map<number, number>();
    for (const t of totals) {
      sum += t;
      if (t > max) max = t;
      if (t > thresh) over++;
      const b = Math.floor(t / w);
      bins.set(b, (bins.get(b) ?? 0) + 1);
    }
    const m = sum / runs;
    let ss = 0;
    for (const t of totals) ss += (t - m) * (t - m);
    const s = runs > 1 ? Math.sqrt(ss / (runs - 1)) : 0;
    const bars: { x0: number; x1: number; y: number }[] = [];
    let top = 0;
    for (const [b, cnt] of bins) {
      const pct = (cnt / runs) * 100;
      if (pct > top) top = pct;
      bars.push({ x0: b * w + 0.05 * w, x1: (b + 1) * w - 0.05 * w, y: pct });
    }
    return { runs, m, s, tail: over / runs, max, bars, top: Math.max(top, 1) };
  }, [totals, w, thresh]);

  const add = (m: number) => {
    const extra = Array.from({ length: m }, () => runOnce(n));
    setState((p) => ({ n: p.n, totals: p.totals.concat(extra) }));
  };

  return (
    <Figure
      title="Run the collection thousands of times"
      caption={`Bars: share of runs that needed that many draws (each bar covers ${w}). Solid line: the exact average n·Hₙ. Dashed: the shortcut n ln n + γn, about ½ lower.`}
      controls={
        <>
          <ControlGrid cols={2}>
            <Slider
              label="Coupons (n)"
              value={n}
              min={2}
              max={60}
              step={1}
              onChange={(v) => setState({ n: v, totals: [] })}
            />
            <Slider
              label="Tail marker c in n ln n + c·n"
              value={c}
              min={0}
              max={4}
              step={0.25}
              onChange={setC}
              format={(v) => fmt(v, 2)}
            />
          </ControlGrid>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button onClick={() => add(100)}>+100 runs</Button>
            <Button onClick={() => add(1000)} variant="secondary">
              +1000 runs
            </Button>
            <Button onClick={() => setState({ n, totals: [] })} variant="ghost" disabled={totals.length === 0}>
              Clear
            </Button>
          </div>
        </>
      }
    >
      <Readouts cols={4}>
        <Readout label="Runs" value={String(stats.runs)} color={C.blue} />
        <Readout
          label="Average of your runs"
          value={stats.runs ? fmt(stats.m, 2) : "-"}
          sub={`theory n·Hₙ = ${fmt(mean, 2)}`}
          color={C.orange}
        />
        <Readout
          label="Spread (sd) of runs"
          value={stats.runs > 1 ? fmt(stats.s, 2) : "-"}
          sub={`theory ${fmt(sd, 2)} (max ${fmt((n * Math.PI) / Math.sqrt(6), 1)})`}
          color={C.green}
        />
        <Readout
          label={`P(T > n ln n + ${fmt(c, 2)}n)`}
          value={stats.runs ? `${fmt(stats.tail * 100, 1)}%` : "-"}
          sub={`bound e^-c = ${fmt(Math.exp(-c) * 100, 1)}%`}
          color={C.violet}
        />
      </Readouts>
      <Plot
        x={[0, xMax]}
        y={[0, stats.top * 1.2]}
        ariaLabel="Bar chart of total draws needed over many simulated collections"
        xLabel="total draws T"
        yLabel="% of runs"
        height={300}
      >
        {(sc) => (
          <>
            <Bars s={sc} data={stats.bars} color={C.blue} />
            <VLine s={sc} x={mean} color={C.orange} />
            <Label s={sc} x={mean} y={stats.top * 1.15} dx={6} anchor="start" color={C.orange} size={11}>
              n·Hₙ
            </Label>
            <VLine s={sc} x={approx} color={C.green} dash="5 4" />
            <Label s={sc} x={approx} y={stats.top * 1.05} dx={-6} anchor="end" color={C.green} size={11}>
              n ln n + γn
            </Label>
            <VLine s={sc} x={thresh} color={C.violet} dash="2 3" />
            <Label s={sc} x={thresh} y={stats.top * 0.9} dx={6} anchor="start" color={C.violet} size={11}>
              tail marker
            </Label>
          </>
        )}
      </Plot>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: variants, shown as simulation                             */
/* ------------------------------------------------------------------ */

function runVariant(n: number, weights: number[], m: number): number {
  const cum: number[] = [];
  let acc = 0;
  for (const w of weights) {
    acc += w;
    cum.push(acc);
  }
  const counts = new Uint16Array(n);
  let missing = n; // coupons with fewer than m copies
  let t = 0;
  while (missing > 0 && t < 2_000_000) {
    t++;
    const u = Math.random() * acc;
    let lo = 0;
    let hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] > u) hi = mid;
      else lo = mid + 1;
    }
    counts[lo]++;
    if (counts[lo] === m) missing--;
  }
  return t;
}

export function Variants() {
  const [mode, setMode] = useState<"copies" | "rare">("copies");
  const [n, setN] = useState(10);
  const [m, setM] = useState(2);
  const [r, setR] = useState(0.25);
  const [res, setRes] = useState<{ key: string; mean: number; se: number; runs: number } | null>(null);

  const mm = mode === "copies" ? m : 1;
  const key = `${mode}|${n}|${mm}|${mode === "rare" ? r : 0}`;
  const shown = res && res.key === key ? res : null;
  const base = expectedDraws(n);

  const simulate = () => {
    const weights = Array.from({ length: n }, () => 1);
    if (mode === "rare") {
      // n-1 common coupons share mass equally; the rare one is r times as likely as a common one
      weights[n - 1] = r;
    }
    const runs = 1500;
    let sum = 0;
    let sq = 0;
    for (let i = 0; i < runs; i++) {
      const t = runVariant(n, weights, mm);
      sum += t;
      sq += t * t;
    }
    const mean = sum / runs;
    const v = Math.max(0, sq / runs - mean * mean);
    setRes({ key, mean, se: Math.sqrt(v / runs), runs });
  };

  return (
    <Figure
      title="Change the rules: more copies, or one rare coupon"
      caption="These numbers come from playing the game 1,500 times per click, not from a formula. Compare them with the plain n·Hₙ."
      controls={
        <>
          <Segmented
            label="Variant"
            options={[
              { value: "copies", label: "Collect m copies of each" },
              { value: "rare", label: "One rare coupon" },
            ]}
            value={mode}
            onChange={(v) => setMode(v as "copies" | "rare")}
          />
          <ControlGrid cols={2}>
            <Slider label="Coupons (n)" value={n} min={3} max={30} step={1} onChange={setN} />
            {mode === "copies" ? (
              <Slider label="Copies of each (m)" value={m} min={1} max={5} step={1} onChange={setM} />
            ) : (
              <Slider
                label="Rare coupon's chance vs a normal one"
                value={r}
                min={0.05}
                max={1}
                step={0.05}
                onChange={setR}
                format={(v) => `${fmt(v, 2)}x`}
                hint="1x = all equal"
              />
            )}
          </ControlGrid>
          <div className="mt-2">
            <Button onClick={simulate}>Simulate 1,500 runs</Button>
          </div>
        </>
      }
    >
      <Readouts cols={3}>
        <Readout label="Plain n·Hₙ" value={fmt(base, 1)} sub="one copy, all equally likely" color={C.blue} />
        <Readout
          label="Simulated mean"
          value={shown ? fmt(shown.mean, 1) : "press simulate"}
          sub={shown ? `likely within ±${fmt(2 * shown.se, 1)}` : undefined}
          color={C.orange}
        />
        <Readout
          label="Ratio to plain"
          value={shown ? `${fmt(shown.mean / base, 2)}x` : "-"}
          sub={mode === "copies" ? "each extra copy costs less than set one" : "unequal chances only slow you"}
          color={C.red}
        />
      </Readouts>
    </Figure>
  );
}
