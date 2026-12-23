import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  DollarFigure,
  HedgeLabFigure,
  HedgeRatioFigure,
  ImportParityFigure,
  NismDrill,
  SorterFigure,
  StocksFigure,
  SupplyDemandFigure,
} from "./widgets/commodities-analysis";

function SeesawPicture() {
  return (
    <svg viewBox="0 0 260 120" className="h-auto w-full max-w-sm" role="img" aria-label="A see-saw: supply on one side, demand on the other, price at the pivot">
      <polygon points="130,90 112,112 148,112" fill="#6b7280" />
      <line x1="30" y1="70" x2="230" y2="50" stroke="#374151" strokeWidth="5" strokeLinecap="round" />
      <rect x="20" y="70" width="50" height="22" rx="4" fill="#fb923c" />
      <text x="45" y="85" fontSize="11" textAnchor="middle" fill="#ffffff">Supply</text>
      <rect x="190" y="28" width="50" height="22" rx="4" fill="#3b82f6" />
      <text x="215" y="43" fontSize="11" textAnchor="middle" fill="#ffffff">Demand</text>
      <text x="130" y="30" fontSize="11" textAnchor="middle" fill="#374151">tilt = price pressure</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Equity analysts read balance sheets. A commodity has none, so the analyst reads the world around it: who grows or digs it, who burns or eats it, how much sits in
        store, what the dollar and the rupee are doing, and what governments decide. This lesson walks through each of those clues in the order the NISM workbook does, then
        shows how producers and users protect themselves with futures.
      </Lead>
      <BigIdea
        hook="A commodity price is a see-saw: supply on one side, demand on the other, and every news item tips one of them."
        because="With no company accounts to study, price is set by how much is available (production, stocks, imports) against how much is wanted (growth, season, substitutes), measured in dollars and converted into rupees."
        mnemonic="Tip, then trace: ask which side the news hits (supply or demand), then which way the see-saw tilts."
      >
        <SeesawPicture />
      </BigIdea>

      <Section id="supply-demand" title="Supply and demand dynamics" eyebrow="11.1 and 11.2">
        <p>
          In equity research you study one company’s statements. In commodity research the main work is the balance between <strong>supply</strong> and <strong>demand</strong>.
          Sort every news item into one of those two boxes first.
        </p>
        <SubHeading>Supply-side drivers</SubHeading>
        <p>
          Production (crop yield, mining output, drilling capacity); weather and natural disasters (drought, flood, hurricane); geopolitical events (wars, sanctions, trade
          limits, OPEC decisions); technology and infrastructure (better farming, mining and transport lower supply risk); government policy (subsidies, tariffs, export bans,
          rules); and cost of production (labour, energy and other inputs).
        </p>
        <SubHeading>Demand-side drivers</SubHeading>
        <p>
          Global economic growth (expansion lifts demand for energy, metals and food; recession cuts it); industrial and infrastructure development (steel and copper need
          construction); consumer preferences (the shift to renewable energy lifts lithium and silver); population growth and urbanisation; substitutes (electric vehicles cut
          oil demand, plant-based food cuts meat demand); and seasonality (fuel in winter, crop demand after harvest, festive spikes).
        </p>
        <Callout kind="example" title="Country-specific factors">
          A few countries dominate a commodity, so local events become world events. Copper is mined largely in Chile, so weather swings and strikes there hit global supply.
          Crude oil comes mostly from North America, the Middle East and Russia, so tension in the Middle East, or a war involving Russia, moves oil supply everywhere. On the
          demand side, a booming economy buys more gold and silver, and a slowing one buys less.
        </Callout>
        <SupplyDemandFigure />
        <Callout kind="note" title="Producers and consumers (11.2)">
          Prices depend on the big producing and consuming countries as well as on the global totals. Slow growth or political trouble in a major producer constrains supply and
          upsets world balance; trade sanctions, currency swings and trade policy add to the moves. The workbook’s lists (gold: World Gold Council, June 2025; crude oil: the table in section 4.8.2):
        </Callout>
        <CompareTable
          head={["Commodity", "Largest producers", "Largest consumers"]}
          rows={[
            ["Gold", "China, Australia, Russia, USA, Canada", "China, India, USA, Germany, Saudi Arabia"],
            ["Crude oil", "USA, Russia, Saudi Arabia, Canada, Iraq", "USA, China, India, Russia, Saudi Arabia"],
          ]}
        />
        <p className="mt-2 text-sm">India is on both consumer lists, which is why oil and gold prices matter so much to its inflation and its import bill.</p>
        <QuickCheck
          question="A producer alliance announces a deep output cut while a recession hits demand at the same time. What do you expect for price?"
          options={["It must rise", "It must fall", "It depends on which shock is bigger", "It is unchanged"]}
          answer={2}
          explanation="The cut shifts supply left (price up) and the recession shifts demand left (price down). Quantity traded falls for sure; the price direction depends on the sizes. Try both shocks in the figure above."
        />
      </Section>

      <Section id="currency" title="Currency, the dollar index and domestic prices" eyebrow="11.3 and 11.4">
        <p>
          Countries that have a surplus of a commodity sell to those short of it. Settling every trade in many currencies would add currency risk, so the world settled on a
          few convertible, widely available currencies. The <strong>U.S. dollar</strong>, the preferred reserve currency of central banks since the post-war period, is the main
          one, followed by the <strong>euro</strong>. Crude oil, gold, silver and farm goods are mostly priced in dollars.
        </p>
        <p>
          Tracking each major currency separately is hard, so analysts use the <strong>dollar index</strong>: the strength of the U.S. dollar against six currencies — euro,
          Japanese yen, pound sterling, Canadian dollar, Swedish krona and Swiss franc.
        </p>
        <Callout kind="intuition" title="Why a strong dollar pulls prices down">
          If the dollar rises, a buyer in another currency needs more of their own money for the same dollar price. Demand eases and the dollar price falls. A weak dollar does the
          reverse: it cheapens the commodity abroad, lifts demand and supports prices, which is why a weaker dollar often goes with stronger gold and crude. Emerging markets with
          weak currencies pay more to import dollar-priced goods, which feeds inflation; exporters in those countries gain when their currency weakens, because each dollar of
          revenue converts into more home currency.
        </Callout>
        <DollarFigure />
        <Trap
          title="A strong dollar and strong commodity prices usually go together"
          wrong="Dollar index up 3%, so gold in dollars is also expected to rise 3%."
          right="Dollar index up 3% usually pushes dollar-priced gold, crude and metals down (an inverse relation), other things equal."
          why="The link is a tendency, not a law: demand shocks, inflation and war can override it, as the noise slider shows."
        />
        <SubHeading>International and domestic prices</SubHeading>
        <p>
          Organised commodity exchanges, which began in the mid-19th century, became the global price setters: <strong>CBOT</strong> for agricultural goods,{" "}
          <strong>COMEX</strong> for bullion, <strong>NYMEX</strong> for energy and the <strong>LME</strong> for base metals. Indian commodity derivatives are replicas of these
          contracts, so Indian prices correlate strongly with them: NYMEX crude drives fuel prices and inflation in importing countries such as India, and Indian base metal
          prices follow the LME. Domestic prices can still drift away from world prices because of the rupee, duties and trade rules, strong local demand, government
          intervention and seasonal supply.
        </p>
        <ImportParityFigure />
        <Formula
          tex={String.raw`P_{\text{India}} = \left(P_{\text{USD}} \times \text{USD/INR} + \text{freight}\right)\times\left(1+\text{duty}\right)`}
          label="Illustrative import-parity price"
          where={[["P_{\\text{USD}}", "world price in dollars"], ["\\text{USD/INR}", "rupees per dollar"], ["\\text{duty}", "import duty as a fraction"]]}
        >
          A teaching formula, not a workbook rule: the workbook states the idea that a weaker rupee makes imports dearer and amplifies a world price rise. Real landed cost
          has more items (insurance, port charges, taxes).
        </Formula>
      </Section>

      <Section id="crop-inventory" title="Crop and weather reports, and inventory trends" eyebrow="11.5 and 11.6">
        <p>
          <strong>Crop reports</strong> (from government agencies and research bodies) give acreage, planting progress, yield estimates, production and stocks for crops such as
          wheat, corn, soybean, cotton and pulses. Output higher than expected usually means lower prices; a lower forecast pushes prices up. <strong>Weather reports</strong> matter
          because rain, temperature, drought, flood and frost change yields: a delayed monsoon in India hurts rice and sugarcane, and bad weather in Brazil can disrupt coffee and
          soybean. Traders watch short forecasts and long cycles such as <strong>El Niño</strong> and <strong>La Niña</strong>. Used together, the two reports help predict
          imbalances, volatility and hedging needs.
        </p>
        <p>
          <strong>Inventory</strong> is the quantity held in warehouses, exchanges and government reserves: high stocks signal oversupply and weigh on prices, low stocks signal
          scarcity and support them. <strong>Production</strong> trends (technology, policy, season, geopolitics) show supply: more OPEC oil lowers crude, less mining lifts base
          metals. <strong>Consumption</strong> trends (industrial demand, energy use, changing diets in emerging economies) show demand; demand growing faster than supply drives
          prices up.
        </p>
        <QuickCheck
          kind="predict"
          question="Production is expected at 102, consumption is 99, carry-in stocks are 17 (lakh tonnes). A drought cuts production 12%. Closing stocks go from 20 to about:"
          options={["Still around 20", "About 15", "About 8", "Negative"]}
          answer={2}
          explanation="Production falls to about 89.8, so closing stocks are 17 + 89.8 − 99 = 7.8, which is under 8% of use. A 12% crop cut wipes out most of the cushion. Try the scenarios in the figure below."
        />
        <StocksFigure />
        <Callout kind="note" title="Stocks-to-use is an analyst’s tool">
          The workbook only says that high inventory means pressure down and low inventory means pressure up. The stocks-to-use ratio (closing stocks ÷ consumption) is the common
          way to turn that rule into one number; the zone lines in the figure are illustrative.
        </Callout>
      </Section>

      <Section id="macro-policy" title="Macro indicators, policy and geopolitics" eyebrow="11.7 and 11.8">
        <p>
          <strong>GDP growth</strong> lifts industrial output and spending, so it raises demand for energy, metals and food; slowdown or recession cuts it. <strong>Inflation</strong>{" "}
          pushes investors to commodities, especially precious metals as a hedge, and raises production and transport costs. <strong>Interest rates</strong>: low rates encourage
          borrowing and spending and lift commodity demand; higher rates strengthen currencies and often reduce commodity prices. Also watch trade balances, geopolitical
          indicators, employment, consumer sentiment and industrial production.
        </p>
        <p>
          Governments protect home markets with trade policy. Import and export rules, subsidies, tariffs and quotas decide how much of a commodity moves across borders: a wheat
          or rice export ban tightens world supply, and fuel subsidies can cut costs and encourage more farm output. Stricter mining or emission rules reduce production, and
          monetary and fiscal policy (rates, taxes, infrastructure spending) change industrial demand. <strong>Geopolitics</strong> adds volatility: conflict in oil regions, trade
          wars and sanctions, strikes and unrest in producing countries, producer alliances such as OPEC, and tension over shipping routes or pipelines add a risk premium.
        </p>
        <SorterFigure />
        <Trap
          title="Every good-news headline for the economy is good for every commodity price"
          wrong="Rates rise because growth is strong, so commodity prices must rise."
          right="Strong growth raises demand, but higher interest rates strengthen currencies and usually weigh on commodity prices. Read which channel the headline works through."
        />
      </Section>

      <Section id="hedging" title="Hedging in commodities" eyebrow="11.9">
        <p>
          <strong>Hedging</strong> means taking an opposite position in futures or options to offset a loss in the physical (cash) market. A farmer expecting a wheat harvest{" "}
          <em>sells</em> futures; if prices fall, the loss on the crop is offset by the gain on futures. An airline exposed to fuel <em>buys</em> crude futures to fix its cost. Traders,
          importers, exporters and investors hedge too. The aim is stable, predictable cash flow, not profit. Over-hedging or the wrong strategy can add risk, and costs and margins
          matter.
        </p>
        <HedgeLabFigure />
        <SubHeading>11.9.1 Hedge ratio</SubHeading>
        <p>
          How much to hedge is the <strong>hedge ratio</strong>, the share of the exposure covered by derivatives. It is the correlation between spot and futures price changes times the
          ratio of their standard deviations.
        </p>
        <Formula
          tex={String.raw`h = \rho_{S,F}\times\frac{\sigma_{\Delta S}}{\sigma_{\Delta F}}`}
          label="Hedge ratio"
          where={[["\\rho_{S,F}", "correlation of spot and futures price changes"], ["\\sigma_{\\Delta S}", "SD of spot price changes"], ["\\sigma_{\\Delta F}", "SD of futures price changes"]]}
        >
          Quantity to hedge = h × exposure. Number of contracts = that quantity ÷ contract size, rounded to a whole contract.
        </Formula>
        <HedgeRatioFigure />
        <SubHeading>11.9.2 Advantages and disadvantages</SubHeading>
        <CompareTable
          head={["Advantages", "Disadvantages"]}
          rows={[
            ["Reduces risk by locking in a price", "Cost: futures need margin, options need a premium"],
            ["Stabilises earnings and cash flows, so budgets and plans hold", "Caps gains when prices move your way"],
            ["Works like insurance for investors in volatile periods", "A wrong hedge ratio or a poor strategy can add risk"],
            ["Lets a business focus on its core work; can decide profit or loss on thin margins", "Needs skill, monitoring and admin effort, hard for small firms"],
          ]}
        />
        <Trap
          title="A hedge locks in the futures price whatever happens"
          wrong="I sold futures at ₹ 6,100, so I will definitely receive ₹ 6,100."
          right="You lock in the futures price plus the basis at exit. If spot and futures drift apart, the outcome moves too (basis risk)."
          why="Net price = entry futures + (spot − futures) at exit. Try breaking the perfect hedge in the lab above."
        />
      </Section>

      <Section id="drill" title="Exam practice" eyebrow="Drill">
        <p>Fact questions from every subsection, plus numerical questions on import parity, stocks-to-use, hedge results, the hedge ratio and a case-let.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Eight cards. Say the answer aloud before you flip.</p>
        <RecallCards
          cards={[
            { front: "What is the main basis of commodity fundamental analysis?", back: "The balance of supply and demand, because a commodity has no balance sheet or P&L of its own." },
            { front: "What is the dollar index?", back: "The strength of the U.S. dollar against six currencies: euro, yen, pound, Canadian dollar, Swedish krona, Swiss franc." },
            { front: "Why does a strong dollar usually pull dollar-priced commodities down?", back: "They become dearer in other currencies, so demand falls and prices ease. A weak dollar does the reverse." },
            { front: "Which exchange is the benchmark for agri, bullion, energy and base metals?", back: "CBOT = agri\nCOMEX = bullion\nNYMEX = energy\nLME = base metals" },
            { front: "Does a weaker rupee lower the price of imports if world prices are flat?", back: "No. It raises it. $ 60 × 84 = ₹ 5,040; at 88 it is ₹ 5,280, so the rupee price rises ₹ 240 with no change in the world price." },
            { front: "Crop report higher than expected, or stocks very high: which way do prices tend to go?", back: "Down. Oversupply weighs on prices. Lower-than-expected output or low stocks pushes prices up." },
            { front: "A seller sells futures at ₹ 6,100 and spot ends 50 below futures. Net price?", back: "₹ 6,050 = futures entry 6,100 + end basis (spot − futures = −50). The futures price is locked only if the basis does not move." },
            { front: "Hedge ratio formula and use?", back: "h = correlation × (SD of spot change ÷ SD of futures change).\nContracts = h × exposure ÷ contract size.\nExample: 0.9 × 12 ÷ 10 = 1.08; 1.08 × 2,000 t ÷ 5 t = 432 contracts." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/equity-debt-terms", title: "Equity and debt terms", why: "Spot, futures, basis and contango are defined there; here they drive the hedge." },
            { href: "/nism-research-analyst/economic-analysis", title: "Economic analysis", why: "GDP, inflation and interest rates move commodity demand the same way they move equities." },
            { href: "/nism-research-analyst/industry-analysis", title: "Industry analysis", why: "Input costs of metal and energy users follow these commodity prices." },
            { href: "/nism-research-analyst/risk-return", title: "Risk and return", why: "Correlation and standard deviation, the ingredients of the hedge ratio." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revision">
        <KeyIdeas
          items={[
            { title: "Supply and demand rule", body: "Supply: production, weather, geopolitics, technology, policy, cost. Demand: growth, infrastructure, preferences, population, substitutes, seasonality." },
            { title: "Dollar and rupee", body: "Dollar index = USD against six currencies. Strong dollar usually lowers dollar-priced commodities. A weaker rupee raises import costs and amplifies world rises." },
            { title: "Benchmarks", body: "CBOT agri, COMEX bullion, NYMEX energy, LME base metals. Indian contracts replicate them and track them." },
            { title: "Reports and stocks", body: "Output above expectation: price down. High inventory: price down. Low inventory or poor monsoon: price up. Stocks-to-use = closing stocks ÷ consumption." },
            { title: "Macro and policy", body: "Growth up, rates down, inflation up: demand up (gold up on inflation). Higher rates strengthen currency, prices fall. Export bans lift prices; subsidies raise output." },
            { title: "Hedging", body: "Producer sells futures, user buys. Net price = entry futures + end basis. h = correlation × SD spot ÷ SD futures. Costs: margin or premium, capped gains." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          { level: "Easy", q: "Why is a commodity analysed differently from an equity?", a: "An equity has statements (balance sheet, P&L, cash flow) to study. A commodity does not, so its price mainly reflects the supply-demand balance: production, stocks, consumption, weather, policy and currency." },
          { level: "Easy", q: "What happens to the price of dollar-quoted gold when the dollar index rises sharply, other things equal?", a: "It usually falls. A stronger dollar makes gold dearer in other currencies, which reduces demand and puts downward pressure on the price." },
          { level: "Medium", q: "A metal costs $ 60 per unit, freight is ₹ 240, duty is 10% on price plus freight and USD/INR is 84. Find the domestic price, then the price at 88.", a: "At 84: (60 × 84 + 240) × 1.10 = 5,280 × 1.10 = ₹ 5,808. At 88: (60 × 88 + 240) × 1.10 = 5,520 × 1.10 = ₹ 6,072. The rise is ₹ 264 (about 4.5%) although the world price is unchanged." },
          { level: "Medium", q: "Carry-in stocks 20, production 96 and consumption 100 (lakh tonnes). Closing stocks and stocks-to-use? What does it suggest?", a: "Closing = 20 + 96 − 100 = 16. Stocks-to-use = 16 ÷ 100 = 16%. Stocks are being drawn down by 4 lakh tonnes, a cushion that is thinning; a poor crop next year would tighten the market quickly." },
          { level: "Hard", q: "A producer sells futures at ₹ 6,100 per quintal. At exit futures are 5,400 and spot is 5,350. Find the futures gain, the net price and the basis effect.", a: "Futures gain = 6,100 − 5,400 = ₹ 700. Net price = spot 5,350 + 700 = ₹ 6,050. Basis at exit = 5,350 − 5,400 = −50, so net = 6,100 − 50 = 6,050. The price is ₹ 50 below the futures entry price: exactly the basis at exit." },
          { level: "Hard", q: "Spot and futures changes have correlation 0.9; SD of spot changes is 12 and SD of futures changes is 10. A buyer must cover 2,000 tonnes and a contract is 5 tonnes. How many contracts?", a: "h = 0.9 × 12 ÷ 10 = 1.08. Quantity to hedge = 1.08 × 2,000 = 2,160 t. Contracts = 2,160 ÷ 5 = 432. The ratio is above 1 because spot moves more than futures." },
        ]}
      />
    </>
  );
}
