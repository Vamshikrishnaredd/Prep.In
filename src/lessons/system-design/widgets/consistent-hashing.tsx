"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { useAnimationFrame } from "@/components/viz/stepper";
import { Plot, Polyline, Dot } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { fnv1a } from "./_shared-a";

const SC = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet, C.red];
const TWO32 = 4294967296;
const KEYS = Array.from({ length: 40 }, (_, i) => `key-${i + 1}`);
const KEY_H = KEYS.map((k) => fnv1a(k));
const KEY_F = KEY_H.map((h) => h / TWO32);

const round3 = (v: number) => Math.round(v * 1000) / 1000;
const CX = 190;
const CY = 190;
const R = 140;
function onRing(f: number, r = R): [number, number] {
  const a = f * 2 * Math.PI - Math.PI / 2;
  return [round3(CX + r * Math.cos(a)), round3(CY + r * Math.sin(a))];
}

type RP = { pos: number; s: number; v: number };
function buildRing(servers: number[], vnodes: (s: number) => number): RP[] {
  const pts: RP[] = [];
  for (const s of servers) {
    const n = vnodes(s);
    for (let j = 0; j < n; j++) pts.push({ pos: fnv1a(`S${s + 1}#${j}`) / TWO32, s, v: j });
  }
  return pts.sort((a, b) => a.pos - b.pos);
}
/** Index of the first ring point clockwise from f (wraps around). */
function succ(ring: RP[], f: number): number {
  let lo = 0;
  let hi = ring.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ring[mid].pos >= f) hi = mid;
    else lo = mid + 1;
  }
  return lo % ring.length;
}

/* ------------------------------------------------------------------ */
/* 1. mod-N hashing                                                    */
/* ------------------------------------------------------------------ */
export function ModNDemo() {
  const [st, setSt] = useState({ n: 4, prev: 4 });
  const change = (d: number) => setSt((s) => ({ prev: s.n, n: Math.min(8, Math.max(1, s.n + d)) }));
  const owners = KEY_H.map((h) => h % st.n);
  const before = KEY_H.map((h) => h % st.prev);
  const moved = owners.map((o, i) => o !== before[i]);
  const nMoved = moved.filter(Boolean).length;
  const ideal = st.n === st.prev ? 0 : Math.abs(st.n - st.prev) / Math.max(st.n, st.prev);
  return (
    <Figure
      title="The mod-N rule: add or remove a server"
      caption={`Each box is a key. Its colour is the server picked by hash(key) mod N. A black outline means the key moved. The fewest a good rule could move here is about ${(ideal * 100).toFixed(0)}%.`}
      controls={
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => change(1)} disabled={st.n >= 8}>Add a server</Button>
          <Button variant="secondary" onClick={() => change(-1)} disabled={st.n <= 1}>Remove a server</Button>
          <Button variant="ghost" onClick={() => setSt((s) => ({ ...s, prev: s.n }))}>Clear outlines</Button>
        </div>
      }
    >
      <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
        {KEYS.map((k, i) => (
          <div
            key={k}
            title={`${k} -> S${owners[i] + 1}`}
            className="flex h-10 flex-col items-center justify-center rounded-md text-[10px] font-semibold leading-tight text-white"
            style={{
              backgroundColor: SC[owners[i]],
              boxShadow: moved[i] ? "0 0 0 2px #fff, 0 0 0 4px #111" : undefined,
            }}
          >
            <span>{i + 1}</span>
            <span className="opacity-90">S{owners[i] + 1}</span>
          </div>
        ))}
      </div>
      <Readouts cols={4}>
        <Readout label="Servers" value={`${st.prev} -> ${st.n}`} />
        <Readout label="Keys moved" value={`${nMoved} / ${KEYS.length}`} color={C.red} />
        <Readout label="Fraction moved" value={`${((nMoved / KEYS.length) * 100).toFixed(0)}%`} color={C.red} />
        <Readout label="Fewest needed" value={`${(ideal * 100).toFixed(0)}%`} color={C.green} sub="change ÷ bigger N" />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2. the ring                                                         */
/* ------------------------------------------------------------------ */
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];

