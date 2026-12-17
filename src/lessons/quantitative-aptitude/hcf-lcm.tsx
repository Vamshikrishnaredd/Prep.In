import { Callout, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import {
  BellsFigure,
  EuclidTilingFigure,
  HcfLcmDrill,
  PrimeVennFigure,
  RemainderFigure,
  TilesFigure,
} from "./widgets/hcf-lcm";

export default function Lesson() {
  return (
    <>
      <Lead>
        HCF is the biggest number that divides all the numbers. LCM is the smallest number that all of them divide. Two ideas, but
        they hide inside many exam questions: bells, tiles, boxes, remainders. Here you will see both, build them yourself, and learn
        which one a question wants.
      </Lead>

      <Section id="idea" title="Two numbers, two questions" eyebrow="Basics">
        <p>
          <strong>HCF</strong> (also called GCD) asks: what is the biggest piece that fits into every number exactly? Think of cutting
          ropes into equal pieces with no waste. The answer is never bigger than the smallest number.
        </p>
        <p>
          <strong>LCM</strong> asks: when will every number meet again? Think of buses leaving every 12 and 18 minutes. The answer is
          never smaller than the biggest number.
        </p>
        <Callout kind="tip" title="Which one is it?">
          Splitting, cutting, largest, greatest, packing in equal groups: use HCF. Together again, meeting, smallest, least, next
          time: use LCM.
        </Callout>
        <p>
          Euclid found a fast way to get the HCF. You can see it as cutting squares out of a rectangle. Slide the sides, then press
          Next. Each line of division is one round of cutting.
        </p>
        <EuclidTilingFigure />
        <Callout kind="intuition">
          Divide the bigger by the smaller. The remainder becomes the new divisor. Repeat until the remainder is 0. The last divisor
          is the HCF. This is quicker than factorising for big numbers like 1295 and 1517.
        </Callout>
      </Section>

      <Section id="prime-method" title="Prime factors: see HCF and LCM together" eyebrow="Method">
        <p>
          Break each number into primes. For the HCF, take only what both numbers share (the smallest power of each prime). For the
          LCM, take everything, using the biggest power of each prime.
        </p>
        <PrimeVennFigure />
        <Callout kind="pitfall" title="A rule that works only for two numbers">
          For two numbers, HCF × LCM = product of the numbers. For three numbers this is not true. Switch the figure to three numbers
          and watch the last box turn red.
        </Callout>
        <QuickCheck
          question="The HCF of 18 and 24 is 6. What is their LCM?"
          options={["42", "72", "144", "432"]}
          answer={1}
          explanation="LCM = (18 × 24) ÷ 6 = 432 ÷ 6 = 72."
        />
      </Section>

      <Section id="bells" title="Bells, buses and lights: LCM stories" eyebrow="Method">
        <p>
          When things repeat at different gaps and you want the first time they match, take the LCM. After that they match again and
          again, every LCM. To count matches in a time, divide the time by the LCM and add 1 for the start.
        </p>
        <BellsFigure />
        <Callout kind="pitfall" title="Exam trap">
          Check the units. Bells in seconds but the time in minutes? Convert first. Also check if the question counts the start.
        </Callout>
      </Section>

      <Section id="tiles" title="Tiles, boxes and remainders" eyebrow="Applications">
        <p>
          Largest tile, longest rope piece, biggest container: all HCF. To count tiles, divide each side by the HCF and multiply.
        </p>
        <TilesFigure />
        <p>
          For remainders, the LCM is a number that every divisor goes into. Add the remainder to land on the number you need. If the
          remainders are different but each is the same shortfall, subtract instead.
        </p>
        <RemainderFigure />
        <Callout kind="tip" title="Greatest number with remainders">
          Greatest number that divides 1251, 9377 and 15628 leaving remainders 1, 2, 3? Subtract each remainder, then take the HCF of
          1250, 9375, 15625. That is 625 (worked below).
        </Callout>
        <QuickCheck
          question="What is the smallest number that leaves remainder 3 when divided by 4, 6 and 9?"
          options={["36", "39", "40", "75"]}
          answer={1}
          explanation="LCM(4, 6, 9) = 36. Smallest number with remainder 3 is 36 + 3 = 39."
        />
      </Section>

      <Section id="drill" title="Practice drill" eyebrow="Practice">
        <p>Ten random questions. Tap an answer, then read the working and the shortcut.</p>
        <HcfLcmDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            {
              title: "HCF and LCM from primes",
              body: "HCF: smallest power of each common prime. LCM: biggest power of every prime. Two numbers: HCF × LCM = a × b.",
            },
            {
              title: "Euclid's method",
              body: "a = q × b + r. Replace (a, b) by (b, r). Stop when the remainder is 0. The last divisor is the HCF.",
            },
            {
              title: "Which one to use",
              body: "Largest, greatest, cut into equal pieces: HCF. Smallest, least, meet again, together again: LCM.",
            },
            {
              title: "Remainder shortcuts",
              body: "Same remainder r: LCM + r. Same shortfall r: LCM − r. Greatest divisor with remainders r1, r2, r3: HCF of (N1 − r1, N2 − r2, N3 − r3).",
            },
            {
              title: "Fractions and tiles",
              body: "HCF of fractions = HCF of tops ÷ LCM of bottoms. LCM = LCM of tops ÷ HCF of bottoms. Tiles = (L ÷ HCF) × (B ÷ HCF).",
            },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Find the HCF and LCM of 84 and 120.",
            a: (
              <>
                84 = 2² × 3 × 7 and 120 = 2³ × 3 × 5. HCF = smallest powers of common primes = 2² × 3 = 12. LCM = biggest powers of
                all primes = 2³ × 3 × 5 × 7 = 840. Check: 12 × 840 = 10080 = 84 × 120.
              </>
            ),
          },
          {
            level: "Easy",
            q: "The HCF of two numbers is 6 and their LCM is 180. One number is 30. Find the other.",
            a: <>Product of the two numbers = HCF × LCM = 6 × 180 = 1080. Other number = 1080 ÷ 30 = 36.</>,
          },
          {
            level: "Medium",
            q: "Three bells ring every 18, 24 and 30 minutes. They ring together at 6:00 am. When do they next ring together?",
            a: (
              <>
                LCM of 18, 24, 30: 18 = 2 × 3², 24 = 2³ × 3, 30 = 2 × 3 × 5. LCM = 2³ × 3² × 5 = 360 minutes = 6 hours. Next time
                together: 6:00 am + 6 hours = 12:00 noon.
              </>
            ),
          },
          {
            level: "Medium",
            q: "A hall is 8 m 25 cm long and 6 m 75 cm wide. It is covered with the largest square tiles that fit exactly. Find the tile side and the number of tiles.",
            a: (
              <>
                In cm: 825 and 675. Euclid: 825 = 1 × 675 + 150. 675 = 4 × 150 + 75. 150 = 2 × 75 + 0. HCF = 75 cm. Tiles along the
                length = 825 ÷ 75 = 11. Along the width = 675 ÷ 75 = 9. Total = 11 × 9 = 99 tiles.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Find the greatest number that divides 1251, 9377 and 15628, leaving remainders 1, 2 and 3.",
            a: (
              <>
                Remove the remainders: 1251 − 1 = 1250, 9377 − 2 = 9375, 15628 − 3 = 15625. The number must divide all three exactly.
                1250 = 2 × 5⁴, 9375 = 3 × 5⁵, 15625 = 5⁶. HCF = 5⁴ = 625. Check: 1251 = 2 × 625 + 1, 9377 = 15 × 625 + 2, 15628 = 25
                × 625 + 3. Correct.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Find the HCF of 2/3, 8/9, 64/81 and 10/27.",
            a: (
              <>
                All fractions are in lowest terms. HCF of tops: HCF(2, 8, 64, 10) = 2. LCM of bottoms: LCM(3, 9, 81, 27) = 81. HCF =
                2/81. Check: (2/3) ÷ (2/81) = 27, (8/9) ÷ (2/81) = 36, (64/81) ÷ (2/81) = 32, (10/27) ÷ (2/81) = 15. All are whole
                numbers, and no bigger fraction does this.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
