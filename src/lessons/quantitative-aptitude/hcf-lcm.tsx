import { Callout, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import {
  BellsFigure,
  EuclidTilingFigure,
  HcfLcmDrill,
  PrimeVennFigure,
  RemainderFigure,
  TilesFigure,
} from "./widgets/hcf-lcm";
import { LevelPractice } from "./practice/hcf-lcm";

function CutAndMeetPicture() {
  return (
    <svg viewBox="0 0 290 150" className="h-auto w-full max-w-sm" role="img" aria-label="Two ropes of 12 and 18 cut into equal pieces of 6, and two buses every 4 and every 6 minutes meeting again at 12">
      <text x="10" y="14" fontSize="11" fill="currentColor">HCF cuts: ropes 12 and 18, piece = 6</text>
      <rect x="10" y="22" width="48" height="16" fill="#2563eb" fillOpacity="0.35" stroke="#2563eb" />
      <rect x="58" y="22" width="48" height="16" fill="#2563eb" fillOpacity="0.35" stroke="#2563eb" />
      <rect x="10" y="44" width="48" height="16" fill="#ea580c" fillOpacity="0.35" stroke="#ea580c" />
      <rect x="58" y="44" width="48" height="16" fill="#ea580c" fillOpacity="0.35" stroke="#ea580c" />
      <rect x="106" y="44" width="48" height="16" fill="#ea580c" fillOpacity="0.35" stroke="#ea580c" />
      <text x="164" y="34" fontSize="10" fill="currentColor">12 = 2 pieces</text>
      <text x="164" y="56" fontSize="10" fill="currentColor">18 = 3 pieces</text>
      <text x="10" y="86" fontSize="11" fill="currentColor">LCM meets: buses every 4 and 6 min</text>
      <line x1="10" y1="124" x2="250" y2="124" stroke="currentColor" strokeOpacity="0.4" />
      <circle cx="10" cy="104" r="4" fill="#2563eb" />
      <circle cx="90" cy="104" r="4" fill="#2563eb" />
      <circle cx="170" cy="104" r="4" fill="#2563eb" />
      <circle cx="250" cy="104" r="4" fill="#2563eb" />
      <circle cx="10" cy="114" r="4" fill="#ea580c" />
      <circle cx="130" cy="114" r="4" fill="#ea580c" />
      <circle cx="250" cy="114" r="4" fill="#ea580c" />
      <text x="4" y="140" fontSize="10" fill="currentColor">0</text>
      <text x="124" y="140" fontSize="10" fill="currentColor">6</text>
      <text x="240" y="140" fontSize="10" fill="currentColor">12: meet</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        HCF is the biggest number that divides all the numbers. LCM is the smallest number that all of them divide. Two ideas, but
        they hide inside many exam questions: bells, tiles, boxes, remainders. Here you will see both, build them yourself, and learn
        which one a question wants.
      </Lead>

      <BigIdea
        hook="HCF cuts things into the biggest equal pieces. LCM waits until everyone lines up again."
        because="A piece that fits exactly cannot be longer than the smallest number, so HCF stays small. A meeting time must suit every number, including the biggest, so LCM stays big."
        mnemonic="HCF = Hack it down (never bigger than the smallest). LCM = Lines up later (never smaller than the biggest)."
      >
        <CutAndMeetPicture />
      </BigIdea>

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
        <QuickCheck
          kind="predict"
          question="For 4, 6 and 8, the HCF is 2 and the LCM is 24. Is HCF × LCM equal to the product 4 × 6 × 8?"
          options={["Yes, both are 192", "No, HCF × LCM is 48 but the product is 192", "No, HCF × LCM is 26 but the product is 192"]}
          answer={1}
          explanation="HCF × LCM = 2 × 24 = 48, and 4 × 6 × 8 = 192. The shortcut works only for two numbers. Switch the figure below to three numbers to see it fail."
        />
        <PrimeVennFigure />
        <Trap
          title="HCF × LCM = product of the numbers, always"
          wrong="4, 6, 8: HCF 2 × LCM 24 = 48. The product is 4 × 6 × 8 = 192. They do not match."
          right="Use it for two numbers only. 12 and 18: HCF 6 × LCM 36 = 216 = 12 × 18."
          why="With three numbers, a prime shared by only two of them is counted in the product but not in the HCF, so the match breaks."
        />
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
        <Trap
          title="Divide the time by the LCM and you have the count"
          wrong="Bells every 20 s and 30 s, together at the start. In 5 minutes: LCM = 60, 300 ÷ 60 = 5 times."
          right="Convert 5 minutes to 300 s. 300 ÷ 60 = 5, then add 1 for the start: 6 times."
          why="Check the units first (seconds against minutes). The start itself is also a time when they ring together."
        />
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
        <QuickCheck
          kind="predict"
          question="What is the smallest number that leaves remainder 3 when divided by 4, 6 and 9?"
          options={["36", "39", "40", "75"]}
          answer={1}
          explanation="LCM(4, 6, 9) = 36, which leaves remainder 0. Add the remainder: 36 + 3 = 39. The figure below shows why."
        />
        <RemainderFigure />
        <Callout kind="tip" title="Greatest number with remainders">
          Greatest number that divides 1251, 9377 and 15628 leaving remainders 1, 2, 3? Subtract each remainder, then take the HCF of
          1250, 9375, 15625. That is 625 (worked below).
        </Callout>
      </Section>

      <Section id="drill" title="Practice drill" eyebrow="Practice">
        <p>Ten random questions. Tap an answer, then read the working and the shortcut.</p>
        <HcfLcmDrill />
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
            { front: "How do you get HCF and LCM from prime factors?", back: "HCF: smallest power of each common prime. LCM: biggest power of every prime." },
            { front: "What is Euclid's method in one line?", back: "Divide the bigger by the smaller. The remainder becomes the new divisor. Repeat until the remainder is 0. The last divisor is the HCF." },
            { front: "What is the HCF and LCM of fractions?", back: "HCF = HCF of tops ÷ LCM of bottoms. LCM = LCM of tops ÷ HCF of bottoms. Fractions must be in lowest terms." },
            { front: "Why is the HCF never bigger than the smallest number?", back: "A piece that fits exactly into a number cannot be longer than that number. So it is at most the smallest one." },
            { front: "Why is the LCM never smaller than the biggest number?", back: "Every number must divide it, including the biggest. A multiple of the biggest number is at least as big as that number." },
            { front: "Is HCF × LCM = product of the numbers for three numbers?", back: "No. Only for two numbers. 4, 6, 8: HCF 2 × LCM 24 = 48, but 4 × 6 × 8 = 192." },
            { front: "Bells ring together every 60 s, starting together. How many times in 5 minutes?", back: "6 times. 300 ÷ 60 = 5, plus 1 for the start. Forgetting the start gives 5, the wrong answer." },
            { front: "HCF 6, LCM 180, one number 30. What is the other?", back: "Product = 6 × 180 = 1080. Other = 1080 ÷ 30 = 36." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/number-system", title: "Number system", why: "Prime factors and divisibility are the base of every HCF and LCM method." },
            { href: "/quantitative-aptitude/simplification", title: "Simplification", why: "Dividing top and bottom by their HCF reduces a fraction to lowest terms." },
            { href: "/quantitative-aptitude/time-work", title: "Time and work", why: "Take the LCM of the days as the total work to avoid fractions." },
            { href: "/quantitative-aptitude/speed-distance", title: "Speed and distance", why: "Two runners on a circular track meet again after an LCM of their lap times." },
          ]}
        />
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
