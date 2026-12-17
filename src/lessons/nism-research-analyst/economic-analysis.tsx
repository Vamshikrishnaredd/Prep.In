import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  BopBuilder,
  CostSqueeze,
  CyclePhases,
  FinalGoodsCounter,
  FiscalCalc,
  GdpBuilder,
  InflationBasket,
  LendableFunds,
  NismDrill,
  PolicySimulator,
  RupeeImpact,
  SourceMatch,
  TrendSort,
  TrendsLab,
} from "./widgets/economic-analysis";

function ChainPicture() {
  return (
    <svg viewBox="0 0 240 100" className="h-auto w-full max-w-sm" role="img" aria-label="The economy feeds the industry, which feeds the company">
      <rect x="4" y="28" width="62" height="44" rx="8" fill="#e8f0fe" stroke="#4285f4" />
      <text x="35" y="48" textAnchor="middle" fontSize="11" fill="#1a3a8a">Economy</text>
      <text x="35" y="62" textAnchor="middle" fontSize="9" fill="#1a3a8a">G I R F X</text>
      <rect x="89" y="28" width="62" height="44" rx="8" fill="#fff4e0" stroke="#f29900" />
      <text x="120" y="54" textAnchor="middle" fontSize="11" fill="#7a4a00">Industry</text>
      <rect x="174" y="28" width="62" height="44" rx="8" fill="#e6f4ea" stroke="#34a853" />
      <text x="205" y="54" textAnchor="middle" fontSize="11" fill="#0d5a24">Company</text>
      <line x1="66" y1="50" x2="87" y2="50" stroke="#555" strokeWidth="2" />
      <polygon points="87,45 87,55 93,50" fill="#555" />
      <line x1="151" y1="50" x2="172" y2="50" stroke="#555" strokeWidth="2" />
      <polygon points="172,45 172,55 178,50" fill="#555" />
      <text x="120" y="92" textAnchor="middle" fontSize="9" fill="#555">top down: read the weather first</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A company can run well and still see its profits swing because the economy around it changed: interest rates moved, prices rose, the rupee fell. Economic analysis is the first, top-down layer of research. It tells you whether the weather is helping or hurting before you judge any one firm. This chapter defines the main economic variables, shows how policy moves them, and teaches how to separate long-term, cyclical and seasonal patterns. Industry and company work comes next, in{" "}
        <Link href="/nism-research-analyst/industry-analysis" className="font-medium text-blue-700 underline">industry analysis</Link>.
      </Lead>

      <BigIdea
        hook="Read the economy’s weather (growth, inflation, interest rates, fiscal stance, the rupee) before you judge any one company."
        because="Policy and prices change what every business sells, pays and borrows. The same company looks strong in an expansion and weak in a recession, so you must know where the economy stands."
        mnemonic="G-I-R-F-X: Growth, Inflation, Rates, Fiscal, FX (the exchange rate)."
      >
        <ChainPicture />
      </BigIdea>

      <Section id="micro-macro" title="Microeconomics and macroeconomics" eyebrow="Basics">
        <p>
          Economics studies how people choose when resources are limited. It starts from a simple assumption: people are rational, they have goals, and they face trade-offs. Spending on one thing means giving up another. Two branches matter for this exam.
        </p>
        <CompareTable
          head={["", "Microeconomics (5.1)", "Macroeconomics (5.2)"]}
          rows={[
            ["Looks at", "Individual households and firms", "The whole economy: “the big picture”"],
            ["Key question", "How are prices, output and profits set by demand and supply?", "What drives total output, prices, jobs, saving and investment?"],
            ["Typical topics", "Consumer choice, theory of the firm, market structures", "GDP, inflation, unemployment, saving rate, investment rate"],
            ["Used for", "Understanding consumers, producers and resource markets", "Helping governments and central bankers set policy for stable long-run growth"],
          ]}
        />
        <p>
          Microeconomics also covers the <strong>theory of the firm</strong>: how a company chooses inputs, output and prices to raise profit. Macroeconomics goes further: it also explains international trade, the balance of payments and exchange rates, and how economies are linked to each other.
        </p>
        <Callout kind="definition" title="Two levers of macro policy">
          The government pulls the <strong>fiscal</strong> lever (taxes and spending). The central bank pulls the <strong>monetary</strong> lever (money supply and interest rates). Together they are the two major influencers of economic policy. The economist John Maynard Keynes, in <em>The General Theory of Employment, Interest and Money</em>, gave macroeconomic analysis its modern importance.
        </Callout>
        <QuickCheck
          question="Which of these is a macroeconomic question?"
          options={["How does a bakery decide its bread price?", "Why did overall prices in the country rise this year?", "Which brand of tea does one family buy?", "How many workers does one factory hire?"]}
          answer={1}
          explanation="Overall prices, total output and national unemployment are aggregates, so they are macro. The other three are about single households or firms."
        />
      </Section>

      <Section id="national-income" title="National income, saving and investment" eyebrow="5.3.1 and 5.3.2">
        <SubHeading>GDP, GNP and the gap between them</SubHeading>
        <p>
          <strong>GDP</strong> (gross domestic product) is the market value of all goods and services produced inside a country’s borders, whoever owns the producer. <strong>GNP</strong> (gross national product) is the value produced by the country’s own residents, wherever they work in the world. The bridge is <strong>net factor income from abroad (NFIA)</strong>: income residents receive from abroad minus income paid to non-residents.
        </p>
        <Formula tex={String.raw`\text{GNP} = \text{GDP} + \text{NFIA}`} />
        <Callout kind="note" title="A loose phrase in the workbook">
          The workbook says aggregate demand is “sometimes referred to as GNP”. That is loose wording. For the exam, remember the clean definitions above: GDP counts output inside the border and GNP counts output by residents.
        </Callout>
        <SubHeading>Three ways to count the same total</SubHeading>
        <ul className="ml-5 list-disc space-y-1">
          <li><strong>Product method:</strong> add the output of agriculture, industry and services, counting only <em>final</em> goods (goods bought for use, not as inputs to something else).</li>
          <li><strong>Income method:</strong> add everyone’s income: wages and salaries (employees), fees (professionals), profits including undistributed profits (entrepreneurs) and return and rent (investors).</li>
          <li><strong>Expenditure method:</strong> add what is spent: private consumption, government spending, gross capital formation and net exports.</li>
        </ul>
        <p>In practice the three give similar answers, with small gaps from errors in the statistics.</p>
        <Formula
          tex={String.raw`\text{GDP} = C + I + G + (X - M)`}
          where={[
            ["C", "private consumption"],
            ["I", "gross capital formation (investment)"],
            ["G", "government spending"],
            ["X - M", "net exports: exports minus imports"],
          ]}
        />
        <FinalGoodsCounter />
        <Trap
          title="Nominal GDP growth is the growth of the economy"
          wrong="Nominal GDP rose 9.2%, so the economy produced 9.2% more goods and services."
          right="If prices (the deflator) rose 5%, real output grew only 1.092 ÷ 1.05 − 1 = 4.0%."
          why="Nominal GDP is measured at current prices, so it also grows when prices rise. Real GDP strips the price effect out: real GDP = nominal GDP ÷ deflator × 100."
        />
        <QuickCheck
          kind="predict"
          question="Nominal GDP grows 9.2% in a year and the GDP deflator (price level) rises 5%. About how fast did real output grow?"
          options={["About 14%", "About 9%", "About 4%", "About 0%"]}
          answer={2}
          explanation="Growth in volume is roughly nominal growth minus price growth, and exactly 1.092 ÷ 1.05 − 1 = 4.0%. Build it yourself in the figure below, on the ‘Nominal vs real’ tab."
        />
        <GdpBuilder />
        <Callout kind="tip" title="In Excel">
          Real GDP: <code>=B2/B3*100</code> (nominal ÷ deflator × 100). Growth: <code>=B4/B1-1</code>. Per capita: <code>=B2*1000/B5</code> if GDP is in ₹ thousand crore and population in crore.
        </Callout>
        <SubHeading>Why national income matters</SubHeading>
        <ul className="ml-5 list-disc space-y-1">
          <li><strong>Welfare and growth.</strong> Several years of data show whether the economy is growing or shrinking. <strong>Per capita income</strong> = national income ÷ population, and it is the better guide to living standards, because national income can rise while per capita income falls if population grows faster.</li>
          <li><strong>Distribution.</strong> The income method shows who earns what; the product method shows which sector contributes most and how fast each sector grows.</li>
          <li><strong>Policy support.</strong> Saving, consumption and investment figures guide fiscal and monetary decisions.</li>
        </ul>
        <SubHeading>Saving and investment</SubHeading>
        <p>
          <strong>Saving</strong> is income minus expenses. It is measured for three groups: <strong>personal</strong> savings (individuals), <strong>corporate</strong> savings (undistributed profits) and <strong>public</strong> savings (government; rare, because governments usually run deficits). Individuals and companies together are the <em>private</em> sector. National saving is personal plus corporate plus public.
        </p>
        <p>
          Saving is not investment. Saving becomes investment when it is channelled to companies or the government through instruments such as equity and bonds, so that someone puts it to productive use. Governments and central banks therefore try to build efficient financial markets: many products, easy conversion, simple and safe dealing, low cost and transparency. More saving, and more of it turned into investment, is good for the economy.
        </p>
      </Section>

      <Section id="prices" title="Inflation, interest rates and unemployment" eyebrow="5.3.3 and 5.3.4">
        <SubHeading>What inflation is</SubHeading>
        <p>
          <strong>Inflation</strong> is a general rise in the price level that erodes the purchasing power of money. If you put ₹ 1,000 in a drawer, it is still ₹ 1,000 a year later, but if prices rise 25% it buys only what ₹ 800 bought before (1,000 ÷ 1.25).
        </p>
        <CompareTable
          head={["Cause", "What happens", "Typical fix"]}
          rows={[
            [<strong key="d">Demand-pull</strong>, "Demand is more than the available supply, so prices are pulled up", "Reduce demand or raise supply"],
            [<strong key="c">Cost-push</strong>, "Input costs rise, so firms raise prices", "Raise supply or ease the cost pressure"],
          ]}
        />
        <SubHeading>CPI and WPI</SubHeading>
        <p>
          Economists fix a <em>basket</em> of goods that people generally consume and track its price. At the retail level this is the <strong>Consumer Price Index (CPI)</strong>; at the wholesale level it is the <strong>Wholesale Price Index (WPI)</strong>. Both give a trend in inflation that feeds government and central bank decisions. Because their baskets and weights differ, they rarely show the same rate.
        </p>
        <Formula tex={String.raw`\text{Inflation} = \frac{\text{Index now}}{\text{Index a year ago}} - 1`} />
        <InflationBasket />
        <Callout kind="tip" title="In Excel">
          Weighted index: <code>=SUMPRODUCT(weights, 1+changes)</code> with weights as fractions. Inflation: <code>=B2/B1-1</code>.
        </Callout>
        <SubHeading>Inflation, interest rates and business</SubHeading>
        <p>
          Interest rates and inflation are tied together. Higher inflation calls for higher rates to make people save; people then spend less, so consumption falls. Higher rates also raise the cost of capital for companies, which cuts investment and can slow the economy. <strong>Real estate and autos</strong> feel this most, because middle-class buyers finance their purchases with loans. High inflation also eats into discretionary income, so demand weakens across the board.
        </p>
        <p>
          Policy does not always work cleanly. In the early 2010s the RBI raised rates to cool inflation, but food prices stayed high and the result was weaker than hoped, a reminder that one tool cannot fix every source of inflation.
        </p>
        <CostSqueeze />
        <SubHeading>Unemployment</SubHeading>
        <p>
          The <strong>unemployment rate</strong> is the share of people who are eligible and willing to work but have no job. It rises in a slowdown and falls in an expansion, when production climbs and more jobs appear. Jobs mean income, income means spending, and spending feeds growth; the loop runs in reverse in hard times.
        </p>
      </Section>

      <Section id="policy" title="Fiscal and monetary policy" eyebrow="5.3.6 and 5.3.7">
        <SubHeading>Fiscal policy: taxes and spending</SubHeading>
        <p>
          <strong>Fiscal policy</strong> is everything the government does with its revenue and spending. Its income comes mainly from taxes, plus interest and dividends on its investments (for example, dividends from public sector companies). Its spending covers education, health, police and defence, interest on borrowing, administration and welfare. Changing taxes or spending shifts demand, supply, saving and investment.
        </p>
        <Formula tex={String.raw`\text{Fiscal deficit} = \text{Total expenditure} - \text{Total receipts (excluding borrowing)}`}>
          Usually quoted as a percentage of GDP. The gap is bridged by market borrowing, short and long term.
        </Formula>
        <p>
          A large deficit means heavy government borrowing. That pushes up interest rates and makes it harder for companies to raise funds, an effect called <strong>crowding out</strong>. High rates hurt growth.
        </p>
        <CompareTable
          head={["Fiscal stance", "When used", "What the government does", "Budget result"]}
          rows={[
            [<strong key="n">Neutral</strong>, "Income and spending in balance", "No major change needed", "Roughly balanced"],
            [<strong key="e">Expansionary</strong>, "Recession or slow economy", "Spends more and taxes less, leaving more money with people and firms", "Fiscal deficit"],
            [<strong key="c">Contractionary</strong>, "Inflation, overheating, heavy debt", "Spends less and taxes more, so people and firms spend less", "Fiscal surplus"],
          ]}
        />
        <FiscalCalc />
        <Callout kind="tip" title="In Excel">
          <code>=(B2-B1)</code> for the deficit with expenditure in B2 and receipts in B1; <code>=(B2-B1)/B3*100</code> for the percentage of GDP.
        </Callout>

        <SubHeading>Monetary policy: money and rates</SubHeading>
        <p>
          <strong>Monetary policy</strong> is run by the central bank (the RBI). It manages the money supply, interest rates and so inflation, to support growth and price stability. It is <strong>expansionary</strong> when it increases the money supply and cuts rates to push the economy up, and <strong>contractionary</strong> when it slows money supply growth and raises rates to cool a hot economy.
        </p>
        <CompareTable
          head={["Tool", "What it is (workbook definition)", "Raise it and..."]}
          rows={[
            [<strong key="r">Repo rate</strong>, "The central bank lends to banks against approved securities, with a promise to resell them later. Very short term.", "Borrowing from the central bank costs more: tighter"],
            [<strong key="rr">Reverse repo rate</strong>, "The central bank borrows money from banks against securities.", "Banks earn more by parking money with the central bank: less liquidity in the market"],
            [<strong key="b">Bank rate</strong>, "The central bank lends to commercial banks without collateral, for the medium to long term or emergencies.", "Credit gets dearer: tighter"],
            [<strong key="cr">CRR</strong>, "Minimum share of deposits that banks hold as cash with the central bank.", "Banks have less to lend: tighter"],
            [<strong key="s">SLR</strong>, "Minimum share of deposits that banks hold in cash equivalents such as gold and government securities.", "Less is free for loans: tighter"],
          ]}
        />
        <Trap
          title="Rate hikes help every part of the market"
          wrong="Higher rates fight inflation, and a calmer economy is good news for all assets, bonds included."
          right="A rate rise lowers the price of existing bonds, raises companies’ funding costs, lowers equity valuations and hits loan-driven sectors like real estate and autos."
          why="Existing bonds pay a fixed coupon, so when new bonds pay more, old ones must fall in price. Discounting future profits at a higher rate also lowers their present value."
        />
        <QuickCheck
          kind="predict"
          question="The central bank raises its policy rates. What happens to the price of an existing government bond that pays a fixed 7% coupon?"
          options={["It rises", "It falls", "It stays the same", "It depends only on the coupon date"]}
          answer={1}
          explanation="New bonds will pay more, so old fixed-coupon bonds are worth less. Move the tool in the figure below and read the bond price."
        />
        <PolicySimulator />
        <LendableFunds />
        <Callout kind="pitfall" title="Fixing one problem can cause another">
          There is no sure-shot formula. Stimulating a weak economy by adding money, spending more or cutting taxes risks pushing inflation up. Cooling a hot economy with higher taxes or less spending can leave slower growth and higher unemployment later. The same action may also work differently in different economies, depending on their GDP mix and demographics.
        </Callout>
        <QuickCheck
          question="The economy is overheating and inflation is high. Which stance fits both the government and the central bank?"
          options={["Expansionary fiscal, expansionary monetary", "Contractionary fiscal, contractionary monetary", "Expansionary fiscal, contractionary monetary", "No change is ever needed"]}
          answer={1}
          explanation="To cool demand, the government spends less and taxes more (contractionary fiscal), and the central bank slows money growth and raises rates (contractionary monetary)."
        />
      </Section>

      <Section id="external" title="Foreign capital, the balance of payments and globalisation" eyebrow="5.3.5, 5.3.8 and 5.3.9">
        <SubHeading>FDI and FPI (5.3.5)</SubHeading>
        <CompareTable
          head={["", "FDI (Foreign Direct Investment)", "FPI (Foreign Portfolio Investment)"]}
          rows={[
            ["Nature", "Active: the investor takes part in decisions and drives the business", "Passive: buys equity or bonds in the market with no say in management"],
            ["Time horizon", "Long-term, stable capital", "Can leave at any time: “hot money”"],
            ["Brings", "Jobs, new technology, managerial skills, new products and services", "Funds and market liquidity; limits apply to holdings in Indian companies’ paid-up capital"],
            ["Risk to the economy", "Low", "Sudden exits can create systemic risk"],
          ]}
        />
        <SubHeading>Balance of payments (5.3.8)</SubHeading>
        <p>
          <strong>International trade</strong> is a country’s total trade with the rest of the world. The <strong>balance of payments (BOP)</strong> records all its transactions with the world. In the older layout it has two accounts:
        </p>
        <ul className="ml-5 list-disc space-y-1">
          <li><strong>Current account:</strong> revenue-type transactions: exports and imports of goods and services, plus interest, dividends and other transfers. Imports above exports give a <strong>current account deficit (CAD)</strong>; exports above imports give a surplus.</li>
          <li><strong>Capital account:</strong> capital flows: FDI, FPI, loans and grants.</li>
        </ul>
        <p>
          In theory the two should offset each other, but that seldom happens. The newer IMF <strong>BPM6</strong> layout keeps the current account as it was, but splits the rest: the <strong>capital account</strong> now holds non-produced, non-financial assets (patents, rights, land, natural resources) and capital transfers, while FDI, portfolio flows, derivatives, long-term debt and reserve asset transactions move to the <strong>financial account</strong>. Add the current, capital and financial accounts and errors and omissions, and the total equals the change in the reserve asset position, meaning forex reserves rise or fall.
        </p>
        <Callout kind="intuition" title="Why a deficit matters">
          A country running CADs year after year needs capital inflows to match, or it must draw down its foreign currency reserves. Either way, markets can lose confidence and the currency weakens. A weak currency makes imports (capital goods, oil and other commodities) dearer, makes foreign borrowing costlier and cuts the country’s credit standing. It also makes exports more competitive, which can narrow the deficit over time. Strong FDI and portfolio inflows can offset the CAD and protect the currency.
        </Callout>
        <p>
          The workbook also links a wide deficit to weak trade competitiveness or excess consumption. In the exam, treat a large CAD, not the fiscal deficit, as the item that weakens the currency.
        </p>
        <BopBuilder />
        <Trap
          title="A weaker rupee is bad for every business"
          wrong="The rupee fell from 80 to 90 per US$, so every company is worse off."
          right="Exporters earn more rupees (US$ 500 million: ₹ 4,000 crore becomes ₹ 4,500 crore), while importers pay more (US$ 400 million of crude: ₹ 3,200 crore becomes ₹ 3,600 crore)."
          why="The effect depends on whether the company’s sales or its costs are in foreign currency."
        />
        <RupeeImpact />
        <SubHeading>Globalisation (5.3.9)</SubHeading>
        <p>
          <strong>Globalisation</strong> is the freedom of individuals and firms to produce anything anywhere and sell it anywhere. People and capital flow to where they are used best. No country is forced to open up; each decides after weighing the advantages.
        </p>
        <CompareTable
          head={["Positives", "Negatives"]}
          rows={[
            ["Resources go where they earn the most", "Competition lets jobs move to the most competitive countries; weaker economies can lose out"],
            ["Developing economies learn, get new products and technology", "Problems spread: the 2008 US credit crisis hit the whole world"],
            ["Consumers gain from competition: more innovation, prices kept in check", "Developed countries gain first and negotiate hard, so developing ones need strong political will"],
            ["More choice of foreign art, films, music, food and clothing", "Cultural traditions may erode; ESG issues turn into business issues"],
          ]}
        />
      </Section>

      <Section id="role" title="Why an analyst studies the economy" eyebrow="5.4">
        <p>
          Fundamental analysis asks whether a business will grow or shrink. That depends on how well it is run, but also on the outside environment. Economic analysis shows that environment and how it may affect a given business. Each indicator answers one question:
        </p>
        <CompareTable
          head={["Indicator", "What the analyst learns"]}
          rows={[
            ["GDP growth rate", "Is the economy growing or shrinking?"],
            ["Monetary and fiscal policy", "Do policies support further growth?"],
            ["Interest rates, inflation, public spending, fiscal deficit", "Where policy is heading next"],
            ["Low inflation in a slowing economy", "There is room for the central bank to cut rates and add liquidity"],
            ["Fiscal deficit numbers", "Whether the government has room to raise public spending"],
          ]}
        />
        <p>
          With that picture, the analyst can judge how the economy’s likely path will affect the specific industry being studied, which is the next chapter’s task.
        </p>
      </Section>

      <Section id="trends" title="Secular, cyclical and seasonal trends" eyebrow="5.5">
        <p>
          Not every move in a series means the same thing. The workbook sorts trends by their length.
        </p>
        <CompareTable
          head={["Trend", "Length (workbook)", "What it is", "Example"]}
          rows={[
            [<strong key="s">Secular</strong>, "Long term; about once in 7 to 10 years", "A lasting change in what is consumed or how it is made. Driven by technology, culture, demography, consumer tastes. Often bends an industry’s life cycle.", "Offices going digital: less paper and ink, more digital spending"],
            [<strong key="c">Cyclical</strong>, "Medium term; about 2 to 6 years", "Swings that reverse and return, affecting the quantity consumed", "Economic, commodity and inventory cycles"],
            [<strong key="se">Seasonal</strong>, "Annual", "Highly predictable pattern tied to weather or farming", "Farm output rising near harvest"],
          ]}
        />
        <TrendsLab />
        <TrendSort />
        <SubHeading>The economic cycle</SubHeading>
        <p>
          The <strong>economic cycle</strong> is the path an economy follows from expansion to recession and back, in four phases: <strong>expansion, slowdown, recession, recovery</strong>. Phase lengths cannot be predicted. Knowing the phase helps an analyst form a medium-term view of an industry’s sales volumes and prices.
        </p>
        <CyclePhases />
        <SubHeading>Commodity and inventory cycles</SubHeading>
        <ul className="ml-5 list-disc space-y-1">
          <li>
            <strong>Commodity cycle.</strong> Prices of hard commodities rise and fall in cycles, usually following the economic cycle (up in expansions, down in recessions), though sometimes independently. High prices tempt suppliers to add capacity; more supply pulls prices down; high-cost producers then close capacity; supply shrinks and prices rise again.
          </li>
          <li>
            <strong>Inventory cycle.</strong> Short cycles inside a commodity cycle, caused by stock adjustments. Customers with plenty of stock buy less, so suppliers’ stocks pile up and prices fall. After a downturn, customers who ran stocks down may need to buy quickly when demand picks up a little, which lifts prices. Understanding it helps forecast near-term demand and prices for a business’s inputs and outputs. The workbook cites the April 2020 crude oil futures collapse, when a stock glut briefly pushed futures negative.
          </li>
        </ul>
        <SubHeading>Seasonality</SubHeading>
        <p>
          Seasonal swings are predictable, so analysts must allow for them. Economists use <strong>seasonally adjusted</strong> growth rates. A simpler tool is <strong>year-over-year (YoY) growth</strong>: compare a quarter with the same quarter a year earlier, on the assumption that the same factors act on that quarter each year. Turn on the YoY chart in the figure above to see the seasonal pattern cancel.
        </p>
        <QuickCheck
          question="A firm’s sales are always highest in the festival quarter. To judge this year’s festival quarter fairly, an analyst should compare it with:"
          options={["The previous quarter", "The same quarter last year", "The year’s lowest quarter", "A guess about the next quarter"]}
          answer={1}
          explanation="The previous quarter has a different seasonal level. The same quarter a year earlier faces the same seasonal factors, so the comparison isolates real change."
        />
      </Section>

      <Section id="sources" title="Where the data comes from" eyebrow="5.6">
        <p>
          Four main sources of economic information are named: <strong>government websites</strong>; <strong>regulators’ websites</strong> (SEBI, RBI, the Ministry of Finance and others); <strong>published economic research reports</strong>; and the <strong>Economic Survey</strong>. Use primary, official sources for data, and use research reports for forecasts and opinions.
        </p>
        <SourceMatch />
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>Mixed questions on the whole chapter, including case-lets. Wrong answers cost 0.25 marks.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer aloud, then check.</p>
        <RecallCards
          cards={[
            { front: "GDP by the expenditure method? And GNP?", back: "GDP = C + I + G + (X − M). Imports are subtracted. GNP = GDP + net factor income from abroad." },
            { front: "How do you get real GDP from nominal GDP?", back: "Real = nominal ÷ deflator × 100. Example: 1,092 ÷ 105 × 100 = 1,040." },
            { front: "Fiscal deficit: formula and how it is bridged?", back: "Total expenditure − total receipts (excluding borrowing), quoted as % of GDP. Bridged by market borrowing, which can push interest rates up." },
            { front: "Why do old bond prices fall when the central bank raises rates?", back: "New bonds pay more, so old fixed-coupon bonds must drop in price. Equity valuations and loan-driven sectors (real estate, autos) also suffer." },
            { front: "Why do CPI and WPI differ?", back: "CPI is retail, WPI is wholesale. Different baskets and weights give different inflation rates." },
            { front: "Is FPI money as stable as FDI?", back: "No. FDI is active, long term and brings skills. FPI is passive and can leave fast (hot money)." },
            { front: "Order of the economic cycle?", back: "Expansion → slowdown → recession → recovery. Inflation peaks near the top. Low inflation in a recession lets the central bank loosen." },
            { front: "Rupee moves 80 → 90 per US$: exporter earning US$ 500 million?", back: "Rupee revenue goes from ₹ 4,000 crore to ₹ 4,500 crore, up ₹ 500 crore. Exporters gain; importers lose." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/industry-analysis", title: "Industry analysis", why: "Next step down the top-down chain: how the economy’s path hits one industry, and where secular trends reshape it." },
            { href: "/nism-research-analyst/commodities-analysis", title: "Commodities analysis", why: "Commodity and inventory cycles return there, with demand, supply and prices." },
            { href: "/nism-research-analyst/dcf-valuation", title: "DCF valuation", why: "Interest rates and growth feed the discount rate and the growth assumptions." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "National income", body: "GDP: output inside the border. GNP = GDP + NFIA. Three methods: product (final goods), income, expenditure (C + I + G + X − M). Per capita = national income ÷ population. Real = nominal ÷ deflator × 100." },
            { title: "Saving and prices", body: "National saving = personal + corporate + public. Saving is not investment until it is channelled into equity, bonds and so on. Inflation: demand-pull or cost-push; CPI is retail, WPI is wholesale. Higher rates hit real estate and autos hardest." },
            { title: "Policy", body: "Fiscal (government): deficit = expenditure − receipts excluding borrowing; expansionary means more spending, lower taxes, deficit; contractionary means a surplus. Monetary (central bank): repo, reverse repo, bank rate, CRR, SLR. Tighter policy lowers liquidity, bond prices and equity valuations." },
            { title: "External sector", body: "FDI is active and stable; FPI is passive hot money. BOP: current account (trade, income), capital account (non-produced assets, transfers) and financial account (FDI, FPI, loans, reserves) under BPM6. A high CAD weakens the currency: exporters gain, importers lose." },
            { title: "Trends and sources", body: "Secular about 7 to 10 years; cyclical 2 to 6 years; seasonal annual (use year-over-year growth). Cycle: expansion, slowdown, recession, recovery. Commodity cycle and inventory cycle. Sources: government sites, regulators (SEBI, RBI, MoF), research reports, Economic Survey." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "What is the difference between GDP and GNP?",
            a: (
              <>
                GDP is the value of goods and services produced inside the country’s borders, whoever owns the producer. GNP is the value produced by the country’s residents, wherever they are. The gap is net factor income from abroad: GNP = GDP + (income received by residents from abroad − income paid to non-residents).
              </>
            ),
          },
          {
            level: "Medium",
            q: "Nominal GDP was ₹ 1,000 thousand crore last year (base year, deflator 100). This year it is ₹ 1,092 thousand crore and the deflator is 105. Find nominal and real growth.",
            a: (
              <>
                Nominal growth = 1,092 ÷ 1,000 − 1 = 9.2%. Real GDP = 1,092 × 100 ÷ 105 = 1,040. Real growth = 1,040 ÷ 1,000 − 1 = 4.0%. Prices rose 5%, so only about 4% of the 9.2% is real growth. Excel: <code>=(1092*100/105)/1000-1</code>.
              </>
            ),
          },
          {
            level: "Medium",
            q: "A government plans expenditure of ₹ 180 thousand crore and receipts (excluding borrowing) of ₹ 150 thousand crore. GDP is ₹ 1,000 thousand crore. What is the fiscal deficit, and what is its likely effect on companies?",
            a: (
              <>
                Deficit = 180 − 150 = ₹ 30 thousand crore, which is 30 ÷ 1,000 = 3.0% of GDP. It is bridged by market borrowing. Heavy government borrowing pushes interest rates up and makes it harder for companies to raise funds (crowding out), which is bad for growth.
              </>
            ),
          },
          {
            level: "Medium",
            q: "A price index was 200 a year ago and is 214 now. What is inflation, and what does ₹ 1,000 now buy in last year’s terms?",
            a: (
              <>
                Inflation = 214 ÷ 200 − 1 = 7%. ₹ 1,000 now buys what ₹ 1,000 ÷ 1.07 = ₹ 934.6 bought a year ago, so about ₹ 935. The 14-point rise in the index is a point change, not a percentage.
              </>
            ),
          },
          {
            level: "Hard",
            q: "The rupee falls from ₹ 80 to ₹ 90 per US$. Nilgiri Infotech earns US$ 500 million a year and spends ₹ 3,000 crore in rupees. Sagar Oil Marketing imports US$ 400 million of crude and sells in rupees at fixed prices. How does each fare?",
            a: (
              <>
                Exporter: revenue 500 × 80 ÷ 10 = ₹ 4,000 crore becomes 500 × 90 ÷ 10 = ₹ 4,500 crore, so profit rises from ₹ 1,000 crore to ₹ 1,500 crore. Importer: crude cost 400 × 80 ÷ 10 = ₹ 3,200 crore becomes 400 × 90 ÷ 10 = ₹ 3,600 crore, a ₹ 400 crore rise in costs that cuts profit if prices are fixed. (₹ 1 crore = ₹ 10 million.)
              </>
            ),
          },
          {
            level: "Hard",
            q: "Growth is slowing, inflation is low and the fiscal deficit is already high. What room does policy have, and how might an analyst read this for a car maker?",
            a: (
              <>
                Low inflation gives the central bank room to cut rates and add liquidity, which helps loan-financed demand such as autos. A high fiscal deficit means the government has little room to raise spending, so the support must come from monetary policy. An analyst would expect cheaper loans to help car sales over the medium term, but would watch whether government borrowing keeps long-term rates high.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
