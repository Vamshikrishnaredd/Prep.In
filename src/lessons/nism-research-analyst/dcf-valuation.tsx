import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DcfBuilderFigure, GordonFigure, NismDrill, PriceValueFigure, SensitivityFigure, TimeValueFigure, WaccFigure } from "./widgets/dcf-valuation";

function PriceDancePicture() {
  return (
    <svg viewBox="0 0 240 110" className="h-auto w-full max-w-sm" role="img" aria-label="A price line dancing around a steady value line">
      <line x1="10" y1="60" x2="230" y2="60" stroke="#008a17" strokeWidth="3" />
      <polyline points="10,60 30,38 50,76 70,30 90,70 110,48 130,88 150,44 170,66 190,34 210,72 230,56" fill="none" stroke="#257de0" strokeWidth="2.5" />
      <text x="12" y="104" fontSize="11" fill="#008a17">value: slow and steady</text>
      <text x="12" y="16" fontSize="11" fill="#257de0">price: moves with the crowd</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A share has a price you can see on the screen. It also has a value that only an analyst can estimate. Research is the work of estimating that value and comparing it with the price. This lesson covers the ideas behind valuation, the three approaches, and the most important method: discounted cash flow (DCF). The next lesson, <Link className="underline" href="/nism-research-analyst/relative-valuation">relative valuation</Link>, covers P/E, EV/EBITDA and other multiples.
      </Lead>

      <BigIdea
        hook="Price is what the market asks today; value is what the cash flows are worth today. DCF turns future cash into today's money by dividing, not by hoping."
        because="A business is worth what it will pay its owners, and a rupee that arrives later is worth less than a rupee in hand. So you forecast the cash, shrink each future rupee by the required return, and add them up."
        mnemonic="Price is what you pay, value is what you get. For DCF: Forecast, Discount, Terminal, Bridge (F-D-T-B): forecast cash flows, discount them, add the terminal value, bridge from EV to equity."
      >
        <PriceDancePicture />
      </BigIdea>

      <Section id="price-value" title="Price is not value" eyebrow="10.1 and 10.2">
        <p>
          <b>Price</b> is what buyers and sellers actually pay. It is public and known to all. <b>Value</b> is the valuer&apos;s estimate of what the asset is worth, at one point in time, based on the cash it should produce. Two analysts can reach two different values from the same company. There is no single exact formula, because the inputs (future sales, margins, the discount rate) are uncertain. That is why valuation is called both an art and a science: the maths is exact, but the inputs need knowledge, experience and judgment. The output is an educated estimate, valid only if proper due diligence was done.
        </p>
        <p>
          Price and value differ because markets are moved by fear and greed as well as by cash flows. In a panic, sellers accept any price; in a boom, buyers pay too much. Value changes slowly, as the business changes. The gap between the two is where an investor finds a bargain, or avoids a trap.
        </p>
        <QuickCheck
          kind="predict"
          question="Raise the crowd's mood swing from 5% to 25% in the figure below. What happens to the estimated value line?"
          options={["It becomes more jagged as well", "It stays the same: only the price moves", "It falls, because the stock is riskier", "It rises, to match the highest price"]}
          answer={1}
          explanation="Mood changes price, not the cash the business will generate. Value only moves when the forecast or the discount rate moves. Try it below: the green line never changes."
        />
        <PriceValueFigure />
        <p>
          A <b>margin of safety</b> is a cushion: you buy only when the price is well below your estimate of value (the dashed line). Because value itself is uncertain, the cushion protects you if you were a little too optimistic.
        </p>
        <Trap
          title="a low share price means the stock is cheap"
          wrong="Stock A trades at ₹ 50 and stock B at ₹ 900, so A is the bargain."
          right="Compare each price with its own value. If A is worth ₹ 30 it is over-priced; if B is worth ₹ 1,200 it is under-priced."
          why="A rupee price says nothing about how many shares exist or what the business earns. Only price against value tells you if a stock is fairly priced, over-priced or under-priced."
        />
        <SubHeading>Why do we value things?</SubHeading>
        <ul className="list-disc space-y-1 pl-5">
          <li>Buying or selling a business as an investment.</li>
          <li>Mergers and acquisitions, and fair treatment of different groups of shareholders in a share swap.</li>
          <li>To give owners a general sense of what the business is worth.</li>
          <li>Accounting, tax and other legal or regulatory needs.</li>
        </ul>
        <p>
          Whatever the reason, the aim is the same: relate price to value and say if the asset is fairly priced, over-priced or under-priced. Because inputs are uncertain, valuers usually show <b>several scenarios</b> (for example best, base and worst) to show how value changes when the key variables change.
        </p>
      </Section>

      <Section id="sources" title="Where value comes from, and three ways to measure it" eyebrow="10.3 and 10.4">
        <p>
          Warren Buffett&apos;s line: a business has two sources of value, <b>earnings and assets</b>. Every asset gives two streams of cash: regular income (bond coupons, dividends, rent) and a final inflow when it is sold or redeemed. A business exists to produce that cash, and if earnings die out, the owners can sell its assets.
        </p>
        <p>
          Lenders think the same way. A bank first checks that the borrower can pay from its cash flows; <b>collateral is only a fall-back</b> if those estimates prove wrong. One more warning: assets may be worth far less than their balance-sheet figure, but liabilities must be paid in full. Equity holders are paid last.
        </p>
        <CompareTable
          caption="The three approaches to valuation"
          head={["Approach", "Idea", "Who uses it"]}
          rows={[
            [<b key="a">Cost-based</b>, "Value = what it costs to create the asset.", "Strategic investors who can choose to build instead of buy. Seldom used by financial investors."],
            [<b key="b">Intrinsic (cash-flow based)</b>, "Value = what an investor will pay for the cash the asset produces: discount the cash flows.", "Most analysts. Two kinds: risk-neutral and real-world."],
            [<b key="c">Relative (selling-price based)</b>, "Value = what similar assets sell for, using P/E, P/B, EV/EBITDA.", "Analysts and investors comparing peers (next lesson)."],
          ]}
        />
        <CompareTable
          caption="Two kinds of intrinsic valuation"
          head={["", "Risk-neutral", "Real-world"]}
          rows={[
            [<b key="c">Cash flows</b>, "Adjusted for the probability of receiving them.", "The most likely cash flows."],
            [<b key="d">Discount rate</b>, "The risk-free rate.", "Risk-free rate plus a risk premium."],
            [<b key="e">Typical use</b>, "Insurance companies (embedded value, appraisal value).", "Most companies and projects."],
          ]}
        />
      </Section>

      <Section id="time-value" title="The time value of money" eyebrow="10.5, first idea">
        <p>
          Discounted cash flow (DCF) starts with one fact: ₹ 1 today is worth more than ₹ 1 next year, because you could invest it and earn a return. To compare cash at different dates, you divide each future amount by (1 + r) once for every year of waiting. The result is its <b>present value (PV)</b>. The rate r is the <b>discount rate</b>: the return investors expect for the risk involved.
        </p>
        <Formula tex={String.raw`PV=\frac{CF_n}{(1+r)^n}`} where={[["CF_n", "cash flow received in year n"], ["r", "discount rate (required return)"], ["n", "years from today"]]} />
        <p>
          The chapter&apos;s own example is a bond. A 10-year bond paying a 9% coupon and returning its face value at the end is worth exactly its face value when the market&apos;s required return is also 9%. If investors want more than 9%, the same cash flows are worth less; if they want less, the bond is worth more. Every asset is priced the same way. For equity, the coupons become dividends and the redemption becomes the sale price, but the amounts and dates are uncertain, so errors creep in.
        </p>
        <QuickCheck
          kind="predict"
          question="A bond pays a 9% coupon. The market now demands 12% for this kind of bond. Its value will be:"
          options={["Above face value", "Equal to face value", "Below face value", "Zero"]}
          answer={2}
          explanation="The fixed coupons are now less attractive than 12%, so the price must fall below face value until the buyer's return rises to 12%. Slide the discount rate in the figure below and watch the bond price."
        />
        <TimeValueFigure />
        <Callout kind="tip" title="NPV and XNPV in Excel">
          <code>=NPV(rate, cash flows)</code> assumes the first cash flow is one full period from now and all periods are equal, so it does not include a time-zero outflow: add that separately. For cash flows on exact dates, use <code>=XNPV(rate, values, dates)</code> (there the first date is time zero). <code>=PV(rate, nper, pmt, fv)</code> discounts a single sum or a level stream.
        </Callout>
      </Section>

      <Section id="dcf-models" title="DCF for a business: which cash flow?" eyebrow="10.5, models">
        <p>
          DCF is the most suitable approach when three things are known: the <b>stream of cash flows</b>, their <b>timing</b>, and the <b>discount rate</b>. For a business none is certain, so DCF values come with real error, and they can be very sensitive to the inputs. Two things drive the answer: the cash-flow forecast and the discount rate. Different analysts, different value. There are three models, and the choice depends on what cash flow you can estimate well.
        </p>
        <CompareTable
          caption="The three DCF models"
          head={["Model", "Cash flow discounted", "Discount rate", "Best for"]}
          rows={[
            [<b key="a">Dividend discount (DDM)</b>, "Expected dividends", "Cost of equity", "Mature companies in defensive industries that pay regular, substantial dividends."],
            [<b key="b">FCFE</b>, "Free cash flow to equity", "Cost of equity", "Companies that pay little or no dividend, or high-growth firms (with two stages)."],
            [<b key="c">FCFF</b>, "Free cash flow to the firm", "WACC", "When the debt policy is unclear, so borrowings are hard to forecast."],
          ]}
        />
        <SubHeading>Dividend discount and the Gordon growth model</SubHeading>
        <p>
          Shares have no maturity date, and dividends are not a promise, so the DDM needs assumptions. If a dividend grows at a constant rate g for ever, the <b>Gordon growth model</b> (perpetual growth model) values the share from next year&apos;s dividend D1. It needs g to be below the cost of equity k.
        </p>
        <Formula tex={String.raw`P=\frac{D_1}{k-g}`} where={[["D_1", "dividend expected at the end of next year"], ["k", "cost of equity"], ["g", "constant growth rate, below k"]]} />
        <GordonFigure />
        <SubHeading>FCFE and FCFF</SubHeading>
        <p>
          The DDM fails for companies that do not pay dividends (a well-run firm may keep all profit to reinvest). The <b>FCFE</b> model discounts the free cash flow left for shareholders instead. Following the workbook: FCFE is operating cash flow, less capital expenditure, less interest payments, plus or minus net borrowings or repayments. (If your operating cash flow is already after interest, as in some cash-flow statements, do not subtract interest twice.)
        </p>
        <p>
          FCFE needs a forecast of borrowing, and without a stated debt policy that forecast is arbitrary and biases the value. So analysts often use <b>FCFF</b>, the cash generated before paying any provider of capital. The indirect way to compute it:
        </p>
        <Formula
          tex={String.raw`FCFF=EBIT\,(1-t)+\text{Dep.}-\text{Increase in working capital}-\text{Capex}`}
          label="Free cash flow to the firm (the building block of the builder below)"
        >
          Other non-cash charges (such as amortisation and loss on sale of assets) are added back; gains on sale of assets are deducted.
        </Formula>
        <Callout kind="pitfall" title="Match the cash flow to the rate">
          FCFF belongs to everyone who funds the firm, so discount it at <b>WACC</b>. FCFE belongs to shareholders only, so discount it at the <b>cost of equity</b>. Mixing them is a classic exam trap.
        </Callout>
        <SubHeading>Two stages and the terminal value</SubHeading>
        <p>
          A fast-growing company cannot keep growing faster than the economy for ever. So the analyst forecasts the cash flows for the high-growth years, then adds a <b>terminal value</b> (TV): the value, at the end of the forecast, of all later cash flows. The usual method is the Gordon formula applied to cash flow: TV = FCFF<sub>n</sub> × (1 + g) ÷ (WACC − g). The growth rate g is normally capped at the long-term nominal GDP growth of the markets where the firm operates; an analyst may choose a lower one. The alternative is an exit multiple: multiply final-year EBITDA (or EBIT) by an EV/EBITDA (or EV/EBIT) multiple taken from comparable firms. Either way, the TV sits at the end of year n, so it must be <b>discounted n years</b> to be added to the others.
        </p>
        <Trap
          title="the terminal value is already in today's money"
          wrong="Sum PV of years 1–5 (₹ 508 crore in the builder) plus the TV of ₹ 2,590 crore = ₹ 3,098 crore."
          right="Discount the TV five years first: ₹ 2,590 ÷ 1.11^5 = ₹ 1,537 crore. EV = 508 + 1,537 = ₹ 2,045 crore."
          why="The Gordon formula gives a value at the end of year 5. Cash that arrives in year 5 is worth less today. Forgetting this overstates EV by more than 50% here."
        />
        <DcfBuilderFigure />
        <SubHeading>From enterprise value to value per share</SubHeading>
        <p>
          FCFF discounted at WACC gives the value of the whole business. To reach what belongs to the common shareholders, deduct the claims ahead of them: interest-bearing debt, preference capital and minority interest (the outside shareholders&apos; share of subsidiaries). Surplus cash and short-term investments that the business does not need are added back (the workbook describes this adjustment between firm value and enterprise value; for exam sums the bridge below is the standard one). Divide the equity value by the number of shares to get value per share, and compare it with the price.
        </p>
        <Formula tex={String.raw`\text{Equity}=EV-\text{Debt}-\text{Preference}-\text{Minority interest}+\text{Surplus cash}`} />
        <p>
          Good forecasts of cash flow start from history, but analysts refine them by looking at how much profit is ploughed back and what return it earns (for FCFE, the retention ratio and return on equity), and many other factors. If the forecasts or the discount rate are careless, the DCF output is just as careless.
        </p>
      </Section>

      <Section id="wacc" title="The discount rate: CAPM and WACC" eyebrow="10.5, discount rate">
        <p>
          The discount rate must reflect the risk of the cash flows. The <b>cost of debt</b> is usually the prevailing interest rate for borrowers of similar credit quality. The <b>cost of equity</b> is the return the common shareholders require. It is found with the Capital Asset Pricing Model (CAPM), which links risk and expected return:
        </p>
        <Formula tex={String.raw`K_e=R_f+\beta\,(R_m-R_f)`} where={[["R_f", "risk-free rate"], ["R_m - R_f", "market risk premium"], ["\\beta", "beta: how strongly the stock moves with the market"]]} />
        <p>
          Beta reflects both business risk and financial risk. A beta above 1 means the stock tends to move more than the market. Then the <b>weighted average cost of capital</b> blends the two sources, weighted by market values:
        </p>
        <Formula tex={String.raw`WACC=K_e\,W_e+K_d\,(1-t)\,W_d`} where={[["W_e, W_d", "weights of equity and debt, E/(E+D) and D/(E+D)"], ["K_d", "pre-tax cost of debt"], ["t", "tax rate"]]} />
        <Trap
          title="WACC is just the average of Ke and Kd"
          wrong="Ke 14%, Kd 10%: WACC = 12%."
          right="With 60% equity, 40% debt and 30% tax: 0.6 × 14% + 0.4 × 10% × (1 − 0.30) = 8.4% + 2.8% = 11.2%."
          why="Weights come from market values, and interest is tax-deductible, so debt costs the company Kd × (1 − t). Drag the tax rate to zero in the figure to see the tax shield disappear."
        />
        <WaccFigure />
      </Section>

      <Section id="sensitivity" title="How fragile is the answer?" eyebrow="10.5, error and judgment">
        <p>
          A DCF is only as good as the cash flows and the discount rate behind it. Notice how heavily the value rests on the terminal value: in the builder it was about three quarters of EV. A small change in WACC or terminal growth moves that big part a lot, so the final value per share swings widely. This is why valuers show a grid of scenarios rather than one number.
        </p>
        <QuickCheck
          kind="predict"
          question="In the Kaveri Foods DCF the value is ₹ 28.9 a share at WACC 11% and terminal growth 4%. If WACC rises by just 1 point to 12%, the value falls by about:"
          options={["2%", "6%", "18%", "50%"]}
          answer={2}
          explanation="It falls to about ₹ 23.6, an 18% drop, from one point of discount rate. Terminal growth up by 1 point lifts the value by about the same amount. Look at the grid below."
        />
        <SensitivityFigure />
        <p>
          The chapter ends this section with one warning: if sufficient care is not taken in estimating the cash flows and the discount rate, the DCF can give an erroneous answer. Relative valuation (multiples such as P/E and EV/EBITDA) starts in the next lesson, in the relative-valuation lesson.
        </p>
      </Section>

      <Section id="drill" title="Practice drill" eyebrow="Practice">
        <p>Exam-style: facts and numbers. Wrong answers cost 0.25 marks, so skip a question when you truly have no idea.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer aloud, then rate yourself.</p>
        <RecallCards
          cards={[
            { front: "Price versus value?", back: "Price is what the market pays now, known to all. Value is the valuer's estimate from cash flows: an educated estimate, not a fact." },
            { front: "What are the 3 approaches to valuation?", back: "Cost-based, intrinsic (discounted cash flow), and relative (selling prices of similar assets: P/E, P/B, EV/EBITDA)." },
            { front: "Gordon growth formula?", back: "P = D1 ÷ (k − g), with D1 the next dividend and g below k.\nExample: 6 ÷ (12% − 4%) = ₹ 75." },
            { front: "FCFF in one line (indirect)?", back: "EBIT × (1 − t) + depreciation − rise in working capital − capex. Discount at WACC." },
            { front: "Why do we multiply Kd by (1 − t) in WACC?", back: "Interest is tax-deductible, so each ₹ of interest saves tax. Debt costs the company less than its stated rate." },
            { front: "Why must the terminal value be discounted?", back: "It is a value at the end of year n. Money at year n is worth less today, so divide by (1 + WACC)^n." },
            { front: "Is a ₹ 50 stock cheaper than a ₹ 900 stock?", back: "Not necessarily. Compare each price with its own value. A low price can still be over-priced." },
            { front: "Tiny WACC sum?", back: "60% equity at 14% and 40% debt at 10% with 30% tax: 8.4% + 2.8% = 11.2%." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/relative-valuation", title: "Relative valuation: multiples & SOTP", why: "The same price-versus-value question answered with peer multiples, and the source of exit multiples for terminal value." },
            { href: "/nism-research-analyst/risk-return", title: "Risk & return", why: "Beta and CAPM come back in detail: the engine of the cost of equity." },
            { href: "/nism-research-analyst/financial-statements", title: "Financial statements", why: "FCFF and FCFE are built from EBIT, depreciation, working capital, capex and borrowings found there." },
            { href: "/nism-research-analyst/ratio-analysis", title: "Ratio analysis", why: "Return on equity and retention help refine the growth forecast." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "Price is not value", body: "Price is public; value is an estimate. Valuation relates the two and shows scenarios. A margin of safety guards against error." },
            { title: "Sources and approaches", body: "Earnings and assets. Cost-based, intrinsic (risk-neutral or real-world) and relative. Lenders look at cash flow first, collateral second." },
            { title: "DCF models", body: "DDM (Gordon: D1 ÷ (k − g), g below k), FCFE at cost of equity, FCFF at WACC. FCFF when debt policy is unclear." },
            { title: "Terminal value and bridge", body: "TV = FCFF × (1 + g) ÷ (WACC − g), g capped at nominal GDP growth, or an exit multiple. Discount it. Equity = EV − debt − preference − minority + surplus cash." },
            { title: "Discount rate", body: "Ke = Rf + β(Rm − Rf). WACC = Ke·We + Kd(1 − t)·Wd with market-value weights. Small changes in WACC or g move value a lot." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A stock closes at ₹ 80 and your DCF says ₹ 100. Can you call it a buy?",
            a: (
              <>
                Not on that alone. The DCF value is an estimate with uncertain inputs. The price is 20% below value, which may be a useful margin of safety, but a careful analyst checks the forecast, shows scenarios, and re-tests with other methods. Price and value are different things, and the aim of valuation is to say whether the stock is under-priced, fairly priced or over-priced.
              </>
            ),
          },
          {
            level: "Easy",
            q: "Distinguish risk-neutral from real-world valuation.",
            a: (
              <>
                Risk-neutral: adjust each cash flow by its probability, then discount at the risk-free rate (used for insurers: embedded value and appraisal value). Real-world: use the most likely cash flows and discount at the risk-free rate plus a risk premium.
              </>
            ),
          },
          {
            level: "Medium",
            q: "A share will pay a dividend of ₹ 6 next year, growing at 4% for ever. The cost of equity is 12%. Value the share. What if the ₹ 2,000 sale price of a different asset arrives in 3 years and the required return is 10%?",
            a: (
              <>
                Gordon: P = D1 ÷ (k − g) = 6 ÷ (0.12 − 0.04) = 6 ÷ 0.08 = ₹ 75. Excel: <code>=6/(12%-4%)</code>. For the other asset: PV = 2,000 ÷ 1.10^3 = 2,000 ÷ 1.331 = ₹ 1,502.63. Excel: <code>=PV(10%,3,0,-2000)</code>.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Equity ₹ 600 crore, debt ₹ 400 crore (market values), Ke 14%, pre-tax Kd 10%, tax 30%. Find WACC and explain why debt is taken after tax.",
            a: (
              <>
                We = 0.6, Wd = 0.4. WACC = 0.6 × 14% + 0.4 × 10% × (1 − 0.30) = 8.4% + 2.8% = 11.2%. Interest is deductible, so every ₹ 10 of interest costs the company only ₹ 7 after tax saved. Ignoring tax would give 12.4%, too high, and value too low.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Year-5 FCFF is ₹ 200 crore, growth after that is 5% for ever and WACC is 12%. Find the terminal value and its present value. Why does it matter so much?",
            a: (
              <>
                TV at year 5 = 200 × 1.05 ÷ (0.12 − 0.05) = 210 ÷ 0.07 = ₹ 3,000 crore. PV = 3,000 ÷ 1.12^5 = 3,000 ÷ 1.7623 = ₹ 1,702.3 crore. Because the formula treats all cash after year 5 as one lump, the TV is often well over half of enterprise value, so a small change in g or WACC (the denominator is only 7 points) moves EV a lot. Hence the sensitivity grid.
              </>
            ),
          },
          {
            level: "Hard",
            q: "A fast-growing company pays no dividend and has no stated debt policy. Which model would you pick, at what rate, and how do you reach value per share?",
            a: (
              <>
                FCFF. DDM fails without dividends; FCFE needs borrowing forecasts that would be arbitrary. Use two stages: PV of FCFF in the high-growth years plus a discounted terminal value, all at WACC. That gives EV. Then subtract debt, preference capital and minority interest, add surplus cash, and divide by shares. Compare with the price, and show scenarios because the answer is sensitive to g and WACC.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
