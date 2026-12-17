import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ChecklistAudit, ConsistencyCheck, NismDrill, ReportAnatomy, TargetRating, WritingSorter } from "./widgets/research-reports";

function IdeaPicture() {
  return (
    <svg viewBox="0 0 260 90" className="h-auto w-full max-w-sm" role="img" aria-label="Numbers are turned into a view, which is delivered to the reader">
      <rect x="4" y="25" width="64" height="40" rx="6" fill="#e0e7ff" stroke="#6366f1" />
      <text x="36" y="49" textAnchor="middle" fontSize="11" fill="#312e81">Numbers</text>
      <rect x="98" y="25" width="64" height="40" rx="6" fill="#fef3c7" stroke="#d97706" />
      <text x="130" y="49" textAnchor="middle" fontSize="11" fill="#78350f">One view</text>
      <rect x="192" y="25" width="64" height="40" rx="6" fill="#dcfce7" stroke="#16a34a" />
      <text x="224" y="49" textAnchor="middle" fontSize="11" fill="#14532d">Reader</text>
      <path d="M70 45 H96 M164 45 H190" stroke="#52525b" strokeWidth="2" fill="none" />
      <text x="83" y="38" textAnchor="middle" fontSize="9" fill="#52525b">analyse</text>
      <text x="177" y="38" textAnchor="middle" fontSize="9" fill="#52525b">explain</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Most analysts read the same annual reports and reach similar conclusions. What sets a report apart is how well it turns numbers into a clear view the reader can use. This
        lesson covers the qualities of a good report, how to write one, how ratings and target prices are stated, and the checklist method that keeps the work disciplined.
      </Lead>

      <BigIdea
        hook="A research report turns numbers into one clear, consistent view for a specific reader."
        because="Everyone has the same information, so the value an analyst adds is the thinking and the way it is put across. A checklist keeps that thinking disciplined."
        mnemonic="Plan, Draft, Edit: then check the numbers agree."
      >
        <IdeaPicture />
      </BigIdea>

      <Section id="purpose" title="What a good report does" eyebrow="Qualities">
        <p>
          A research report is a document with several jobs at once. It presents an investment idea, it gives a view of the market, and it analyses a company in detail. Because
          all analysts see more or less the same filings, the way the work is presented matters as much as the analysis. Communication is part of the job.
        </p>
        <p>
          Writing a report is partly a creative task: how to structure it and how to put the message across. There is no single recipe, but the chapter names five ground rules.
        </p>
        <CompareTable
          head={["Ground rule", "In practice"]}
          rows={[
            ["Clarity of idea", "Know the one thing you want the reader to take away, and say it early."],
            ["Simplicity of delivery", "Short sentences, plain words, no needless detail."],
            ["Presenting the argument clearly", "Each claim has a number or a reason the reader can check."],
            ["Narrative structure", "The sections follow a story: idea, business, numbers, value, risks."],
            ["Reports tailored to the reader type", "A fund manager, a retail client and a bank desk want different depth."],
          ]}
        />
        <ReportAnatomy />
        <p>
          The mock page above has every main block. A rating is not enough on its own. It sits beside its time horizon and the meaning of the rating, which you will see in the
          next sections. Required disclosures and the analyst&rsquo;s details are set by SEBI; the exact list is taught in the{" "}
          <Link className="font-semibold text-indigo-700 underline" href="/nism-research-analyst/ra-regulations">
            SEBI rules for research analysts
          </Link>{" "}
          lesson.
        </p>
      </Section>

      <Section id="process" title="Plan, draft, edit" eyebrow="Writing">
        <p>
          Like any writing project, a report goes through three steps: planning, drafting and editing. The usual sections are company business, peer group analysis,
          shareholding pattern, key strengths, key concerns, industry overview, company fundamentals, key financial indicators and financials.
        </p>
        <StepsText />
        <SubHeading>Fact-based and view-based sections</SubHeading>
        <CompareTable
          head={["", "Fact-based sections", "View-based sections"]}
          rows={[
            ["Which", "Peer group analysis, shareholding pattern, company fundamentals, key financial indicators, financials", "Company business, key strengths, key concerns, industry overview"],
            ["Source", "Annual reports, quarterly reports, own calculations", "Talks with management, the analyst's understanding of the business and industry"],
            ["Effort", "Mostly filling a template, then rechecking", "Needs real understanding and judgement"],
          ]}
        />
        <p>
          Charts help. Visual data is easier to understand than a page of numbers, so analysts use data-visualisation software. After the draft, recheck the financial figures and fix
          spelling and grammar.
        </p>
        <WritingSorter />
        <SubHeading>Why many reports fail</SubHeading>
        <p>
          Thousands of reports appear after every results season and only a few get attention. The reasons the chapter lists for failure: unnecessary details, long sentences, no
          proper structure, inconsistent views and complex language.
        </p>
        <Trap
          title="A longer, more detailed report is a better report"
          wrong="Adding every figure you found: a 40-page note nobody finishes, with the idea buried on page 30."
          right="One clear idea up front, short sentences, a proper structure, and only the detail that supports the view."
          why="Unnecessary detail and long sentences are on the list of reasons reports fail."
        />
        <Callout kind="note" title="What does not count as a 'research report'">
          The definition leaves out several communications: comments on general market trends, discussion of broad-based indices, commentary on economic, political or market
          conditions, periodic reports to unit holders and clients of portfolio managers or investment advisers, internal communications not given to clients, offer documents and
          prospectuses, statistical summaries of company financial data, and technical analysis of sector or index demand and supply. SEBI may add others.
        </Callout>
      </Section>

      <Section id="ratings" title="Ratings, targets and consistency" eyebrow="Recommendations">
        <p>
          Analysts rate stocks with a few common words: buy, overweight, hold, underweight and sell. A rating reflects the analyst&rsquo;s view on the total return the security will give
          over a stated time horizon, or on its return relative to the market or to its peers. Different firms define the words differently, so a good report writes down what its
          own rating means.
        </p>
        <p>
          One example convention from the chapter: &quot;buy&quot; means an expected return of more than 10% over the next 12 months, &quot;hold&quot; means a return between −10% and
          +10%, and &quot;sell&quot; means below −10%. Treat that as one house policy, not a rule.
        </p>
        <CompareTable
          head={["Rating words", "What they say"]}
          rows={[
            ["Buy, hold, sell", "Expected total return over a stated horizon (for example 12 months)."],
            ["Accumulate, reduce", "A trigger for the stock is expected within the time frame, which should bring the returns."],
            ["Outperformer, performer or neutral, underperformer", "Expected return compared with the sector or market; the analyst may even state by how much."],
            ["Overweight, equal weight, underweight", "A stock or sector expected to do better than, in line with, or worse than the market."],
          ]}
        />
        <p>Always read what the analyst means by the word before acting on it.</p>
        <Trap
          title="'Overweight' means the analyst says to buy a lot"
          wrong="Reading overweight as a size instruction: 'put a big position in this'."
          right="Overweight is relative: the stock or sector is expected to beat the market. Equal weight means in line; underweight means worse."
          why="These words describe expected performance against the market, not how many shares to hold."
        />
        <QuickCheck
          kind="predict"
          question="Under a policy of 'Buy above +10% over 12 months', a stock is at ₹ 200 and the target price is ₹ 220. Rating?"
          options={["Buy", "Hold", "Sell"]}
          answer={1}
          explanation="The return is exactly +10%. The policy says Buy needs MORE than 10%, so this is Hold. Small changes in the estimate flip ratings near the limits: try it below."
        />
        <TargetRating />
        <p>
          The target price here is simply the EPS estimate times the multiple. Total return adds the expected dividend to the price gain. If the target is for 24 months, the
          12-month policy needs the return per year, so the figure is annualised. The grid shows how fragile a rating near a band edge is: a small change in EPS or multiple moves it.
        </p>
        <SubHeading>Keep the numbers consistent</SubHeading>
        <p>
          Inconsistent views are a listed reason why reports fail. The same EPS, margin and upside must appear everywhere. Recheck every number against the table before you publish.
        </p>
        <ConsistencyCheck />
        <Callout kind="note" title="In Excel">
          Upside to target: =target/price-1. Target from earnings: =EPS*multiple. Annualised return over 24 months: =(1+total_return)^(12/24)-1.
        </Callout>
      </Section>

      <Section id="checklist" title="The checklist approach" eyebrow="Discipline">
        <p>
          In the age of information overload it is easy to drown in data, and sources can contradict each other. Writing down the important decision drivers in a disciplined way
          keeps decisions consistent. The market rewards disciplined investing and often punishes an emotional or disorganised approach. Pilots have used checklists for decades to
          avoid accidents, and analysts can use them to research new ideas, run an existing portfolio and exit positions.
        </p>
        <KeyIdeas
          items={[
            { title: "Avoids lazy mistakes", body: "No skipping steps or taking shortcuts." },
            { title: "Keeps you disciplined", body: "You do what you meant to do, every time." },
            { title: "Objective and fact-based", body: "The decision rests on written answers, not mood." },
            { title: "Leaves a trail", body: "You can review the record and improve the checklist over time." },
          ]}
        />
        <p>
          In his book <em>The Checklist Manifesto</em>, Dr Atul Gawande separates errors of ignorance (mistakes from not knowing) from errors of ineptitude (mistakes from using what
          you know wrongly). The second kind can largely be avoided by following a checklist.
        </p>
        <SubHeading>The sample checklist</SubHeading>
        <p>
          The workbook gives a sample checklist, and says its questions and its financial thresholds are indicative only: add, delete or edit them to suit you. It has three parts,
          followed by a final decision.
        </p>
        <CompareTable
          head={["Part", "Typical questions"]}
          rows={[
            [
              "Qualitative",
              "How does the business make money? Is the output a necessity? Substitutes and competition? Entry barriers? Moat? Pricing power? Input supply? Risks? Management quality; promoter stake, insider buying or selling, pledge, buy-backs; shareholding pattern; governance report; any catalyst; strengths, weaknesses, opportunities and threats.",
            ],
            [
              "Quantitative",
              "Steady revenue growth; stable, growing profit (net margin above 10%, EPS up over 5 years); low leverage (debt-to-equity below 1, interest cover above 3); returns (ROE and ROCE above 15%); dividend record; positive operating and free cash flow; auditor qualifications; notes to accounts and accounting-policy changes; capex plans and how they will be financed.",
            ],
            [
              "Valuation",
              "Intrinsic value and confidence in it; cheap or dear against its own history, peers and the market (P/E, P/BV, price to sales); margin of safety; why the market may be mispricing it.",
            ],
            ["Final decision", "Taken after the three parts above are answered."],
          ]}
        />
        <p>Sample reports can be browsed on the BSE and NSE research-report pages. The chapter points to both sites.</p>
        <ChecklistAudit />
        <Trap
          title="A checklist makes the decision for you"
          wrong="Tick every box and the answer is automatic."
          right="A checklist makes sure nothing is skipped and records the reasoning. The analyst still has to judge the answers."
          why="Thresholds like ROE above 15% are only indicative, and you may edit them."
        />
        <QuickCheck
          question="In the sample checklist, a question about debt-to-equity and interest cover belongs to which part?"
          options={["Qualitative parameters", "Quantitative parameters", "Valuation parameters", "Final decision"]}
          answer={1}
          explanation="Leverage is measured from the financial statements, so it sits in the quantitative part. Management quality and pledge are qualitative; margin of safety is valuation."
        />
      </Section>

      <Section id="drill" title="Exam practice" eyebrow="Drill">
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Eight cards. Flip each, then rate how well you knew it.</p>
        <RecallCards
          cards={[
            { front: "The five ground rules of a good report?", back: "Clarity of idea, simple delivery, a clear argument, narrative structure, and a report tailored to the reader type." },
            { front: "What are the three steps of writing a report?", back: "Planning, drafting, editing. After the draft, recheck figures, spelling and grammar." },
            { front: "Formula: upside to target price?", back: "(Target − current price) ÷ current price. Divide by the CURRENT price, not the target." },
            { front: "Formula: target price from earnings?", back: "Target price = EPS estimate × target P/E multiple. Example: ₹ 28 × 18 = ₹ 504." },
            { front: "Why must a report spell out what 'Buy' means?", back: "Firms define ratings differently, so the report states the meaning and the time horizon (for example, 12 months)." },
            { front: "Why use a checklist?", back: "It stops lazy shortcuts, keeps you disciplined, favours facts and leaves a trail you can review and correct." },
            { front: "Does 'overweight' mean buy a large quantity?", back: "No. It is relative: expected to do better than the market. Equal weight: in line. Underweight: worse." },
            { front: "Price ₹ 200, target ₹ 220, 'Buy above +10%'. Rating?", back: "Return is exactly +10%, not above it. Hold." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/ra-regulations", title: "SEBI rules for research analysts", why: "The mandatory disclosures that every report must carry." },
            { href: "/nism-research-analyst/relative-valuation", title: "Relative valuation", why: "Where the target multiple in a report comes from." },
            { href: "/nism-research-analyst/company-analysis", title: "Company analysis", why: "The qualitative and quantitative questions the checklist asks." },
            { href: "/nism-research-analyst/ratio-analysis", title: "Ratio analysis", why: "ROE, ROCE, leverage and margin tests used in the quantitative checklist." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revision">
        <KeyIdeas
          items={[
            { title: "Qualities", body: "Clarity of idea, simplicity, clear argument, narrative structure, reader-specific. Fail: detail, long sentences, no structure, inconsistent views, complex language." },
            { title: "Process", body: "Plan, draft, edit. Fact-based: peers, shareholding, fundamentals, financials. View-based: business, strengths, concerns, industry." },
            { title: "Ratings", body: "Buy/hold/sell give expected return over a horizon; overweight, equal weight, underweight and outperformer words are relative. Define them in the report." },
            { title: "Numbers", body: "Target = EPS × multiple. Upside = target ÷ price − 1. Add the dividend for total return." },
            { title: "Checklist", body: "Qualitative, quantitative, valuation, then the decision. Indicative thresholds (ROE and ROCE above 15%, D/E below 1, interest cover above 3). It leaves a trail." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Analysts read the same filings. How does one report stand out?",
            a: "Through communication: a clear idea, simple delivery, a well-presented argument, a narrative structure and a report written for the reader type. Conclusions and presentation differ, not the raw information.",
          },
          {
            level: "Easy",
            q: "Name the fact-based and view-based sections of a report and their sources.",
            a: "Fact-based: peer group analysis, shareholding pattern, company fundamentals, key financial indicators and financials; sources are annual and quarterly reports and calculations. View-based: company business, key strengths, key concerns and industry overview; sources are talks with management and the analyst's understanding.",
          },
          {
            level: "Medium",
            q: "A report says 'overweight' on Sahyadri Cement. What does it mean, and what must you check before acting?",
            a: "It means the stock is expected to do better than the market. It does not say how much to buy. Check how that firm defines the rating and the time horizon, because definitions differ between firms.",
          },
          {
            level: "Medium",
            q: "EPS estimate ₹ 24, target multiple 15, current price ₹ 300, expected dividend ignored. Target price, upside, and rating under 'Buy above +10%, Hold −10% to +10%, Sell below −10%'?",
            a: "Target = 24 × 15 = ₹ 360. Upside = (360 − 300) ÷ 300 = 20%. Above +10%, so Buy. In Excel: =24*15 and =360/300-1.",
          },
          {
            level: "Hard",
            q: "A 24-month target of ₹ 288 for a stock at ₹ 240, no dividend. Under a policy defined over 12 months (Buy above +10%), what is the rating?",
            a: "Total return over 24 months = 288 ÷ 240 − 1 = 20%. Per year: 1.20^(1/2) − 1 ≈ 9.54%. That is not above 10%, so Hold. Excel: =(288/240)^(12/24)-1.",
          },
          {
            level: "Hard",
            q: "Why use a checklist, and what kind of error does it mainly prevent?",
            a: "It avoids lazy mistakes and shortcuts, keeps the analyst disciplined, supports objective fact-based decisions and leaves a trail that can be reviewed and improved. Following Dr Gawande, it mainly prevents errors of ineptitude (misusing what you know), not errors of ignorance.",
          },
        ]}
      />
    </>
  );
}

function StepsText() {
  return (
    <ul className="my-3 list-disc space-y-1 pl-5">
      <li>
        <strong>Plan:</strong> decide how to approach each section and give each a deadline. Results season piles up work, and a delay then cascades.
      </li>
      <li>
        <strong>Draft:</strong> most firms have a template, so the structure is ready. Fact sections are largely filled in from filings; the key sections need an understanding of
        the business and talks with management.
      </li>
      <li>
        <strong>Edit:</strong> recheck figures, spelling and grammar.
      </li>
    </ul>
  );
}
