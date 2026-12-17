import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { AnalogyDrill, LetterStrip, NumberRules, OddOneOut, RelationFinder } from "./widgets/analogies-classification";

export default function Lesson() {
  return (
    <>
      <Lead>
        An analogy question gives you one pair and asks for a matching pair. The words are not the point. The link between them is. Odd one
        out is the reverse: four items share a link and one does not.
      </Lead>

      <Section id="word-analogies" title="Word analogies: name the link first" eyebrow="Basics">
        <p>
          In A : B :: C : ?, say the first pair as a short sentence. &quot;A doctor works in a hospital.&quot; Then fill the same sentence for
          C. Only one option will fit. The wrong options usually use a different link, such as tool, quality or part.
        </p>
        <CompareTable
          head={["Relation", "Example", "Sentence"]}
          rows={[
            ["Worker : workplace", "Doctor : Hospital", "works in a"],
            ["Tool : use", "Pen : Write", "is used to"],
            ["Young one : adult", "Puppy : Dog", "grows up to be"],
            ["Instrument : measures", "Thermometer : Temperature", "measures"],
            ["Animal : home", "Bee : Hive", "lives in a"],
            ["Part : whole", "Wheel : Car", "is a part of"],
            ["Synonym / antonym", "Big : Large, Hot : Cold", "same / opposite meaning"],
            ["Raw material : product", "Cotton : Cloth", "is made into"],
            ["Country : capital", "India : New Delhi", "has the capital"],
          ]}
        />
        <RelationFinder />
        <Callout kind="pitfall" title="Keep the order">
          Doctor : Hospital is worker : place. Do not answer with a place : worker option such as Hospital : Doctor. The order of the pair must
          stay the same on both sides.
        </Callout>
      </Section>

      <Section id="number-letter" title="Number and letter analogies" eyebrow="Method">
        <p>
          For numbers, test a small set of rules on the first pair: n², n³, n² ± 1, n³ ± 1, 2n + 1, n(n + 1). Keep the rule that fits, then
          apply it to the next number. For letters, turn letters into positions (A = 1, Z = 26) and look at the change: a fixed shift, a growing
          shift, or the opposite letter (position 27 minus p).
        </p>
        <NumberRules />
        <LetterStrip />
        <QuickCheck
          question="Ruler : Length :: Clock : ?"
          options={["Wall", "Time", "Hour", "Watch"]}
          answer={1}
          explanation="A ruler measures length, a clock measures time. Hour is a unit and Watch is a similar tool, not what the clock measures."
        />
      </Section>

      <Section id="odd-one-out" title="Odd one out (classification)" eyebrow="Method">
        <p>
          Find a property that four items have and one does not. Test properties one by one. A property is useful only if it splits the group
          4 against 1. A property that all five share (for example &quot;all are odd&quot;) tells you nothing.
        </p>
        <OddOneOut />
        <Callout kind="tip" title="Number groups">
          Check in this order: prime, perfect square, perfect cube, multiple of a number, odd or even, digit sum. Letter groups: check the gap
          inside the group, then the gap between groups.
        </Callout>
        <QuickCheck
          question="Find the odd one out: 8, 27, 64, 100, 125"
          options={["27", "64", "100", "125"]}
          answer={2}
          explanation="8 = 2³, 27 = 3³, 64 = 4³, 125 = 5³ are cubes. 100 is not a cube."
        />
      </Section>

      <Section id="practice" title="Practice" eyebrow="Drill">
        <p>Every question is new. Name the relation or the property first, then pick the option.</p>
        <AnalogyDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Make a sentence", body: "Say the first pair as a sentence. Use the same sentence on the second pair and on each option." },
            { title: "Keep the order", body: "Worker : place stays worker : place. Reverse pairs are the usual wrong option." },
            { title: "Number rules to test", body: "n², n³, n² ± 1, n³ ± 1, 2n + 1, n(n + 1), 2n². Big jump means square or cube." },
            { title: "Letters as numbers", body: "A = 1 ... Z = 26. Opposite letter of position p is 27 − p. Check fixed or growing shifts." },
            { title: "Odd one out", body: "Find the test that splits 4 : 1. Try prime, square, cube, multiple, gap, vowel, category." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Eye : See :: Ear : ?  (Smell, Hear, Sound, Face)",
            a: "The eye is used to see. The ear is used to hear. Answer: Hear. Sound is what is heard, Face and Smell are not the use of the ear.",
          },
          {
            level: "Easy",
            q: "3 : 10 :: 5 : ?",
            a: "Test on 3 : 10. n² = 9, so n² + 1 = 10. Apply to 5: 25 + 1 = 26. Answer: 26.",
          },
          {
            level: "Medium",
            q: "FAN : GBO :: BOX : ?",
            a: "F to G, A to B, N to O: each letter moves +1. B to C, O to P, X to Y. Answer: CPY.",
          },
          {
            level: "Medium",
            q: "Find the odd one: 3, 5, 11, 17, 21.",
            a: "3, 5, 11, 17 are prime. 21 = 3 × 7 is not prime. Answer: 21.",
          },
          {
            level: "Hard",
            q: "5 : 124 :: 6 : ?",
            a: "Test rules on 5 : 124. n³ = 125, so n³ − 1 = 124. Apply to 6: 216 − 1 = 215. Answer: 215. (n² and n² + 1 give 25 and 26, far too small.)",
          },
          {
            level: "Hard",
            q: "Find the odd group: BD, FH, KM, PS, UW.",
            a: "Gaps inside the groups: BD is 2 (B, C, D), FH is 2, KM is 2, PS is 3 (P, Q, R, S), UW is 2. Answer: PS.",
          },
        ]}
      />
    </>
  );
}
