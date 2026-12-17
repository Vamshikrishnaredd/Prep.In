import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  AuditLadder,
  BalanceSheetBuilder,
  CashFlowSorter,
  ConsolidationFigure,
  IndirectCfo,
  NismDrill,
  PnlWaterfall,
  ThreeStatements,
} from "./widgets/financial-statements";

function SeesawPicture() {
  return (
    <svg viewBox="0 0 260 130" className="h-auto w-full max-w-sm" role="img" aria-label="A balanced see-saw: assets on the left, liabilities plus equity on the right">
      <polygon points="130,112 114,124 146,124" fill="#52525b" />
      <line x1="20" y1="100" x2="240" y2="100" stroke="#52525b" strokeWidth="4" />
      <rect x="30" y="52" width="80" height="48" rx="6" fill="#dbeafe" stroke="#2563eb" />
      <text x="70" y="74" textAnchor="middle" fontSize="13" fill="#1e3a8a">Assets</text>
      <text x="70" y="91" textAnchor="middle" fontSize="10" fill="#1e3a8a">what it owns</text>
      <rect x="150" y="76" width="80" height="24" rx="4" fill="#fee2e2" stroke="#dc2626" />
      <text x="190" y="92" textAnchor="middle" fontSize="11" fill="#7f1d1d">Liabilities</text>
      <rect x="150" y="52" width="80" height="24" rx="4" fill="#dcfce7" stroke="#16a34a" />
      <text x="190" y="68" textAnchor="middle" fontSize="11" fill="#14532d">Equity</text>
      <text x="130" y="30" textAnchor="middle" fontSize="12" fill="#27272a">always level</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Every number in a valuation starts life in a company&apos;s financial statements. This lesson teaches you to read them:
        what each statement says, how they connect, and which fine print (notes and the audit report) can change the story.
        You do not need to be an accountant. You need to know where each fact lives.
      </Lead>

      <BigIdea
        hook="A company is a see-saw: what it owns (assets) always equals what it owes (liabilities) plus what the owners put in and kept (equity); profit is only paper until it becomes cash."
        because="Every rupee of assets was paid for by someone: a lender, a supplier, a customer or the owners. The three statements are three views of the same events: position (balance sheet), performance (P&L) and cash (cash flow)."
        mnemonic="Position, Performance, Pocket: balance sheet, P&L, cash flow."
      >
        <SeesawPicture />
      </BigIdea>

      <Section id="five" title="The set of statements" eyebrow="8.1 Basics">
        <p>
          In India the format of the statements comes from Schedule III of the Companies Act, 2013, together with Ind AS 1. A complete
          set for a listed company has five parts. Banks, insurers and utilities follow formats set by their own regulators instead.
        </p>
        <CompareTable
          head={["Statement", "Question it answers", "Time frame"]}
          rows={[
            ["Balance sheet (statement of financial position)", "What does the company own, owe and what is left for owners?", "A single date"],
            ["Profit and loss account (with other comprehensive income, OCI)", "How much did it earn and spend?", "A period"],
            ["Statement of changes in equity", "Why did the owners' funds move (profit, dividend, new shares, buy-back)?", "A period"],
            ["Cash flow statement", "Where did cash come from and where did it go?", "A period"],
            ["Notes to accounts", "Which accounting policies were used, and what is inside each number?", "Both"],
          ]}
        />
        <p>
          Every statement must show the current period and at least one earlier period, so you can see change. A company may show
          more years if it wants. Ind AS 1 treats the statement of changes in equity as part of the balance sheet.
        </p>
        <Callout kind="note" title="Why an analyst cares">
          Market size, industry KPIs, margins and financial strength all come from these statements. This lesson reads them. Ratios
          built from them are in <Link href="/nism-research-analyst/ratio-analysis" className="font-medium text-indigo-700 underline">Ratio analysis</Link>.
        </Callout>
      </Section>

      <Section id="consolidated" title="Stand-alone and consolidated" eyebrow="8.2 Group view">
        <p>
          In law every company is its own entity, so each one prepares its own <strong>stand-alone</strong> statements. But a
          company often owns others. A parent that sells through subsidiaries would show only its own sales in its stand-alone
          accounts and miss the rest of the group. So a company with subsidiaries must also present <strong>consolidated</strong>{" "}
          statements, which treat the parent and everything it controls as one business.
        </p>
        <p>
          Control means holding more than 50% of the voting rights or the right to appoint most of the board. Even without those, a
          parent that can steer strategy and returns has de facto control and must consolidate (Ind AS 110). The controlled
          company is the <strong>subsidiary</strong>; the controlling one is the <strong>holding or parent</strong>.
        </p>
        <ConsolidationFigure />
        <p>
          SEBI requires listed companies to publish consolidated statements annually and stand-alone results every quarter. Some
          publish consolidated numbers quarterly by choice. For equity analysis, consolidated statements are usually preferred
          because they show the whole group. Quarterly consolidated numbers are valuable, because otherwise an analyst works with
          year-old group data.
        </p>
        <Callout kind="tip" title="When stand-alone still matters">
          If a subsidiary cannot send dividends up (strict capital controls in its country, or a loan covenant that bans
          dividends), the group&apos;s profit is not freely available to the parent. Then look at the parent&apos;s stand-alone
          position to see whether it can look after itself in a crisis.
        </Callout>
      </Section>

      <Section id="balance-sheet" title="The balance sheet" eyebrow="8.3 Position">
        <p>
          The balance sheet is a photograph on one date. It follows one equation:
        </p>
        <Formula tex={String.raw`\text{Assets} = \text{Liabilities} + \text{Equity}`} label="Accounting equation" />
        <p>
          Assets are items expected to give future benefit. A company recognises only those it can measure in money and has paid for,
          so a self-built brand name is not an asset, while an acquired brand is. Items are sorted by time:
          <strong> current</strong> means used, sold or settled within one operating cycle (usually one year or less),
          and <strong>non-current</strong> means longer.
        </p>
        <SubHeading>Common assets</SubHeading>
        <CompareTable
          head={["Line", "What it is", "How it is shown"]}
          rows={[
            ["Property, plant and equipment (PPE)", "Land, buildings, machines, computers", "Cost less depreciation (an asset class may be revalued as a whole under Ind AS 16)"],
            ["Capital work in progress", "PPE still being built", "Moves to PPE when ready"],
            ["Goodwill", "Price paid above the fair value of net assets bought", "Intangible; tested for impairment. If the price is below fair value, the gap goes to capital reserve in equity"],
            ["Other intangibles", "Acquired patents, copyrights, brands, internally developed software", "Cost less amortisation. Self-generated brands are not recognised"],
            ["Investments in JVs / associates", "Strategic stakes the company does not control", "Equity method: carrying value moves with its share of the investee's profit, less dividends"],
            ["Inventory", "Raw material, work in progress, finished goods", "Lower of cost and market value"],
            ["Receivables", "Owed by customers", "Net of provision for doubtful debts"],
            ["Cash and equivalents", "Cash, current accounts, short-term deposits, money-market investments", "Current"],
          ]}
        />
        <SubHeading>Liabilities and equity</SubHeading>
        <p>
          <strong>Non-current liabilities</strong> fall due after a year: long-term debt, lease liabilities (analysts often count
          them as debt), derivative losses due later, and provisions for long-dated obligations such as retirement benefits. The slice
          of a long-term loan due within the year is shown as a current liability. <strong>Current liabilities</strong> are due
          within the year: trade payables, short-term debt, unpaid expenses, advances from customers and short-term provisions.
        </p>
        <p>
          <strong>Deferred revenue</strong> is money received for service still owed. Example: a customer pays ₹ 900 for a
          6-month plan. After 2 months the company has earned ₹ 900 × 2/6 = ₹ 300 and still owes ₹ 900 × 4/6 = ₹ 600, which stays
          on the balance sheet as a liability.
        </p>
        <p>
          A <strong>provision</strong> is set aside for a specific obligation that is not fully known yet, for example warranty
          claims or an unsettled lawsuit. A <strong>reserve</strong> is part of equity and has no specific obligation behind it.
        </p>
        <CompareTable
          head={["Equity component", "Meaning"]}
          rows={[
            ["Share capital", "Face value of paid-up shares"],
            ["Share premium", "Money raised above face value in an IPO or FPO"],
            ["Retained earnings", "Profit and OCI not paid out or set aside"],
            ["General reserve", "Part of retained earnings set aside for a future purpose"],
            ["Capital and revaluation reserve", "Surplus from valuing assets above cost; usually not available as dividend"],
            ["Non-controlling (minority) interest", "Outside holders' share of a subsidiary; appears only in consolidated statements"],
          ]}
        />
        <BalanceSheetBuilder />
        <SubHeading>Balance sheet metrics analysts add</SubHeading>
        <p>
          Balance sheets rely on historical cost, so they often understate what assets are worth, and standard line items do not fit
          every question. Analysts therefore add their own measures.
        </p>
        <ul className="ml-5 list-disc space-y-1.5">
          <li>
            <strong>Total debt</strong> = long-term debt + current portion of long-term debt + short-term debt + finance lease
            obligations + accrued interest. Debt is different because it is paid in cash and carries interest.
          </li>
          <li>
            <strong>Net working capital</strong> = current assets − current liabilities. It treats short-term funds as paying for
            the operating cycle.
          </li>
          <li>
            <strong>Core working capital</strong> = inventory + trade receivables − trade payables. It leaves out short-term
            investments and the current portion of long-term debt, which do not arise from daily operations. It shows how much
            working capital finance a business needs: the company pays first and the customer pays later.
          </li>
        </ul>
        <Callout kind="tip" title="In Excel">
          Core working capital: <code>=Inventory + Receivables - Payables</code>. Total debt: <code>=SUM(LongTerm, CurrentPortion, ShortTerm, Leases, AccruedInterest)</code>.
        </Callout>
      </Section>

      <Section id="pnl" title="The profit and loss account" eyebrow="8.4 Performance">
        <p>
          The P&amp;L reports performance for a period. It is built on the <strong>accrual</strong> idea: income counts when it
          is earned and an expense when it is incurred, not when cash moves. Items of OCI are shown below net profit. Formats differ
          by industry, and regulated sectors use their own format.
        </p>
        <SubHeading>Line items</SubHeading>
        <ul className="ml-5 list-disc space-y-1.5">
          <li><strong>Revenue</strong> from the core business; <strong>other income</strong> (investment income, asset sales) is non-operating.</li>
          <li>
            <strong>Expenses</strong> common to all: employee cost (salary, benefits, stock-based pay, retirement provision),
            depreciation and amortisation, finance cost. Manufacturers add cost of raw material, purchase of stock-in-trade (goods
            resold unchanged, typical for retailers) and change in inventory of work in progress and finished goods.
          </li>
          <li>
            <strong>Depreciation</strong> spreads the cost of a tangible asset over its life, using a method that fits how the asset
            is used (years, or kilometres for a taxi fleet). <strong>Amortisation</strong> does the same for intangibles.
          </li>
          <li><strong>Finance cost</strong>: interest, processing fees and the write-off of issue expenses.</li>
          <li><strong>Exceptional items</strong>: one-offs outside normal business, such as a disaster loss or a one-time regulatory charge.</li>
          <li>
            <strong>Tax</strong> has three parts: current tax, MAT (minimum alternate tax, which can be claimed as a future credit)
            and deferred tax. Deferred tax is an accounting entry from timing differences and has no cash effect.
          </li>
          <li><strong>Profit to non-controlling interest</strong>: the part of a subsidiary&apos;s profit that belongs to outside holders.</li>
        </ul>
        <p>
          Indian disclosure is uneven: raw material is shown separately but other direct costs are not, so you usually cannot
          compute a clean gross profit (revenue less cost of goods sold).
        </p>
        <SubHeading>From a single-step to a multi-step P&amp;L</SubHeading>
        <p>
          A single-step P&amp;L adds all income and subtracts all expenses to reach profit before tax. A multi-step P&amp;L shows
          profit at each stage. Analysts redraw single-step statements into multi-step ones. Move the sliders and watch each level fall.
        </p>
        <PnlWaterfall />
        <CompareTable
          head={["Metric", "What it removes", "Why analysts use it"]}
          rows={[
            ["EBITDA", "Interest, tax, depreciation, amortisation (and non-operating items in adjusted EBITDA)", "Compares firms with different funding and asset policies; a rough proxy for operating cash profit, used as a last resort"],
            ["EBIT (operating profit)", "Interest and tax", "Shows ability to meet interest; input for interest cover and free cash flow to the firm"],
            ["PAT (net profit)", "Interest and tax paid", "What is left for dividends or reinvestment"],
            ["Adjusted PAT", "Exceptional items, with their tax effect", "Compares true recurring profit across years"],
          ]}
        />
        <p>
          When you adjust, take out the exceptional item together with its own tax effect, using a sensible tax rate for that item.
          If a company paid tax despite a loss, its effective tax rate is meaningless and you must make a judgement.
        </p>
        <SubHeading>Earnings per share</SubHeading>
        <Formula
          tex={String.raw`\text{EPS}=\dfrac{\text{PAT attributable to equity holders}}{\text{weighted average shares outstanding}}`}
          label="Basic EPS"
          where={[[String.raw`\text{weighted}`, "shares weighted by the time they were outstanding"]]}
        />
        <p>
          <strong>Diluted EPS</strong> assumes in-the-money warrants, ESOPs and convertibles have been turned into shares (and
          adjusts profit for that). For a loss-making company diluted and basic EPS are equal.
        </p>
        <SubHeading>Other comprehensive income</SubHeading>
        <p>
          OCI holds gains and losses that skip the P&amp;L: changes in revaluation surplus, re-measurement of defined benefit
          plans, foreign translation gains and losses, fair value changes of items held through OCI, and gains on effective hedges.
          The share of a subsidiary&apos;s OCI that belongs to outsiders goes to non-controlling interest.
        </p>
      </Section>

      <Section id="cash" title="Equity statement and the cash flow statement" eyebrow="8.5–8.6 Cash is a fact">
        <p>
          The <strong>statement of changes in equity</strong> shows each cause of movement in the owners&apos; funds: profit and OCI
          for the year, dividends paid, new shares issued and buy-backs. Read it when you care about what the company can pay out.
        </p>
        <p>
          Accrual accounting can make profit and cash differ. Suppose a firm buys goods for ₹ 80 and sells them for ₹ 100 on credit.
          The P&amp;L shows ₹ 20 profit but there is no cash yet, and if the customer never pays, even the ₹ 80 is gone. So cash is
          read separately, in three streams:
        </p>
        <CompareTable
          head={["Stream", "What goes in", "Typical signs"]}
          rows={[
            ["Operating", "Cash from the core business (P&L items)", "Collections +, payments to suppliers and staff −"],
            ["Investing", "Cash tied to assets (balance sheet)", "Buying assets −, selling assets +"],
            ["Financing", "Cash tied to lenders and owners", "Borrowing or issuing shares +, repaying debt or paying dividends −"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Kaveri Foods Ltd reports a net profit of ₹ 100 crore. Is it possible that its cash from operations is negative?"
          options={["No: profit and operating cash always have the same sign", "Yes: if profit is locked in receivables and inventory, cash can be negative"]}
          answer={1}
          explanation="Accrual profit counts a credit sale at once, but the cash arrives later. Receivables and inventory growing can swallow the entire profit. Try the sliders in the cash-from-operations figure below."
        />
        <CashFlowSorter />
        <p>
          The <strong>indirect method</strong> starts from net profit and converts it to operating cash flow: add back non-cash
          expenses such as depreciation, subtract any rise in receivables or inventory (cash is stuck in them) and add any rise in
          payables (the cash was kept longer).
        </p>
        <IndirectCfo />
        <Trap
          title="Profit is cash"
          wrong="Net profit ₹ 270 crore, so the company generated ₹ 270 crore of cash."
          right="Profit 270 + depreciation 180 − rise in receivables 250 − rise in inventory 60 + rise in payables 30 = cash from operations 170. The same profit gives a very different cash number once working capital moves."
          why="Profit follows the accrual calendar. Cash follows the bank statement."
        />
        <Callout kind="pitfall" title="How to read cash flows">
          Look at each stream on its own. A net figure can hide a company that is funding losses with loans. A business with
          negative operating cash flow for several years needs fresh debt or equity again and again, and will sooner or later stop
          getting it. A growing business needs cash for assets: healthy ones pay for that from operations or past savings, and
          heavy reliance on borrowing deserves caution, because assets may fetch less than book value while debts must be paid in
          full. Focus on recurring flows and adjust for one-offs.
        </Callout>
        <ThreeStatements />
      </Section>

      <Section id="notes" title="Notes, red flags and the audit report" eyebrow="8.7–8.9 The fine print">
        <SubHeading>Notes to accounts</SubHeading>
        <p>
          The notes give the <strong>significant accounting policies</strong>: for example whether depreciation uses the straight
          line or the written down value method. Any change in policy must be disclosed. Frequent changes are a reason for suspicion.
        </p>
        <p>
          <strong>Contingent liabilities</strong> depend on an uncertain future event: a lawsuit, a tax dispute, a bank guarantee,
          product warranty claims, pending investigations. They are not recorded in the accounts and sit in the notes.
          Management usually says it expects to win, so compare the amount with profit and net worth: if it is large, be careful.
        </p>
        <p>
          <strong>Off-balance sheet items</strong> are any asset or liability not on the balance sheet. The workbook lists
          contingent liabilities, operating leases and derivative contracts for trading or hedging. Negative surprises here are risks
          and need detailed reading. (One update: since Ind AS 116 took effect in April 2019, a lessee records most leases longer than 12 months on the balance sheet, as a right-of-use asset and a lease liability. Off-balance-sheet operating leases now mostly mean short or low-value leases, or accounts from before 2019.)
        </p>
        <SubHeading>Habits for reading financials (8.8)</SubHeading>
        <ul className="ml-5 list-disc space-y-1.5">
          <li>Numbers can be flattered by assumptions or creative accounting. The auditor&apos;s remarks in the fine print are very useful.</li>
          <li>A change in the accounting period makes year-on-year comparison confusing.</li>
          <li>Off items (one-offs) can raise or cut profit; study them or the analysis can flip.</li>
          <li>
            Steady performance is best for investors: growing sales and profit, rising net worth, falling debt, better margins and
            better return on net worth.
          </li>
        </ul>
        <SubHeading>The audit report (8.9)</SubHeading>
        <p>
          Management prepares the accounts. The auditor says whether they give a <strong>true and fair view</strong>, based on the
          information supplied. An auditor cannot vouch for every transaction (there are too many), so the work is: check that
          controls exist, check that they work, then check that accounting standards were followed.
        </p>
        <CompareTable
          head={["Report", "When it is given", "Analyst reaction"]}
          rows={[
            ["Clean", "Auditor has no issues; format is standard (only the Companies (Auditor's Report) Order paragraphs vary)", "Normal"],
            ["Qualified", "Whole or part of the statements are not true and fair: disagreement with a policy or serious discrepancies", "Red flag: read the stated reason"],
            ["Disclaimer", "Auditor could not verify part of the accounts because information was unavailable", "Red flag: read the stated reason"],
          ]}
        />
        <Callout kind="note" title="Beyond the workbook">
          Auditing standards also include an &quot;adverse&quot; opinion (the statements are materially wrong). The workbook lists only
          the three above, so those are the ones to learn for this exam.
        </Callout>
        <AuditLadder />
        <Trap
          title="A clean audit report means all numbers are accurate"
          wrong="The auditor signed it with no remarks, so every figure and every estimate is certainly right."
          right="A clean report says the statements give a true and fair view on the information given. The auditor tests controls and standards, not every transaction. Still read the notes."
        />
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>Fact questions and numbers in the exam style. Wrong answers cost 0.25, so skip if you are really unsure.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Eight cards. Say the answer aloud before you flip.</p>
        <RecallCards
          cards={[
            { front: "Accounting equation?", back: "Assets = Liabilities + Equity.\nEquity = assets − liabilities: what is left for the owners." },
            { front: "From revenue down to EPS, in order?", back: "Revenue − operating costs = EBITDA\n− depreciation = EBIT\n− interest = PBT\n− tax = PAT\nPAT ÷ shares = EPS." },
            { front: "Cash from operations, indirect method?", back: "PAT + depreciation − rise in receivables − rise in inventory + rise in payables." },
            { front: "Why can a profitable company run out of cash?", back: "Profit counts when earned, not when paid. Credit sales and stock build-up turn profit into receivables and inventory, not cash." },
            { front: "Why do analysts prefer consolidated statements?", back: "A group's sales and profits sit in its subsidiaries. Stand-alone shows only the parent entity; consolidated shows the whole group." },
            { front: "Does a clean audit report prove every number is accurate?", back: "No. It gives a true and fair view based on the information given. The auditor checks controls and standards, not every transaction." },
            { front: "Is a dividend an expense?", back: "No. It is a payout of profit: it lowers retained earnings and cash (financing). It never appears in the P&L." },
            { front: "₹ 900 for a 6-month plan, 2 months used: deferred revenue?", back: "Earned = 900 × 2/6 = ₹ 300.\nStill owed = 900 × 4/6 = ₹ 600, shown as a liability." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/ratio-analysis", title: "Ratio analysis", why: "Margins, returns, turnover and leverage are all built from the lines you just learned to read." },
            { href: "/nism-research-analyst/company-analysis", title: "Company analysis", why: "Financial statements are the numeric half of judging a company's strengths and weaknesses." },
            { href: "/nism-research-analyst/dcf-valuation", title: "DCF valuation", why: "Cash flows, EBIT and working capital feed free cash flow, the input of a DCF." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "Set of statements", body: "Balance sheet, P&L (with OCI), changes in equity, cash flow, notes. Formats: Schedule III and Ind AS 1. At least one prior period is shown." },
            { title: "Stand-alone vs consolidated", body: "Control = more than 50% of votes or a right to appoint most of the board (or de facto control). SEBI: consolidated annually, stand-alone quarterly. Minority interest only in consolidated statements." },
            { title: "Balance sheet", body: "A = L + E. Current = within one operating cycle. Total debt = LT + current portion + ST + leases + accrued interest. Core WC = inventory + receivables − payables." },
            { title: "P&L", body: "Revenue → EBITDA → EBIT → PBT → PAT. Adjust for exceptional items and their tax. Diluted EPS counts potential shares. Deferred tax has no cash effect." },
            { title: "Cash flow and audit", body: "Operating, investing, financing: read each separately. Persistent negative CFO is a warning. Qualified report and disclaimer are red flags; contingent liabilities live in the notes." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            q: "A company has revenue ₹ 2,400 crore, operating costs of ₹ 1,860 crore (before depreciation), depreciation ₹ 140 crore, finance cost ₹ 80 crore and a tax rate of 25%. It has 8 crore shares. Find EBITDA, PAT and EPS.",
            level: "Medium",
            a: (
              <>
                EBITDA = 2,400 − 1,860 = ₹ 540 crore. EBIT = 540 − 140 = 400. PBT = 400 − 80 = 320. Tax = 25% × 320 = 80, so PAT = ₹ 240
                crore. EPS = 240 ÷ 8 = ₹ 30 per share. In Excel: <code>=B1-B2</code>, <code>=PBT*(1-0.25)</code>, <code>=PAT/Shares</code>.
              </>
            ),
          },
          {
            q: "Using that company: PAT ₹ 240 crore, depreciation ₹ 140 crore. Receivables rose by ₹ 90 crore, inventory by ₹ 50 crore and payables by ₹ 70 crore. What is cash from operations, and what does it tell you?",
            level: "Medium",
            a: (
              <>
                CFO = 240 + 140 − 90 − 50 + 70 = ₹ 310 crore. It is above PAT because depreciation is non-cash, and the rise in payables
                partly offsets the cash stuck in receivables and inventory. Cash conversion is 310 ÷ 240 ≈ 129%, but check whether
                that comes only from paying suppliers late.
              </>
            ),
          },
          {
            q: "Why do analysts prefer consolidated statements, and when does the stand-alone view still matter?",
            level: "Easy",
            a: "Consolidated statements combine the parent and all the companies it controls, so they show the group's real sales, profit and debt. Stand-alone shows only the parent as a legal entity. The stand-alone view still matters when subsidiaries cannot send cash up to the parent (capital controls, loan covenants against dividends), because then the parent must meet its own obligations from its own resources.",
          },
          {
            q: "Distinguish provisions, reserves and contingent liabilities.",
            level: "Medium",
            a: "A provision is an amount set aside for a specific obligation that cannot yet be fully measured (warranty, retirement benefits), and it is a liability. A reserve is part of equity set aside from profit with no specific obligation. A contingent liability depends on an uncertain future event (a lawsuit, a tax dispute, a guarantee) and is not recorded in the accounts; it appears in the notes, so the analyst compares its size with profit and net worth.",
          },
          {
            q: "A company reports a rising profit for four years but its cash from operations is negative each year. What should an analyst conclude?",
            level: "Hard",
            a: "Profit is not turning into cash. Likely causes are credit sales that are not collected, inventory build-up, or aggressive accounting. Because the business needs cash, it must keep borrowing or raising equity to fund itself, and this stops when lenders and investors lose confidence. Read the working-capital notes, the accounting policies and the auditor's remarks, and check whether receivables are growing faster than sales.",
          },
          {
            q: "What is the difference between a qualified report and a disclaimer, and what does each signal to an analyst?",
            level: "Hard",
            a: "A qualified report means the auditor believes whole or part of the statements do not give a true and fair view (a disagreement with a policy, or serious discrepancies). A disclaimer means the auditor could not verify part of the accounts because information was unavailable. In both cases the auditor explains why, and in both the analyst should treat the affected numbers with caution. A clean report is the standard format with no such issues, but it does not guarantee accuracy of every transaction.",
          },
        ]}
      />
    </>
  );
}