export function RingDemo() {
  const [st, setSt] = useState<{ active: boolean[]; prev: boolean[]; t: number }>(() => {
    const a = ALL.map((i) => i < 4);
    return { active: a, prev: a, t: 1 };
  });
  useAnimationFrame(st.t < 1, (dt) => setSt((s) => ({ ...s, t: Math.min(1, s.t + dt / 1.1) })));

  const toggle = (i: number) =>
    setSt((s) => {
      const next = s.active.map((a, j) => (j === i ? !a : a));
      if (!next.some(Boolean)) return s;
      return { active: next, prev: s.active, t: 0 };
    });

  const calc = useMemo(() => {
    const mk = (act: boolean[]) => {
      const servers = ALL.filter((i) => act[i]);
      const ring = buildRing(servers, () => 1);
      return { servers, ring, owner: KEY_F.map((f) => ring[succ(ring, f)].s) };
    };
    const now = mk(st.active);
    const old = mk(st.prev);
    const modOwner = (m: ReturnType<typeof mk>) => KEY_H.map((h) => m.servers[h % m.servers.length]);
    const mn = modOwner(now);
    const mo = modOwner(old);
    return {
      now,
      old,
      moved: now.owner.map((o, i) => o !== old.owner[i]),
      modMoved: mn.filter((o, i) => o !== mo[i]).length,
    };
  }, [st.active, st.prev]);

  const nMoved = calc.moved.filter(Boolean).length;
  const nNow = calc.now.servers.length;
  const nOld = calc.old.servers.length;
  const expect = nNow === nOld ? 0 : KEYS.length / Math.max(nNow, nOld);
  const e = st.t * st.t * (3 - 2 * st.t);
  const serverPt = (s: number): [number, number] => {
    const p = calc.now.ring.find((r) => r.s === s) ?? calc.old.ring.find((r) => r.s === s);
    return onRing(p ? p.pos : 0);
  };

  return (
    <Figure
      title="The hash ring: switch servers on and off"
      caption="Each dot is a key. It goes clockwise to the first server (square). Press a server button. Only the keys in that server's stretch change owner. The last box shows what mod-N would move."
      controls={
        <div className="flex flex-wrap gap-2">
          {ALL.map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              aria-pressed={st.active[i]}
              className="rounded-lg border px-3 py-1.5 text-sm font-semibold"
              style={{
                borderColor: SC[i],
                backgroundColor: st.active[i] ? SC[i] : "#fff",
                color: st.active[i] ? "#fff" : SC[i],
              }}
            >
              S{i + 1}
            </button>
          ))}
        </div>
      }
    >
      <svg viewBox="0 0 380 380" className="mx-auto h-auto w-full max-w-[420px]" role="img" aria-label="A circle with servers as squares and keys as dots, each key joined to its server">
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#d4d4d8" strokeWidth={2} />
        {KEYS.map((k, i) => {
          const kp = onRing(KEY_F[i]);
          const to = serverPt(calc.now.owner[i]);
          const from = serverPt(calc.old.owner[i]);
          const mv = calc.moved[i];
          const tp: [number, number] = mv
            ? [round3(from[0] + (to[0] - from[0]) * e), round3(from[1] + (to[1] - from[1]) * e)]
            : to;
          return (
            <line
              key={k}
              x1={kp[0]}
              y1={kp[1]}
              x2={tp[0]}
              y2={tp[1]}
              stroke={SC[calc.now.owner[i]]}
              strokeWidth={mv ? 2 : 0.8}
              opacity={mv ? 0.95 : 0.35}
            />
          );
        })}
        {KEYS.map((k, i) => {
          const kp = onRing(KEY_F[i]);
          return (
            <g key={k}>
              {calc.moved[i] && <circle cx={kp[0]} cy={kp[1]} r={7} fill="none" stroke="#111" strokeWidth={1.5} />}
              <circle cx={kp[0]} cy={kp[1]} r={3.5} fill={SC[calc.now.owner[i]]}>
                <title>{`${k} -> S${calc.now.owner[i] + 1}`}</title>
              </circle>
            </g>
          );
        })}
        {calc.now.ring.map((p) => {
          const sp = onRing(p.pos);
          const lp = onRing(p.pos, R + 24);
          return (
            <g key={p.s}>
              <rect x={sp[0] - 9} y={sp[1] - 9} width={18} height={18} rx={4} fill={SC[p.s]} stroke="#fff" strokeWidth={2} />
              <text x={lp[0]} y={lp[1]} textAnchor="middle" dominantBaseline="middle" fontSize={12} fontWeight={700} fill={SC[p.s]}>
                {`S${p.s + 1}`}
              </text>
            </g>
          );
        })}
      </svg>
      <Readouts cols={4}>
        <Readout label="Servers" value={`${nOld} -> ${nNow}`} />
        <Readout label="Ring: keys moved" value={`${nMoved} / ${KEYS.length}`} color={C.green} />
        <Readout label="Fair share" value={expect.toFixed(1)} sub="keys ÷ servers" />
        <Readout label="Mod-N would move" value={`${calc.modMoved} / ${KEYS.length}`} color={C.red} />
      </Readouts>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. virtual nodes                                                    */
