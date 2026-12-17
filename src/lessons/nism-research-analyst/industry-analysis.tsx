import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  ConcentrationLab,
  CycleSimulator,
  CycleSort,
  FiveForcesRadar,
  KpiMatcher,
  LifeCycleExplorer,
  MarketSizer,
  NismDrill,
  TaxFigures,
  ValueMigrationSort,
} from "./widgets/industry-analysis";

function SqueezePicture() {
  return (
    <svg viewBox="0 0 240 190" className="h-auto w-full max-w-sm" role="img" aria-label="Five pressures pushing in on a circle labelled profit">
      <circle cx="120" cy="95" r="34" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />
      <text x="120" y="99" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1e3a8a">
        Profit
      </text>
      <g stroke="#dc2626" strokeWidth="2" fill="#dc2626">
        <line x1="120" y1="26" x2="120" y2="56" />
        <line x1="200" y1="76" x2="160" y2="86" />
        <line x1="174" y1="164" x2="146" y2="124" />
        <line x1="66" y1="164" x2="94" y2="124" />
        <line x1="40" y1="76" x2="80" y2="86" />
      </g>
      <g fontSize="11" fill="#27272a">
        <text x="120" y="16" textAnchor="middle">
          Rivals
        </text>
        <text x="236" y="70" textAnchor="end">
          Newcomers
        </text>
        <text x="200" y="182" textAnchor="middle">
          Substitutes
        </text>
        <text x="40" y="182" textAnchor="middle">
          Suppliers
        </text>
        <text x="4" y="70" textAnchor="start">
          Buyers
        </text>
      </g>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A good company in a bad industry usually earns bad returns. Industry analysis is the step between the economy and the company: it asks how big the industry is, how much the economic cycle hits it, how crowded it is, which way long-term trends push it, and what rules and taxes it lives under.
      </Lead>

      <BigIdea
        hook="Profit is a pie squeezed from five sides: judge the industry's shape before you judge the company."
        because="Industry structure sets the ceiling on margins. Rivals, newcomers, substitutes, buyers and suppliers each take a bite, so a strong firm in a squeezed industry still has little to keep."
        mnemonic="Five pushes on one pie: rivals, newcomers, substitutes, buyers, suppliers."
      >
        <SqueezePicture />
      </BigIdea>

      <Section id="define" title="What an industry is, and why defining it is hard" eyebrow="Sections 6.1 and 6.2">
        <p>
          Economic analysis tells you whether the economy as a whole is likely to grow. Industry analysis tells you how each industry is affected by those conditions, and how the players inside it are likely to react. The seven questions an analyst keeps in mind are:
        </p>
        <ol className="my-3 list-decimal space-y-1 pl-6">
          <li>Which industry does the company really operate in?</li>
          <li>How much does the economic cycle hit it?</li>
          <li>How big can it get?</li>
          <li>How has it done in the past, and what drove that?</li>
          <li>How intense is competition, and what does that do to pricing power?</li>
          <li>Which secular (long-term) trends affect it, and is value migrating?</li>
          <li>Are there regulatory headwinds or tailwinds?</li>
        </ol>
        <p>Three words are used loosely, so keep them apart:</p>
        <CompareTable
          head={["Term", "Meaning", "Example"]}
          rows={[
            ["Industry", "Firms offering the same or similar products to meet the same customer need", "Insurance, steel, telecom"],
            ["Business sector", "A broad group of similar and related industries", "Financial services: banking, insurance, credit rating"],
            ["Economic sector", "A part of the economy that adds to national income", "Agriculture, manufacturing, public utilities, services"],
          ]}
        />
        <SubHeading>Defining the industry is the first step, and not always easy</SubHeading>
        <p>
          Standard systems exist: the National Industry Classification (NIC) in India, the Global Industry Classification Standard (GICS) and the North American Industry Classification System (NAICS). GICS has four tiers: sectors, industry groups, industries and sub-industries, numbering 11, 25, 74 and 163. But a label does not always capture how a business behaves. If one code covers every passenger car, then an entry-level hatchback maker and a luxury car maker land in the same industry, though their customers and economics differ.
        </p>
        <p>
          Take a fictional multiplex chain, Malabar Screens. Defined narrowly as cinema exhibitors, you miss streaming apps and live shows competing for the same evening. Defined broadly as media and entertainment, you mix businesses that are not comparable. The way out is to ask what drives demand. If it is people&apos;s urge to go out, group it with out-of-home entertainment; if it is their wish to watch films, group it with entertainment media. This matters because the industry you choose decides your peer group, your comparisons of financials and, later, your valuation.
        </p>
      </Section>

      <Section id="cycles-size" title="Cyclicality and market size" eyebrow="Sections 6.3 and 6.4">
        <p>
          Economic cycles touch every business, but not equally. The workbook sorts industries into three groups by how much their sales depend on income.
        </p>
        <CompareTable
          head={["Type", "Behaviour", "Workbook examples"]}
          rows={[
            ["Defensive", "Low income elasticity: demand barely moves with income, so only secular trends matter", "Food, agricultural inputs, healthcare"],
            ["Semi-cyclical", "Sales rise in expansions and fall in recessions, but base demand keeps them healthy", "Consumer durables"],
            ["Deep cyclical", "Extreme swings: expansion plans are frozen in a downturn, then pent-up orders flood in at the first recovery", "Capital goods, steel"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="The economy slows sharply. Which of these industries sees the biggest percentage fall in sales?"
          options={["Packaged food", "Healthcare", "Consumer durables", "Capital goods"]}
          answer={3}
          explanation="Capital goods firms are deep cyclical: customers postpone expansion when the economy weakens, so orders drop far more than the economy does. Try it with the slider below."
        />
        <CycleSimulator />
        <CycleSort />
        <Trap
          title="a cyclical trend and a secular trend are the same thing"
          wrong="Steel sales fell for two years, so steel is in structural decline."
          right="A cyclical dip comes back with the economy. A secular trend is a one-way, long-term shift, such as film rolls replaced by digital photos. Use cycles for the medium term and secular trends for the long run."
          why="Mixing them up makes you either buy a permanent decline because it looks cheap, or sell a cyclical low."
        />
        <SubHeading>Market sizing: how big is the industry, and how big could it be?</SubHeading>
        <p>
          An industry with low penetration has headroom, and growth slows as it matures, so you need both the current size and the potential size. Both are hard: unorganised players and private firms publish little, and potential size rests on assumptions. Two methods help.
        </p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li>
            <strong>Top-down:</strong> start from macro numbers and work down. For a therapy, that is patients treated × average spend per patient.
          </li>
          <li>
            <strong>Bottom-up:</strong> add up individual companies. For the same therapy, take each hospital&apos;s revenue from it and sum them.
          </li>
        </ul>
        <p>The two should land close. A big gap means one of your assumptions is wrong, so find which. Studying past growth also helps reveal the secular trend behind the numbers.</p>
        <MarketSizer />
        <Trap
          title="unorganised share of 25% means add 25% to organised sales"
          wrong="Organised firms sell ₹ 7,200 crore and the unorganised sector is 25% of the market, so the market is 7,200 × 1.25 = ₹ 9,000 crore."
          right="Organised firms are the other 75% of the market. Market = 7,200 ÷ 0.75 = ₹ 9,600 crore."
          why="The 25% is a share of the whole market, not of the organised part."
        />
        <Callout kind="note" title="TAM, SAM, SOM">
          In practice you will hear total addressable market (TAM), serviceable market (SAM) and obtainable market (SOM). The workbook speaks of current and potential market size, as in the figure above.
        </Callout>
      </Section>

      <Section id="trends" title="Secular trends, value migration and the life cycle" eyebrow="Section 6.5">
        <p>
          Secular trends are long-term shifts that displace what is produced or consumed. The workbook lists five drivers:
        </p>
        <CompareTable
          head={["Driver", "How it shifts demand", "Example"]}
          rows={[
            ["Technology", "New ways to make things, or substitutes", "Better batteries pushing electric vehicles; mobile cameras replacing basic cameras"],
            ["Income levels", "Richer people move to premium products", "Packaged goods replacing loose goods"],
            ["Demographics", "Age, gender and ethnic mix changes what is bought", "An ageing population drinking less beer"],
            ["Culture, taste", "Gradual, sometimes sudden (for example after a pandemic)", "Rising demand for western-style clothes"],
            ["Policy and regulation", "Rules change costs and choices", "GST making logistics more efficient, so fewer new commercial vehicles are needed"],
          ]}
        />
        <p>A new secular trend moves value from some players to others, and often marks a turning point in an industry&apos;s cycle.</p>
        <SubHeading>Value migration: four ways it happens</SubHeading>
        <p>
          Value migration means a trend gives a long-term edge to some entities at the cost of others: the gainer&apos;s shareholder value rises and the loser&apos;s falls. It moves across geographies, across industries, along the value chain and, less often, between rivals in one industry. Spotting it early lets an analyst find winners ahead of time and leave losers.
        </p>
        <ValueMigrationSort />
        <SubHeading>The business life cycle</SubHeading>
        <p>
          Industries pass through four stages: <strong>pioneering</strong> (the idea is new and unproven), <strong>growth</strong> (customers adopt fast), <strong>matured</strong> (nearly everyone who can use it already does) and <strong>declining</strong> (a new product or changed taste takes the customers). Rarely there is a fifth, <strong>reinvention</strong>: the product finds a new use and a new cycle begins. Workers must retrain and capacity must be redirected as industries rise and fall. Not every secular trend is a stage change, though: a fall in oil prices from cheaper drilling changed the price, not what people consume.
        </p>
        <LifeCycleExplorer />
      </Section>

      <Section id="landscape" title="The industry landscape and its frameworks" eyebrow="Section 6.6">
        <p>
          Landscaping means studying every player and how they interact: competitors, customers, suppliers, regulators and new technology. It shows how the industry will react to a shock. If competition is weak, firms can pass a rise in input cost to customers and margins hold. If it is fierce, pricing pressure eats the profit. The workbook names four frameworks: Porter&apos;s five forces, PESTLE, the BCG matrix and SCP analysis.
        </p>
        <SubHeading>Porter&apos;s five forces (1979)</SubHeading>
        <p>
          Three forces are <strong>horizontal</strong> (rivals, new entrants, substitutes) and two are <strong>vertical</strong> (bargaining power of suppliers and of buyers). Industries squeezed by these forces, such as aviation, telecom, retail, textiles, sugar and power, earn low profits. Education, FMCG, healthcare and IT enjoy high margins for long periods because the forces are mild. Two investor quotes capture the point: a brilliant manager facing a poor-economics business leaves the reputation of the business intact, and if you are in a chronically leaking boat, changing boats beats patching leaks.
        </p>
        <CompareTable
          head={["Force", "It is strong when..."]}
          rows={[
            ["Rivalry", "Many firms, little differentiation, all using the same tactics (lower price, longer credit), and low switching cost"],
            ["Substitutes", "A substitute gives equal or better value and switching is cheap (telegram lost to SMS). Power, healthcare and education face almost none"],
            ["Buyers", "Rivalry is strong, products are standard, close substitutes exist and switching cost is low"],
            ["Suppliers", "Few suppliers, many buyers, a critical input, no substitute, high switching cost (sugar mills and cane, OPEC and oil)"],
            ["New entrants", "Barriers are low. Barriers are high with licences, patents, specialised assets, brands, distribution reach and loyal customers: the 'moat'"],
          ]}
        />
        <p>
          An attractive industry therefore has low competition, high entry barriers, weak suppliers, weak buyers and few substitutes, which gives strong pricing power and high margins. High rivalry hurts because a deep-pocketed firm can sell below cost to drive others out. A firm in such an industry can still do well by running leaner (less working capital, faster turnaround) and by building brands and products that stand apart.
        </p>
        <FiveForcesRadar />
        <QuickCheck
          question="Which industry profile is the most attractive for shareholders?"
          options={[
            "Many look-alike firms, easy entry, strong buyers",
            "Few firms, high entry barriers, weak buyers and suppliers, few substitutes",
            "Few firms but one critical supplier who sets the price",
            "Many firms, but each has a loyal customer base",
          ]}
          answer={1}
          explanation="Attractiveness needs all the forces weak. Option 3 fails on suppliers, 1 on rivalry, entry and buyers."
        />
        <Trap
          title="a brilliant management can make any industry a great investment"
          wrong="This airline has the best management in India, so its profits will beat the industry for years."
          right="Strong forces cap profits for everyone. Management can win share inside the industry, but the structure sets the ceiling. Check the industry first."
        />
        <SubHeading>PESTLE</SubHeading>
        <p>
          PESTLE studies the external environment, often when choosing which country to set up in. Some versions add Ethics and Demographics (STEEPLED). Not every factor affects every company equally, so rank them by how much they matter to the business.
        </p>
        <CompareTable
          head={["Letter", "What investors look at"]}
          rows={[
            ["Political", "Stable policy, low corruption, ease of doing business, public finances, infrastructure spending"],
            ["Economic", "GDP growth, inflation, interest rates, forex reserves, balance of payments, exchange rate, monetary policy, dependence on imported resources"],
            ["Socio-cultural", "Age, education, skills, health, lifestyle (young India versus ageing Japan, nuclear families raising demand for day-care and packaged food)"],
            ["Technological", "R&D push, tech-savvy people, supporting infrastructure"],
            ["Legal", "Consistent laws, enforcement, no arbitrary or retrospective changes"],
            ["Environmental", "Clear pollution, waste and mining policies that avoid later legal and operating trouble"],
          ]}
        />
        <SubHeading>BCG matrix</SubHeading>
        <p>The BCG matrix looks at the segments of one business through market growth and cash generation.</p>
        <CompareTable
          head={["Box", "Market growth", "Market share", "Cash"]}
          rows={[
            ["Star", "High", "Large", "Generates growing cash"],
            ["Cash cow", "Low", "Established", "Low investment needed; steady cash"],
            ["Question mark", "High", "Low", "May consume cash and never pay back, or become a star"],
            ["Dog", "Slow, with fierce competition", "Weak", "Little cash generated"],
          ]}
        />
        <SubHeading>SCP: structure, conduct, performance</SubHeading>
        <CompareTable
          head={["Part", "Question it asks", "Examples"]}
          rows={[
            ["Structure", "Who is in the industry and how concentrated is it?", "Number of players, few dominant firms, organised versus unorganised, substitutes, buyer and supplier balance, integration, market size, growth"],
            ["Conduct", "How do firms behave because of that structure?", "Pricing, innovation, seasonal or round-the-year, cyclical or not, commoditised or branded, skill needs, dependence on policy"],
            ["Performance", "What does the industry earn?", "RoE, RoIC, WACC and other ratios"],
          ]}
        />
        <p>SCP overlaps with Porter&apos;s model and SWOT, but adds the financial outcome. The next figure measures one structure feature, concentration.</p>
        <ConcentrationLab />
      </Section>

      <Section id="kpis" title="Key drivers and industry KPIs" eyebrow="Section 6.7">
        <p>
          A metric that suits one industry may be useless in another. Revenue per employee tells you a lot about a labour-driven BPO and little about a capital-heavy factory. To choose KPIs, start with the company&apos;s annual report and management discussion, then use two guides.
        </p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li>
            <strong>Unit of pricing:</strong> what the firm charges per. A factory prices per item sold; a cafe thinks in terms of what it earns per customer visit; an airline prices per passenger-km.
          </li>
          <li>
            <strong>Key constraint:</strong> demand side (a small market, so look at penetration), supply side (limited capacity, so look at utilisation) or regulatory (so track the regulator&apos;s metrics).
          </li>
        </ul>
        <KpiMatcher />
        <Callout kind="note" title="Extra detail by industry">
          Banks also track capital adequacy, deposit and loan growth, CRR and SLR, and the central bank&apos;s policy rate. IT firms track average FTEs billed, bench strength, constant-currency growth, customer concentration and the number of million-dollar customers. Media tracks content acquisition cost. Telecom tracks cost of acquiring a subscriber and market share.
        </Callout>
      </Section>

      <Section id="rules-tax" title="Regulation, taxation and sources" eyebrow="Sections 6.8 to 6.10">
        <p>
          Small changes in rules can change an industry: limits on foreign investment in retail, environmental closures of mines, cancelled telecom licences, and amendments to the Companies Act are the workbook&apos;s examples. A rule change is a headwind or tailwind to be priced in. Taxes are also a policy tool: Kerala&apos;s extra 14.5% tax on junk food in 2017 aimed to cut consumption, and GST has low or nil rates on essentials and high rates on luxuries.
        </p>
        <CompareTable
          head={["Tax", "Type", "Key facts (workbook)"]}
          rows={[
            ["Income tax (corporate)", "Direct", "30% of taxable profit, or 25% where turnover was below ₹ 400 crore; lower optional rates of 15% to 25% if some deductions are given up"],
            ["MAT", "Direct", "If income tax is below 15% of book profit, pay 15% of book profit plus cess and surcharge; the excess paid becomes MAT credit"],
            ["Surcharge", "Direct", "Tax on tax. AY 2025-26: 12% above ₹ 10 crore of income, 7% for ₹ 1 to 10 crore, nil below ₹ 1 crore. Goes wholly to the Centre"],
            ["Cess", "Direct", "Charged on tax plus surcharge, for a stated purpose; 4% for health and education"],
            ["GST", "Indirect", "On the seller's invoice; seller subtracts GST paid on purchases and remits the balance; the end consumer bears it. Rates 0% to 28%, most items 18% (workbook). Since 22 September 2025 the main slabs are 5% and 18%, with 40% on a few luxury and sin goods"],
            ["Excise, VAT", "Indirect", "Still apply to liquor, petrol and diesel, outside GST. Excise is on production; VAT is a state tax on sale"],
            ["Customs duty", "Indirect", "On imports"],
            ["Road tax", "Other", "Paid upfront on new vehicles, so it lifts cost and hits auto sales, auto-ancillaries and vehicle insurance"],
            ["Stamp duty", "Other", "On registered documents at purchase or sale; affects real estate and, through securities documents, investment firms"],
            ["Securities transaction tax", "Other", "On sale of securities; discourages short-term trading and hits brokers"],
          ]}
        />
        <p>
          Direct taxes are borne by the person who must pay them. Indirect taxes are collected by one person but borne by another. Tax rules also create gaps between book profit and taxable profit, which show up as a deferred tax asset (more tax paid now, less later) or a deferred tax liability (less tax paid now, more later).
        </p>
        <TaxFigures />
        <p>
          <strong>Where to look for industry information:</strong> industry reports and media, the Management Discussion and Analysis in company annual reports, trade association publications and the websites of the relevant ministry.
        </p>
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>Mixed questions on every subsection, with market-size, concentration, growth, utilisation and a case-let. Marking is +1, −0.25 for a wrong answer.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card from memory before you flip it.</p>
        <RecallCards
          cards={[
            { front: "Industry vs business sector vs economic sector?", back: "Industry: firms meeting the same need. Business sector: a broad group of related industries. Economic sector: part of the economy adding to national income (agriculture, services)." },
            { front: "Defensive, semi-cyclical, deep cyclical: how do they differ and who belongs where?", back: "Defensive: low income elasticity (food, healthcare). Semi-cyclical: durables. Deep cyclical: capital goods, steel; they collapse in a recession and spike in recovery." },
            { front: "Top-down vs bottom-up market sizing?", back: "Top-down: macro numbers down to the industry (patients × spend). Bottom-up: add up individual companies' revenues. A big gap means a bad assumption." },
            { front: "Organised sales ₹ 7,200 crore; unorganised is 25% of market. Market size?", back: "Organised is 75% of the market. 7,200 ÷ 0.75 = ₹ 9,600 crore. Not 7,200 × 1.25 = 9,000." },
            { front: "Name Porter's five forces and which three are horizontal.", back: "Horizontal: rivalry, new entrants, substitutes. Vertical: suppliers' and buyers' bargaining power. Attractive industry = all weak." },
            { front: "Why does high rivalry hurt shareholders?", back: "Look-alike products and price cuts mean lower pricing power and lower income. Strong rivals can even sell below cost to push others out." },
            { front: "Four kinds of value migration and the life-cycle stages?", back: "Across geographies, industries, the value chain, and between rivals. Stages: pioneering, growth, matured, declining; rarely, reinvention." },
            { front: "MAT, surcharge, cess, GST: the numbers?", back: "MAT 15% of book profit if ordinary tax is lower. Surcharge 7% (₹ 1 to 10 crore), 12% (above ₹ 10 crore). Cess 4%. GST 0% to 28%, mostly 18% (workbook; 5%/18%/40% slabs since Sept 2025)." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/economic-analysis", title: "Economic analysis", why: "Industry cycles are the economy's cycle filtered by income elasticity." },
            { href: "/nism-research-analyst/company-analysis", title: "Company analysis", why: "After the industry, you judge where the company stands inside it." },
            { href: "/nism-research-analyst/relative-valuation", title: "Relative valuation", why: "How you define the industry decides your peer group." },
            { href: "/nism-research-analyst/ratio-analysis", title: "Ratio analysis", why: "SCP's performance step and KPIs rely on these ratios." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "Define first, then size", body: "The industry label decides peers and valuation. Size it top-down and bottom-up, gross up for the unorganised share by dividing by the organised share, and check low penetration for headroom." },
            { title: "Cycles versus secular trends", body: "Defensive (food, agri inputs, healthcare), semi-cyclical (durables), deep cyclical (capital goods, steel). Cycles are medium term and recover; secular trends from technology, income, demographics, culture and policy are one-way." },
            { title: "Value migration and life cycle", body: "Migration is across geographies, industries, the value chain, or between rivals. Stages: pioneering, growth, matured, declining, rarely reinvention." },
            { title: "Frameworks", body: "Five forces (3 horizontal, 2 vertical; weak forces mean attractive), PESTLE (STEEPLED adds ethics and demographics), BCG (star, cash cow, question mark, dog), SCP (structure, conduct, performance)." },
            { title: "KPIs follow pricing unit and constraint", body: "Airlines: passenger-km, occupancy. Banks: NIM, NPA, CASA. IT: revenue per FTE, attrition. Telecom: ARPU, churn. Retail: same-store sales. Media: TRPs. Autos, capital goods: volume, capacity utilisation." },
            { title: "Tax rules", body: "Direct: income tax 30% (25% if turnover below ₹ 400 crore), MAT 15% of book profit, surcharge 7% or 12%, cess 4%. Indirect: GST 0 to 28% in the workbook (5% and 18% main slabs, 40% for sin goods since September 2025), excise and VAT only on liquor, petrol, diesel. STT, stamp duty, road tax affect specific industries." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Why must an analyst define the industry carefully, and how would you treat a multiplex chain?",
            a: "The definition decides the competitors you watch, the peers you compare financials against and the valuation multiples you use. Too narrow (only cinema exhibitors) misses streaming apps and live events; too broad (all media) mixes unlike businesses. Decide by what drives demand: if it is people's wish to go out, treat the chain as out-of-home entertainment; if it is the wish to watch films, treat it as entertainment media.",
          },
          {
            level: "Easy",
            q: "Name Porter's five forces and describe an attractive industry.",
            a: "Rivalry, threat of new entrants, threat of substitutes (horizontal), and bargaining power of suppliers and of buyers (vertical). An attractive industry has low competition, high barriers to entry, weak suppliers, weak buyers and few substitutes, which gives strong pricing power and high margins. Education, FMCG, healthcare and IT fit; aviation, telecom, sugar and power are squeezed.",
          },
          {
            level: "Medium",
            q: "Three organised makers sell ₹ 1,500 crore, ₹ 2,100 crore and ₹ 2,400 crore. A survey says 25% of the market's sales are unorganised. Estimate the market size.",
            a: "Organised sales = 1,500 + 2,100 + 2,400 = ₹ 6,000 crore. They are 75% of the market, so market = 6,000 ÷ 0.75 = ₹ 8,000 crore. The unorganised sector is ₹ 2,000 crore. Adding 25% to 6,000 (= 7,500) would be wrong. Excel: =SUM(B2:B4)/(1-0.25).",
          },
          {
            level: "Medium",
            q: "An industry's sales rose from ₹ 4,000 crore to ₹ 5,324 crore in 3 years. What is the CAGR, and why is it better than the average yearly growth?",
            a: "CAGR = (5,324 ÷ 4,000)^(1/3) − 1 = 1.331^(1/3) − 1 = 1.10 − 1 = 10%. The simple average of the total rise (33.1% over 3 years) gives about 11.0% a year, which overstates growth because it ignores compounding. Excel: =RATE(3,0,-4000,5324).",
          },
          {
            level: "Hard",
            q: "Distinguish cyclical from secular trends and explain which one matters for a 10-year view. How does the life cycle fit?",
            a: "Cyclical trends follow the economy over a few years and reverse; they drive medium and short-term results, mostly for deep cyclical industries such as steel and capital goods. Secular trends (technology, income, demographics, culture, policy) shift demand in one direction for a long time and cause value migration; they dominate a 10-year view. An industry's life cycle (pioneering, growth, matured, declining, rarely reinvention) is the long path that secular trends create: a growth-stage industry still has headroom, a declining one is being replaced.",
          },
          {
            level: "Hard",
            q: "A company has taxable profit of ₹ 60 crore and book profit of ₹ 300 crore, with turnover above ₹ 400 crore. Using the workbook's rates, find its total tax and the MAT credit.",
            a: "Income tax at 30% = 0.30 × 60 = ₹ 18 crore. 15% of book profit = 0.15 × 300 = ₹ 45 crore. Income tax is lower than 15% of book profit, so MAT applies: ₹ 45 crore. Income is above ₹ 10 crore, so surcharge is 12%: 0.12 × 45 = ₹ 5.4 crore. Cess is 4% on tax plus surcharge: 0.04 × 50.4 = ₹ 2.016 crore. Total = 45 + 5.4 + 2.016 = ₹ 52.416 crore. MAT credit = 45 − 18 = ₹ 27 crore, to be set off against later tax.",
          },
        ]}
      />
    </>
  );
}
