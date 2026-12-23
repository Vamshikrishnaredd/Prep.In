"use client";

import { useState, type ReactNode } from "react";
import { Figure, Readout, Readouts } from "@/components/viz/figure";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Dot, FnPath, HLine, Label, Legend, Plot } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { PracticeDrill, choices, pick, ri, type DrillQuestion, type Rng } from "@/components/viz/drill";
import { mulberry32 } from "@/lib/rng";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

const fx = (v: number, d = 2) => v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
const rs = (v: number, d = 2) => `₹ ${fx(v, d)}`;
const pc = (v: number, d = 2) => `${fx(v, d)}%`;

/** Price of a bond paying one coupon a year (c and y as decimals, n whole years). */
function bondPrice(face: number, c: number, y: number, n: number): number {
  let p = face / Math.pow(1 + y, n);
  for (let t = 1; t <= n; t++) p += (face * c) / Math.pow(1 + y, t);
  return p;
}

/** Yield to maturity by bisection (price falls as yield rises). */
function solveYtm(face: number, c: number, n: number, price: number): number {
  let lo = -0.9;
  let hi = 5;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (bondPrice(face, c, mid, n) > price) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function durations(face: number, c: number, y: number, n: number) {
  const price = bondPrice(face, c, y, n);
  let w = 0;
  for (let t = 1; t <= n; t++) {
    const cf = face * c + (t === n ? face : 0);
    w += (t * cf) / Math.pow(1 + y, t);
  }
  const mac = w / price;
  return { price, mac, mod: mac / (1 + y) };
}

function BarRow({ label, value, max, color, note }: { label: ReactNode; value: number; max: number; color: string; note?: ReactNode }) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-zinc-800">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-zinc-900">{rs(value)}</span>
      </div>
      <div className="mt-1 h-3.5 w-full overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full" style={{ width: `${w.toFixed(2)}%`, backgroundColor: color }} />
      </div>
      {note && <div className="mt-0.5 text-[12px] leading-snug text-zinc-500">{note}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 1: five values of one share                                  */
/* ------------------------------------------------------------------ */

export function FiveValues() {
  const [cap, setCap] = useState(20);
  const [res, setRes] = useState(180);
  const [profit, setProfit] = useState(30);
  const [price, setPrice] = useState(140);
  const [rep, setRep] = useState(300);
  const [r, setR] = useState(12);
  const [g, setG] = useState(7);

  const fv = 10;
  const shares = cap / fv; // crore shares: ₹ cap crore / ₹ 10 per share
  const gEff = Math.min(g, r - 2);
  const eps = profit / shares;
  const bv = (cap + res) / shares;
  const repPs = rep / shares;
  const payout = 0.4;
  const dps1 = eps * payout * (1 + gEff / 100);
  const intrinsic = dps1 / ((r - gEff) / 100);
  const gap = ((intrinsic - price) / price) * 100;
  const max = Math.max(fv, bv, price, repPs, intrinsic) * 1.05;

  return (
    <Figure
      title="Five values of one share: Kaveri Foods"
      caption="Move any slider and watch which bars move. Face value never reacts to anything but a split; book value reacts to reserves; replacement value to the cost of rebuilding; intrinsic value to earnings, growth and the required return; the market price to whatever the crowd decides."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Share capital (₹ crore)" value={cap} onChange={setCap} min={10} max={80} step={5} format={(v) => `${v}`} hint="Face value is ₹ 10, so ₹ 20 crore = 2 crore shares" />
          <Slider label="Reserves (₹ crore)" value={res} onChange={setRes} min={0} max={500} step={10} format={(v) => `${v}`} />
          <Slider label="Net profit (₹ crore)" value={profit} onChange={setProfit} min={2} max={120} step={1} format={(v) => `${v}`} />
          <Slider label="Market price (₹)" value={price} onChange={setPrice} min={20} max={600} step={5} format={(v) => `₹ ${v}`} />
          <Slider label="Cost to rebuild all assets today (₹ crore)" value={rep} onChange={setRep} min={50} max={1000} step={10} format={(v) => `${v}`} />
          <Slider label="Required return r" value={r} onChange={setR} min={8} max={18} step={0.5} format={(v) => `${v}%`} />
          <Slider label="Long-run growth g" value={g} onChange={setG} min={0} max={10} step={0.5} format={(v) => `${Math.min(v, r - 2)}%`} hint="Capped at 2 points below r" />
        </ControlGrid>
      }
    >
      <div className="grid gap-4 p-4">
        <BarRow label="Face value" value={fv} max={max} color={C.faint} note="The label printed on the share. Fixed at ₹ 10 until a split or consolidation." />
        <BarRow label="Book value per share" value={bv} max={max} color={C.blue} note={`Net worth (capital + reserves = ₹ ${cap + res} crore) ÷ ${fx(shares, 1)} crore shares.`} />
        <BarRow label="Market value (price)" value={price} max={max} color={C.orange} note="What buyers and sellers agree today. Moves with sentiment and liquidity." />
        <BarRow label="Replacement value per share" value={repPs} max={max} color={C.green} note={`Cost to build the same assets today (₹ ${rep} crore) ÷ shares. It is on the assets side, before debt.`} />
        <BarRow
          label="Intrinsic value (simple estimate)"
          value={intrinsic}
          max={max}
          color={C.violet}
          note={`Teaching model only: next year's dividend (40% of EPS ₹ ${fx(eps)}, grown ${gEff}%) ÷ (r − g). Real intrinsic value uses full cash-flow forecasts.`}
        />
        <Readouts cols={3}>
          <Readout label="Intrinsic vs price" value={`${gap >= 0 ? "+" : ""}${fx(gap, 1)}%`} color={gap >= 0 ? C.green : C.red} sub={gap >= 0 ? "Looks undervalued" : "Looks overvalued"} />
          <Readout label="P/BV" value={`${fx(price / bv)}x`} sub={price < bv ? "Below book value: ask why" : "At or above book value"} />
          <Readout label="Price vs rebuild cost" value={`${fx(price / repPs)}x`} sub={price < repPs ? "Cheaper to buy than to build" : "Dearer than building afresh"} />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2: market cap and enterprise value                           */
/* ------------------------------------------------------------------ */

function EvCard({ name, mcap, pref, debt, nci, subDebt, cash, color }: { name: string; mcap: number; pref: number; debt: number; nci: number; subDebt: number; cash: number; color: string }) {
  const ev = mcap + pref + debt + nci + subDebt - cash;
  const rows: { label: string; v: number; sign: number }[] = [
    { label: "Market cap", v: mcap, sign: 1 },
    { label: "Preferred capital", v: pref, sign: 1 },
    { label: "Debt", v: debt, sign: 1 },
    { label: "Non-controlling interest", v: nci, sign: 1 },
    { label: "Subsidiary debt", v: subDebt, sign: 1 },
    { label: "Cash and non-operating investments", v: cash, sign: -1 },
  ];
  return (
    <div className="min-w-0 rounded-xl border border-zinc-200 bg-white p-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
        <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} />
        {name}
      </div>
      <div className="mt-2 space-y-1 text-[13px]">
        {rows
          .filter((x) => x.v > 0)
          .map((x) => (
            <div key={x.label} className="flex justify-between gap-2">
              <span className="text-zinc-600">
                {x.sign > 0 ? "+" : "−"} {x.label}
              </span>
              <span className="font-mono tabular-nums text-zinc-900">{fx(x.v, 0)}</span>
            </div>
          ))}
        <div className="flex justify-between gap-2 border-t border-zinc-200 pt-1 font-semibold">
          <span>Enterprise value</span>
          <span className="font-mono tabular-nums">{fx(ev, 0)}</span>
        </div>
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, (ev / 4000) * 100).toFixed(2)}%`, backgroundColor: color }} />
      </div>
      <div className="mt-1 text-[12px] text-zinc-500">EV ÷ market cap = {fx(ev / mcap)}x (bar scale: ₹ 4,000 crore)</div>
    </div>
  );
}

export function EvBuilder() {
  const [mcap, setMcap] = useState(1000);
  const [consol, setConsol] = useState(false);
  const [debtA, setDebtA] = useState(150);
  const [cashA, setCashA] = useState(250);
  const [prefA, setPrefA] = useState(0);
  const [nciA, setNciA] = useState(120);
  const [subA, setSubA] = useState(80);
  const [debtB, setDebtB] = useState(900);
  const [cashB, setCashB] = useState(60);
  const [rank, setRank] = useState(60);

  const nci = consol ? nciA : 0;
  const sub = consol ? subA : 0;
  const bucket = rank <= 100 ? "Large cap" : rank <= 400 ? "Mid cap" : "Small cap";
  const bucketColor = rank <= 100 ? C.blue : rank <= 400 ? C.orange : C.magenta;

  return (
    <Figure
      title="Same market cap, different enterprise value"
      caption="Both companies are valued at the same market cap. The buyer of a whole company also takes on its debt and gets its cash, so the one with more net debt has the higher enterprise value. Switch to consolidated to add the subsidiary pieces."
      controls={
        <div className="space-y-3">
          <ControlGrid cols={2}>
            <Slider label="Market cap of each company (₹ crore)" value={mcap} onChange={setMcap} min={200} max={2000} step={50} format={(v) => `${v}`} hint="Price × outstanding shares, same for both" />
            <Segmented
              label="Basis for Kaveri Foods"
              value={consol ? "c" : "s"}
              onChange={(v) => setConsol(v === "c")}
              options={[
                { value: "s", label: "Standalone (parent only)" },
                { value: "c", label: "Consolidated" },
              ]}
            />
            <Slider label="Kaveri: debt" value={debtA} onChange={setDebtA} min={0} max={1500} step={10} format={(v) => `${v}`} />
            <Slider label="Kaveri: cash + non-operating investments" value={cashA} onChange={setCashA} min={0} max={1000} step={10} format={(v) => `${v}`} />
            <Slider label="Kaveri: preferred capital" value={prefA} onChange={setPrefA} min={0} max={300} step={10} format={(v) => `${v}`} />
            <Slider label="Nilgiri Tea: debt" value={debtB} onChange={setDebtB} min={0} max={1500} step={10} format={(v) => `${v}`} />
            <Slider label="Nilgiri Tea: cash" value={cashB} onChange={setCashB} min={0} max={1000} step={10} format={(v) => `${v}`} />
            <Slider label="Kaveri: non-controlling interest" value={nciA} onChange={setNciA} min={0} max={400} step={10} format={(v) => `${v}`} disabled={!consol} hint={consol ? undefined : "Used only when consolidated"} />
            <Slider label="Kaveri: subsidiary debt" value={subA} onChange={setSubA} min={0} max={400} step={10} format={(v) => `${v}`} disabled={!consol} hint={consol ? undefined : "Used only when consolidated"} />
          </ControlGrid>
          <Slider label="Where does a company rank by market cap?" value={rank} onChange={setRank} min={1} max={700} step={1} format={(v) => `#${v}`} hint="Illustrative cut-offs: top 100 large, next 300 mid, rest small (no official line in the workbook)" />
        </div>
      }
    >
      <div className="grid gap-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <EvCard name="Kaveri Foods (₹ crore)" mcap={mcap} pref={prefA} debt={debtA} nci={nci} subDebt={sub} cash={cashA} color={C.blue} />
          <EvCard name="Nilgiri Tea (₹ crore)" mcap={mcap} pref={0} debt={debtB} nci={0} subDebt={0} cash={cashB} color={C.orange} />
        </div>
        <Readouts cols={3}>
          <Readout label="Size bucket" value={bucket} color={bucketColor} sub={`Rank #${rank} by market cap`} />
          <Readout label="Kaveri net debt" value={fx(debtA + sub - cashA, 0)} sub="debt − cash" />
          <Readout label="Nilgiri net debt" value={fx(debtB - cashB, 0)} sub="debt − cash" />
        </Readouts>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3: multiples calculator                                      */
/* ------------------------------------------------------------------ */

type Basis = "hist" | "ttm" | "fwd";

export function MultiplesLab() {
  const [basis, setBasis] = useState<Basis>("ttm");
  const [price, setPrice] = useState(300);
  const [fy, setFy] = useState(40);
  const [q, setQ] = useState([12, 9, 11, 13]);
  const [fwd, setFwd] = useState(52);
  const [sales, setSales] = useState(400);
  const [nw, setNw] = useState(150);
  const [divPct, setDivPct] = useState(40);

  const shares = 5; // crore, face value ₹ 10
  const fv = 10;
  const ttm = q.reduce((a, b) => a + b, 0);
  const profit = basis === "hist" ? fy : basis === "ttm" ? ttm : fwd;
  const eps = profit / shares;
  const dps = (fv * divPct) / 100;
  const payout = (dps / eps) * 100;
  const mcap = price * shares;
  const pe = price / eps;
  const ps = mcap / sales;
  const bv = nw / shares;
  const pb = price / bv;

  const setQi = (i: number, v: number) => setQ((old) => old.map((x, k) => (k === i ? v : x)));
  const labels: Record<Basis, string> = { hist: "last financial year", ttm: "last four quarters (TTM)", fwd: "next year's forecast" };

  return (
    <Figure
      title="Build EPS, then every multiple"
      caption="Kaveri Foods has 5 crore shares of face value ₹ 10. Pick which earnings to use, build trailing earnings from the four latest quarters, and see how the same price gives three different P/E numbers."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Earnings basis"
            value={basis}
            onChange={setBasis}
            options={[
              { value: "hist", label: "Historical" },
              { value: "ttm", label: "Trailing (TTM)" },
              { value: "fwd", label: "Forward" },
            ]}
          />
          <ControlGrid cols={2}>
            <Slider label="Market price (₹)" value={price} onChange={setPrice} min={50} max={900} step={10} format={(v) => `₹ ${v}`} />
            <Slider label="Last year's net profit (₹ crore)" value={fy} onChange={setFy} min={10} max={100} step={1} format={(v) => `${v}`} />
            {q.map((v, i) => (
              <Slider key={i} label={`Latest 4 quarters: Q${i + 1} profit`} value={v} onChange={(x) => setQi(i, x)} min={0} max={30} step={1} format={(x) => `${x}`} />
            ))}
            <Slider label="Forecast profit, next year (₹ crore)" value={fwd} onChange={setFwd} min={10} max={120} step={1} format={(v) => `${v}`} />
            <Slider label="Net sales, annual (₹ crore)" value={sales} onChange={setSales} min={100} max={1200} step={10} format={(v) => `${v}`} />
            <Slider label="Net worth (₹ crore)" value={nw} onChange={setNw} min={50} max={600} step={10} format={(v) => `${v}`} />
            <Slider label="Dividend declared (% of face value)" value={divPct} onChange={setDivPct} min={0} max={200} step={10} format={(v) => `${v}%`} />
          </ControlGrid>
        </div>
      }
    >
      <div className="grid gap-3 p-4">
        <div className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-700 ring-1 ring-zinc-200">
          Using the <b>{labels[basis]}</b>: profit ₹ {fx(profit, 0)} crore ÷ 5 crore shares = EPS <b>{rs(eps)}</b>. Trailing profit = {q.join(" + ")} = ₹ {ttm} crore.
        </div>
        <Readouts cols={3}>
          <Readout label="EPS" value={rs(eps)} sub="=profit ÷ shares" />
          <Readout label="DPS" value={rs(dps)} sub={`${divPct}% of face value ₹ 10`} />
          <Readout label="Payout ratio" value={pc(payout, 1)} sub="DPS ÷ EPS" />
          <Readout label="P/E" value={`${fx(pe, 1)}x`} color={C.orange} sub={`price ÷ ${labels[basis]} EPS`} />
          <Readout label="P/S" value={`${fx(ps)}x`} color={C.blue} sub="market cap ÷ sales" />
          <Readout label="P/BV" value={`${fx(pb)}x`} color={C.green} sub={`book value ₹ ${fx(bv)} a share`} />
        </Readouts>
        <div className="grid grid-cols-3 gap-2 text-center text-[12px]">
          {(["hist", "ttm", "fwd"] as Basis[]).map((b) => {
            const p = b === "hist" ? fy : b === "ttm" ? ttm : fwd;
            return (
              <div key={b} className={`rounded-lg border px-2 py-1.5 ${b === basis ? "border-indigo-400 bg-indigo-50" : "border-zinc-200 bg-white"}`}>
                <div className="text-zinc-500">{b === "hist" ? "Historical P/E" : b === "ttm" ? "Trailing P/E" : "Forward P/E"}</div>
                <div className="font-mono text-sm font-semibold text-zinc-900">{fx(price / (p / shares), 1)}x</div>
              </div>
            );
          })}
        </div>
        <div className="text-[12px] text-zinc-500">
          In Excel: =C2/(SUM(B2:B5)/D2) for price ÷ (sum of four quarterly profits ÷ shares); P/BV is =C2/(NetWorth/Shares).
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 3b: DVR box                                                  */
/* ------------------------------------------------------------------ */

export function DvrBox() {
  const [price, setPrice] = useState(500);
  const [disc, setDisc] = useState(25);
  const [votes, setVotes] = useState(0.1);
  const [dvrPct, setDvrPct] = useState(15);

  const dvrPrice = price * (1 - disc / 100);
  const ordCap = 100 - dvrPct;
  const dvrVotes = dvrPct * votes;
  const voteShare = (dvrVotes / (ordCap + dvrVotes)) * 100;
  const okVote = voteShare <= 74;

  return (
    <Figure
      title="A DVR share against an ordinary share"
      caption="A DVR keeps the same claim on dividends and profits but carries fewer than one vote, so it trades at a discount. The rule to check: shares with differential rights may not hold more than 74% of the company's total voting power."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Ordinary share price (₹)" value={price} onChange={setPrice} min={100} max={1000} step={10} format={(v) => `₹ ${v}`} />
          <Slider label="DVR discount to ordinary" value={disc} onChange={setDisc} min={0} max={50} step={1} format={(v) => `${v}%`} />
          <Slider label="Votes per DVR share" value={votes} onChange={setVotes} min={0.1} max={0.9} step={0.1} format={(v) => `${fx(v, 1)}`} hint="Differs from company to company" />
          <Slider label="DVRs as % of total paid-up capital" value={dvrPct} onChange={setDvrPct} min={5} max={95} step={1} format={(v) => `${v}%`} hint="Push this high to test the 74% cap" />
        </ControlGrid>
      }
    >
      <div className="grid gap-3 p-4">
        <Readouts cols={3}>
          <Readout label="DVR price" value={rs(dvrPrice)} sub={`${rs(price - dvrPrice)} below ordinary`} />
          <Readout label="Capital held by DVR holders" value={`${dvrPct}%`} />
          <Readout label="Votes held by DVR holders" value={pc(voteShare, 1)} color={okVote ? C.violet : C.red} sub="Less voice than their share of capital" />
        </Readouts>
        <div className={`rounded-xl px-3 py-2 text-sm ring-1 ${okVote ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-rose-50 text-rose-900 ring-rose-200"}`}>
          {okVote ? "Within the cap" : "Over the cap"}: shares with differential rights would hold {pc(voteShare, 1)} of total voting power, and the limit is 74%.
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4: bond lab                                                  */
/* ------------------------------------------------------------------ */

export function BondLab() {
  const [face, setFace] = useState(1000);
  const [coupon, setCoupon] = useState(8);
  const [n, setN] = useState(10);
  const [mode, setMode] = useState<"y" | "p">("y");
  const [ytmIn, setYtmIn] = useState(8);
  const [pricePct, setPricePct] = useState(95);
  const [shock, setShock] = useState(1);

  const c = coupon / 100;
  const y = mode === "y" ? ytmIn / 100 : solveYtm(face, c, n, (pricePct / 100) * face);
  const price = mode === "y" ? bondPrice(face, c, y, n) : (pricePct / 100) * face;
  const cy = ((face * c) / price) * 100;
  const d = durations(face, c, y, n);
  const yNew = y + shock / 100;
  const pNew = bondPrice(face, c, yNew, n);
  const trueChg = (pNew / price - 1) * 100;
  const approx = -d.mod * shock;
  const state = price > face + 0.005 ? "Premium (above face value)" : price < face - 0.005 ? "Discount (below face value)" : "At par";

  const yHi = Math.round(bondPrice(face, c, 0.005, n) * 1.03);
  const yLo = Math.round(bondPrice(face, c, 0.16, n) * 0.95);
  const yPct = y * 100;

  return (
    <Figure
      title="Bond lab: price, yield and duration"
      caption="Set a yield and read the price, or set a price and read the yield. The curve bends, so the straight duration line is only right for small moves: shock the yield and compare the true repriced bond with −modified duration × Δy."
      layout="side"
      controls={
        <div className="space-y-3">
          <Segmented
            label="Face value"
            size="sm"
            value={face}
            onChange={setFace}
            options={[
              { value: 100, label: "₹ 100" },
              { value: 1000, label: "₹ 1,000" },
            ]}
          />
          <Segmented
            label="You set the"
            size="sm"
            value={mode}
            onChange={setMode}
            options={[
              { value: "y", label: "Yield (see price)" },
              { value: "p", label: "Price (solve YTM)" },
            ]}
          />
          <ControlGrid cols={1}>
            <Slider label="Coupon rate" value={coupon} onChange={setCoupon} min={0} max={15} step={0.25} format={(v) => `${fx(v)}%`} />
            <Slider label="Years to maturity" value={n} onChange={setN} min={1} max={30} step={1} format={(v) => `${v}`} />
            {mode === "y" ? (
              <Slider label="Market yield (YTM)" value={ytmIn} onChange={setYtmIn} min={1} max={15} step={0.05} format={(v) => `${fx(v)}%`} />
            ) : (
              <Slider label="Price (% of face value)" value={pricePct} onChange={setPricePct} min={60} max={140} step={0.5} format={(v) => `${fx(v, 1)}%`} />
            )}
            <Slider label="Shock the yield by" value={shock} onChange={setShock} min={-3} max={3} step={0.25} format={(v) => `${v > 0 ? "+" : ""}${fx(v)} pts`} />
          </ControlGrid>
        </div>
      }
    >
      <div className="min-w-0 space-y-3 p-3">
        <Plot x={[0, 16]} y={[yLo, yHi]} ariaLabel="Bond price against market yield, a convex curve" xLabel="Market yield (%)" yLabel="Price (₹)" axes="frame" grid>
          {(s) => (
            <>
              <FnPath s={s} f={(x) => bondPrice(face, c, x / 100, n)} from={0.2} color={C.blue} />
              <FnPath s={s} f={(x) => price * (1 - d.mod * ((x - yPct) / 100))} dash="5 4" color={C.orange} width={1.75} />
              <HLine s={s} y={face} color={C.faint} dash="2 4" />
              <Dot s={s} x={yPct} y={price} color={C.blue} r={6} title={`Now: yield ${fx(yPct)}%, price ${fx(price)}`} />
              <Dot s={s} x={yPct + shock} y={pNew} color={C.red} r={5} title={`After shock: price ${fx(pNew)}`} />
              <Label s={s} x={s.xDomain[1]} y={face} dy={(yHi - face) / (yHi - yLo) < 0.1 ? 14 : -6} anchor="end" color={C.muted} size={11}>
                face value
              </Label>
            </>
          )}
        </Plot>
        <Legend
          items={[
            { label: "True price at each yield", color: C.blue },
            { label: "Duration straight line", color: C.orange, dash: true },
            { label: "Today", color: C.blue, shape: "dot" },
            { label: "After the shock", color: C.red, shape: "dot" },
          ]}
        />
        <Readouts cols={3}>
          <Readout label="Price" value={rs(price)} sub={state} />
          <Readout label="YTM" value={pc(y * 100)} color={C.blue} sub="the IRR of the cash flows" />
          <Readout label="Current yield" value={pc(cy)} sub="annual coupon ÷ price" />
          <Readout label="Macaulay duration" value={`${fx(d.mac)} yrs`} sub="weighted average time" />
          <Readout label="Modified duration" value={fx(d.mod)} color={C.orange} sub="Macaulay ÷ (1 + y)" />
          <Readout label="Price after shock" value={rs(pNew)} color={C.red} />
        </Readouts>
        <div className="rounded-xl bg-zinc-50 p-3 text-sm leading-relaxed text-zinc-700 ring-1 ring-zinc-200">
          A {shock >= 0 ? "rise" : "fall"} of {fx(Math.abs(shock))} points: duration says <b>{approx >= 0 ? "+" : ""}{fx(approx)}%</b>; the true reprice says <b>{trueChg >= 0 ? "+" : ""}{fx(trueChg)}%</b>. Gap {fx(trueChg - approx)} points: that is the curve bending (convexity).
        </div>
        <div className="text-[12px] text-zinc-500">
          This lab pays one coupon a year. In Excel: price =PV(y, n, −coupon, −face); YTM =RATE(n, coupon, −price, face); Macaulay =DURATION(settlement, maturity, rate, yld, 1); modified =MDURATION(…).
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4b: holding period return and realised yield                 */
/* ------------------------------------------------------------------ */

export function ReturnLab() {
  const [coupon, setCoupon] = useState(9);
  const [buy, setBuy] = useState(1000);
  const [h, setH] = useState(4);
  const [rr, setRr] = useState(6);
  const [follow, setFollow] = useState(false);
  const [saleY, setSaleY] = useState(8);

  const face = 1000;
  const N = 10;
  const c = coupon / 100;
  const ytm = solveYtm(face, c, N, buy);
  const rrEff = follow ? ytm : rr / 100;
  const cpn = face * c;
  let fvC = 0;
  for (let t = 1; t <= h; t++) fvC += cpn * Math.pow(1 + rrEff, h - t);
  const saleP = bondPrice(face, c, saleY / 100, N - h);
  const received = cpn * h;
  const reinv = fvC - received;
  const gain = saleP - buy;
  const hpr = ((fvC + saleP - buy) / buy) * 100;
  const ry = (Math.pow((fvC + saleP) / buy, 1 / h) - 1) * 100;
  const matches = h === N && follow;

  return (
    <Figure
      title="Holding period return and realised yield"
      caption="You buy a 10-year ₹ 1,000 bond and sell it after h years. HPR is the crude total return. Realised yield turns it into a per-year figure. Turn on 'reinvest at YTM' and hold to maturity: realised yield then equals YTM, which is exactly what YTM assumes."
      controls={
        <ControlGrid cols={2}>
          <Slider label="Coupon rate" value={coupon} onChange={setCoupon} min={4} max={12} step={0.5} format={(v) => `${fx(v, 1)}%`} />
          <Slider label="Price you pay (₹)" value={buy} onChange={setBuy} min={850} max={1150} step={5} format={(v) => `₹ ${v}`} />
          <Slider label="Years you hold" value={h} onChange={setH} min={1} max={10} step={1} format={(v) => `${v}`} />
          <Slider label="Yield when you sell" value={saleY} onChange={setSaleY} min={3} max={14} step={0.25} format={(v) => `${fx(v)}%`} hint={h === N ? "Not used: held to maturity" : undefined} disabled={h === N} />
          <Slider label="Reinvestment rate for coupons" value={rr} onChange={setRr} min={0} max={14} step={0.25} format={(v) => `${fx(v)}%`} disabled={follow} />
          <div className="flex items-end">
            <Toggle label="Reinvest coupons at the YTM" checked={follow} onChange={setFollow} />
          </div>
        </ControlGrid>
      }
    >
      <div className="grid gap-3 p-4">
        <Readouts cols={3}>
          <Readout label="Coupons received" value={rs(received)} sub={`${h} × ${rs(cpn)}`} />
          <Readout label="Reinvestment income" value={rs(reinv)} sub={`at ${pc(rrEff * 100)}`} />
          <Readout label="Price gain or loss" value={rs(gain)} sub={`sell ${rs(saleP)} − buy ${rs(buy)}`} color={gain >= 0 ? C.green : C.red} />
          <Readout label="Holding period return" value={pc(hpr)} color={C.orange} sub="total gain ÷ cost, not per year" />
          <Readout label="Realised yield" value={pc(ry)} color={C.blue} sub="per year, compounded" />
          <Readout label="YTM at your price" value={pc(ytm * 100)} sub={matches ? "Equal to realised yield" : "Only if held to maturity"} />
        </Readouts>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setH(10);
              setFollow(true);
            }}
          >
            Hold to maturity, reinvest at YTM
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setH(3);
              setFollow(false);
              setRr(4);
              setSaleY(11);
            }}
          >
            Sell early after rates rise
          </Button>
        </div>
        <div className="text-[12px] text-zinc-500">
          Coupons arrive at each year-end and earn the reinvestment rate for the years that remain. In Excel: realised yield =(FV/Price)^(1/h)−1 with FV =FV(rr, h, −coupon) + sale price.
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 5: bond types gallery                                        */
/* ------------------------------------------------------------------ */

type Kind = "zero" | "float" | "conv" | "ppn" | "infl" | "fcy" | "perp";
const KINDS: { value: Kind; label: string }[] = [
  { value: "zero", label: "Zero-coupon" },
  { value: "float", label: "Floating-rate" },
  { value: "conv", label: "Convertible" },
  { value: "ppn", label: "Principal-protected" },
  { value: "infl", label: "Inflation-protected" },
  { value: "fcy", label: "Foreign currency / masala" },
  { value: "perp", label: "Perpetual (AT1)" },
];

function ZeroPanel() {
  const [y, setY] = useState(8);
  const [n, setN] = useState(5);
  const price = 100 / Math.pow(1 + y / 100, n);
  const cpnBond = durations(100, y / 100, y / 100, n);
  return (
    <div className="space-y-3">
      <ControlGrid cols={2}>
        <Slider label="Yield you demand" value={y} onChange={setY} min={4} max={14} step={0.25} format={(v) => `${fx(v)}%`} />
        <Slider label="Years to maturity" value={n} onChange={setN} min={1} max={20} step={1} format={(v) => `${v}`} />
      </ControlGrid>
      <Readouts cols={3}>
        <Readout label="Issue price (face ₹ 100)" value={rs(price)} sub={`${fx(100 / price, 3)}x in ${n} years`} />
        <Readout label="Discount" value={rs(100 - price)} sub="your whole return, paid at maturity" />
        <Readout label="Macaulay duration" value={`${n} yrs`} sub={`a ${fx(y)}% coupon bond: ${fx(cpnBond.mac)} yrs`} color={C.orange} />
      </Readouts>
      <p className="text-sm text-zinc-600">Price = face ÷ (1 + y)ⁿ. With no coupons, the only cash flow is at the end, so duration equals maturity, the highest for that maturity. In Excel: =100/(1+y)^n.</p>
    </div>
  );
}

function FloatPanel() {
  const [bench, setBench] = useState(7);
  const [kind, setKind] = useState<"plain" | "capfloor" | "inverse">("plain");
  const spread = 1;
  const base = bench + spread;
  const cpn = kind === "plain" ? base : kind === "capfloor" ? Math.min(9, Math.max(5, base)) : Math.max(0, 15 - bench);
  return (
    <div className="space-y-3">
      <Segmented
        value={kind}
        onChange={setKind}
        size="sm"
        options={[
          { value: "plain", label: "Floater: benchmark + 1%" },
          { value: "capfloor", label: "With floor 5% and cap 9%" },
          { value: "inverse", label: "Inverse floater: 15% − benchmark" },
        ]}
      />
      <Slider label="Benchmark rate at the reset date" value={bench} onChange={setBench} min={2} max={12} step={0.25} format={(v) => `${fx(v)}%`} />
      <Readouts cols={3}>
        <Readout label="Next coupon rate" value={pc(cpn)} color={C.blue} />
        <Readout label="Paid per ₹ 1,000 face" value={rs((cpn / 100) * 1000)} sub="a year" />
        <Readout label="Every 6 months" value={rs((cpn / 200) * 1000)} sub="typical reset gap" />
      </Readouts>
      <p className="text-sm text-zinc-600">A floater re-prices its coupon to the market, so its price stays near face value: low price (interest rate) risk and a good fit when rates are rising. An inverse floater does the opposite, so it gains when rates fall.</p>
    </div>
  );
}

function ConvPanel() {
  const [sp, setSp] = useState(90);
  const [yS, setYS] = useState(9);
  const ratio = 10;
  const floor = bondPrice(1000, 0.06, yS / 100, 3);
  const convVal = ratio * sp;
  const value = Math.max(floor, convVal);
  const existing = 10_00_000;
  const issued = 10_000;
  const newSh = issued * ratio;
  const stake = (existing / (existing + newSh)) * 100;
  return (
    <div className="space-y-3">
      <ControlGrid cols={2}>
        <Slider label="Share price today (₹)" value={sp} onChange={setSp} min={20} max={250} step={5} format={(v) => `₹ ${v}`} />
        <Slider label="Yield on a plain 3-year bond" value={yS} onChange={setYS} min={5} max={14} step={0.25} format={(v) => `${fx(v)}%`} />
      </ControlGrid>
      <Readouts cols={3}>
        <Readout label="Bond floor" value={rs(floor)} sub="6% coupon, 3 years, as a plain bond" color={C.blue} />
        <Readout label="Conversion value" value={rs(convVal)} sub={`${ratio} shares × ₹ ${sp}`} color={C.orange} />
        <Readout label="Worth at least" value={rs(value)} sub={convVal > floor ? "Converting looks better" : "Hold it as a bond"} />
      </Readouts>
      <p className="text-sm text-zinc-600">
        The ₹ 1,000 debenture pays a low 6% because you also hold the option to take {ratio} shares. If all {fx(issued, 0)} debentures convert, {fx(newSh, 0)} new shares join the existing {fx(existing, 0)}: existing holders fall to {pc(stake, 1)} of the company and EPS is spread over more shares (dilution), while the debt leaves the balance sheet.
      </p>
    </div>
  );
}

function PpnPanel() {
  const [n, setN] = useState(5);
  const [r, setR] = useState(7);
  const [ret, setRet] = useState(40);
  const [dflt, setDflt] = useState(false);
  const debtPart = 100 / Math.pow(1 + r / 100, n);
  const upside = 100 - debtPart;
  const payoff = dflt ? 0.4 * 100 : 100 + upside * (1 + ret / 100);
  return (
    <div className="space-y-3">
      <ControlGrid cols={2}>
        <Slider label="Years" value={n} onChange={setN} min={2} max={8} step={1} format={(v) => `${v}`} />
        <Slider label="Yield on the debt leg" value={r} onChange={setR} min={4} max={10} step={0.25} format={(v) => `${fx(v)}%`} />
        <Slider label="Return on the growth leg over the term" value={ret} onChange={setRet} min={-100} max={150} step={5} format={(v) => `${v}%`} />
        <div className="flex items-end">
          <Toggle label="Issuer defaults (assume 40% recovered)" checked={dflt} onChange={setDflt} />
        </div>
      </ControlGrid>
      <Readouts cols={3}>
        <Readout label="Into a debt leg" value={rs(debtPart)} sub={`grows to ₹ 100.00 in ${n} years`} color={C.blue} />
        <Readout label="Into the growth leg" value={rs(upside)} sub="equity, derivatives, commodities" color={C.orange} />
        <Readout label="Value at maturity per ₹ 100" value={rs(payoff)} color={dflt ? C.red : C.green} sub={dflt ? "Protection depends on the issuer" : "Never below ₹ 100.00"} />
      </Readouts>
      <p className="text-sm text-zinc-600">The debt leg is sized so it matures to your principal; only the rest is exposed to the growth leg. Protection holds only to maturity, and it is a promise of the issuer, so credit risk remains. Fees are ignored here.</p>
    </div>
  );
}

function InflPanel() {
  const [idx, setIdx] = useState(125);
  const idx0 = 100;
  const ratio = idx / idx0;
  const adj = 1000 * ratio;
  const cpn = adj * 0.02;
  const redeem = Math.max(1000, adj);
  return (
    <div className="space-y-3">
      <Slider label="Reference index (WPI) now; it was 100 at issue" value={idx} onChange={setIdx} min={90} max={180} step={1} format={(v) => `${v}`} />
      <Readouts cols={3}>
        <Readout label="Index ratio" value={fx(ratio, 3)} sub="index now ÷ index at issue" />
        <Readout label="Inflation-adjusted principal" value={rs(adj)} sub="face ₹ 1,000 × ratio" color={C.blue} />
        <Readout label="Coupon this period" value={rs(cpn)} sub="2% real rate × adjusted principal" />
      </Readouts>
      <Readout label="Redeemed at maturity" value={rs(redeem)} color={C.green} sub={adj >= 1000 ? "Adjusted principal is higher" : "Face value is the floor if prices fall"} />
      <p className="text-sm text-zinc-600">Both the principal and the interest follow the index, so the real return is kept. The index in India&apos;s inflation-indexed government bonds is the Wholesale Price Index. The retail cumulative bond of 2013 used CPI and promised a 1.5% fixed floor.</p>
    </div>
  );
}

function FcyPanel() {
  const [who, setWho] = useState<"issuer" | "investor">("issuer");
  const [fxEnd, setFxEnd] = useState(88);
  const fxStart = 80;
  const yrs = 3;
  const usdMn = 1; // ₹ crore = USD mn × rate / 10
  const borrowCr = (usdMn * fxStart) / 10;
  const usdPaid = usdMn * (1 + 0.05 * yrs);
  const repayCr = (usdPaid * fxEnd) / 10;
  const inrPlainCr = borrowCr * (1 + 0.09 * yrs);
  const inrBond = borrowCr * (1 + 0.09 * yrs);
  const usdBack = (inrBond * 10) / fxEnd;
  const breakEven = (inrPlainCr * 10) / usdPaid;
  return (
    <div className="space-y-3">
      <Segmented
        value={who}
        onChange={setWho}
        size="sm"
        options={[
          { value: "issuer", label: "USD bond: issuer's view" },
          { value: "investor", label: "Masala (INR) bond: investor's view" },
        ]}
      />
      <Slider label="₹ per US dollar when the bond is repaid (₹ 80 at issue)" value={fxEnd} onChange={setFxEnd} min={70} max={100} step={1} format={(v) => `₹ ${v}`} />
      {who === "issuer" ? (
        <>
          <Readouts cols={3}>
            <Readout label="Borrowed" value={`₹ ${fx(borrowCr)} cr`} sub="USD 1 million at ₹ 80" />
            <Readout label="Repays (3 yrs, 5% USD coupon)" value={`₹ ${fx(repayCr)} cr`} sub="all paid at the final rate" color={C.red} />
            <Readout label="A 9% rupee bond would cost" value={`₹ ${fx(inrPlainCr)} cr`} sub={repayCr < inrPlainCr ? "The dollar bond was cheaper" : "The dollar bond was dearer"} color={C.blue} />
          </Readouts>
          <p className="text-sm text-zinc-600">The lower dollar coupon only pays off while the rupee holds up: break-even is about ₹ {fx(breakEven, 1)} per dollar in this simplified set-up. If the dollar rises past that, the issuer needs more rupees to repay. Hedging removes the risk but also eats the interest saving.</p>
        </>
      ) : (
        <>
          <Readouts cols={3}>
            <Readout label="Investor paid" value="USD 1.00 mn" sub="₹ 8.00 cr at ₹ 80" />
            <Readout label="Gets back (3 yrs, 9% in INR)" value={`₹ ${fx(inrBond)} cr`} sub="fixed in rupees" />
            <Readout label="In dollars" value={`USD ${fx(usdBack, 3)} mn`} color={usdBack >= 1 ? C.green : C.red} sub={usdBack >= 1 ? "Rupee gain, or weak fall" : "Weaker rupee ate the interest"} />
          </Readouts>
          <p className="text-sm text-zinc-600">A bond issued outside India but priced in rupees is a masala bond, a kind of external (Euro) bond: its currency differs from the country where it is sold. The issuer owes rupees, so the currency risk moves to the investor.</p>
        </>
      )}
    </div>
  );
}

function PerpPanel() {
  const [cp, setCp] = useState(9);
  const [yy, setYy] = useState(9);
  const [profits, setProfits] = useState([true, true, false, true, true]);
  const paid = profits.filter(Boolean).length;
  const cpnAmt = (cp / 100) * 1000;
  return (
    <div className="space-y-3">
      <ControlGrid cols={2}>
        <Slider label="Coupon rate" value={cp} onChange={setCp} min={5} max={12} step={0.25} format={(v) => `${fx(v)}%`} />
        <Slider label="Market yield" value={yy} onChange={setYy} min={5} max={14} step={0.25} format={(v) => `${fx(v)}%`} />
      </ControlGrid>
      <div className="flex flex-wrap gap-3 text-sm">
        {profits.map((p, i) => (
          <Toggle key={i} label={`Year ${i + 1}: distributable profit`} checked={p} onChange={(v) => setProfits((old) => old.map((x, k) => (k === i ? v : x)))} />
        ))}
      </div>
      <Readouts cols={3}>
        <Readout label="Price of a ₹ 1,000 perpetual" value={rs((cpnAmt / (yy / 100)))} sub="coupon ÷ yield, no maturity" color={C.blue} />
        <Readout label="Coupons paid in 5 years" value={rs(cpnAmt * paid)} sub={`${paid} of 5 years`} />
        <Readout label="Skipped and gone for good" value={rs(cpnAmt * (5 - paid))} sub="non-cumulative: never made up" color={C.red} />
      </Readouts>
      <p className="text-sm text-zinc-600">A perpetual has no maturity, so the issuer need not redeem it (it may hold a call option). Bank AT1 bonds are perpetual, rank below deposits and all other bonds, can pay coupon only out of distributable profits, never make up a missed coupon, and can be converted to equity on a pre-set trigger.</p>
    </div>
  );
}

export function BondTypes() {
  const [kind, setKind] = useState<Kind>("zero");
  return (
    <Figure title="Bond types gallery: change one feature of the loan" caption="A loan is defined by principal, maturity and coupon. Each type below bends one of them. Pick a card, then move its sliders." layout="stack">
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              onClick={() => setKind(k.value)}
              className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${kind === k.value ? "border-indigo-500 bg-indigo-600 text-white" : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"}`}
            >
              {k.label}
            </button>
          ))}
        </div>
        {kind === "zero" && <ZeroPanel />}
        {kind === "float" && <FloatPanel />}
        {kind === "conv" && <ConvPanel />}
        {kind === "ppn" && <PpnPanel />}
        {kind === "infl" && <InflPanel />}
        {kind === "fcy" && <FcyPanel />}
        {kind === "perp" && <PerpPanel />}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 6: commodity terms                                           */
/* ------------------------------------------------------------------ */

export function CarryCurve() {
  const [spot, setSpot] = useState(60000);
  const [store, setStore] = useState(1);
  const [fin, setFin] = useState(7);
  const [m, setM] = useState(3);
  const [prem, setPrem] = useState(1.5);

  const carry = store + fin;
  const fair = spot * (1 + (carry / 100) * (m / 12));
  const quoted = spot * (1 + prem / 100);
  const basis = spot - quoted;
  const state = quoted > spot + 0.5 ? "Contango" : quoted < spot - 0.5 ? "Backwardation" : "Flat";
  const richCheap = quoted > fair + 0.5 ? "Quoted above fair value" : quoted < fair - 0.5 ? "Quoted below fair value" : "At fair value";

  return (
    <Figure
      title="Spot, futures and the cost of carry"
      caption="The fair futures price is spot plus the cost of holding the commodity until delivery. Slide the market's quoted futures price up and down to flip between contango and backwardation, and watch the basis shrink to zero as expiry nears."
      layout="side"
      controls={
        <ControlGrid cols={1}>
          <Slider label="Spot price (₹ per 10 g, fictional)" value={spot} onChange={setSpot} min={40000} max={80000} step={1000} format={(v) => `₹ ${fx(v, 0)}`} />
          <Slider label="Storage and insurance (% a year)" value={store} onChange={setStore} min={0} max={4} step={0.25} format={(v) => `${fx(v)}%`} />
          <Slider label="Financing cost (% a year)" value={fin} onChange={setFin} min={0} max={12} step={0.25} format={(v) => `${fx(v)}%`} />
          <Slider label="Months to expiry" value={m} onChange={setM} min={1} max={12} step={1} format={(v) => `${v}`} />
          <Slider label="Quoted futures vs spot" value={prem} onChange={setPrem} min={-4} max={8} step={0.1} format={(v) => `${v > 0 ? "+" : ""}${fx(v, 1)}%`} />
        </ControlGrid>
      }
    >
      <div className="min-w-0 space-y-3 p-3">
        <Plot x={[0, 12]} y={[Math.round(spot * 0.94), Math.round(spot * 1.12)]} ariaLabel="Fair futures price rising with months to expiry above a flat spot price" xLabel="Months to expiry" yLabel="Price (₹)" axes="frame" grid>
          {(s) => (
            <>
              <HLine s={s} y={spot} color={C.muted} dash="5 4" />
              <FnPath s={s} f={(x) => spot * (1 + (carry / 100) * (x / 12))} color={C.blue} />
              <Dot s={s} x={m} y={fair} color={C.blue} r={6} title={`Fair futures ${fx(fair, 0)}`} />
              <Dot s={s} x={m} y={quoted} color={C.orange} r={6} title={`Quoted futures ${fx(quoted, 0)}`} />
              <Label s={s} x={0.2} y={spot} dy={14} color={C.muted} size={11}>
                spot
              </Label>
            </>
          )}
        </Plot>
        <Legend
          items={[
            { label: "Fair futures (spot + carry)", color: C.blue },
            { label: "Spot (flat dashed line)", color: C.muted, dash: true },
            { label: "Quoted futures", color: C.orange, shape: "dot" },
          ]}
        />
        <Readouts cols={3}>
          <Readout label="Fair futures price" value={rs(fair, 0)} sub={`spot × (1 + ${fx(carry)}% × ${m}/12)`} color={C.blue} />
          <Readout label="Basis (spot − quoted)" value={`${basis >= 0 ? "" : "−"}₹ ${fx(Math.abs(basis), 0)}`} sub="this lesson's convention" />
          <Readout label="Market state" value={state} color={state === "Contango" ? C.green : state === "Backwardation" ? C.red : C.muted} sub={richCheap} />
        </Readouts>
        <div className="text-[12px] text-zinc-500">
          Cost of carry here is simple interest, as the chapter works it. At expiry the futures price meets the spot price, so the basis goes to zero. In Excel: =B2*(1+B3*B4/12).
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Exam drill                                                          */
/* ------------------------------------------------------------------ */

type Fact = { q: string; right: string; wrong: string[] };

const FACTS: Fact[] = [
  { q: "A company splits one ₹ 10 share into five shares. The new face value is", right: "₹ 2", wrong: ["₹ 10", "₹ 50", "₹ 5", "₹ 20"] },
  { q: "Dividend declared as a percentage is applied to the", right: "face value of the share", wrong: ["market price of the share", "book value of the share", "earnings per share", "issue premium paid"] },
  { q: "Book value per share is", right: "net worth divided by outstanding shares", wrong: ["market cap divided by net profit", "total assets divided by shares", "share capital divided by reserves", "net profit divided by outstanding shares"] },
  { q: "Market capitalisation is computed on", right: "the issued, subscribed and fully paid-up shares", wrong: ["the authorised share capital", "the face value of shares times 10", "the book value of equity", "only the shares held by promoters"] },
  { q: "The cost a new firm would bear today to set up the same plants and infrastructure as an existing company is its", right: "replacement value", wrong: ["intrinsic value", "book value", "face value", "market capitalisation"] },
  { q: "Intrinsic value of an equity share is best described as", right: "the discounted value of its expected future benefits", wrong: ["the price at which it last traded", "the nominal value printed on it", "its net worth per share", "the cost of rebuilding the company's assets"] },
  { q: "If intrinsic value is perceived to be higher than the market price, the share is said to be", right: "undervalued", wrong: ["overvalued", "fairly valued by definition", "at replacement value", "at book value"] },
  { q: "The workbook says there is no fixed size cut-off for large, mid and small caps. Large cap is commonly taken as roughly the", right: "top 50 to 100 stocks by market cap", wrong: ["top 5 stocks by market cap", "top 500 to 1,000 stocks by market cap", "stocks with price above ₹ 1,000", "stocks with face value of ₹ 10"] },
  { q: "Compared with large caps, small caps generally have", right: "less liquidity", wrong: ["more liquidity", "fixed returns", "higher face values", "no market risk"] },
  { q: "Market cap divided by GDP is used as", right: "an indicator of the size of a country's stock market", wrong: ["a measure of a company's leverage", "the dividend payout of the economy", "a bond yield benchmark", "the ratio of exports to imports"] },
  { q: "Enterprise value focuses on", right: "the capital gainfully employed in the business", wrong: ["only the equity shareholders' claim", "only the book value of fixed assets", "only the dividends paid last year", "the authorised capital of the firm"] },
  { q: "When fair market value of unlisted debt or preferred capital is not available, an analyst may use", right: "the balance sheet value as a proxy", wrong: ["zero", "the face value of equity shares", "the market cap", "the previous year's EPS"] },
  { q: "In an enterprise value calculation, cash and non-operating financial investments are", right: "deducted", wrong: ["added", "ignored", "multiplied by the P/E", "treated as preferred capital"] },
  { q: "On a consolidated basis, enterprise value also includes", right: "the value of non-controlling interest", wrong: ["authorised share capital", "the dividend per share", "only the parent's cash", "the face value of debt of suppliers"] },
  { q: "Trailing twelve months (TTM) earnings refer to", right: "the immediate previous 12 months ending in the current period", wrong: ["earnings projected for the next 12 months", "the earnings of the first year after listing", "earnings of the last financial year only", "earnings before interest and tax"] },
  { q: "Earnings built from revenue and cost projections are called", right: "forward earnings", wrong: ["historical earnings", "trailing earnings", "retained earnings", "book earnings"] },
  { q: "EPS is more precisely based on", right: "the weighted average number of shares outstanding", wrong: ["the authorised number of shares", "shares held by the promoters", "the face value of the share", "the number of shares at the year's start only"] },
  { q: "Dividend payout ratio equals", right: "DPS divided by EPS", wrong: ["EPS divided by DPS", "DPS divided by market price", "net profit divided by net worth", "EPS divided by book value"] },
  { q: "The same price divided by next year's higher EPS, compared with this year's EPS, gives a forward P/E that is", right: "lower than the current P/E", wrong: ["higher than the current P/E", "always equal to the current P/E", "equal to the P/S", "equal to P/BV"] },
  { q: "The P/S ratio is especially useful when", right: "companies are going through temporary losses", wrong: ["companies have very high profits", "a company has just split its shares", "analysing government bonds", "comparing dividend payouts"] },
  { q: "P/BV is a good measure for", right: "banks and financial institutions", wrong: ["companies with thin assets in the services sector", "start-ups with no balance sheet", "companies that have never issued equity", "commodity futures contracts"] },
  { q: "A share trading below its book value", right: "may be cheap, or the market may expect asset write-downs", wrong: ["is always undervalued", "is always overvalued", "must have negative earnings", "has a P/E below 1"] },
  { q: "A DVR share carries", right: "fewer than one vote per share", wrong: ["more than one vote per share", "no claim on dividends", "a fixed coupon", "a maturity date"] },
  { q: "Under the Companies Act, 2013 read with the Companies (Share Capital and Debentures) Rules, 2014, the voting power of shares with differential rights may not exceed", right: "74% of the total voting power", wrong: ["25% of the total voting power", "26% of the total voting power", "50% of the total voting power", "90% of the total voting power"] },
  { q: "Debt securities issued through a public issue must be", right: "listed on a stock exchange", wrong: ["held until maturity only", "traded only over the counter", "convertible to equity", "unsecured"] },
  { q: "Secured debt differs from unsecured debt in that it", right: "gives investors rights over the issuer's assets", wrong: ["has no principal repayment", "pays no coupon", "has no maturity", "carries voting rights"] },
  { q: "The coupon rate is expressed as a percentage of", right: "face value", wrong: ["market price", "yield to maturity", "book value", "the benchmark rate"] },
  { q: "Government securities in India pay coupon", right: "semi-annually", wrong: ["monthly", "only at maturity", "quarterly", "every two years"] },
  { q: "T-Bills issued by the Government of India have maturities of", right: "91, 182 and 364 days", wrong: ["1, 5 and 10 years", "30, 60 and 90 days", "2, 3 and 5 years", "15 to 30 years"] },
  { q: "Bond prices and market interest rates are", right: "inversely related", wrong: ["directly related", "unrelated", "equal on the coupon date", "related only for zero-coupon bonds"] },
  { q: "Holding period return", right: "does not consider compounding or annualisation", wrong: ["is always annualised", "equals YTM always", "ignores coupons", "ignores the sale price"] },
  { q: "The main drawback of current yield is that it", right: "ignores future cash flows such as the redemption value", wrong: ["needs the market price", "uses the coupon rate", "is shown as a percentage", "cannot be computed for a bond"] },
  { q: "YTM can be understood as", right: "the internal rate of return of the bond investment", wrong: ["the coupon rate", "the ratio of coupon to price", "the market cap over earnings", "the duration of the bond"] },
  { q: "YTM assumes that coupons are reinvested", right: "at the same rate (the YTM) for the whole tenor", wrong: ["at zero percent", "at the repo rate of each year", "at the coupon rate of a government bond", "in equity shares"] },
  { q: "Duration is usually", right: "less than the term to maturity of the bond", wrong: ["more than the term to maturity", "equal to the coupon rate", "negative for coupon bonds", "the same as the yield"] },
  { q: "Other things equal, a bond has a higher duration when its", right: "coupon is lower", wrong: ["coupon is higher", "maturity is shorter", "yield is higher", "face value is lower"] },
  { q: "Zero-coupon bonds are issued", right: "at a discount and redeemed at par", wrong: ["at par and redeemed at a discount", "at a premium and redeemed at par", "at par and pay coupon yearly", "with floating coupons"] },
  { q: "Treasury bills, commercial paper and certificates of deposit are examples of", right: "short-term zero-coupon instruments", wrong: ["perpetual bonds", "convertible debentures", "inflation-indexed bonds", "principal-protected notes"] },
  { q: "Floating-rate bonds carry lower price risk because", right: "their coupon resets with a benchmark", wrong: ["their principal is guaranteed", "they have no maturity", "they are issued at a discount", "they are convertible"] },
  { q: "The upper and lower limits on a floating coupon are called", right: "cap and floor", wrong: ["call and put", "par and premium", "face and redemption", "spot and basis"] },
  { q: "A convertible bond usually has a lower coupon than a plain bond because", right: "the investor also gets the chance of gains from the shares", wrong: ["it has no credit risk", "it is issued by the government", "its principal is indexed", "it has no maturity"] },
  { q: "Conversion of a debenture into shares", right: "dilutes EPS and existing shareholders' stake", wrong: ["raises the debt on the balance sheet", "increases the coupon", "has no effect on the share count", "cancels the equity share capital"] },
  { q: "In a principal-protected note, principal protection", right: "applies only if held to maturity and still carries issuer credit risk", wrong: ["removes all credit risk", "applies even if sold early", "is guaranteed by the RBI", "guarantees a fixed high return"] },
  { q: "For India's inflation-indexed government bonds, the inflation measure used is the", right: "Wholesale Price Index", wrong: ["Consumer Price Index", "Index of Industrial Production", "Sensex", "repo rate"] },
  { q: "At maturity, an inflation-indexed bond pays", right: "the higher of face value or inflation-adjusted principal", wrong: ["only the face value", "only the adjusted principal", "the lower of the two", "the face value minus inflation"] },
  { q: "A company issues US dollar bonds. The currency risk is borne by", right: "the issuer", wrong: ["the investor", "the Reserve Bank", "the exchange", "nobody"] },
  { q: "Masala bonds are", right: "rupee-denominated bonds issued outside India", wrong: ["dollar bonds issued in India", "rupee bonds issued in India", "bonds with a floating coupon", "bonds with no coupon"] },
  { q: "Currency risk on a masala bond is borne by", right: "the investor", wrong: ["the issuer", "SEBI", "the stock exchange", "no one"] },
  { q: "Which of these is true of AT1 perpetual bonds of banks?", right: "Coupon is non-cumulative and paid only from distributable profits", wrong: ["They have a fixed maturity of 10 years", "They rank above deposits", "Missed coupons must be paid later", "They can never convert to equity"] },
  { q: "The spot price is the price for", right: "immediate delivery of the commodity", wrong: ["delivery after a month", "cash settlement of futures only", "the quote on the last trading day", "the cost of carry"] },
  { q: "In the workbook, basis is defined as", right: "spot price minus futures price", wrong: ["futures price minus spot price", "spot price plus cost of carry", "futures price divided by spot", "futures price plus storage"] },
  { q: "A commodity market where futures trade above spot is in", right: "contango", wrong: ["backwardation", "par", "default", "convergence"] },
  { q: "A commodity market where futures trade below spot is in", right: "backwardation", wrong: ["contango", "par", "discount to carry", "convertibility"] },
  { q: "Per the workbook, contango (futures above spot) may reflect", right: "the cost of carrying the underlying asset", wrong: ["a default by sellers on delivery", "a shortage of the commodity today", "zero storage and financing cost", "a ban on futures trading"] },
  { q: "Per the workbook, backwardation (futures below spot) may occur when", right: "near-term demand is strong or the commodity is in limited supply", wrong: ["storage and financing costs are very high", "the commodity is in heavy surplus today", "the futures contract has no expiry", "interest rates rise sharply"] },
  { q: "A Foreign Currency Convertible Bond (FCCB) is", right: "a foreign currency bond that the holder may convert into the issuer's equity shares", wrong: ["a rupee bond issued outside India", "a bond whose coupon resets to a benchmark", "a bond with no maturity date", "a government bond indexed to inflation"] },
  { q: "Cost of carry includes", right: "storage, insurance, transport and financing cost", wrong: ["only the dividend on shares", "only the brokerage on the futures", "the coupon on the bond", "the exchange's listing fee"] },
  { q: "Commodity futures that run to expiry are generally settled by", right: "delivery of the commodity", wrong: ["demat transfer only", "issue of new shares", "payment of coupon", "conversion to bonds"] },
];

function qFact(rng: Rng): DrillQuestion {
  const f = pick(rng, FACTS);
  const ch = choices(rng, f.right, f.wrong);
  return { prompt: f.q, options: ch.options, answer: ch.answer, solution: `${f.right}.` };
}

function qBook(rng: Rng): DrillQuestion {
  const n = ri(rng, 2, 9);
  const b = ri(rng, 12, 60);
  const res = n * (b - 10);
  const ch = choices(rng, b, [b - 10, 10, b + 10, b * 2]);
  return {
    prompt: `A company has ${n} lakh shares of face value ₹ 10 and reserves of ₹ ${res} lakh. What is its book value per share?`,
    options: ch.options.map((v) => rs(v)),
    answer: ch.answer,
    solution: `Share capital = ${n} lakh × ₹ 10 = ₹ ${n * 10} lakh. Net worth = ${n * 10} + ${res} = ₹ ${n * b} lakh. Book value per share = ${n * b} ÷ ${n} = ₹ ${b}.`,
    shortcut: "Book value per share = (capital + reserves) ÷ shares. Reserves alone ÷ shares misses the ₹ 10 of capital.",
  };
}

function qMcap(rng: Rng): DrillQuestion {
  const k = ri(rng, 2, 9);
  const m = ri(rng, 5, 60);
  const p = m * 10;
  const mc = k * m;
  const ch = choices(rng, mc, [mc * 10, mc / 10, k * 10 * 10, mc * 100]);
  return {
    prompt: `A company has ${k * 10} lakh shares outstanding, trading at ₹ ${p}. What is its market capitalisation, in ₹ crore?`,
    options: ch.options.map((v) => `₹ ${fx(v, v % 1 === 0 ? 0 : 2)} crore`),
    answer: ch.answer,
    solution: `${k * 10} lakh × ₹ ${p} = ₹ ${fx(k * 10 * p, 0)} lakh. Divide by 100 to get crore: ₹ ${mc} crore.`,
    shortcut: "100 lakh = 1 crore. Price × shares in lakh, then ÷ 100.",
  };
}

function qEv(rng: Rng): DrillQuestion {
  const mcap = ri(rng, 10, 90) * 10;
  const pref = ri(rng, 1, 5) * 10;
  const debt = ri(rng, 1, 30) * 10;
  const cash = ri(rng, 1, 12) * 10;
  const inv = ri(rng, 1, 3) * 10;
  const ev = mcap + pref + debt - cash - inv;
  const ch = choices(rng, ev, [mcap + pref + debt + cash + inv, mcap + pref + debt - cash, mcap + debt - cash - inv, mcap - pref - debt + cash]);
  return {
    prompt: `Standalone data (₹ crore): market cap ${mcap}, preferred capital ${pref}, debt ${debt}, cash ${cash}, non-operating investments ${inv}. What is the enterprise value?`,
    options: ch.options.map((v) => `₹ ${fx(v, 0)} crore`),
    answer: ch.answer,
    solution: `EV = ${mcap} + ${pref} + ${debt} − ${cash} − ${inv} = ₹ ${ev} crore.`,
    shortcut: "Add every claim on the business (equity, preferred, debt); subtract cash and non-operating investments.",
  };
}

function qTtm(rng: Rng): DrillQuestion {
  const s = pick(rng, [2, 4, 5]);
  const e = ri(rng, 8, 40);
  const total = e * s;
  const q1 = ri(rng, 1, Math.floor(total / 4));
  const q2 = ri(rng, 1, Math.floor(total / 4));
  const q3 = ri(rng, 1, Math.floor(total / 4));
  const q4 = total - q1 - q2 - q3;
  const ch = choices(rng, e, [(4 * q4) / s, total / (4 * s), total / (s + 1), (q1 * 4) / s]);
  return {
    prompt: `Net profit in the latest four quarters (₹ crore) was ${q1}, ${q2}, ${q3} and ${q4}. The company has ${s} crore shares. What is its trailing (TTM) EPS?`,
    options: ch.options.map((v) => rs(v)),
    answer: ch.answer,
    solution: `TTM profit = ${q1} + ${q2} + ${q3} + ${q4} = ₹ ${total} crore. EPS = ${total} ÷ ${s} = ₹ ${e}.`,
    shortcut: "Add four quarters, then divide by shares. Do not annualise just the last quarter.",
  };
}

function qRatio(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 3);
  if (t === 0) {
    const eps = ri(rng, 5, 40);
    const pe = ri(rng, 8, 30);
    const price = eps * pe;
    const ch = choices(rng, pe, [pe + 2, pe - 2, price - eps, eps]);
    return {
      prompt: `A share trades at ₹ ${price} and its EPS is ₹ ${eps}. What is its P/E?`,
      options: ch.options.map((v) => `${fx(v, 0)}x`),
      answer: ch.answer,
      solution: `P/E = ${price} ÷ ${eps} = ${pe}x.`,
    };
  }
  if (t === 1) {
    const k = ri(rng, 2, 10);
    const e0 = 4 * k;
    const e1 = 5 * k;
    const pf = ri(rng, 8, 24);
    const price = e1 * pf;
    const cur = (price / e0);
    const ch = choices(rng, pf, [cur, pf + 3, pf - 3, price - e1]);
    return {
      prompt: `A share trades at ₹ ${price}. EPS is ₹ ${e0} this year and is expected to be ₹ ${e1} next year. What is the forward P/E?`,
      options: ch.options.map((v) => `${fx(v, v % 1 === 0 ? 0 : 2)}x`),
      answer: ch.answer,
      solution: `Forward P/E uses next year's EPS: ${price} ÷ ${e1} = ${pf}x. (Current P/E would be ${price} ÷ ${e0} = ${fx(cur)}x.)`,
      shortcut: "Same price on top, bigger EPS below: forward P/E is lower when earnings grow.",
    };
  }
  if (t === 2) {
    const bv = 4 * ri(rng, 5, 30);
    const pb = pick(rng, [0.5, 0.75, 1.25, 1.5, 2, 2.5, 3]);
    const price = bv * pb;
    const ch = choices(rng, pb, [bv / price, pb + 0.5, pb * 2, 1]);
    return {
      prompt: `Net worth per share is ₹ ${bv} and the share trades at ₹ ${fx(price, price % 1 === 0 ? 0 : 2)}. What is P/BV?`,
      options: ch.options.map((v) => `${fx(v)}x`),
      answer: ch.answer,
      solution: `P/BV = price ÷ book value per share = ${fx(price, price % 1 === 0 ? 0 : 2)} ÷ ${bv} = ${fx(pb)}x.`,
      shortcut: "Below 1 means the price is under book value: ask why before calling it cheap.",
    };
  }
  const sps = 2 * ri(rng, 5, 30);
  const ps = pick(rng, [1, 1.5, 2, 2.5, 3, 4]);
  const price = sps * ps;
  const sh = ri(rng, 2, 6);
  const ch = choices(rng, ps, [sps / price, ps + 1, ps * 2, ps / 2]);
  return {
    prompt: `A company has ${sh} crore shares, annual net sales of ₹ ${sps * sh} crore and a share price of ₹ ${price}. What is its P/S ratio?`,
    options: ch.options.map((v) => `${fx(v)}x`),
    answer: ch.answer,
    solution: `Sales per share = ${sps * sh} ÷ ${sh} = ₹ ${sps}. P/S = ${price} ÷ ${sps} = ${fx(ps)}x. (Same as market cap ${fx(price * sh, 0)} ÷ sales ${sps * sh}.)`,
  };
}

function qCurrentYield(rng: Rng): DrillQuestion {
  const face = pick(rng, [100, 1000]);
  const cr = pick(rng, [6, 8, 9, 10]);
  const pr = pick(rng, [0.8, 0.9, 1.25, 1.2, 1.1]);
  const price = face * pr;
  const cy = ((face * cr) / 100 / price) * 100;
  const ch = choices(rng, cy, [cr, cr * pr, (cr / pr) * pr * pr, cr + 1]);
  return {
    prompt: `A bond of face value ₹ ${fx(face, 0)} pays a ${cr}% coupon and trades at ₹ ${fx(price, 0)}. What is the current yield?`,
    options: ch.options.map((v) => pc(v)),
    answer: ch.answer,
    solution: `Annual coupon = ${cr}% × ${fx(face, 0)} = ₹ ${fx((face * cr) / 100, 2)}. Current yield = ${fx((face * cr) / 100, 2)} ÷ ${fx(price, 0)} = ${pc(cy)}.`,
    shortcut: "Coupon rupees ÷ price. Not coupon rate ÷ anything.",
  };
}

function qZero(rng: Rng): DrillQuestion {
  const y = ri(rng, 5, 12);
  const n = ri(rng, 1, 5);
  const p = 100 / Math.pow(1 + y / 100, n);
  const ch = choices(rng, p, [100 * (1 - (y * n) / 100), 100 / (1 + (y * n) / 100), 100 / Math.pow(1 + y / 100, n + 1), 100 / Math.pow(1 + y / 100, n - 1)]);
  return {
    prompt: `What is the fair price today of a zero-coupon bond of face value ₹ 100 maturing in ${n} year${n > 1 ? "s" : ""}, if the market yield is ${y}% a year?`,
    options: ch.options.map((v) => rs(v)),
    answer: ch.answer,
    solution: `Price = 100 ÷ (1 + ${y / 100})^${n} = 100 ÷ ${fx(Math.pow(1 + y / 100, n), 4)} = ₹ ${fx(p)}.`,
    shortcut: "Excel: =100/(1+y)^n. Compound the discount: do not use simple interest.",
  };
}

function qBondPrice(rng: Rng): DrillQuestion {
  const c = ri(rng, 6, 10);
  const d = pick(rng, [-3, -2, -1, 1, 2, 3]);
  const y = c + d;
  const n = ri(rng, 2, 3);
  const p = bondPrice(100, c / 100, y / 100, n);
  let pvC = 0;
  for (let t = 1; t <= n; t++) pvC += c / Math.pow(1 + y / 100, t);
  const ch = choices(rng, p, [100, bondPrice(100, c / 100, (y + 2 * -d) / 100, n), pvC, bondPrice(100, c / 100, c / 100, n) + d]);
  return {
    prompt: `A ₹ 100 bond pays a ${c}% annual coupon and matures in ${n} years. The market yield is now ${y}%. What is its price?`,
    options: ch.options.map((v) => rs(v)),
    answer: ch.answer,
    solution: `Price = ${Array.from({ length: n }, (_, i) => `${c}/${fx(Math.pow(1 + y / 100, i + 1), 4)}`).join(" + ")} + 100/${fx(Math.pow(1 + y / 100, n), 4)} = ₹ ${fx(p)}. Yield ${y > c ? "above" : "below"} coupon, so the price is ${y > c ? "below" : "above"} 100.`,
    shortcut: "Check the direction first: market yield above coupon means a discount; below coupon means a premium.",
  };
}

function qHpr(rng: Rng): DrillQuestion {
  const buy = ri(rng, 90, 110);
  const cp = ri(rng, 6, 10);
  const re = pick(rng, [0.3, 0.4, 0.5, 0.6]);
  const sale = ri(rng, 90, 115);
  const hpr = ((cp + re + sale - buy) / buy) * 100;
  const ch = choices(rng, hpr, [((cp + sale - buy) / buy) * 100, ((sale - buy) / buy) * 100, ((cp + re + sale) / buy) * 100, ((cp + re) / buy) * 100]);
  return {
    prompt: `An investor buys a bond at ₹ ${buy}, receives a coupon of ₹ ${cp}, earns ₹ ${fx(re, 1)} by reinvesting it, and sells the bond at ₹ ${sale}. What is the holding period return?`,
    options: ch.options.map((v) => pc(v)),
    answer: ch.answer,
    solution: `Total gain = ${cp} + ${fx(re, 1)} + (${sale} − ${buy}) = ₹ ${fx(cp + re + sale - buy)}. HPR = ${fx(cp + re + sale - buy)} ÷ ${buy} = ${pc(hpr)}.`,
    shortcut: "Coupons + reinvestment income + price gain, all over the purchase price.",
  };
}

function qDuration(rng: Rng): DrillQuestion {
  const d = ri(rng, 20, 95) / 10;
  const bps = 25 * ri(rng, 1, 8);
  const up = rng() < 0.5;
  const x = (d * bps) / 100;
  const ans = up ? -x : x;
  const ch = choices(rng, ans, [-ans, ans / 2, ans * 2, -ans / 2]);
  return {
    prompt: `A bond has a modified duration of ${fx(d, 1)}. Market yields ${up ? "rise" : "fall"} by ${bps} basis points. What is the approximate change in its price?`,
    options: ch.options.map((v) => `${v > 0 ? "+" : ""}${fx(v)}%`),
    answer: ch.answer,
    solution: `% change ≈ −modified duration × Δy = −${fx(d, 1)} × (${up ? "+" : "−"}${fx(bps / 100)}%) = ${ans > 0 ? "+" : ""}${fx(ans)}%.`,
    shortcut: "Yield up, price down; yield down, price up. 100 bp = 1 percentage point.",
  };
}

function qFutures(rng: Rng): DrillQuestion {
  const k = ri(rng, 7, 13);
  const S = k * 6000;
  const c = pick(rng, [6, 8, 9, 12]);
  const m = pick(rng, [3, 6, 9, 12]);
  const F = S * (1 + (c * m) / 1200);
  if (rng() < 0.5) {
    const ch = choices(rng, F, [S * (1 + c / 100), S * (1 - (c * m) / 1200), (S * c * m) / 1200, S]);
    return {
      prompt: `Gold is at ₹ ${fx(S, 0)} per 10 g in the spot market. With cost of carry of ${c}% a year, what is the fair value of a ${m}-month futures contract?`,
      options: ch.options.map((v) => `₹ ${fx(v, 0)}`),
      answer: ch.answer,
      solution: `F = ${fx(S, 0)} + ${fx(S, 0)} × ${c}% × ${m}/12 = ${fx(S, 0)} + ${fx((S * c * m) / 1200, 0)} = ₹ ${fx(F, 0)}.`,
      shortcut: "Scale the yearly carry by months ÷ 12, then add it to spot.",
    };
  }
  const basis = S - F;
  const ch = choices(rng, `−₹ ${fx(F - S, 0)} (contango)`, [`₹ ${fx(F - S, 0)} (contango)`, `−₹ ${fx(F - S, 0)} (backwardation)`, `₹ ${fx(F - S, 0)} (backwardation)`, `₹ 0 (flat)`, `−₹ ${fx(S, 0)} (contango)`]);
  return {
    prompt: `Spot is ₹ ${fx(S, 0)} and the ${m}-month futures trade at ₹ ${fx(F, 0)}. Using basis = spot − futures, what is the basis and the market state?`,
    options: ch.options,
    answer: ch.answer,
    solution: `Basis = ${fx(S, 0)} − ${fx(F, 0)} = −₹ ${fx(-basis, 0)}. Futures are above spot, so the market is in contango.`,
    shortcut: "With the workbook's definition, contango gives a negative basis; backwardation gives a positive one.",
  };
}

const NAMES = ["Kaveri Foods", "Sahyadri Cement", "Nilgiri Tea Estates", "Godavari Steels", "Malabar Spices", "Konkan Textiles"];

function qCase(rng: Rng, force?: number): DrillQuestion {
  return { ...qCasePart(rng, force), caselet: true };
}

function qCasePart(rng: Rng, force?: number): DrillQuestion {
  const name = pick(rng, NAMES);
  const s = pick(rng, [2, 4, 5]);
  const eps = 2 * ri(rng, 3, 15);
  const pe = ri(rng, 8, 24);
  const price = eps * pe;
  const bv = Math.max(10, Math.round(price / pick(rng, [0.8, 1.25, 1.5, 2, 2.5, 4])));
  const profit = eps * s;
  const nw = bv * s;
  const pref = ri(rng, 0, 4) * 10;
  const debt = ri(rng, 2, 20) * 10;
  const cash = ri(rng, 1, 8) * 10;
  const divPct = pick(rng, [20, 30, 40, 50, 60, 80]);
  const dps = (10 * divPct) / 100;
  const mcap = price * s;
  const ev = mcap + pref + debt - cash;
  const block = (
    <div className="mb-2 rounded-lg bg-zinc-50 p-3 text-[13px] leading-relaxed ring-1 ring-zinc-200">
      <div className="font-semibold">{name}: case data (₹ crore unless stated)</div>
      Shares outstanding {s} crore, face value ₹ 10 · Share price ₹ {price} · Net profit {profit} · Net worth {nw} · Preferred capital {pref} · Debt {debt} · Cash {cash} · Dividend declared {divPct}% of face value
    </div>
  );
  const v = force ?? ri(rng, 0, 3);
  if (v === 0) {
    const ch = choices(rng, pe, [price / bv, price / dps, pe + 2, pe - 2]);
    return { prompt: (<>{block}What is {name}&apos;s P/E ratio?</>), options: ch.options.map((x) => `${fx(x, x % 1 === 0 ? 0 : 2)}x`), answer: ch.answer, solution: `EPS = ${profit} ÷ ${s} = ₹ ${eps}. P/E = ${price} ÷ ${eps} = ${pe}x.` };
  }
  if (v === 1) {
    const pb = price / bv;
    const ch = choices(rng, pb, [pe, price / (nw / 10), bv / price, pb + 0.5]);
    return { prompt: (<>{block}What is {name}&apos;s P/BV ratio?</>), options: ch.options.map((x) => `${fx(x)}x`), answer: ch.answer, solution: `Book value per share = ${nw} ÷ ${s} = ₹ ${bv}. P/BV = ${price} ÷ ${bv} = ${fx(pb)}x.` };
  }
  if (v === 2) {
    const ch = choices(rng, ev, [mcap + debt - cash, mcap + pref + debt + cash, mcap - debt + cash, nw + pref + debt - cash]);
    return { prompt: (<>{block}What is {name}&apos;s enterprise value, in ₹ crore (standalone)?</>), options: ch.options.map((x) => `₹ ${fx(x, 0)} crore`), answer: ch.answer, solution: `Market cap = ${price} × ${s} = ${mcap}. EV = ${mcap} + ${pref} + ${debt} − ${cash} = ₹ ${ev} crore.` };
  }
  const payout = (dps / eps) * 100;
  const ch = choices(rng, payout, [(dps / price) * 100, (eps / dps) * 100, divPct, (dps / bv) * 100]);
  return { prompt: (<>{block}What is {name}&apos;s dividend payout ratio?</>), options: ch.options.map((x) => pc(x, 1)), answer: ch.answer, solution: `DPS = 10 × ${divPct}% = ₹ ${fx(dps)}. EPS = ${profit} ÷ ${s} = ₹ ${eps}. Payout = ${fx(dps)} ÷ ${eps} = ${pc(payout, 1)}.`, shortcut: "A dividend percentage is on face value, not on price." };
}

export function genNism(rng: Rng): DrillQuestion {
  const t = ri(rng, 0, 19);
  if (t <= 7) return qFact(rng);
  if (t === 8) return qBook(rng);
  if (t === 9) return qMcap(rng);
  if (t === 10) return qEv(rng);
  if (t === 11) return qTtm(rng);
  if (t === 12) return qRatio(rng);
  if (t === 13) return qCurrentYield(rng);
  if (t === 14) return qZero(rng);
  if (t === 15) return qBondPrice(rng);
  if (t === 16) return qHpr(rng);
  if (t === 17) return qDuration(rng);
  if (t === 18) return qFutures(rng);
  return qCase(rng);
}

export function NismDrill() {
  return <PracticeDrill generate={genNism} negative={0.25} target={70} title="Exam drill" />;
}

/** The exam's case-let format: one data block and all four of its questions (used by the mock exam). */
export function caseNism(rng: Rng): DrillQuestion[] {
  const seed = Math.floor(rng() * 2147483647);
  return [0, 1, 2, 3].map((k) => qCase(mulberry32(seed), k));
}
