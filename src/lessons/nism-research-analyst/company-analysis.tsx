import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  AdvantageMatch,
  BusinessModelExplorer,
  EsgSorter,
  GovernanceFlags,
  NismDrill,
  PricingPowerLab,
  RatingLadder,
  RiskCards,
  SwotSorter,
} from "./widgets/company-analysis";

function SwotPicture() {
  return (
    <svg viewBox="0 0 240 140" className="h-auto w-full max-w-sm" role="img" aria-label="A company drawn as a house. Strengths and weaknesses are inside; opportunities and threats are outside.">
      <rect x="60" y="40" width="120" height="80" rx="6" fill="#f4f4f5" stroke="#52525b" strokeWidth="2" />
      <polygon points="50,40 120,8 190,40" fill="#e4e4e7" stroke="#52525b" strokeWidth="2" />
      <text x="120" y="72" textAnchor="middle" fontSize="12" fill="#18181b">Inside the firm</text>
      <text x="120" y="96" textAnchor="middle" fontSize="16" fontWeight="700" fill="#18181b">S and W</text>
      <text x="30" y="70" textAnchor="middle" fontSize="16" fontWeight="700" fill="#2563eb">O</text>
      <text x="30" y="88" textAnchor="middle" fontSize="10" fill="#52525b">outside</text>
      <text x="210" y="70" textAnchor="middle" fontSize="16" fontWeight="700" fill="#dc2626">T</text>
      <text x="210" y="88" textAnchor="middle" fontSize="10" fill="#52525b">outside</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        The economy and the industry set the weather. The company decides how well it sails in it. In this lesson you ask
        what the firm really sells, why customers pick it, whether it can set its own prices, who runs it and who
        watches the people who run it. Numbers come in the{" "}
        <Link className="underline" href="/nism-research-analyst/financial-statements">financial statements</Link> and{" "}
        <Link className="underline" href="/nism-research-analyst/ratio-analysis">ratio</Link> lessons; here we study the
        business behind them.
      </Lead>

      <BigIdea
        hook="First know what the company sells and why people pay for it; then sort what is inside it (strengths, weaknesses) from what is outside it (opportunities, threats); then check who watches the owners."
        because="Shareholders own the firm but managers run it, so a smart analyst looks at the business model, the edge over rivals and the governance structure before trusting any forecast."
        mnemonic="SW live inside the house; O and T knock at the door."
      >
        <SwotPicture />
      </BigIdea>

      <Section id="role" title="Why analyse the company" eyebrow="Basics">
        <p>
          A company is a small unit inside an industry, and the industry sits inside the economy. Outside forces hit every
          firm in the industry. But two firms in one industry can still do very differently, because of things that belong
          to each company alone. After studying the economy and the industry, the analyst asks company-level questions:
        </p>
        <StepsList
          items={[
            { title: "What is the business?", body: "This also decides which industry the firm belongs to, so it comes first." },
            { title: "What is the business model?", body: "How does it make money?" },
            { title: "Does it have an edge over rivals?", body: "A competitive advantage." },
            { title: "Can it use opportunities and survive threats?", body: "Does it have the capability?" },
            { title: "Is management able to choose and carry out a strategy?", body: "And does it share a vision and near-term expectations?" },
            { title: "Is there a governance structure that makes the board and managers act for shareholders?", body: "And is it actually followed?" },
          ]}
        />
        <p className="mt-3">
          Most of these questions are about quality, not numbers. Even so, the analyst should look for data that backs up
          each answer, and should dig past the first, easy reply.
        </p>
      </Section>

      <Section id="business-model" title="Business and business model" eyebrow="Basics">
        <p>
          Buying shares means owning part of a business, so the first test is simple: can you say in one clear line what the
          company does, who its customers are and why they buy? If not, stop there. Around 7,800 companies are listed and active on Indian exchanges
          and nobody can follow them all. It is better to hold a few firms you understand than many you do not.
        </p>
        <p className="mt-3">
          Every sector has its own yardsticks. Two firms in the same sector can also run the same business in very different
          ways, and that difference shows up in earnings. That is why analysts compare <b>business models</b>, not just
          products.
        </p>
        <CompareTable
          head={["Sector", "Parameters analysts watch"]}
          rows={[
            ["Retail", "Footfalls and same-store sales (SSS)"],
            ["Banking", "Net Interest Income (NII) and Net Interest Margin (NIM)"],
            ["Telecom", "Average Revenue Per User (ARPU)"],
            ["Hotels", "Average room tariff"],
          ]}
        />
        <BusinessModelExplorer />
      </Section>

      <Section id="pricing-power" title="Pricing power and how long it lasts" eyebrow="Core">
        <p>
          <b>Pricing power</b> is a company&apos;s ability to decide and charge the price of its products on its own. A firm with
          it can pass a rise in input costs on to customers and can lift prices when demand is strong, so its margin holds or
          grows. A firm without it takes the market price and absorbs the cost shock.
        </p>
        <CompareTable
          head={["Level", "Driver", "Why it matters"]}
          rows={[
            ["Industry", "How intense competition is", "More rivals, less room to set price"],
            ["Industry", "Price elasticity of the product", "If customers react sharply to price, a rise loses volume"],
            ["Industry", "How commoditised the product is", "Identical products compete on price alone"],
            ["Company", "Natural leadership", "Smaller firms price off the leader's list"],
            ["Company", "Brand affinity", "Loyal customers accept a higher price"],
            ["Company", "Cost base", "A low cost lets a firm cut price while rivals cannot follow"],
          ]}
        />
        <Formula
          tex={String.raw`\text{Profit} = (\text{price} - \text{cost per unit}) \times \text{units sold}`}
          label="Profit per period (before fixed costs)"
        />
        <QuickCheck
          kind="predict"
          question={"A firm sells 1,000 units at ₹ 100 with a cost of ₹ 70 per unit. It raises the price by 10% and loses 8% of its volume. What happens to profit?"}
          options={["It falls, because it lost customers", "It rises", "It stays the same"]}
          answer={1}
          explanation={"New profit = (110 - 70) x 920 = ₹ 36,800, against (100 - 70) x 1,000 = ₹ 30,000 before. Each unit now earns ₹ 40 instead of ₹ 30, and volume could fall as much as 25% before the rise stopped paying. Try it below."}
        />
        <PricingPowerLab />
        <p className="mt-3">
          Pricing power also has a lifespan. It is <b>sustainable</b> only while its source lasts: a brand must stay loved,
          a cost lead must stay ahead, a leader must stay the leader. Industry-wide factors can wear it down for everyone.
          Studying it helps the analyst pick both the industries that will do well and the firm in each industry that will
          beat its peers.
        </p>
      </Section>

      <Section id="advantage-swot" title="Competitive advantage and SWOT" eyebrow="Core">
        <SubHeading>Three ways to beat rivals</SubHeading>
        <CompareTable
          head={["Edge", "What it needs", "Analyst's check"]}
          rows={[
            ["Product differentiation (better quality or functions)", "Strong R&D and a culture of innovation", "Compare products and demand data, not marketing claims"],
            ["Competitive pricing from operational efficiency", "A genuine low-cost advantage", "A price cut with no cost edge is copied and cannot last"],
            ["Better execution", "Good communication, focused sales strategy", "Past track record of the company and its management"],
          ]}
        />
        <p className="mt-3">
          If the products look alike, buyers go for the lower price. Where products differ (a Camry against a Civic, say),
          prices are hard to compare like for like. Then the analyst asks which offers better value for money, using
          customer surveys or how similar models sold earlier.
        </p>
        <AdvantageMatch />

        <SubHeading>SWOT: inside versus outside</SubHeading>
        <p>
          SWOT stands for strengths, weaknesses, opportunities and threats. <b>Strengths and weaknesses are internal;
          opportunities and threats come from outside.</b> There are two ways to run it. The first lists strengths and
          weaknesses and then looks for opportunities and threats; it suits managers choosing a strategy. The second lists
          opportunities and threats first, then asks which strengths help use them and which weaknesses expose the firm. An
          outside equity analyst studies the environment before the company (E-I-C), so the second approach fits better.
        </p>
        <CompareTable
          head={["Part", "Typical sources"]}
          rows={[
            ["Strengths", "Strong finances; valuable intellectual property; low customer concentration; low costs or high margins; parent or government support; strong execution record"],
            ["Weaknesses", "Weak finances; high fixed costs; thin margins that turn negative in a slowdown; high customer concentration; big legal cases; no experience in a new strategy or market"],
            ["Opportunities", "Events that speed growth (new battery technology, firms moving production out of China); new business from technology or regulation; new geographies opening; weak rivals leaving or being bought"],
            ["Threats", "Recession; regulatory headwinds (e.g. a plastics ban); technology that disrupts (AI against repetitive BPO work); deregulation that invites new entrants"],
          ]}
        />
        <Trap
          title="High customer concentration is a threat"
          wrong="One buyer gives 60% of sales, so it is a threat from the market."
          right="It is a weakness: the cause sits inside the firm, in how it chose its customers."
          why="Test: ask whether the factor lies inside the firm or outside it. Inside means strength or weakness."
        />
        <Callout kind="note" title="Use SWOT with care">
          Focus on strengths and weaknesses that link to a real opportunity or threat. A weakness that no opportunity
          exposes is not urgent, and one weak quarter is not a weakness unless it costs a chance or a loan. List only events
          with a reasonable chance of occurring, because a list of every black-swan event is too long to be useful. An
          outsider also cannot see everything, such as a promoter&apos;s political clout or hidden accounting problems.
        </Callout>
        <SwotSorter />
      </Section>

      <Section id="management" title="Management quality and governance" eyebrow="Core">
        <p>
          Shareholders own the company but a management team runs it day to day, reporting to a board that shareholders
          appoint. This split creates <b>agency risk</b>: managers might pursue their own interests, or simply lack the
          skill. Checking competence is hard; checking integrity is almost impossible, and it is wrong to doubt someone&apos;s
          honesty without evidence. So the analyst studies the <b>governance structure</b>, which should stop or at least
          catch bad conduct.
        </p>

        <SubHeading>Is management competent? Ten questions</SubHeading>
        <CompareTable
          head={["Question", "What to remember"]}
          rows={[
            ["Education and years of experience", "Degrees do not settle it, but a long record means more storms survived"],
            ["Track record in earlier senior roles", "Useful but not final: results also depend on markets and colleagues"],
            ["Tenure at this company and results in it", "Success elsewhere may not transfer; long, successful service here is a better sign"],
            ["A vision for long-term goals", "Value builds over years; management need not reveal every detail to rivals"],
            ["Experience in the current strategy", "A firm betting on innovation needs leaders who have led research projects"],
            ["Guidance and whether it is met", "Meeting or beating guidance suggests control"],
            ["Timely regulatory compliance", "Missed deadlines suggest loss of control, and raise an integrity concern"],
            ["Delegated decision making", "If decisions sit with a few people, losing them creates keyman risk"],
            ["Succession plan", "Lets the firm carry on if top managers leave"],
          ]}
        />

        <SubHeading>Is the governance sound?</SubHeading>
        <p>
          Corporate governance is the set of rules and processes for running a firm so that all stakeholders (shareholders,
          lenders, employees, suppliers, customers) are protected, with extra care for minority (non-promoter) shareholders.
          In India SEBI sets the standards. Regulatory standards are <b>minimums</b>; stronger firms go beyond them.
        </p>
        <CompareTable
          head={["Check", "Ideal", "SEBI requirement as in the workbook"]}
          rows={[
            ["Board composition", "Majority independent", "Independent directors at least 50% if the chairman is an executive director; otherwise at least one-third"],
            ["Chairman vs MD/CEO", "Roles separate", "Mandatory for the top 1,000 listed companies; the CEO should then not be from the promoter group"],
            ["Nomination committee for independent directors", "Only independent directors", "Executives should have no role in appointing them"],
            ["Auditor independence", "Auditor not dependent on one client", "Fees from the group below 10% of the auditor's overall income"],
            ["Auditor rotation", "Rotate", "Once in five years (workbook). The Companies Act lets a listed company keep an individual auditor for one 5-year term and an audit firm for two"],
            ["Audit committee", "All independent", "At least two-thirds independent"],
            ["Related-party transactions", "Audit committee pre-approves", "Placed before the audit committee; a deal not at arm's length needs a justification (pre-approval is not mandated)"],
            ["Remuneration committee", "All independent", "All members non-executive, chaired by an independent director"],
            ["Pay of independent directors", "Full disclosure", "All income from the company disclosed so independence can be judged"],
          ]}
        />

        <SubHeading>Promoters and pledged shares</SubHeading>
        <p>
          A <b>promoter</b> is, in practice, someone from the founding group or the controlling shareholders who is named or
          identified as a promoter. A strong promoter can steer management in the interest of the firm, but can also push
          it toward deals that favour the promoter group, such as related-party transactions, at the cost of minority
          holders. So the analyst tracks how much the promoters hold and how that changes.
        </p>
        <p className="mt-3">
          Promoters needing money often <b>pledge</b> shares instead of selling. The lender applies a <b>haircut</b>: it
          lends less than the market value, so the collateral is still enough if the price drops a little. A small pledge is
          a normal way to raise funds. A high pledge is risky: a price fall wipes out the lender&apos;s cushion, the lender may
          sell the shares, and that selling pushes the price down further.
        </p>
        <Trap
          title="Any pledge means the promoter is in trouble"
          wrong="Promoter shares are pledged, so the company must have governance problems."
          right="Pledging alone is a routine way to raise funds. The worry is a high pledged share, which can spiral if the price falls."
        />
        <GovernanceFlags />
        <QuickCheck
          question="A company has a 12-member board with an executive chairman. 5 directors are independent. What does SEBI's rule say?"
          options={["Fine: 5 is more than one-third", "Short: at least 6 must be independent", "Short: at least 8 must be independent", "Fine: only the audit committee needs independence"]}
          answer={1}
          explanation="With an executive chairman at least 50% of 12 = 6 directors must be independent. The one-third rule applies only when the chairman is not an executive director."
        />
      </Section>

      <Section id="risk-rating-esg" title="Business risks, credit rating, ESG and sources" eyebrow="Core">
        <p>
          <b>Risks.</b> Promoters talk about the grand future, seldom about the road to it. A cheap foreign loan looks
          attractive until you add currency risk. Entrepreneurs can absorb shocks; not every investor can. The analyst keeps
          asking &ldquo;what could go wrong?&rdquo; across business, operations and execution, including risks nobody has
          seen yet. A promoter who says nothing can go wrong does not know what he does not know.
        </p>
        <RiskCards />
        <p className="mt-4">
          <b>Credit rating.</b> A rating, issued by a rating agency, is an opinion on how well a borrower can service its
          debt. It is given for the issuer and for individual debt instruments, and separately for short and long term.
          Equity investors care because lenders are paid before shareholders: the rating shows the financial risk and shapes
          the return shareholders will demand. Reading the rating history also shows how management reacts to outside
          feedback. If the agency&apos;s stated concerns shrink from report to report, management listens.
        </p>
        <RatingLadder />
        <Callout kind="note" title="About the ladder">
          The workbook does not list rating symbols. The ladder here is the common letter scale used by agencies, with
          BBB- as the lowest investment-grade notch, so use it for understanding and check an agency&apos;s own definitions.
        </Callout>
        <p className="mt-4">
          <b>ESG.</b> ESG means Environment, Social and Governance. Environment asks how the company&apos;s activities affect
          nature (low emissions and pollution rank better). Social covers human rights, gender equality and similar causes.
          Governance covers the standards above. ESG investors use these as a filter to shortlist firms, then do all the
          usual analysis. Supporters say it also pays: fewer regulatory or activist shocks, good recall that helps hiring and
          selling, and lower perceived risk that cuts the cost of capital. SEBI named the top 1,000 listed companies to make
          ESG disclosures in the Business Responsibility and Sustainability Report (BRSR) format from FY2023.
        </p>
        <EsgSorter />
        <p className="mt-4">
          <b>Sources of information.</b> Annual and quarterly reports are the easiest to get and the most reliable and
          consistent. Others are conference-call transcripts, investor presentations, management interviews, the company
          website, the Ministry of Corporate Affairs website, rating agency reports, media reports, the parent
          company&apos;s report, competitors&apos; websites, print media, talks with suppliers, vendors, customers and competitors,
          and the BRSR report for ESG data. A good analyst tracks a company&apos;s disclosures, commitments and deliveries
          over time.
        </p>
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>Mixed questions on the whole chapter, including case-lets and board-size numbers. Wrong answers cost 0.25 marks.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer aloud, then check.</p>
        <RecallCards
          cards={[
            { front: "Which SWOT parts are internal, and which external?", back: "Strengths and weaknesses are internal. Opportunities and threats are external." },
            { front: "What is pricing power?", back: "The ability to set and charge the price of your products independently, so rising input costs can be passed on." },
            { front: "When is a price-cut strategy sustainable?", back: "Only with a low-cost advantage. Otherwise rivals copy the cut and everyone's margin falls." },
            { front: "Why does a 10% price rise with an 8% volume loss still raise profit?", back: "The margin per unit rises more than volume falls: at price 100, cost 70, profit goes from 30,000 to 36,800." },
            { front: "Does a customer base of one big buyer count as a threat?", back: "No. It is inside the firm, so it is a weakness (customer concentration)." },
            { front: "Independent directors needed: executive chairman vs other chairman?", back: "Executive chairman: at least 50% of the board. Otherwise at least one-third." },
            { front: "Auditor rules in one line?", back: "Fees from the group below 10% of the auditor's income, and rotate the auditor once in five years." },
            { front: "Why is a high promoter pledge risky?", back: "A fall in price removes the lender's margin, forcing a sale that pushes the price lower still." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/industry-analysis", title: "Industry analysis", why: "Industry factors (competition, commoditisation) set the pricing power a company starts with." },
            { href: "/nism-research-analyst/financial-statements", title: "Reading financial statements", why: "Strength or weakness claims about debt, cash and margins must be checked in the statements." },
            { href: "/nism-research-analyst/ratio-analysis", title: "Ratios, DuPont & forecasting", why: "Margins and leverage turn a pricing-power or credit-rating story into numbers." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Company questions", body: "What is the business, what is the model, is there an edge, can it use opportunities, is management able, is governance sound and followed." },
            { title: "Pricing power", body: "Industry drivers: competition, elasticity, commoditisation. Company drivers: leadership, brand, cost base." },
            { title: "Edges and SWOT", body: "Product features, low-cost pricing, execution. SW inside, OT outside. Outsiders prefer starting from opportunities and threats." },
            { title: "Governance numbers", body: "Independent directors 50% (executive chair) or one-third; chair separate from CEO for the top 1,000; audit fees under 10%; rotate auditors every 5 years; audit committee two-thirds independent." },
            { title: "Rating, ESG, sources", body: "Rating is the ability to service debt and shows financial risk and management response. ESG filters then full analysis; BRSR for the top 1,000 from FY2023. Annual reports are the most reliable source." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A company has a very large customer who accounts for 60% of its sales. In SWOT, how do you classify it, and why?",
            a: "A weakness. High customer concentration is internal to the company: it is a result of the firm's own customer choices. Threats are external events such as a recession or new regulation.",
          },
          {
            level: "Easy",
            q: "Name the three areas in which a company can differentiate itself from competitors.",
            a: "Product features (quality or functions, needing R&D and innovation), competitive pricing driven by operational efficiency (needing a real cost advantage), and better execution (shown by track record).",
          },
          {
            level: "Medium",
            q: "A firm sells 1,000 units at ₹ 200 with a unit cost of ₹ 150. It raises the price 10% and volume falls 15%. Compute the profit change, and the largest volume loss at which the rise would still pay.",
            a: "Before: (200 - 150) x 1,000 = ₹ 50,000. After: price 220, units 850, so (220 - 150) x 850 = ₹ 59,500. Profit rises by ₹ 9,500, which is 19%. Break-even volume loss = 1 - 50/70 = 28.6%. Pricing power is shown by volume falling less than that. Excel: =(220-150)*850.",
          },
          {
            level: "Medium",
            q: "A 12-member board has an executive chairman and 5 independent directors, and the audit committee has 6 members of whom 3 are independent. Comment on both.",
            a: "Board: an executive chairman needs at least 50%, so 12 x 1/2 = 6 independent directors; with 5 the board falls one short. Audit committee: at least two-thirds, so 6 x 2/3 = 4 must be independent; 3 is one short. Both are governance concerns.",
          },
          {
            level: "Hard",
            q: "A promoter has pledged 70% of his shares. Explain why this matters to a minority shareholder even when the business is doing well.",
            a: "A lender lends less than the market value of pledged shares (a haircut). If the share price falls, the lender's margin shrinks and the lender may sell. Selling a large block pushes the price down further, which can force more selling. So the risk comes from the pledge structure and market prices, not from business performance. Pledging itself is a normal way to raise funds; a high share is the concern.",
          },
          {
            level: "Hard",
            q: "How can an analyst use a company's credit rating history, beyond the current rating?",
            a: "Rating reports state the reasons for the rating and the agency's key concerns. If concerns shrink from one report to the next and the rating improves, management has responded to outside feedback. If the same concerns repeat or worsen, management has not. A downgrade also shows rising financial risk, which raises the return shareholders will demand.",
          },
        ]}
      />
    </>
  );
}
