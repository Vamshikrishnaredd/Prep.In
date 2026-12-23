import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { AnalogyDrill, LetterStrip, NumberRules, OddOneOut, RelationFinder } from "./widgets/analogies-classification";
import { LevelPractice } from "./practice/analogies-classification";

function LinkPicture() {
  return (
    <svg viewBox="0 0 260 120" className="h-auto w-full max-w-sm" role="img" aria-label="Doctor to Hospital and Teacher to School, both joined by the same link: works in a">
      <rect x="4" y="12" width="84" height="32" rx="8" fill="#eef2ff" stroke="#6366f1" />
      <text x="46" y="33" textAnchor="middle" fontSize="13" fill="#18181b">Doctor</text>
      <rect x="172" y="12" width="84" height="32" rx="8" fill="#eef2ff" stroke="#6366f1" />
      <text x="214" y="33" textAnchor="middle" fontSize="13" fill="#18181b">Hospital</text>
      <line x1="90" y1="28" x2="168" y2="28" stroke="#4f46e5" strokeWidth="2" />
      <polygon points="170,28 162,23 162,33" fill="#4f46e5" />
      <text x="130" y="21" textAnchor="middle" fontSize="11" fill="#4f46e5">works in a</text>
      <rect x="4" y="72" width="84" height="32" rx="8" fill="#ecfdf5" stroke="#10b981" />
      <text x="46" y="93" textAnchor="middle" fontSize="13" fill="#18181b">Teacher</text>
      <rect x="172" y="72" width="84" height="32" rx="8" fill="#ecfdf5" stroke="#10b981" />
      <text x="214" y="93" textAnchor="middle" fontSize="13" fill="#18181b">School</text>
      <line x1="90" y1="88" x2="168" y2="88" stroke="#059669" strokeWidth="2" />
      <polygon points="170,88 162,83 162,93" fill="#059669" />
      <text x="130" y="81" textAnchor="middle" fontSize="11" fill="#059669">works in a</text>
      <text x="130" y="58" textAnchor="middle" fontSize="11" fill="#71717a">same link, new words</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        An analogy question gives you one pair and asks for a matching pair. The words are not the point. The link between them is. Odd one
        out is the reverse: four items share a link and one does not.
      </Lead>

      <BigIdea
        hook={<>Never compare the words. Compare the link: say the first pair as a sentence, then use the same sentence on the next pair.</>}
        because={<>An analogy only asks whether two pairs are joined in the same way. Wrong options are built from a different link, such as a quality, a part or a look-alike word.</>}
        mnemonic={<><b>Say it, swap it</b>: say the sentence for the first pair, then swap in the new words. If the sentence stays true, it fits.</>}
      >
        <LinkPicture />
      </BigIdea>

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
        <QuickCheck
          kind="predict"
          question="Pen : Write :: Knife : ?"
          options={["Sharp", "Cut", "Blade", "Steel"]}
          answer={1}
          explanation="A pen is used to write, so a knife is used to cut. Sharp is a quality, Blade is a part and Steel is the material, so each uses a different link. Try the relation finder below to see more of these."
        />
        <RelationFinder />
        <Trap
          title="the pair is just two related words, so the order does not matter"
          wrong={<>Doctor : Hospital :: School : Teacher. Both pairs are related, so it fits.</>}
          right={<>Doctor works in a hospital, so the match is Teacher : School (a teacher works in a school). School : Teacher turns the link round.</>}
          why={<>the link has a direction. Worker : place must stay worker : place on both sides.</>}
        />
        <Trap
          title="the option that feels closest to the question word is the answer"
          wrong={<>Bee : Hive :: Bird : ? Birds and sky go together in my mind, so I pick Sky.</>}
          right={<>A bee lives in a hive, so a bird lives in a nest. Sky is where a bird flies, not where it lives.</>}
          why={<>closeness in the mind is not the same link. Always check the sentence on the option.</>}
        />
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
        <QuickCheck
          kind="predict"
          question="Find the odd one out: 8, 27, 64, 100, 125"
          options={["27", "64", "100", "125"]}
          answer={2}
          explanation="8 = 2³, 27 = 3³, 64 = 4³, 125 = 5³ are cubes. 100 is a perfect square, which tempts many people, but it is not a cube. Try other sets in the figure below."
        />
        <OddOneOut />
        <Callout kind="tip" title="Number groups">
          Check in this order: prime, perfect square, perfect cube, multiple of a number, odd or even, digit sum. Letter groups: check the gap
          inside the group, then the gap between groups.
        </Callout>
      </Section>

      <Section id="practice" title="Practice" eyebrow="Drill">
        <p>Every question is new. Name the relation or the property first, then pick the option.</p>
        <AnalogyDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card in your head first, then check the back.</p>
        <RecallCards
          cards={[
            { front: "How do you solve A : B :: C : ?", back: "Say A : B as a short sentence (a doctor works in a hospital). Use the same sentence on C. Only one option fits." },
            { front: "What is the opposite letter of position p?", back: "Position 27 − p. A (1) pairs with Z (26), B (2) with Y (25)." },
            { front: "Which rules do you test on a number pair?", back: "n², n³, n² ± 1, n³ ± 1, 2n + 1, n(n + 1). A big jump means a square or a cube." },
            { front: "Why must the order of the pair stay the same?", back: "The link has a direction. Worker : place is not place : worker. A reversed pair says something different." },
            { front: "Why must an odd-one-out test split the group 4 : 1?", back: "A test that all five pass, or that splits 3 : 2, names no single item. Only a 4 : 1 split points to one odd item." },
            { front: "Is the option closest to the question word the answer?", back: "No. Check the link. Bee : Hive :: Bird : Nest. Sky is where a bird flies, not where it lives." },
            { front: "Does Hospital : Doctor match Doctor : Hospital?", back: "No. Doctor : Hospital is worker : place. Hospital : Doctor is place : worker, the reverse." },
            { front: "5 : 124 :: 6 : ?", back: "5³ − 1 = 124, so 6³ − 1 = 216 − 1 = 215." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/number-letter-series", title: "Number and letter series", why: "Same habit: test a short list of rules (squares, cubes, shifts) until one fits." },
            { href: "/reasoning/coding-decoding", title: "Coding-decoding", why: "Letter shifts and opposite letters (27 − p) come back as code rules." },
            { href: "/reasoning/venn-diagrams", title: "Venn diagrams", why: "Odd one out is grouping: which item sits outside the shared circle?" },
          ]}
        />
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
            q: "3 : 10 :: 4 : 17 :: 5 : ?",
            a: "Both n² + 1 and 3n + 1 turn 3 into 10, so check the second pair: 4² + 1 = 17 fits, but 3 × 4 + 1 = 13 does not. The rule is n² + 1. Apply to 5: 25 + 1 = 26. Answer: 26.",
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
