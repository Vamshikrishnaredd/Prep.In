import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BuyGetFree, FalseWeight, PriceLadder, ProfitDrill, SameSP, SuccessiveDiscounts } from "./widgets/profit-loss";
import { LevelPractice } from "./practice/profit-loss";

function LadderPicture() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="Three bars: cost price 100, marked price 120, selling price 96. Markup is measured on the cost bar, discount on the marked bar.">
      <rect x="10" y="10" width="200" height="26" rx="4" fill="#4c8dff" />
      <text x="18" y="28" fontSize="13" fill="#fff">CP = 100</text>
      <rect x="10" y="46" width="240" height="26" rx="4" fill="#f59e0b" />
      <text x="18" y="64" fontSize="13" fill="#fff">MP = 120 (+20% of CP)</text>
      <rect x="10" y="82" width="192" height="26" rx="4" fill="#10b981" />
      <text x="18" y="100" fontSize="13" fill="#fff">SP = 96 (−20% of MP)</text>
      <text x="10" y="128" fontSize="12" fill="currentColor">Up: % of the cost. Down: % of the tag.</text>
      <text x="10" y="144" fontSize="12" fill="currentColor">96 is below 100, so a 4% loss.</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Every shop question has the same three prices: what the shopkeeper paid, what he wrote on the tag, and what you
        paid. Learn the ladder once and you can solve any profit, loss or discount question in seconds.
      </Lead>

      <BigIdea
        hook="Profit and loss are measured from the cost, discount is measured from the tag: two different bases, so the percents never cancel."
        because="Profit is what he earns on what he paid. Discount is what he gives up from what he asked. A percent of 100 and a percent of 120 are different rupees."
        mnemonic="Profit on the Paid, Discount on the Displayed."
      >
        <LadderPicture />
      </BigIdea>

      <Section id="ladder" title="The price ladder" eyebrow="Idea">
        <p>
          <strong>Cost price (CP)</strong> is what the shopkeeper paid. <strong>Marked price (MP)</strong> is the price on
          the tag. <strong>Selling price (SP)</strong> is what the customer pays after the discount. Markup goes from CP
          up to MP. Discount goes from MP down to SP.
        </p>
        <Formula
          tex={String.raw`\text{Profit \%} = \frac{SP - CP}{CP} \times 100 \qquad \text{Loss \%} = \frac{CP - SP}{CP} \times 100`}
          where={[
            ["CP", "cost price, what the shopkeeper paid"],
            ["SP", "selling price, what the customer paid"],
          ]}
        />
        <p>
          Profit and loss % are <em>always</em> on CP. Discount % is <em>always</em> on MP. Drag the sliders and watch
          the bars.
        </p>
        <QuickCheck
          kind="predict"
          question="A shopkeeper marks goods 25% above cost and gives a 20% discount. What is the result?"
          options={["5% profit", "No profit, no loss", "5% loss", "45% profit"]}
          answer={1}
          explanation="Net % = 25 − 20 − (25 × 20) ÷ 100 = 25 − 20 − 5 = 0. Check with CP = 100: MP = 125, SP = 125 × 0.8 = 100. The figure below shows why."
        />
        <PriceLadder />
        <Trap
          title="A 20% markup and a 20% discount cancel out"
          wrong="CP = 100. Add 20, take away 20. Back to 100, so no profit and no loss."
          right="MP = 120. The discount is 20% of 120 = 24. SP = 96. That is a 4% loss. Shortcut: net % = m − d − md ÷ 100 = 20 − 20 − 4 = −4."
          why="The discount is taken on the bigger price (MP), so more rupees come off than were added."
        />
      </Section>

      <Section id="discounts" title="Successive discounts and free items" eyebrow="Method">
        <p>
          A second discount works on the price <em>after</em> the first, not on the marked price. So two discounts of 20%
          and 10% are less than 30% together. Use this one formula for any two discounts:
        </p>
        <Formula
          tex={String.raw`\text{Single discount} = a + b - \frac{ab}{100}`}
          where={[
            ["a, b", "the two discounts in %"],
          ]}
        />
        <p>
          For three discounts, apply the formula to the first two, then to that answer and the third. Try it below.
        </p>
        <SuccessiveDiscounts />
        <Callout kind="tip" title="Free items are discounts">
          <Tex>{String.raw`\text{Discount \%} = \frac{\text{free}}{\text{bought} + \text{free}} \times 100`}</Tex>. Buy 3 get 1
          free means you take 4 and pay for 3. The discount is 1 ÷ 4 = 25%.
        </Callout>
        <BuyGetFree />
        <QuickCheck
          question="Which is the bigger saving: successive discounts of 20% and 30%, or one discount of 50%?"
          options={["20% and 30%", "One 50%", "They are equal", "Cannot say"]}
          answer={1}
          explanation="20% and 30% together are 20 + 30 − 6 = 44%. That is less than 50%."
        />
      </Section>

      <Section id="false-weight" title="False weights" eyebrow="Method">
        <p>
          A dishonest dealer sells you less than he charges for. The customer pays for 1000 g but gets only, say, 800 g.
          His extra gain is on the goods he kept.
        </p>
        <Formula
          tex={String.raw`\text{Profit \%} = \frac{\text{error}}{\text{true value} - \text{error}} \times 100`}
          where={[
            ["error", "true weight minus the weight he really gave"],
          ]}
        />
        <p>
          Here the error is 1000 − 800 = 200 g. Profit = 200 ÷ 800 × 100 = 25%. Notice the bottom is the weight he
          really gave, not 1000.
        </p>
        <FalseWeight />
        <Trap
          title="Giving 800 g for 1 kg means a 20% gain"
          wrong="Error 200 g ÷ 1000 g = 20%."
          right="Error 200 g ÷ 800 g given = 25%."
          why="The gain is on what he gave (800 g), because that is what it cost him."
        />
      </Section>

      <Section id="same-sp" title="Same selling price, equal profit and loss" eyebrow="Shortcut">
        <p>
          Two articles have the same SP. One is sold at x% profit and the other at x% loss. Is the shopkeeper even? No.
          He always loses.
        </p>
        <Formula tex={String.raw`\text{Loss \%} = \frac{x^2}{100}`} where={[["x", "the profit % (and the loss %)"]]} />
        <SameSP />
        <p>
          The same trap hides in a different story: &ldquo;CP of 12 articles = SP of 10 articles&rdquo;. Divide by the
          smaller number: profit = (12 − 10) ÷ 10 × 100 = 20%.
        </p>
      </Section>

      <Section id="drill" title="Drill: speed round" eyebrow="Practice">
        <p>Ten questions, mixed. Try to answer in under 40 seconds each. Read the shortcut after every miss.</p>
        <ProfitDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card. Say the answer aloud before you look.</p>
        <RecallCards
          cards={[
            { front: "What is the profit % formula?", back: "(SP − CP) ÷ CP × 100. Always on CP. Loss % = (CP − SP) ÷ CP × 100." },
            { front: "Markup m% then discount d%: what is the net %?", back: "Net % = m − d − md ÷ 100. Positive is profit, negative is loss. 20 and 20 gives −4%." },
            { front: "Two successive discounts a% and b%: what is the single discount?", back: "a + b − ab ÷ 100. Order does not matter. 20% and 10% gives 28%." },
            { front: "Why is a 20% markup then a 20% discount a loss?", back: "The discount is on MP, which is bigger than CP. CP 100, MP 120, discount 24, SP 96: a 4% loss." },
            { front: "Why does a false weight divide by the weight given, not 1000?", back: "What he gave is what it cost him. 800 g given for 1000 g: gain = 200 ÷ 800 = 25%, not 20%." },
            { front: "Are discounts of 20% and 30% the same as one 50%?", back: "No. The second works on the reduced price. 20 + 30 − 6 = 44%, which is less than 50%." },
            { front: "Two articles sold at the same price, one at 10% profit and one at 10% loss. Even?", back: "No. Always a loss of x² ÷ 100 = 10 × 10 ÷ 100 = 1%." },
            { front: "Buy 3 get 1 free: what is the discount?", back: "You take 4 and pay for 3. Discount = 1 ÷ 4 = 25%." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/percentages", title: "Percentages", why: "Every percent needs a base. Profit uses CP, discount uses MP." },
            { href: "/quantitative-aptitude/interest", title: "Interest", why: "Compound interest is successive percent changes, like successive discounts." },
            { href: "/quantitative-aptitude/mixtures-alligation", title: "Mixtures and alligation", why: "Mixing goods at different costs and selling at a profit uses the same CP and SP ideas." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            {
              title: "Profit and loss are on CP; discount is on MP",
              body: "Profit % = (SP − CP) ÷ CP × 100. Discount % = (MP − SP) ÷ MP × 100. Taking CP = 100 makes most questions easy.",
            },
            {
              title: "Markup m% then discount d%",
              body: "Net % = m − d − md ÷ 100. Positive is profit, negative is loss. 20% and 20% gives a 4% loss.",
            },
            {
              title: "Successive discounts",
              body: "Single discount = a + b − ab ÷ 100. Order does not matter. Never just add the discounts.",
            },
            {
              title: "False weight and free items",
              body: "Gain % = error ÷ (true − error) × 100. Buy n get f free means a discount of f ÷ (n + f).",
            },
            {
              title: "Same SP, x% profit and x% loss",
              body: "Always a loss of x² ÷ 100 %. If CP of a articles = SP of b articles, profit = (a − b) ÷ b × 100.",
            },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A fan costs ₹800. It is sold at a 25% profit. Find the selling price.",
            a: "Profit = 25% of 800 = ₹200. SP = 800 + 200 = ₹1,000. (Or: SP = 800 × 125 ÷ 100 = 1,000.)",
          },
          {
            level: "Easy",
            q: "A shirt is marked ₹1,500. It is sold after a 20% discount and the shopkeeper gains 20%. What is the cost price?",
            a: "SP = 1,500 × 0.8 = ₹1,200. This is 120% of CP. CP = 1,200 × 100 ÷ 120 = ₹1,000.",
          },
          {
            level: "Medium",
            q: "A bag marked ₹2,500 is sold with successive discounts of 20% and 10%. What does the customer pay?",
            a: "Single discount = 20 + 10 − 20 × 10 ÷ 100 = 28%. Price = 2,500 × 72 ÷ 100 = ₹1,800. Check: 2,500 × 0.8 = 2,000; 2,000 × 0.9 = 1,800.",
          },
          {
            level: "Medium",
            q: "A shopkeeper marks goods 40% above cost and allows a 25% discount. Find his profit %.",
            a: "Net % = 40 − 25 − 40 × 25 ÷ 100 = 40 − 25 − 10 = 5%. Check with CP = 100: MP = 140, SP = 140 × 0.75 = 105.",
          },
          {
            level: "Hard",
            q: "A dealer uses an 800 g weight for 1 kg and also marks his price 20% above cost, selling at that price. Find his total profit %.",
            a: "Gain from weight = 200 ÷ 800 = 25%. Gains multiply: 1.25 × 1.20 = 1.50. Total profit = 50%.",
          },
          {
            level: "Hard",
            q: "Two cycles are sold at ₹1,980 each. One gives 10% profit, the other 10% loss. Find the overall result.",
            a: "CP of first = 1,980 ÷ 1.1 = ₹1,800. CP of second = 1,980 ÷ 0.9 = ₹2,200. Total CP = 4,000. Total SP = 3,960. Loss = ₹40, which is 1% of 4,000. Shortcut: x² ÷ 100 = 10 × 10 ÷ 100 = 1% loss.",
          },
        ]}
      />
    </>
  );
}
