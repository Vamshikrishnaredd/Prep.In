"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Figure, Readouts, Readout } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { C } from "@/components/viz/colors";
import { Plot, FnPath, Rect, Dot, Label, Polyline, VLine, Legend } from "@/components/viz/plot";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";

/* ------------------------------------------------------------------ helpers */

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const num = (n: number) => Math.round(n).toLocaleString("en-US");
const dec = (n: number, d = 1) => n.toFixed(d);
const cr = (n: number) => `₹ ${num(n)} crore`;

/* ============================================================ 1. FIVE FORCES */

type Force = { label: string; slider: string; strong: string };
const FORCES: Force[] = [
  { label: "Rivalry", slider: "Rivalry among existing firms", strong: "many firms, similar products, everyone cuts price or offers longer credit, and customers switch at no cost" },
  { label: "New entrants", slider: "Threat of new entrants (high = easy to enter)", strong: "little licensing, no patents, small capital needs, weak brands and no distribution edge for incumbents" },
  { label: "Substitutes", slider: "Threat of substitutes", strong: "another product gives an equal or better experience and customers can switch at low or no cost" },
  { label: "Suppliers", slider: "Bargaining power of suppliers", strong: "few suppliers, they sell a critical input, there is no substitute for it, and switching away is costly" },
  { label: "Buyers", slider: "Bargaining power of buyers", strong: "products are standard, rivals fight for the same buyers, close substitutes exist and switching costs are low" },
];

const PRESETS: { value: string; label: string; v: number[] }[] = [
  { value: "airline", label: "Airlines", v: [9, 6, 5, 8, 8] },
  { value: "telecom", label: "Telecom", v: [9, 5, 5, 6, 8] },
  { value: "fmcg", label: "FMCG", v: [5, 3, 3, 3, 4] },
  { value: "it", label: "IT services", v: [4, 4, 4, 3, 5] },
  { value: "edu", label: "Education", v: [2, 2, 3, 2, 2] },
];

function radarPoint(i: number, frac: number, R: number, cx: number, cy: number) {
  const a = ((i * 72 - 90) * Math.PI) / 180;
  return [r3(cx + R * frac * Math.cos(a)), r3(cy + R * frac * Math.sin(a))] as const;
}

export function FiveForcesRadar() {
  const [preset, setPreset] = useState("airline");
  const [v, setV] = useState<number[]>(PRESETS[0].v);
  const cx = 180;
  const cy = 150;
  const R = 100;
  const avg = v.reduce((a, b) => a + b, 0) / 5;
  const score = Math.round((10 - avg) * 10);
  let strongest = 0;
  v.forEach((x, i) => {
    if (x > v[strongest]) strongest = i;
  });
  const verdict = avg <= 4 ? "Attractive" : avg < 6.5 ? "Mixed" : "Unattractive";
  const power = avg <= 4 ? "Strong" : avg < 6.5 ? "Moderate" : "Weak";
  const col = avg <= 4 ? C.green : avg < 6.5 ? C.yellow : C.red;
  const poly = v.map((x, i) => radarPoint(i, x / 10, R, cx, cy).join(",")).join(" ");
  return (
    <Figure
      title="Porter's five forces: squeeze a fictional industry"
      caption="Scores are illustrative judgements from 0 (force is weak) to 10 (force is very strong). A bigger shape means more pressure on profits. The presets are rough textbook cases, not data."
      controls={
        <>
          <Segmented
            label="Preset"
            options={PRESETS.map((p) => ({ value: p.value, label: p.label }))}
            value={preset}
            onChange={(x) => {
              setPreset(x);
              const p = PRESETS.find((q) => q.value === x);
              if (p) setV(p.v);
            }}
          />
          <ControlGrid cols={3}>
            {FORCES.map((f, i) => (
              <Slider
                key={f.label}
                label={f.slider}
                value={v[i]}
                min={0}
                max={10}
                step={1}
                onChange={(x) => {
                  setPreset("custom");
                  setV((old) => old.map((y, j) => (j === i ? x : y)));
                }}
              />
            ))}
          </ControlGrid>
        </>
      }
    >
      <svg viewBox="-30 0 420 300" className="mx-auto h-auto w-full max-w-md" role="img" aria-label="Radar chart of the five forces">
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <polygon key={g} points={[0, 1, 2, 3, 4].map((i) => radarPoint(i, g, R, cx, cy).join(",")).join(" ")} fill="none" stroke={C.grid} strokeWidth={1} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => {
          const [x, y] = radarPoint(i, 1, R, cx, cy);
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke={C.grid} strokeWidth={1} />;
        })}
        <polygon points={poly} fill={col} fillOpacity={0.3} stroke={col} strokeWidth={2} />
        {v.map((x, i) => {
          const [px, py] = radarPoint(i, x / 10, R, cx, cy);
          return <circle key={i} cx={px} cy={py} r={4} fill={i === strongest ? C.red : col} />;
        })}
        {FORCES.map((f, i) => {
          const [lx, ly] = radarPoint(i, 1.2, R, cx, cy);
          const c = Math.cos(((i * 72 - 90) * Math.PI) / 180);
          const anchor = c > 0.3 ? "start" : c < -0.3 ? "end" : "middle";
          return (
            <text key={f.label} x={lx} y={ly + 4} textAnchor={anchor} fontSize={12} fontWeight={i === strongest ? 700 : 500} fill={i === strongest ? C.red : C.text}>
              {f.label}
            </text>
          );
        })}
      </svg>
      <Readouts cols={4}>
        <Readout label="Average force" value={`${dec(avg)} / 10`} />
        <Readout label="Attractiveness" value={`${score} / 100`} color={col} sub={verdict} />
        <Readout label="Pricing power" value={power} />
        <Readout label="Biggest squeeze" value={FORCES[strongest].label} color={C.red} />
      </Readouts>
      <p className="mt-3 text-sm text-zinc-700">
        <span className="font-semibold">{FORCES[strongest].label}</span> is the strongest force here. It is strong when {FORCES[strongest].strong}. Management skill cannot undo a
        structure like this, which is why investors check the industry before the company.
      </p>
    </Figure>
  );
}

/* ============================================================ 2. MARKET SIZING */

