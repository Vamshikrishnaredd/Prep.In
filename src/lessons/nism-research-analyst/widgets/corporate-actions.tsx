"use client";

import { useMemo, useState } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { ControlGrid, Segmented, Slider } from "@/components/viz/controls";
import { Plot, Polyline, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri } from "@/components/viz/drill";
import type { DrillQuestion, Rng } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const g = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const f = (n: number, d = 2) => String(Number(n.toFixed(d)));
const rs = (n: number, d = 0) => "₹ " + (d === 0 ? g(n) : f(n, d));
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

function Row({ label, before, after, changed }: { label: string; before: string; after: string; changed: boolean }) {
  return (
    <tr className="border-t border-black/10 dark:border-white/10">
      <td className="py-1 pr-2">{label}</td>
      <td className="py-1 pr-2 text-right tabular-nums">{before}</td>
      <td className="py-1 text-right font-semibold tabular-nums" style={{ color: changed ? C.orange : undefined }}>
        {after}
      </td>
    </tr>
  );
}

function Verdict({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <div className="mt-3 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: color, backgroundColor: color + "18" }}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: your holding through each action                           */
/* ------------------------------------------------------------------ */

type Kind = "dividend" | "bonus" | "split" | "consol" | "rights";

// Fictional Kaveri Foods: 1 crore shares of face value ₹ 10, reserves ₹ 90 crore, price ₹ 500.
const CO = { shares: 1, fv: 10, reserves: 90, cash: 40, profit: 30, price: 500 };
const HOLD = 120;

type ActParams = { d: number; a: number; b: number; newFv: number; n: number; h: number; r: number; issue: number };

function runAction(kind: Kind, p: ActParams) {
  let shares = HOLD;
  let fv = CO.fv;
  let price = CO.price;
  let cashIn = 0;
  let cashOut = 0;
  let cs = CO.shares;
  let cap = CO.shares * CO.fv;
  let res = CO.reserves;
  let cash = CO.cash;
  let boundary = false;
  let note = "";
  if (kind === "dividend") {
    cashIn = HOLD * p.d;
    price = CO.price - p.d;
    res -= cs * p.d;
    cash -= cs * p.d;
    boundary = true;
    note = "Cash left the company and landed with you. The share price falls by about the dividend. The reserves fell by the cash paid out.";
  } else if (kind === "bonus") {
    const newSh = cs * (p.a / p.b);
    shares = HOLD * (1 + p.a / p.b);
    price = (CO.price * p.b) / (p.a + p.b);
    cap += newSh * CO.fv;
    res -= newSh * CO.fv;
    cs += newSh;
    note = "Reserves were moved into share capital. No cash moved. You hold more shares, each worth less.";
  } else if (kind === "split") {
    const k = CO.fv / p.newFv;
    shares = HOLD * k;
    fv = p.newFv;
    price = CO.price / k;
    cs *= k;
    note = "Each share was cut into smaller pieces. Share capital (shares x face value) did not change. No cash moved.";
  } else if (kind === "consol") {
    shares = HOLD / p.n;
    fv = CO.fv * p.n;
    price = CO.price * p.n;
    cs /= p.n;
    note = "Several shares were merged into one with a bigger face value. Share capital did not change. No cash moved.";
  } else {
    const newSh = cs * (p.r / p.h);
    const bought = HOLD * (p.r / p.h);
    price = (p.h * CO.price + p.r * p.issue) / (p.h + p.r);
    shares = HOLD + bought;
    cashOut = bought * p.issue;
    cap += newSh * CO.fv;
    res += newSh * (p.issue - CO.fv);
    cash += newSh * p.issue;
    cs += newSh;
    boundary = true;
    note = "You paid cash to the company (assuming you subscribed in full). Shares outstanding and the company's cash both rose. The price falls to the theoretical ex-rights price.";
  }
  return {
    shares, fv, price, cashIn, cashOut, boundary, note,
    holding: shares * price,
    wealth: shares * price + cashIn - cashOut,
    cs, cap, res, cash,
    eps: CO.profit / cs,
    bv: (cap + res) / cs,
  };
}

export function ActionLab() {
  const [kind, setKind] = useState<Kind>("bonus");
  const [d, setD] = useState(10);
  const [a, setA] = useState(1);
  const [b, setB] = useState(2);
  const [newFv, setNewFv] = useState("2");
  const [n, setN] = useState(5);
  const [h, setH] = useState(4);
  const [r, setR] = useState(1);
  const [issue, setIssue] = useState(400);
  const p: ActParams = { d, a, b, newFv: Number(newFv), n, h, r, issue };
  const res = runAction(kind, p);
  const base = runAction("dividend", { ...p, d: 0 });
  const rows: [string, string, string][] = [
    ["Shares you hold", g(base.shares), f(res.shares, 2)],
    ["Face value per share", rs(base.fv), rs(res.fv)],
    ["Market price per share", rs(base.price), rs(res.price, 2)],
    ["Value of your shares", rs(base.holding), rs(res.holding)],
    ["Cash in your hand (net of what you paid)", rs(0), (res.cashIn - res.cashOut < 0 ? "- " : "") + rs(Math.abs(res.cashIn - res.cashOut))],
    ["Your total wealth", rs(base.wealth), rs(res.wealth)],
  ];
  const co: [string, string, string][] = [
    ["Shares outstanding (crore)", f(base.cs, 3), f(res.cs, 3)],
    ["Share capital (₹ crore)", f(base.cap, 1), f(res.cap, 1)],
    ["Reserves (₹ crore)", f(base.res, 1), f(res.res, 1)],
    ["Cash (₹ crore)", f(base.cash, 1), f(res.cash, 1)],
    ["EPS (profit unchanged)", rs(base.eps, 2), rs(res.eps, 2)],
    ["Book value per share", rs(base.bv, 2), rs(res.bv, 2)],
  ];
  return (
    <Figure
      title="Your 120 Kaveri Foods shares through each action"
      caption="Kaveri Foods is fictional: 1 crore shares, face value ₹ 10, price ₹ 500, reserves ₹ 90 crore, profit ₹ 30 crore. Orange = changed. Theoretical prices; real prices also react to demand and supply."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Corporate action"
            value={kind}
            onChange={(v) => setKind(v as Kind)}
            options={[
              { value: "dividend", label: "Dividend" },
              { value: "bonus", label: "Bonus" },
              { value: "split", label: "Split" },
              { value: "consol", label: "Consolidation" },
              { value: "rights", label: "Rights" },
            ]}
          />
          <ControlGrid cols={2}>
            {kind === "dividend" && <Slider label="Dividend per share" value={d} onChange={setD} min={0} max={30} step={1} format={(v) => "₹ " + v} />}
            {kind === "bonus" && (
              <>
                <Slider label="New shares given (a)" value={a} onChange={setA} min={1} max={5} step={1} />
                <Slider label="for every b held" value={b} onChange={setB} min={1} max={5} step={1} />
              </>
            )}
            {kind === "split" && (
              <Segmented label="New face value" value={newFv} onChange={setNewFv} options={[{ value: "5", label: "₹ 10 to ₹ 5" }, { value: "2", label: "₹ 10 to ₹ 2" }, { value: "1", label: "₹ 10 to ₹ 1" }]} />
            )}
            {kind === "consol" && (
              <Segmented label="Merge n shares into 1" value={String(n)} onChange={(v) => setN(Number(v))} options={[2, 3, 4, 5, 6, 8, 10].map((v) => ({ value: String(v), label: v + ":1" }))} />
            )}
            {kind === "rights" && (
              <>
                <Slider label="Rights shares offered (r)" value={r} onChange={setR} min={1} max={3} step={1} />
                <Slider label="for every h held" value={h} onChange={setH} min={1} max={6} step={1} />
                <Slider label="Issue price" value={issue} onChange={setIssue} min={200} max={500} step={20} format={(v) => "₹ " + v} />
              </>
            )}
          </ControlGrid>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Shares held" value={f(res.shares, 2)} sub={"was " + HOLD} />
        <Readout label="Face value" value={rs(res.fv)} sub={"was " + rs(CO.fv)} />
        <Readout label="Price (ex-action)" value={rs(res.price, 2)} sub={"was " + rs(CO.price)} />
        <Readout label="Your wealth" value={rs(res.wealth)} sub={"was " + rs(base.wealth)} color={Math.abs(res.wealth - base.wealth) < 0.5 ? C.green : C.orange} />
      </Readouts>
      <div className="mt-3 grid gap-4 text-sm md:grid-cols-2">
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs uppercase opacity-60"><th className="pb-1">You</th><th className="pb-1 text-right">Before</th><th className="pb-1 text-right">After</th></tr>
          </thead>
          <tbody>
            {rows.map(([l, bf, af]) => <Row key={l} label={l} before={bf} after={af} changed={bf !== af} />)}
          </tbody>
        </table>
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs uppercase opacity-60"><th className="pb-1">The company</th><th className="pb-1 text-right">Before</th><th className="pb-1 text-right">After</th></tr>
          </thead>
          <tbody>
            {co.map(([l, bf, af]) => <Row key={l} label={l} before={bf} after={af} changed={bf !== af} />)}
          </tbody>
        </table>
      </div>
      <Verdict color={res.boundary ? C.orange : C.blue}>
        <strong>{res.boundary ? "Cash crossed the company's boundary." : "Only the count and label changed."}</strong> {res.note}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: dividend timeline                                          */
/* ------------------------------------------------------------------ */

const ANN = 2;
const REC = 10;
const PAY = 24;

export function DividendTimeline() {
  const [day, setDay] = useState(6);
  const [dps, setDps] = useState(12);
  const series = useMemo(() => {
    const rng = mulberry32(21);
    const pts: [number, number][] = [];
    let p = 500;
    for (let t = 1; t <= 28; t++) {
      p += (rng() - 0.5) * 3;
      if (t === REC) p -= 12;
      pts.push([t, Math.round(p * 100) / 100]);
    }
    return pts;
  }, []);
  const gets = day <= REC - 1;
  const shown = series.map(([t, v]) => [t, t >= REC ? v + 12 - dps : v] as [number, number]);
  const cells = Array.from({ length: 28 }, (_, i) => i + 1);
  const label = (t: number) => (t === ANN ? "Declared" : t === REC ? "Record + ex" : t === PAY ? "Paid" : "");
  const total = 1000 * dps;
  const tds = total > 5000 ? total * 0.1 : 0;
  return (
    <Figure
      title="Buy on which day do you get the dividend?"
      caption="Each box is a trading day. With T+1 settlement a share bought on day X is in your demat account on day X+1, so it must be bought by the day before the record date. The ex-date is then the record date itself."
      controls={
        <ControlGrid cols={2}>
          <Slider label="You buy on day" value={day} onChange={setDay} min={1} max={28} step={1} />
          <Slider label="Dividend per share" value={dps} onChange={setDps} min={2} max={30} step={1} format={(v) => "₹ " + v} />
        </ControlGrid>
      }
    >
      <div className="flex flex-wrap gap-1">
        {cells.map((t) => {
          const special = t === ANN || t === REC || t === PAY;
          const col = t === ANN ? C.blue : t === REC ? C.orange : t === PAY ? C.green : C.grid;
          return (
            <div key={t} className="flex w-[3.1rem] flex-col items-center text-[10px] leading-tight">
              <div
                className="flex h-7 w-full items-center justify-center rounded text-xs font-semibold"
                style={{ backgroundColor: special ? col : "transparent", color: special ? "#fff" : undefined, border: t === day ? "2px solid " + C.magenta : "1px solid " + C.grid }}
              >
                {t}
              </div>
              <div className="h-6 text-center opacity-70">{label(t)}</div>
            </div>
          );
        })}
      </div>
      <Readouts cols={4}>
        <Readout label="Buy on day" value={String(day)} sub={day < REC ? "cum-dividend" : "ex-dividend"} />
        <Readout label="Get the dividend?" value={gets ? "Yes" : "No"} color={gets ? C.green : C.red} sub={gets ? "on the list on the record date" : "not on the list"} />
        <Readout label="Yield on ₹ 500" value={f((dps / 500) * 100, 2) + "%"} sub="DPS / price" />
        <Readout label="Payout (EPS ₹ 30)" value={f((dps / 30) * 100, 1) + "%"} sub="DPS / EPS" />
      </Readouts>
      <div className="mt-2">
        <Plot x={[1, 28]} y={[455, 525]} ariaLabel="Share price over 28 days with a drop on the ex-date" height={220} xLabel="day" yLabel="price" grid>
          {(s) => (
            <>
              <VLine s={s} x={ANN} color={C.blue} dash="4 4" />
              <VLine s={s} x={REC} color={C.orange} dash="1 0" />
              <VLine s={s} x={PAY} color={C.green} dash="4 4" />
              <Polyline s={s} points={shown} color={C.violet} />
            </>
          )}
        </Plot>
      </div>
      <Verdict color={gets ? C.green : C.red}>
        {gets
          ? "You bought before the ex-date, so your name is in the depository records on the record date and you are eligible. The price you paid still includes the dividend."
          : "You bought on or after the ex-date. The seller stays on the list and gets the dividend. The price already dropped by about the dividend, so you did not lose anything."}{" "}
        The company must pay within 30 days of declaring. On 1,000 shares the dividend is {rs(total)}
        {tds > 0 ? `; the company deducts 10% tax (${rs(tds)}) because it is above ₹ 5,000.` : "; no tax is deducted at source because it is not above ₹ 5,000."}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: rights issue lab                                           */
/* ------------------------------------------------------------------ */

const RN = 30;

export function RightsLab() {
  const [h, setH] = useState(2);
  const [r, setR] = useState(1);
  const [price, setPrice] = useState(500);
  const [issue, setIssue] = useState(400);
  const terp = (h * price + r * issue) / (h + r);
  const rightVal = Math.max(0, (h * (price - issue)) / (h + r));
  const newSh = (RN * r) / h;
  const subscribe = (RN + newSh) * terp - newSh * issue;
  const renounce = RN * terp + newSh * rightVal;
  const ignore = RN * terp;
  const before = RN * price;
  const stake0 = 1;
  const stakeIgnore = (stake0 * h) / (h + r);
  const bars: { label: string; v: number; note: string; color: string }[] = [
    { label: "Subscribe in full", v: subscribe, note: `${f(RN + newSh, 0)} shares at ${rs(terp, 2)}, minus ${rs(newSh * issue)} paid`, color: C.green },
    { label: "Renounce (sell the rights)", v: renounce, note: `${RN} shares at ${rs(terp, 2)} plus ${rs(newSh * rightVal)} from selling rights`, color: C.blue },
    { label: "Ignore (let it lapse)", v: ignore, note: `${RN} shares at ${rs(terp, 2)}, nothing else`, color: C.red },
  ];
  const maxV = Math.max(before, subscribe, renounce, ignore) * 1.05;
  return (
    <Figure
      title="Rights issue lab: TERP, value of a right, and your three choices"
      caption={`You hold ${RN} shares. Everyone else subscribes. Theoretical values: the price you actually see will move with demand and supply.`}
      controls={
        <ControlGrid cols={2}>
          <Slider label="Rights shares (r)" value={r} onChange={setR} min={1} max={3} step={1} />
          <Slider label="for every h held" value={h} onChange={setH} min={1} max={6} step={1} />
          <Slider label="Market price now" value={price} onChange={setPrice} min={300} max={700} step={20} format={(v) => "₹ " + v} />
          <Slider label="Rights issue price" value={issue} onChange={setIssue} min={100} max={600} step={20} format={(v) => "₹ " + v} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Ratio" value={`${r} for ${h}`} sub={`you may buy ${f(newSh, 0)} shares`} />
        <Readout label="TERP" value={rs(terp, 2)} sub="theoretical ex-rights price" color={C.orange} />
        <Readout label="Value of one right" value={rs(rightVal, 2)} sub={issue >= price ? "issue price is not a discount" : "per new share you may buy"} />
        <Readout label="Stake if you ignore" value={f(stakeIgnore * 100, 1) + "%"} sub="of your old percentage ownership" />
      </Readouts>
      <div className="mt-3 space-y-2 text-sm">
        <div className="text-xs uppercase opacity-60">Your wealth after the rights (baseline {rs(before)} before)</div>
        {bars.map((x) => (
          <div key={x.label}>
            <div className="flex justify-between"><span>{x.label}</span><span className="font-semibold tabular-nums">{rs(x.v)}</span></div>
            <div className="h-3 rounded bg-black/10 dark:bg-white/10">
              <div className="h-3 rounded" style={{ width: `${((x.v / maxV) * 100).toFixed(2)}%`, backgroundColor: x.color }} />
            </div>
            <div className="text-xs opacity-70">{x.note}</div>
          </div>
        ))}
      </div>
      <Verdict color={issue >= price ? C.red : C.blue}>
        {issue >= price
          ? "The issue price is not below the market price, so nobody would use the right: you could simply buy in the market. Rights are normally priced at a discount."
          : "Subscribing and selling the rights both keep your wealth at the starting level. Ignoring lets the price fall to TERP and you lose the value of the right. Subscribing in full also keeps your percentage ownership; ignoring dilutes it."}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: buyback                                                    */
/* ------------------------------------------------------------------ */

export function BuybackLab() {
  const [size, setSize] = useState(400);
  const [bid, setBid] = useState(360);
  const [tender, setTender] = useState(30);
  const [yieldPct, setYieldPct] = useState(4);
  const [view, setView] = useState("pe");
  const S = 10; // crore shares
  const E = 200; // profit, ₹ crore
  const P = 300;
  const bought = size / bid;
  const S2 = S - bought;
  const profit2 = E - (size * yieldPct) / 100;
  const eps0 = E / S;
  const eps2 = profit2 / S2;
  const pe = P / eps0;
  const p2 = view === "pe" ? eps2 * pe : (P * S - size) / S2;
  const rho = Math.min(1, bought / ((tender / 100) * S));
  const H = 1000;
  const aSold = H * rho;
  const aWealth = aSold * bid + (H - aSold) * p2;
  const bWealth = H * p2;
  const start = H * P;
  const better = eps2 > eps0;
  return (
    <Figure
      title="Buyback by tender: EPS, price, and who gains"
      caption="Fictional company: 10 crore shares, profit ₹ 200 crore, price ₹ 300. Two holders own 1,000 shares each: A tenders everything, B does nothing."
      controls={
        <div className="space-y-3">
          <Segmented label="How the market prices the shares afterwards" value={view} onChange={setView} options={[{ value: "pe", label: "P/E stays the same" }, { value: "neutral", label: "Value-neutral (cash leaves)" }]} />
          <ControlGrid cols={2}>
            <Slider label="Buyback size" value={size} onChange={setSize} min={100} max={900} step={50} format={(v) => "₹ " + v + " cr"} />
            <Slider label="Tender price" value={bid} onChange={setBid} min={310} max={450} step={10} format={(v) => "₹ " + v} />
            <Slider label="Share of all shares tendered" value={tender} onChange={setTender} min={10} max={60} step={5} format={(v) => v + "%"} />
            <Slider label="After-tax return the cash earned" value={yieldPct} onChange={setYieldPct} min={0} max={8} step={1} format={(v) => v + "%"} />
          </ControlGrid>
        </div>
      }
    >
      <Readouts cols={4}>
        <Readout label="Shares bought back" value={f(bought, 3) + " cr"} sub={`${f((bought / S) * 100, 1)}% of ${S} crore`} />
        <Readout label="Shares outstanding" value={f(S2, 3) + " cr"} sub={`was ${S} crore`} />
        <Readout label="EPS" value={rs(eps2, 2)} sub={`was ${rs(eps0, 2)}`} color={better ? C.green : C.red} />
        <Readout label="Price after" value={rs(p2, 2)} sub={`was ${rs(P)}`} />
      </Readouts>
      <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
        <div className="rounded-lg border border-black/10 p-3 dark:border-white/10">
          <div className="font-semibold" style={{ color: C.blue }}>A tenders all 1,000</div>
          <div>Acceptance: {f(rho * 100, 0)}% so {f(aSold, 0)} shares sold at {rs(bid)}</div>
          <div>Keeps {f(H - aSold, 0)} shares at {rs(p2, 2)}</div>
          <div className="mt-1 font-semibold">Wealth {rs(aWealth)} vs {rs(start)} before</div>
        </div>
        <div className="rounded-lg border border-black/10 p-3 dark:border-white/10">
          <div className="font-semibold" style={{ color: C.violet }}>B does nothing</div>
          <div>Still holds 1,000 shares, now a bigger slice of a smaller company</div>
          <div>Price {rs(p2, 2)}</div>
          <div className="mt-1 font-semibold">Wealth {rs(bWealth)} vs {rs(start)} before</div>
        </div>
      </div>
      <Verdict color={better ? C.green : C.red}>
        {better ? "EPS rose because the profit is now divided over fewer shares." : "EPS fell: the cash used earned more than the profit it removed from each share, so shrinking the share count did not pay."}{" "}
        With a premium tender price and value-neutral pricing, the tendering holder gets the premium and the holder who stays gives up a little. In Excel: =E/(S-Q/B).
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 5: delisting by reverse book building                         */
/* ------------------------------------------------------------------ */

const BIDS = [
  { price: 130, sh: 1.0, hold: 3 },
  { price: 140, sh: 1.4, hold: 4 },
  { price: 150, sh: 1.8, hold: 5 },
  { price: 160, sh: 1.5, hold: 4 },
  { price: 170, sh: 1.2, hold: 3 },
  { price: 180, sh: 0.9, hold: 2 },
  { price: 190, sh: 0.6, hold: 1 },
  { price: 200, sh: 0.3, hold: 1 },
];

export function DelistingLab() {
  const [floor, setFloor] = useState(120);
  const [mood, setMood] = useState(100);
  const [maxPay, setMaxPay] = useState(180);
  const TOTAL = 50; // crore shares
  const PROMO = 39; // 78%
  const PUBLIC_HOLDERS = 60; // thousand
  const NEED = 0.9 * TOTAL - PROMO;
  const m = mood / 100;
  const book = BIDS.map((b) => ({ ...b, sh: b.sh * m, hold: b.hold * m, valid: b.price >= floor }));
  let cumSh = 0;
  let cumHold = 0;
  let disc: number | null = null;
  let discHold = 0;
  let discSh = 0;
  const rowsCum: { price: number; sh: number; valid: boolean; cumSh: number }[] = [];
  for (const b of book) {
    if (b.valid) {
      cumSh += b.sh;
      cumHold += b.hold;
    }
    if (disc === null && b.valid && cumSh >= NEED - 1e-9) {
      disc = b.price;
      discHold = cumHold;
      discSh = cumSh;
    }
    rowsCum.push({ price: b.price, sh: b.sh, valid: b.valid, cumSh });
  }
  const part = disc === null ? 0 : (discHold / PUBLIC_HOLDERS) * 100;
  const promoterAfter = disc === null ? PROMO / TOTAL : (PROMO + discSh) / TOTAL;
  let outcome: { text: string; color: string };
  if (disc === null) outcome = { text: "The bids never take the promoter group to 90%, so the voluntary delisting cannot go through.", color: C.red };
  else if (part < 25) outcome = { text: "Fewer than 25% of public shareholders took part, so the delisting fails even though the 90% level was reached.", color: C.red };
  else if (disc <= maxPay) outcome = { text: `The promoter accepts the discovered price of ${rs(disc)}. The shares are delisted; any remaining public holders can still sell to the promoter at that exit price within one year.`, color: C.green };
  else outcome = { text: `The discovered price of ${rs(disc)} is above what the promoter will pay. The promoter can reject (cancel the plan) or make a counteroffer.`, color: C.orange };
  const maxSh = 1.8;
  return (
    <Figure
      title="Voluntary delisting: a reverse book-building bid book"
      caption="Fictional company: 50 crore shares, promoter group holds 78% (39 crore), 60,000 public shareholders. This is a simplified model: the discovered price here is the lowest price at which cumulative tendered shares take the promoter group to 90%."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Promoter's floor price" value={floor} onChange={setFloor} min={120} max={180} step={10} format={(v) => "₹ " + v} />
          <Slider label="Shareholders' appetite to sell" value={mood} onChange={setMood} min={50} max={150} step={10} format={(v) => v + "%"} />
          <Slider label="Promoter's maximum price" value={maxPay} onChange={setMaxPay} min={120} max={200} step={10} format={(v) => "₹ " + v} />
        </ControlGrid>
      }
    >
      <div className="space-y-1 text-sm">
        <div className="grid grid-cols-[3.5rem_1fr_4.5rem] gap-2 text-xs uppercase opacity-60"><span>Price</span><span>Shares offered at this price</span><span className="text-right">Cumulative</span></div>
        {rowsCum.map((b) => (
          <div key={b.price} className="grid grid-cols-[3.5rem_1fr_4.5rem] items-center gap-2" style={{ opacity: b.valid ? 1 : 0.35 }}>
            <span className="tabular-nums">{b.price}</span>
            <div className="h-3 rounded bg-black/10 dark:bg-white/10">
              <div className="h-3 rounded" style={{ width: `${((b.sh / maxSh / 1.5) * 100).toFixed(2)}%`, backgroundColor: b.price === disc ? C.orange : C.blue }} />
            </div>
            <span className="text-right tabular-nums" style={{ fontWeight: b.price === disc ? 700 : 400 }}>{f(b.cumSh, 2)} cr</span>
          </div>
        ))}
      </div>
      <Readouts cols={4}>
        <Readout label="Needed from public" value={f(NEED, 1) + " cr"} sub="to reach 90%" />
        <Readout label="Discovered price" value={disc === null ? "none" : rs(disc)} color={C.orange} />
        <Readout label="Promoter holding" value={f(promoterAfter * 100, 1) + "%"} sub="after the bids" color={promoterAfter >= 0.9 ? C.green : C.red} />
        <Readout label="Public holders taking part" value={f(part, 1) + "%"} sub="needs at least 25%" color={part >= 25 ? C.green : C.red} />
      </Readouts>
      <Verdict color={outcome.color}>{outcome.text}</Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 6: share swap                                                 */
/* ------------------------------------------------------------------ */

export function SwapLab() {
  const [va, setVa] = useState(800);
  const [vt, setVt] = useState(300);
  const [prem, setPrem] = useState(0);
  const A = 20; // crore shares of acquirer
  const T = 5; // crore shares of target
  const ratio = (vt * (1 + prem / 100)) / va;
  const issued = T * ratio;
  const own = A / (A + issued);
  const per100 = ratio * 100;
  const g2 = gcd(Math.round(vt * (1 + prem / 100)), va);
  const num = Math.round(vt * (1 + prem / 100)) / g2;
  const den = va / g2;
  return (
    <Figure
      title="Share-swap calculator: the exchange ratio and who owns what"
      caption="Sahyadri Cement (acquirer, 20 crore shares) absorbs Kaveri Foods (target, 5 crore shares) and pays only in its own shares. Each side's value per share comes from its own valuation."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Acquirer value per share" value={va} onChange={setVa} min={400} max={1200} step={50} format={(v) => "₹ " + v} />
          <Slider label="Target value per share" value={vt} onChange={setVt} min={100} max={600} step={25} format={(v) => "₹ " + v} />
          <Slider label="Premium paid to target" value={prem} onChange={setPrem} min={0} max={40} step={5} format={(v) => v + "%"} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Swap ratio" value={f(ratio, 4)} sub="acquirer shares per target share" color={C.orange} />
        <Readout label="Per 100 target shares" value={f(per100, 1)} sub={`about ${num} : ${den} in simple terms`} />
        <Readout label="New shares issued" value={f(issued, 3) + " cr"} sub="by the acquirer" />
        <Readout label="Target holders own" value={f((1 - own) * 100, 2) + "%"} sub={`acquirer holders ${f(own * 100, 2)}%`} />
      </Readouts>
      <div className="mt-3 text-sm">
        <div className="text-xs uppercase opacity-60">Ownership of the combined company</div>
        <div className="mt-1 flex h-6 overflow-hidden rounded">
          <div className="flex items-center justify-center text-xs text-white" style={{ width: `${(own * 100).toFixed(2)}%`, backgroundColor: C.blue }}>Sahyadri holders</div>
          <div className="flex items-center justify-center text-xs text-white" style={{ width: `${((1 - own) * 100).toFixed(2)}%`, backgroundColor: C.orange }} />
        </div>
      </div>
      <Verdict color={C.blue}>
        Swap ratio = target value per share / acquirer value per share = {rs(vt * (1 + prem / 100), 2)} / {rs(va)}. New shares = target shares x ratio. With no premium, the target&apos;s owners get a share of the combined company equal to the value they brought in; a premium gives them more. In Excel: =Vt/Va.
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 7: demerger                                                   */
/* ------------------------------------------------------------------ */

export function DemergerLab() {
  const [v, setV] = useState(30);
  const [e, setE] = useState("1");
  const [w, setW] = useState(30);
  const N = 100;
  const P = 600;
  const cost = 400;
  const ent = Number(e);
  const parentPost = P * (1 - v / 100);
  const newPost = (P * (v / 100)) / ent;
  const newShares = N * ent;
  const total = N * parentPost + newShares * newPost;
  const costNew = N * cost * (w / 100);
  const costOld = N * cost - costNew;
  return (
    <Figure
      title="Demerger: one company becomes two listed companies"
      caption="Parent Ltd (fictional) hands a business to a new listed company. You hold 100 parent shares, bought for ₹ 400 each, now trading at ₹ 600."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Share of value moving to the new company" value={v} onChange={setV} min={10} max={60} step={5} format={(x) => x + "%"} />
          <Segmented label="New shares per old share" value={e} onChange={setE} options={[{ value: "0.5", label: "1 for 2" }, { value: "1", label: "1 for 1" }, { value: "2", label: "2 for 1" }]} />
          <Slider label="Net-worth share moving (for cost split)" value={w} onChange={setW} min={10} max={60} step={5} format={(x) => x + "%"} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Parent shares" value={g(N)} sub={"price " + rs(parentPost, 2)} color={C.blue} />
        <Readout label="New company shares" value={f(newShares, 0)} sub={"price " + rs(newPost, 2)} color={C.orange} />
        <Readout label="Your holding value" value={rs(total)} sub={`before ${rs(N * P)}`} color={C.green} />
        <Readout label="Cost split" value={`${f(100 - w, 0)} : ${f(w, 0)}`} sub={`${rs(costOld)} / ${rs(costNew)}`} />
      </Readouts>
      <Verdict color={C.blue}>
        You received shares of the new company on the record date, in proportion to your holding. The parent&apos;s price falls by the value that left, the new company starts trading at its own price, and your total stays the same in theory. For tax, your original purchase cost is shared between the two holdings; the split above uses the net-worth ratio (an income-tax detail outside the workbook).
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 8: loan restructuring                                         */
/* ------------------------------------------------------------------ */

export function LoanLab() {
  const [rate, setRate] = useState(12);
  const [years, setYears] = useState(5);
  const [conv, setConv] = useState(0);
  const D = 100;
  const CAP = 14;
  const EQ = 150;
  const principal = D - conv;
  const i = rate / 100;
  const pmt = principal > 0 ? (principal * i) / (1 - Math.pow(1 + i, -years)) : 0;
  const pmt0 = (D * 0.12) / (1 - Math.pow(1.12, -5));
  const totalPaid = pmt * years;
  const lenderStake = (conv / (EQ + conv)) * 100;
  const ok = pmt <= CAP;
  return (
    <Figure
      title="Loan restructuring: make the repayment fit the cash"
      caption="Fictional borrower: ₹ 100 crore loan, original terms 12% over 5 years, but only ₹ 14 crore a year is free to pay lenders. The company's equity is worth ₹ 150 crore. Change the terms until the instalment fits."
      controls={
        <ControlGrid cols={3}>
          <Slider label="Interest rate" value={rate} onChange={setRate} min={6} max={14} step={1} format={(x) => x + "%"} />
          <Slider label="Term (years)" value={years} onChange={setYears} min={3} max={20} step={1} />
          <Slider label="Loan converted into equity" value={conv} onChange={setConv} min={0} max={50} step={5} format={(x) => "₹ " + x + " cr"} />
        </ControlGrid>
      }
    >
      <Readouts cols={4}>
        <Readout label="Yearly instalment" value={f(pmt, 2) + " cr"} sub={`original terms: ${f(pmt0, 2)} cr`} color={ok ? C.green : C.red} />
        <Readout label="Cash available" value={CAP + " cr"} sub="per year" />
        <Readout label="Cover" value={f(CAP / pmt, 2) + "x"} sub="cash / instalment" />
        <Readout label="Lenders' equity stake" value={f(lenderStake, 1) + "%"} sub="from conversion" />
      </Readouts>
      <div className="mt-3 text-sm">
        <div className="flex justify-between"><span>Instalment</span><span className="tabular-nums">{f(pmt, 2)} cr</span></div>
        <div className="h-3 rounded bg-black/10 dark:bg-white/10">
          <div className="h-3 rounded" style={{ width: `${Math.min(100, (pmt / (CAP * 2)) * 100).toFixed(2)}%`, backgroundColor: ok ? C.green : C.red }} />
        </div>
        <div className="mt-1 text-xs opacity-70">The marker is the ₹ 14 crore the business can pay (half the bar width). Lenders receive {f(totalPaid, 1)} crore in total over {years} years.</div>
      </div>
      <Verdict color={ok ? C.green : C.red}>
        {ok
          ? "The borrower can pay this without defaulting, and the lenders get a real repayment instead of a write-off. The cost: a longer wait, a lower rate, or part of the ownership handed to lenders."
          : "Still too heavy for the cash the business makes. Lengthen the term, cut the rate or convert part of the loan into equity. In Excel: =PMT(rate, years, -loan)."}
      </Verdict>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Exam drill                                                           */
/* ------------------------------------------------------------------ */

type Fact = { q: string; a: string; wrong: string[] };

const FACTS: Fact[] = [
  { q: "Within how many days of declaring a dividend must a company pay it?", a: "30 days", wrong: ["7 days", "15 days", "45 days", "90 days"] },
  { q: "SEBI requires listed companies to declare a dividend as", a: "A rupee amount per share", wrong: ["A percentage of the market price", "A percentage of the face value", "A percentage of book value", "A percentage of net profit"] },
  { q: "The payout ratio is calculated as", a: "Dividend per share divided by earnings per share", wrong: ["Earnings per share divided by dividend per share", "Dividend per share divided by market price", "Dividend per share divided by book value per share", "Total dividend divided by total reserves"] },
  { q: "Under the workbook, tax is deducted at source on dividend income above", a: "₹ 5,000 at 10%", wrong: ["₹ 5,000 at 20%", "₹ 50,000 at 10%", "₹ 1,00,000 at 5%", "₹ 2,500 at 10%"] },
  { q: "The offer of new shares first to existing shareholders is called a", a: "Rights issue", wrong: ["Bonus issue", "Public issue", "Preference issue", "Private placement"] },
  { q: "A rights issue must stay open for subscription for", a: "At least 15 and at most 30 days", wrong: ["At least 3 and at most 7 days", "At least 30 and at most 60 days", "Exactly 10 days", "At least 15 days, with no upper limit"] },
  { q: "The abridged letter of offer for a rights issue must reach investors at least", a: "Three days before the issue opens", wrong: ["Seven days before the issue opens", "On the day the issue opens", "Thirty days before the issue opens", "Three days after the issue closes"] },
  { q: "Passing on your rights entitlement to someone else is called", a: "Renunciation", wrong: ["Dilution", "Capitalisation", "Consolidation", "Redemption"] },
  { q: "A bonus issue is also known as an", a: "Equity dividend", wrong: ["Interim dividend", "Special dividend", "Rights dividend", "Preference dividend"] },
  { q: "Issuing bonus shares is termed", a: "Capitalisation of reserves", wrong: ["Redemption of capital", "Dilution of capital", "Reduction of capital", "Revaluation of assets"] },
  { q: "Which reserves cannot be used for a bonus issue?", a: "Reserves created by revaluing assets", wrong: ["Free reserves built from profits", "Retained earnings from past years", "General reserve from profits", "Reserves built from genuine profit"] },
  { q: "A company that has defaulted on interest or principal on its debt securities or fixed deposits", a: "Cannot make a bonus issue", wrong: ["Can make a bonus issue only with court consent", "Can make a bonus issue if it announces a dividend", "Must make a bonus issue", "Can make a bonus issue from revaluation reserves"] },
  { q: "In a stock split, the face value of each share", a: "Falls in the stated ratio, and the number of shares rises", wrong: ["Rises, and the number of shares falls", "Stays the same, and the number of shares rises", "Falls, and the number of shares falls", "Stays the same, and reserves fall"] },
  { q: "A share consolidation of 5:1 means", a: "Five shares become one, face value rises five times", wrong: ["One share becomes five, face value falls to one fifth", "Five new shares for every one held", "One new share for every five held", "Five shares are bought back for every one held"] },
  { q: "After a bonus, split or consolidation, a shareholder's total economic position", a: "Is unchanged in theory", wrong: ["Always improves", "Always worsens", "Improves after a split only", "Worsens after a consolidation only"] },
  { q: "In a merger, the target company", a: "Is absorbed and ceases to exist", wrong: ["Continues as a subsidiary", "Forms a new company with the acquirer", "Is delisted and relisted", "Is wound up by the NCLT"] },
  { q: "In a consolidation (of companies), the merged companies", a: "Combine into a new company and cease to exist", wrong: ["Continue to exist as separate companies", "Are absorbed by the larger company", "Swap face values", "Are delisted after one year"] },
  { q: "Which is a motive for M&A mentioned in the workbook?", a: "Using a target's losses as a tax shield", wrong: ["Raising the dividend payout ratio", "Reducing the face value of shares", "Avoiding the record date", "Avoiding SEBI disclosure rules"] },
  { q: "In a demerger (spin-off), shareholders on the record date", a: "Receive shares of the new company in proportion to their holding", wrong: ["Must sell their shares in the parent", "Receive cash equal to the business sold", "Lose their shares in the parent", "Receive shares only if they apply"] },
  { q: "A scheme of arrangement under section 230 of the Companies Act, 2013 is sought before the", a: "National Company Law Tribunal", wrong: ["Securities Appellate Tribunal", "Reserve Bank of India", "Registrar of Companies only", "Stock exchange"] },
  { q: "A scheme of arrangement is best described as", a: "A court-monitored settlement between a company and its creditors or members", wrong: ["A voluntary agreement among promoters only", "A SEBI order to delist", "A loan sanctioned by a bank", "A purchase of shares from odd lot holders"] },
  { q: "Loan restructuring may change", a: "Amount, interest rate, repayment mode or term of the loan", wrong: ["Only the name of the lender", "Only the face value of shares", "Only the record date", "Only the dividend per share"] },
  { q: "A buyback of shares can be paid for only out of", a: "Reserves and surplus available with the company", wrong: ["Fresh borrowing", "Revaluation of assets only", "Promoters' personal funds", "Customer advances"] },
  { q: "A buyback needs", a: "A special resolution stating the time frame and maximum price", wrong: ["An ordinary resolution only", "Approval of all creditors", "No resolution", "Approval of the stock exchange only"] },
  { q: "Shares bought back are", a: "Extinguished within the stipulated time", wrong: ["Held as treasury stock for ever", "Resold immediately at a higher price", "Converted into bonus shares", "Handed to the promoters"] },
  { q: "A voluntary delisting can go ahead only if the promoter holding crosses", a: "90%", wrong: ["51%", "75%", "66%", "100%"] },
  { q: "In reverse book building for delisting, who names the price at which shares are offered?", a: "The shareholders", wrong: ["The stock exchange", "The registrar", "SEBI", "The merchant banker alone"] },
  { q: "The workbook says a company can apply for relisting after delisting", a: "5 years if voluntary, 10 years if compulsory", wrong: ["10 years if voluntary, 5 years if compulsory", "2 years in either case", "1 year if voluntary, 5 years if compulsory", "Never"] },
  { q: "A share swap is most often used", a: "When the acquirer pays for a target with its own shares", wrong: ["When a company buys back shares", "When a dividend is paid in kind", "When a company cuts face value", "When shares move between exchanges"] },
  { q: "The eligible shareholders for a corporate action are fixed using the", a: "Record date or book closure", wrong: ["Date of the AGM", "Payment date", "Listing date", "Date of the board's first meeting"] },
  { q: "Corporate actions are governed by", a: "Companies Act 2013, SEBI regulations and the listing agreement", wrong: ["The Income-tax Act only", "RBI circulars only", "The stock exchange's bye-laws only", "The Indian Contract Act"] },
];

function genFact(rng: Rng): DrillQuestion {
  const x = pick(rng, FACTS);
  const c = choices(rng, x.a, x.wrong);
  return { prompt: x.q, options: c.options, answer: c.answer, solution: x.a };
}

function genBonus(rng: Rng): DrillQuestion {
  const b = ri(rng, 1, 4);
  const a = ri(rng, 1, 3);
  const k = pick(rng, [20, 30, 40, 50]);
  const N = b * k;
  const q = pick(rng, [20, 30, 40, 50, 60]);
  const P = (a + b) * q;
  const total = (N * (a + b)) / b;
  const after = (P * b) / (a + b);
  if (rng() < 0.5) {
    const c = choices(rng, total, [(N * a) / b, N * (a + b), N * b / (a + b), N + a]);
    return {
      prompt: `An investor holds ${N} shares. The company announces a bonus of ${a}:${b} (${a} new for every ${b} held). How many shares will the investor hold after the bonus?`,
      options: c.options.map(String), answer: c.answer,
      solution: `Bonus shares = ${N} x ${a}/${b} = ${(N * a) / b}. Total = ${N} + ${(N * a) / b} = ${total}.`,
    };
  }
  const c = choices(rng, after, [(P * a) / (a + b), P / 2, P - a, P * (a + b) / b]);
  return {
    prompt: `A share trades at ₹ ${P} before a ${a}:${b} bonus (${a} new share for every ${b} held). What is the theoretical price after the bonus?`,
    options: c.options.map((v) => "₹ " + v), answer: c.answer,
    solution: `Value of a holding stays the same, so the price falls by the factor ${b}/(${a}+${b}): ${P} x ${b}/${a + b} = ₹ ${after}.`,
    shortcut: "Price after bonus = old price x b / (a + b).",
  };
}

function genSplit(rng: Rng): DrillQuestion {
  if (rng() < 0.5) {
    const oldFv = pick(rng, [10, 5]);
    const newFv = pick(rng, oldFv === 10 ? [5, 2, 1] : [2, 1]);
    const k = oldFv / newFv;
    const N = pick(rng, [20, 40, 50, 100, 200]);
    const q = pick(rng, [30, 40, 50, 60, 100]);
    const P = k * q;
    if (rng() < 0.5) {
      const c = choices(rng, N * k, [N / k, N * oldFv, N * newFv, N + k]);
      return {
        prompt: `A holder owns ${N} shares of face value ₹ ${oldFv}. The face value is split to ₹ ${newFv}. How many shares will the holder own?`,
        options: c.options.map(String), answer: c.answer,
        solution: `Each share becomes ${oldFv}/${newFv} = ${k} shares, so ${N} x ${k} = ${N * k}.`,
      };
    }
    const c = choices(rng, q, [P * k, P - k, P / 2, P * newFv / (oldFv * 2)]);
    return {
      prompt: `A share of face value ₹ ${oldFv} trades at ₹ ${P}. After a split to face value ₹ ${newFv}, what is the theoretical price?`,
      options: c.options.map((v) => "₹ " + v), answer: c.answer,
      solution: `One share becomes ${k}, so the price divides by ${k}: ${P} / ${k} = ₹ ${q}.`,
    };
  }
  const n = pick(rng, [2, 4, 5, 10]);
  const N = n * pick(rng, [20, 50, 100]);
  const P = pick(rng, [5, 8, 12, 20, 25]);
  const fv = pick(rng, [1, 2]);
  if (rng() < 0.5) {
    const c = choices(rng, N / n, [N * n, N / (n * 2), N - n, N + n]);
    return {
      prompt: `An investor holds ${N} shares of face value ₹ ${fv}. A consolidation of ${n}:1 is announced. How many shares will the investor hold?`,
      options: c.options.map(String), answer: c.answer,
      solution: `${n} shares become 1: ${N} / ${n} = ${N / n}. The face value rises to ₹ ${fv * n}.`,
    };
  }
  const c = choices(rng, P * n, [P / n, P + n, P * n * 2, P * (n - 1)]);
  return {
    prompt: `A share trades at ₹ ${P} before a ${n}:1 consolidation. What is the theoretical price afterwards?`,
    options: c.options.map((v) => "₹ " + v), answer: c.answer,
    solution: `The number of shares falls ${n} times, so the price rises ${n} times: ${P} x ${n} = ₹ ${P * n}.`,
  };
}

function findRights(rng: Rng, needDiv?: number) {
  for (let t = 0; t < 400; t++) {
    const h = ri(rng, 1, 4);
    const r = ri(rng, 1, 3);
    const P = ri(rng, 20, 60) * 10;
    const I = P - ri(rng, 2, 10) * 20;
    if (I <= 0) continue;
    if ((h * P + r * I) % (h + r) !== 0) continue;
    if (needDiv && P % needDiv !== 0) continue;
    return { h, r, P, I, terp: (h * P + r * I) / (h + r) };
  }
  return { h: 1, r: 1, P: 500, I: 400, terp: 450 };
}

function genTerp(rng: Rng): DrillQuestion {
  const x = findRights(rng);
  const drop = x.P - x.terp;
  if (rng() < 0.6) {
    const c = choices(rng, x.terp, [(x.P + x.I) / 2, x.I, x.P - x.I, (x.r * x.P + x.h * x.I) / (x.h + x.r)]);
    return {
      prompt: `A company offers a rights issue of ${x.r} share for every ${x.h} held (${x.r} for ${x.h}) at ₹ ${x.I}. The market price is ₹ ${x.P}. What is the theoretical ex-rights price?`,
      options: c.options.map((v) => "₹ " + v), answer: c.answer,
      solution: `TERP = (${x.h} x ${x.P} + ${x.r} x ${x.I}) / (${x.h} + ${x.r}) = ${x.h * x.P + x.r * x.I} / ${x.h + x.r} = ₹ ${x.terp}.`,
      shortcut: "Excel: =(h*P+r*I)/(h+r)",
    };
  }
  const c = choices(rng, drop, [x.P - x.I, x.terp, drop * 2, (x.P - x.I) / 2]);
  return {
    prompt: `Before a ${x.r}-for-${x.h} rights issue at ₹ ${x.I} the share trades at ₹ ${x.P}. By how much should the price fall when it goes ex-rights?`,
    options: c.options.map((v) => "₹ " + v), answer: c.answer,
    solution: `TERP = (${x.h} x ${x.P} + ${x.r} x ${x.I}) / ${x.h + x.r} = ₹ ${x.terp}. Fall = ${x.P} - ${x.terp} = ₹ ${drop}.`,
  };
}

function payoutData(rng: Rng) {
  const p = pick(rng, [20, 25, 40, 50]);
  const dps = pick(rng, [2, 4, 6, 8, 10, 12, 20]);
  const eps = (dps * 100) / p;
  const k = pick(rng, [20, 25, 40, 50]);
  const price = dps * k;
  return { p, dps, eps, price, y: 100 / k };
}

function genYield(rng: Rng): DrillQuestion {
  const d = payoutData(rng);
  if (rng() < 0.5) {
    const c = choices(rng, d.p, [d.eps / d.dps, d.y, 100 - d.p, d.p * 2]);
    return {
      prompt: `A company earns ₹ ${d.eps} per share and declares a dividend of ₹ ${d.dps} per share. What is the dividend payout ratio (%)?`,
      options: c.options.map((v) => v + "%"), answer: c.answer,
      solution: `Payout = DPS / EPS = ${d.dps} / ${d.eps} = ${d.p}%.`,
    };
  }
  const c = choices(rng, d.y, [d.p, (d.eps / d.price) * 100, d.y * 2, d.y / 2]);
  return {
    prompt: `A share trades at ₹ ${d.price} and pays a dividend of ₹ ${d.dps} per share. What is the dividend yield (%)?`,
    options: c.options.map((v) => v + "%"), answer: c.answer,
    solution: `Yield = DPS / price = ${d.dps} / ${d.price} = ${d.y}%.`,
  };
}

function genBuyback(rng: Rng): DrillQuestion {
  const S = pick(rng, [20, 40, 50]);
  const x = pick(rng, [2, 4, 5]);
  const S2 = S - x;
  const c0 = pick(rng, [1, 2]);
  const E = S * S2 * c0;
  const eps0 = E / S;
  const eps1 = E / S2;
  const B = pick(rng, [200, 250, 300, 400]);
  const Q = x * B;
  const c = choices(rng, eps1, [eps0, E / (S + x), E / S2 + x, (E - Q) / S2]);
  return {
    prompt: `A company has ${S} crore shares and a profit of ₹ ${E} crore. It buys back ₹ ${Q} crore of shares at ₹ ${B} each and extinguishes them. Assuming profit is unchanged, what is the new EPS?`,
    options: c.options.map((v) => "₹ " + v), answer: c.answer,
    solution: `Shares bought = ${Q} / ${B} = ${x} crore. Shares left = ${S2} crore. EPS = ${E} / ${S2} = ₹ ${eps1} (was ₹ ${eps0}).`,
    shortcut: "Excel: =E/(S-Q/B)",
  };
}

function genSwap(rng: Rng): DrillQuestion {
  const q = pick(rng, [4, 5, 8, 10]);
  const p = ri(rng, 1, q - 1);
  if (gcd(p, q) !== 1) return genSwap(rng);
  const m = pick(rng, [25, 50, 100]);
  const Va = q * m;
  const Vt = p * m;
  const t = pick(rng, [2, 4, 5]);
  const T = q * t;
  const issued = p * t;
  if (rng() < 0.5) {
    const c = choices(rng, `${p} : ${q}`, [`${q} : ${p}`, `${p} : ${q + 1}`, `${p + 1} : ${q}`, `${q - p} : ${q}`]);
    return {
      prompt: `An acquirer is valued at ₹ ${Va} per share and the target at ₹ ${Vt} per share. In a share swap with no premium, how many acquirer shares are given for how many target shares?`,
      options: c.options, answer: c.answer,
      solution: `Ratio = target value / acquirer value = ${Vt} / ${Va} = ${p}/${q}: ${p} acquirer shares for every ${q} target shares.`,
    };
  }
  const c = choices(rng, issued, [T, T * p, (T * q) / p, (T * (q - p)) / q]);
  return {
    prompt: `Acquirer value is ₹ ${Va} per share, target value ₹ ${Vt} per share. The target has ${T} lakh shares. How many lakh shares must the acquirer issue in a no-premium share swap?`,
    options: c.options.map(String), answer: c.answer,
    solution: `Ratio = ${Vt}/${Va} = ${p}/${q}. New shares = ${T} x ${p}/${q} = ${issued} lakh.`,
  };
}

function genCaselet(rng: Rng, force?: number): DrillQuestion {
  return { ...genCaseletPart(rng, force), caselet: true };
}

function genCaseletPart(rng: Rng, force?: number): DrillQuestion {
  const d = payoutData(rng);
  const bonusSets: [number, number][] = [[1, 1], [1, 2], [1, 3], [2, 3]];
  const [ba, bb] = pick(rng, bonusSets);
  const x = findRights(rng, ba + bb);
  const N = bb * 100;
  const variant = force ?? ri(rng, 0, 3);
  const block = (
    <div className="mb-2 rounded border border-black/10 p-2 text-sm dark:border-white/10">
      <div className="font-semibold">Case: Kaveri Foods (fictional)</div>
      <div>Investor holds {N} shares. Price {rs(x.P)}. EPS {rs(d.eps)}. Dividend declared {rs(d.dps)} per share.</div>
      <div>Board proposal 1: a {ba}:{bb} bonus ({ba} new for every {bb} held).</div>
      <div>Board proposal 2 (separate): a rights issue of {x.r} for {x.h} at {rs(x.I)}.</div>
    </div>
  );
  let stem: string;
  let correct: number;
  let wrong: number[];
  let sol: string;
  let suffix = "";
  if (variant === 0) {
    stem = "What is the dividend payout ratio?"; correct = (d.dps / d.eps) * 100; suffix = "%";
    wrong = [d.eps / d.dps, (d.dps / x.P) * 100, d.eps - d.dps, correct * 2];
    sol = `${d.dps} / ${d.eps} = ${correct}%.`;
  } else if (variant === 1) {
    stem = "What is the dividend yield at the current price?"; correct = (d.dps / x.P) * 100; suffix = "%";
    wrong = [(d.dps / d.eps) * 100, (d.eps / x.P) * 100, correct * 2, correct / 2];
    sol = `${d.dps} / ${x.P} = ${f(correct, 2)}%.`;
  } else if (variant === 2) {
    stem = "After proposal 1, how many shares will the investor hold?"; correct = (N * (ba + bb)) / bb;
    wrong = [(N * ba) / bb, N + ba, N * (ba + bb), N * bb / (ba + bb)];
    sol = `${N} x (${ba}+${bb})/${bb} = ${correct}.`;
  } else {
    stem = "After proposal 2 only, what is the theoretical ex-rights price?"; correct = x.terp; suffix = "";
    wrong = [(x.P + x.I) / 2, x.I, x.P - x.I, (x.r * x.P + x.h * x.I) / (x.h + x.r)];
    sol = `(${x.h} x ${x.P} + ${x.r} x ${x.I}) / ${x.h + x.r} = ₹ ${x.terp}.`;
  }
  const c = choices(rng, Number(f(correct, 2)), wrong.map((w) => Number(f(w, 2))));
  const money = variant === 3;
  return {
    prompt: <div>{block}<div>{stem}</div></div>,
    options: c.options.map((v) => (money ? "₹ " : "") + v + suffix), answer: c.answer,
    solution: sol,
  };
}

export function genNism(rng: Rng): DrillQuestion {
  const gens = [genFact, genFact, genFact, genBonus, genSplit, genTerp, genYield, genBuyback, genSwap, genCaselet];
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
