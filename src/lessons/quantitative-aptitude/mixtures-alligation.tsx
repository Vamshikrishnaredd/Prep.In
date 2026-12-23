import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AlligationCross, MixDrill, MixTwo, Replacement, TwoJugs, WaterAdd } from "./widgets/mixtures-alligation";
import { LevelPractice } from "./practice/mixtures-alligation";

function SeeSaw() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="A see-saw. Rice at 40 rupees, 3 kg, on the left. Rice at 60 rupees, 2 kg, on the right. The balance point is at 48 rupees, closer to the heavier side.">
      <rect x="20" y="96" width="220" height="6" rx="3" fill="#a1a1aa" />
      <polygon points="110,102 98,130 122,130" fill="#52525b" />
      <rect x="14" y="64" width="40" height="32" rx="4" fill="#bfdbfe" stroke="#2563eb" />
      <text x="34" y="85" textAnchor="middle" fontSize="12" fill="#1e3a8a">3 kg</text>
      <rect x="206" y="76" width="28" height="20" rx="4" fill="#fed7aa" stroke="#ea580c" />
      <text x="220" y="90" textAnchor="middle" fontSize="11" fill="#9a3412">2 kg</text>
      <text x="34" y="116" textAnchor="middle" fontSize="12" fill="#27272a">₹40</text>
      <text x="220" y="116" textAnchor="middle" fontSize="12" fill="#27272a">₹60</text>
      <text x="110" y="146" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#27272a">mean ₹48</text>
      <text x="72" y="58" textAnchor="middle" fontSize="11" fill="#52525b">gap 8</text>
      <text x="165" y="58" textAnchor="middle" fontSize="11" fill="#52525b">gap 12</text>
      <line x1="34" y1="62" x2="110" y2="62" stroke="#a1a1aa" />
      <line x1="110" y1="62" x2="220" y2="62" stroke="#a1a1aa" />
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        When you mix two things, the result is somewhere between them. Alligation tells you where, and in what ratio you
        must mix to land on a price or strength you want. Most questions are solved in two lines once you see the cross.
      </Lead>

      <BigIdea
        hook="A mixture is a see-saw: the mean sits closer to the price you have more of, and the two gaps swap to give the ratio."
        because="The mean is a weighted average, so the bigger part pulls harder and the balance point moves towards it. A short gap on one side means a big quantity on that side."
        mnemonic="Near the mean, more in the bin. The far side's gap is the near side's share."
      >
        <SeeSaw />
      </BigIdea>

      <Section id="mean" title="The mean price of a mixture" eyebrow="Idea">
        <p>
          Mix two kinds of rice. The mean price is the total cost divided by the total weight. It is a weighted average:
          the kind you have more of pulls the mean towards its own price.
        </p>
        <TwoJugs />
        <Formula
          tex={String.raw`\text{Mean} = \frac{q_1 p_1 + q_2 p_2}{q_1 + q_2}`}
          where={[
            ["q_1, q_2", "quantities"],
            ["p_1, p_2", "prices per unit"],
          ]}
        />
        <Trap
          title="The mean of ₹40 and ₹60 rice is always ₹50"
          wrong="3 kg at ₹40 and 2 kg at ₹60: (40 + 60) ÷ 2 = ₹50."
          right="(3 × 40 + 2 × 60) ÷ 5 = 240 ÷ 5 = ₹48."
          why="The simple average counts each price once. A weighted average counts each price as many times as its kilograms."
        />
      </Section>

      <Section id="cross" title="The alligation cross" eyebrow="Method">
        <p>
          Write the cheaper price on the left, the dearer on the right, and the wanted mean in the middle. Subtract
          crosswise, always the smaller from the bigger. The two answers at the bottom are the ratio of quantities.
        </p>
        <QuickCheck
          kind="predict"
          question="Rice at ₹40 per kg and rice at ₹60 per kg are mixed to sell at ₹48 per kg. Which rice is there more of?"
          options={["More of the ₹40 rice", "Equal amounts of both", "More of the ₹60 rice", "Cannot say"]}
          answer={0}
          explanation="₹48 is nearer to ₹40 (gap 8) than to ₹60 (gap 12), so the cheaper rice is the bigger part. Crossing the gaps gives 12 : 8 = 3 : 2. Try the cross below."
        />
        <AlligationCross />
        <Formula tex={String.raw`\frac{\text{Cheaper}}{\text{Dearer}} = \frac{\text{Dearer price} - \text{Mean}}{\text{Mean} - \text{Cheaper price}}`} />
        <p>
          The same cross works for anything that has a rate: price per kg, percentage of milk in a solution, speed,
          profit percentage. Replace the prices by those numbers.
        </p>
        <Callout kind="tip" title="Which side?">
          The cheaper price gets the difference of the dearer side. Check at the end: if the mean is nearer to the
          dearer price, the dearer part must be bigger.
        </Callout>
        <QuickCheck
          question="Tea at ₹30 per kg and tea at ₹50 per kg are mixed in equal weights. What is the price of the mixture per kg?"
          options={["₹35", "₹40", "₹45", "₹80"]}
          answer={1}
          explanation="Equal weights, so the mean is the simple average: (30 + 50) ÷ 2 = ₹40."
        />
      </Section>

      <Section id="replacement" title="Repeated replacement" eyebrow="Core">
        <p>
          A vessel has V litres of milk. You take out x litres and pour in x litres of water. The taken-out part holds
          milk in the same proportion as the vessel, so each round keeps the fraction (1 − x/V) of the milk.
        </p>
        <QuickCheck
          kind="predict"
          question="A vessel has 100 litres of milk. 20 litres are taken out and replaced by water. This is done twice. How much milk is left?"
          options={["60 L", "64 L", "80 L", "36 L"]}
          answer={1}
          explanation="Each round keeps 4/5 of the milk: 100 × (4/5)² = 64 L. The second draw carries some water, so it removes less than 20 L of milk. The figure below shows why."
        />
        <Replacement />
        <Formula
          tex={String.raw`\text{Milk left} = V\left(1 - \frac{x}{V}\right)^{n}`}
          where={[
            ["V", "litres in the vessel"],
            ["x", "litres taken out each time"],
            ["n", "number of rounds"],
          ]}
        />
        <Trap
          title="Each replacement removes the same amount of milk"
          wrong="100 L of milk, 20 L replaced twice: 100 − 2 × 20 = 60 L of milk."
          right="100 × (4/5)² = 100 × 16/25 = 64 L of milk."
          why="After the first round the vessel has water in it, so the next 20 L carry less than 20 L of milk."
        />
      </Section>

      <Section id="mixtures" title="Mixing two mixtures" eyebrow="Advanced">
        <p>
          Never add ratios. Turn each ratio into litres of milk and water, add the litres, and then make the new ratio.
        </p>
        <MixTwo />
        <p>
          To change a ratio by adding water, remember that milk stays the same. Find the milk, find the water the new
          ratio needs, and subtract the water you already have.
        </p>
        <WaterAdd />
        <Callout kind="tip" title="Fraction trick">
          For equal vessels, the mix has the average of the two milk fractions. For unequal vessels, use the cross on the
          milk fractions: the ratio of the two vessels is the ratio of the differences.
        </Callout>
      </Section>

      <Section id="drill" title="Practice" eyebrow="Drill">
        <MixDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card and say the answer aloud before you look.</p>
        <RecallCards
          cards={[
            { front: "Mean price of a mixture?", back: "(q₁p₁ + q₂p₂) ÷ (q₁ + q₂). Total cost ÷ total weight." },
            { front: "Milk left after n replacements of x litres from V litres?", back: "V × (1 − x ÷ V)ⁿ. Each round keeps the fraction (V − x) ÷ V." },
            { front: "How do you find the water to add to change a milk : water ratio?", back: "Milk stays fixed. Water needed = milk × (water part ÷ milk part). Subtract the water already there." },
            { front: "Why does the mean sit closer to the bigger quantity?", back: "It is a weighted average. The bigger part pulls harder, so the balance point moves towards its price." },
            { front: "Why does the alligation cross swap the differences?", back: "Gaps from the mean are in inverse ratio to quantities. 40 and 60, mean 48: gaps 8 and 12, so quantities 12 : 8 = 3 : 2." },
            { front: "Is the mean of ₹40 and ₹60 rice always ₹50?", back: "No. Only when the weights are equal. With 3 kg and 2 kg: (120 + 120) ÷ 5 = ₹48." },
            { front: "100 L milk, 20 L replaced twice. Milk left = 100 − 2 × 20 = 60 L?", back: "No. The second draw carries water too. Milk left = 100 × (4/5)² = 64 L." },
            { front: "Tea ₹36 and ₹45 mixed to ₹42. Ratio cheaper : dearer?", back: "(45 − 42) : (42 − 36) = 3 : 6 = 1 : 2." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/averages", title: "Averages", why: "The mean price is a weighted average, the same see-saw." },
            { href: "/quantitative-aptitude/ratio-proportion", title: "Ratio & proportion", why: "The cross gives a ratio, then you share the total in that ratio." },
            { href: "/quantitative-aptitude/profit-loss", title: "Profit & loss", why: "Mix goods at two prices to hit a selling price or a profit percent." },
            { href: "/quantitative-aptitude/percentages", title: "Percentages", why: "Strength of a solution is a percent, and the cross works on percents." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Mean price", body: <Tex>{String.raw`\dfrac{q_1p_1+q_2p_2}{q_1+q_2}`}</Tex> },
            { title: "Alligation cross", body: "Cheaper : dearer = (dearer − mean) : (mean − cheaper). Subtract crosswise." },
            { title: "Repeated replacement", body: <Tex>{String.raw`\text{Milk left} = V(1-x/V)^n`}</Tex> },
            { title: "Add water", body: "Milk stays fixed. Water needed = milk × (water part ÷ milk part). Subtract the water you have." },
            { title: "Two mixtures", body: "Add the milk litres and the water litres. Never add the ratios." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Rice at ₹40 per kg and rice at ₹60 per kg are mixed in the ratio 3 : 2. Find the price of the mixture per kg.",
            a: "Cost of 3 kg = 3 × 40 = 120. Cost of 2 kg = 2 × 60 = 120. Total cost = 240 for 5 kg. Mean = 240 ÷ 5 = ₹48 per kg.",
          },
          {
            level: "Easy",
            q: "In what ratio must tea at ₹36 per kg and tea at ₹45 per kg be mixed to get a mixture worth ₹42 per kg?",
            a: "Cross: cheaper gets 45 − 42 = 3, dearer gets 42 − 36 = 6. Ratio 3 : 6 = 1 : 2. Check: (1×36 + 2×45) ÷ 3 = 126 ÷ 3 = 42.",
          },
          {
            level: "Medium",
            q: "A 20% acid solution and a 50% acid solution are mixed to make 30 litres of 40% solution. How many litres of each are used?",
            a: "Cross: 20% part gets 50 − 40 = 10, 50% part gets 40 − 20 = 20. Ratio 10 : 20 = 1 : 2. Of 30 litres: 20% solution = 10 L, 50% solution = 20 L. Check: 0.2×10 + 0.5×20 = 12 acid in 30 L = 40%.",
          },
          {
            level: "Medium",
            q: "A vessel holds 50 litres of milk. 10 litres are taken out and replaced by water. This is done twice. How much milk is left, and how much water?",
            a: "Each round keeps 40/50 = 4/5 of the milk. Milk left = 50 × (4/5)² = 50 × 16/25 = 32 L. Water = 50 − 32 = 18 L.",
          },
          {
            level: "Medium",
            q: "A mixture of 40 litres has milk and water in the ratio 3 : 1. How much water must be added to make the ratio 3 : 2?",
            a: "Milk = 40 × 3/4 = 30 L, water = 10 L. For 3 : 2 the water must be 30 × 2/3 = 20 L. Add 20 − 10 = 10 L of water.",
          },
          {
            level: "Hard",
            q: "Vessel A has 20 litres of milk and water in the ratio 3 : 2. Vessel B has 30 litres in the ratio 1 : 4. They are mixed. Find the ratio of milk to water.",
            a: "A: milk = 20 × 3/5 = 12 L, water = 8 L. B: milk = 30 × 1/5 = 6 L, water = 24 L. Mix: milk = 18 L, water = 32 L. Ratio 18 : 32 = 9 : 16.",
          },
        ]}
      />
    </>
  );
}