/* ------------------------------------------------------------------ */
const NSRV = 5;
const BIG = 6000;
const BIG_F = Array.from({ length: BIG }, (_, i) => fnv1a(`object:${i}`) / TWO32);

function loadsFor(v: number, weights: number[]) {
  const servers = Array.from({ length: NSRV }, (_, i) => i);
  const ring = buildRing(servers, (s) => Math.max(1, Math.round(v * weights[s])));
  const loads = new Array<number>(NSRV).fill(0);
  for (const f of BIG_F) loads[ring[succ(ring, f)].s]++;
  const wsum = weights.reduce((a, b) => a + b, 0);
  const ideal = weights.map((w) => (BIG * w) / wsum);
  const ratio = Math.max(...loads.map((l, i) => l / ideal[i]));
  const low = Math.min(...loads.map((l, i) => l / ideal[i]));
  return { loads, ideal, ratio, low };
}
const VSTEPS = [1, 2, 3, 5, 8, 12, 20, 32, 50, 80, 120, 200];

export function VnodeDemo() {
  const [v, setV] = useState(1);
  const [hetero, setHetero] = useState(false);
  const weights = useMemo(() => (hetero ? [2, 1, 1, 1, 1] : [1, 1, 1, 1, 1]), [hetero]);
  const cur = useMemo(() => loadsFor(v, weights), [v, weights]);
  const curve = useMemo(() => VSTEPS.map((x) => [Math.log2(x), loadsFor(x, weights).ratio] as [number, number]), [weights]);
  const maxLoad = Math.max(...cur.loads, ...cur.ideal);
  const yMax = Math.ceil(Math.max(...curve.map((p) => p[1])) * 10) / 10 + 0.1;
  return (
    <Figure
      title="More places on the ring, fairer shares"
      caption={`${BIG.toLocaleString()} keys on 5 servers. Each server has several places on the ring (virtual nodes). More places make shares more even. Dashed marks show each server's fair share. On the chart, 1 means exactly fair.`}
      layout="side"
      controls={
        <ControlGrid cols={2}>
          <Slider label="Places per server (virtual nodes)" value={v} onChange={setV} min={1} max={200} step={1} />
          <Toggle label="S1 is twice as big (2x places)" checked={hetero} onChange={setHetero} />
        </ControlGrid>
      }
    >
      <div className="space-y-2">
        {cur.loads.map((l, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className="w-8 font-semibold" style={{ color: SC[i] }}>S{i + 1}</span>
            <div className="relative h-6 flex-1 rounded bg-zinc-100">
              <div className="h-full rounded" style={{ width: `${((l / maxLoad) * 100).toFixed(2)}%`, backgroundColor: SC[i] }} />
              <div
                className="absolute top-0 h-full border-l-2 border-dashed border-zinc-800"
                style={{ left: `${((cur.ideal[i] / maxLoad) * 100).toFixed(2)}%` }}
              />
            </div>
            <span className="w-14 text-right tabular-nums text-zinc-600">{l}</span>
          </div>
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="Places on ring" value={`${weights.reduce((a, w) => a + Math.max(1, Math.round(v * w)), 0)}`} />
        <Readout label="Busiest ÷ fair" value={cur.ratio.toFixed(2)} color={cur.ratio > 1.3 ? C.red : C.green} />
        <Readout label="Idlest ÷ fair" value={cur.low.toFixed(2)} />
      </Readouts>
      <Plot x={[0, Math.log2(200) + 0.2]} y={[1, yMax]} ariaLabel="The busiest server's load compared with fair, as places per server increase" width={520} height={220}
        xLabel="places per server (doubling steps)" yLabel="busiest ÷ fair"
        xTicks={[0, 1, 2, 3, 4, 5, 6, 7]} formatX={(t) => String(Math.round(2 ** t))}>
        {(s) => (
          <>
            <Polyline s={s} points={curve} color={C.blue} />
            {curve.map((p, i) => (
              <Dot s={s} key={i} x={p[0]} y={p[1]} r={3} color={C.blue} />
            ))}
            <Dot s={s} x={Math.log2(v)} y={cur.ratio} r={6} color={C.red} title={`v=${v}`} />
            <Polyline s={s} points={[[0, 1], [Math.log2(200) + 0.2, 1]]} color={C.green} />
          </>
        )}
      </Plot>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. replication                                                      */
/* ------------------------------------------------------------------ */
export function ReplicaDemo() {
  const [ki, setKi] = useState(6);
  const [rf, setRf] = useState(3);
  const [vn, setVn] = useState<"1" | "6">("6");
  const ring = useMemo(() => buildRing([0, 1, 2, 3, 4], () => Number(vn)), [vn]);
  const walk = useMemo(() => {
    const out: number[] = [];
    const seen = new Set<number>();
    const start = succ(ring, KEY_F[ki]);
    for (let j = 0; j < ring.length && out.length < rf; j++) {
      const idx = (start + j) % ring.length;
      if (!seen.has(ring[idx].s)) {
        seen.add(ring[idx].s);
        out.push(idx);
      }
    }
    return out;
  }, [ring, ki, rf]);
  const kp = onRing(KEY_F[ki]);
  const last = ring[walk[walk.length - 1]];
  const span = (((last.pos - KEY_F[ki]) % 1) + 1) % 1;
  const ep = onRing(last.pos);
  const reps = walk.map((i) => ring[i].s);
  return (
    <Figure
      title="Copies: the next R different servers"
      caption="Walk clockwise from the key (triangle). Keep the first R different servers and skip repeat places. Those servers hold copies. With 2 or more copies, one can fail and the key is safe."
      layout="side"
      controls={
        <ControlGrid cols={3}>
          <Slider label="Key" value={ki + 1} onChange={(x) => setKi(x - 1)} min={1} max={40} step={1} format={(x) => `key-${x}`} />
          <Slider label="Copies (R)" value={rf} onChange={setRf} min={1} max={4} step={1} />
          <Segmented label="Places per server" value={vn} onChange={setVn} options={[{ value: "1", label: "1" }, { value: "6", label: "6" }]} />
        </ControlGrid>
      }
    >
      <svg viewBox="0 0 380 380" className="mx-auto h-auto w-full max-w-[420px]" role="img" aria-label="Where the copies of one key sit on the ring">
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#d4d4d8" strokeWidth={2} />
        <path
          d={`M ${kp[0]} ${kp[1]} A ${R} ${R} 0 ${span > 0.5 ? 1 : 0} 1 ${ep[0]} ${ep[1]}`}
          fill="none"
          stroke="#111"
          strokeWidth={3}
          strokeDasharray="6 4"
        />
        {ring.map((p, i) => {
          const pt = onRing(p.pos);
          const rank = walk.indexOf(i);
          return (
            <g key={i}>
              <circle cx={pt[0]} cy={pt[1]} r={rank >= 0 ? 10 : 5} fill={SC[p.s]} stroke="#fff" strokeWidth={2} opacity={rank >= 0 ? 1 : 0.55}>
                <title>{`S${p.s + 1} place ${p.v}`}</title>
              </circle>
              {rank >= 0 && (
                <text x={pt[0]} y={pt[1]} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill="#fff">
                  {rank + 1}
                </text>
              )}
            </g>
          );
        })}
        <polygon points={`${kp[0]},${kp[1] - 9} ${kp[0] + 8},${kp[1] + 6} ${kp[0] - 8},${kp[1] + 6}`} fill="#111" />
        <text x={CX} y={CY} textAnchor="middle" fontSize={13} fontWeight={700} fill="#111">{`key-${ki + 1}`}</text>
        <text x={CX} y={CY + 18} textAnchor="middle" fontSize={11} fill="#666">{`R = ${rf}`}</text>
      </svg>
      <Readouts cols={2}>
        <Readout label="First (coordinator)" value={`S${reps[0] + 1}`} color={SC[reps[0]]} />
        <Readout label="Servers with a copy" value={reps.map((s) => `S${s + 1}`).join(", ")} />
      </Readouts>
    </Figure>
  );
}
