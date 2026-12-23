"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Bars, Dot, FnPath, Label, Legend, Plot, Polyline, Seg } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";
import { mulberry32, randn } from "@/lib/rng";
import { pearson, std, mean } from "@/lib/stats";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const g = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const f = (n: number, d = 2) => String(Number(n.toFixed(d)));
const rs = (n: number) => (n < 0 ? "−₹ " : "₹ ") + g(Math.abs(n));
const sgn = (n: number, d = 1) => (n > 0 ? "+" : n < 0 ? "−" : "") + f(Math.abs(n), d);
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/* ------------------------------------------------------------------ */
/* 1. Supply and demand with shocks                                    */
/* ------------------------------------------------------------------ */

const SHOCKS = [
  { key: "drought", label: "Drought hits the crop", side: "S", amount: -15 },
  { key: "cut", label: "Producers agree an output cut", side: "S", amount: -10 },
  { key: "mine", label: "A new mine opens", side: "S", amount: 15 },
  { key: "recession", label: "Recession hits demand", side: "D", amount: -15 },
  { key: "festival", label: "Festival buying spike", side: "D", amount: 12 },
] as const;

type ShockKey = (typeof SHOCKS)[number]["key"];

export function SupplyDemandFigure() {
  const [on, setOn] = useState<Record<ShockKey, boolean>>({ drought: false, cut: false, mine: false, recession: false, festival: false });
  const [resp, setResp] = useState("0.5");
  const k = Number(resp);
  const sS = SHOCKS.filter((s) => s.side === "S" && on[s.key]).reduce((a, s) => a + s.amount, 0);
  const sD = SHOCKS.filter((s) => s.side === "D" && on[s.key]).reduce((a, s) => a + s.amount, 0);
  // Base market: price 140, quantity 50 (lakh tonnes). Demand Q = 50 + sD + k(140 - P); supply Q = 50 + sS + k(P - 140).
  const P = 140 + (sD - sS) / (2 * k);
  const Q = 50 + sS + k * (P - 140);
  const demand = (q: number) => 140 + (50 + sD - q) / k;
  const supply = (q: number) => 140 + (q - 50 - sS) / k;
  const chg = ((P - 140) / 140) * 100;
  const respLabel = resp === "0.25" ? "Inelastic" : resp === "0.5" ? "Medium" : "Elastic";
  return (
    <Figure
      title="Shock the market and watch the price move"
      caption="Fictional commodity. Base market: ₹ 140 per kg, 50 lakh tonnes. Switch shocks on together. The same shock moves the price far more when buyers and sellers cannot adjust (steep curves)."
      controls={
        <div className="space-y-3">
          <Segmented
            label="How easily can buyers and sellers adjust?"
            value={resp}
            onChange={setResp}
            options={[
              { value: "0.25", label: "Hardly (inelastic)" },
              { value: "0.5", label: "Medium" },
              { value: "1", label: "Easily (elastic)" },
            ]}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            {SHOCKS.map((s) => (
              <Toggle key={s.key} label={s.label + (s.side === "S" ? " (supply)" : " (demand)")} checked={on[s.key]} onChange={(v) => setOn((o) => ({ ...o, [s.key]: v }))} />
            ))}
          </div>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Equilibrium price" value={"₹ " + f(P, 1)} color={C.blue} sub={`${sgn(chg)}% vs ₹ 140`} />
        <Readout label="Quantity traded" value={f(Q, 1) + " lakh t"} color={C.orange} sub={`${sgn(Q - 50)} vs 50`} />
        <Readout label="Supply shift" value={sgn(sS, 0)} sub="lakh t at any price" />
        <Readout label="Demand shift" value={sgn(sD, 0)} sub={respLabel} />
      </Readouts>
      <Plot x={[0, 100]} y={[0, 320]} ariaLabel="Supply and demand curves with equilibrium" xLabel="Quantity (lakh tonnes)" yLabel="Price (₹ per kg)" axes="frame">
        {(s) => (
          <g>
            <FnPath s={s} f={(q) => 140 + (50 - q) / k} color={C.blue} dash="5 5" opacity={0.4} width={1.75} />
            <FnPath s={s} f={(q) => 140 + (q - 50) / k} color={C.orange} dash="5 5" opacity={0.4} width={1.75} />
            <FnPath s={s} f={demand} color={C.blue} />
            <FnPath s={s} f={supply} color={C.orange} />
            <Seg s={s} x1={0} x2={Q} y1={P} y2={P} color={C.muted} dash="3 4" width={1} />
            <Seg s={s} x1={Q} x2={Q} y1={0} y2={P} color={C.muted} dash="3 4" width={1} />
            <Dot s={s} x={Q} y={P} r={6} color={C.red} title={`Equilibrium ${f(Q, 1)} at ${f(P, 1)}`} />
          </g>
        )}
      </Plot>
      <Legend className="mt-2" items={[{ label: "Demand", color: C.blue }, { label: "Supply", color: C.orange }, { label: "Original curves (faint dashes)", color: C.muted, dash: true }]} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2a. Dollar index vs a dollar-priced commodity                       */
/* ------------------------------------------------------------------ */

export function DollarFigure() {
  const [beta, setBeta] = useState(3);
  const [noise, setNoise] = useState(40);
  const base = useMemo(() => {
    const rng = mulberry32(7);
    const n = 48;
    const dxy: number[] = [100];
    for (let i = 1; i < n; i++) dxy.push(dxy[i - 1] + randn(rng, 0, 0.6));
    const z = dxy.map(() => randn(rng, 0, 1));
    return { dxy, z };
  }, []);
  const { dxy, z } = base;
  const com = dxy.map((d, i) => 1900 * (1 - (beta * (d - 100)) / 100) + noise * z[i]);
  const r = pearson(dxy, com);
  const comIdx = com.map((c) => (c / 1900) * 100);
  const all = [...dxy, ...comIdx];
  const lo = Math.floor(Math.min(...all) - 1);
  const hi = Math.ceil(Math.max(...all) + 1);
  const verdict = r < -0.8 ? "Strong inverse link" : r < -0.4 ? "Clear but loose inverse link" : r < 0.4 ? "Little visible link" : "Moves together";
  return (
    <Figure
      title="Dollar index against a dollar-priced commodity"
      caption="Synthetic, seeded series (48 days), both rebased to 100. Sensitivity says how many % the commodity falls for a 1% rise in the dollar index. Noise stands for everything else that moves the price."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Sensitivity to the dollar" value={beta} onChange={setBeta} min={0} max={5} step={0.5} format={(v) => f(v, 1) + " : 1"} />
          <Slider label="Other influences (noise)" value={noise} onChange={setNoise} min={0} max={150} step={10} format={(v) => "$ " + v} />
        </ControlGrid>
      }
    >
      <Readouts cols={3}>
        <Readout label="Correlation r" value={f(r, 2)} color={r < -0.4 ? C.green : C.muted} sub={verdict} />
        <Readout label="Dollar index" value={f(dxy[dxy.length - 1], 1)} sub="last day, start 100" />
        <Readout label="Commodity (USD)" value={"$ " + g(com[com.length - 1])} sub="fictional, start about $ 1,900" />
      </Readouts>
      <Plot x={[0, 47]} y={[lo, hi]} ariaLabel="Dollar index and commodity index over 48 days" xLabel="Day" yLabel="Index (start = 100)" axes="frame">
        {(s) => (
          <g>
            <Polyline s={s} points={dxy.map((d, i) => [i, d] as [number, number])} color={C.blue} />
            <Polyline s={s} points={comIdx.map((d, i) => [i, d] as [number, number])} color={C.orange} />
          </g>
        )}
      </Plot>
      <Legend className="mt-2" items={[{ label: "Dollar index", color: C.blue }, { label: "Commodity price in USD", color: C.orange }]} />
      <p className="mt-2 text-xs text-zinc-500">In Excel: =CORREL(B2:B49, C2:C49) gives r.</p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 2b. Import parity calculator                                        */
/* ------------------------------------------------------------------ */

const REF_FX = 83;

export function ImportParityFigure() {
  const [usd, setUsd] = useState(80);
  const [fx, setFx] = useState(83);
  const [freight, setFreight] = useState(200);
  const [duty, setDuty] = useState(10);
  const conv = usd * fx;
  const preDuty = conv + freight;
  const dutyAmt = (preDuty * duty) / 100;
  const dom = preDuty + dutyAmt;
  const ref = (usd * REF_FX + freight) * (1 + duty / 100);
  const diff = dom - ref;
  const seg = (v: number) => `${((v / dom) * 100).toFixed(2)}%`;
  return (
    <Figure
      title="From the world price to the price in an Indian market"
      caption={`Illustrative import-parity price per unit of a fictional metal. Rule used here: (USD price × USD/INR + freight) × (1 + duty). The comparison line holds the rupee at ₹ ${REF_FX} to the dollar.`}
      controls={
        <ControlGrid cols={2}>
          <Slider label="World price (USD per unit)" value={usd} onChange={setUsd} min={40} max={120} step={1} format={(v) => "$ " + v} />
          <Slider label="USD/INR" value={fx} onChange={setFx} min={78} max={95} step={0.5} format={(v) => "₹ " + f(v, 1)} />
          <Slider label="Freight and insurance" value={freight} onChange={setFreight} min={0} max={500} step={10} format={(v) => "₹ " + v} />
          <Slider label="Import duty" value={duty} onChange={setDuty} min={0} max={30} step={1} format={(v) => v + "%"} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Converted price" value={rs(conv)} sub={`$ ${usd} × ${f(fx, 1)}`} />
        <Readout label="Plus freight" value={rs(preDuty)} />
        <Readout label="Duty" value={rs(dutyAmt)} sub={`${duty}% of the above`} />
        <Readout label="Domestic price" value={rs(dom)} color={C.blue} sub={`${diff >= 0 ? "+" : "−"}₹ ${g(Math.abs(diff))} vs rupee at ${REF_FX}`} />
      </Readouts>
      <div className="mt-3 flex h-7 w-full overflow-hidden rounded text-[11px] font-medium text-white" role="img" aria-label="Breakdown of the domestic price">
        <div style={{ width: seg(conv), backgroundColor: C.blue }} className="flex items-center justify-center">world price</div>
        <div style={{ width: seg(freight), backgroundColor: C.orange }} />
        <div style={{ width: seg(dutyAmt), backgroundColor: C.red }} />
      </div>
      <Legend className="mt-2" items={[{ label: "Converted world price", color: C.blue, shape: "box" }, { label: "Freight", color: C.orange, shape: "box" }, { label: "Duty", color: C.red, shape: "box" }]} />
      <p className="mt-2 text-xs text-zinc-500">
        World price flat at $ {usd}: a weaker rupee ({f(fx, 1)} against {REF_FX}) moves the domestic price by {sgn((diff / ref) * 100)}%. In Excel: =(B1*B2+B3)*(1+B4/100).
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Stocks-to-use and crop report                                    */
/* ------------------------------------------------------------------ */

const HIST_P = [88, 92, 95, 97, 100];
const HIST_C = [90, 92, 94, 96, 98];
const SCEN = [
  { value: "bumper", label: "Bumper monsoon", mult: 1.08 },
  { value: "normal", label: "Normal monsoon", mult: 1 },
  { value: "delayed", label: "Delayed monsoon", mult: 0.95 },
  { value: "drought", label: "Drought", mult: 0.88 },
];

export function StocksFigure() {
  const [scen, setScen] = useState("normal");
  const [cons, setCons] = useState(99);
  const [carry, setCarry] = useState(17);
  const mult = SCEN.find((s) => s.value === scen)?.mult ?? 1;
  const prod = 102 * mult;
  const rawClose = carry + prod - cons;
  const close = Math.max(0, rawClose);
  const stu = (close / cons) * 100;
  const zone = stu < 10 ? { t: "Tight: prices under upward pressure", c: C.red } : stu <= 25 ? { t: "Comfortable: prices near balance", c: C.green } : { t: "Heavy stocks: prices under downward pressure", c: C.blue };
  const needle = Math.min(100, (stu / 40) * 100);
  const years = [...HIST_P, prod];
  const cons6 = [...HIST_C, cons];
  const bars = (arr: number[], off: number) => arr.map((v, i) => ({ x0: i + off, x1: i + off + 0.4, y: v, title: `Year ${i + 1}: ${f(v, 1)}` }));
  return (
    <Figure
      title="Stocks-to-use: how cushioned is the market?"
      caption="Fictional crop, lakh tonnes. Closing stocks = carry-in stocks + production − consumption. Stocks-to-use = closing stocks ÷ consumption. The 10% and 25% zone lines are illustrative, not exam figures."
      controls={
        <div className="space-y-3">
          <Segmented label="Crop and weather report says" value={scen} onChange={setScen} options={SCEN.map((s) => ({ value: s.value, label: s.label }))} />
          <ControlGrid cols={2}>
            <Slider label="Consumption this year" value={cons} onChange={setCons} min={90} max={110} step={1} format={(v) => v + " lakh t"} />
            <Slider label="Carry-in stocks" value={carry} onChange={setCarry} min={5} max={30} step={1} format={(v) => v + " lakh t"} />
          </ControlGrid>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Expected production" value={f(prod, 1)} sub="trade expected 102" />
        <Readout label="Closing stocks" value={f(close, 1)} sub={rawClose < 0 ? "shortfall: imports needed" : "lakh tonnes"} />
        <Readout label="Stocks-to-use" value={f(stu, 1) + "%"} color={zone.c} />
        <Readout label="Report vs 102" value={sgn(prod - 102) + " lakh t"} sub={prod > 102 ? "above expectation" : prod < 102 ? "below expectation" : "as expected"} />
      </Readouts>
      <div className="mt-3">
        <div className="relative h-5 w-full overflow-hidden rounded" role="img" aria-label={`Stocks-to-use gauge at ${f(stu, 1)} percent`}>
          <div className="absolute inset-y-0 left-0" style={{ width: "25%", backgroundColor: C.red, opacity: 0.35 }} />
          <div className="absolute inset-y-0" style={{ left: "25%", width: "37.5%", backgroundColor: C.green, opacity: 0.35 }} />
          <div className="absolute inset-y-0" style={{ left: "62.5%", width: "37.5%", backgroundColor: C.blue, opacity: 0.35 }} />
          <div className="absolute inset-y-0 w-1 bg-zinc-900" style={{ left: `calc(${needle.toFixed(2)}% - 2px)` }} />
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-zinc-500"><span>0%</span><span>10%</span><span>25%</span><span>40%+</span></div>
        <div className="mt-1 text-sm font-medium" style={{ color: zone.c }}>{zone.t}</div>
      </div>
      <Plot x={[0, 6]} y={[0, 130]} ariaLabel="Production and consumption over six years" xTicks={[0.5, 1.5, 2.5, 3.5, 4.5, 5.5]} formatX={(v) => (v > 5 ? "This year" : "Y" + Math.round(v + 0.5))} yLabel="Lakh tonnes" axes="frame">
        {(s) => (
          <g>
            <Bars s={s} data={bars(years, 0.08)} color={C.blue} />
            <Bars s={s} data={bars(cons6, 0.52)} color={C.orange} />
            <Label s={s} x={0.1} y={122} size={11}>blue = production, orange = consumption</Label>
          </g>
        )}
      </Plot>
      <p className="mt-2 text-xs text-zinc-500">In Excel: =(C2+B2-D2)/D2 with carry-in in C2, production in B2, consumption in D2.</p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Macro and policy sorter                                          */
/* ------------------------------------------------------------------ */

type Dir = "up" | "down";
const CARDS: { cat: string; com: string; text: string; dir: Dir; why: string }[] = [
  { cat: "Macro", com: "Aravali copper", text: "Strong GDP growth lifts factory output and construction.", dir: "up", why: "Growth raises demand for industrial metals." },
  { cat: "Macro", com: "Aravali copper", text: "A recession cuts manufacturing orders.", dir: "down", why: "Recessions reduce demand for metals, energy and food." },
  { cat: "Macro", com: "Kaveri gold", text: "Inflation climbs and investors look for a safe store of value.", dir: "up", why: "Precious metals act as an inflation hedge, so investors buy." },
  { cat: "Macro", com: "Aravali copper", text: "The central bank cuts interest rates.", dir: "up", why: "Cheap credit lifts borrowing, spending and commodity demand." },
  { cat: "Macro", com: "Kaveri crude", text: "The central bank raises rates sharply and the currency strengthens.", dir: "down", why: "Higher rates strengthen currencies and usually weigh on commodity prices." },
  { cat: "Policy", com: "Sahyadri wheat (world price)", text: "A large exporter bans wheat exports.", dir: "up", why: "An export ban tightens world supply." },
  { cat: "Policy", com: "Sahyadri wheat (domestic price)", text: "The government cuts import duty and lets in cheaper foreign grain.", dir: "down", why: "More supply enters the home market at a lower landed cost." },
  { cat: "Policy", com: "Deccan pulses", text: "A subsidy on fuel and inputs lowers farm costs and raises planting.", dir: "down", why: "Cheaper production encourages higher output, which pulls prices down." },
  { cat: "Policy", com: "Aravali copper", text: "Stricter mining and emission laws close small mines.", dir: "up", why: "Tougher regulation can cut production and supply." },
  { cat: "Geopolitics", com: "Kaveri crude", text: "Conflict breaks out in a major oil-producing region.", dir: "up", why: "Supply disruption and a risk premium push prices up." },
  { cat: "Geopolitics", com: "Kaveri crude", text: "Sanctions cut a big exporter off from its buyers.", dir: "up", why: "Sanctions restrict the flow of the commodity." },
  { cat: "Geopolitics", com: "Kaveri crude", text: "A producer alliance agrees to raise output quotas.", dir: "down", why: "More output from producers puts downward pressure on price." },
  { cat: "Geopolitics", com: "Aravali copper", text: "A long strike at the main mines ends and output resumes.", dir: "down", why: "Supply returns, so the scarcity premium fades." },
  { cat: "Currency", com: "Kaveri gold", text: "The dollar index climbs for several weeks.", dir: "down", why: "A strong dollar makes dollar-priced goods dearer elsewhere and cuts demand." },
  { cat: "Currency", com: "Kaveri gold", text: "The dollar index weakens.", dir: "up", why: "A weaker dollar makes the commodity cheaper in other currencies and lifts demand." },
  { cat: "Currency", com: "Aravali copper (Indian price)", text: "The rupee weakens against the dollar; the world price is unchanged.", dir: "up", why: "Imports cost more rupees, so the domestic price rises." },
];

export function SorterFigure() {
  const [ans, setAns] = useState<Record<number, Dir>>({});
  const done = Object.keys(ans).length;
  const right = CARDS.filter((c, i) => ans[i] === c.dir).length;
  return (
    <Figure
      title="Sort the news: which way is the price likely to go?"
      caption="All names and prices are fictional. Judge each item on its own, other things equal. Tap your answer to see the reason."
      controls={
        <Button variant="secondary" size="sm" onClick={() => setAns({})}>
          Start again
        </Button>
      }
    >
      <Readouts cols={3}>
        <Readout label="Answered" value={`${done} / ${CARDS.length}`} />
        <Readout label="Correct" value={String(right)} color={C.green} />
        <Readout label="Accuracy" value={done ? Math.round((right / done) * 100) + "%" : "-"} />
      </Readouts>
      <ul className="mt-3 space-y-2">
        {CARDS.map((c, i) => {
          const a = ans[i];
          const ok = a === c.dir;
          return (
            <li key={i} className="rounded border border-black/10 p-2 text-sm dark:border-white/10">
              <div className="text-[11px] uppercase tracking-wide text-zinc-500">{c.cat} · {c.com}</div>
              <div className="mb-1.5">{c.text}</div>
              {a === undefined ? (
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setAns((m) => ({ ...m, [i]: "up" }))}>Price likely higher</Button>
                  <Button variant="secondary" size="sm" onClick={() => setAns((m) => ({ ...m, [i]: "down" }))}>Price likely lower</Button>
                </div>
              ) : (
                <div style={{ color: ok ? C.green : C.red }} className="text-[13px] font-medium">
                  {ok ? "Correct" : "Not quite"}: {c.dir === "up" ? "higher" : "lower"}. <span className="font-normal text-zinc-600">{c.why}</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Hedging lab                                                      */
/* ------------------------------------------------------------------ */

const QTY = 500; // quintals

export function HedgeLabFigure() {
  const [role, setRole] = useState("producer");
  const [s0, setS0] = useState(6000);
  const [prem, setPrem] = useState(100);
  const [dS, setDS] = useState(-800);
  const [dF, setDF] = useState(-800);
  const [h, setH] = useState(100);
  const [same, setSame] = useState(false);
  const prod = role === "producer";
  const f0 = s0 + prem;
  const dFuse = same ? dS : dF;
  const s1 = s0 + dS;
  const f1 = f0 + dFuse;
  const ratio = h / 100;
  const fut = prod ? (f0 - f1) * ratio : (f1 - f0) * ratio; // gain per quintal on futures
  const net = prod ? s1 + fut : s1 - fut;
  const unhedged = s1;
  const basis0 = s0 - f0;
  const basis1 = s1 - f1;
  const lakh = (v: number) => f((v * QTY) / 100000, 2);
  const basisMove = basis1 - basis0;
  return (
    <Figure
      title={prod ? "Producer: sells futures to lock the selling price" : "Consumer: buys futures to lock the buying cost"}
      caption={`Fictional commodity, ${QTY} quintals, prices in ₹ per quintal, P&L in ₹ lakh. Basis = spot − futures. Switch on "futures move with spot" for a perfect hedge, then break it by moving the futures slider on its own.`}
      controls={
        <div className="space-y-3">
          <Segmented label="Who is hedging?" value={role} onChange={setRole} options={[{ value: "producer", label: "Producer (short hedge)" }, { value: "consumer", label: "Consumer (long hedge)" }]} />
          <ControlGrid cols={2}>
            <Slider label="Spot price at start" value={s0} onChange={setS0} min={4000} max={8000} step={50} format={(v) => "₹ " + g(v)} />
            <Slider label="Futures premium over spot at start" value={prem} onChange={setPrem} min={0} max={300} step={10} format={(v) => "₹ " + v} />
            <Slider label="Spot price change" value={dS} onChange={setDS} min={-1500} max={1500} step={50} format={(v) => (v > 0 ? "+" : "") + g(v)} />
            <Slider label="Futures price change" value={dFuse} onChange={setDF} min={-1500} max={1500} step={50} disabled={same} format={(v) => (v > 0 ? "+" : "") + g(v)} />
            <Slider label="Hedge ratio" value={h} onChange={setH} min={0} max={120} step={10} format={(v) => v + "%"} />
            <div className="flex items-end"><Toggle label="Futures move exactly with spot" checked={same} onChange={setSame} /></div>
          </ControlGrid>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label={prod ? "Physical sale" : "Physical purchase"} value={"₹ " + g(s1)} sub={`per quintal, ${dS >= 0 ? "+" : "−"}${g(Math.abs(dS))}`} />
        <Readout label="Futures gain/loss" value={sgn(Number(lakh(fut)), 2) + " lakh"} color={fut >= 0 ? C.green : C.red} sub={`₹ ${g(Math.abs(fut))} per quintal`} />
        <Readout label={prod ? "Net price received" : "Net cost paid"} value={"₹ " + g(net)} color={C.blue} sub={`unhedged: ₹ ${g(unhedged)}`} />
        <Readout label="Basis: start to end" value={`${g(basis0)} to ${g(basis1)}`} color={basisMove === 0 ? C.green : C.orange} sub={basisMove === 0 ? "unchanged: no basis risk" : `moved ${sgn(basisMove, 0)}`} />
      </Readouts>
      <Plot x={[0, 1]} y={[Math.min(s0, f0, s1, f1) - 300, Math.max(s0, f0, s1, f1) + 300]} ariaLabel="Spot and futures price from start to end" xTicks={[0, 1]} formatX={(v) => (v === 0 ? "Start" : "End")} yLabel="₹ per quintal" axes="frame">
        {(s) => (
          <g>
            <Seg s={s} x1={0} y1={s0} x2={1} y2={s1} color={C.orange} width={2.5} />
            <Seg s={s} x1={0} y1={f0} x2={1} y2={f1} color={C.blue} width={2.5} />
            <Dot s={s} x={0} y={s0} color={C.orange} />
            <Dot s={s} x={1} y={s1} color={C.orange} />
            <Dot s={s} x={0} y={f0} color={C.blue} />
            <Dot s={s} x={1} y={f1} color={C.blue} />
          </g>
        )}
      </Plot>
      <Legend className="mt-2" items={[{ label: "Spot (physical)", color: C.orange }, { label: "Futures", color: C.blue }]} />
      <p className="mt-2 text-xs text-zinc-500">
        {prod ? "Net price = spot at end + (futures sold − futures bought back)" : "Net cost = spot at end − (futures at end − futures bought)"}. With a 100% hedge this equals the starting futures price plus the basis at the end, ₹ {g(f0 + basis1)}. Futures P&L in Excel: ={prod ? "(F0-F1)" : "(F1-F0)"}*{QTY}.
      </p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 5b. Hedge ratio from data                                           */
/* ------------------------------------------------------------------ */

export function HedgeRatioFigure() {
  const [k, setK] = useState(0.9);
  const [noise, setNoise] = useState(0.4);
  const [expo, setExpo] = useState(1000);
  const [size, setSize] = useState("5");
  const base = useMemo(() => {
    const rng = mulberry32(21);
    const a: number[] = [];
    const b: number[] = [];
    for (let i = 0; i < 24; i++) {
      a.push(randn(rng, 0, 10));
      b.push(randn(rng, 0, 10));
    }
    return { a, b };
  }, []);
  const dF = base.a;
  const dS = dF.map((v, i) => k * v + noise * base.b[i]);
  const rho = pearson(dF, dS);
  const sdS = std(dS, 1);
  const sdF = std(dF, 1);
  const hr = rho * (sdS / sdF);
  const sz = Number(size);
  const tonnes = hr * expo;
  const n = tonnes / sz;
  const mF = mean(dF);
  const mS = mean(dS);
  const ext = Math.max(...dF.map(Math.abs), ...dS.map(Math.abs)) + 2;
  return (
    <Figure
      title="How many futures contracts cover the exposure?"
      caption="24 synthetic daily changes (₹ per unit) in a futures price and in the spot price. Hedge ratio = correlation × (SD of spot change ÷ SD of futures change). It is also the slope of spot changes on futures changes."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Spot follows futures by" value={k} onChange={setK} min={0.4} max={1.4} step={0.1} format={(v) => f(v, 1) + " : 1"} />
            <Slider label="Spot-only noise" value={noise} onChange={setNoise} min={0} max={1.5} step={0.1} format={(v) => f(v, 1)} />
            <Slider label="Exposure (tonnes)" value={expo} onChange={setExpo} min={500} max={5000} step={500} format={(v) => g(v) + " t"} />
            <Segmented label="Contract size" value={size} onChange={setSize} options={[{ value: "2.5", label: "2.5 t" }, { value: "5", label: "5 t" }, { value: "10", label: "10 t" }]} />
          </ControlGrid>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Correlation" value={f(rho, 3)} />
        <Readout label="SD spot / SD futures" value={`${f(sdS, 1)} / ${f(sdF, 1)}`} />
        <Readout label="Hedge ratio" value={f(hr, 3)} color={C.blue} />
        <Readout label="Contracts to trade" value={f(n, 1) + " → " + Math.round(n)} color={C.orange} sub={`${f(tonnes, 0)} t hedged`} />
      </Readouts>
      <Plot x={[-ext, ext]} y={[-ext, ext]} ariaLabel="Spot change against futures change with fitted line" xLabel="Futures change" yLabel="Spot change" axes="origin">
        {(s) => (
          <g>
            <FnPath s={s} f={(x) => hr * (x - mF) + mS} color={C.orange} />
            {dF.map((x, i) => (
              <Dot key={i} s={s} x={r3(x)} y={r3(dS[i])} r={3.5} color={C.blue} />
            ))}
          </g>
        )}
      </Plot>
      <p className="mt-2 text-xs text-zinc-500">In Excel: =CORREL(S,F)*STDEV.S(S)/STDEV.S(F), or =SLOPE(S,F). Contracts: =ROUND(ratio*tonnes/size,0).</p>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Exam drill                                                          */
/* ------------------------------------------------------------------ */

type Fact = { q: string; a: string; w: string[]; why: string };
const FACTS: Fact[] = [
  { q: "On what does the fundamental analysis of a commodity mainly depend?", a: "The balance between its supply and its demand", w: ["The balance sheet and cash flow of one producer", "Moving-average crossovers on a chart", "The price-to-earnings ratio of the sector", "The dividend record of listed miners"], why: "A commodity has no balance sheet of its own; supply and demand drive its price." },
  { q: "How many currencies does the dollar index measure the U.S. dollar against?", a: "Six", w: ["Three", "Four", "Ten", "Twelve"], why: "The six are euro, yen, pound, Canadian dollar, Swedish krona and Swiss franc." },
  { q: "Which currency is NOT in the dollar index basket?", a: "Australian dollar", w: ["Euro", "Japanese yen", "Swiss franc", "Swedish krona", "Canadian dollar"], why: "The basket: euro, yen, pound sterling, Canadian dollar, Swedish krona, Swiss franc." },
  { q: "A stronger dollar usually has what effect on dollar-priced commodities?", a: "Downward pressure, as buyers in other currencies find them dearer", w: ["Upward pressure, as all buyers rush in", "No effect, because contracts are physical", "Upward pressure on agri goods only", "Price is fixed by the dollar index itself"], why: "Dearer in local currency, demand falls, prices ease." },
  { q: "After the U.S. dollar, which currency is most used to quote commodity trade?", a: "Euro", w: ["Japanese yen", "Indian rupee", "Swiss franc", "Pound sterling"], why: "Trade is quoted mainly in U.S. dollars, then euros." },
  { q: "World prices are rising and the rupee weakens against the dollar. What happens to India’s import cost?", a: "It rises by even more", w: ["It falls", "It is unchanged", "It rises only if duty is cut", "It depends only on freight"], why: "A weaker rupee amplifies a rise in world prices." },
  { q: "Which exchange is the global benchmark for base metals?", a: "LME", w: ["CBOT", "COMEX", "NYMEX", "MCX"], why: "LME: base metals. COMEX: bullion. NYMEX: energy. CBOT: agri." },
  { q: "Which exchange is the global benchmark for energy products?", a: "NYMEX", w: ["LME", "CBOT", "COMEX", "NSE"], why: "NYMEX is the energy benchmark." },
  { q: "Which exchange is the global benchmark for bullion?", a: "COMEX", w: ["LME", "CBOT", "NYMEX", "BSE"], why: "COMEX is the bullion benchmark." },
  { q: "Which exchange is the global benchmark for agricultural commodities?", a: "CBOT", w: ["LME", "COMEX", "NYMEX", "NSE"], why: "CBOT (Chicago Board of Trade) is the agri benchmark." },
  { q: "How do Indian commodity derivatives relate to global benchmarks?", a: "They are replicas of global counterparts and strongly correlated with them", w: ["They are unrelated to world prices", "They move opposite to world prices", "They follow only the domestic monsoon", "They copy only the RBI policy rate"], why: "Indian contracts mirror global ones, so prices track international exchange prices." },
  { q: "A commodity exporter’s home currency weakens. What is the usual effect on the exporter?", a: "Dollar revenue converts into more home currency", w: ["Revenue falls because the dollar is stronger", "Export demand disappears", "The export price must be cut", "Nothing, as all trade is rupee-settled"], why: "The same dollars buy more local currency when converted." },
  { q: "High inventories held in warehouses and reserves usually signal what?", a: "Oversupply and downward pressure on prices", w: ["Scarcity and upward pressure", "A certain price rise next month", "No information about price", "Weak production only"], why: "Low inventory signals scarcity; high inventory signals surplus." },
  { q: "A crop report shows production higher than expected. What usually follows?", a: "Prices decline", w: ["Prices rise", "Prices stay fixed by the MSP", "Demand falls to zero", "Futures stop trading"], why: "Higher output eases supply and lowers price; a lower output forecast does the reverse." },
  { q: "Why do traders watch El Niño and La Niña?", a: "They can change rainfall and shift global crop supply", w: ["They set import duty", "They set the dollar index", "They measure inventory", "They decide futures margin"], why: "Weather patterns create large shifts in global supply chains." },
  { q: "Rising inflation tends to push investors towards which commodities?", a: "Precious metals such as gold, as a hedge", w: ["Perishable foods only", "No commodities", "Only crude oil futures", "Base metals only"], why: "Precious metals act as an inflation hedge." },
  { q: "What do higher central-bank interest rates typically do to commodity prices?", a: "Strengthen the currency and often reduce prices", w: ["Always raise prices", "Raise demand for metals", "Have no effect on currencies", "Raise supply immediately"], why: "Low rates lift demand; higher rates strengthen currencies and weigh on prices." },
  { q: "A major exporter bans wheat or rice exports. What is the usual effect on world prices?", a: "They rise, as global supply tightens", w: ["They fall, as supply grows", "They stay unchanged", "They fall only in the exporting country", "Futures are suspended worldwide"], why: "Export restrictions tighten the global market." },
  { q: "Stricter mining or emission laws are most likely to do what?", a: "Reduce production of metals and energy", w: ["Raise output at once", "Cut input costs", "Remove import duty", "Lower the dollar index"], why: "Environmental regulation can reduce commodity output." },
  { q: "In the chapter’s formula, hedge ratio equals:", a: "Correlation × (SD of spot change ÷ SD of futures change)", w: ["Correlation × (SD of futures change ÷ SD of spot change)", "SD of spot change ÷ SD of futures change only", "Futures price ÷ spot price", "Correlation ÷ SD of spot change"], why: "h = ρ × σS ÷ σF." },
  { q: "A farmer expecting a harvest wants to guard against a price fall. What does the farmer do?", a: "Sells futures now", w: ["Buys futures now", "Waits and sells at spot", "Buys more seed", "Does nothing as spot always recovers"], why: "A fall in spot is offset by gains on the short futures position." },
  { q: "An airline fears rising fuel prices. What is the hedge?", a: "Buy crude oil futures", w: ["Sell crude oil futures", "Sell gold futures", "Buy a larger fleet", "Wait for prices to fall"], why: "A long futures position gains when fuel rises." },
  { q: "Which is a named disadvantage of hedging?", a: "Margin or premium costs, and capped gains if prices move favourably", w: ["It always increases risk", "It needs no monitoring", "It guarantees a profit", "Futures cannot be used by consumers"], why: "Hedging has costs, may cap gains, and needs skill and monitoring." },
  { q: "What is the main aim of hedging?", a: "Stable, predictable cash flows", w: ["Maximum trading profit", "Higher price than the market", "Avoiding all taxes", "Matching the dollar index"], why: "The goal is stability, not profit." },
  { q: "Per the chapter, copper supply is exposed to weather and labour strikes mainly in:", a: "Chile", w: ["Norway", "Japan", "Germany", "Brazil"], why: "Chile is named as a major producer exposed to weather and strikes." },
  { q: "Per the workbook’s lists, which country is a top-five consumer of both gold and crude oil?", a: "India", w: ["Japan", "Germany", "Russia", "Australia"], why: "Gold consumers: China, India, USA, Germany, Saudi Arabia. Crude consumers: USA, China, India, Russia, Saudi Arabia. India, China, the USA and Saudi Arabia are on both lists." },
  { q: "Per the workbook’s table, which of these is among the five major producers of crude oil?", a: "Iraq", w: ["China", "India", "Germany", "Japan"], why: "Producers: USA, Russia, Saudi Arabia, Canada, Iraq. Consumers: USA, China, India, Russia, Saudi Arabia." },
  { q: "Electric vehicles reducing oil demand are an example of which demand factor?", a: "Substitutes and alternatives", w: ["Seasonality", "Government subsidy", "Cost of production", "Weather"], why: "Substitutes can erode demand for a commodity." },
];

function genFact(rng: Rng): DrillQuestion {
  const x = pick(rng, FACTS);
  const c = choices(rng, x.a, x.w);
  return { prompt: x.q, options: c.options, answer: c.answer, solution: x.why };
}

function genParity(rng: Rng): DrillQuestion {
  const usd = 20 * ri(rng, 2, 6);
  const fx = ri(rng, 80, 90);
  const fr = 20 * ri(rng, 5, 15);
  const duty = pick(rng, [10, 20, 25]);
  const pre = usd * fx + fr;
  const ans = (pre * (100 + duty)) / 100;
  const c = choices(rng, ans, [usd * fx * (100 + duty) / 100, pre, usd * fx + fr * (100 + duty) / 100, (usd * fx * (100 + duty)) / 100 + fr]);
  return {
    prompt: `World price is $ ${usd} per unit, USD/INR is ${fx}, freight is ₹ ${fr} per unit and import duty is ${duty}% on the price plus freight. What is the import-parity price in ₹ per unit?`,
    options: c.options.map((v) => "₹ " + g(v)), answer: c.answer,
    solution: `(${usd} × ${fx} + ${fr}) × ${(100 + duty) / 100} = ${g(pre)} × ${(100 + duty) / 100} = ₹ ${g(ans)}.`,
    shortcut: "Convert, add freight, then add duty on the total. Excel: =(B1*B2+B3)*(1+B4).",
  };
}

function genRupee(rng: Rng): DrillQuestion {
  const usd = 10 * ri(rng, 4, 12);
  const a = ri(rng, 80, 86);
  const b = a + ri(rng, 2, 6);
  const ans = usd * (b - a);
  const c = choices(rng, ans, [usd * b, usd * a, usd * (b - a) * 2, (b - a) * 100]);
  return {
    prompt: `A metal costs $ ${usd} per unit and the world price stays flat. The rupee weakens from ₹ ${a} to ₹ ${b} per dollar. By how much does the converted rupee price per unit rise (ignore freight and duty)?`,
    options: c.options.map((v) => "₹ " + g(v)), answer: c.answer,
    solution: `${usd} × (${b} − ${a}) = ₹ ${g(ans)}.`,
  };
}

function genStu(rng: Rng): DrillQuestion {
  const cons = 20 * ri(rng, 3, 10);
  const r = 5 * ri(rng, 2, 6);
  const close = (cons * r) / 100;
  const open = ri(rng, 10, 40);
  const prod = close + cons - open;
  const c = choices(rng, r, [Math.round((close / prod) * 100), Math.round((open / cons) * 100), Math.round(((prod - cons) / cons) * 100), r * 2]);
  return {
    prompt: `A crop starts the year with ${open} lakh tonnes in stock, production is ${prod} lakh tonnes and consumption is ${cons} lakh tonnes. What is the stocks-to-use ratio (closing stocks ÷ consumption)?`,
    options: c.options.map((v) => v + "%"), answer: c.answer,
    solution: `Closing stocks = ${open} + ${prod} − ${cons} = ${close}. Ratio = ${close} ÷ ${cons} = ${r}%.`,
    shortcut: "Closing stock first, then divide by consumption (not production).",
  };
}

function genHedge(rng: Rng): DrillQuestion {
  const producer = rng() < 0.5;
  const f0 = 100 * ri(rng, 40, 70);
  const df = 50 * pick(rng, [-12, -10, -8, -6, -4, 4, 6, 8, 10, 12]);
  const f1 = f0 + df;
  const b1 = 50 * ri(rng, -3, 3);
  const s1 = f1 + b1;
  const q = 10 * ri(rng, 2, 9);
  const kind = ri(rng, 0, 2);
  if (kind === 2) {
    const pl = producer ? (f0 - f1) * q : (f1 - f0) * q;
    const c = choices(rng, pl, [-pl, (f0 - f1) * q * 2, f1 * q, Math.abs(pl) + q]);
    return {
      prompt: `A ${producer ? "producer sold" : "consumer bought"} ${q} quintals of futures at ₹ ${g(f0)} and closed them at ₹ ${g(f1)} per quintal. What is the futures profit or loss in ₹?`,
      options: c.options.map((v) => rs(v)), answer: c.answer,
      solution: producer ? `Short: (${g(f0)} − ${g(f1)}) × ${q} = ${rs(pl)}.` : `Long: (${g(f1)} − ${g(f0)}) × ${q} = ${rs(pl)}.`,
    };
  }
  const eff = producer ? s1 + (f0 - f1) : s1 - (f1 - f0);
  const c = choices(rng, eff, [s1, f0, producer ? s1 - (f0 - f1) : s1 + (f1 - f0), f1]);
  return {
    prompt: producer
      ? `A producer sells futures at ₹ ${g(f0)} per quintal. At exit, futures are ₹ ${g(f1)} and spot is ₹ ${g(s1)}. Ignoring costs, what net price per quintal does the fully hedged producer realise?`
      : `A consumer buys futures at ₹ ${g(f0)} per quintal. At exit, futures are ₹ ${g(f1)} and spot is ₹ ${g(s1)}. Ignoring costs, what net cost per quintal does the fully hedged consumer bear?`,
    options: c.options.map((v) => "₹ " + g(v)), answer: c.answer,
    solution: producer
      ? `Spot ${g(s1)} + futures gain (${g(f0)} − ${g(f1)}) = ₹ ${g(eff)}. Same as futures entry ${g(f0)} + end basis ${g(b1)}.`
      : `Spot ${g(s1)} − futures gain (${g(f1)} − ${g(f0)}) = ₹ ${g(eff)}. Same as futures entry ${g(f0)} + end basis ${g(b1)}.`,
    shortcut: "Net = entry futures price + basis at exit (basis = spot − futures).",
  };
}

function genRatio(rng: Rng): DrillQuestion {
  const rho = pick(rng, [0.5, 0.6, 0.8, 0.9]);
  const sF = 10;
  const sS = pick(rng, [8, 10, 12, 15]);
  const h = (rho * sS) / sF;
  const E = 1000 * ri(rng, 1, 5);
  const size = pick(rng, [2.5, 5, 10]);
  const n = (h * E) / size;
  const asContracts = ri(rng, 0, 1) === 1;
  if (!asContracts) {
    const c = choices(rng, Number(f(h, 2)), [Number(f((rho * sF) / sS, 2)), Number(f(sS / sF, 2)), rho, Number(f(rho + sS / sF, 2))]);
    return {
      prompt: `Correlation between spot and futures changes is ${rho}. SD of spot changes is ${sS} and SD of futures changes is ${sF}. What is the hedge ratio?`,
      options: c.options.map(String), answer: c.answer,
      solution: `${rho} × ${sS} ÷ ${sF} = ${f(h, 2)}.`,
    };
  }
  const c = choices(rng, Math.round(n), [Math.round(E / size), Math.round(h * E), Math.round((rho * E) / size), Math.round((E / size) * (sS / sF))]);
  return {
    prompt: `A buyer must cover ${g(E)} tonnes. Hedge ratio = ${rho} × ${sS} ÷ ${sF}. One futures contract is ${size} tonnes. How many contracts should be traded?`,
    options: c.options.map(String), answer: c.answer,
    solution: `h = ${f(h, 2)}. Tonnes to hedge = ${f(h, 2)} × ${g(E)} = ${g(h * E)}. Contracts = ${g(h * E)} ÷ ${size} = ${g(n)}.`,
  };
}

function genCaselet(rng: Rng, force?: number): DrillQuestion {
  return { ...genCaseletPart(rng, force), caselet: true };
}

function genCaseletPart(rng: Rng, force?: number): DrillQuestion {
  const rho = pick(rng, [0.5, 0.6, 0.8, 0.9]);
  const sF = 10;
  const sS = pick(rng, [8, 10, 12, 15]);
  const h = (rho * sS) / sF;
  const E = 1000 * ri(rng, 1, 5);
  const size = pick(rng, [2.5, 5, 10]);
  const nC = (h * E) / size;
  const usd = 20 * ri(rng, 2, 6);
  const fx = ri(rng, 80, 90);
  const fr = 20 * ri(rng, 5, 15);
  const duty = pick(rng, [10, 20, 25]);
  const land = ((usd * fx + fr) * (100 + duty)) / 100;
  const F0 = 100 * ri(rng, 40, 70);
  const F1 = F0 + 50 * pick(rng, [-10, -6, -4, 4, 6, 10]);
  const b1 = 50 * ri(rng, -2, 2);
  const S1 = F1 + b1;
  const eff = S1 - (F1 - F0);
  const block = (
    <div className="mb-2 rounded border border-black/10 p-2 text-sm dark:border-white/10">
      <div className="font-semibold">Case: Malabar Cables Ltd (fictional)</div>
      <div>Needs {g(E)} tonnes of copper a month. Futures contract = {size} tonnes.</div>
      <div>Past changes: correlation of spot and futures = {rho}; SD of spot change = {sS}; SD of futures change = {sF}.</div>
      <div>Import quote: $ {usd} per unit, USD/INR {fx}, freight ₹ {fr}, duty {duty}% on price plus freight.</div>
      <div>The company buys futures at ₹ {g(F0)} per unit. At exit, futures are ₹ {g(F1)} and spot is ₹ {g(S1)}.</div>
    </div>
  );
  const v = force ?? ri(rng, 0, 3);
  let stem: string;
  let ans: number;
  let wrong: number[];
  let sol: string;
  let money = false;
  if (v === 0) {
    stem = "What hedge ratio does the data give?"; ans = Number(f(h, 2));
    wrong = [Number(f((rho * sF) / sS, 2)), Number(f(sS / sF, 2)), rho, Number(f(rho + sS / sF, 2))];
    sol = `${rho} × ${sS} ÷ ${sF} = ${f(h, 2)}.`;
  } else if (v === 1) {
    stem = "Using that hedge ratio, how many contracts should it buy?"; ans = nC;
    wrong = [E / size, h * E, (rho * E) / size, (E / size) * (sS / sF)].map((x) => Math.round(x));
    sol = `${f(h, 2)} × ${g(E)} ÷ ${size} = ${g(nC)}.`;
  } else if (v === 2) {
    stem = "Ignoring costs, what is the net cost per unit after a full hedge?"; ans = eff; money = true;
    wrong = [S1, S1 + (F1 - F0), F1, F0 - b1];
    sol = `Spot ${g(S1)} − futures gain (${g(F1)} − ${g(F0)}) = ₹ ${g(eff)}.`;
  } else {
    stem = "What is the import-parity price per unit?"; ans = land; money = true;
    wrong = [usd * fx, usd * fx + fr, (usd * fx * (100 + duty)) / 100 + fr, usd * fx * (100 + duty) / 100];
    sol = `(${usd} × ${fx} + ${fr}) × ${(100 + duty) / 100} = ₹ ${g(land)}.`;
  }
  const c = choices(rng, ans, wrong);
  return { prompt: <div>{block}<div>{stem}</div></div>, options: c.options.map((x) => (money ? "₹ " + g(x) : String(x))), answer: c.answer, solution: sol };
}

export function genNism(rng: Rng): DrillQuestion {
  const gens = [genFact, genFact, genFact, genFact, genParity, genRupee, genStu, genHedge, genRatio, genCaselet];
  return pick(rng, gens)(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => genCaselet(mulberry32(seed), k));
}
