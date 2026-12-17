import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import {
  DivisibilityTester,
  FactorExplorer,
  NumberSystemDrill,
  PowerRemainder,
  RemainderClock,
  UnitDigitCycle,
} from "./widgets/number-system";

export default function Lesson() {
  return (
    <>
      <Lead>
        Many exam questions look hard but are tiny number tricks in disguise: Is it divisible? What is the last digit?
        What is the remainder? Learn the simple rules once and you will answer in seconds, without long division.
      </Lead>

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
        <Callout kind="tip" title="Combine rules">
          For a composite divisor, test its co-prime parts. A number is divisible by 6 if by 2 and 3. By 12 if by 3 and
          4. By 72 if by 8 and 9. Do not use 2 and 6 for 12: they share a factor.
        </Callout>
      </Section>

      <Section id="unit-digit" title="Unit digits and cycles" eyebrow="Method">
        <p>
          The last digit of a power never needs the full number. Powers of 2 end in 2, 4, 8, 6, then repeat. Digits 0, 1,
          5, 6 never change. Digits 4 and 9 have a loop of 2. Digits 2, 3, 7, 8 have a loop of 4.
        </p>
        <UnitDigitCycle />
        <Callout kind="pitfall" title="Remainder 0">
          If the power is an exact multiple of the cycle length, the answer is the last digit of the cycle, not the first.
          For 7^8: cycle 7, 9, 3, 1, and 8 mod 4 = 0, so the answer is 1.
        </Callout>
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

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Divisibility", body: "2, 5, 10: last digit. 4: last two digits. 8: last three. 3, 9: digit sum. 11: alternating sum. 7: double the last digit and subtract." },
            { title: "Unit digit", body: "Find the cycle of the last digit (length 1, 2 or 4). Power mod cycle length gives the position; remainder 0 means last." },
            { title: "Remainders", body: "Remainder of a sum or product = remainder of the remainders. Use −1 when the number is one less than the divisor." },
            { title: "Factors", body: "N = p^a q^b: count = (a+1)(b+1). Sum = (p^(a+1) − 1)/(p − 1) times the same for q." },
            { title: "Least to add", body: "To make n divisible by k, add k − (n mod k). To subtract, remove n mod k." },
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
