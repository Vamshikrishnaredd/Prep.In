import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import {
  BiasMatch,
  DiversificationLab,
  EquityBondCompare,
  LiquidityLab,
  NismDrill,
  ReturnsCalculator,
  RiskAdjustedLab,
  RiskMeasureLab,
  RiskSorter,
  SensitivityMos,
  XirrWorkbench,
} from "./widgets/risk-return";

function ScalePicture() {
  return (
    <svg viewBox="0 0 240 130" className="h-auto w-full max-w-sm" role="img" aria-label="A balance: return on one pan, risk on the other, with the investor at the pivot">
      <line x1="120" y1="30" x2="120" y2="110" stroke="currentColor" strokeWidth="3" />
      <line x1="40" y1="40" x2="200" y2="40" stroke="currentColor" strokeWidth="3" />
      <line x1="40" y1="40" x2="25" y2="75" stroke="currentColor" strokeWidth="1.5" />
      <line x1="40" y1="40" x2="55" y2="75" stroke="currentColor" strokeWidth="1.5" />
      <line x1="200" y1="40" x2="185" y2="75" stroke="currentColor" strokeWidth="1.5" />
      <line x1="200" y1="40" x2="215" y2="75" stroke="currentColor" strokeWidth="1.5" />
      <path d="M20 75 H60 Q40 95 20 75 Z" fill="#2a7fd4" />
      <path d="M180 75 H220 Q200 95 180 75 Z" fill="#d9531e" />
      <text x="40" y="115" textAnchor="middle" fontSize="12" fill="currentColor">
        Return
      </text>
      <text x="200" y="115" textAnchor="middle" fontSize="12" fill="currentColor">
        Risk
      </text>
      <rect x="100" y="108" width="40" height="8" rx="2" fill="currentColor" />
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Every investment is a bargain between what you may earn and what you may lose. This lesson shows how to state a return properly (simple, annualised,
        compounded), how to name and measure risk, and how to judge a return against the risk taken. It ends with the mind traps that spoil good decisions and the
        ratios that tell you whether a share trades easily. It links the valuation lessons ({" "}
        <Link className="underline" href="/nism-research-analyst/dcf-valuation">
          DCF
        </Link>
        ) to the way the exam asks you to think about risk.
      </Lead>

      <BigIdea
        hook="A return means nothing until you know the time it took and the risk it needed."
        because="The same ₹ 1,000 gain is great in a month and poor in ten years, and a safe 8% beats a wild 9%. So always attach a period and a risk to a return before comparing."
        mnemonic="Return is the reward, risk is the price: ask both questions, every time."
      >
        <ScalePicture />
      </BigIdea>

      <Section id="returns" title="Return on investment: simple, annualised, compounded" eyebrow="Basics">
        <p>
          <b>Investment</b> means putting capital into something to earn a return. The investor expects two things: the return, and, even more important, the
          capital back. Judge a return on three points: how high it is, how steady it is (its volatility) and what form it takes (regular payouts or
          price gain). The return in rupees alone says little. It must be set beside the capital that earned it.
        </p>
        <Formula
          tex={String.raw`\text{ROI}(\%) = \frac{\text{Total returns} - \text{Total cost}}{\text{Total cost}} \times 100`}
          label="Return on investment (one period)"
        />
        <p>
          Total return has two parts: payouts (interest, dividends, rent) and the change in price. A price rise counts in the return whether or not you have sold.
          Gold and other commodities pay nothing regular, so all their return is price change. A fall in price eats into the payouts. Add costs such as
          brokerage and the picture is complete:
        </p>
        <Formula
          tex={String.raw`\text{Holding period return} = \frac{\text{Sale proceeds} + \text{payouts}}{\text{Total cost}} - 1`}
          label="Simple (holding period) return"
        />
        <Callout kind="example" title="Worked example (fictional)">
          Anand buys 200 shares of Sahyadri Cement at ₹ 120 (₹ 24,000), receives ₹ 4 a share in dividends (₹ 800) and sells at ₹ 150 (₹ 30,000). Total returns =
          30,000 + 800 = ₹ 30,800. Simple return = 30,800 ÷ 24,000 − 1 = 28.33%. This is a <b>holding period return</b>: it hides how long it took.
        </Callout>
        <p>
          To compare investments held for different lengths, convert to one uniform period, usually a year. The easy way is to scale the return: divide by the
          months (or days) held and multiply by 12 (or 365). If Anand held for 4 years: 28.33% ÷ 4 = 7.08% a year. But this treats the gains as simple interest and
          ignores compounding and the time value of money (money earlier is worth more than money later).
        </p>
        <p>
          The <b>compounded annual growth rate (CAGR)</b> fixes that. It is the single yearly rate at which the starting amount grows to the final value, assuming
          the payouts are reinvested. It smooths the ups and downs: the real return in any one year may differ a lot. CAGR is the accepted standard in financial
          markets, except for periods under one year.
        </p>
        <Formula
          tex={String.raw`\text{CAGR} = \left(\frac{\text{End value}}{\text{Beginning value}}\right)^{1/n} - 1`}
          where={[["n", "holding period in years"]]}
        />
        <p>
          For Anand: (30,800 ÷ 24,000)^(1/4) − 1 = 6.44%, lower than the simple 7.08%. (This treats dividends as if received at the end; if you know their dates the
          figure rises a little.) Excel: <code>=RRI(4, 24000, 30800)</code>.
        </p>
        <QuickCheck
          kind="predict"
          question="A 28.3% total gain was earned over 4 years. Which is bigger: the simple annualised return (28.3% ÷ 4) or the CAGR?"
          options={["The simple annualised return", "The CAGR", "They are always equal"]}
          answer={0}
          explanation="Simple annualising spreads the gain evenly with no compounding, so it needs a higher rate (7.08%) than CAGR (6.44%), which gets help from compounding. The calculator below lets you see the gap grow with the holding period."
        />
        <ReturnsCalculator />
        <Trap
          title="A return quoted without a period is comparable"
          wrong="23% on one share and 23% on another: equal, so it does not matter which I pick. (One took 1 year, the other 5.)"
          right="Convert both to a yearly rate. 23% in 1 year is 23%. 23% in 5 years is a CAGR of 1.23^(1/5) − 1 = 4.2% a year."
          why="Holding period returns ignore time, so only annualised or compounded figures compare fairly."
        />
        <SubHeading>When the money comes in at different dates</SubHeading>
        <p>
          A SIP, a share with several dividends, a property with rent: the cash flows are at uneven dates, and the plain CAGR formula fails. Use <b>XIRR</b>. You give
          it the amounts (money out negative, money in positive) and their dates, and it finds the yearly rate at which all the flows, discounted by days ÷ 365,
          add up to zero. The computer cannot solve that with algebra, so it tries a guess, then improves the guess (Newton&apos;s method) until it is close. The
          figure shows its guesses.
        </p>
        <XirrWorkbench />
      </Section>

      <Section id="risks" title="Risks in investments" eyebrow="Core">
        <p>
          <b>Risk</b> is the volatility and uncertainty of returns and, at worst, loss of capital. An investment is also risky if what you actually earn differs from
          what you expected. High return needs the willingness to bear high risk. Risks differ by investment, and the right choice depends on the person: a
          retired investor may accept a low return but not a loss of capital, while a young one may accept swings.
        </p>
        <CompareTable
          head={["Risk", "What it is", "Typical sufferer"]}
          rows={[
            ["Inflation (purchasing power)", "Money received buys less because prices rise. Fixed payouts suffer most; a coupon of 8% with inflation at 7% leaves a real return of about 1%.", "Bonds, fixed deposits, debentures"],
            ["Interest rate", "Bond prices fall when rates rise and rise when rates fall. Higher rates also cut equity value (higher cost of capital, costlier borrowing).", "Bonds, debt funds, also equity"],
            ["Business", "Volatility of operating income (measured as the standard deviation of EBIT or EBITDA). Born of commodity, operations, competition, supply chain and currency risks.", "One company's shareholders"],
            ["Market", "Loss because the asset's market price moves against you. Applies where there is an active secondary market; FDs and small savings have none.", "Shares, bonds, gold, property"],
            ["Credit (default)", "The issuer fails to pay interest or principal. Rated by agencies from AAA (strongest) down to D (default). Lower rating means higher interest demanded.", "Bonds and debentures"],
            ["Liquidity", "You cannot sell when you want, or only below fair value, or at high cost. Can mean a firm's short-term ability to pay, an asset's ease of sale, or a market's depth.", "Corporate bonds, property, art"],
            ["Call", "The issuer redeems the bond before maturity, mostly when rates fall.", "Callable bonds"],
            ["Reinvestment", "Payouts must be reinvested at a lower rate than promised. Rises as rates fall; the cumulative option removes it.", "Coupon-paying debt"],
            ["Political", "Hostile government action: nationalisation, tax or licensing changes.", "Almost every business"],
            ["Country", "Socio-economic-political-cultural trouble in a country, including its own default, which spills over to all securities there.", "Securities of that country"],
          ]}
        />
        <p>
          Interest rate risk in a picture. Suppose a 5-year bond of ₹ 100 pays 9%. Rates fall and new bonds of the same quality pay only 8%. Buyers prefer the old
          9% bond, bid its price above ₹ 100, and the price rises until its yield (the IRR of its cash flows) is about 8%. If rates had risen to 10% the old bond
          would be dumped and its price pushed below ₹ 100. Sovereign borrowing in a government&apos;s own currency has no default risk (it can tax or print money);
          every other borrowing has credit risk.
        </p>
        <SubHeading>Systematic and unsystematic</SubHeading>
        <p>
          <b>Systematic risk</b> is felt across investments and cannot be removed by diversification: market, inflation, exchange rate, interest rate and
          reinvestment risk. <b>Unsystematic risk</b> belongs to one security or a small group, so holding other assets removes it: credit, business and liquidity
          risk. Most investments carry both. A share in an infrastructure firm has sector risk (unsystematic: spread across sectors) and recession or rate-hike risk
          (systematic: no sector escapes).
        </p>
        <RiskSorter />
        <DiversificationLab />
        <Callout kind="pitfall" title="Exam traps">
          Call, political and country risk are described but not classified in the workbook; the five systematic and three unsystematic risks above are the ones to
          memorise. Also remember: the lower the rating moves from AAA toward D, the higher the credit risk and the interest the issuer must offer.
        </Callout>
      </Section>

      <Section id="measuring" title="Measuring risk and beta" eyebrow="Core">
        <p>
          Risk is variability in the value of an outcome, and in principle it can be up or down, though in practice we worry about the downside. A cause we
          cannot yet understand is plain uncertainty; once research explains how it works we can call it risk and measure it. The workbook gives three kinds
          of measure.
        </p>
        <StepsList
          items={[
            { title: "Statistical: standard deviation", body: "Variability of returns around their average. Sample form: square root of (sum of squared deviations ÷ (n − 1))." },
            { title: "Sensitivity: how much does value react?", body: "Beta (share vs the index; proxy for market risk), modified duration (bond price vs interest rates; interest rate risk), delta (option price vs the underlying)." },
            { title: "Loss: how much could I lose?", body: "Value at Risk (VaR): the largest loss expected in a period at a confidence level. VaR (1%) = 12% means 99% confidence the loss will not exceed 12%; there is a 1% chance it will." },
          ]}
        />
        <Formula
          tex={String.raw`\sigma = \sqrt{\frac{\sum (R_i - \bar R)^2}{n-1}}`}
          label="Sample standard deviation"
          where={[
            [String.raw`R_i`, "each return"],
            [String.raw`\bar R`, "the average return"],
            ["n", "number of observations"],
          ]}
        />
        <p>
          <b>Beta</b> is the measure of systematic risk. It tells you how much a security tends to move for each 1% move of the market index. Beta 1 means it moves
          with the market. Beta 1.2 means a 15% market rise brings about 18% (1.2 × 15). Below 1 means calmer than the market, above 1 means wilder.
        </p>
        <Formula
          tex={String.raw`\beta = \frac{\text{Cov}(R_{stock}, R_{market})}{\text{Var}(R_{market})}`}
          label="Beta (the slope of the stock-vs-index line)"
        />
        <p>
          Beta feeds the <b>capital asset pricing model (CAPM)</b>, which gives the return an asset should earn for its systematic risk:
        </p>
        <Formula tex={String.raw`E(R) = R_f + \beta\,(R_m - R_f)`} label="CAPM" where={[[String.raw`R_m - R_f`, "market risk premium"]]} />
        <Callout kind="note" title="The value-investor objection">
          Seth Klarman, a value investor, argues that one number from past prices cannot describe a security&apos;s risk: beta ignores business fundamentals, ignores the
          price you pay (a share is safer at a lower price), assumes upside and downside are equal, and past volatility does not reliably predict future
          performance. Many value investors therefore pay little attention to beta.
        </Callout>
        <RiskMeasureLab />
      </Section>

      <Section id="sensitivity" title="Sensitivity analysis and margin of safety" eyebrow="Core">
        <p>
          A valuation model is only as good as its inputs, and many inputs are guesses. <b>Sensitivity analysis</b> picks the critical inputs and changes <i>one at
          a time</i>, keeping the rest fixed, to see how much the value moves. In a DCF the discount rate is the usual one: tabulate value at several rates.
          <b> Scenario analysis</b> goes further and runs a best case, a worst case and a most-likely case.
        </p>
        <p>
          The <b>margin of safety</b>, an idea from Benjamin Graham and followed by Warren Buffett, is the gap between intrinsic value and a price that is well below
          it. A bigger gap means more cushion for errors in your own valuation. It lowers the downside but guarantees nothing. Because intrinsic value is itself a
          judgment, there is no universal size for the margin: each investor chooses his or her own.
        </p>
        <SensitivityMos />
        <Trap
          title="A margin of safety guarantees profit"
          wrong="I bought at 25% below my estimated value, so I cannot lose."
          right="The cushion only absorbs errors up to its size. If the true value is 40% below your estimate you still lose."
          why="Intrinsic value is a subjective estimate. The margin is a defence against being wrong, not a promise."
        />
      </Section>

      <Section id="equity-bond" title="Equity returns vs bond returns" eyebrow="Core">
        <p>
          Bond returns come mostly from fixed coupons, with some gain or loss in price as interest rates move. They are lower because the payout is pre-defined,
          and the bond may be secured. The main risk is default, and the weaker the issuer the more interest it must pay. Equity returns come mostly from price
          appreciation, with dividends only a small part. Neither the dividend nor the gain is assured, so equity is riskier and should reward more.
        </p>
        <p>
          Warren Buffett&apos;s suggestion, as the workbook reports it: when deploying capital, compare the expected return from shares with the return from bonds, and
          choose the higher. When the economy is in distress and rates are cut sharply, shares can become very cheap, even on dividend yield alone.
        </p>
        <EquityBondCompare />
      </Section>

      <Section id="risk-adjusted" title="Risk-adjusted returns" eyebrow="Advanced">
        <p>
          A high-risk strategy usually produces higher returns in the long run but swings more on the way. So two portfolios should not be ranked on raw return
          alone. Three ratios adjust the return for risk, and for all three, higher is better.
        </p>
        <CompareTable
          head={["Measure", "Formula", "Risk used", "Best suited to"]}
          rows={[
            ["Jensen's alpha", <Tex key="j">{String.raw`R_p - [R_f + \beta (R_m - R_f)]`}</Tex>, "Beta (systematic)", "Return above what CAPM says the beta deserves"],
            ["Sharpe ratio", <Tex key="s">{String.raw`\dfrac{R_p - R_f}{\sigma}`}</Tex>, "Standard deviation (total)", "Investors who have not diversified, with much wealth in one investment"],
            ["Treynor ratio", <Tex key="t">{String.raw`\dfrac{R_p - R_f}{\beta}`}</Tex>, "Beta (systematic)", "Investors who are well diversified across asset classes"],
          ]}
        />
        <p>
          The top of each fraction is the <b>risk premium</b>: the return minus the risk-free rate. The ratios say how much premium you earned for each unit of risk
          taken. Use the figure to see how the ranking changes with the measure.
        </p>
        <RiskAdjustedLab />
        <Trap
          title="The fund with the highest return is the best fund"
          wrong="Godavari earned 15%, the others 13% and 14%, so it is the winner."
          right="With a 6% risk-free rate, per unit of SD the 13% fund earned 0.58, against 0.50 for the 15% one."
          why="The higher return was bought with more risk. Risk-adjusted measures reward return per unit of risk, and which risk (total or systematic) decides which ratio to use."
        />
      </Section>

      <Section id="behaviour" title="Behavioural biases" eyebrow="Core">
        <p>
          Classical finance assumes investors are rational wealth-maximisers. <b>Behavioural finance</b> blends psychology with economics to explain why they often
          are not. Benjamin Graham observed that markets are more psychological than logical. The workbook lists these biases:
        </p>
        <CompareTable
          head={["Bias", "In one line"]}
          rows={[
            ["Loss aversion", "Avoiding losses matters more than winning gains (a loss hurts about twice as much); leads to inaction and holding losers."],
            ["Confirmation bias", "Seeking and favouring information that supports what you already believe; swapping reasons to justify a position."],
            ["Ownership bias (endowment effect)", "Valuing what you own above what others would pay, so you hold shares you would not buy now."],
            ["Gambler's fallacy", "Expecting random events to even out, or inventing a trend where there is none."],
            ["Winner's curse", "Winning a competitive bid by overpaying: a win in behaviour, a loss in money."],
            ["Herd mentality", "Copying others in the belief they know more; inflates bubbles and crashes, and small investors often enter late."],
            ["Anchoring", "Leaning on the first information received, such as an old price, and ignoring new facts."],
            ["Projection bias", "Projecting the recent past far into the future while forgetting the distant past."],
          ]}
        />
        <BiasMatch />
        <Callout kind="intuition" title="Pearls of wisdom (paraphrased)">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <b>Benjamin Graham:</b> in the short run the market votes on popularity; in the long run it weighs real worth. His Mr Market parable: treat market
              price swings as a moody partner&apos;s offers that you may accept or refuse, never as instructions.
            </li>
            <li>
              <b>Charlie Munger:</b> good investing and good business management teach each other.
            </li>
            <li>
              <b>David Dreman:</b> psychology is the most important and least understood factor in markets.
            </li>
            <li>
              <b>John Templeton:</b> the best time to invest is when pessimism is at its peak.
            </li>
            <li>
              <b>Peter Lynch:</b> prefer a business so simple that anyone could run it, because eventually someone ordinary will.
            </li>
            <li>
              <b>Walter Schloss:</b> if you cannot find good value, hold cash.
            </li>
            <li>
              <b>Warren Buffett:</b> protecting capital comes first, and then remember that again.
            </li>
          </ul>
          Bull markets (rising prices, optimism, sometimes just excess liquidity) overshoot and end in a crash; bear markets (falling prices, pessimism) push prices
          below value, bring in buyers and, helped by rate cuts, give way to the next bull phase. Discipline matters more than timing.
        </Callout>
      </Section>

      <Section id="liquidity" title="Measuring the liquidity of a share" eyebrow="Core">
        <p>
          A stock exchange exists partly to give liquidity: the ease of buying and selling. Not every share is liquid; liquidity needs many buyers and sellers. The
          workbook measures it with two ratios. <b>Free float</b> means shares held by non-promoter shareholders.
        </p>
        <Formula
          tex={String.raw`\text{Stock turnover ratio} = \frac{\text{Shares traded in the period}}{\text{Free float shares}}`}
          label="Usually measured over one year"
        />
        <Formula
          tex={String.raw`\text{Traded value turnover ratio} = \frac{\text{Traded value}}{\text{Market capitalisation}}`}
        />
        <LiquidityLab />
        <Callout kind="tip" title="Meanings of liquidity">
          The word has three senses: a company&apos;s ability to meet short-term obligations, an asset&apos;s ease of conversion to cash, and a market&apos;s depth of buyers and
          sellers. Check which one a question means.
        </Callout>
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>Mixed questions on the whole chapter, including case-lets. Wrong answers cost 0.25 marks.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer aloud, then check.</p>
        <RecallCards
          cards={[
            { front: "CAGR formula and Excel function?", back: "(End ÷ Start)^(1/n) − 1, with n in years. Excel: =RRI(n, start, end)." },
            { front: "Why does simple annualising overstate long-hold returns?", back: "It ignores compounding. A 28.33% gain over 4 years is 7.08% a year simply, but only 6.44% CAGR." },
            { front: "Beta: formula and Excel?", back: "Covariance of stock with index ÷ variance of index. Excel: =SLOPE(stock, index)." },
            { front: "Which risks are systematic?", back: "Market, inflation, exchange rate, interest rate, reinvestment. Credit, business and liquidity are unsystematic." },
            { front: "Why can't diversification remove all risk?", back: "It removes only unsystematic risk. Systematic risk hits every asset, so it remains." },
            { front: "If interest rates fall, do old bond prices fall?", back: "No, they rise. Bond prices and interest rates move in opposite directions." },
            { front: "Sharpe or Treynor for a well-diversified investor?", back: "Treynor (per unit of beta). Sharpe (per unit of SD) suits investors who are not diversified." },
            { front: "Value ₹ 500, price ₹ 375: margin of safety?", back: "(500 − 375) = ₹ 125, which is 25% of value (125 ÷ 500)." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/dcf-valuation", title: "DCF valuation", why: "The discount rate carries the risk of the business; sensitivity analysis tests it." },
            { href: "/nism-research-analyst/equity-debt-terms", title: "Equity and debt terms", why: "Bond pricing, coupons, ratings and yields are where interest rate and credit risk live." },
            { href: "/nism-research-analyst/relative-valuation", title: "Relative valuation", why: "Cheap multiples can be a margin of safety, but also a sign of higher risk." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Returns", body: "ROI = (total returns − total cost) ÷ total cost × 100. Holding period return ignores time. Simple annualised = HPR ÷ period × 12 (or 365). CAGR = (End ÷ Start)^(1/n) − 1; standard except under one year. Uneven dated flows: XIRR." },
            { title: "Risk types", body: "Systematic (undiversifiable): market, inflation, exchange rate, interest rate, reinvestment. Unsystematic (diversifiable): credit, business, liquidity. Rates up, bond prices down. Call and reinvestment risk grow when rates fall." },
            { title: "Measures", body: "SD (sample, divide by n − 1), beta (systematic), modified duration (rate risk), delta (options), VaR (loss at a confidence level). Beta = covariance ÷ index variance. CAPM: Rf + β(Rm − Rf)." },
            { title: "Risk-adjusted", body: "Sharpe = (R − Rf) ÷ SD, for the undiversified. Treynor = (R − Rf) ÷ β, for the diversified. Jensen's alpha = R − [Rf + β(Rm − Rf)]. Higher is better." },
            { title: "Safety and behaviour", body: "Sensitivity: change one input, others fixed. Margin of safety = value − price (Graham). Biases: loss aversion, confirmation, ownership, gambler's fallacy, winner's curse, herd, anchoring, projection. Liquidity: turnover = shares traded ÷ free float; traded value ÷ market cap." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A bond pays a 9% coupon and inflation is 6%. What is the approximate real return, and what happens if inflation rises to 10%?",
            a: "Real return is about coupon minus inflation = 9 − 6 = 3%. If inflation rises to 10% the real return becomes 9 − 10 = −1%. Even with no default risk, the money's buying power has fallen. This is inflation (purchasing power) risk, highest in fixed-return instruments.",
          },
          {
            level: "Easy",
            q: "Name the systematic and unsystematic risks, and say which can be diversified away.",
            a: "Systematic: market, inflation, exchange rate, interest rate, reinvestment. They affect all investments and cannot be diversified away. Unsystematic: credit, business, liquidity. They are specific to a security or small group, and holding a spread of securities reduces them.",
          },
          {
            level: "Medium",
            q: "A share returned 12%, −4%, 20%, 8% and 4% in five years. Find the sample standard deviation.",
            a: "Mean = (12 − 4 + 20 + 8 + 4) ÷ 5 = 8%. Deviations: 4, −12, 12, 0, −4. Squares: 16, 144, 144, 0, 16; sum = 320. Divide by n − 1 = 4: variance = 80. Square root: 8.94%. Excel: =STDEV.S(12,-4,20,8,4).",
          },
          {
            level: "Medium",
            q: "A fund returned 16% with SD 20% and beta 1.3. The risk-free rate is 6% and the market return is 13%. Compute Sharpe, Treynor, the CAPM return and Jensen's alpha.",
            a: "Risk premium = 16 − 6 = 10. Sharpe = 10 ÷ 20 = 0.50. Treynor = 10 ÷ 1.3 = 7.69%. CAPM expected return = 6 + 1.3 × (13 − 6) = 6 + 9.1 = 15.1%. Jensen's alpha = 16 − 15.1 = +0.9%, so it beat what its beta deserved.",
          },
          {
            level: "Medium",
            q: "Why can the rankings from Sharpe and Treynor differ, and which should a well-diversified investor use?",
            a: "Sharpe divides by standard deviation (total risk, systematic plus unsystematic). Treynor divides by beta (systematic risk only). A fund with a lot of unsystematic risk looks worse on Sharpe than on Treynor. A well-diversified investor has already removed unsystematic risk, so beta is the relevant risk and Treynor is more apt. Sharpe suits someone with most wealth in one holding.",
          },
          {
            level: "Hard",
            q: "A share's price drops after an analyst's valuation was completed. The analyst reports a 'margin of safety' and the investor treats it as risk-free. Comment, and name two behavioural biases that could lead the investor to ignore later bad news.",
            a: "The margin of safety is the gap between intrinsic value and price, a cushion against errors in a subjective valuation. It lowers downside risk but does not guarantee success, and there is no universal size for it. An investor who ignores later bad news may be showing confirmation bias (looking only for support for the original view) and anchoring (clinging to the first valuation or an old price). Ownership bias or loss aversion can also keep the stock held.",
          },
        ]}
      />
    </>
  );
}
