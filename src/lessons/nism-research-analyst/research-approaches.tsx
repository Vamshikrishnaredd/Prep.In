import Link from "next/link";
import { CompareTable, Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ActivePassiveSim, CrudeTransmission, DriverBoard, FourLenses, MosaicGame, NismDrill } from "./widgets/research-approaches";

const GOLD_DEMAND: [string, number][] = [
  ["Jewellery", 47],
  ["Investment", 24],
  ["Central banks", 23],
  ["Technology", 6],
];

function FourLensPicture() {
  const boxes: [number, number, string, string, string][] = [
    [10, 8, "Technical", "Price and volume", "#dbeafe"],
    [135, 8, "Fundamental", "Value and cash flow", "#dcfce7"],
    [10, 62, "Quantitative", "Data and rules", "#fef3c7"],
    [135, 62, "Behavioural", "Fear and greed", "#fce7f3"],
  ];
  return (
    <svg viewBox="0 0 260 116" className="h-auto w-full max-w-sm" role="img" aria-label="Four boxes: technical looks at price and volume, fundamental at value, quantitative at data, behavioural at fear and greed">
      {boxes.map(([x, y, t, s, fill]) => (
        <g key={t}>
          <rect x={x} y={y} width={115} height={46} rx={8} fill={fill} stroke="#a1a1aa" />
          <text x={x + 57} y={y + 20} textAnchor="middle" fontSize={13} fontWeight={700} fill="#18181b">
            {t}
          </text>
          <text x={x + 57} y={y + 36} textAnchor="middle" fontSize={10} fill="#3f3f46">
            {s}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Before you can analyse a share, you must decide what kind of question you are asking. Are you betting on the next few weeks, or buying a slice of a business for years? Are you reading charts, valuing cash flows, screening numbers or watching the crowd? This lesson is the map of the whole course: what each approach assumes, where it works, and where it fails. It also covers how commodity prices work and how they reach company profits. Later lessons go deep on each road.
      </Lead>

      <BigIdea
        hook="Every approach asks a different question about the same share: price, value, data or mind."
        because="A share price is made by people trading on information and emotion. Technical analysis reads what the price and volume did, fundamental analysis asks what the business is worth, quantitative analysis lets numbers and rules speak, and behavioural analysis asks what the crowd is feeling."
        mnemonic="P-V-D-M: Price, Value, Data, Mind."
      >
        <FourLensPicture />
      </BigIdea>

      <Section id="investing" title="Investing, trading and speculating" eyebrow="Basics">
        <p>
          <strong>Investing</strong> means committing money now to earn returns over a chosen horizon, after studying the safety (risk), income and growth potential of the asset. It is different from trading and speculation.
        </p>
        <CompareTable
          caption="The workbook’s contrast between a trader and an investor."
          head={["", "Trader / speculator", "Investor"]}
          rows={[
            ["Goal", "Earn the spread between buying and selling price", "Gain from the asset’s value rising"],
            ["Driven by", "Price patterns and anomalies, usually expected to correct within about 3 to 6 months, with no change in fundamental value", "Higher cash flow without a proportionate rise in risk, or lower risk without a proportionate fall in cash flow"],
            ["Horizon", "Short", "Longer"],
            ["Tools", "Charts, price patterns", "Thorough analysis of risk, income and growth"],
          ]}
        />
        <p className="mt-3">
          A <strong>speculator</strong> bets on short-term price moves based on a calculated guess. A speculator who leans on price patterns and charting is a <strong>chartist</strong>. If the whole buy-and-sell cycle is finished within one day, the person is a <strong>day trader</strong>. Investing is the harder job: it needs more rigour, at the level of a whole asset class or deep inside individual shares.
        </p>
        <SubHeading>Active and passive investing</SubHeading>
        <p>
          <strong>Active investing</strong> picks specific securities to buy or sell. It constantly checks every holding, selling what is priced above its intrinsic value (what the business is really worth) and buying what is priced below. It needs more effort and more transactions, and it aims to beat the return of the broader asset class. <strong>Passive investing</strong> holds a broad basket that represents the asset class, usually by buying every security in an index, and aims to earn what the asset class earns. The passive investor’s analysis stops at the asset class.
        </p>
        <p>
          Two terms are useful, although the workbook does not define them. <strong>Alpha</strong> is the return an active manager earns above the benchmark. <strong>Tracking error</strong> is how much the fund’s yearly return wanders from the index (the standard deviation of the yearly difference). An index fund tries to keep tracking error near zero; an active fund accepts a larger tracking error because that is the price of a chance at alpha.
        </p>
        <Formula
          tex={String.raw`V_n = P\,(1 + r - e)^{\,n}`}
          label="Value of a lump sum after fees (simple approximation)"
          where={[
            ["P", "amount invested"],
            ["r", "gross return a year, before fees"],
            ["e", "expense ratio, per year"],
            ["n", "number of years"],
          ]}
        >
          Break-even alpha for an active fund = active fee − index fee.
        </Formula>
        <QuickCheck
          kind="predict"
          question="Both funds earn 11% a year before fees. The index fund charges 0.2% and the active fund 1.7%, so the fee gap is 1.5%. After 20 years, the active fund’s final wealth is about…"
          options={["1.5% lower", "6% lower", "14% lower", "24% lower"]}
          answer={3}
          explanation="The gap compounds every year: (1.093 ÷ 1.108)^20 is about 0.76, so the active fund ends about 24% lower. The figure below shows why, and lets you find the alpha that closes the gap."
        />
        <ActivePassiveSim />
        <Trap
          title="“A 1.5% fee gap costs me about 1.5% of my wealth”"
          wrong="1.5% a year × 20 years = 30% of the gain, or just “about 1.5%” of the final amount."
          right="The gap compounds. ₹ 10 lakh at 11% gross: index fund (0.2% fee) ends at about ₹ 77.77 lakh, active fund with no alpha (1.7% fee) at about ₹ 59.21 lakh. That is 24% less."
          why="Each year’s fee is taken from a bigger and bigger pile, and the lost return would also have earned returns."
        />
      </Section>

      <Section id="research-role" title="The role of research" eyebrow="Basics">
        <p>
          A fundamental analyst does two jobs. <strong>Research</strong> means collecting the information needed to answer a question. <strong>Analysis</strong> means working through all the information to reach a conclusion. An annual report is rich, but it appears once a year and so goes stale. It also says little about the industry or the economy. So the analyst keeps researching all three levels.
        </p>
        <CompareTable
          head={["Type", "What it means", "Examples"]}
          rows={[
            ["Secondary research", "Using information that already exists", "Industry experts, reports from market research firms, studies of the economy, tracking competitors’ actions"],
            ["Primary research", "Gathering fresh information yourself", "Visiting the company’s facilities, talking to customers, suppliers, employees and others"],
          ]}
        />
        <SubHeading>Insider information versus mosaic analysis</SubHeading>
        <p>
          The work must never rely on <strong>insider information</strong>: price-sensitive information that the public does not have, held by a few people close to the company (or their relatives). It is material and non-public, and would affect an investor’s decision to buy or sell as soon as it is published. Whether something counts depends on three things: the <strong>source</strong> (how reliable), the <strong>impact</strong> and the <strong>certainty</strong>.
        </p>
        <p>
          The CEO describing an unannounced acquisition is insider information. An employee remarking that the purchase department is busier is not necessarily so: it is a small, uncertain hint. When an analyst assembles many such pieces, public and non-public, none decisive alone, into one insight, that is <strong>mosaic analysis</strong>, and it is acceptable. The analyst must always know whether a conclusion came from the mosaic or from one specific piece of non-public, price-sensitive information. The formal rules are in the <Link className="underline" href="/nism-research-analyst/ra-regulations">SEBI regulations lesson</Link>.
        </p>
        <MosaicGame />
        <Callout kind="tip" title="Exam shortcut">
          If a single fact would make a reasonable investor buy or sell the moment it became public, and it comes from someone inside, treat it as insider information. If it is a vague, uncertain hint that only adds one more brick to a wall, it is mosaic.
        </Callout>
      </Section>

      <Section id="approaches" title="Four approaches to analysing a share" eyebrow="Core">
        <SubHeading>Technical analysis</SubHeading>
        <p>
          Technical analysis assumes everything that could affect a share (fundamentals, the economy, sentiment) is already in the price. So it studies patterns in past <strong>price and volume</strong> to forecast direction. Practitioners are called technicians or chartists. Three elements matter: the history of prices shows the trend and its direction; volume shows how strong the trend is; and the time span shows over what period long-term factors play out.
        </p>
        <p>
          The chart marks <strong>support</strong> (a level with heavy buying interest) and <strong>resistance</strong> (heavy selling interest). A holder near resistance may book profit because the price tends to turn back there. If a support or resistance breaks on strong volume, the trend may have accelerated and the supply-demand balance has changed. A trend without volume behind it is weak. Charts include line, bar and candlestick charts, and <strong>moving averages</strong> smooth day-to-day noise to show the trend. Because business fundamentals rarely change quickly, the method is mostly used for short horizons; over the long term fundamentals change and past price trends become unreliable. The detail is in the <Link className="underline" href="/nism-research-analyst/technical-charts">technical charts</Link> and <Link className="underline" href="/nism-research-analyst/technical-indicators">technical indicators</Link> lessons.
        </p>
        <SubHeading>Fundamental analysis</SubHeading>
        <p>
          Fundamental analysis is built for the long term. A share is part-ownership of a company, so over time its value should follow the company’s profits and cash flows. If short-term moves push the price far from fair value, that is the opportunity: first estimate the fair price, then buy only if the market price is below intrinsic value, and sell or avoid if it is above. Profit comes from a good business bought at the right price. This stance contradicts the <strong>Efficient Market Hypothesis</strong>, which says prices already reflect all relevant information.
        </p>
        <p>The questions an analyst asks are the seven below, and they fall into three baskets.</p>
        <CompareTable
          head={["Question", "Basket"]}
          rows={[
            ["Is the cyclical and long-run macro trend helping the industry grow or shrink?", "Economic analysis"],
            ["How intense is competition, and can existing players thrive?", "Industry analysis"],
            ["How is the company placed against rivals?", "Company analysis"],
            ["What is its cost structure, and what happens to profit in different environments?", "Company analysis"],
            ["How strong is its financial position to fund growth or survive a crisis?", "Company analysis"],
            ["Can management spot and execute the right strategies and defend the business?", "Company analysis"],
            ["Does governance make the board and management act for shareholders?", "Company analysis"],
          ]}
        />
        <p className="mt-2">
          Each basket has its own lesson: <Link className="underline" href="/nism-research-analyst/economic-analysis">economic</Link>, <Link className="underline" href="/nism-research-analyst/industry-analysis">industry</Link> and <Link className="underline" href="/nism-research-analyst/company-analysis">company</Link> analysis.
        </p>
        <SubHeading>Quantitative research</SubHeading>
        <p>
          Fundamental research mixes numbers and judgement, but some analysts go purely quantitative, and the approach can be used inside both technical and fundamental analysis. In technical work the analyst studies the underlying data (the balance of up-moves and down-moves, volume and other measures) instead of reading charts. In company work the analyst hunts for financial and operating metrics that lead performance. At the simplest level, time series and regression of history extrapolate future earnings; more advanced econometric methods refine that. Analysts also project financial statements and growth, then use sensitivity analysis and simulations to see how valuations react to changed assumptions. The big limit: comparable data. Changing accounting standards and business models make history a poor guide to the present, so a purely quantitative approach is not often used for fundamental analysis.
        </p>
        <SubHeading>Behavioural approach</SubHeading>
        <p>
          Good decisions should follow the information, but real decisions are bent by <strong>behavioural biases</strong>. This school assumes prices drift above or below fair value because of the fear and greed of market participants. The well-documented biases are covered in the <Link className="underline" href="/nism-research-analyst/risk-return">risk and return lesson</Link>.
        </p>
        <FourLenses />
        <Trap
          title="“A price climbing on thin volume is a strong trend”"
          wrong="Price is up five days in a row, so the trend is strong whatever the volume."
          right="A trend should be accompanied by strong volume. Rising price on thin volume suggests weak conviction: the trend may fade."
          why="Volume is the evidence of how many people are willing to back the move."
        />
        <CompareTable
          caption="The four approaches side by side."
          head={["", "Technical", "Fundamental", "Quantitative", "Behavioural"]}
          rows={[
            ["Main input", "Price and volume history", "Economy, industry, company", "Metrics and statistics", "Market participants’ fear and greed"],
            ["Typical horizon", "Short", "Long", "Either", "Either"],
            ["Key limit", "Weak over long periods", "Needs a view on fair value", "History not comparable", "Needs a fair value to measure against"],
          ]}
        />
      </Section>

      <Section id="commodities" title="Fundamental analysis of commodities" eyebrow="Core">
        <p>
          The commodity version of fundamental analysis studies the economic, political and natural factors that move <strong>supply</strong> and <strong>demand</strong>. It also looks at seasonality, macro conditions, news, currencies, interest rates, weather, inventory and government intervention. A fuller treatment is in the <Link className="underline" href="/nism-research-analyst/commodities-analysis">commodities lesson</Link>.
        </p>
        <CompareTable
          head={["Supply factors", "Demand factors", "Macro indicators"]}
          rows={[
            ["Production from farms, wells and mines", "Global economic growth (GDP lifts demand for metals, energy and farm goods)", "Inflation (gold and silver act as an inflation hedge)"],
            ["Weather: floods, drought, cyclones", "Population growth and urbanisation", "Interest rates (higher rates strengthen the dollar and lower commodity prices)"],
            ["Government policy: tariffs, levies, trade limits, subsidies", "Substitution between commodities", "Trade balance and industrial data such as PMI and industrial production"],
            ["Geopolitics: sanctions, wars, trade disputes", "Seasonal demand (fuel in winter or summer, festive food)", ""],
            ["Input costs: energy, wages, technology", "Consumer preferences (organic food, renewables, electric vehicles)", ""],
          ]}
        />
        <SubHeading>Gold</SubHeading>
        <p>
          Gold is among the most widely traded commodities. It is seen as an inflation hedge and a safe haven: in economic turbulence, when equities, bonds and currencies slump, investors turn to it. The workbook says gold historically has an inverse relationship with stocks, bonds and currencies.
        </p>
        <div className="my-3 space-y-1.5" aria-label="Gold demand by sector, per the workbook">
          {GOLD_DEMAND.map(([name, v]) => (
            <div key={name}>
              <div className="flex justify-between text-xs text-zinc-600">
                <span>{name}</span>
                <span className="font-mono">{v}%</span>
              </div>
              <div className="h-3 rounded bg-zinc-100">
                <div className="h-3 rounded bg-amber-400" style={{ width: `${v}%` }} />
              </div>
            </div>
          ))}
          <p className="text-xs text-zinc-500">Demand shares per the workbook (they add to {GOLD_DEMAND.reduce((a, b) => a + b[1], 0)}%).</p>
        </div>
        <p>
          Per the workbook, the major gold producers are China, Australia, Russia, the USA and Canada, and the major consumers are China, India, the USA, Germany and Saudi Arabia.
        </p>
        <SubHeading>Crude oil</SubHeading>
        <p>
          Crude oil is called the lifeline of the global economy: it makes fuel, plastics, lubricants, naphtha and bitumen, so a supply-demand imbalance spreads as inflation worry. Its quality depends on <strong>density</strong> and <strong>sulphur content</strong>. <strong>WTI</strong> (West Texas Intermediate) is a high-quality U.S. crude traded on NYMEX, with an API gravity of 39.6 and sulphur of 0.24%. <strong>Brent</strong> is the pricing benchmark for crude from Europe and Africa; it comes from the North Sea and trades on ICE, with an API gravity of 38 and sulphur of 0.4%. The USA and OPEC+ (13 OPEC members plus Russia) control global supply. Per the workbook, the Middle East holds approximately 57% of known reserves, and OPEC holds almost 40% of the world’s crude, approximately 80% of proven reserves and exports 50% of oil sold. Major producers: USA, Russia, Saudi Arabia, Canada, Iraq. Major consumers: USA, China, India, Russia, Saudi Arabia.
        </p>
        <DriverBoard />
        <SubHeading>Two events that show the mechanisms</SubHeading>
        <p>
          <strong>April 2020.</strong> Per the workbook, WTI prices fell below zero on 20 April 2020. The reason was mechanical, not a sudden belief that oil was worthless:
        </p>
        <ol className="my-2 list-decimal space-y-1 pl-6">
          <li>The contract about to expire (May) required physical delivery of oil at Cushing, Oklahoma.</li>
          <li>Lockdowns had crushed demand across most of the world and restricted movement of oil.</li>
          <li>Holders of the contract did not want to take delivery, so they dumped it on the last days, and the price went negative.</li>
        </ol>
        <p>
          <strong>1973.</strong> Per the workbook, OPEC members raised oil prices fourfold, to almost $12 a barrel, and stopped exports to the United States, Japan and western Europe, which then consumed more than half the world’s oil. The lesson: when a concentrated supplier limits supply, big consumers suffer fast.
        </p>
        <Callout kind="pitfall" title="Do not memorise prices">
          The exam tests the causes (expiry plus physical delivery plus lockdown demand collapse; an OPEC price and export decision), not the quoted numbers. The figure above uses an illustrative index, not real prices.
        </Callout>
      </Section>

      <Section id="to-equities" title="From commodities to equities" eyebrow="Advanced">
        <p>
          Some listed companies use commodities as raw material. A rise in the commodity raises their input costs and squeezes the <strong>profit margin</strong> (profit as a share of sales), which tends to push the share down. A fall in the commodity helps margins and valuations. The reverse holds for producers of the commodity: rising crude helps oil producers but hurts airlines and logistics firms.
        </p>
        <p>
          Commodities are also global signals. Because they trade worldwide, a move in crude, gold or copper hints at demand and supply shifts, and equities, which are sensitive to growth, react. Falling copper, for instance, may signal slowing industrial demand, which drags down metal and infrastructure stocks.
        </p>
        <Formula
          tex={String.raw`\text{new margin} = \dfrac{\text{profit} - \text{input cost} \times \%\text{ rise}\times(1-\text{pass-through})}{\text{sales} + \text{pass-through}\times\text{input cost}\times\%\text{ rise}}`}
          label="Margin after an input price shock"
          where={[
            ["\\text{pass-through}", "share of the extra cost the company recovers by raising its prices"],
          ]}
        >
          With no pass-through, the denominator is just sales and profit falls by the full extra cost.
        </Formula>
        <QuickCheck
          kind="predict"
          question="Gagan Air (fictional) spends 30% of sales on fuel and earns an 8% operating margin. Crude rises 25% and the airline cannot raise fares at all. Its new operating margin is about…"
          options={["6%", "4%", "0.5%", "8%"]}
          answer={2}
          explanation="Extra cost = 30% × 25% = 7.5% of sales, so margin falls from 8% to 0.5%. Set the pass-through slider in the figure to 0% and crude to 100 to see it."
        />
        <CrudeTransmission />
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>
          Fact questions from every part of the chapter, plus fee, break-even and margin calculations and a short case-let. Wrong answers cost 0.25, as in the exam, so you may leave a question blank.
        </p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, answer in your head first, then rate yourself.</p>
        <RecallCards
          cards={[
            { front: "What alpha must an active fund earn to break even with an index fund?", back: "Active fee − index fee, before fees. With fees 1.7% and 0.2% it needs 1.5% a year just to tie." },
            { front: "Why does a 1.5% fee gap cost about 24% of final wealth over 20 years?", back: "Fees compound each year. At 11% gross: index 10.8% net vs active 9.3% net. ₹ 10 lakh grows to ₹ 77.77 lakh vs ₹ 59.21 lakh." },
            { front: "Three tests for whether information is insider (UPSI)?", back: "Source (how reliable), impact (would it move the price) and certainty. Mosaic analysis from many small pieces is allowed." },
            { front: "Which way do a weaker dollar, falling stocks and rate cuts push gold?", back: "All three push it up. Gold is a safe haven and inflation hedge, and the workbook says it moves inversely to stocks, bonds and currencies." },
            { front: "Is a price rise on thin volume a strong trend?", back: "No. A trend should come with strong volume. Without it the trend is weak and may fade." },
            { front: "Is technical analysis a good tool for long-term investing?", back: "Not really. Fundamentals change over the long run, so past price trends become unreliable. It suits short-term traders." },
            { front: "When does a fundamental investor buy, and what theory does that contradict?", back: "When market price is below intrinsic value. It contradicts the Efficient Market Hypothesis, which says prices already reflect all information." },
            { front: "Sales ₹ 1,000 cr, crude-linked cost ₹ 300 cr, profit ₹ 200 cr. Cost +10%, no price rise. New margin?", back: "Extra cost 30, profit 170, margin 17% (from 20%). Profit falls 15%." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/technical-charts", title: "Technical charts", why: "Support, resistance, trends and candlesticks, the tools of the technical lens." },
            { href: "/nism-research-analyst/company-analysis", title: "Company analysis", why: "Position, cost structure, finances and governance: the fundamental questions in depth." },
            { href: "/nism-research-analyst/commodities-analysis", title: "Commodities analysis", why: "The driver boards here, taken deeper." },
            { href: "/nism-research-analyst/risk-return", title: "Risk and return", why: "Where behavioural biases are covered in detail." },
            { href: "/nism-research-analyst/ra-regulations", title: "Research analyst regulations", why: "The formal rules behind the insider-information line." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Investing vs trading", body: "Investors gain from value growth over a longer horizon; traders and speculators from price patterns over a short one (a day trader closes the whole cycle in one day). Active aims to beat the asset class; passive buys the index to earn what the asset class earns." },
            { title: "Research and information", body: "Research collects information, analysis draws the conclusion. Primary research is first-hand (visits, customers, suppliers); secondary uses existing material. Insider information is material, non-public, from a close source, judged by source, impact and certainty. Mosaic analysis is acceptable." },
            { title: "Technical and fundamental", body: "Technical: price, volume and time span; support, resistance, moving averages; short-term; assumes all information is in the price. Fundamental: long-term value from profits and cash flows; buy below intrinsic value; contradicts EMH; baskets are economic, industry and company." },
            { title: "Quantitative and behavioural", body: "Quantitative uses data in both technical and fundamental work, but past data is hard to compare because accounting standards and business models change. Behavioural: fear and greed push prices from fair value." },
            { title: "Commodities", body: "Supply: production, weather, policy, geopolitics, input costs. Demand: growth, population and urbanisation, substitution, seasons, preferences. Macro: inflation, interest rates, PMI and industrial data. Gold is a safe haven; crude quality is density plus sulphur; WTI on NYMEX, Brent on ICE." },
            { title: "Commodity to equity", body: "Higher input prices cut margins of companies that use them; producers gain. Commodity moves also signal global demand (falling copper hints at slowing industry)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "How does an investor differ from a trader or speculator?",
            a: "An investor commits money for a chosen horizon expecting the asset’s value to grow, after studying risk, income and growth. A trader or speculator expects to profit from short-term price patterns, often without any change in fundamental value, and the horizon is short (a day trader finishes within one day).",
          },
          {
            level: "Easy",
            q: "An analyst’s colleague at a supplier mentions the purchase team of a listed company is unusually busy. Is this insider information?",
            a: "Not necessarily. It is a vague, uncertain hint with low impact, so it can be one piece of a mosaic. Insider information is material, non-public price-sensitive information from someone close to the company, judged by source, impact and certainty (for example the CEO describing an unannounced acquisition).",
          },
          {
            level: "Medium",
            q: "Why is technical analysis seen as less suitable for long-term investing, and why do fundamental analysts reject the Efficient Market Hypothesis?",
            a: "Technical analysis reads past price and volume, and fundamentals change over the long run, so past price trends become unreliable; it is best for short horizons. Fundamental analysts believe a share’s long-run value follows profits and cash flows and that prices can drift from it, which contradicts the Efficient Market Hypothesis, which says prices already reflect all relevant information.",
          },
          {
            level: "Medium",
            q: "The U.S. dollar weakens, stocks fall in a bear market and a central bank cuts interest rates. What is the likely direction of gold and why?",
            a: "Up. Per the workbook’s driver table, a weaker dollar, a bear stock market and lower interest rates are each positive for gold. Gold is a safe haven and inflation hedge that tends to move inversely to stocks, bonds and currencies, and lower rates lower the cost of holding it. In practice drivers can offset each other, so this is a direction, not a forecast.",
          },
          {
            level: "Hard",
            q: "₹ 10 lakh is invested for 15 years. The market returns 10% a year. The index fund charges 0.2%. An active fund earns 0.5% a year alpha before fees and charges 1.5%. Compare the final values.",
            a: "Index fund net return = 10 − 0.2 = 9.8%, so value = 10 × 1.098^15 = ₹ 40.65 lakh. Active net return = 10 + 0.5 − 1.5 = 9.0%, so value = 10 × 1.09^15 = ₹ 36.42 lakh. The index fund ends ₹ 4.22 lakh ahead. Break-even alpha is 1.5 − 0.2 = 1.3%, and 0.5% falls short of it. Excel: =FV(0.098,15,0,-10) and =FV(0.09,15,0,-10).",
          },
          {
            level: "Hard",
            q: "Rangoli Paints (fictional) has sales of ₹ 1,000 crore, crude-linked raw materials of ₹ 300 crore and other costs of ₹ 500 crore. Raw material prices rise 10% and it cannot raise prices. Find the new margin and the fall in profit.",
            a: "Base profit = 1,000 − 300 − 500 = ₹ 200 crore, a 20% margin. Extra cost = 300 × 10% = ₹ 30 crore. New profit = ₹ 170 crore, margin = 170 ÷ 1,000 = 17%. Profit falls 30 ÷ 200 = 15%, even though costs rose only 10% of the raw material bill: a small input move hits profit hard because profit is a thin slice of sales. Excel: =(1000-300*1.1-500)/1000.",
          },
        ]}
      />
    </>
  );
}
