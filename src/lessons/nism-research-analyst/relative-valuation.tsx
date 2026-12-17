import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DealPremium, EVBridge, FootballField, LeverageNeutral, MultipleMatcher, MultiplesLab, NismDrill, SOTPBuilder, YieldPELab } from "./widgets/relative-valuation";

function PricePerGetPicture() {
  return (
    <svg viewBox="0 0 260 96" className="h-auto w-full max-w-sm" role="img" aria-label="Price of 160 rupees divided by earnings of 16 rupees gives a multiple of 10 times">
      <rect x="4" y="22" width="76" height="46" rx="8" fill="#dbeafe" stroke="#2563eb" />
      <text x="42" y="42" textAnchor="middle" fontSize="11" fill="#1e3a8a">What you pay</text>
      <text x="42" y="60" textAnchor="middle" fontSize="14" fontWeight="700" fill="#1e3a8a">₹ 160</text>
      <text x="96" y="52" textAnchor="middle" fontSize="20" fill="#52525b">÷</text>
      <rect x="112" y="22" width="76" height="46" rx="8" fill="#ffedd5" stroke="#ea580c" />
      <text x="150" y="42" textAnchor="middle" fontSize="11" fill="#7c2d12">What you get</text>
      <text x="150" y="60" textAnchor="middle" fontSize="14" fontWeight="700" fill="#7c2d12">₹ 16 EPS</text>
      <text x="204" y="52" textAnchor="middle" fontSize="20" fill="#52525b">=</text>
      <text x="238" y="53" textAnchor="middle" fontSize="18" fontWeight="700" fill="#166534">10x</text>
      <text x="130" y="88" textAnchor="middle" fontSize="11" fill="#52525b">Then ask: is 10x cheap next to similar firms?</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A DCF tries to find what a business is worth. Relative valuation asks an easier question: what are the other buyers paying for something similar? You divide the price by what you get (profit, assets, sales) and compare the answer with peers. The result is
        a sense of cheap or expensive, not an exact value.
      </Lead>

      <BigIdea
        hook="Do not ask what a business is worth in rupees. Ask what you pay for each rupee of profit, asset or sale, and whether similar firms cost less."
        because="Absolute value needs many guesses about the future. A price multiple needs only today&apos;s price and a number from the accounts, so it is quick, and it automatically carries the market's mood."
        mnemonic="Price ÷ What you get = the multiple. Same industry, same multiple type, then compare."
      >
        <PricePerGetPicture />
      </BigIdea>

      <Section id="idea" title="Why compare instead of calculate" eyebrow="10.6">
        <p>
          The point of any valuation is to put price next to value and decide whether the share looks overpriced, underpriced or fairly priced. That decides the recommendation: buy, hold or sell. The DCF route to value (cash flows, timing, discount rate)
          is covered in <Link href="/nism-research-analyst/dcf-valuation" className="font-medium text-blue-700 underline">DCF and WACC</Link>. It needs many assumptions.
        </p>
        <p>
          Relative valuation takes a shortcut. <b>What we pay</b> is the price. <b>What we get</b> is the earnings and the assets of the business. Divide one by the other and you get a multiple. Multiples do not give an absolute value; they tell you if
          something is cheap or expensive next to something else.
        </p>
        <Callout kind="note" title="Two families of multiples">
          <b>Earnings-based</b> multiples (10.7) put price against profit or cash earnings: dividend yield, P/E, PEG, EV/EBIT(DA), EV/Sales. <b>Asset-based</b> multiples (10.8) put price against what the firm owns: P/B, EV to capital employed, NAV and a few special ones.
        </Callout>
      </Section>

      <Section id="earnings" title="Earnings-based multiples" eyebrow="10.7">
        <SubHeading>Dividend yield and price-to-dividend (10.7.1)</SubHeading>
        <p>
          Dividends are the part of profit paid out to shareholders. Well-run companies keep the dividend steady while they plough the rest back into growth. Compare the dividend with the price:
        </p>
        <Formula tex={String.raw`\text{Dividend yield} = \frac{\text{Dividend per share (DPS)}}{\text{Current price}}`} />
        <p>
          Its inverse, price ÷ DPS, is the <b>price-to-dividend ratio</b>: what the market pays for one rupee of dividend. Take a share paying ₹ 8 a year. At ₹ 160 the yield is 8 ÷ 160 = 5% and the ratio is 20 times. At ₹ 320 the yield halves to 2.5% and the
          ratio doubles to 40 times. The dearer the price, the lower the yield.
        </p>
        <p>
          The chapter compares this yield with a bond&apos;s return after tax. If equity yields are generally higher than bond yields, shares are cheap; this is typical when markets are down. In bull markets equity yields fall below bond yields. A share with a
          higher yield than its peers is not automatically a bargain: a very high payout can mean the company has few places to reinvest, which limits capital gains. So always read a market-based ratio next to company fundamentals. These related fundamentals
          are called <b>companion variables</b> (for example growth or ROE for P/E).
        </p>

        <SubHeading>Earnings yield and P/E (10.7.2)</SubHeading>
        <p>When dividends are tiny, analysts move up to earnings. EPS is net profit divided by the number of shares.</p>
        <Formula
          tex={String.raw`\text{Earnings yield}=\frac{\text{EPS}}{\text{Price}},\qquad \text{P/E}=\frac{\text{Price}}{\text{EPS}}=\frac{1}{\text{Earnings yield}}`}
          where={[
            ["\\text{P/E}", "rupees you pay to buy one rupee of yearly profit"],
            ["\\text{Forward P/E}", "uses forecast EPS instead of last reported EPS"],
          ]}
        />
        <p>
          With everything else equal, a P/E above the peer group and the market is expensive and one below is cheap. But a firm with better growth or lower risk deserves a premium, and a firm with worse growth or higher risk deserves a discount. Also remember
          that earnings cover a period while the price is a single moment, so choose the EPS period carefully. Investors care about the future, so forecast EPS is often used. If this year looks unusually low or high, use next year&apos;s. The choice is a judgement.
        </p>
        <YieldPELab />

        <SubHeading>PEG: growth-adjusted P/E (10.7.3)</SubHeading>
        <p>
          How big should the premium for growth be? That is hard to say, so PEG builds growth into the ratio. Use the growth rate as a whole number (10% is 10):
        </p>
        <Formula tex={String.raw`\text{PEG}=\frac{\text{P/E}}{\text{expected growth rate (\%)}}`} />
        <p>
          The measure was made popular by the investor Peter Lynch. His rule of thumb: PEG below 1 may mean undervalued. He also warned that high growth does not last for ever. Treat 1 as a guide and mainly use PEG to compare firms.
        </p>
        <CompareTable
          caption="Same EPS, different growth: the cheaper P/E is not the cheaper share"
          head={["", "Firm A", "Firm B"]}
          rows={[
            ["Price, EPS", "₹ 150, ₹ 10", "₹ 180, ₹ 10"],
            ["P/E", "15x", "18x"],
            ["Expected growth", "10% a year", "20% a year"],
            ["PEG", "15 ÷ 10 = 1.5", "18 ÷ 20 = 0.9"],
          ]}
        />
        <p>On P/E alone A looks cheaper. Once growth is counted, B is the cheaper one.</p>

        <Trap
          title="The share with the lower P/E is the cheaper share"
          wrong="Firm A is at 15x and Firm B is at 18x, so A is the better buy."
          right="B grows twice as fast. PEG is 0.9 for B and 1.5 for A, so B is cheaper for the growth you get."
          why="P/E ignores how fast profit is growing. A fast grower should trade at a premium; PEG puts the premium into the arithmetic."
        />

        <SubHeading>EV/EBITDA and EV/EBIT (10.7.4)</SubHeading>
        <p>
          A business is paid for by common equity, preference capital and debt. Equity owns what is left after everyone else is paid, so its return, and with it EPS, P/E and PEG, all depend on how much debt there is. A small shareholder cannot change that, but a
          controlling owner can. So when you look at a firm as an acquirer or target, use a ratio that does not depend on the funding: <b>EV/EBIT</b> or <b>EV/EBITDA</b>.
        </p>
        <p>
          Both are neutral to capital structure. In capital-heavy industries, depreciation depends on the historical cost of assets and the method chosen, so EBIT can be distorted: use EV/EBITDA there, and EV/EBIT elsewhere. As always a lower multiple looks
          cheaper, but a firm with higher growth or lower risk can fairly earn a premium.
        </p>

        <SubHeading>EV/Sales (10.7.5)</SubHeading>
        <p>
          P/E, EV/EBITDA and EV/EBIT break when the profit is negative. For a firm that has only just broken even, profit is far below its long-run potential and the multiples come out too high to mean anything. Sales can never be negative, so
          <b> EV/Sales</b> still works. It suits only firms likely to turn profitable and stay profitable. If a loss-making firm is not expected to turn around, its going-concern status is in doubt, and it should be valued at <b>liquidation value</b>.
        </p>

        <QuickCheck
          kind="predict"
          question="Four peers trade at P/E of 10x, 11x, 12x and 40x. Which is the bigger number: the mean or the median?"
          options={["The median", "The mean", "They are equal"]}
          answer={1}
          explanation="The mean is (10 + 11 + 12 + 40) ÷ 4 = 18.25x. The median is the middle pair, (11 + 12) ÷ 2 = 11.5x. One outlier drags the mean up; the median stays near the pack. The lab below shows both side by side."
        />
        <MultiplesLab />
        <p>
          In Excel, once the peers sit in a column, the typical value is <code>=MEDIAN(range)</code> or <code>=AVERAGE(range)</code>, and the implied price is that multiple times the target&apos;s EPS.
        </p>
      </Section>

      <Section id="ev" title="Enterprise value and why it travels well" eyebrow="3.1.7 recap">
        <p>
          <b>Enterprise value (EV)</b> is the price of the whole operating business. The chapter writes it as equity value + debt − cash and cash equivalents. A fuller version also adds preference shares and minority interest, which are other claims on the
          business. EV, not market capitalisation, is what a private buyer really pays: they take over the debt and get the cash.
        </p>
        <Formula tex={String.raw`\text{EV}=\text{Market cap}+\text{Debt}\;(+\text{Preference}+\text{Minority})-\text{Cash}`} />
        <EVBridge />
        <p>
          That is why the EV family (EV/EBITDA, EV/EBIT, EV/Sales) compares firms with different debt. P/E cannot, as the next figure shows.
        </p>
        <QuickCheck
          kind="predict"
          question="Two firms have the same operating profit and the same enterprise value, but one funds more of it with debt. Which ratio changes?"
          options={["EV/EBIT only", "P/E only", "Both change by the same amount", "Neither changes"]}
          answer={1}
          explanation="EV and EBIT do not depend on who supplied the money, so EV/EBIT stays put. Interest comes after EBIT, so profit after tax and the equity value both change, and so does P/E. Slide the interest rate below and watch."
        />
        <LeverageNeutral />
        <Callout kind="pitfall" title="P/E of a leveraged firm can mislead">
          A firm with a lot of debt can show a low P/E simply because the equity is a thin slice of the business. Always look at debt, or switch to an EV-based multiple.
        </Callout>
      </Section>

      <Section id="assets" title="Asset-based multiples" eyebrow="10.8">
        <p>Now the price is set against what the firm owns. Two returns from earlier chapters frame this:</p>
        <Formula
          tex={String.raw`\text{ROE}=\frac{\text{Net profit}}{\text{Net worth}},\qquad \text{ROCE}=\frac{\text{EBIT}}{\text{Capital employed}},\ \ \text{Capital employed}=\text{Debt}+\text{Net worth}`}
        />
        <SubHeading>Price to book value (10.8.1)</SubHeading>
        <p>
          P/E asks how much you pay for a unit of profit. P/B asks how much you pay for ownership of a unit of net assets.
        </p>
        <Formula tex={String.raw`\text{P/B}=\frac{\text{Market capitalisation}}{\text{Book value of equity}}=\frac{\text{Price per share}}{\text{Book value per share}}`} />
        <p>
          Example (₹ crore): Cauvery Finserv has equity of 4,000 and 20 crore shares, so book value per share is ₹ 200. At ₹ 250 its P/B is 1.25x. Palar Credit has equity of 3,000 and 20 crore shares, so ₹ 150 a share. At ₹ 195 its P/B is 1.30x. On P/B alone
          Cauvery is slightly cheaper; but a firm with a higher ROE deserves a higher P/B, because its equity is used more efficiently. In Excel: <code>=price/(equity/shares)</code>.
        </p>
        <p>
          P/B is favoured for <b>financial companies</b>, whose assets are mostly money-like, so book value is near fair value. For capital-intensive firms, historical-cost accounting hides the true value. For technology and service firms, people and
          self-built intellectual property are not on the balance sheet at all. Because accounting is conservative, book value does give a cautious floor for equity, but it is a poor measure of fair value for non-financial firms. Compare with the industry
          average, and check both mean and median, since a few outliers can lift the mean.
        </p>

        <SubHeading>EV to capital employed (10.8.2)</SubHeading>
        <p>Combine it with ROCE to see the return you earn on the price you actually pay. Take a business with net worth ₹ 600 crore, debt ₹ 400 crore, market cap ₹ 3,000 crore, cash ₹ 200 crore and ROCE of 40%.</p>
        <CompareTable
          head={["Step", "Working", "Result"]}
          rows={[
            ["Capital employed", "600 + 400", "₹ 1,000 crore"],
            ["EV", "3,000 + 400 − 200", "₹ 3,200 crore"],
            ["EV / capital employed", "3,200 ÷ 1,000", "3.2x"],
            ["Return on the EV paid", "40% ÷ 3.2", "12.5%"],
            ["Highest EV for a 16% return", "40 ÷ 16 = 2.5x of capital employed", "₹ 2,500 crore"],
          ]}
        />
        <p>
          You earn 40% on the firm&apos;s own capital, but you paid 3.2 times that capital, so your return is only a third as big, about 12.5%.
        </p>
        <Formula tex={String.raw`\text{Highest EV/CE}=\frac{\text{ROCE}}{\text{required return}}`} />

        <SubHeading>Net asset value and other metrics (10.8.3, 10.8.4)</SubHeading>
        <p>
          <b>NAV</b> of equity is the market value of assets minus liabilities (not book value). It suits very asset-oriented businesses such as real estate, shipping and aviation. Other measures match special industries:
        </p>
        <CompareTable
          head={["Metric", "Used for", "Idea"]}
          rows={[
            ["Price / embedded value", "Life insurers", "Embedded value = present value of expected net cash flow from policies already in force, adjusted for probability"],
            ["Price / adjusted book value (ABV)", "NBFCs", "ABV = fair value of assets minus fair value of liabilities, so off-balance-sheet items count"],
            ["EV / capacity", "Start-ups, idle plants, special situations", "Use an operating metric when financials do not show the potential, e.g. a shut steel plant by its production capacity"],
            ["Users, transactions, value of transactions", "E-commerce start-ups", "Value on the number of users, the number of transactions or the value transacted on the app"],
          ]}
        />
        <MultipleMatcher />
        <Trap
          title="A low P/B means a share is a bargain"
          wrong="This bank trades at 0.8x book, so it must be cheap."
          right="Check ROE. A firm that earns a weak return on its equity deserves a low P/B. Cheap only if the return is good for the price."
          why="Book value is the cost of the equity; what it earns decides how much it is worth."
        />
      </Section>

      <Section id="trading" title="Trading and transaction multiples" eyebrow="10.9">
        <p>
          Relative valuation is how you price a flat: look at what similar flats nearby sold for. It is fast and needs few assumptions, but it reflects the current market mood, which can be too hopeful or too gloomy. So use a range (maximum, minimum, average),
          not a single number. You can also look at each multiple over several years for the same firm, and across peers and the industry.
        </p>
        <p>
          Comparable multiples come from two places. <b>Trading multiples</b> come from where similar companies trade on the stock market. <b>Transaction multiples</b> come from recent deals for similar businesses. The chapter calls transaction multiples
          more relevant and more authentic, because a buyer actually agreed to pay that value.
        </p>
        <DealPremium />
      </Section>

      <Section id="sotp" title="Sum of the parts, new-age metrics and the limits of valuation" eyebrow="10.10 to 10.13">
        <SubHeading>Sum-of-the-parts (10.10)</SubHeading>
        <p>
          Some companies are a bundle of businesses under one roof (the chapter names ITC and L&amp;T as examples). Value each business on its own, using the earnings or asset methods above, and <b>add the values</b>. That is sum-of-the-parts (SOTP).
        </p>
        <SOTPBuilder />
        <SubHeading>New-age businesses (10.11)</SubHeading>
        <p>
          Internet and technology businesses are often priced on eyeballs, page views, footfall, ARPU (average revenue per user) or number of users. The chapter is sceptical, quoting Buffett&apos;s view that all of these must finally turn into profit for owners.
          Where that is not visible, the valuation lasts only while the story is believed and a next buyer exists, and it can collapse, as in the dot-com boom of 2000 to 2001.
        </p>
        <SubHeading>Objectivity (10.12)</SubHeading>
        <p>
          Valuation looks objective because it uses so much arithmetic. It is not. The inputs are subjective and there are no generally accepted standards for them. Value also changes quickly when the circumstances of the business change. A complicated model gives a
          false impression of precision.
        </p>
        <FootballField />
        <SubHeading>Considerations to carry into the exam (10.13)</SubHeading>
        <ul className="ml-5 list-disc space-y-1">
          <li>If earning power is high, book value matters less; if earning power is low, book value matters a lot.</li>
          <li>A share is part ownership, so to value the share you must value the whole business.</li>
          <li>EV, not market cap, is the true value of the firm for a private owner.</li>
          <li>P/E of a leveraged firm can be deceptive, so look at the debt.</li>
          <li>Use consolidated numbers, not only standalone ones.</li>
          <li>Focus on ROE, not EPS: EPS does not capture retained earnings.</li>
          <li>Leverage raises ROE, but too much leverage is risky.</li>
          <li>ROCE is the real return on capital; ROE can be inflated by high leverage.</li>
          <li>ROCE and ROE should move together. A wide gap should trigger an investigation.</li>
        </ul>
        <Trap
          title="A sophisticated model gives a precise value"
          wrong="The model gives ₹ 387.42, so that is what the share is worth."
          right="Treat the output as a range. Change the inputs by a few percent and the answer moves by a lot."
          why="Inputs are subjective, and decimals only create a false impression of preciseness."
        />
      </Section>

      <Section id="drill" title="Exam practice" eyebrow="Drill">
        <p>Questions follow the exam style: facts from 10.6 to 10.13, then numbers (P/E price, PEG, EV, EV/EBITDA, P/B, SOTP, case-lets). Wrong answers cost 0.25 marks, so you may leave one blank.</p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Eight cards. Flip each one in your head first, then rate how well you knew it.</p>
        <RecallCards
          cards={[
            { front: "Formulas: dividend yield and earnings yield?", back: "Dividend yield = DPS ÷ price. Earnings yield = EPS ÷ price. Their inverses are price ÷ DPS and P/E." },
            { front: "PEG ratio formula and the rule of thumb?", back: "PEG = P/E ÷ growth rate (as a whole number). Below 1 may be undervalued (Peter Lynch), but growth may not last." },
            { front: "EV formula in the workbook?", back: "EV = equity value + debt − cash and equivalents. Fuller versions also add preference shares and minority interest." },
            { front: "Why does an acquirer prefer EV/EBITDA to P/E?", back: "It does not depend on how the firm is funded, and a controlling owner can change the funding." },
            { front: "When EV/EBITDA, and when EV/EBIT?", back: "EV/EBITDA for capital-intensive firms (depreciation methods distort EBIT). EV/EBIT for the rest." },
            { front: "Is a lower P/E always the cheaper share?", back: "No. A faster-growing or safer firm earns a premium. Compare PEG, and read P/E with debt and growth." },
            { front: "Loss-maker, no turnaround in sight: what then?", back: "Going concern is doubtful, so EV/Sales does not apply. Value at liquidation value." },
            { front: "Worked: ROCE 40%, EV/CE 3.2x. Return on EV paid?", back: "40% ÷ 3.2 = 12.5%. To earn 16% the most you can pay is 40 ÷ 16 = 2.5x capital employed." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/dcf-valuation", title: "DCF and WACC", why: "The absolute method that relative valuation is a shortcut for. Compare the two answers." },
            { href: "/nism-research-analyst/ratio-analysis", title: "Ratio analysis", why: "ROE, ROCE, EPS and EBITDA, the companion numbers every multiple here relies on." },
            { href: "/nism-research-analyst/financial-statements", title: "Financial statements", why: "Where net worth, debt, cash and EBITDA come from." },
            { href: "/nism-research-analyst/company-analysis", title: "Company analysis", why: "Peer comparison and the judgement about growth and risk that decide a premium or discount." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Multiples compare price with what you get", body: "They tell cheap versus expensive, not absolute value. Compare within one industry, same multiple type, same period." },
            { title: "Earnings-based family", body: "Dividend yield, P/E, PEG, EV/EBITDA, EV/EBIT, EV/Sales. P/E and PEG depend on capital structure; EV multiples do not." },
            { title: "Asset-based family", body: "P/B (financials), EV/CE with ROCE, NAV (real estate, shipping, aviation), P/embedded value (life insurers), P/ABV (NBFCs), EV/capacity." },
            { title: "Peers and deals", body: "Trading multiples from the market, transaction multiples from deals (more authentic but include a control premium). Check both mean and median." },
            { title: "SOTP, new-age, objectivity", body: "SOTP adds separately valued businesses. New-age metrics must end up as profit. Valuation is subjective: quote ranges, not decimals." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A share trades at ₹ 195 and its EPS is ₹ 13. What is the earnings yield, and what is the P/E?",
            a: "Earnings yield = EPS ÷ price = 13 ÷ 195 = 0.0667 = 6.67%. P/E = 195 ÷ 13 = 15x, which is 1 ÷ 0.0667. In Excel: =13/195 and =195/13.",
          },
          {
            level: "Easy",
            q: "Why is P/B the usual choice for banks but a weak one for software firms?",
            a: "A bank's assets are mostly loans and securities in money terms, so book value is close to fair value. A software firm's main assets, its people and self-built intellectual property, are not on the balance sheet, so book value understates what the firm owns.",
          },
          {
            level: "Medium",
            q: "Peers trade at an average P/E of 12x. Nilgiri Tea Estates has EPS of ₹ 25 and deserves a 25% premium for lower risk. What is its fair price?",
            a: "Fair P/E = 12 × 1.25 = 15x. Fair price = 15 × 25 = ₹ 375. In Excel: =12*(1+0.25)*25. A common mistake is to add 25 to the multiple, or to forget the premium (12 × 25 = ₹ 300).",
          },
          {
            level: "Medium",
            q: "Firm A: P/E 15x, growth 10%. Firm B: P/E 18x, growth 20%. Which is cheaper and why?",
            a: "PEG of A = 15 ÷ 10 = 1.5. PEG of B = 18 ÷ 20 = 0.9. B is cheaper on a growth-adjusted basis (and under 1), even though its P/E is higher. The higher P/E is explained by faster growth.",
          },
          {
            level: "Hard",
            q: "A firm has market cap ₹ 3,200 crore, debt ₹ 900 crore, cash ₹ 100 crore and EBITDA ₹ 500 crore. Peers trade at 9x EV/EBITDA and it has 10 crore shares. What is its current EV/EBITDA and the implied price per share?",
            a: "EV = 3,200 + 900 − 100 = ₹ 4,000 crore. EV/EBITDA = 4,000 ÷ 500 = 8.0x. At 9x the EV would be 9 × 500 = 4,500. Equity = EV − debt + cash = 4,500 − 900 + 100 = ₹ 3,700 crore. Per share = 3,700 ÷ 10 = ₹ 370, against today's ₹ 320 (3,200 ÷ 10). The share trades at a discount to the peer multiple.",
          },
          {
            level: "Hard",
            q: "Why would an analyst be cautious about valuing a young internet firm on number of users, and what does the chapter say about it?",
            a: "Users, page views and eyeballs are not profit. The chapter quotes the view that all such measures must ultimately translate into profits for owners. If no path to profit is visible, the valuation survives only while the story is believed and a next buyer exists, and can fall quickly, as in the dot-com episode of 2000 to 2001. Also, valuation is subjective and no model gives a precise answer.",
          },
        ]}
      />
    </>
  );
}
