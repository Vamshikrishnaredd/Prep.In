"use client";

import { useMemo, useState } from "react";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { useInterval } from "@/components/viz/stepper";
import { Dot, Label, Plot, Polyline, Seg } from "@/components/viz/plot";
import { DragPoint } from "@/components/viz/drag";
import { C, SERIES } from "@/components/viz/colors";
import {
  HN,
  IVF_K,
  IVF_TOPK,
  MEASURE_DOCS,
  MEASURE_QUERY,
  PRESETS,
  SENTENCES,
  TOPIC_COLORS,
  buildHnsw,
  buildIvf,
  findStuckQuery,
  hnswSearch,
  hnswStats,
  ivfCurve,
  ivfSearch,
  measureAll,
  orderBy,
  rankByCosine,
  sharedWords,
  unit,
  type Pt,
} from "./vector-search-core";

const nf = (n: number) => n.toLocaleString("en-US");

/* ===================== Figure 1: semantic map ===================== */

export function SemanticMapFigure() {
  const [q, setQ] = useState<Pt>(PRESETS[0].p);
  const [preset, setPreset] = useState<string>(PRESETS[0].id);
  const [k, setK] = useState(3);
  const hits = rankByCosine(q, k);
  const pr = PRESETS.find((p) => p.id === preset);

  const overlaps = pr ? SENTENCES.map((s) => sharedWords(pr.text, s.text)) : null;
  const maxOverlap = overlaps ? Math.max(...overlaps.map((o) => o.length)) : 0;
  const kwHits = overlaps && maxOverlap > 0 ? SENTENCES.filter((_, i) => overlaps[i].length === maxOverlap) : [];

  return (
    <Figure
      title="A map of meaning: drag the query"
      caption="Pick a preset or drag the red dot. The k closest sentences (by cosine similarity) get a rank and a line. Try “Where is my parcel?”: no sentence shares a content word with it, yet the shipping sentences are found. Then try “Track the storm”."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Query"
            value={preset}
            onChange={(v) => {
              setPreset(v);
              const p = PRESETS.find((x) => x.id === v);
              if (p) setQ(p.p);
            }}
            options={[...PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: "custom", label: "Custom" }]}
          />
          <Slider label="k (how many to fetch)" value={k} onChange={setK} min={1} max={5} step={1} format={(v) => String(v)} />
        </ControlGrid>
      }
    >
      <Plot x={[-5.2, 5.2]} y={[-5.2, 5.2]} equal axes="origin" width={560} height={460} ariaLabel="Fourteen sentences placed on a 2-D map in four topic groups, with a draggable query point" overlay={(s) => (
        <DragPoint
          s={s}
          x={q[0]}
          y={q[1]}
          color={C.red}
          r={9}
          label="query"
          step={0.1}
          onChange={(x, y) => {
            setQ([x, y]);
            setPreset("custom");
          }}
        />
      )}>
        {(s) => (
          <>
            <Seg s={s} x1={0} y1={0} x2={q[0]} y2={q[1]} color={C.faint} dash="4 4" />
            {hits.map((h) => (
              <Seg key={`l${h.index}`} s={s} x1={q[0]} y1={q[1]} x2={SENTENCES[h.index].p[0]} y2={SENTENCES[h.index].p[1]} color={C.orange} width={2} />
            ))}
            {SENTENCES.map((st, i) => {
              const hit = hits.some((h) => h.index === i);
              return <Dot key={`d${i}`} s={s} x={st.p[0]} y={st.p[1]} r={hit ? 8 : 5} color={TOPIC_COLORS[st.topic]} title={st.text} />;
            })}
            {hits.map((h) => (
              <Label key={`r${h.index}`} s={s} x={SENTENCES[h.index].p[0]} y={SENTENCES[h.index].p[1]} dy={-13} anchor="middle" size={13} weight={700}>
                {String(h.rank)}
              </Label>
            ))}
            <Label s={s} x={-5} y={4.8} color={TOPIC_COLORS.refunds} weight={700}>Refunds</Label>
            <Label s={s} x={5} y={4.8} anchor="end" color={TOPIC_COLORS.shipping} weight={700}>Shipping</Label>
            <Label s={s} x={-5} y={-4.9} color={TOPIC_COLORS.passwords} weight={700}>Passwords</Label>
            <Label s={s} x={5} y={-4.9} anchor="end" color={TOPIC_COLORS.weather} weight={700}>Weather</Label>
          </>
        )}
      </Plot>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[30rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <th className="py-1.5 pr-2">Rank</th>
              <th className="py-1.5 pr-2">Sentence</th>
              <th className="py-1.5 pr-2">Cosine</th>
              <th className="py-1.5">Shared words with the query</th>
            </tr>
          </thead>
          <tbody>
            {hits.map((h) => {
              const st = SENTENCES[h.index];
              const sh = pr ? sharedWords(pr.text, st.text) : null;
              return (
                <tr key={h.index} className="border-b border-zinc-100">
                  <td className="py-1.5 pr-2 font-semibold tabular-nums">{h.rank}</td>
                  <td className="py-1.5 pr-2">
                    <span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ backgroundColor: TOPIC_COLORS[st.topic] }} />
                    {st.text}
                  </td>
                  <td className="py-1.5 pr-2 tabular-nums">{h.sim.toFixed(3)}</td>
                  <td className="py-1.5 text-zinc-600">{sh === null ? "(custom point: no text)" : sh.length ? sh.join(", ") : "none"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pr && (
        <Narration>
          <strong>Meaning search</strong> returns “{SENTENCES[hits[0].index].text}” first.{" "}
          <strong>Keyword search</strong> (count shared content words){" "}
          {kwHits.length === 0
            ? "finds nothing: no sentence shares a word with the query."
            : `would rank first: ${kwHits.map((x) => `“${x.text}”`).join(" and ")} (${maxOverlap} shared word${maxOverlap > 1 ? "s" : ""}).`}
        </Narration>
      )}
    </Figure>
  );
}

/* ===================== Figure 2: three similarity measures ===================== */

function Chip({ rank }: { rank: number }) {
  return (
    <span className={`ml-1.5 inline-block rounded px-1 text-[10px] font-bold ${rank === 1 ? "bg-emerald-100 text-emerald-800" : "bg-zinc-100 text-zinc-500"}`}>#{rank}</span>
  );
}

export function SimilarityFigure() {
  const [q, setQ] = useState<Pt>(MEASURE_QUERY);
  const [norm, setNorm] = useState(false);
  const { rows, q: qq } = measureAll(q, norm);
  const oc = orderBy(rows, "cos");
  const od = orderBy(rows, "dot");
  const oe = orderBy(rows, "d");
  const agree = oc.join("") === od.join("") && oc.join("") === oe.join("");
  const rk = (order: string[], name: string) => order.indexOf(name) + 1;
  const circle: Pt[] = Array.from({ length: 73 }, (_, i) => [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)]);
  const uq = unit(q);

  return (
    <Figure
      title="Cosine, dot product and distance on the same six vectors"
      caption="Turn normalisation off and drag the red query: the dot product favours long vectors (B and F), while cosine only looks at direction. Turn it on: every vector is squeezed onto the circle and all three measures give the same order."
      controls={
        <ControlGrid cols={2}>
          <Toggle label="Normalise vectors to length 1" checked={norm} onChange={setNorm} />
          <Readouts cols={2}>
            <Readout label="Same ranking?" value={agree ? "yes" : "no"} color={agree ? C.green : C.red} />
            <Readout label="Best by cos / dot / dist" value={`${oc[0]} / ${od[0]} / ${oe[0]}`} />
          </Readouts>
        </ControlGrid>
      }
    >
      <Plot x={[-3.2, 6.4]} y={[-3.2, 6.4]} equal axes="origin" width={560} height={440} ariaLabel="Six document vectors and a draggable query vector, with the unit circle when normalised" overlay={(s) => (
        <DragPoint s={s} x={q[0]} y={q[1]} color={C.red} r={9} label="query" step={0.1} xRange={[-3, 6]} yRange={[-3, 6]} onChange={(x, y) => setQ([x, y])} />
      )}>
        {(s) => (
          <>
            {norm && <Polyline s={s} points={circle} color={C.faint} dash="3 3" />}
            {MEASURE_DOCS.map((d) => (
              <Seg key={`o${d.name}`} s={s} x1={0} y1={0} x2={d.p[0]} y2={d.p[1]} color={C.grid} width={1} />
            ))}
            {MEASURE_DOCS.map((d) => (
              <Dot key={`g${d.name}`} s={s} x={d.p[0]} y={d.p[1]} r={norm ? 4 : 6} color={norm ? "#cbd5e1" : C.blue} title={`${d.name} (original)`} />
            ))}
            {norm && rows.map((r) => <Dot key={`n${r.name}`} s={s} x={r.p[0]} y={r.p[1]} r={6} color={C.blue} />)}
            {norm && <Dot s={s} x={uq[0]} y={uq[1]} r={6} color={C.red} />}
            {MEASURE_DOCS.map((d) => {
              const p = rows.find((r) => r.name === d.name)!.p;
              return (
                <Label key={`t${d.name}`} s={s} x={p[0]} y={p[1]} dx={9} dy={-9} weight={700}>
                  {d.name}
                </Label>
              );
            })}
            {qq[0] !== 0 || qq[1] !== 0 ? <Seg s={s} x1={0} y1={0} x2={qq[0]} y2={qq[1]} color={C.red} width={2} /> : null}
          </>
        )}
      </Plot>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[30rem] border-collapse text-left text-sm tabular-nums">
          <thead>
            <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <th className="py-1.5 pr-2">Doc</th>
              <th className="py-1.5 pr-2">Cosine (high = close)</th>
              <th className="py-1.5 pr-2">Dot (high = close)</th>
              <th className="py-1.5 pr-2">Distance (low = close)</th>
              {norm && <th className="py-1.5 pr-2">dist² vs 2 − 2·cos</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-b border-zinc-100">
                <td className="py-1.5 pr-2 font-semibold">{r.name}</td>
                <td className="py-1.5 pr-2">{r.cos.toFixed(3)}<Chip rank={rk(oc, r.name)} /></td>
                <td className="py-1.5 pr-2">{r.dot.toFixed(2)}<Chip rank={rk(od, r.name)} /></td>
                <td className="py-1.5 pr-2">{r.d.toFixed(2)}<Chip rank={rk(oe, r.name)} /></td>
                {norm && <td className="py-1.5 pr-2">{r.d2.toFixed(3)} = {r.twoMinus.toFixed(3)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Narration>
        Order by cosine: <strong>{oc.join(" ")}</strong>. By dot product: <strong>{od.join(" ")}</strong>. By distance: <strong>{oe.join(" ")}</strong>.{" "}
        {agree ? "All three agree." : "They disagree, because the vectors have different lengths."}
      </Narration>
    </Figure>
  );
}

/* ===================== Figure 3: brute-force cost ===================== */

export function CostFigure() {
  const [nStr, setNStr] = useState("10000000");
  const [dStr, setDStr] = useState("768");
  const [speed, setSpeed] = useState(10);
  const n = Number(nStr);
  const d = Number(dStr);
  const ops = n * d;
  const bytes = ops * 4;
  const secs = ops / (speed * 1e9);
  const fmtTime = (t: number) => (t >= 1 ? `${t.toFixed(2)} s` : t >= 1e-3 ? `${(t * 1e3).toFixed(1)} ms` : `${(t * 1e6).toFixed(0)} µs`);
  const fmtBytes = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(2)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${(b / 1e3).toFixed(1)} KB`);

  return (
    <Figure
      title="What does one exact search cost?"
      caption="Brute force compares the query with every stored vector: N × d multiply-adds. The speed slider is an assumption (a made-up machine), not a measurement. Try N = 10,000,000 and d = 768."
      controls={
        <ControlGrid cols={2}>
          <Segmented
            label="Number of vectors N"
            value={nStr}
            onChange={setNStr}
            options={[
              { value: "10000", label: "10 thousand" },
              { value: "1000000", label: "1 million" },
              { value: "10000000", label: "10 million" },
              { value: "1000000000", label: "1 billion" },
            ]}
          />
          <Segmented
            label="Dimensions d"
            value={dStr}
            onChange={setDStr}
            options={[
              { value: "128", label: "128" },
              { value: "384", label: "384" },
              { value: "768", label: "768" },
              { value: "1536", label: "1536" },
            ]}
          />
          <Slider label="Assumed speed (billions of multiply-adds per second)" value={speed} onChange={setSpeed} min={1} max={100} step={1} format={(v) => `${v} G/s`} />
        </ControlGrid>
      }
    >
      <Readouts cols={3}>
        <Readout label="Multiply-adds per query (N × d)" value={nf(ops)} sub={`${nf(n)} × ${nf(d)}`} />
        <Readout label="Time per query at that speed" value={fmtTime(secs)} sub={`about ${nf(Math.floor(1 / secs))} queries per second`} color={secs > 0.1 ? C.red : C.green} />
        <Readout label="Memory to hold the vectors (4 bytes each)" value={fmtBytes(bytes)} sub="float32 numbers" />
      </Readouts>
      <Narration>
        An index that looks at only 1% of the vectors would need {nf(Math.round(ops / 100))} multiply-adds for the same query: 100 times less work. That is the whole point of approximate search.
      </Narration>
    </Figure>
  );
}

/* ===================== Figure 4: IVF ===================== */

const IVF = buildIvf();
const IVF_CURVE = ivfCurve(IVF);

export function IvfFigure() {
  const [q, setQ] = useState<Pt>([4.2, 4.6]);
  const [nprobe, setNprobe] = useState(1);
  const res = useMemo(() => ivfSearch(IVF, q, nprobe), [q, nprobe]);
  const N = IVF.pts.length;
  const found = res.exact.filter((i) => res.found.includes(i)).length;
  const examinedSet = new Set(res.examined);

  return (
    <Figure
      title="IVF: search only the nearest cells"
      caption="k-means split the points into 6 cells (colours). The big numbered dots are cell centres. The search ranks the centres by distance to the query and only opens the first nprobe cells. Rings show the true 10 nearest points: green = found, red = missed. Drag the query toward a border between two cells with nprobe = 1."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="nprobe (cells to open)" value={nprobe} onChange={setNprobe} min={1} max={IVF_K} step={1} format={(v) => String(v)} />
          <Readouts cols={2}>
            <Readout label="Points examined" value={`${res.examined.length} of ${N}`} sub={`${Math.round((100 * res.examined.length) / N)}% of the work`} color={C.blue} />
            <Readout label={`recall@${IVF_TOPK}`} value={`${found} / ${IVF_TOPK}`} sub="true neighbours found" color={found === IVF_TOPK ? C.green : C.red} />
          </Readouts>
        </ControlGrid>
      }
    >
      <Plot x={[0, 10]} y={[0, 10]} equal axes="frame" width={520} height={480} ariaLabel="One hundred toy points grouped into six k-means cells, a query point, and the cells opened by the search" overlay={(s) => (
        <DragPoint s={s} x={q[0]} y={q[1]} color={C.ink} r={9} label="query" step={0.1} onChange={(x, y) => setQ([x, y])} />
      )}>
        {(s) => (
          <>
            {res.probed.map((c) => (
              <Seg key={`p${c}`} s={s} x1={q[0]} y1={q[1]} x2={IVF.centroids[c][0]} y2={IVF.centroids[c][1]} color={SERIES[c % SERIES.length]} dash="5 4" width={1.5} />
            ))}
            {IVF.pts.map((p, i) => (
              <Dot key={`pt${i}`} s={s} x={p[0]} y={p[1]} r={4} color={SERIES[IVF.assign[i] % SERIES.length]} opacity={examinedSet.has(i) ? 1 : 0.22} />
            ))}
            {res.exact.map((i) => (
              <Dot key={`ring${i}`} s={s} x={IVF.pts[i][0]} y={IVF.pts[i][1]} r={9} color="#ffffff" opacity={0} stroke={res.found.includes(i) ? C.green : C.red} strokeWidth={3} />
            ))}
            {IVF.centroids.map((c, ci) => {
              const rank = res.order.indexOf(ci) + 1;
              const open = rank <= nprobe;
              return (
                <g key={`c${ci}`}>
                  <Dot s={s} x={c[0]} y={c[1]} r={11} color={SERIES[ci % SERIES.length]} stroke={C.ink} strokeWidth={open ? 3 : 1} opacity={open ? 1 : 0.5} />
                  <Label s={s} x={c[0]} y={c[1]} dy={4} anchor="middle" size={12} weight={800} color="#ffffff" halo={false}>
                    {String(rank)}
                  </Label>
                </g>
              );
            })}
          </>
        )}
      </Plot>
      <div className="mt-4 space-y-1.5 text-sm">
        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Average over 80 random queries (computed exactly)</div>
        {IVF_CURVE.map((row) => (
          <div key={row.nprobe} className={`flex items-center gap-2 rounded px-1.5 py-1 ${row.nprobe === nprobe ? "bg-indigo-50" : ""}`}>
            <span className="w-14 shrink-0 text-xs font-semibold tabular-nums">nprobe {row.nprobe}</span>
            <span className="w-14 shrink-0 text-xs text-zinc-500">recall</span>
            <span className="h-2.5 flex-1 rounded bg-zinc-100">
              <span className="block h-2.5 rounded" style={{ width: `${(row.recall * 100).toFixed(1)}%`, backgroundColor: C.green }} />
            </span>
            <span className="w-10 shrink-0 text-right text-xs tabular-nums">{Math.round(row.recall * 100)}%</span>
            <span className="w-12 shrink-0 text-xs text-zinc-500">work</span>
            <span className="h-2.5 flex-1 rounded bg-zinc-100">
              <span className="block h-2.5 rounded" style={{ width: `${(row.work * 100).toFixed(1)}%`, backgroundColor: C.blue }} />
            </span>
            <span className="w-10 shrink-0 text-right text-xs tabular-nums">{Math.round(row.work * 100)}%</span>
          </div>
        ))}
      </div>
    </Figure>
  );
}

/* ===================== Figure 5: HNSW (simplified) ===================== */

const HN_IDX = buildHnsw();
const HN_STATS = [1, 2, 4, 8, 16].map((ef) => ({ ef, ...hnswStats(HN_IDX, ef) }));
const HN_STUCK = findStuckQuery(HN_IDX);
const LAYER_COLOR = [C.blue, C.orange, C.violet];
const LAYER_COUNTS = [0, 1, 2].map((l) => HN_IDX.level.filter((v) => v >= l).length);

export function HnswFigure() {
  const [q, setQ] = useState<Pt>([6.5, 3.5]);
  const [ef, setEf] = useState(1);
  const [step, setStep] = useState(Infinity);
  const [playing, setPlaying] = useState(false);
  const res = useMemo(() => hnswSearch(HN_IDX, q, ef), [q, ef]);
  const len = res.steps.length;
  const k = Math.min(step, len - 1);
  const st = res.steps[Math.max(0, k)];
  const last = k >= len - 1;
  useInterval(playing && !last, 700, () => setStep(k + 1));

  function change(nq: Pt | null, nef: number | null) {
    if (nq) setQ(nq);
    if (nef !== null) setEf(nef);
    setPlaying(false);
    setStep(Infinity);
  }

  const edges: [number, number][] = [];
  HN_IDX.adj[st.layer].forEach((set, a) => set.forEach((b) => a < b && edges.push([a, b])));

  return (
    <Figure
      title="HNSW: walk down a layered graph"
      caption="Simplified build: each point links to its 4 nearest points in its layer, and upper layers hold fewer points. The search starts on the top layer, hops to whichever neighbour is closer to the query, and drops a layer when none is closer. Press Replay to watch it, then drag the query or use the stuck-query button."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="ef (beam width on layer 0)" value={ef} onChange={(v) => change(null, v)} min={1} max={16} step={1} format={(v) => String(v)} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => { setStep(0); setPlaying(true); }}>Replay</Button>
            <Button size="sm" variant="secondary" onClick={() => { setPlaying(false); setStep(Math.max(0, k - 1)); }} disabled={k <= 0}>Back</Button>
            <Button size="sm" variant="secondary" onClick={() => { setPlaying(false); setStep(Math.min(len - 1, k + 1)); }} disabled={last}>Next</Button>
          </div>
          <Button size="sm" variant="ghost" onClick={() => { change(HN_STUCK, 1); }}>Show a query where greedy gets stuck</Button>
          <Readouts cols={2}>
            <Readout label="Layer now" value={String(st.layer)} color={LAYER_COLOR[st.layer]} />
            <Readout label="Distances computed" value={`${st.count} of ${HN}`} sub="brute force: all of them" color={C.blue} />
          </Readouts>
          {last && (
            <Readout label="Result" value={res.hit ? "true nearest" : "local best (miss)"} color={res.hit ? C.green : C.red} sub={res.hit ? undefined : "a closer point exists"} />
          )}
        </ControlGrid>
      }
    >
      <Plot x={[0, 10]} y={[0, 10]} equal axes="frame" width={520} height={480} ariaLabel="A layered proximity graph over sixty toy points with the greedy search path drawn for a draggable query" overlay={(s) => (
        <DragPoint s={s} x={q[0]} y={q[1]} color={C.red} r={9} label="query" step={0.1} xRange={[0, 10]} yRange={[0, 10]} onChange={(x, y) => change([x, y], null)} />
      )}>
        {(s) => (
          <>
            {edges.map(([a, b]) => (
              <Seg key={`e${a}-${b}`} s={s} x1={HN_IDX.pts[a][0]} y1={HN_IDX.pts[a][1]} x2={HN_IDX.pts[b][0]} y2={HN_IDX.pts[b][1]} color={C.grid} width={1.5} />
            ))}
            {HN_IDX.pts.map((p, i) => {
              const inLayer = HN_IDX.level[i] >= st.layer;
              return <Dot key={`n${i}`} s={s} x={p[0]} y={p[1]} r={inLayer ? 5 : 3} color={inLayer ? LAYER_COLOR[st.layer] : "#cbd5e1"} opacity={inLayer ? 1 : 0.7} />;
            })}
            {st.seen.map((i) => (
              <Dot key={`s${i}`} s={s} x={HN_IDX.pts[i][0]} y={HN_IDX.pts[i][1]} r={8} color="#ffffff" opacity={0} stroke={C.yellow} strokeWidth={2} />
            ))}
            {st.path.slice(1).map((pp, j) => {
              const a = HN_IDX.pts[st.path[j].node];
              const b = HN_IDX.pts[pp.node];
              return <Seg key={`w${j}`} s={s} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} color={LAYER_COLOR[pp.layer]} width={3} />;
            })}
            {st.kind === "done" && !res.hit && (
              <>
                <Dot s={s} x={HN_IDX.pts[res.exact][0]} y={HN_IDX.pts[res.exact][1]} r={11} color="#ffffff" opacity={0} stroke={C.red} strokeWidth={3} />
                <Label s={s} x={HN_IDX.pts[res.exact][0]} y={HN_IDX.pts[res.exact][1]} dy={-16} anchor="middle" color={C.red} weight={700}>true nearest</Label>
              </>
            )}
            <Dot s={s} x={HN_IDX.pts[st.best][0]} y={HN_IDX.pts[st.best][1]} r={8} color={C.green} stroke={C.ink} strokeWidth={2} />
            <Dot s={s} x={HN_IDX.pts[st.cur][0]} y={HN_IDX.pts[st.cur][1]} r={13} color="#ffffff" opacity={0} stroke={C.ink} strokeWidth={2} />
          </>
        )}
      </Plot>
      <Narration>
        <strong>Step {Math.max(0, k) + 1} of {len}.</strong> {st.note} Green = best point so far, black ring = point being expanded, yellow rings = points whose distance was computed. Layers hold {LAYER_COUNTS[2]}, {LAYER_COUNTS[1]} and {LAYER_COUNTS[0]} points (top to bottom).
      </Narration>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[24rem] border-collapse text-left text-sm tabular-nums">
          <thead>
            <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <th className="py-1.5 pr-2">ef</th>
              <th className="py-1.5 pr-2">Finds the true nearest</th>
              <th className="py-1.5">Avg distances computed (of {HN})</th>
            </tr>
          </thead>
          <tbody>
            {HN_STATS.map((r) => (
              <tr key={r.ef} className={`border-b border-zinc-100 ${r.ef === ef ? "bg-indigo-50" : ""}`}>
                <td className="py-1.5 pr-2 font-semibold">{r.ef}</td>
                <td className="py-1.5 pr-2">{(r.recall * 100).toFixed(0)}%</td>
                <td className="py-1.5">{r.avgCount.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-1 text-xs text-zinc-500">Measured on 150 fixed random queries on this toy graph.</div>
      </div>
    </Figure>
  );
}
