import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BondLab, BondTypes, CarryCurve, DvrBox, EvBuilder, FiveValues, MultiplesLab, NismDrill, ReturnLab } from "./widgets/equity-debt-terms";

function SeeSaw() {
  return (
    <svg viewBox="0 0 260 130" className="h-auto w-full max-w-sm" role="img" aria-label="A see-saw: price on one side, value on the other">
      <polygon points="130,100 112,120 148,120" fill="#a1a1aa" />
      <line x1="40" y1="70" x2="220" y2="94" stroke="#52525b" strokeWidth="5" strokeLinecap="round" />
      <circle cx="40" cy="58" r="16" fill="#f59e0b" />
      <text x="40" y="62" textAnchor="middle" fontSize="11" fill="#ffffff" fontWeight="700">
        Price
      </text>
      <circle cx="220" cy="82" r="16" fill="#6366f1" />
      <text x="220" y="86" textAnchor="middle" fontSize="11" fill="#ffffff" fontWeight="700">
        Value
      </text>
      <text x="130" y="30" textAnchor="middle" fontSize="12" fill="#3f3f46">
        Price is what you pay. Value is what you get.
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Every later chapter of this exam uses a small set of words: face value, book value, market cap, enterprise value, EPS, P/E, coupon, yield, duration, contango. This lesson defines each one, shows one number for it, and lets you move the inputs. The deep treatment (valuation models, risk, commodities) comes in the lessons we link to.
      </Lead>

      <BigIdea
        hook="One share, one bond, one commodity: each has a price and several different values. Most terms in this chapter are just a precise name for one of them."
        because="A price is a fact on the screen. A value is an estimate: of what the books say, of what it would cost to rebuild, or of what the future cash flows are worth. Analysts earn their living in the gap."
        mnemonic="F-B-M-R-I for a share: Face, Book, Market, Replacement, Intrinsic. For a bond, 'price moves opposite to yield, like a see-saw'."
      >
        <SeeSaw />
      </BigIdea>

      <Section id="equity-vs-debt" title="Equity and debt: owners and lenders" eyebrow="Basics">
        <p>
          A business raises money in two ways. <b>Equity</b> comes from owners. It stays with the company as long as the company needs it, pays no fixed return, shares in the residual profit and (through voting) in management. <b>Debt</b> comes from lenders. It must be repaid on a set date and earns a fixed rate of interest, but gives no say in running the business.
        </p>
        <CompareTable
          caption="The two asset classes at a glance"
          head={["", "Equity", "Debt"]}
          rows={[
            ["Who are you?", "Owner", "Lender"],
            ["Return", "Residual profit; not assured; high volatility", "Fixed interest and principal; steadier"],
            ["Repayment", "None; capital stays as long as needed", "On the maturity date"],
            ["Say in management", "Yes (voting rights)", "No"],
            ["If the business does well", "Owners keep the extra", "Lenders still get only the promised rate"],
          ]}
        />
        <p>
          A tiny example of leverage: a firm borrows at 12% and earns 14% on the assets it buys. The lender gets 12%. The extra 2 points belong to the equity owners. If the assets earn only 10%, the owners must make up the shortfall to the lenders. That is why equity is the riskier, higher-expected-return seat.
        </p>
      </Section>

      <Section id="equity-terms" title="Equity terms: five values of one share" eyebrow="3.1.1 to 3.1.5">
        <SubHeading>Face value (3.1.1)</SubHeading>
        <p>
          Face value is the nominal price printed on the share. Equity share capital = number of shares × face value: 40 lakh shares of ₹ 5 face value make ₹ 200 lakh of share capital. A share can be issued at face value, above it (a premium) or below it (a discount). Face value changes only on a <b>split</b> (it falls: one ₹ 10 share becomes five ₹ 2 shares) or a <b>consolidation</b> (it rises). Face value matters because a <b>dividend percentage is applied to it</b>: a 45% dividend on a ₹ 5 share is ₹ 2.25; the same 45% on a ₹ 1 share is ₹ 0.45.
        </p>
        <SubHeading>Book value (3.1.2)</SubHeading>
        <p>
          Book value is the company&apos;s net worth (share capital plus reserves). Divide by outstanding shares to get book value per share: in theory, what each share would receive if the company wound up and every asset fetched its book value. Assets sit on the balance sheet at cost less depreciation, so real sale values can differ. Capital ₹ 20 crore plus reserves ₹ 180 crore is a net worth of ₹ 200 crore; with 2 crore shares, book value per share is ₹ 100.
        </p>
        <SubHeading>Market value, replacement value, intrinsic value (3.1.3 to 3.1.5)</SubHeading>
        <p>
          <b>Market value</b> is today&apos;s trading price; market value of all the equity is the market cap. <b>Replacement value</b> is what it would cost today to set up the same plants and infrastructure. <b>Intrinsic value</b> is the present value of expected future free cash flows, discounted at a rate that reflects the investor&apos;s required return and the business&apos;s risk. If intrinsic value is above the price, the scrip looks <b>undervalued</b>; if below, <b>overvalued</b>. Because it rests on forecasts, no one knows the intrinsic value for sure: equity investing is part science, part judgement.
        </p>
        <FiveValues />
        <Callout kind="note" title="The intrinsic bar is a teaching model">
          Real intrinsic value comes from full cash-flow forecasts. The simple dividend-growth estimate in the figure is only there to show that intrinsic value depends on earnings, growth and the required return. The full method is in <Link className="underline" href="/nism-research-analyst/dcf-valuation">DCF valuation</Link>.
        </Callout>
      </Section>

      <Section id="market-cap-ev" title="Market capitalisation and enterprise value" eyebrow="3.1.6 and 3.1.7">
        <p>
          <b>Market cap</b> = market price × total outstanding shares (shares that are issued, subscribed and fully paid up, not the authorised capital). It changes every time the price changes. Stocks are bucketed by market cap: <b>large caps</b> are the biggest, very liquid and often blue chips (long history, stable profits, market share); <b>mid caps</b> are medium-sized with good liquidity; <b>small caps</b> are smaller and less liquid. There is no fixed cut-off. It is common to treat the top 50 to 100 stocks as large cap, the next 200 to 500 as mid cap and the rest as small cap, so the line is a moving threshold that depends on the market, the period and the regulatory definition. Market cap divided by GDP also shows how big a country&apos;s stock market is relative to its economy.
        </p>
        <p>
          <b>Enterprise value (EV)</b> is the value of the business itself: the capital gainfully employed. Take everyone who has funded it, then take out what is not used in operations.
        </p>
        <Formula
          tex={String.raw`EV = \text{Market cap} + \text{Preferred capital} + \text{Debt} - \text{Cash and non-operating investments}`}
          label="Standalone (parent only)"
          where={[
            [String.raw`+\,\text{Non-controlling interest}`, "added on a consolidated basis, together with the subsidiary's preferred capital and debt"],
            [String.raw`\text{Values}`, "at fair market value; if unlisted debt or preferred capital has no market value, the balance sheet value is a fair proxy"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Two companies each have a market cap of ₹ 1,000 crore. Kaveri Foods has debt of ₹ 150 crore and cash of ₹ 250 crore. Nilgiri Tea has debt of ₹ 900 crore and cash of ₹ 60 crore. Which has the higher enterprise value?"
          options={["Kaveri Foods, because it has more cash", "Nilgiri Tea, because someone buying the whole firm also takes on its heavy debt", "They are equal, because market caps are equal", "Cannot be said without the share price"]}
          answer={1}
          explanation="Kaveri: 1,000 + 150 − 250 = ₹ 900 crore. Nilgiri: 1,000 + 900 − 60 = ₹ 1,840 crore. Same equity value, very different price for the whole business. Build both below."
        />
        <EvBuilder />
        <Callout kind="tip" title="EV is the number multiples pair with operating profit">
          Equity value (market cap) pairs with profit that belongs to shareholders (EPS, net profit). EV pairs with profit available to all funders (EBITDA, EBIT). See <Link className="underline" href="/nism-research-analyst/relative-valuation">Relative valuation</Link>.
        </Callout>
      </Section>

      <Section id="earnings-multiples" title="Earnings, EPS, dividends and the equity multiples" eyebrow="3.1.8 to 3.1.13">
        <p>
          <b>Earnings</b> can be measured at several levels: net profit (what is left for shareholders), EBIT (before interest and tax, shared among lenders, the government and owners) and EBITDA (before depreciation and amortisation as well). By timing: <b>historical</b> earnings are of past years; <b>trailing</b> earnings are the latest stretch up to now on a rolling basis (TTM, the previous 12 months, or the last 4 quarters), useful when you value a firm between year ends; <b>forward</b> earnings are projections.
        </p>
        <Formula tex={String.raw`EPS = \frac{\text{Net profit}}{\text{Shares outstanding}}`} label="Earnings per share" where={[[String.raw`\text{Shares}`, "more precisely, the weighted average over the period, weighted by how long each share was outstanding"]]} />
        <p>
          <b>DPS</b> (dividend per share) = dividend % × face value: a 40% dividend on ₹ 10 face value is ₹ 4. It can also be dividend paid ÷ shares at the payment date. DPS ÷ EPS is the <b>dividend payout ratio</b>.
        </p>
        <CompareTable
          head={["Multiple", "Formula", "Worth knowing"]}
          rows={[
            ["P/E", "Price ÷ EPS", "Price paid per ₹ 1 of earnings. Based on historical EPS it is of limited use; the market prices the future. Trailing and forward versions share one numerator and differ in the denominator."],
            ["P/S", "Price ÷ sales per share (or market cap ÷ sales)", "Still works when profits are negative. A low value against peers can mean undervaluation, but risk and growth matter."],
            ["P/BV", "Price ÷ book value per share", "Below 1 means below book, which needs an explanation (poor past investments may need a write-down). Suited to banks and financial institutions, whose balance sheets carry assets and liabilities near market values; weak for asset-light services."],
          ]}
        />
        <p>
          A high P/E is not automatically bad: a market expecting EPS to grow pays more per rupee of today&apos;s earnings. A current P/E of 20 can sit beside a forward P/E of 15 on the same price because next year&apos;s EPS is bigger. Large, stable companies usually get higher multiples than small risky ones, but not always: faster-growing small firms can earn higher P/Es. Use multiples against similar companies, not alone. The deep treatment is in <Link className="underline" href="/nism-research-analyst/relative-valuation">Relative valuation</Link>.
        </p>
        <MultiplesLab />
      </Section>

      <Section id="dvr" title="Differential voting rights (DVR)" eyebrow="3.1.14">
        <p>
          A DVR share is like an ordinary share with fewer than one vote per share (the number differs by company). The issuer raises money without diluting control; investors who care only about dividends and price gains accept it. DVRs trade as a separate category, usually at a <b>discount</b> to the ordinary share. The Companies Act, 2013, read with the Companies (Share Capital and Debentures) Rules, 2014, sets the conditions for issuing shares with differential rights. The figure to remember: the voting power of such shares must not exceed <b>74%</b> of the company&apos;s total voting power, counting shares with differential rights issued at any point in time.
        </p>
        <DvrBox />
      </Section>

      <Section id="debt-terms" title="Debt terms: the loan in a bond" eyebrow="3.2.1 to 3.2.6">
        <p>
          A debt security is a contract: the issuer borrows a sum on set terms. A company wanting ₹ 100 crore can borrow it all from a bank or a consortium, or issue, say, one crore bonds of ₹ 100 each to many investors. Whoever lends ₹ 1,000 gets 10 bonds and carries only that much exposure. Secured debt gives lenders a claim on specified assets of the issuer if payments default; unsecured does not. Debt sold in a public issue must be listed on an exchange; privately placed, unlisted debt is held to maturity or traded over the counter.
        </p>
        <CompareTable
          head={["Term", "Meaning", "Example"]}
          rows={[
            ["Face value (par)", "Amount of the loan the paper stands for; the base for coupons and the amount repaid. Often ₹ 100 or ₹ 1,000.", "₹ 1,000"],
            ["Coupon rate", "Fixed payment as a % of face value. Do not call it the interest rate: the interest rate is the market rate for borrowing, shaped by the central bank.", "7.5% on ₹ 1,000 = ₹ 75 a year"],
            ["Maturity (tenor)", "Time to the end of the loan. It falls each day to zero. T-bills run 91, 182 or 364 days; G-secs up to 30 years or more; some bonds are perpetual.", "10 years"],
            ["Market price", "Set by the market from interest rates, inflation and default risk. Rates up, prices down; rates down, prices up.", "₹ 962"],
            ["Redemption", "On maturity the issuer pays the redemption value (usually face) with the last coupon, and the bond ceases to exist.", "₹ 1,075 on the last day"],
          ]}
        />
        <p>
          A G-sec pays its coupon every six months, so a 7.5% bond of ₹ 1,000 pays ₹ 37.50 twice a year. The issuer owes only the face value at maturity, whatever price the bond traded at in between.
        </p>
        <Trap
          title="The coupon rate is the interest rate."
          wrong="'This bond pays 8%, so it is a bond at the market interest rate.'"
          right="The coupon is a fixed rupee promise set at issue. The market interest rate keeps moving; the price adjusts so that buyers earn today's market yield."
          why="Because they differ, a bond trades at a premium when its coupon is above market yields and at a discount when below."
        />
      </Section>

      <Section id="returns" title="Return measures: current yield, YTM, HPR, realised yield" eyebrow="3.2.7 to 3.2.10">
        <p>
          <b>Current yield</b> = annual coupon ÷ market price. It is simple and ignores everything after the next coupon (including redemption), so it is rarely relied on. A ₹ 1,000 bond with a ₹ 75 coupon trading at ₹ 960 has a current yield of 7.81%.
        </p>
        <p>
          <b>Yield to maturity (YTM)</b> is the single rate that makes the present value of all future cash flows equal today&apos;s price: the bond&apos;s <b>IRR</b>. You can find it by trial and error, with Excel&apos;s RATE or XIRR. It assumes you hold to maturity and that every coupon is reinvested at the YTM itself for the whole tenor, which implies a flat, unchanging yield curve. Its great virtue is that it is quick and widely used.
        </p>
        <p>
          <b>Holding period return (HPR)</b> adds up what you earned between buying and selling: coupons, interest earned on reinvested coupons and the price gain or loss, as a percentage of the purchase price. It is a raw total over the holding period, so do not compare it with an annual figure. <b>Realised yield</b> converts the same result to a per-year, compounded figure for a holding period shorter than maturity.
        </p>
        <Formula
          tex={String.raw`RY = \left(\frac{\begin{gathered}\text{Coupons compounded at the}\\ \text{reinvestment rate} + \text{Sale price}\end{gathered}}{\text{Purchase price}}\right)^{1/h} - 1`}
          label="Realised yield over h years"
        />
        <p>
          A small HPR example: you buy at ₹ 96, receive a ₹ 6 coupon that earns ₹ 0.30 when reinvested, and sell at ₹ 102. Gain = 6 + 0.30 + (102 − 96) = ₹ 12.30, so HPR = 12.30 ÷ 96 = 12.81%.
        </p>
        <QuickCheck
          kind="predict"
          question="You hold a 10-year 8% bond priced at par (₹ 1,000). Market yields jump from 8% to 9% the next day. About how far does its price fall?"
          options={["Nothing: the coupon is fixed", "About 1%", "About 6.4%", "About 20%"]}
          answer={2}
          explanation="The price becomes about ₹ 935.82, down 6.4%. A one-point yield move costs far more than one point of price, because the bond is a stream of 10 years of cash flows. Build it below and shock the yield."
        />
        <BondLab />
        <Callout kind="note" title="Convexity, in one line">
          The true price curve bends. Duration is the slope of the tangent line at today&apos;s yield, so it is accurate for small moves and underestimates the price gain when yields fall and overstates the price loss when yields rise.
        </Callout>
        <ReturnLab />
      </Section>

      <Section id="duration" title="Duration: the bond's sensitivity to rates" eyebrow="3.2.11">
        <p>
          <b>Macaulay duration</b> is the weighted average time at which the bond&apos;s cash flows arrive, where each year is weighted by the present value of the cash flow in that year. It is usually less than the term to maturity (a zero-coupon bond&apos;s duration equals its maturity).
        </p>
        <Formula
          tex={String.raw`D_{Mac} = \frac{\sum_{t=1}^{n} \dfrac{t \times CF_t}{(1+y)^t}}{P} \qquad D_{Mod} = \frac{D_{Mac}}{1+y}`}
          where={[
            [String.raw`CF_t`, "coupon (or coupon plus redemption in the last year)"],
            [String.raw`y,\ P`, "yield to maturity and the bond's current price"],
          ]}
        >
          <Tex>{String.raw`\%\Delta P \approx -D_{Mod}\times \Delta y`}</Tex> : the approximate percentage price change for a small change in yield.
        </Formula>
        <p>
          For the 10-year 8% bond at par, Macaulay duration is 7.25 years and modified duration is 6.71. A 1-point rise in yield says −6.71%; the true repriced bond says −6.42% (the lab above shows both). Duration is higher when maturity is longer, the coupon is lower, or the yield is lower, and it shrinks as a bond ages. Higher modified duration means greater gains when rates fall and greater losses when they rise.
        </p>
      </Section>

      <Section id="bond-types" title="Types of bonds" eyebrow="3.3.1 to 3.3.8">
        <p>
          A loan is fully defined by its principal, maturity and coupon. Each bond type below changes one of these (or adds a feature), and bonds are also grouped by issuer and credit quality.
        </p>
        <CompareTable
          head={["Type", "What is special", "Exam point"]}
          rows={[
            ["Zero-coupon (3.3.1)", "No coupons; issued at a discount, redeemed at par", "More interest rate risk (higher duration). T-bills, commercial paper and certificates of deposit are short-term zeros (money market, under 1 year). Long ones are deep discount bonds."],
            ["Floating-rate (3.3.2)", "Coupon resets to a benchmark, often every 6 months", "Lower price risk; helpful when rates rise. Cap and floor limit the coupon. Inverse floaters move opposite to the benchmark."],
            ["Convertible (3.3.3)", "Can become shares at a set ratio and price; compulsory or optional, fully or partly", "Lower coupon for the issuer; dilutes EPS and existing holders on conversion; investor gets debt income first and equity upside later."],
            ["Principal-protected note (3.3.4)", "Part in debt that matures to the principal; rest in equity, derivatives or commodities", "A synthetic product. Protection only if held to maturity, and the issuer's credit risk remains. Equity-linked and commodity-linked bonds are examples."],
            ["Inflation-protected (3.3.5)", "Principal and interest adjusted by an index ratio (WPI for the RBI's inflation-indexed bonds)", "Fixed real coupon on the adjusted principal; at maturity the higher of face or adjusted principal is paid. The 2013 retail bond used CPI, a 1.5% floor, 10 years."],
            ["Foreign currency (3.3.6)", "Issued in a currency other than the issuer's home currency", "Lower coupon, but the issuer bears currency risk (a stronger foreign currency costs more rupees to repay). A foreign currency convertible bond (FCCB) also gives the holder an option to convert it into the issuer's shares."],
            ["External / Euro bond, masala bond (3.3.7)", "Currency differs from the country where it is issued; a masala bond is rupee-denominated and issued abroad", "In a masala bond the currency risk shifts to the investor."],
            ["Perpetual (3.3.8)", "No maturity; periodic coupon; may be callable", "AT1 bonds of banks: subordinate to deposits and other bonds, coupon only from distributable profits, non-cumulative, convertible to equity on a pre-set event."],
          ]}
        />
        <BondTypes />
        <Trap
          title="A principal-protected note is as safe as a deposit."
          wrong="'My ₹ 100 is protected, so I cannot lose it.'"
          right="The protection is a promise by the issuer, and it holds only if you stay to maturity. If the issuer defaults, protection fails."
          why="Principal protection is not the same as the absence of credit risk."
        />
      </Section>

      <Section id="commodities" title="Commodity market terms" eyebrow="3.4.1 to 3.4.6">
        <p>
          The <b>spot price</b> is the price for immediate delivery, set by supply and demand. Exchanges publish it daily; it underlies the futures contracts and the final settlement price (FSP) used for cash settlement and in case of a delivery default by a seller. <b>Basis</b>, as this workbook defines it, is spot price − futures price. When futures trade above spot the market is in <b>contango</b>, which may reflect the cost of carrying the commodity; when futures trade below spot it is in <b>backwardation</b>, which may happen when near-term demand is strong or the commodity is in short supply. The <b>cost of carry</b> is what it costs to hold the commodity from today to the delivery date: storage, insurance, transport, financing and other costs. A fair futures price adds that carry to spot. Unlike financial instruments held in demat form, commodity futures are deliverable contracts: at expiry they settle by delivery of the commodity.
        </p>
        <p>
          Example in the workbook&apos;s simple-interest style: gold at ₹ 60,000 per 10 g, carry cost 8% a year, 3-month futures: F = 60,000 + 60,000 × 8% × 3/12 = 60,000 + 1,200 = ₹ 61,200. If the futures price is quoted at that level, basis is 60,000 − 61,200 = −₹ 1,200 and the market is in contango. The deeper treatment is in <Link className="underline" href="/nism-research-analyst/commodities-analysis">Commodities analysis</Link>.
        </p>
        <CarryCurve />
        <Callout kind="note" title="Sign of the basis">
          Some textbooks define basis as futures minus spot. Follow the workbook in this exam: spot minus futures. Contango then gives a negative basis and backwardation a positive one.
        </Callout>
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>Mixed questions on every part of the chapter, with the exam&apos;s negative marking. Work each numerical on paper, then read the worked solution.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Eight cards. Say the answer aloud before you flip.</p>
        <RecallCards
          cards={[
            { front: "Name the five values of an equity share.", back: "Face (label), book (net worth per share), market (today's price), replacement (cost to rebuild the assets), intrinsic (PV of future cash flows)." },
            { front: "Enterprise value formula (standalone)?", back: "Market cap + preferred capital + debt − cash and non-operating investments. Consolidated: also add non-controlling interest and subsidiary preferred and debt." },
            { front: "Why can two firms with the same market cap have different EV?", back: "EV includes debt and nets out cash. A buyer of the whole firm takes the debt: cap 1,000, debt 900, cash 60 gives EV 1,840." },
            { front: "Is P/BV below 1 always a bargain?", back: "No. The market may expect the assets to be written down or earnings to stay weak. Ask why the price is under book value before calling it cheap." },
            { front: "Market yields rise. A 10% bond issued at par now trades where?", back: "Below face value. Price and market yield move in opposite directions; the coupon is fixed, so the price adjusts." },
            { front: "Modified duration and what it predicts?", back: "Macaulay ÷ (1 + y). %ΔP ≈ −modified duration × Δy. Duration 6.0 and yields +0.5 point: about −3.0%." },
            { front: "Price of a ₹ 100 zero-coupon bond, 5 years, 8% yield?", back: "100 ÷ 1.08⁵ = ₹ 68.06. Duration equals maturity (5 years): the most rate-sensitive for its life." },
            { front: "Gold ₹ 60,000, carry 8% a year, 3-month futures: fair price and basis?", back: "F = 60,000 × (1 + 0.08 × 3/12) = ₹ 61,200. Basis = spot − futures = −₹ 1,200: contango (futures above spot)." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/relative-valuation", title: "Relative valuation", why: "P/E, P/BV, P/S and EV multiples become the working tools for comparing companies." },
            { href: "/nism-research-analyst/dcf-valuation", title: "DCF valuation", why: "Intrinsic value, cash flows and the discount rate are built out in full." },
            { href: "/nism-research-analyst/risk-return", title: "Risk and return", why: "Duration, holding period return and compounding return in portfolio context." },
            { href: "/nism-research-analyst/commodities-analysis", title: "Commodities analysis", why: "Spot, futures, carry and basis in a full commodity research view." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "Equity values", body: "Face (dividend base; changes only on split or consolidation), book (net worth ÷ shares), market, replacement, intrinsic. Intrinsic above price: undervalued." },
            { title: "Market cap and EV", body: "Market cap = price × outstanding shares. EV = cap + preferred + debt − cash and non-operating investments (+ NCI and subsidiary claims when consolidated)." },
            { title: "Equity multiples", body: "EPS = profit ÷ weighted shares; DPS = dividend % × face value; payout = DPS ÷ EPS; P/E = price ÷ EPS; P/S = price ÷ sales per share; P/BV = price ÷ book value per share." },
            { title: "Bond basics", body: "Coupon = % of face value, not the interest rate. Price moves opposite to market yield. Current yield = coupon ÷ price (ignores the future); YTM is the IRR and assumes hold-to-maturity and reinvestment at YTM; HPR is a raw total, realised yield is per year." },
            { title: "Duration", body: "Macaulay is the PV-weighted average time; modified = Macaulay ÷ (1 + y); %ΔP ≈ −D_mod × Δy. Higher with longer maturity, lower coupon, lower yield; shrinks over time." },
            { title: "Bond types", body: "Zero (discount, high duration), floater (resets, low price risk, cap/floor), convertible (lower coupon, dilution), PPN (credit risk remains), inflation-indexed (WPI, higher of face or adjusted), foreign currency (issuer bears FX), masala (investor bears FX), perpetual/AT1 (non-cumulative coupon)." },
            { title: "Commodities", body: "Spot for immediate delivery; basis = spot − futures; futures above spot is contango, below is backwardation; fair futures = spot + cost of carry; settled by delivery." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A company has 2 crore shares of face value ₹ 10, reserves of ₹ 180 crore and a market price of ₹ 140. Find book value per share and P/BV.",
            a: (
              <>
                Share capital = 2 crore × ₹ 10 = ₹ 20 crore. Net worth = 20 + 180 = ₹ 200 crore. Book value per share = 200 ÷ 2 = ₹ 100. P/BV = 140 ÷ 100 = 1.4x. Excel: =140/((20+180)/2).
              </>
            ),
          },
          {
            level: "Easy",
            q: "Distinguish between a coupon rate and an interest rate, and between face value and market price of a bond.",
            a: "The coupon rate is the fixed percentage of face value the issuer pays; the interest rate is the prevailing market rate for borrowing and lending, which the central bank influences. Face value is the principal the issuer repays at maturity and the base for coupons; the market price is what the bond trades at and moves inversely to market yields. The issuer owes only the face value at maturity whatever the traded price.",
          },
          {
            level: "Medium",
            q: "A 10-year, 8% annual-coupon bond of face value ₹ 1,000 trades at par. Yields rise to 9%. Estimate the price change using duration, then compare it with the true change.",
            a: (
              <>
                At 8%, Macaulay duration = 7.25 years, so modified duration = 7.25 ÷ 1.08 = 6.71. Approximation: −6.71 × 1 = −6.71%. True price at 9% = 80 × annuity factor + 1,000 ÷ 1.09¹⁰ = ₹ 935.82, a fall of 6.42%. Duration overstates the fall by 0.29 points because the price curve is convex. Excel: =PV(9%,10,−80,−1000).
              </>
            ),
          },
          {
            level: "Medium",
            q: "Price a 5-year zero-coupon bond of face value ₹ 100 at a yield of 8%. How does its duration compare with an 8% annual-coupon bond of the same maturity and yield?",
            a: (
              <>
                Price = 100 ÷ 1.08⁵ = ₹ 68.06 (Excel =100/(1+8%)^5). The zero&apos;s Macaulay duration is exactly 5 years because its only cash flow is at the end. The 8% coupon bond at par has a Macaulay duration of about 4.31 years, since coupons return some money earlier. So the zero is more sensitive to rate changes.
              </>
            ),
          },
          {
            level: "Hard",
            q: "An investor in a 10-year bond sells after three years. Why can neither YTM nor current yield describe the return, and which measure should be used?",
            a: "Current yield ignores the redemption value and all later cash flows. YTM assumes the bond is held to maturity and that all coupons are reinvested at the YTM, which also assumes a flat, unchanging yield curve. For a shorter hold, the return depends on the coupons, the actual reinvestment rate and the sale price. Holding period return totals these as a percentage of the cost but is not annualised; realised yield annualises and compounds it, so it is the right measure to compare with other annual returns.",
          },
          {
            level: "Hard",
            q: "Gold is at ₹ 60,000 per 10 g and cost of carry is 8% a year. The 3-month futures are quoted at ₹ 60,500. Find the fair futures price, the basis and the market state, and say what the gap suggests.",
            a: (
              <>
                Fair price = 60,000 × (1 + 0.08 × 3/12) = ₹ 61,200. Basis = spot − futures = 60,000 − 60,500 = −₹ 500, so futures are above spot: contango. The quoted futures sit ₹ 700 below the fair value implied by carry, so they look cheap relative to carry; the contango is smaller than the cost of carrying the metal. At expiry basis converges to zero. Excel: =60000*(1+8%*3/12).
              </>
            ),
          },
        ]}
      />
    </>
  );
}
