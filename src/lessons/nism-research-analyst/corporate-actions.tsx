import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  ActionLab,
  BuybackLab,
  DelistingLab,
  DemergerLab,
  DividendTimeline,
  LoanLab,
  NismDrill,
  RightsLab,
  SwapLab,
} from "./widgets/corporate-actions";

function PizzaPicture() {
  return (
    <svg viewBox="0 0 250 110" className="h-auto w-full max-w-sm" role="img" aria-label="The same bar cut into 2 pieces and into 4 pieces: same total, more pieces; a third bar with a piece taken out">
      <rect x="10" y="10" width="100" height="24" fill="#2a7fd4" opacity="0.25" stroke="currentColor" />
      <line x1="60" y1="10" x2="60" y2="34" stroke="currentColor" />
      <rect x="10" y="48" width="100" height="24" fill="#2a7fd4" opacity="0.25" stroke="currentColor" />
      <line x1="35" y1="48" x2="35" y2="72" stroke="currentColor" />
      <line x1="60" y1="48" x2="60" y2="72" stroke="currentColor" />
      <line x1="85" y1="48" x2="85" y2="72" stroke="currentColor" />
      <text x="120" y="26" fontSize="10" fill="currentColor">2 pieces</text>
      <text x="120" y="64" fontSize="10" fill="currentColor">4 pieces, same bar</text>
      <rect x="10" y="84" width="100" height="22" fill="#e8750e" opacity="0.25" stroke="currentColor" />
      <rect x="70" y="84" width="40" height="22" fill="none" stroke="currentColor" strokeDasharray="3 3" />
      <text x="120" y="99" fontSize="10" fill="currentColor">cash taken out: bar shrinks</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A company does more than run a business. It pays out profit, sells new shares, relabels its share capital, buys its own shares, merges with others and sometimes leaves the stock exchange. Each of these is a <strong>corporate action</strong>, and each one changes the number, the price or the owner of your shares. This lesson shows which actions move real money and which only change the count.
      </Lead>

      <BigIdea
        hook="Ask one question of every corporate action: did cash cross the company's boundary? If not, the pie is only cut into more or fewer slices."
        because="Bonus, split and consolidation only relabel the same value, so your wealth stays the same. Dividend, rights and buyback move cash in or out, so something real changes for someone."
        mnemonic="Cash crosses = value moves. Count changes = the same pie, different slices."
      >
        <PizzaPicture />
      </BigIdea>

      <Section id="philosophy" title="Why corporate actions exist (9.1)" eyebrow="Basics">
        <p>
          A company shares its surplus with owners, changes its capital, restructures and sometimes exits the market. These choices affect everyone who holds shares, so rules protect the <strong>minority investors</strong> of a company that has sold shares to the public. Corporate actions are governed by three layers:
        </p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li>the <strong>Companies Act, 2013</strong>,</li>
          <li>the <strong>regulations of SEBI</strong>, and</li>
          <li>the <strong>listing agreement</strong> the company signs with the stock exchange.</li>
        </ul>
        <p>
          The company must give notice to regulators and stakeholders and follow the disclosure norms. To decide <em>who</em> gets the benefit, the company announces a <strong>record date</strong> (or a <strong>book closure</strong> period). Only people whose names are on the records on that date are eligible: the register of members for physical shares, or the register of beneficial owners kept by the depository for dematerialised shares.
        </p>
        <Callout kind="note" title="The five ideas to sort first">
          <strong>Pays out cash:</strong> dividend. <strong>Raises cash:</strong> rights issue. <strong>Relabels only:</strong> bonus, split, consolidation. <strong>Returns cash by shrinking the share count:</strong> buyback. <strong>Changes who owns what:</strong> merger, demerger, swap, delisting. Restructuring of debt or capital under a court scheme sits on the side, for companies in trouble.
        </Callout>
      </Section>

      <Section id="dividend" title="Dividend (9.2)" eyebrow="Cash out">
        <p>
          After tax, profit belongs to the shareholders. The company can keep it to reinvest or return it. Returning money to all shareholders in equal proportion is <strong>declaring a dividend</strong>. In practice a company pays out some profit and retains the rest; how much depends on growth opportunities, management style, shareholder expectations and cash available. An <strong>interim dividend</strong> is declared during the year and a <strong>final dividend</strong> at the end. The company must pay within <strong>30 days</strong> of declaring.
        </p>
        <p>
          SEBI requires dividends to be declared as a <strong>rupee amount per share</strong>, not a percentage of face value. The old way misled readers: a 50% dividend on a ₹ 5 face value share pays ₹ 2.50, while 50% on a ₹ 10 share pays ₹ 5.
        </p>
        <Trap
          title="A 50% dividend means I receive half of the share price"
          wrong="A share trades at ₹ 800. A 50% dividend means ₹ 400 per share."
          right="Percent was always a percent of the face value. On face value ₹ 10 it was ₹ 5. Today the company simply declares the rupee amount, e.g. ₹ 5 per share."
          why="Face value is a bookkeeping number set at issue. The market price has nothing to do with it."
        />
        <p>The history of dividends is read from the payout ratio, and the return from the yield:</p>
        <Formula
          tex={String.raw`\text{Payout ratio}=\frac{\text{DPS}}{\text{EPS}}\qquad \text{Dividend yield}=\frac{\text{DPS}}{\text{Price}}`}
          where={[["DPS", "dividend per share"], ["EPS", "earnings per share"]]}
        >
          Example: EPS ₹ 25, DPS ₹ 10, price ₹ 400. Payout = 10/25 = 40%. Yield = 10/400 = 2.5%. In Excel: <code>=10/25</code>.
        </Formula>
        <p>
          In India the whole dividend is taxable in the shareholder&apos;s hands. As per the workbook, the company deducts <strong>10% tax</strong> at source on dividend income above <strong>₹ 5,000</strong> when it credits your account. (Since assessment year 2021-22 the company does not pay a separate dividend distribution tax.) Update: from 1 April 2025 the TDS threshold is ₹ 10,000 a year per shareholder; the exam follows the workbook&apos;s ₹ 5,000.
        </p>
        <DividendTimeline />
        <Callout kind="tip" title="Exam angle">
          Eligibility is decided on the record date, using the depository records. The share price typically drops by about the dividend when it goes ex-dividend, which is why dividends do not make a buyer richer by themselves.
        </Callout>
      </Section>

      <Section id="rights" title="Rights issue (9.3)" eyebrow="Cash in">
        <p>
          When a company needs more equity capital it can ask outsiders or its own shareholders. Selling new shares to outsiders <strong>dilutes</strong> existing holders: if a company with 10 lakh shares issues 10 lakh more to new investors, every old holder&apos;s percentage halves. To prevent this, the Companies Act requires a company that wants to raise capital by issuing shares to <strong>offer them first to existing shareholders</strong>. That offer is a <strong>rights issue</strong>.
        </p>
        <p>
          Taking up a rights offer is a <strong>choice</strong>. You can subscribe, let it lapse, or <strong>renounce</strong> your rights by transferring them to someone else, for a price or free. Rights entitlements also trade on the exchange for a set period. The shares are usually offered at a <strong>discount</strong> to the market price: if the issue price were higher, you would simply buy in the market. A ratio of &quot;1 for 4&quot; means one new share for every four held. Companies often let you apply for additional shares beyond your entitlement, because some holders neither apply nor renounce.
        </p>
        <SubHeading>Process rules to remember</SubHeading>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li>A rights issue must follow all SEBI regulations on issuing shares.</li>
          <li>The listed company fixes a <strong>record date</strong> to decide eligibility.</li>
          <li>It issues a <strong>letter of offer</strong> stating the purpose of the funds; the draft is filed with SEBI.</li>
          <li>An <strong>abridged letter of offer</strong> goes to all investors at least <strong>three days before</strong> the issue opens. Investors who do not receive a form can apply on plain paper.</li>
          <li>The issue stays open for a minimum of <strong>15 days</strong> and a maximum of <strong>30 days</strong>.</li>
        </ul>
        <p>
          After a rights issue the number of shares outstanding rises, and so does the cash on the asset side of the balance sheet. If every shareholder subscribes in full, <strong>percentage ownership is unchanged</strong> and the number of shares each holds goes up. The share price settles at the <strong>theoretical ex-rights price</strong> (TERP), the value-weighted average of old and new shares.
        </p>
        <Formula
          tex={String.raw`\text{TERP}=\frac{h\,P+r\,I}{h+r}\qquad \text{Value of a right}=\frac{h\,(P-I)}{h+r}`}
          where={[["h", "old shares held in the ratio"], ["r", "new shares offered in the ratio"], ["P", "market price before"], ["I", "rights issue price"]]}
        >
          Example: 1 for 4 at ₹ 400, price ₹ 500. TERP = (4 x 500 + 1 x 400) / 5 = ₹ 480. Each right (to buy one new share) is worth 4 x 100 / 5 = ₹ 80. In Excel: <code>=(4*500+1*400)/(4+1)</code>.
        </Formula>
        <QuickCheck
          kind="predict"
          question="You hold 4 shares at ₹ 500 (₹ 2,000 in all). The company offers 1 new share for every 4 held at ₹ 400, so TERP is ₹ 480. You ignore the offer. What is your holding worth afterwards?"
          options={["₹ 2,000", "₹ 1,920", "₹ 1,800", "₹ 2,400"]}
          answer={1}
          explanation="Your 4 shares now trade at TERP: 4 x 480 = ₹ 1,920. You lost the ₹ 80 value of your right, because you neither used nor sold it. The lab below shows all three choices side by side."
        />
        <RightsLab />
      </Section>

      <Section id="bonus-split" title="Bonus, split and consolidation (9.4 - 9.6)" eyebrow="Count changes only">
        <SubHeading>Bonus issue</SubHeading>
        <p>
          A <strong>bonus issue</strong> (also called an <em>equity dividend</em>) gives existing shareholders extra shares <strong>free</strong>. The company moves money from <strong>reserves</strong> to paid-up share capital, which is called <strong>capitalisation of reserves</strong>. A ratio of 1:3 means one bonus share for every three held. Nothing changes in the company&apos;s profit or total net worth, so your holding value is the same before and after.
        </p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li>The bonus must come from <strong>free reserves built from genuine profits</strong>. Reserves created by revaluing assets cannot be used.</li>
          <li>A company that has <strong>defaulted</strong> on interest or principal of any debt security or fixed deposit cannot make a bonus issue.</li>
          <li>Per-share numbers (EPS, book value per share, price) fall at once, but the holder owns more shares, so there is no overall loss.</li>
        </ul>
        <Trap
          title="A bonus issue makes shareholders richer"
          wrong="100 shares at ₹ 800 with a 1:1 bonus: I now own 200 shares, so I have doubled my money."
          right="200 shares at about ₹ 400 = ₹ 80,000, the same as 100 shares at ₹ 800. The price roughly halves."
          why="No cash entered the company. It only moved from one reserve line to another. The market price after the event also depends on demand and supply, so it will only be near the theoretical figure."
        />
        <SubHeading>Stock split</SubHeading>
        <p>
          In a <strong>stock split</strong> the face value falls in a stated ratio and the number of shares rises by the same factor. A 1:5 split cuts each share into 5, so face value drops to one fifth. A holder of 100 shares of face value ₹ 10 ends with 500 shares of face value ₹ 2. For the company, share capital (shares x face value) is unchanged. Splits are used when the price is so high that small investors stay out; a lower price per share tends to improve <strong>liquidity</strong>. Like a bonus, a split is a book entry with no economic gain, and per-share data fall at once.
        </p>
        <SubHeading>Share consolidation</SubHeading>
        <p>
          <strong>Consolidation</strong> is the reverse of a split. A 5:1 consolidation merges 5 shares into 1: the face value rises five times and the number of shares falls to one fifth, so paid-up capital stays the same. It is used when the price is very low and hurts perception. Per-share data (EPS, book value, price) improve at once, but, again, there is no real gain for the holder.
        </p>
        <CompareTable
          caption="Same total value, different labels (ratios in the workbook's style)"
          head={["", "Bonus", "Split", "Consolidation"]}
          rows={[
            ["What moves", "Reserves into share capital", "Face value falls", "Face value rises"],
            ["Shares you hold", "Rise", "Rise", "Fall"],
            ["Face value", "Unchanged", "Falls", "Rises"],
            ["Price per share", "Falls", "Falls", "Rises"],
            ["Share capital", "Rises", "Unchanged", "Unchanged"],
            ["Your total wealth", "Unchanged", "Unchanged", "Unchanged"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Kaveri Foods trades at ₹ 600 and announces a 1:2 bonus (1 new share for every 2 held). Where should the price move, in theory?"
          options={["Stay at ₹ 600", "₹ 400", "₹ 300", "₹ 450"]}
          answer={1}
          explanation="A holder with 2 shares has ₹ 1,200 of value. After the bonus she has 3 shares, so each is worth 1,200 / 3 = ₹ 400. Price after = 600 x 2/(1+2). Try other ratios in the lab below."
        />
        <ActionLab />
        <Callout kind="pitfall" title="Exam angle">
          Dividend and rights cross the company boundary (cash in your hand, or cash into the company). Bonus, split and consolidation do not. The question &quot;what happens to EPS&quot; has the same answer for bonus and split (EPS falls), and the opposite for consolidation (EPS rises), but none of them changes wealth.
        </Callout>
      </Section>

      <Section id="mergers" title="Mergers, acquisitions, demergers and swaps (9.7, 9.8, 9.13)" eyebrow="Ownership changes">
        <p>
          Three related words, easy to mix up:
        </p>
        <CompareTable
          head={["Term", "What happens", "Do both companies survive?"]}
          rows={[
            ["Merger", "The acquirer takes over the target's shares, assets and liabilities; the target is absorbed", "No: the target ceases to exist"],
            ["Acquisition (takeover)", "The acquirer buys all or most of the target's stock", "Yes, typically both continue"],
            ["Consolidation (of companies)", "Companies combine to form a new company", "No: the combining companies cease to exist"],
          ]}
        />
        <p>Common <strong>motives</strong> for M&amp;A:</p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li><strong>Synergy</strong>: economies of scale, forward and backward integration, a larger market.</li>
          <li><strong>More revenue and market share</strong>, especially when competitors combine.</li>
          <li><strong>Diversification</strong> into another geography or a complementary business.</li>
          <li><strong>Tax</strong>: a profitable company can buy a loss-making one and use its losses as a tax shield.</li>
        </ul>
        <p>
          When someone acquires a substantial block of shares or voting rights (alone or with persons acting in concert), the SEBI takeover regulations set the trigger points and give public shareholders a chance to exit.
        </p>
        <SubHeading>Share swap</SubHeading>
        <p>
          A <strong>share swap</strong> exchanges one set of shares for another. In a merger or acquisition the acquirer uses its own shares as the currency: each target shareholder gets a pre-set number of acquirer shares. Before that, each company must be <strong>valued accurately</strong> so that the ratio is fair.
        </p>
        <Formula
          tex={String.raw`\text{Swap ratio}=\frac{V_{\text{target per share}}}{V_{\text{acquirer per share}}}\qquad \text{New shares}=\text{target shares}\times\text{ratio}`}
        >
          Example: acquirer ₹ 600 per share, target ₹ 150, target has 8 crore shares. Ratio = 150/600 = 0.25 (1 acquirer share for 4 target shares). New shares = 8 x 0.25 = 2 crore. If the acquirer has 40 crore shares, target holders own 2/42 = 4.76% of the combined company. In Excel: <code>=150/600</code>.
        </Formula>
        <SwapLab />
        <SubHeading>Demerger (spin-off)</SubHeading>
        <p>
          In a <strong>demerger</strong> or <strong>spin-off</strong> a company carves one or more businesses into a separate company. Shareholders on the record date receive shares of the new company in proportion to their holding in the parent. Large Indian groups have used this to give each business its own listing.
        </p>
        <DemergerLab />
      </Section>

      <Section id="distress" title="Scheme of arrangement and loan restructuring (9.9, 9.10)" eyebrow="When things go wrong">
        <p>
          A company may fail to meet obligations to creditors or to a class of shareholders, for example it cannot redeem preference shares. A <strong>scheme of arrangement</strong> is a <strong>court-monitored settlement</strong> between the company and its creditors or members. It usually reorganises share capital: existing owners may give up part of their ownership to creditors, or classes of shares may be combined or divided.
        </p>
        <StepsList
          items={[
            { title: "Someone applies", body: "The company, or its creditors or members, applies under section 230 of the Companies Act, 2013." },
            { title: "National Company Law Tribunal (NCLT)", body: "The tribunal orders a meeting of the company with its creditors and/or members." },
            { title: "Compromise or arrangement", body: "The parties agree a settlement, which can include mergers and other restructuring. Bankruptcy is only one of the uses of a scheme." },
          ]}
        />
        <p>
          <strong>Loan (debt) restructuring</strong> lets a company in distress change one or more terms of its loans so that repayment fits what it can pay: the <strong>amount</strong>, the <strong>interest rate</strong>, the <strong>mode of repayment</strong> (cash or equity) and the <strong>term</strong>. It helps both sides: the borrower avoids being declared a defaulter and can rebuild its balance sheet, and the lender expects some repayment on a loan that would otherwise be written off as a bad debt. The process is to analyse the debt, meet lenders, share current and projected finances and agree a workable repayment plan backed by a concrete business plan.
        </p>
        <LoanLab />
      </Section>

      <Section id="buyback-delisting" title="Buyback and delisting (9.11, 9.12)" eyebrow="Shrinking the share count">
        <SubHeading>Buyback of shares</SubHeading>
        <p>
          A company with spare cash can expand, repay debt, or give it to shareholders. If it chooses the third route it can pay a dividend to everyone equally, or buy back shares so that those who want cash can sell, while the rest enjoy higher EPS and book value per share. Typical motives: to lift an undervalued stock, spare cash and no good projects, to show confidence, to defend against a takeover, to raise leverage by cutting equity, or to offset the dilution of promoter holding from employee stock option plans. It is hard to know what management really intends.
        </p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li>A buyback can be paid <strong>only from reserves and surplus</strong>. The shares bought are <strong>extinguished</strong> within a set time, so share capital falls.</li>
          <li>The company must not have defaulted on interest or principal on debentures, deposits or other borrowings, on redeeming preference shares, or on a declared dividend.</li>
          <li>Methods: a <strong>tender offer</strong> to existing shareholders in proportion to holding, the <strong>open market</strong> through book building or the stock exchange, or buying from <strong>odd lot holders</strong>.</li>
          <li>A <strong>special resolution</strong> must fix the time frame and the maximum price.</li>
        </ul>
        <p>
          With fewer shares and the same profit, <strong>EPS rises</strong>, and the dividend per share can rise too. If the market keeps the same earnings multiple, the price per share rises. In practice, cash used also stops earning interest, so EPS rises only if the earnings yield at the buyback price beats the after-tax return the cash was earning.
        </p>
        <BuybackLab />
        <SubHeading>Delisting and relisting</SubHeading>
        <p>
          <strong>Delisting</strong> is the permanent removal of a company&apos;s shares from an exchange. It can be <strong>compulsory</strong> (the company broke regulations or the listing agreement) or <strong>voluntary</strong> (the company chooses to go private, for example to escape compliance burdens or to change strategy). A voluntary delisting must follow SEBI&apos;s rules:
        </p>
        <ul className="my-3 list-disc space-y-1 pl-6">
          <li>The promoter group must give every shareholder an <strong>exit opportunity</strong>, by inviting bids through <strong>reverse book building</strong>: the promoter sets a <strong>floor price</strong>, and shareholders say the price at which they will sell.</li>
          <li>The promoter can <strong>accept</strong> the price, <strong>reject</strong> it (cancelling the plan) or make a <strong>counteroffer</strong>.</li>
          <li>The delisting succeeds only if promoter holding crosses <strong>90%</strong>, and at least <strong>25% of public shareholders</strong> take part in the reverse book building. (These conditions follow the workbook, which draws on the 2009 delisting rules; SEBI replaced them with the Delisting Regulations, 2021, so check the current conditions before relying on them in practice.)</li>
          <li>Public holders left after delisting may sell to the promoter at the exit price within <strong>one year</strong>. No minority shareholder can be forced out.</li>
        </ul>
        <p>
          A delisted company can apply to <strong>relist</strong> after <strong>5 years</strong> if the delisting was voluntary and <strong>10 years</strong> if it was compulsory.
        </p>
        <DelistingLab />
      </Section>

      <Section id="practice" title="Exam practice" eyebrow="Drill">
        <p>
          Mixed questions on all of 9.1 to 9.13: facts, bonus and split arithmetic, TERP, payout and yield, buyback EPS, swap ratios and a small case-let.
        </p>
        <NismDrill />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Eight cards. Say the answer aloud before you flip.</p>
        <RecallCards
          cards={[
            { front: "Which corporate actions move cash across the company boundary?", back: "Dividend (out to holders), rights issue (in from holders) and buyback (out to sellers). Bonus, split and consolidation move none." },
            { front: "Price after a bonus of a:b (a new for b held)?", back: "Old price x b / (a + b). Example: ₹ 600 with a 1:2 bonus gives 600 x 2/3 = ₹ 400. Holding value is unchanged." },
            { front: "TERP formula?", back: "(h x P + r x I) / (h + r). Example: 1 for 4 at ₹ 400, price ₹ 500: (2000 + 400)/5 = ₹ 480." },
            { front: "Payout ratio and dividend yield?", back: "Payout = DPS / EPS. Yield = DPS / price. DPS ₹ 10, EPS ₹ 25, price ₹ 400: 40% and 2.5%." },
            { front: "Why does a share split not make holders richer?", back: "Shares x face value is unchanged and no cash moves. You hold more shares, each worth proportionally less." },
            { front: "Why does a buyback raise EPS?", back: "The same profit is divided over fewer shares. 360 crore profit: 20 crore shares give ₹ 18, 18 crore shares give ₹ 20." },
            { front: "A 50% dividend means 50% of the market price. True?", back: "No. It was 50% of face value, which is why SEBI now requires a rupee amount per share." },
            { front: "Delisting numbers to remember (as the workbook gives them)?", back: "Promoter holding must cross 90%; at least 25% of public holders take part; exit within one year; relist after 5 years (voluntary) or 10 (compulsory)." },
          ]}
        />
        <Connections
          items={[
            { href: "/nism-research-analyst/ratio-analysis", title: "Ratio analysis", why: "EPS, book value per share, payout and dividend yield are all ratios that corporate actions change." },
            { href: "/nism-research-analyst/relative-valuation", title: "Relative valuation", why: "After a bonus, split or buyback, P/E and price-to-book are only comparable if you adjust for the new share count." },
            { href: "/nism-research-analyst/ra-regulations", title: "SEBI rules for research analysts", why: "Disclosures about holdings and conflicts matter when an analyst writes about a company facing a buyback or takeover." },
            { href: "/nism-research-analyst/financial-statements", title: "Financial statements", why: "Reserves, share capital and cash move differently in each action; the balance sheet shows it." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "Cash test", body: "Dividend, rights and buyback move cash; bonus, split and consolidation only change the count and face value." },
            { title: "Bonus, split, consolidation", body: "Wealth unchanged. Bonus: price x b/(a+b). Split: price divided by the factor. Consolidation: price multiplied by n. Per-share data fall for bonus and split, rise for consolidation." },
            { title: "Dividend and rights", body: "Dividend is declared per share in rupees, paid within 30 days, payout = DPS/EPS. Rights are offered first to existing holders, open 15 to 30 days, TERP = (hP + rI)/(h + r); ignoring a right costs you its value." },
            { title: "Restructuring", body: "Merger absorbs the target; acquisition keeps both; demerger gives holders new-company shares pro rata; share swap ratio = target value / acquirer value; schemes go to the NCLT under section 230; loan restructuring changes amount, rate, mode or term." },
            { title: "Buyback and delisting", body: "Buyback only from reserves and surplus, special resolution, shares extinguished, EPS rises. Delisting needs promoter holding above 90% and 25% of public holders taking part; relist after 5 years (voluntary) or 10 (compulsory)." },
          ]}
        />
        <InterviewQuestions
          title="Exam-style questions"
          items={[
            {
              level: "Easy",
              q: "What is the difference between a bonus issue and a rights issue?",
              a: "A bonus issue gives existing shareholders extra shares free, by moving reserves into share capital; no cash comes in and wealth is unchanged. A rights issue offers new shares to existing holders for payment, usually at a discount; cash comes into the company and holders may subscribe, renounce or let it lapse.",
            },
            {
              level: "Easy",
              q: "A holder has 150 shares at ₹ 600. A 1:2 bonus is announced. What are the shares and the theoretical price after?",
              a: "Bonus shares = 150 x 1/2 = 75, so 225 shares. Price = 600 x 2/(1 + 2) = ₹ 400. Value before 150 x 600 = ₹ 90,000; after 225 x 400 = ₹ 90,000. Unchanged.",
            },
            {
              level: "Medium",
              q: "Kaveri Foods trades at ₹ 500. It offers a rights issue of 1 for 4 at ₹ 400. Find the TERP and the value of a right.",
              a: "TERP = (4 x 500 + 1 x 400) / (4 + 1) = 2,400 / 5 = ₹ 480. Value of the right to buy one share = 4 x (500 - 400) / 5 = ₹ 80. Check: a holder of 4 shares has ₹ 2,000 before. After ignoring the rights he has 4 x 480 = ₹ 1,920, so he lost ₹ 80, exactly the value of the right he did not use or sell.",
            },
            {
              level: "Medium",
              q: "A company has 20 crore shares and a profit of ₹ 360 crore. It buys back ₹ 600 crore of shares at ₹ 300 each. What is the new EPS if profit is unchanged?",
              a: "Shares bought = 600 / 300 = 2 crore, leaving 18 crore. EPS rises from 360/20 = ₹ 18 to 360/18 = ₹ 20. In practice, if the cash would have earned interest, profit falls a little and the rise is smaller.",
            },
            {
              level: "Hard",
              q: "Sahyadri Cement (₹ 600 per share, 40 crore shares) acquires Kaveri Foods (₹ 150 per share, 8 crore shares) by a share swap, no premium. Find the ratio, the shares issued and the ownership of Kaveri's holders afterwards.",
              a: "Ratio = 150/600 = 0.25: 1 Sahyadri share for every 4 Kaveri shares. New shares = 8 x 0.25 = 2 crore. Combined shares = 42 crore. Kaveri's holders own 2/42 = 4.76%, matching the value they brought: 8 x 150 = ₹ 1,200 crore out of 24,000 + 1,200 = ₹ 25,200 crore.",
            },
            {
              level: "Hard",
              q: "A promoter group holds 78% and wants to delist voluntarily. What must happen, and what if bids are weak?",
              a: "The promoter invites bids through reverse book building with a floor price; shareholders name the prices at which they will sell. Delisting can go through only if the promoter holding crosses 90% and at least 25% of public shareholders take part. The promoter may accept the price, reject it and cancel the plan, or make a counteroffer. If bids are weak, the 90% level is not reached and the company cannot delist. Remaining public holders can sell to the promoter at the exit price within one year. A delisted company can relist after 5 years (voluntary) or 10 years (compulsory).",
            },
          ]}
        />
      </Section>
    </>
  );
}
