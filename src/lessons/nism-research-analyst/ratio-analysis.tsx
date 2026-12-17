import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CashCycle, DilutionLab, DupontLab, ForecastLab, NismDrill, PeerTable, RatioDashboard, ReportItems } from "./widgets/ratio-analysis";

function SliceOfSales() {
  return (
    <svg viewBox="0 0 260 120" className="h-auto w-full max-w-sm" role="img" aria-label="A bar for sales of 4,000 with a small slice of 500 shaded: the slice is 12.5 percent of the bar">
      <rect x="20" y="40" width="220" height="30" rx="4" fill="#dbeafe" stroke="#2563eb" />
      <rect x="20" y="40" width="28" height="30" rx="4" fill="#2563eb" />
      <text x="130" y="60" textAnchor="middle" fontSize="12" fill="#1e3a8a">Sales ₹ 4,000 crore</text>
      <text x="34" y="92" textAnchor="middle" fontSize="11" fill="#1e3a8a">₹ 500</text>
      <text x="130" y="22" textAnchor="middle" fontSize="13" fill="#27272a">500 ÷ 4,000 = 12.5%</text>
      <text x="130" y="112" textAnchor="middle" fontSize="11" fill="#52525b">same profit, now it has a size</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A big number on its own tells you little. Is ₹ 500 crore of profit good? It depends on sales, on the capital used and on last
        year. A <strong>ratio</strong> puts one number next to a related one so that size drops out. This lesson covers the five
        families of ratios, the DuPont split of ROE, how to forecast with ratios, and what else an analyst reads in the reports.
        The statements these ratios come from are in <Link href="/nism-research-analyst/financial-statements" className="font-medium text-indigo-700 underline">Financial statements</Link>.
      </Lead>

      <BigIdea
        hook="A ratio is a number beside its natural partner: five questions (does it earn, on what capital, can it carry its debt, can it pay its bills, does it work its assets) and five families of ratios answer them."
        because="Rupee amounts grow with company size, so they cannot be compared. Dividing by something related (sales, equity, assets, interest) removes size, and what is left is quality: efficiency, risk and return."
        mnemonic="Profit, Return, Leverage, Liquidity, Efficiency: earn, on what, debt, bills, assets."
      >
        <SliceOfSales />
      </BigIdea>

      <Section id="why" title="Why use ratios" eyebrow="8.10 Purpose">
        <p>
          <strong>Ratio analysis</strong> means expressing one financial statement line as a percentage or a multiple of another
          related line. It serves three purposes, and the exam likes the names.
        </p>
        <CompareTable
          head={["Purpose", "What it does", "Example (fictional)"]}
          rows={[
            ["Descriptive", "Adds a sense of proportion to a bare number.", "Not just 'operating profit of ₹ 500 crore', but '12.5% of sales'."],
            ["Diagnostic", "Finds what worked or failed.", "Sales fell 5% but EBITDA fell 15%. Express every cost as a % of sales and see which one did not shrink."],
            ["Predictive", "Uses the behaviour of ratios to estimate the future.", "A cost that held steady as a % of sales for years can be projected as that % of next year's sales."],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Sales of Kaveri Foods fall 10%. Its raw material bill falls 10% too, but its factory rent stays exactly the same in rupees. What happens to rent as a percentage of sales?"
          options={["It stays the same", "It rises", "It falls"]}
          answer={1}
          explanation="The same rupee rent is divided by smaller sales, so the percentage rises. That is how a ratio diagnoses a fixed cost: costs that move with sales keep a steady percentage, costs that do not show a jump. The figures further down let you play with this."
        />
        <p>
          Two years of data is thin for this. A longer run of ratios builds more confidence. The only rule when you choose ratios:
          the two numbers must be related. You may also use non-financial metrics, such as capacity utilisation or occupancy.
        </p>
      </Section>

      <Section id="ratios" title="The common ratios" eyebrow="8.11 Five families">
        <SubHeading>Profitability: profit per rupee of sales</SubHeading>
        <p>
          Competition squeezes profitability; entry barriers or an early lead in a new industry lift it. Very high margins rarely last,
          because new rivals arrive. You can measure profit at every level of the P&amp;L.
        </p>
        <Formula
          tex={String.raw`\text{EBITDA margin}=\frac{\text{EBITDA}}{\text{Net sales}}\qquad \text{PAT margin}=\frac{\text{PAT}}{\text{Net sales}}`}
          label="Profitability"
          where={[
            [String.raw`\text{EBITDA}`, "profit before interest, tax, depreciation and amortisation"],
            [String.raw`\text{PAT}`, "profit after tax, what is left for shareholders"],
          ]}
        />
        <p>
          EBITDA margin is the cleanest way to compare operations across firms because depreciation policy, funding and tax do not
          touch it. EBIT margin is the <em>operating margin</em>. For valuation, analysts also use NOPAT margin, where NOPAT = EBIT × (1 − tax rate).
          Margin changes are quoted in <strong>basis points</strong> (1 bp = 0.01%): a move from 20.00% to 19.75% is 25 bps.
        </p>

        <SubHeading>Return ratios: profit per rupee invested</SubHeading>
        <Formula
          tex={String.raw`\text{ROE}=\frac{\text{PAT}}{\text{Net worth}}\qquad \text{ROCE}=\frac{\text{EBIT}}{\text{Capital employed}}`}
          label="Return"
          where={[
            [String.raw`\text{Net worth}`, "equity share capital (at face value) plus reserves and surplus"],
            [String.raw`\text{Capital employed}`, "total assets minus non-interest-bearing current liabilities, which equals equity plus debt"],
          ]}
        />
        <p>
          ROE (also called return on net worth) shows how well a business turns owners&apos; money into profit. ROCE is a <em>pre-tax</em> measure:
          its numerator, EBIT, is profit before anyone, lender or owner, is paid, so the denominator includes both equity and debt.
          Multiply by (1 − tax rate) for a post-tax version. Higher is better for both.
        </p>
        <Callout kind="tip" title="Use averages for balance-sheet items">
          Profit and sales cover a whole year, while net worth and assets are single-date balances. Match them by using the average
          of the opening and closing balances; the opening balance is last year&apos;s closing balance. A fictional example: PAT ₹ 200 crore,
          net worth ₹ 1,000 crore at the start and ₹ 1,200 crore at the end: ROE = 200 ÷ 1,100 = 18.2%, not 200 ÷ 1,200.
        </Callout>

        <SubHeading>Leverage ratios: can it carry its debt</SubHeading>
        <Formula
          tex={String.raw`\frac{D}{E}=\frac{\text{Total adjusted debt}}{\text{Net worth}}\qquad \text{Interest coverage}=\frac{\text{EBIT}}{\text{Interest expense}}`}
          label="Leverage"
        />
        <p>
          Adjusted debt counts all interest-bearing borrowings, short and long term, and also pension deficits and convertibles. The most conservative
          benchmark for D/E is <strong>1 or less</strong>; after that, industry, track record, capital needs and projects decide. Some analysts use only long-term debt, or
          net debt (debt minus cash). Interest coverage shows how many times earnings cover interest. Below 1, or negative, the firm
          has to borrow or raise equity to pay lenders and may be heading for trouble.
        </p>

        <SubHeading>Liquidity ratios: can it pay its bills</SubHeading>
        <Formula
          tex={String.raw`\text{Current ratio}=\frac{\text{Current assets}}{\text{Current liabilities}}\qquad \text{Quick ratio}=\frac{\text{Current assets}-\text{Inventories}}{\text{Current liabilities}}`}
          label="Liquidity"
        />
        <p>
          The current ratio is also called the working capital ratio. Above 1 means current assets exceed current liabilities. Look inside it:
          high finished-goods stock may mean slowing sales, high raw-material stock may mean poor planning, high receivables mean
          cash is stuck with customers, and high payables may show strength with suppliers. The quick ratio is stricter: it drops
          inventory but keeps receivables, cash and liquid investments.
        </p>
        <QuickCheck
          kind="predict"
          question="A supermarket chain has a current ratio of 0.4. Customers pay at the till; suppliers give it 60 days. Is it necessarily in trouble?"
          options={["Yes, a ratio below 1 always means trouble", "No, its customers and suppliers fund its working capital"]}
          answer={1}
          explanation="A firm with strong bargaining power can run with negative working capital, which is an interest-free loan. Try pushing payables up and receivables down in the dashboard below and watch the ratio fall below 1 while the company stays healthy."
        />
        <Trap
          title="A current ratio below 1 means the firm cannot pay its bills"
          wrong="Current assets ₹ 400 crore, current liabilities ₹ 1,000 crore: ratio 0.40, so a default is near."
          right="The ratio is 0.40, but the firm is a cash retailer: customers pay at once and suppliers wait 60 days. Check the business model and cash flow before judging."
          why="The ratio is a signal to investigate, not a verdict."
        />

        <RatioDashboard />

        <SubHeading>Efficiency ratios: does it work its assets</SubHeading>
        <CompareTable
          head={["Ratio", "Formula", "Reading"]}
          rows={[
            ["Receivable turnover", "Revenue ÷ average receivables", "Higher is better. Low means easy credit or trouble recovering money."],
            ["Payable turnover", "Purchases ÷ accounts payable", "Low means long supplier credit: bargaining strength, or no money to pay. Ambiguous on its own."],
            ["Asset turnover", "Net sales ÷ total assets", "Higher is better: assets are being worked, not lying idle."],
            ["Inventory turnover", "Sales ÷ inventory", "Higher is better. High for FMCG, low for capital goods."],
          ]}
        />
        <p>
          Turnover can be turned into days: <strong>days = 365 ÷ turnover</strong>. This is a small extension beyond the workbook, and
          it is how analysts feel the numbers. Hold stock for 57 days, wait 49 days for customers, and pay suppliers after 41 days, and
          you must find the cash for about 65 days. That is the <em>cash conversion cycle</em>: inventory days + receivable days − payable days.
        </p>
        <CashCycle />
        <Callout kind="note" title="Workbook versus common practice">
          The workbook defines inventory turnover as sales ÷ inventory. Many analysts use cost of sales, since inventory is valued at cost.
          For the exam, use the workbook formula unless the question says otherwise.
        </Callout>
      </Section>

      <Section id="dupont" title="DuPont analysis" eyebrow="8.12 Splitting ROE">
        <p>
          Looking at ratios one by one misses the story. <strong>DuPont analysis</strong> multiplies three ratios that together make ROE, so you can see
          what drives it and why it rose or fell.
        </p>
        <Formula
          tex={String.raw`\text{ROE}=\underbrace{\frac{\text{PAT}}{\text{Sales}}}_{\text{net margin}}\times\underbrace{\frac{\text{Sales}}{\text{Assets}}}_{\text{asset turnover}}\times\underbrace{\frac{\text{Assets}}{\text{Equity}}}_{\text{equity multiplier}}`}
          label="DuPont (3 factors)"
        >
          <p className="text-sm text-zinc-600">Sales and assets cancel, leaving PAT ÷ equity. The equity multiplier is the leverage factor.</p>
        </Formula>
        <p>
          ROE can rise because margin rose, because assets were used more efficiently, or because more debt was used. The first two are
          good news. The third is not necessarily: higher leverage brings higher risk. The workbook&apos;s own example has two similar-sized
          firms where the high-ROE one is simply more indebted; the better operator is the one with the lower ROE.
        </p>
        <QuickCheck
          kind="predict"
          question="Vaigai Textiles and Nilgiri Tea both earn 36% ROE, one through a high margin and the other through high leverage. Margins fall 3 points for both. Which ROE falls more?"
          options={["Vaigai (margin-led)", "Nilgiri (leverage-led)", "They fall equally"]}
          answer={1}
          explanation="Each point of margin is multiplied by turnover × multiplier. For Nilgiri that product is 1.5 × 4 = 6; for Vaigai it is 1 × 2 = 2. Drag the margin-drop slider below to see it."
        />
        <DupontLab />
        <Trap
          title="ROE doubled, so the company improved"
          wrong="Nilgiri's ROE went from 18% to 36%: a great year."
          right="Margin stayed 6% and asset turnover 1.5×; only the equity multiplier moved from 2× to 4×. 6% × 1.5 × 2 = 18%; 6% × 1.5 × 4 = 36%. The jump is pure leverage, and the risk doubled with it."
          why="Always split the change. Operations improving is cheer; borrowing more is a warning."
        />
      </Section>

      <Section id="forecast" title="Forecasting with ratios" eyebrow="8.13 Projections">
        <p>
          Once you know how costs and balances behave relative to sales, you can project them. The method is simple: forecast
          revenue, apply the margin and turnover assumptions, then flow the results down to profit, EPS and ROE. A cost that kept a
          steady share of sales is projected as that share of next year&apos;s sales; a cost that behaved as fixed is projected as flat.
        </p>
        <ul className="list-disc space-y-1 pl-6 text-[15px]">
          <li>Revenue next year = this year × (1 + growth).</li>
          <li>EBITDA = revenue × margin (a change of 25 bps is 0.25 percentage points).</li>
          <li>Working capital needed rises with revenue: extra working capital = working capital % × rise in revenue.</li>
          <li>Interest uses the average debt over the year, so a mid-year repayment of ₹ 200 crore cuts only ₹ 100 crore from average debt.</li>
          <li>Closing equity = opening equity + profit − dividends − buy-backs + fresh equity.</li>
        </ul>
        <ForecastLab />
        <Callout kind="pitfall" title="The past is not the future">
          Forecasts from history assume past behaviour is a fair guide, and that need not hold. A firm that was the only maker of a
          product may face a flood of rivals. So apply judgment and think about how the future will differ. Several famous investors
          distrust projections: they see false precision and bias in them, and Graham and Dodd noted that a past trend is a fact while
          a future trend is an assumption. The practical answer: state your assumptions, test a range, and look at the track record.
        </Callout>
        <Trap
          title="Next year will grow like last year"
          wrong="Revenue grew 12% last year, so forecast 12% again and keep every margin."
          right="Ask what changed: new capacity, new competitors, pricing power, input costs. A fixed cost does not grow with sales, and a firm cannot grow 12% forever."
        />
      </Section>

      <Section id="peers" title="Peer comparison" eyebrow="8.14 Context">
        <p>
          A company&apos;s numbers mean more beside its rivals&apos;. Compute the ratios above, and the valuation ratios from later lessons, for
          companies in the <em>same sector</em>, and see where yours stands. Databases give such snapshots quickly. A peer table is a
          basic part of every research report. Compare like with like: a cement firm against a software firm teaches nothing.
        </p>
        <PeerTable />
      </Section>

      <Section id="other" title="Other things to study in the reports" eyebrow="8.15 Beyond the ratios">
        <p>
          Besides business performance, shareholder value depends on corporate-finance decisions. Fund raising has a cost, and the cost
          falls on the owners. Debt cost is contractual and easy to see; the effect of issuing equity is harder.
        </p>
        <CompareTable
          head={["Route to new shares", "Who gets them", "Effect on existing holders"]}
          rows={[
            ["Rights issue", "Existing shareholders, in proportion to their holding", "Dilutes only those who do not take up their rights"],
            ["Public issue (IPO / FPO)", "The public", "Stake falls"],
            ["Preferential allotment", "A chosen set of investors", "Stake falls; at a premium to the minimum price it is value accretive to minorities. It may also show who can bail the firm out"],
            ["Qualified institutional placement (QIP)", "Institutional investors", "Stake falls; may signal institutions' confidence"],
            ["Warrant exercise, ESOP, sweat equity", "Holders of these rights", "Stake falls"],
          ]}
        />
        <p>
          A history of fund raising hints at how the firm will behave. Companies that grow on internal accruals create little concern.
          For preferential issues, look at the situation and the price: regulators set a minimum price and some firms issue at a premium.
        </p>
        <DilutionLab />
        <ReportItems />
        <p>
          Dividends return money to shareholders, with capital gains making up the rest of total return. Check the dividend policy and history
          in the light of the business phase, and add share buy-backs (other than those to fund employee stock plans). Corporate actions
          have a lesson of their own: <Link href="/nism-research-analyst/corporate-actions" className="font-medium text-indigo-700 underline">Corporate actions</Link>.
        </p>
        <Callout kind="note" title="Reading a dividend change">
          A good performer that suddenly retains more profit may be planning a big investment, or may expect hard times. A high-growth
          company that raises its dividend may see fewer growth chances. When the dividend deviates sharply from the past, ask management why.
        </Callout>
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>
          Fact questions mix with numbers: current and quick ratio, D/E and coverage, DuPont, P/E and P/B to ROE, turnover and
          days, forecasts, and case-lets with four variants. Marking is +1 and −0.25, so skip when you do not know.
        </p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Eight cards. Say the answer aloud before you flip.</p>
        <RecallCards
          cards={[
            { front: "Formulas for ROE, ROCE and D/E?", back: "ROE = PAT ÷ average net worth\nROCE = EBIT ÷ average capital employed (equity + debt)\nD/E = total adjusted debt ÷ net worth" },
            { front: "The DuPont identity?", back: "ROE = (PAT ÷ sales) × (sales ÷ assets) × (assets ÷ equity)\n= net margin × asset turnover × equity multiplier." },
            { front: "Quick ratio versus current ratio?", back: "Quick = (current assets − inventories) ÷ current liabilities. It drops stock, which cannot become cash at once." },
            { front: "Why does ROE use average net worth?", back: "PAT covers a whole year; net worth is a one-date balance. The average of opening and closing matches them." },
            { front: "Why can a current ratio below 1 be fine?", back: "If customers pay up front and suppliers give credit, they fund working capital interest-free. Judge the business model first." },
            { front: "ROE jumped. Always good news?", back: "No. Split it with DuPont. Better margin or turnover is good; a bigger equity multiplier means more debt and more risk." },
            { front: "Forecast by repeating last year's growth?", back: "No. Past ratios are a start, not a promise. Adjust for competition, pricing power and changes in the business." },
            { front: "Revenue 5,000, +12%, margin 18% falls 50 bps: EBITDA?", back: "Revenue = 5,600. Margin = 17.5%.\nEBITDA = 5,600 × 17.5% = ₹ 980 crore." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/financial-statements", title: "Financial statements", why: "Every ratio is built from the lines you learned to read there." },
            { href: "/nism-research-analyst/company-analysis", title: "Company analysis", why: "Ratios turn the strengths and weaknesses of a firm into numbers you can compare." },
            { href: "/nism-research-analyst/relative-valuation", title: "Relative valuation", why: "P/E and P/B link to ROE: ROE = (P/B) ÷ (P/E). Peers are compared the same way." },
            { href: "/nism-research-analyst/corporate-actions", title: "Corporate actions", why: "Rights, bonus, splits and dividends from section 8.15 are explained there." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Three purposes", body: "Descriptive (proportion), diagnostic (what worked or failed), predictive (estimate the future). Compare only related numbers." },
            { title: "Five families", body: "Profitability (EBITDA, EBIT, PAT margin), return (ROE, ROCE), leverage (D/E ≤ 1 conservative, interest coverage = EBIT ÷ interest), liquidity (current, quick), efficiency (turnover ratios)." },
            { title: "Averages", body: "Use average net worth and average capital employed with a period profit. ROCE is pre-tax; multiply by (1 − tax) for post-tax." },
            { title: "DuPont", body: "ROE = net margin × asset turnover × equity multiplier. A leverage-led rise in ROE is not cause to cheer." },
            { title: "Forecast and context", body: "Judgment over history; compare with same-sector peers. Study equity expansion, dividends, buy-backs, corporate actions and insider trades." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Current assets are ₹ 900 crore, of which inventory is ₹ 400 crore. Current liabilities are ₹ 500 crore. Find the current and quick ratios.",
            a: "Current ratio = 900 ÷ 500 = 1.8. Quick ratio = (900 − 400) ÷ 500 = 1.0. The firm covers its short-term bills one for one even without selling a single unit of stock. In Excel: =B1/B3 and =(B1-B2)/B3.",
          },
          {
            level: "Medium",
            q: "Total debt is ₹ 1,200 crore, net worth ₹ 800 crore, EBIT ₹ 300 crore and interest ₹ 120 crore. Compute D/E and interest coverage and comment.",
            a: "D/E = 1,200 ÷ 800 = 1.5×, above the conservative benchmark of 1, so judge by industry and track record. Interest coverage = 300 ÷ 120 = 2.5×: earnings cover interest 2.5 times, which is comfortable but leaves limited room if EBIT falls by more than 60%. Excel: =B1/B2 and =B3/B4.",
          },
          {
            level: "Hard",
            q: "Firm P: PAT ₹ 240 crore, sales ₹ 2,000 crore, assets ₹ 1,600 crore, equity ₹ 800 crore. Firm Q: PAT ₹ 150 crore, sales ₹ 3,000 crore, assets ₹ 1,500 crore, equity ₹ 1,000 crore. Decompose both ROEs.",
            a: "P: margin 240 ÷ 2,000 = 12%, turnover 2,000 ÷ 1,600 = 1.25×, multiplier 1,600 ÷ 800 = 2.0×; ROE = 12% × 1.25 × 2.0 = 30% (check: 240 ÷ 800 = 30%). Q: margin 150 ÷ 3,000 = 5%, turnover 3,000 ÷ 1,500 = 2.0×, multiplier 1,500 ÷ 1,000 = 1.5×; ROE = 5% × 2.0 × 1.5 = 15%. P's higher ROE comes from margin and leverage; Q uses its assets harder (2.0× vs 1.25×).",
          },
          {
            level: "Medium",
            q: "Revenue is ₹ 5,000 crore with an EBITDA margin of 18% and working capital of 20% of revenue. Next year, revenue grows 12% and margin falls 50 bps. Find EBITDA and the extra working capital.",
            a: "Revenue = 5,000 × 1.12 = 5,600. Margin = 18% − 0.50% = 17.5%. EBITDA = 5,600 × 17.5% = ₹ 980 crore (against 900 before). Extra working capital = 20% × (5,600 − 5,000) = 20% × 600 = ₹ 120 crore. EBITDA rises by only 80, so the 120 of extra working capital is more than the extra EBITDA: growth here consumes cash.",
          },
          {
            level: "Medium",
            q: "Revenue falls, but one expense line rises as a percentage of revenue while all others stay constant. What do you infer and what do you do next?",
            a: "That expense is largely fixed: it does not move with sales, so smaller sales make it a bigger percentage and it explains the disproportionate fall in EBITDA. Next, check a longer history to confirm (two years is thin), ask whether the cost can be cut, and forecast it as roughly flat rather than as a percentage of sales.",
          },
          {
            level: "Easy",
            q: "Why compare a company with its peers, and what makes a peer valid?",
            a: "Ratios gain meaning beside rivals: it shows where the company stands in the industry on margins, returns, leverage and valuation. A valid peer is in the same sector, with a similar business model and reasonably similar size. Comparing across sectors is not like-for-like because normal margins, leverage and turnover differ by industry.",
          },
        ]}
      />
    </>
  );
}
