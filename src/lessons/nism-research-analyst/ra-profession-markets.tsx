import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DayInLife, DematJourney, FuturesMtm, IndexBuilder, IntentSorter, MarketJourney, NismDrill, PayoffLab, PledgeLab, ProductMap, SwapLab } from "./widgets/ra-profession-markets";

const T = "/nism-research-analyst";

function PipelinePicture() {
  return (
    <svg viewBox="0 0 260 120" className="h-auto w-full max-w-sm" role="img" aria-label="Savers and companies meet in the primary market, then investors trade in the secondary market, while the analyst studies both">
      <rect x="4" y="20" width="70" height="40" rx="6" fill="#e8f0fb" stroke="#4a78c2" />
      <text x="39" y="38" textAnchor="middle" fontSize="10" fill="#1f3a66">Company</text>
      <text x="39" y="51" textAnchor="middle" fontSize="9" fill="#1f3a66">needs money</text>
      <rect x="95" y="20" width="70" height="40" rx="6" fill="#fdf1e0" stroke="#d98a1f" />
      <text x="130" y="38" textAnchor="middle" fontSize="10" fill="#6b4300">Primary</text>
      <text x="130" y="51" textAnchor="middle" fontSize="9" fill="#6b4300">new securities</text>
      <rect x="186" y="20" width="70" height="40" rx="6" fill="#e6f4ea" stroke="#3b9a56" />
      <text x="221" y="38" textAnchor="middle" fontSize="10" fill="#1c5a30">Secondary</text>
      <text x="221" y="51" textAnchor="middle" fontSize="9" fill="#1c5a30">investors trade</text>
      <path d="M74 40 H95 M165 40 H186" stroke="#52525b" strokeWidth="1.5" fill="none" />
      <rect x="60" y="82" width="140" height="30" rx="15" fill="#f4f4f5" stroke="#71717a" />
      <text x="130" y="101" textAnchor="middle" fontSize="10" fill="#27272a">The analyst studies it all</text>
      <path d="M130 82 V62" stroke="#71717a" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        This is the first lesson of the NISM-Series-XV Research Analyst course. It covers two things: what an analyst does all day and how to behave with companies and clients, and how the securities market works, from products and issues to trades, derivatives and demat accounts. Chapters 1 and 2 of the syllabus are mostly definitions, so the figures here make the ideas stick.
      </Lead>

      <BigIdea
        hook="An analyst turns public facts into an honest view, and the securities market is the machine that creates, trades and settles the claims that view is about."
        because="Every exam question in this lesson comes back to one of two ideas: the analyst's duty (prepare, verify, stay independent, disclose) or the market's plumbing (who issues, who trades, who guarantees, who holds)."
        mnemonic="PIC-D: Prepare, stay Independent, Cross-check, Disclose"
      >
        <PipelinePicture />
      </BigIdea>

      <Section id="exam" title="Start here: the exam and this course" eyebrow="Orientation">
        <p>
          The NISM-Series-XV exam tests whether you can do the work of a research analyst and follow the rules around it. It is a computer-based test at an exam centre. The centre gives you Excel or LibreOffice for the number questions, so each numerical in these lessons shows the spreadsheet formula to type.
        </p>
        <CompareTable
          head={["Item", "Detail"]}
          rows={[
            ["Questions", "80 multiple-choice questions plus 5 case-lets of 4 questions each: 100 questions in all"],
            ["Marks", "100 marks, one per question"],
            ["Time", "2 hours, about 72 seconds a question"],
            ["Pass mark", "60%, that is 60 marks"],
            ["Negative marking", "A wrong answer costs 0.25 mark (a quarter of a mark). A blank costs nothing"],
            ["Case-let", "A short data block (a company, a bid book, some prices) followed by 4 questions on it"],
          ]}
          caption="With four options, even a blind guess is worth +0.06 marks on average (1/4 × 1 − 3/4 × 0.25), and ruling out one option raises that to +0.17, so a blank is rarely the best choice. The drills in every lesson use the same marking."
        />
        <p className="mt-4">The 17 lessons follow the workbook&apos;s 15 chapters in order, and the <Link href={`${T}/mock-exam`}>full mock exam</Link> tests them all at the end. Marks are the syllabus weight of each chapter; four chapters (technical analysis, financial analysis, valuation and regulations) carry 49 of the 100 marks, so give them the most practice.</p>
        <CompareTable
          head={["Lesson", "Chapter", "Marks", "What it covers"]}
          rows={[
            [<b key="a">This lesson</b>, "1 and 2", "1 + 2", "The analyst's job, conduct, securities, markets, transactions, demat"],
            [<Link key="b" href={`${T}/equity-debt-terms`}>Equity, debt &amp; commodity terms</Link>, "3", "2", "Market cap, EPS, book value, coupon, yield and bond prices"],
            [<Link key="c" href={`${T}/research-approaches`}>Approaches to research</Link>, "4", "5", "Active vs passive, mosaic analysis, the four research lenses"],
            [<Link key="d" href={`${T}/economic-analysis`}>Economic analysis</Link>, "5", "5", "GDP, inflation, rates, policy"],
            [<Link key="e" href={`${T}/industry-analysis`}>Industry analysis</Link>, "6", "8", "Five forces, life cycles, cyclicality"],
            [<Link key="f" href={`${T}/company-analysis`}>Company analysis</Link>, "7", "6", "Business, management, governance"],
            [<Link key="g" href={`${T}/financial-statements`}>Financial statements</Link>, "8", "12 (shared)", "Balance sheet, P&amp;L, cash flow"],
            [<Link key="h" href={`${T}/ratio-analysis`}>Ratios &amp; forecasting</Link>, "8", "12 (shared)", "Profitability, leverage, DuPont"],
            [<Link key="i" href={`${T}/corporate-actions`}>Corporate actions</Link>, "9", "5", "Dividends, rights, bonus, splits, buybacks"],
            [<Link key="j" href={`${T}/dcf-valuation`}>DCF valuation</Link>, "10", "12 (shared)", "Cash flows, WACC, terminal value"],
            [<Link key="k" href={`${T}/relative-valuation`}>Relative valuation</Link>, "10", "12 (shared)", "Multiples and sum-of-the-parts"],
            [<Link key="m" href={`${T}/commodities-analysis`}>Commodities</Link>, "11", "5", "Supply, demand, hedging"],
            [<Link key="l" href={`${T}/risk-return`}>Risk &amp; return</Link>, "12", "7", "CAGR, beta, CAPM, Sharpe"],
            [<Link key="n" href={`${T}/research-reports`}>Research reports</Link>, "13", "5", "What a good report contains"],
            [<Link key="o" href={`${T}/ra-regulations`}>SEBI rules for analysts</Link>, "14", "10", "Registration, conduct, disclosures"],
            [<Link key="p" href={`${T}/technical-charts`}>Technical charts</Link>, "15", "15 (shared)", "Candlesticks, trends, patterns"],
            [<Link key="q" href={`${T}/technical-indicators`}>Technical indicators</Link>, "15", "15 (shared)", "Moving averages, MACD, RSI"],
          ]}
        />
      </Section>

      <Section id="role" title="What a research analyst does" eyebrow="Basics">
        <p>
          Think of buying a phone: you shortlist brands, compare specifications and pick on what matters to you. A research analyst (RA) does the same for investments. <b>Research</b> is collecting information; <b>analysis</b> is processing it into a decision to buy, hold or sell. Under the SEBI Research Analysts Regulations, 2014, an RA is a person who, for consideration, is engaged in the business of providing research services, and this includes a part-time analyst. The detailed rules are in <Link href={`${T}/ra-regulations`}>SEBI rules for research analysts</Link>.
        </p>
        <p className="mt-3">
          The analyst needs three layers of information: the economy, the industry and the company. Economic data comes from government statistics and the RBI; global data from bodies such as the IMF, the Asian Development Bank and the World Bank; industry data from sector journals; company data from annual reports and financial statements, meetings with officials, plant visits, market surveys and interviews.
        </p>
        <CompareTable
          head={["Type", "Works for", "Who reads the report"]}
          rows={[
            ["Sell-side", "Firms in investment banking, broking or advisory", "The public: reports carry a buy, hold or sell call and a price target"],
            ["Buy-side", "Mutual funds, hedge funds, pension funds, AIFs, FPIs, portfolio managers", "Mostly internal: fund managers and top management"],
            ["Independent", "Boutique research firms, apart from full-service firms", "Subscribers: investors, institutions, banks, regulators; also custom reports"],
          ]}
          caption="Newspapers, media and information consolidators also publish research. In a phrase: the analyst is a selector."
        />
        <p className="mt-4">What the analyst studies, in three steps:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><b>Economy</b> (see <Link href={`${T}/economic-analysis`}>Economic analysis</Link>): national income, inflation, interest rates, unemployment, fiscal and monetary policy, FDI and FPI flows, savings and investment patterns, and global factors such as exports and imports.</li>
          <li><b>Industry</b> (see <Link href={`${T}/industry-analysis`}>Industry analysis</Link>): regulation, business models, competition, how demand reacts to price, consumer behaviour.</li>
          <li><b>Company</b> (see <Link href={`${T}/company-analysis`}>Company analysis</Link> and <Link href={`${T}/financial-statements`}>Financial statements</Link>): <i>qualitative</i> factors (business model, management, brand, people, customer satisfaction) and <i>quantitative</i> factors (financial statements, cash flows, production, capacity use, market share).</li>
        </ul>
      </Section>

      <Section id="conduct" title="Working with companies and clients" eyebrow="Basics">
        <p>
          The internet gives data, but it cannot replace talking to management. The risk is that management may paint a rosy picture to encourage positive reports and lift the price. So an analyst always cross-verifies claims before a recommendation. Four principles apply when dealing with a company:
        </p>
        <CompareTable
          head={["Principle", "What it means"]}
          rows={[
            ["Pre-meeting research", "Know the products, industry, competitors and financials; read earlier annual reports and see whether past goals were met"],
            ["Independence and neutrality", "Stay unbiased, base views on facts, and make clear that management should not reveal anything not in the public domain"],
            ["Network", "Use experts, suppliers, distributors, retailers, customers and competitors; the most useful contact is whoever understands the heartbeat of the company, not always top management"],
            ["Clarity of questions", "Go with a specific questionnaire so the limited time is well used"],
          ]}
        />
        <p className="mt-4">With clients: be realistic and fact-based; write simply, clearly and concisely; disclose conflicts of interest beforehand (for example, holding the company&apos;s shares); state assumptions; avoid or explain jargon. The contents, recommendations and disclosures of a research report must also comply with the SEBI (Research Analysts) Regulations, 2014. Recording meetings or calls is a good practice, but only after taking consent. A good analyst is good with numbers and spreadsheets, clear on financial concepts, able to read financial statements, curious, careful with detail, and a clear writer and speaker.</p>
        <DayInLife />
        <Callout kind="note" title="Quick scan of what examiners ask">
          Expect questions that name the principle behind a situation (consent, disclosure, independence) and questions that ask you to tell sell-side, buy-side and independent analysts apart.
        </Callout>
      </Section>

      <Section id="securities" title="Securities and the products you must know" eyebrow="Core">
        <p>
          <b>Securities</b> are transferable financial claims: they record either a debt owed by the issuer (a promise to pay) or an ownership share in a company. Issuers (companies, financial institutions, the government) raise money from savers who want a return. A securities market connects them, turns savings into investments and creates <b>liquidity</b>, which means you can buy or sell close to the market price. It also lets a long-term security behave like a short-term one for the investor, who can exit through the secondary market without troubling the issuer. The market has four groups: investors, borrowers, intermediaries and regulators.
        </p>
        <p className="mt-3">
          The Securities Contracts (Regulation) Act, 1956 defines securities in Section 2(h). It includes shares, scrips, stocks, bonds, debentures and similar marketable securities of companies or pooled vehicles, derivatives, units of collective investment schemes and mutual funds, security receipts, units of pooled investment vehicles, securitised debt certificates, and government securities. Electronic Gold Receipts were declared securities on 24 December 2021. A unit linked insurance policy issued by an insurer is expressly <i>not</i> a security.
        </p>
        <ProductMap />
        <SubBlockDebt />
        <Trap
          title="A Euro bond is a bond issued in Europe or in euros"
          wrong="Euro bond means issued in Europe, in euros."
          right="A Euro bond is an external bond sold in a currency that is not the local currency of the country where it is sold. An Indian firm issuing yen bonds in Germany issues a Euro bond; dollar bonds issued in the USA are a foreign bond."
          why="The test is about the currency of the bond against the currency of the place of issue, not geography."
        />
        <QuickCheck
          kind="predict"
          question="A fictional price-weighted index has four stocks at ₹ 2,400, ₹ 150, ₹ 620 and ₹ 1,200. Which 10% price rise lifts the index more: the ₹ 2,400 stock or the ₹ 150 stock?"
          options={["The ₹ 150 stock, because it is the biggest company by market cap", "The ₹ 2,400 stock, because it has the largest price", "Both lift it equally, because both rose 10%", "Neither, because the index uses a divisor"]}
          answer={1}
          explanation="In a price-weighted index only the price matters: +10% of 2,400 adds 240 to the sum, while +10% of 150 adds 15. A market-cap index looks at size instead. Try both in the builder below."
        />
        <IndexBuilder />
        <p className="mt-3">
          Most leading indices are weighted by market capitalisation, and the shares are chosen for liquidity, free-float availability and size. The Sensex has 30 BSE stocks, the Nifty 50 has 50 stocks of the NSE, and the SX40 has 40 stocks of MSEI. Indices are used as a reference for other assets, as a benchmark for active funds, as a barometer of the economy and of sentiment, and as the base for index funds and for index futures and options.
        </p>
      </Section>

      <Section id="market" title="Primary and secondary markets, and who takes part" eyebrow="Core">
        <p>
          The <b>primary market</b> (new issue market) is where issuers raise fresh capital. The <b>secondary market</b> is where already-issued securities change hands between investors, with no money going to the issuer. They depend on each other: an active secondary market assures primary investors they can leave.
        </p>
        <CompareTable
          head={["Route", "Who gets the shares", "Key facts"]}
          rows={[
            ["IPO / FPO (public issue)", "Anyone eligible", "IPO is the first public sale. FPO is by an already listed company. Retail (up to ₹ 2,00,000) gets at least 35%, QIBs at most 50%"],
            ["Anchor investors", "A QIB bidding ₹ 10 crore or more", "Up to 60% of the QIB portion; bidding opens one day before the issue and the allocation is completed that day. If book building then fixes a higher price, the anchor pays the difference; if it fixes a lower price, nothing is refunded"],
            ["Private placement", "Select investors (not more than 50)", "QIP: listed company to QIBs. Preferential issue: to select persons"],
            ["Rights / bonus", "Existing shareholders on the record date", "Rights are paid for and can be exercised, sold or allowed to lapse. Bonus shares are free, funded from retained earnings"],
            ["Offer for sale (OFS)", "Public, from existing holders", "No fresh shares, no rise in share capital; proceeds go to the sellers"],
            ["Sweat equity / ESOP", "Employees, promoters and others", "To reward and motivate; ESOPs vest after a period, typically more than one year"],
          ]}
          caption="Onshore means raising in the home market, offshore means raising from investors abroad."
        />
        <MarketJourney />
        <p className="mt-3">
          The secondary market has two parts. <b>OTC trades</b> are negotiated directly between counterparties and settled by them. <b>Exchange trades</b> run through electronic order matching, and the clearing corporation guarantees settlement. It charges initial (upfront), peak and mark-to-market margins to cover the risk this gives it.
        </p>
        <CompareTable
          head={["Participant", "Role"]}
          rows={[
            ["Stock exchange", "Platform for trading existing securities (NSE, BSE, MSEI); anonymous electronic matching"],
            ["Depository / DP", "The depository holds securities electronically (NSDL and CDSL). A DP is its agent that deals with investors and keeps investor-level accounts; the depository keeps company-level accounts"],
            ["Trading member (broker)", "Registered member of an exchange; all exchange trades go through one. Authorised persons are agents of brokers, appointed with the exchange's prior approval for a specific segment"],
            ["Custodian", "Holds funds and securities of large clients, settles trades and tracks corporate actions"],
            ["Clearing corporation / bank", "Legal counterparty to every trade and guarantor of settlement; the clearing bank holds members' pay-in and pay-out funds"],
            ["Merchant banker", "SEBI-registered issue manager and single point of contact in a new issue"],
            ["Underwriter", "Commits to subscribe any part of an offer that investors do not take; hard underwriting at the start, soft once the price is set. In India, stock brokers and merchant bankers act as underwriters"],
          ]}
        />
        <p className="mt-4">
          <b>Institutional investors</b> include banks, insurers, mutual funds, pension funds and foreign portfolio investors (FPIs: entities set up outside India and registered with SEBI). Participatory notes are issued by FPIs to overseas investors who prefer not to register with SEBI. Others: venture capital and private equity funds, hedge funds, family offices, corporate treasuries, EPF (12% of basic salary each from employer and employee; the EPFO raised the wage ceiling from ₹ 15,000 to ₹ 25,000 from 17 September 2026) and NPS. <b>Alternative Investment Funds</b> come in three categories: Category I (start-ups, SMEs, infrastructure, social ventures), Category II (private equity, real estate, no leverage beyond day-to-day needs) and Category III (hedge funds and PIPE funds, using leverage and derivatives). <b>Retail</b> participants are individuals, with HNIs and UHNIs as large individuals. <b>Corporates</b> such as processors and exporters use commodity markets. <b>Proxy advisors</b> advise institutions on voting and offers.
        </p>
      </Section>

      <Section id="transactions" title="Kinds of transactions" eyebrow="Core">
        <p>
          The settlement gap names the trade. <b>Cash</b> settles the same day (T+0), <b>tom</b> the next day (T+1), and <b>spot</b> normally two business days after the trade. Indian stock exchanges have moved all stocks to a <b>T+1</b> settlement cycle, and an optional <b>T+0</b> cycle (a beta version) runs alongside it in the equity cash market for a set of scrips that SEBI specifies. A <b>forward</b> is a customised OTC deal to buy or sell at a fixed price on a future date, and carries counterparty risk. A <b>future</b> is a standardised, exchange-traded forward, guaranteed by the clearing corporation and margined. An <b>option</b> gives its buyer a right but no obligation: a call to buy and a put to sell, at the strike price, in return for a premium; the writer takes the obligation and keeps the premium. A <b>swap</b> exchanges cash flows by a formula, on a notional amount that is not itself exchanged.
        </p>
        <QuickCheck
          kind="predict"
          question="You buy a call with strike 100 for a premium of 5. At expiry the index is at 103. What is your net result per unit?"
          options={["Gain of 3", "Loss of 2", "Loss of 5", "Gain of 8"]}
          answer={1}
          explanation="The option pays 103 − 100 = 3, but you paid 5 for it, so the net is 3 − 5 = −2. The break-even is strike plus premium. The lab below shows the whole line."
        />
        <PayoffLab />
        <Trap
          title="A call makes money whenever the price ends above the strike"
          wrong="Strike 100, premium 5, spot 103: profit of 3."
          right="Net result is 3 − 5 = −2. The buyer only profits above strike + premium = 105 (for a put, below strike − premium)."
          why="The premium is paid upfront and must be recovered before there is any profit."
        />
        <FuturesMtm />
        <SwapLab />
        <p className="mt-3">
          <b>Trading</b> is short term (hours to weeks) and driven by price patterns. <b>Speculating</b> is buying or selling to profit from price changes over any period on a view or information, usually with borrowed money; the line between the two is the probability of gain. <b>Hedging</b> buys an offsetting position so gain on one side cancels loss on the other. <b>Arbitrage</b> is a simultaneous buy and sell in two markets to earn the price gap, which disappears as the trades push prices together.
        </p>
        <IntentSorter />
        <p className="mt-3">
          <b>Pledging</b> is taking a loan against securities. The borrower is the pledgor, the lender the pledgee. In a demat account the pledged shares stay in the pledgor&apos;s account but are blocked until unpledged. On default the pledgee may sell them after due notice and a fair chance to repay. Real lenders also ask for top-ups when prices fall; the numbers below are fictional.
        </p>
        <PledgeLab />
      </Section>

      <Section id="demat" title="Demat and remat" eyebrow="Core">
        <p>
          <b>Dematerialisation</b> converts physical securities into book entries. In demat form one investor&apos;s shares are not tagged with a certificate, folio or distinctive number. A company making a public issue must sign agreements with all depositories so investors can choose demat. <b>Rematerialisation</b> is the reverse: on request, securities get certificates with distinctive numbers again.
        </p>
        <DematJourney />
        <QuickCheck
          question="Who keeps an investor's own securities account in a demat system?"
          options={["The depository directly, with the issuer", "The Depository Participant (DP)", "The clearing corporation", "The stock exchange"]}
          answer={1}
          explanation="The DP is the depository's agent and holds investor-level accounts. The depository itself holds the company-level accounts of issued securities."
        />
      </Section>

      <Section id="drill" title="Exam drill" eyebrow="Practice">
        <p>Mixed questions from the whole lesson, with negative marking. Leave a question blank if you cannot narrow it down.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card from memory before you flip it.</p>
        <RecallCards
          cards={[
            { front: "Sell-side, buy-side and independent analysts: who reads each?", back: "Sell-side: public reports with price targets. Buy-side: internal reports for fund managers. Independent: research sold on subscription." },
            { front: "What should you do before meeting management?", back: "Learn products, industry and rivals; read financials and old annual reports; take specific questions. Tell them not to share non-public information." },
            { front: "Is a Euro bond a bond issued in Europe or in euros?", back: "No. It is an external bond in a currency that is not the local one where it is issued. Foreign bond: that country's own currency. Masala: rupee Euro bond." },
            { front: "Price-weighted index of 4 stocks at ₹ 100, 200, 300, 400, divisor 4?", back: "(100 + 200 + 300 + 400) ÷ 4 = 250. In this index the dearest share has the biggest say, whatever the company size." },
            { front: "Why is a bought call not profitable the moment spot is above strike?", back: "The premium is paid first. Break-even is strike + premium for a call and strike − premium for a put. Buyer's loss is capped at the premium." },
            { front: "Does a forward show daily cash flows like futures?", back: "No. A forward is OTC and settles once, with counterparty risk. Futures are exchange-traded, margined and marked to market every day, guaranteed by the clearing corporation." },
            { front: "IPO allocation limits and anchor rules?", back: "Retail (up to ₹ 2,00,000 each): at least 35%. QIBs: at most 50%. Anchors (₹ 10 crore or more): up to 60% of the QIB portion, allotted on the anchor bidding day; they pay the difference if the final price is higher and get no refund if it is lower." },
            { front: "Who holds what in a demat system?", back: "The DP keeps investor-level accounts; the depository keeps company-level accounts. India's two depositories are NSDL and CDSL." },
          ]}
        />
        <Connections
          items={[
            { href: `${T}/equity-debt-terms`, title: "Equity, debt & commodity terms", why: "The products here (bonds, coupons, yield) come back with their bond maths." },
            { href: `${T}/ra-regulations`, title: "SEBI rules for research analysts", why: "Disclosure, independence and consent are formal rules there." },
            { href: `${T}/corporate-actions`, title: "Corporate actions", why: "Rights, bonus and ESOPs are explored in detail." },
            { href: `${T}/commodities-analysis`, title: "Commodities", why: "Hedging and futures use the transactions you met here." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "The analyst's job", body: "Research (collect) plus analysis (decide). Sell-side: public reports. Buy-side: internal. Independent: subscription." },
            { title: "Conduct", body: "Prepare, stay independent, cross-check management, disclose conflicts, state assumptions, avoid jargon, record only with consent." },
            { title: "Products", body: "Equity, debt, warrants, indices, MF units, ETFs, hybrids (preference, convertibles, DRs, FCCBs, ELDs, CLDs, MBS/ABS, REITs/InvITs) and commodity products." },
            { title: "Markets", body: "Primary raises new money; secondary trades it. Clearing corporation novates and guarantees; depositories (NSDL, CDSL) hold shares through DPs." },
            { title: "Transactions", body: "Cash T+0, tom T+1, spot about two days; Indian shares settle T+1, with an optional T+0 for scrips SEBI specifies; forward OTC; futures standardised; options with premium; swaps on a notional; pledge blocks shares." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "How do sell-side, buy-side and independent analysts differ?",
            a: "Sell-side analysts work for broking, banking or advisory firms and publish reports with buy, hold or sell calls and price targets. Buy-side analysts work for asset managers and funds, and their reports are for internal use. Independent analysts work for boutique research firms and sell research on subscription.",
          },
          {
            level: "Easy",
            q: "During a meeting, a CFO offers next quarter's profit before it is announced. What should the analyst do?",
            a: "Refuse it and make clear that the company should not reveal anything that is not in the public domain. Independence and neutrality mean the view rests on factual, public information. Claims should also be cross-verified, and any recording of the meeting should be done only with consent.",
          },
          {
            level: "Medium",
            q: "A price-weighted index of four stocks priced ₹ 500, ₹ 250, ₹ 750 and ₹ 1,000 has a divisor of 4. What is its level, and what happens if the ₹ 1,000 stock rises 10%, and if the ₹ 250 stock rises 10% instead?",
            a: "Level = (500 + 250 + 750 + 1,000) ÷ 4 = 2,500 ÷ 4 = 625. If ₹ 1,000 becomes ₹ 1,100: 2,600 ÷ 4 = 650, up 4.0%. If ₹ 250 becomes ₹ 275: 2,525 ÷ 4 = 631.25, up 1.0%. Same 10% move, a different effect, because only price counts. Excel: =SUM(B2:B5)/4.",
          },
          {
            level: "Medium",
            q: "An investor buys a call with strike 200 for a premium of 12, lot size 50. Find the net result at expiry if the index is at 230, 205 and 190.",
            a: "At 230: (30 − 12) × 50 = ₹ 900 profit. At 205: (5 − 12) × 50 = −₹ 350, the option is in the money but the premium is not recovered. At 190: the option expires worthless, so the loss is the premium, 12 × 50 = ₹ 600. Break-even is 200 + 12 = 212. Excel: =(MAX(S-200,0)-12)*50.",
          },
          {
            level: "Medium",
            q: "A trader sells one futures lot of 100 units at ₹ 250. Settlement prices on days 1, 2 and 3 are 245, 252 and 249. Find each day's mark-to-market and the total.",
            a: "Short position, so the trader gains when the price falls. Day 1: (250 − 245) × 100 = +₹ 500. Day 2: (245 − 252) × 100 = −₹ 700. Day 3: (252 − 249) × 100 = +₹ 300. Total = +₹ 100, which equals (250 − 249) × 100. Excel: =(250-249)*100.",
          },
          {
            level: "Hard",
            q: "A firm has a ₹ 100 crore loan at T-bill + 1% (quarterly). It enters a swap paying a fixed 8.5% and receiving T-bill + 1%. Show its quarterly interest cost when the T-bill rate is 7% and when it is 9%.",
            a: "Loan interest at 7%: 8% × 100 ÷ 4 = ₹ 2.00 crore; swap receipt is the same ₹ 2.00 crore; swap payment is 8.5% × 100 ÷ 4 = ₹ 2.125 crore. Net cost = 2.00 − 2.00 + 2.125 = ₹ 2.125 crore. At 9% the loan costs 10% × 100 ÷ 4 = ₹ 2.50 crore, the swap receipt is ₹ 2.50 crore, so the net cost is again ₹ 2.125 crore. The floating legs cancel and the firm pays fixed 8.5% a year whatever happens to rates.",
          },
        ]}
      />
    </>
  );
}