function BarRow({ label, value, max, color, sub }: { label: string; value: number; max: number; color: string; sub?: string }) {
  const w = Math.max(2, (value / max) * 100);
  return (
    <div className="my-1.5">
      <div className="flex justify-between text-xs text-zinc-600">
        <span>{label}</span>
        <span className="font-mono font-semibold text-zinc-900">
          {cr(value)}
          {sub ? ` · ${sub}` : ""}
        </span>
      </div>
      <div className="mt-0.5 h-5 rounded bg-zinc-100">
        <div className="h-5 rounded" style={{ width: `${w.toFixed(2)}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

export function MarketSizer() {
  const [hh, setHh] = useState(25);
  const [pen, setPen] = useState(12);
  const [spend, setSpend] = useState(1800);
  const [a, setA] = useState(1200);
  const [b, setB] = useState(1500);
  const [c, setC] = useState(900);
  const [unorg, setUnorg] = useState(25);
  const [target, setTarget] = useState(40);
  const top = hh * (pen / 100) * spend;
  const bottom = (a + b + c) / (1 - unorg / 100);
  const gap = top - bottom;
  const gapPct = (Math.abs(gap) / ((top + bottom) / 2)) * 100;
  const potential = hh * (target / 100) * spend;
  const max = Math.max(top, bottom, potential);
  return (
    <Figure
      title="Size the market two ways: top-down and bottom-up"
      caption="A fictional product, Kaveri packaged millet snacks. Money is in ₹ crore. Top-down starts from households; bottom-up starts from what listed firms sell, then adds the unorganised part you cannot see."
      controls={
        <>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Top-down: households × penetration × spend</p>
          <ControlGrid cols={3}>
            <Slider label="Households (crore)" value={hh} min={10} max={40} step={1} onChange={setHh} />
            <Slider label="Penetration (% who buy)" value={pen} min={2} max={40} step={1} onChange={setPen} format={(x) => `${x}%`} />
            <Slider label="Spend per household per year (₹)" value={spend} min={500} max={5000} step={100} onChange={setSpend} format={num} />
          </ControlGrid>
          <p className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">Bottom-up: listed firms, grossed up</p>
          <ControlGrid cols={4}>
            <Slider label="Firm A sales (₹ crore)" value={a} min={200} max={3000} step={100} onChange={setA} format={num} />
            <Slider label="Firm B sales (₹ crore)" value={b} min={200} max={3000} step={100} onChange={setB} format={num} />
            <Slider label="Firm C sales (₹ crore)" value={c} min={200} max={3000} step={100} onChange={setC} format={num} />
            <Slider label="Unorganised share of market" value={unorg} min={0} max={60} step={5} onChange={setUnorg} format={(x) => `${x}%`} />
          </ControlGrid>
          <p className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">Potential: where could penetration go?</p>
          <ControlGrid cols={3}>
            <Slider label="Target penetration" value={target} min={5} max={80} step={5} onChange={setTarget} format={(x) => `${x}%`} />
          </ControlGrid>
        </>
      }
    >
      <BarRow label="Top-down estimate (current market)" value={top} max={max} color={C.blue} />
      <BarRow label="Bottom-up estimate (current market)" value={bottom} max={max} color={C.orange} />
      <BarRow label={`Potential market at ${target}% penetration`} value={potential} max={max} color={C.green} />
      <Readouts cols={4}>
        <Readout label="Top-down" value={cr(top)} sub="=B2*B3/100*B4" />
        <Readout label="Bottom-up" value={cr(bottom)} sub="=SUM(B6:B8)/(1-B9)" />
        <Readout label="Gap between methods" value={`${dec(gapPct)}%`} color={gapPct > 15 ? C.red : C.green} sub={gapPct > 15 ? "re-check assumptions" : "methods roughly agree"} />
        <Readout label="Headroom" value={`${dec(potential / top)}×`} sub="potential ÷ current" />
      </Readouts>
      <p className="mt-3 text-sm text-zinc-700">
        Households are in crore and spend is in ₹, so households × penetration × spend gives a figure in ₹ crore directly. An industry with low penetration has room to grow; as penetration
        approaches the target, growth slows.
      </p>
    </Figure>
  );
}

/* ============================================================ 3. LIFE CYCLE */

function curve(rev: boolean) {
  return (t: number) => {
    const base = 100 / (1 + Math.exp(-(t - 3.2) / 0.7));
    const decl = 1 - 0.8 / (1 + Math.exp(-(t - 8.5) / 0.8));
    const revival = rev ? 70 / (1 + Math.exp(-(t - 10.8) / 0.5)) : 0;
    return base * decl + revival;
  };
}

type StageKey = "pioneer" | "growth" | "mature" | "decline" | "revival";
const STAGES: { key: StageKey; name: string; from: number; to: number; color: string; growth: string; margins: string; cash: string; payout: string; risk: string }[] = [
  { key: "pioneer", name: "Pioneering", from: 0, to: 2, color: C.violet, growth: "Huge in percent, from a tiny base", margins: "Negative or thin", cash: "Heavy spending, little coming in", payout: "No dividend", risk: "The idea may not work" },
  { key: "growth", name: "Growth", from: 2, to: 5, color: C.green, growth: "Steep: customers adopt fast", margins: "Rising as scale builds", cash: "Still needs cash for capacity", payout: "Low dividend, profits reinvested", risk: "Many new rivals arrive" },
  { key: "mature", name: "Matured", from: 5, to: 8, color: C.blue, growth: "Slow: most possible buyers already use it", margins: "Highest and steadiest", cash: "Generates more cash than it needs", payout: "High dividends and buybacks", risk: "Complacency, substitutes" },
  { key: "decline", name: "Declining", from: 8, to: 10.5, color: C.red, growth: "Negative: a new product takes the customers", margins: "Squeezed", cash: "Cash from running down assets", payout: "Pay out cash, shrink capex", risk: "Value trap: looks cheap, keeps falling" },
  { key: "revival", name: "Reinvention", from: 10.5, to: 12, color: C.orange, growth: "Positive again if a new use is found", margins: "Depends on the new use", cash: "Needs fresh investment", payout: "Resets to the growth pattern", risk: "Very rare: do not assume it" },
];

export function LifeCycleExplorer() {
  const [t, setT] = useState(1);
  const [rev, setRev] = useState(false);
  const f = useMemo(() => curve(rev), [rev]);
  const stage = STAGES.find((s) => t >= s.from && t < s.to) ?? STAGES[4];
  const shown = stage.key === "revival" && !rev ? STAGES[3] : stage;
  const y = f(t);
  const prev = t >= 1 ? f(t - 1) : null;
  const g = prev !== null && prev > 0.5 ? (y / prev - 1) * 100 : null;
  return (
    <Figure
      title="The business life cycle: slide along the curve"
      caption="Industry sales over time for a fictional industry (the units are arbitrary). The curve is drawn in code, so stage boundaries are fixed. The stage table is a general finance pattern, not a workbook table."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Time (years)" value={t} min={0} max={rev ? 12 : 10.4} step={0.1} onChange={setT} format={(x) => dec(x)} />
          <Toggle
            label="Allow reinvention (a new use restarts the cycle)"
            checked={rev}
            onChange={(x) => {
              setRev(x);
              if (!x && t > 10.4) setT(10.4);
            }}
          />
        </ControlGrid>
      }
    >
      <Plot x={[0, 12]} y={[0, 110]} ariaLabel="S-curve of industry sales through the life cycle" xLabel="Time" yLabel="Industry sales">
        {(s) => (
          <>
            {STAGES.filter((st) => st.key !== "revival" || rev).map((st) => (
              <Rect key={st.key} s={s} x0={st.from} y0={0} x1={st.to} y1={110} fill={st.color} opacity={st.key === shown.key ? 0.22 : 0.08} />
            ))}
            {STAGES.filter((st) => st.key !== "revival" || rev).map((st) => (
              <Label key={st.key + "l"} s={s} x={(st.from + st.to) / 2} y={104} anchor="middle" size={11} color={st.color}>
                {st.name}
              </Label>
            ))}
            <FnPath s={s} f={f} from={0} to={rev ? 12 : 10.4} color={C.ink} width={2.5} />
            <VLine s={s} x={t} color={shown.color} />
            <Dot s={s} x={t} y={y} r={7} color={shown.color} title="You are here" />
          </>
        )}
      </Plot>
      <Readouts cols={4}>
        <Readout label="Stage" value={shown.name} color={shown.color} />
        <Readout label="Growth now" value={g === null ? "n/a (tiny base)" : `${g >= 0 ? "+" : "−"}${dec(Math.abs(g), 0)}% a year`} />
        <Readout label="Margins" value={shown.margins} />
        <Readout label="Dividends" value={shown.payout} />
      </Readouts>
      <p className="mt-3 text-sm text-zinc-700">
        <span className="font-semibold">Growth:</span> {shown.growth}. <span className="font-semibold">Cash:</span> {shown.cash}. <span className="font-semibold">Watch for:</span> {shown.risk}.
      </p>
    </Figure>
  );
}

/* ---------- value migration sort ---------- */

const MIGRATION_KINDS = [
  { value: "geo", label: "Across geographies" },
  { value: "ind", label: "Across industries" },
  { value: "chain", label: "Across the value chain" },
  { value: "firm", label: "Between rivals" },
];
const MIGRATION_CASES: { text: string; kind: string; why: string }[] = [
  { text: "A cheaper process lets one country make solar panels at the lowest cost in the world. Panel plants in dearer countries close.", kind: "geo", why: "Value moves from one country to another." },
  { text: "Music-streaming apps take listeners away. Shops selling CDs shut down.", kind: "ind", why: "One industry gains at the cost of a different industry." },
  { text: "A price war among phone-plan companies cuts their profits, while video-app companies earn more because people use far more data.", kind: "chain", why: "Value moves between layers of the same chain: network operators lose, content providers gain." },
  { text: "Two fictional private banks serve the same city. One launches a smooth mobile app and the other loses depositors to it.", kind: "firm", why: "Same industry, but a rival's edge is gone and another's grows." },
  { text: "Cheaper skilled labour and good networks help one country win outsourcing contracts that high-cost countries used to hold.", kind: "geo", why: "Value moves to a geography with a cost advantage." },
  { text: "Phones with good cameras become common. Sales of basic pocket cameras fall away.", kind: "ind", why: "A substitute from another industry wins the customer." },
];

export function ValueMigrationSort() {
  const [ans, setAns] = useState<(string | null)[]>(MIGRATION_CASES.map(() => null));
  const done = ans.filter((x) => x !== null).length;
  const right = ans.filter((x, i) => x === MIGRATION_CASES[i].kind).length;
  return (
    <Figure
      title="Name the kind of value migration"
      caption="Value migration means a long-term advantage moves to some players at the cost of others. Pick one of the four kinds the workbook lists for each story."
      controls={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setAns(MIGRATION_CASES.map(() => null))}
        >
          Start again
        </Button>
      }
    >
      <ul className="space-y-3">
        {MIGRATION_CASES.map((cs, i) => (
          <li key={i} className="rounded-xl border border-zinc-200 bg-white p-3">
            <p className="text-sm text-zinc-800">{cs.text}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {MIGRATION_KINDS.map((k) => {
                const picked = ans[i] === k.value;
                const reveal = ans[i] !== null;
                const isRight = k.value === cs.kind;
                const bg = reveal && isRight ? "#dcfce7" : reveal && picked ? "#fee2e2" : "#ffffff";
                return (
                  <button
                    key={k.value}
                    type="button"
                    disabled={reveal}
                    onClick={() => setAns((old) => old.map((x, j) => (j === i ? k.value : x)))}
                    className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:cursor-default"
                    style={{ backgroundColor: bg }}
                  >
                    {k.label}
                  </button>
                );
              })}
            </div>
            {ans[i] !== null && <p className="mt-2 text-xs text-zinc-600">{ans[i] === cs.kind ? "Right. " : "Not quite. "}{cs.why}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm font-semibold text-zinc-800">
        Score: {right} of {done} answered
      </p>
    </Figure>
  );
}

/* ============================================================ 4. CYCLICAL VS DEFENSIVE */

const SECTORS = [
  { key: "def", label: "Defensive (food, healthcare)", beta: 0.2, color: C.green },
  { key: "semi", label: "Semi-cyclical (consumer durables)", beta: 1, color: C.orange },
  { key: "deep", label: "Deep cyclical (capital goods, steel)", beta: 2.5, color: C.red },
];
const gdp = (A: number) => (t: number) => 5 + A * Math.sin((2 * Math.PI * t) / 8);

export function CycleSimulator() {
  const [A, setA] = useState(4);
  const g = gdp(A);
  const pts = useMemo(() => Array.from({ length: 65 }, (_, k) => k / 4), []);
  const worst = SECTORS.map((s) => 8 - s.beta * A);
  return (
    <Figure
      title="One recession, three kinds of industry"
      caption="Synthetic data. Economy growth swings around 5% a year. Each industry's sales growth is 8% plus its sensitivity to the swing: 0.2, 1.0 and 2.5 times. Slide the depth of the downturn."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Size of the economic swing (± points of growth)" value={A} min={1} max={4} step={0.5} onChange={setA} format={(x) => dec(x)} />
        </ControlGrid>
      }
    >
      <Plot x={[0, 16]} y={[-6, 20]} ariaLabel="Sales growth of defensive, semi-cyclical and deep cyclical industries over two economic cycles" xLabel="Years" yLabel="Sales growth, % a year" grid>
        {(s) => (
          <>
            <Polyline s={s} points={pts.map((t) => [t, g(t)] as [number, number])} color={C.muted} />
            {SECTORS.map((sec) => (
              <Polyline key={sec.key} s={s} points={pts.map((t) => [t, 8 + sec.beta * (g(t) - 5)] as [number, number])} color={sec.color} />
            ))}
          </>
        )}
      </Plot>
      <Legend items={[{ label: "Economy growth", color: C.muted }, ...SECTORS.map((s) => ({ label: s.label, color: s.color }))]} />
      <Readouts cols={3}>
        {SECTORS.map((s, i) => (
          <Readout key={s.key} label={`Worst year: ${s.key === "def" ? "defensive" : s.key === "semi" ? "semi-cyclical" : "deep cyclical"}`} value={`${worst[i] >= 0 ? "" : "−"}${dec(Math.abs(worst[i]))}%`} color={s.color} />
        ))}
      </Readouts>
    </Figure>
  );
}

const SORT_ITEMS = [
  { name: "Packaged food", kind: "def", why: "Food is a defensive industry: people keep eating when income falls." },
  { name: "Consumer durables (fridges, TVs)", kind: "semi", why: "Sales rise in good times and fall in bad, but a base of replacement demand stays." },
  { name: "Capital goods (heavy machinery)", kind: "deep", why: "Firms put expansion on hold in a downturn, so orders collapse, then jump at the first sign of recovery." },
  { name: "Healthcare", kind: "def", why: "Low income elasticity: illness does not wait for good times." },
  { name: "Steel", kind: "deep", why: "Driven by the economic and commodity cycles, so revenue swings hard." },
  { name: "Agricultural inputs (seeds, fertiliser)", kind: "def", why: "Farming goes on every season, so demand is steady." },
];
const SORT_BUCKETS = [
  { value: "def", label: "Defensive" },
  { value: "semi", label: "Semi-cyclical" },
  { value: "deep", label: "Deep cyclical" },
];

export function CycleSort() {
  const [i, setI] = useState(0);
  const [res, setRes] = useState<(boolean | null)[]>(SORT_ITEMS.map(() => null));
  const [last, setLast] = useState<string | null>(null);
  const item = SORT_ITEMS[Math.min(i, SORT_ITEMS.length - 1)];
  const finished = i >= SORT_ITEMS.length;
  const score = res.filter((x) => x === true).length;
  return (
    <Figure
      title="Sort the industry"
      caption="Classify each industry the way the workbook does: defensive, semi-cyclical or deep cyclical."
      controls={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setI(0);
            setRes(SORT_ITEMS.map(() => null));
            setLast(null);
          }}
        >
          Start again
        </Button>
      }
    >
      {finished ? (
        <p className="text-sm font-semibold text-zinc-800">
          Done. You got {score} of {SORT_ITEMS.length} right.
        </p>
      ) : (
        <>
          <p className="text-xs text-zinc-500">
            Industry {i + 1} of {SORT_ITEMS.length}
          </p>
          <p className="my-2 text-lg font-semibold text-zinc-900">{item.name}</p>
          <div className="flex flex-wrap gap-2">
            {SORT_BUCKETS.map((b) => (
              <Button
                key={b.value}
                variant="secondary"
                disabled={last !== null}
                onClick={() => {
                  setLast(b.value);
                  setRes((old) => old.map((x, j) => (j === i ? b.value === item.kind : x)));
                }}
              >
                {b.label}
              </Button>
            ))}
          </div>
          {last !== null && (
            <div className="mt-3 text-sm text-zinc-700">
              <p className="font-semibold">{last === item.kind ? "Correct." : `Not quite: it is ${SORT_BUCKETS.find((b) => b.value === item.kind)?.label.toLowerCase()}.`}</p>
              <p>{item.why}</p>
              <div className="mt-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setI(i + 1);
                    setLast(null);
                  }}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </Figure>
  );
}

/* ============================================================ 5. LANDSCAPE: CONCENTRATION */

const CONC_PRESETS: { value: string; label: string; v: number[] }[] = [
  { value: "frag", label: "Fragmented", v: [12, 10, 8, 6, 5] },
  { value: "mod", label: "Moderate", v: [30, 25, 15, 10, 5] },
  { value: "oli", label: "Oligopoly", v: [40, 30, 20, 5, 3] },
  { value: "mono", label: "Near monopoly", v: [75, 10, 5, 3, 2] },
];
const FIRM_NAMES = ["Firm 1", "Firm 2", "Firm 3", "Firm 4", "Firm 5"];
const FIRM_COLORS = [C.blue, C.orange, C.aqua, C.yellow, C.magenta];

export function ConcentrationLab() {
  const [preset, setPreset] = useState("mod");
  const [v, setV] = useState<number[]>(CONC_PRESETS[1].v);
  const sum = v.reduce((a, b) => a + b, 0);
  const rest = 100 - sum;
  const hhi = v.reduce((a, b) => a + b * b, 0);
  const sorted = [...v].sort((a, b) => b - a);
  const cr4 = sorted.slice(0, 4).reduce((a, b) => a + b, 0);
  const label = hhi < 1500 ? "Low concentration" : hhi <= 2500 ? "Moderate concentration" : "High concentration";
  const col = hhi < 1500 ? C.green : hhi <= 2500 ? C.yellow : C.red;
  return (
    <Figure
      title="How crowded is the industry? Concentration and HHI"
      caption="Set the market shares of the five biggest firms; the rest is treated as many tiny firms. HHI is a common measure but it is not in the workbook, so treat it as an extra tool. The 1,500 and 2,500 cut-offs are a rule of thumb."
      controls={
        <>
          <Segmented
            label="Preset"
            options={CONC_PRESETS.map((p) => ({ value: p.value, label: p.label }))}
            value={preset}
            onChange={(x) => {
              setPreset(x);
              const p = CONC_PRESETS.find((q) => q.value === x);
              if (p) setV(p.v);
            }}
          />
          <ControlGrid cols={3}>
            {FIRM_NAMES.map((n, i) => (
              <Slider
                key={n}
                label={`${n} share`}
                value={v[i]}
                min={0}
                max={100}
                step={1}
                format={(x) => `${x}%`}
                onChange={(x) => {
                  setPreset("custom");
                  setV((old) => {
                    const others = old.reduce((a, b, j) => (j === i ? a : a + b), 0);
                    const capped = Math.min(x, 100 - others);
                    return old.map((y, j) => (j === i ? capped : y));
                  });
                }}
              />
            ))}
          </ControlGrid>
        </>
      }
    >
      <div className="flex h-8 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50" role="img" aria-label="Stacked bar of market shares">
        {v.map((x, i) => (
          <div key={i} className="h-8" style={{ width: `${x.toFixed(2)}%`, backgroundColor: FIRM_COLORS[i] }} title={`${FIRM_NAMES[i]} ${x}%`} />
        ))}
        <div className="h-8" style={{ width: `${rest.toFixed(2)}%`, backgroundColor: "#e4e4e7" }} title="Everyone else" />
      </div>
      <p className="mt-1 text-xs text-zinc-500">Grey = all other firms combined ({rest}%).</p>
      <Readouts cols={4}>
        <Readout label="Top-4 share (CR4)" value={`${cr4}%`} />
        <Readout label="HHI" value={num(hhi)} color={col} sub="=SUMSQ(B2:B6)" />
        <Readout label="Reading" value={label} color={col} />
        <Readout label="Others combined" value={`${rest}%`} />
      </Readouts>
      <p className="mt-3 text-sm text-zinc-700">
        HHI adds the squares of the shares, so one giant firm counts far more than many small ones. Rivalry is usually fiercer when there are many similar firms; in a crowded field no one can pass an input-cost rise on to customers easily, and profit margins suffer.
      </p>
    </Figure>
  );
}

/* ============================================================ 6. KPI MATCH */

const KPI_OPTS = [
  "Passenger-km and occupancy rate",
  "Net interest margin, NPA ratio, CASA ratio",
  "Revenue per FTE and attrition",
  "ARPU and subscriber churn",
  "Same-store sales growth and store count",
  "TRPs or viewership and ad realisation",
  "Volume, realisations and capacity utilisation",
  "Volume growth and average price growth",
];
const KPI_ROWS: { industry: string; ans: number; why: string }[] = [
  { industry: "Airlines", ans: 0, why: "Price is per passenger and per km flown, and seats are the capacity limit." },
  { industry: "Banks and NBFCs", ans: 1, why: "The product is a loan, the price is interest, and the limits are deposits and regulatory capital." },
  { industry: "IT services and BPO", ans: 2, why: "Billing is per person per month (FTE), and the people are the constraint." },
  { industry: "Telecom", ans: 3, why: "The subscriber is the unit of pricing, and market size is limited by the population." },
  { industry: "Organised retail", ans: 4, why: "Growth depends on opening stores in good localities, so compare like-for-like stores." },
  { industry: "Media (TV, print, online)", ans: 5, why: "Advertisers pay for audience, and advertising space or airtime is limited." },
  { industry: "Automobiles and capital goods", ans: 6, why: "Units sold are the price unit, and plant capacity is the main internal limit." },
  { industry: "Consumer goods", ans: 7, why: "Units are the price unit, so track how many are sold and at what average price." },
];

export function KpiMatcher() {
  const [sel, setSel] = useState<number[]>(KPI_ROWS.map(() => -1));
  const [checked, setChecked] = useState(false);
  const right = sel.filter((p, i) => p === KPI_ROWS[i].ans).length;
  return (
    <Figure
      title="Match each industry to its key metric"
      caption="Choose a metric for every row, then press Check. The right metric follows from the unit of pricing and the main constraint of the industry."
      controls={
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setChecked(true)} disabled={sel.some((p) => p < 0)}>
            Check
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setSel(KPI_ROWS.map(() => -1));
              setChecked(false);
            }}
          >
            Reset
          </Button>
        </div>
      }
    >
      <ul className="space-y-2">
        {KPI_ROWS.map((r, i) => {
          const ok = sel[i] === r.ans;
          return (
            <li key={r.industry} className="rounded-xl border border-zinc-200 bg-white p-2.5">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm font-semibold text-zinc-900">{r.industry}</span>
                <select
                  className="min-w-0 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-800 sm:w-72"
                  value={sel[i]}
                  aria-label={`Metric for ${r.industry}`}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setChecked(false);
                    setSel((old) => old.map((x, j) => (j === i ? val : x)));
                  }}
                >
                  <option value={-1}>Choose a metric...</option>
                  {KPI_OPTS.map((o, k) => (
                    <option key={o} value={k}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>
              {checked && (
                <p className="mt-1.5 text-xs" style={{ color: ok ? "#15803d" : "#b91c1c" }}>
                  {ok ? "Correct. " : `Correct answer: ${KPI_OPTS[r.ans]}. `}
                  <span className="text-zinc-600">{r.why}</span>
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {checked && <p className="mt-3 text-sm font-semibold text-zinc-800">Score: {right} of {KPI_ROWS.length}</p>}
    </Figure>
  );
}

/* ============================================================ 7. TAX */

const surchargeRate = (income: number) => (income > 10 ? 0.12 : income >= 1 ? 0.07 : 0);

export function TaxFigures() {
  const [taxable, setTaxable] = useState(60);
  const [book, setBook] = useState(300);
  const [small, setSmall] = useState(false);
  const [sale, setSale] = useState(1000);
  const [buy, setBuy] = useState(600);
  const [rate, setRate] = useState("18");
  const base = small ? 0.25 : 0.3;
  const it = taxable * base;
  const mat = book * 0.15;
  const matApplies = it < mat;
  const payable = Math.max(it, mat);
  const sr = surchargeRate(taxable);
  const sur = payable * sr;
  const cess = (payable + sur) * 0.04;
  const total = payable + sur + cess;
  const rt = Number(rate) / 100;
  const collected = sale * rt;
  const credit = buy * rt;
  const remit = collected - credit;
  return (
    <>
      <Figure
        title="Corporate tax stack: income tax, MAT, surcharge, cess"
        caption="Uses the workbook's rates for assessment year 2025-26. Amounts are in ₹ crore. Rates change by Finance Act, so check the current ones before using them in real work."
        controls={
          <ControlGrid cols={3}>
            <Slider label="Taxable profit (₹ crore)" value={taxable} min={0.5} max={200} step={0.5} onChange={setTaxable} />
            <Slider label="Book profit (₹ crore)" value={book} min={0.5} max={400} step={0.5} onChange={setBook} />
            <Toggle label="Turnover below ₹ 400 crore (25% rate)" checked={small} onChange={setSmall} />
          </ControlGrid>
        }
      >
        <Readouts cols={4}>
          <Readout label={`Income tax at ${small ? 25 : 30}%`} value={dec(it, 2)} />
          <Readout label="MAT at 15% of book profit" value={dec(mat, 2)} color={matApplies ? C.red : undefined} sub={matApplies ? "MAT applies" : "income tax is higher"} />
          <Readout label={`Surcharge at ${Math.round(sr * 100)}%`} value={dec(sur, 2)} sub="on tax payable" />
          <Readout label="Cess at 4%" value={dec(cess, 2)} sub="on tax plus surcharge" />
        </Readouts>
        <Readouts cols={2}>
          <Readout label="Total tax" value={`₹ ${dec(total, 2)} crore`} color={C.blue} sub="=MAX(B2*B3,0.15*B4)*(1+B5)*1.04" />
          <Readout label="MAT credit carried forward" value={matApplies ? `₹ ${dec(mat - it, 2)} crore` : "none"} sub="usable against later tax" />
        </Readouts>
        <p className="mt-3 text-sm text-zinc-700">
          If ordinary income tax comes to less than 15% of book profit, the company pays 15% of book profit instead. The extra paid over ordinary tax becomes a MAT credit for later years. Surcharge is 7% of tax when income is ₹ 1 crore to ₹ 10 crore and 12% above ₹ 10 crore; cess is 4% on tax plus surcharge.
        </p>
      </Figure>
      <Figure
        title="GST: the seller collects, the customer bears it"
        caption="GST is an indirect tax. The seller adds it to the invoice, subtracts the GST already paid on purchases, and sends the balance to the government. Amounts in ₹ thousand; same rate on inputs and sales to keep it simple."
        controls={
          <>
            <Segmented label="GST rate" options={["0", "5", "18", "40"].map((x) => ({ value: x, label: `${x}%` }))} value={rate} onChange={setRate} />
            <ControlGrid cols={2}>
              <Slider label="Sales before GST" value={sale} min={100} max={2000} step={50} onChange={setSale} format={num} />
              <Slider label="Purchases before GST" value={buy} min={0} max={2000} step={50} onChange={setBuy} format={num} />
            </ControlGrid>
          </>
        }
      >
        <Readouts cols={4}>
          <Readout label="Customer pays" value={num(sale + collected)} sub="sales + GST" />
          <Readout label="GST collected" value={dec(collected)} />
          <Readout label="Credit for GST paid" value={dec(credit)} />
          <Readout label="Sent to government" value={dec(remit)} color={remit < 0 ? C.red : C.blue} sub={remit < 0 ? "refund or carry forward" : "balance"} />
        </Readouts>
      </Figure>
    </>
  );
}

/* ============================================================ DRILL */

type Fact = { q: string; a: string; d: string[] };
const FACTS: Fact[] = [
  { q: "In the workbook, an industry is best described as", a: "a grouping of firms offering the same or similar products to meet the same customer need", d: ["a broad category made of several related business sectors", "the parts of an economy that add to national income", "all firms listed on one stock exchange", "firms that share the same promoter group"] },
  { q: "India's standard system for classifying industries is", a: "National Industry Classification (NIC)", d: ["GICS", "NAICS", "SEBI Industry Code", "RBI Sector Code"] },
  { q: "GICS is a four-tier system. The tiers, from broadest to narrowest, are", a: "sectors, industry groups, industries, sub-industries", d: ["industries, sectors, groups, segments", "groups, sectors, sub-sectors, industries", "sectors, industries, segments, products", "industries, sub-industries, sectors, groups"] },
  { q: "How many sectors does GICS have (as per the workbook)?", a: "11", d: ["25", "74", "163", "7"] },
  { q: "Defensive industries are those whose products have", a: "low income elasticity of demand", d: ["high income elasticity of demand", "demand that rises only in recessions", "demand driven mainly by commodity prices", "no demand in a boom"] },
  { q: "Which industry is given in the workbook as deep cyclical?", a: "Capital goods or steel", d: ["Food", "Healthcare", "Consumer durables", "Agricultural inputs"] },
  { q: "Consumer durables are described as", a: "semi-cyclical: base demand keeps sales healthy in a downturn", d: ["defensive: unaffected by the economy", "deep cyclical: sales collapse in a downturn", "secular: driven only by long-term trends", "counter-cyclical: sales rise in a downturn"] },
  { q: "In top-down market sizing, the analyst", a: "starts from macro factors and works down to the industry", d: ["adds up the revenues of individual firms", "uses only the annual reports of the largest firm", "starts from the share price of listed firms", "estimates from the profit of one company"] },
  { q: "In bottom-up market sizing, the analyst", a: "aggregates data of individual companies to get the industry size", d: ["starts from GDP and population", "uses only government forecasts", "works from the growth of the stock index", "starts from the industry's tax payments"] },
  { q: "Secular trends are", a: "long-term trends that displace production or consumption", d: ["short swings that follow the business cycle", "seasonal changes within a year", "trends that occur only in one company", "changes caused only by interest rates"] },
  { q: "Which is NOT one of the causes of secular trends listed in the workbook?", a: "A change in quarterly results of a single firm", d: ["Technological advancement", "Change in income levels", "Demographic changes", "Change in regulation or government policy"] },
  { q: "Which is a type of value migration?", a: "Migration across the value chain", d: ["Migration across credit ratings", "Migration across stock exchanges", "Migration across financial years", "Migration across accounting standards"] },
  { q: "The stages of an industry's life cycle are", a: "pioneering, growth, matured, declining (and rarely, reinvention)", d: ["start-up, boom, bust, closure", "launch, expansion, saturation, delisting", "growth, maturity, recession, recovery", "pioneering, matured, growth, declining"] },
  { q: "Michael Porter's five forces model was developed in", a: "1979", d: ["1959", "1989", "1999", "1969"] },
  { q: "In the five forces model, the vertical forces are", a: "bargaining power of suppliers and of customers", d: ["threat of new entrants and of substitutes", "rivalry and threat of substitutes", "rivalry and threat of new entrants", "regulation and taxation"] },
  { q: "When rivalry in an industry is high, the result is", a: "lower pricing power and lower incomes for participants", d: ["higher pricing power and higher incomes", "lower pricing power but higher incomes", "higher pricing power but lower incomes", "no change in margins"] },
  { q: "High barriers to entry, in the workbook's reading, mean the industry", a: "can charge a premium without losing customers (the 'moat')", d: ["must cut prices to attract buyers", "has weak suppliers by definition", "is always a monopoly", "has no regulation"] },
  { q: "Suppliers' bargaining power is high when", a: "suppliers are few, buyers are many, and the input is critical", d: ["suppliers are many and inputs are standard", "buyers can switch at no cost", "substitutes for the input are easy to find", "the industry has many close rivals"] },
  { q: "PESTLE stands for", a: "Political, Economic, Socio-cultural, Technological, Legal, Environmental", d: ["Price, Economy, Supply, Trade, Labour, Equity", "Political, Equity, Social, Tax, Legal, Economic", "Policy, Economic, Strategic, Technical, Legal, Ethical", "Profit, Efficiency, Scale, Trend, Leverage, Earnings"] },
  { q: "STEEPLED extends PESTLE by adding", a: "Ethics and Demographics", d: ["Equity and Debt", "Earnings and Dividends", "Exports and Duties", "Employment and Deflation"] },
  { q: "Forex reserves and the central bank's monetary policy are, in PESTLE, mainly", a: "economic factors", d: ["political factors", "legal factors", "technological factors", "socio-cultural factors"] },
  { q: "In the BCG matrix, a 'cash cow' is a segment with", a: "low market growth, steady cash from an established share", d: ["high market growth and low share", "high market growth and large share", "low growth and heavy competition with poor cash", "no sales"] },
  { q: "In the BCG matrix, a 'question mark' is a segment in", a: "a fast-growing market with a low market share", d: ["a slow market with a high share", "a fast market with a large share", "a slow market with heavy competition", "a market that has just closed"] },
  { q: "In SCP analysis, return on equity and ROIC belong under", a: "performance", d: ["structure", "conduct", "regulation", "capital"] },
  { q: "In SCP analysis, whether a business is seasonal or round-the-year is part of", a: "conduct", d: ["structure", "performance", "valuation", "taxation"] },
  { q: "The main KPI for an airline is", a: "passenger-km, price per passenger-km and occupancy", d: ["same-store sales growth", "net interest margin", "revenue per FTE", "TRPs"] },
  { q: "For a telecom company, a key metric is", a: "ARPU and subscriber churn", d: ["net interest margin", "same-store sales growth", "passenger-km", "bench strength"] },
  { q: "For an IT services firm, revenue per FTE is useful because", a: "billing is per person per month and the firm is labour driven", d: ["it uses a lot of machinery", "its price depends on airtime", "it earns mostly interest income", "its sales depend on store count"] },
  { q: "Direct taxes are those where", a: "the person who bears the tax is the one who must pay it to the government", d: ["the seller collects the tax from the customer", "only imported goods are taxed", "the state government collects on behalf of the centre", "the tax is paid only by the end consumer"] },
  { q: "Under MAT, if income tax is below 15% of book profit, the company pays", a: "15% of book profit (plus cess and surcharge)", d: ["15% of taxable profit", "30% of book profit", "nothing", "4% of book profit"] },
  { q: "Surcharge and cess are, respectively, charged on", a: "the tax; and the tax plus surcharge", d: ["the profit; and the tax", "the sales; and the profit", "the tax plus cess; and the profit", "the dividend; and the surcharge"] },
  { q: "GST rates in India (per the workbook) range from", a: "0% to 40%", d: ["0% to 28%", "5% to 28%", "0% to 18%", "5% to 40%"] },
  { q: "Per the workbook, most goods and services are charged GST at", a: "5% and 18%", d: ["12% and 28%", "0% and 5%", "18% and 28%", "28% and 40%"] },
  { q: "Excise duty and VAT still apply (outside GST) to", a: "liquor, petrol and diesel", d: ["cement and steel", "food and medicines", "cars and two-wheelers", "mobile phones"] },
  { q: "Security transaction tax mainly affects", a: "stock traders and broking firms", d: ["real estate developers", "car makers", "airlines", "FMCG companies"] },
  { q: "Stamp duty on property registration most directly affects", a: "the real estate industry", d: ["the airline industry", "the textile industry", "the power industry", "the telecom industry"] },
  { q: "A good source of industry information in a company's annual report is", a: "the Management Discussion and Analysis section", d: ["the auditor's independence letter", "the share capital note", "the list of directors", "the dividend history table"] },
  { q: "A deferred tax liability arises when a company", a: "pays less tax now and will pay more later", d: ["pays more tax now and less later", "never pays tax", "pays tax only through MAT", "receives a tax refund"] },
];

function factQuestion(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const { options, answer } = choices(rng, f.a, f.d);
  return { prompt: f.q, options, answer, solution: <>The right answer is: {f.a}.</> };
}

function sizeTopDown(rng: Rng): DrillQuestion {
  const hh = ri(rng, 10, 40);
  const pen = 5 * ri(rng, 1, 8);
  const sp = 100 * ri(rng, 5, 40);
  const ans = hh * pen * (sp / 100);
  const { options, answer } = choices(rng, ans, [ans * 10, ans / 10, hh * sp, hh * pen]);
  return {
    prompt: (
      <>A fictional product is bought by {pen}% of {hh} crore households. Each buying household spends ₹ {num(sp)} a year. Using the top-down method, the market size is closest to</>
    ),
    options: options.map((x) => cr(x)),
    answer,
    solution: (
      <>
        {hh} crore × {pen}% × ₹ {num(sp)} = {hh} × {pen / 100} × {num(sp)} = {num(ans)} (₹ crore, since households are in crore).
      </>
    ),
    shortcut: "Households in crore times a rupee amount per household is already in ₹ crore.",
  };
}

function sizeGrossUp(rng: Rng): DrillQuestion {
  const u = pick(rng, [20, 25, 40]);
  const total = (u === 25 ? 400 : 500) * ri(rng, 4, 16);
  const org = (total * (100 - u)) / 100;
  const a = Math.round(org * 0.3);
  const b = Math.round(org * 0.45);
  const c = org - a - b;
  const { options, answer } = choices(rng, total, [org, Math.round(org * (1 + u / 100)), org + u, Math.round(org / (1 + u / 100))]);
  return {
    prompt: (
      <>
        Three organised firms report sales of {cr(a)}, {cr(b)} and {cr(c)}. A survey shows that about {u}% of the market&apos;s sales come from the unorganised sector. The market size is closest to
      </>
    ),
    options: options.map((x) => cr(x)),
    answer,
    solution: (
      <>
        Organised sales = {num(a)} + {num(b)} + {num(c)} = {num(org)}. These are {100 - u}% of the market, so market = {num(org)} ÷ {(100 - u) / 100} = {cr(total)}.
      </>
    ),
    shortcut: "Divide by the organised share. Do not add the unorganised percentage on top.",
  };
}

function hhiQ(rng: Rng): DrillQuestion {
  let s = [40, 30, 20, 10];
  for (let k = 0; k < 40; k++) {
    const x = 5 * ri(rng, 2, 10);
    const y = 5 * ri(rng, 2, 10);
    const z = 5 * ri(rng, 2, 10);
    const w = 100 - x - y - z;
    if (w >= 5 && w <= 50 && w % 5 === 0) {
      s = [x, y, z, w];
      break;
    }
  }
  s = [...s].sort((p, q) => q - p);
  const hhi = s.reduce((p, q) => p + q * q, 0);
  const cr2 = s[0] + s[1];
  const ask = rng() < 0.5;
  const ans = ask ? hhi : cr2;
  const { options, answer } = choices(rng, ans, ask ? [100, hhi / 10, hhi - 2 * s[0] * s[1], s[0] * s[0]] : [s[0], s[0] + s[1] + s[2], cr2 * 2, 100 - cr2]);
  return {
    prompt: (
      <>
        Four firms hold {s.join("%, ")}% of an industry (they add to 100%). {ask ? "The HHI (sum of squared percentage shares) is" : "The two-firm concentration ratio (CR2) is"}
      </>
    ),
    options: options.map((x) => (ask ? num(x) : `${x}%`)),
    answer,
    solution: ask ? (
      <>
        {s.map((x) => `${x}²`).join(" + ")} = {s.map((x) => num(x * x)).join(" + ")} = {num(hhi)}.
      </>
    ) : (
      <>
        Add the two largest shares: {s[0]} + {s[1]} = {cr2}%.
      </>
    ),
    shortcut: ask ? "Excel: =SUMSQ(range)." : undefined,
  };
}

function cagrQ(rng: Rng): DrillQuestion {
  const n = rng() < 0.5 ? 2 : 3;
  const g = n === 2 ? pick(rng, [10, 20, 25, 40, 50]) : pick(rng, [10, 20, 25, 50]);
  const s0 = n === 2 ? 1600 * ri(rng, 1, 5) : 8000 * ri(rng, 1, 2);
  const s1 = Math.round(s0 * Math.pow(1 + g / 100, n));
  const total = ((s1 / s0 - 1) * 100) / n;
  const { options, answer } = choices(rng, g, [Math.round(total), g + 5, g - 5, Math.round(((s1 - s0) / s1) * 100)]);
  return {
    prompt: <>An industry&apos;s sales grew from {cr(s0)} to {cr(s1)} in {n} years. The compound annual growth rate is closest to</>,
    options: options.map((x) => `${x}%`),
    answer,
    solution: (
      <>
        ({num(s1)} ÷ {num(s0)})^(1/{n}) − 1 = {dec(s1 / s0, 4)}^(1/{n}) − 1 = {g}%. Dividing the total rise by {n} would overstate it.
      </>
    ),
    shortcut: `Excel: =RATE(${n},0,-${s0},${s1})`,
  };
}

function utilQ(rng: Rng): DrillQuestion {
  const cap = 100 * ri(rng, 5, 60);
  const u = 5 * ri(rng, 12, 19);
  const prod = (cap * u) / 100;
  const mode = ri(rng, 0, 2);
  if (mode === 0) {
    const { options, answer } = choices(rng, u, [100 - u, u + 10, u - 10, Math.round((cap / prod) * 100)]);
    return {
      prompt: <>A plant has a capacity of {num(cap)} units a year and made {num(prod)} units. Its capacity utilisation is</>,
      options: options.map((x) => `${x}%`),
      answer,
      solution: <>{num(prod)} ÷ {num(cap)} = {u}%.</>,
    };
  }
  if (mode === 1) {
    const { options, answer } = choices(rng, prod, [cap - prod, cap, Math.round(cap * (u + 10)) / 100, Math.round(cap * (u - 10)) / 100]);
    return {
      prompt: <>A plant has a capacity of {num(cap)} units a year and runs at {u}% utilisation. Its output is</>,
      options: options.map((x) => `${num(x)} units`),
      answer,
      solution: <>{num(cap)} × {u}% = {num(prod)} units.</>,
    };
  }
  const spare = cap - prod;
  const { options, answer } = choices(rng, spare, [prod, cap, Math.round(cap * (u - 10)) / 100, spare + 100]);
  return {
    prompt: <>A plant has a capacity of {num(cap)} units a year and runs at {u}% utilisation. How many more units a year could it make before hitting its limit?</>,
    options: options.map((x) => `${num(x)} units`),
    answer,
    solution: <>Spare = {num(cap)} × {100 - u}% = {num(spare)} units.</>,
  };
}

function caseLet(rng: Rng, force?: number): DrillQuestion {
  return { ...caseLetPart(rng, force), caselet: true };
}

function caseLetPart(rng: Rng, force?: number): DrillQuestion {
  const gr = pick(rng, [10, 20]);
  const n = 2;
  const m0 = gr === 10 ? 2000 * ri(rng, 1, 3) : 500 * ri(rng, 3, 7);
  const total = Math.round(m0 * Math.pow(1 + gr / 100, n));
  const split = pick(rng, [[30, 25, 25], [35, 25, 20], [40, 20, 20]]);
  const f = split.map((x) => (total * x) / 100);
  const org = f[0] + f[1] + f[2];
  const variant = force ?? ri(rng, 0, 3);
  const data = (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm">
      <p className="font-semibold">Sahyadri Tyres: industry data (₹ crore)</p>
      <p>Three organised firms had sales of {num(f[0])}, {num(f[1])} and {num(f[2])} this year. The unorganised sector made up the rest, about 20% of the market. Two years ago the whole market was {num(m0)}.</p>
    </div>
  );
  let q = "";
  let ans = 0;
  let fmt: (x: number) => string = (x) => num(x);
  let dist: number[] = [];
  let sol: ReactNode = null;
  if (variant === 0) {
    q = "What is the total market size this year?";
    ans = total;
    dist = [org, Math.round(org * 1.2), Math.round(org * 1.25), org + 20];
    fmt = (x) => cr(x);
    sol = <>Organised = {num(org)} = 80% of the market, so total = {num(org)} ÷ 0.8 = {num(total)}.</>;
  } else if (variant === 1) {
    q = "What is the market share of the largest organised firm?";
    ans = split[0];
    dist = [Math.round((f[0] / org) * 100), split[0] + 5, split[0] - 5, split[0] + 10];
    fmt = (x) => `${x}%`;
    sol = <>Market = {num(total)} (organised ÷ 0.8). Share = {num(f[0])} ÷ {num(total)} = {split[0]}%.</>;
  } else if (variant === 2) {
    q = "What was the compound annual growth rate of the whole market over the two years?";
    ans = gr;
    dist = [Math.round(((total / m0 - 1) * 100) / n) === gr ? gr + 7 : Math.round(((total / m0 - 1) * 100) / n), gr + 5, gr - 5, Math.round(((total - m0) / total) * 100)];
    fmt = (x) => `${x}%`;
    sol = <>Market now = {num(total)}. ({num(total)} ÷ {num(m0)})^(1/2) − 1 = {gr}%.</>;
  } else {
    q = "What share of the whole market do the two largest firms hold together?";
    ans = split[0] + split[1];
    dist = [split[0], split[0] + split[1] + split[2], Math.round(((f[0] + f[1]) / org) * 100), split[0] + split[1] + 10];
    fmt = (x) => `${x}%`;
    sol = <>Market = {num(total)}. Two largest = {num(f[0])} + {num(f[1])} = {num(f[0] + f[1])}; ÷ {num(total)} = {split[0] + split[1]}%.</>;
  }
  const { options, answer } = choices(rng, ans, dist);
  return {
    prompt: (
      <div className="space-y-2">
        {data}
        <p className="font-medium">{q}</p>
      </div>
    ),
    options: options.map(fmt),
    answer,
    solution: sol,
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const w = ri(rng, 0, 9);
  if (w <= 3) return factQuestion(rng);
  if (w === 4) return sizeTopDown(rng);
  if (w === 5) return sizeGrossUp(rng);
  if (w === 6) return hhiQ(rng);
  if (w === 7) return cagrQ(rng);
  if (w === 8) return utilQ(rng);
  return caseLet(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => caseLet(mulberry32(seed), k));
}
