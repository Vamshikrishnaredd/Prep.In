import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  DivisibilityTester,
  FactorExplorer,
  NumberSystemDrill,
  PowerRemainder,
  RemainderClock,
  UnitDigitCycle,
} from "./widgets/number-system";
import { LevelPractice } from "./practice/number-system";

function LoopPicture() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="The unit digit of powers of 3 goes round a loop of four: 3, 9, 7, 1, then back to 3">
      <circle cx="130" cy="75" r="50" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="5 4" />
      <g fontSize="16" fontWeight="700" textAnchor="middle" fill="currentColor">
        <circle cx="130" cy="25" r="16" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="130" y="31">3</text>
        <circle cx="180" cy="75" r="16" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="180" y="81">9</text>
        <circle cx="130" cy="125" r="16" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="130" y="131">7</text>
        <circle cx="80" cy="75" r="16" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="80" y="81">1</text>
      </g>
      <g fontSize="11" textAnchor="middle" fill="currentColor">
        <text x="130" y="72">3, 3², 3³, 3⁴</text>
        <text x="130" y="86">go round clockwise</text>
        <text x="190" y="30" textAnchor="start">then repeat</text>
      </g>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Many exam questions look hard but are tiny number tricks in disguise: Is it divisible? What is the last digit?
        What is the remainder? Learn the simple rules once and you will answer in seconds, without long division.
      </Lead>

      <BigIdea
        hook="Think of numbers as clocks: last digits go round in loops, remainders wrap around, and every number is built from primes."
        because="Our number system counts in tens, so 10 leaves remainder 1 on division by 3 and 9, and 100 and 1000 are packed with 2s and 5s. That is why the last digits and the digit sum tell you so much."
        mnemonic="4 = 2×2 so look at the last 2 digits. 8 = 2×2×2 so look at the last 3. 3 and 9: add the digits."
      >
        <LoopPicture />
      </BigIdea>

      <Section id="classes" title="Kinds of numbers and divisibility rules" eyebrow="Basics">
        <CompareTable
          caption="Number classes, from small to large"
          head={["Class", "Meaning", "Examples"]}
          rows={[
            ["Natural numbers", "Counting numbers, start at 1", "1, 2, 3, 4 ..."],
            ["Whole numbers", "Natural numbers and 0", "0, 1, 2, 3 ..."],
            ["Integers", "Whole numbers and negatives", "−3, 0, 5"],
            ["Rational numbers", "Can be written p/q, q not 0", "3/4, −2, 0.5"],
            ["Prime", "Exactly two factors: 1 and itself", "2, 3, 5, 7, 11"],
            ["Composite", "More than two factors", "4, 6, 9, 12"],
          ]}
        />
        <Callout kind="note" title="Two facts exams love">
          1 is neither prime nor composite. 2 is the only even prime.
        </Callout>
        <p>
          Now test any number. Notice the rules for 2, 5 and 10 look at the last digit, the rules for 4 and 8 look at the
          last two or three digits, and the rules for 3 and 9 use the digit sum.
        </p>
        <DivisibilityTester />
        <Trap
          title="If a number is divisible by 2 and by 6, it is divisible by 12"
          wrong="18 is divisible by 2 and by 6, so 18 is divisible by 12. (False: 18 ÷ 12 = 1.5.)"
          right="Test co-prime parts only: 12 = 3 × 4. 18 passes 3 but fails 4, so it is not divisible by 12. Likewise 6 = 2 and 3, 72 = 8 and 9."
          why="2 and 6 share the factor 2, so passing both checks the same thing twice and proves nothing new."
        />
      </Section>

      <Section id="unit-digit" title="Unit digits and cycles" eyebrow="Method">
        <p>
          The last digit of a power never needs the full number. Powers of 2 end in 2, 4, 8, 6, then repeat. Digits 0, 1,
          5, 6 never change. Digits 4 and 9 have a loop of 2. Digits 2, 3, 7, 8 have a loop of 4.
        </p>
        <QuickCheck
          kind="predict"
          question="what is the unit digit of 2^100?"
          options={["2", "4", "6", "8"]}
          answer={2}
          explanation="Cycle of 2 is 2, 4, 8, 6. 100 is a multiple of 4, so we land on the last digit of the loop: 6. Try other powers in the figure below."
        />
        <UnitDigitCycle />
        <Trap
          title="If the power is a multiple of the cycle length, take the first digit of the cycle"
          wrong="7^8: 8 mod 4 = 0, so take the start of the loop 7, 9, 3, 1. Answer 7."
          right="Remainder 0 means a full loop is finished, so take the last digit of the cycle. 7^8 ends in 1."
          why="7^4 already ends in 1. Every 4th power completes a loop, so it sits at the loop's end."
        />
        <QuickCheck
          question="What is the unit digit of 3^47?"
          options={["1", "3", "7", "9"]}
          answer={2}
          explanation="Cycle of 3 is 3, 9, 7, 1. 47 mod 4 = 3, so take the third: 7."
        />
      </Section>

      <Section id="remainders" title="Remainders as a clock" eyebrow="Shortcut">
        <p>
          Remainders behave like a clock. After m hours the clock starts again. So the remainder of a sum or a product
          can be found from the remainders of the parts. Small numbers, small work.
        </p>
        <RemainderClock />
        <p>
          Two special powers save a lot of time. If x leaves remainder 1 on division by d, then x^n also leaves 1. If x
          leaves remainder −1, then x^n leaves +1 for even n and −1 for odd n.
        </p>
        <QuickCheck
          kind="predict"
          question="what is the remainder when 14^15 is divided by 15?"
          options={["1", "7", "14", "0"]}
          answer={2}
          explanation="14 = 15 − 1, so 14 acts like −1. An odd power gives (−1)^15 = −1, which is 14 on a clock of 15. The figure below shows why."
        />
        <PowerRemainder />
        <Callout kind="example" title="Negative remainders">
          Remainder of 19^20 ÷ 20: 19 = 20 − 1, so remainder is (−1)^20 = 1. Remainder of 19^21 ÷ 20: (−1)^21 = −1,
          which is 19.
        </Callout>
      </Section>

      <Section id="factors" title="Prime factors and counting factors" eyebrow="Advanced">
        <p>
          Write the number as primes: N = p^a × q^b × r^c. Then the number of factors is (a+1)(b+1)(c+1), and the sum of
          factors is the product of (1 + p + ... + p^a) for each prime.
        </p>
        <FactorExplorer />
        <Callout kind="tip" title="Perfect squares">
          Only perfect squares have an odd number of factors, because one factor pairs with itself.
        </Callout>
      </Section>

      <Section id="drill" title="Practice drill" eyebrow="Practice">
        <NumberSystemDrill />
        <QuickCheck
          question="How many factors does 180 have?"
          options={["12", "15", "18", "20"]}
          answer={2}
          explanation="180 = 2^2 × 3^2 × 5. Factors = (2+1)(2+1)(1+1) = 18."
        />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card, say the answer out loud first, then check.</p>
        <RecallCards
          cards={[
            { front: "Why do we check only the last 2 digits for divisibility by 4?", back: "100 = 4 × 25, so everything before the last two digits is already a multiple of 4. The same idea gives 3 digits for 8 (1000 = 8 × 125)." },
            { front: "Why does the digit sum decide divisibility by 3 and 9?", back: "10, 100, 1000 ... all leave remainder 1 when divided by 9 (and 3). So a number leaves the same remainder as its digit sum." },
            { front: "What are the unit-digit cycle lengths?", back: "Digits 0, 1, 5, 6: length 1. Digits 4, 9: length 2. Digits 2, 3, 7, 8: length 4. Remainder 0 on dividing the power means the last digit of the loop." },
            { front: "How do you count the factors of N = p^a × q^b × r^c?", back: "(a+1)(b+1)(c+1). Example: 180 = 2² × 3² × 5 has 3 × 3 × 2 = 18 factors." },
            { front: "Why do only perfect squares have an odd number of factors?", back: "Factors pair up as d and N ÷ d. A factor pairs with itself only when d = √N. Example: 36 has 9 factors, and 6 pairs with itself." },
            { front: "Is a number divisible by 12 if it is divisible by 2 and 6?", back: "No. 2 and 6 share the factor 2. Use co-prime parts 3 and 4. Example: 18 is divisible by 2 and 6 but not by 12." },
            { front: "7^8: 8 mod 4 = 0. Is the unit digit the first digit of the loop 7, 9, 3, 1?", back: "No. Remainder 0 means a full loop is done, so take the last digit of the loop. 7^8 ends in 1." },
            { front: "Find the remainder of 19^21 ÷ 20.", back: "19 = 20 − 1, so 19^21 acts like (−1)^21 = −1. Add 20: the remainder is 19." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/hcf-lcm", title: "HCF and LCM", why: "Prime factors, the same building blocks, give HCF and LCM at once." },
            { href: "/quantitative-aptitude/simplification", title: "Simplification", why: "Divisibility rules let you cancel and check big calculations fast." },
            { href: "/reasoning/calendars", title: "Calendars", why: "Odd days are remainders on a clock of 7, the same wrap-around idea." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Divisibility", body: "2, 5, 10: last digit. 4: last two digits. 8: last three. 3, 9: digit sum. 11: alternating sum. 7: double the last digit and subtract." },
            { title: "Unit digit", body: "Find the cycle of the last digit (length 1, 2 or 4). Power mod cycle length gives the position; remainder 0 means last." },
            { title: "Remainders", body: "Remainder of a sum or product = remainder of the remainders. Use −1 when the number is one less than the divisor." },
            { title: "Factors", body: "N = p^a q^b: count = (a+1)(b+1). Sum = (p^(a+1) − 1)/(p − 1) times the same for q." },
            { title: "Least to add", body: "To make n divisible by k, add k − (n mod k), or nothing if n mod k is 0. To subtract, remove n mod k." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Which of these is divisible by 11: 3728, 4851, 6183?",
            a: "Use the alternating sum from the right: add the 1st and 3rd digits, subtract the 2nd and 4th. 4851: (1 + 8) − (5 + 4) = 0, so yes. 3728: (8 + 7) − (2 + 3) = 10, not a multiple of 11, so no. 6183: (3 + 1) − (8 + 6) = −10, no. Answer: 4851 (= 11 × 441).",
          },
          {
            level: "Easy",
            q: "Find the digit ? so that 7?35 is divisible by 9.",
            a: "Digit sum = 7 + ? + 3 + 5 = 15 + ?. The next multiple of 9 is 18, so ? = 3. Check: 7335 ÷ 9 = 815.",
          },
          {
            level: "Medium",
            q: "What is the unit digit of 7^95 + 3^58?",
            a: "Cycle of 7: 7, 9, 3, 1. 95 mod 4 = 3, so the digit is 3. Cycle of 3: 3, 9, 7, 1. 58 mod 4 = 2, so the digit is 9. Sum of unit digits: 3 + 9 = 12, so the unit digit is 2.",
          },
          {
            level: "Medium",
            q: "What is the remainder when 2^100 is divided by 7?",
            a: "2^3 = 8 leaves remainder 1 on division by 7. 100 = 3 × 33 + 1, so 2^100 = (2^3)^33 × 2 leaves 1^33 × 2 = 2.",
          },
          {
            level: "Medium",
            q: "How many factors does 720 have, and how many of them are odd?",
            a: "720 = 2^4 × 3^2 × 5. Total factors = (4+1)(2+1)(1+1) = 30. Odd factors use no 2: (2+1)(1+1) = 6.",
          },
          {
            level: "Hard",
            q: "What is the remainder when 17^23 + 19^23 is divided by 36?",
            a: "17 + 19 = 36, so 19 ≡ −17 (mod 36). For odd power 23, 19^23 ≡ −17^23. So the sum is 17^23 − 17^23 = 0. The remainder is 0. (This is the fact that a^n + b^n is divisible by a + b for odd n.)",
          },
        ]}
      />
    </>
  );
}