function SubBlockDebt() {
  return (
    <div className="my-4 space-y-3 text-sm">
      <p>
        <b>Debt and hybrids to remember.</b> An NCD (non-convertible debenture) is pure debt repaid on maturity; a PCD converts in part; an FCD converts in full; an OCD converts at the holder&apos;s choice. Short-term debt is up to a year: T-bills (government), commercial paper (high-rated companies) and certificates of deposit (banks). Convertibles pay a lower coupon because the investor also gets the chance to gain on the shares, but conversion dilutes existing shareholders.
      </p>
      <p>
        <b>Foreign bonds and Euro bonds</b> are external bonds. A foreign currency bond brings currency risk to an emerging-market issuer: if the foreign currency strengthens, repaying costs more rupees. Masala bonds, Euro bonds in rupees, shift that risk to the investor.
      </p>
      <p>
        <b>Preference shares</b> pay a fixed dividend ahead of equity and rank before equity in winding up, but carry no voting rights; cumulative ones carry unpaid dividends forward. <b>Depository receipts</b> represent shares of a foreign company traded in another market: ADRs in the USA, IDRs in India (one-year lock-in on conversion, resident Indian investors only), GDRs in more than one country. Sponsored DRs start with the company; unsponsored ones trade only over the counter. DR holders get dividends but no voting rights. <b>FCCBs</b> are foreign currency convertibles issued offshore under RBI and FEMA rules.
      </p>
      <p>
        <b>ELDs and CLDs</b> pay returns linked to equity or a commodity (often gold or silver); most of the money buys bonds for capital protection and the rest buys options. Credit risk remains. <b>MBS and ABS</b> are debts backed by loans and receivables. <b>REITs and InvITs</b> are trusts set up under SEBI&apos;s REIT Regulations and InvIT Regulations, both of 2014. A REIT (sponsor, trustee and manager) must keep at least 80% of the value of its assets in completed properties that earn rent or income. An InvIT (sponsor, trustee, investment manager and project manager) must keep at least 80% in completed, revenue-generating infrastructure projects and at most 20% in other permitted assets, such as projects under construction; it distributes its cash flows in the manner SEBI prescribes. From 1 January 2026, what mutual funds and Specialised Investment Funds (SIFs) invest in REITs counts as equity-related instruments. <b>Mutual fund units</b> are priced at NAV: open-ended units trade with the fund, close-ended units are listed. An <b>ETF</b> is passive, listed and priced live, with a lower expense ratio. <b>Commodities</b> are homogeneous goods (hard: mined; soft: grown); investors reach them through precious metals, commodity ETFs, managed futures and warehouse receipts. Under the Warehousing (Development and Regulation) Act, a <b>warehouse receipt</b> is a warehouseman&apos;s acknowledgement, on paper or in electronic form, of goods he has received for storage and does not own. It is negotiable if he marks it so, and it stays valid for delivery until the declared shelf-life of the goods ends.
      </p>
    </div>
  );
}
