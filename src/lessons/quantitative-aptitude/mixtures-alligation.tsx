import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AlligationCross, MixDrill, MixTwo, Replacement, TwoJugs, WaterAdd } from "./widgets/mixtures-alligation";

export default function Lesson() {
  return (
    <>
      <Lead>
        When you mix two things, the result is somewhere between them. Alligation tells you where, and in what ratio you
        must mix to land on a price or strength you want. Most questions are solved in two lines once you see the cross.
      </Lead>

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
        <Callout kind="pitfall" title="Trap">
          The mean of ₹40 and ₹60 is ₹50 only when the quantities are equal. With unequal quantities the simple average
          is wrong.
        </Callout>
      </Section>

      <Section id="cross" title="The alligation cross" eyebrow="Method">
        <p>
          Write the cheaper price on the left, the dearer on the right, and the wanted mean in the middle. Subtract
          crosswise, always the smaller from the bigger. The two answers at the bottom are the ratio of quantities.
        </p>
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
        <Replacement />
        <Formula
          tex={String.raw`\text{Milk left} = V\left(1 - \frac{x}{V}\right)^{n}`}
          where={[
            ["V", "litres in the vessel"],
            ["x", "litres taken out each time"],
            ["n", "number of rounds"],
          ]}
        />
        <Callout kind="pitfall" title="Trap">
          Milk left is not V − n × x. After the first round the vessel has water in it, so the next x litres carry less
          milk than before.
        </Callout>
        <QuickCheck
          question="A vessel has 100 litres of milk. 20 litres are taken out and replaced by water. This is done twice. How much milk is left?"
          options={["60 L", "64 L", "80 L", "36 L"]}
          answer={1}
          explanation="100 × (80/100)² = 100 × 0.64 = 64 L."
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
