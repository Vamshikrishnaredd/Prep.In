import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { AlphabetStrip, CodingDrill, CrackTheCode, NumberCodes, SentenceCoding, ShiftLab } from "./widgets/coding-decoding";
import { LevelPractice } from "./practice/coding-decoding";

function CodePicture() {
  const top = ["C", "A", "T"];
  const bottom = ["E", "C", "V"];
  return (
    <svg viewBox="0 0 240 130" className="h-auto w-full max-w-sm" role="img" aria-label="CAT becomes ECV: every letter moves 2 forward">
      {top.map((l, i) => (
        <g key={l + i}>
          <rect x={30 + i * 70} y={10} width={40} height={32} rx={6} fill="none" stroke="currentColor" />
          <text x={50 + i * 70} y={32} textAnchor="middle" fontSize={18} fill="currentColor">{l}</text>
          <line x1={50 + i * 70} y1={42} x2={50 + i * 70} y2={78} stroke="currentColor" />
          <polygon points={`${45 + i * 70},74 ${55 + i * 70},74 ${50 + i * 70},82`} fill="currentColor" />
          <text x={58 + i * 70} y={64} fontSize={12} fill="currentColor">+2</text>
          <rect x={30 + i * 70} y={84} width={40} height={32} rx={6} fill="none" stroke="currentColor" />
          <text x={50 + i * 70} y={106} textAnchor="middle" fontSize={18} fill="currentColor">{bottom[i]}</text>
        </g>
      ))}
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        A code is a secret rule that changes a word into another word or a number. Your job in the exam is to find the
        rule from one example and use it on a new word. Every coding question in SSC, bank and Group exams is one of a
        few rule types, so learn to spot them fast.
      </Lead>

      <BigIdea
        hook="Every code is one hidden rule used on every letter: write the differences, name the rule, then apply it."
        because="The question setter uses the same move on each letter, or a simple pattern like +1, −1. So the differences between word and code always reveal it."
        mnemonic="EJOTY: E = 5, J = 10, O = 15, T = 20, Y = 25. Count from the nearest anchor."
      >
        <CodePicture />
      </BigIdea>

      <Section id="alphabet" title="Know the alphabet cold" eyebrow="Basics">
        <p>
          Every letter has a <b>position</b>: A = 1, B = 2 ... Z = 26. It also has a <b>reverse position</b> from the
          right: 27 − n. The letter with reverse position equal to your position is its <b>opposite</b>: A↔Z, B↔Y, C↔X.
          A letter and its opposite always add up to 27.
        </p>
        <Formula tex={String.raw`\text{reverse position} = 27 - n`} label="Opposite letter" />
        <p>
          To find positions fast, remember <b>EJOTY</b>: E = 5, J = 10, O = 15, T = 20, Y = 25. For any letter, go
          from the nearest anchor. Q? O is 15, so Q is 15 + 2 = 17.
        </p>
        <AlphabetStrip />
        <QuickCheck
          question="What is the opposite letter of K?"
          options={["O", "P", "Q", "L"]}
          answer={1}
          explanation="K is 11. 27 − 11 = 16, and the 16th letter is P. Check with EJOTY: O = 15, so P = 16."
        />
      </Section>

      <Section id="letter-codes" title="Letter codes: shifts, opposites, reversals" eyebrow="Method">
        <p>
          Put the word and its code one above the other. Write the <b>difference</b> for each letter. The pattern of
          differences tells you the rule.
        </p>
        <CompareTable
          head={["Differences you see", "Rule", "Example"]}
          rows={[
            ["Same number every time (+2, +2, +2)", "Shift +k or −k", "CAT → ECV"],
            ["+1, −1, +1, −1", "Alternating", "MANGO → NZOFP"],
            ["+1, +2, +3, +4", "Shift by position", "BAD → CCG"],
            ["Plain + code = 27 for every letter", "Opposite letter", "PEN → KVM"],
            ["Same letters, reversed order", "Reverse the word", "ROAD → DAOR"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="A code adds 3 to every letter. What is the code of XYZ?"
          options={["ABC", "BCD", "No code, we run out of letters", "YZA"]}
          answer={0}
          explanation="X (24) + 3 = 27, which wraps to 1 = A. Y becomes B and Z becomes C, so XYZ → ABC. After Z the alphabet starts again at A. Try it below."
        />
        <p>Use the lab below. Step through each letter and read the working. When you wrap past Z, subtract 26.</p>
        <ShiftLab />
        <Trap
          title="If the first letter moves +1, the whole word moves +1"
          wrong="MANGO → NZOFP. M to N is +1, so LEMON becomes MFNPO (every letter +1)."
          right="Check two or three letters. A to Z is −1, so the rule alternates +1, −1. LEMON becomes MDNNO."
          why="One letter can fit many rules. A second and third letter tell you which rule it is."
        />
        <Callout kind="tip" title="Check the first and last letter">
          Do not code the whole word for each option. Find the rule from two letters, then check one more letter. The
          wrong options usually differ in the last letters.
        </Callout>
        <p>Now try the other direction. See a word and its code, then name the rule.</p>
        <CrackTheCode />
      </Section>

      <Section id="number-codes" title="Number codes" eyebrow="Method">
        <p>
          Some codes turn a word into a number. The common rules are: write the positions, add them, multiply them, or
          add their squares. Always read the rule word: <b>sum</b> and <b>product</b> give very different answers.
        </p>
        <NumberCodes />
        <Trap
          title="Sum and product give the same code"
          wrong="Rule: product of positions. BAD: 2 + 1 + 4 = 7."
          right="Product means multiply. BAD: 2 × 1 × 4 = 8."
          why="Read the rule word first. Sum adds, product multiplies, and the answers differ."
        />
        <Callout kind="tip" title="Reverse sum shortcut">
          If the rule uses reverse positions (Z = 1), the sum is 27 × (number of letters) − normal sum. No need to find
          each reverse position.
        </Callout>
      </Section>

      <Section id="sentence-coding" title="Sentence coding" eyebrow="Advanced">
        <p>
          Here the codes are for whole words. The order of codes is mixed up on purpose. Method: find a word that is
          common to two sentences, find the code that is common to the same two lines. They match. Repeat with another
          pair.
        </p>
        <SentenceCoding />
        <Trap
          title="Two shared words let me match the shared code at once"
          wrong={'"tea is hot" = "pa ru so" and "tea is sweet" = "pa ru ti". Both share pa and ru, so tea = pa.'}
          right="Two shared words share two codes (pa and ru), and you cannot tell which is which. Use a third sentence to split them."
          why="Match only when exactly one word and one code are common."
        />
        <QuickCheck
          question={
            <>
              In a code, &quot;red rose&quot; is &quot;ka ta&quot; and &quot;rose bloom&quot; is &quot;ta zu&quot;. What is the code for &quot;rose&quot;?
            </>
          }
          options={["ka", "ta", "zu", "Cannot say"]}
          answer={1}
          explanation="Common word: rose. Common code: ta. So rose = ta."
        />
      </Section>

      <Section id="practice" title="Practice drill" eyebrow="Practice">
        <p>Ten questions with a timer. Each one is made on the spot, so you can run it again and again.</p>
        <CodingDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card in your head first. Then check the back.</p>
        <RecallCards
          cards={[
            { front: "Find the position of Q using EJOTY.", back: "O = 15, so Q = 15 + 2 = 17." },
            { front: "Reverse position of a letter at position n?", back: "27 − n. A letter and its opposite add up to 27." },
            { front: "Shortcut for a sum of reverse positions?", back: "27 × (number of letters) − normal sum of positions." },
            { front: "Why do opposite letters add up to 27?", back: "The opposite sits as far from the end as the letter is from the start. So its position is 27 − n, and n + (27 − n) = 27." },
            { front: "Why subtract 26 when a shift goes past Z?", back: "The alphabet is a circle of 26 letters. After Z comes A, so remove one full lap of 26." },
            { front: "First letter moved +1. Is the whole word +1?", back: "Not sure. The rule may alternate or grow. Check two or three letters before you code." },
            { front: "Two sentences share two words. Can I match codes at once?", back: "No. Two shared words have two shared codes, and you cannot tell which is which. Use a third sentence." },
            { front: "Opposite-letter code of PEN?", back: "P (16) → 27 − 16 = 11 = K. E (5) → 22 = V. N (14) → 13 = M. So KVM." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/number-letter-series", title: "Number and letter series", why: "Same habit: write the differences, then name the pattern." },
            { href: "/reasoning/analogies-classification", title: "Analogies and classification", why: "Find the link between a pair, then apply it to a new item." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Positions", body: "A = 1 ... Z = 26. EJOTY = 5, 10, 15, 20, 25. Reverse position = 27 − n." },
            { title: "Opposite letters", body: "A↔Z, B↔Y ... M↔N. A letter and its opposite add up to 27." },
            { title: "Find the rule", body: "Write the difference letter by letter: constant means shift, +1/−1 means alternating, 1-2-3 means by position." },
            { title: "Number codes", body: "Read whether it is sum, product or squares. Reverse sum = 27 × letters − normal sum." },
            { title: "Sentence codes", body: "Find the word common to two sentences and the code common to the same two lines. Then match them." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "If CAT is coded as ECV, how is DOG coded?",
            a: "C→E is +2, A→C is +2, T→V is +2. So every letter moves 2 forward. D→F, O→Q, G→I. The code is FQI.",
          },
          {
            level: "Easy",
            q: "If A = 1, B = 2 ... and the code of a word is the sum of its letter positions, what is the code of FACE?",
            a: "F = 6, A = 1, C = 3, E = 5. Sum = 6 + 1 + 3 + 5 = 15.",
          },
          {
            level: "Medium",
            q: "In a code, PEN is written as KVM. How is BAG written in that code?",
            a: "P is 16 and K is 11. 16 + 11 = 27. E is 5 and V is 22. 5 + 22 = 27. N is 14 and M is 13. 14 + 13 = 27. So each letter becomes its opposite. B (2) → Y (25). A (1) → Z (26). G (7) → T (20). The code is YZT.",
          },
          {
            level: "Medium",
            q: "In a code, MANGO is written as NZOFP. How is LEMON written?",
            a: "M→N is +1. A→Z is −1. N→O is +1. G→F is −1. O→P is +1. The rule is +1, −1, +1, −1 ... For LEMON: L +1 = M, E −1 = D, M +1 = N, O −1 = N, N +1 = O. The code is MDNNO.",
          },
          {
            level: "Hard",
            q: "In a code, ROAD is written as EBPS. How is BIRD written?",
            a: "Two steps. First reverse ROAD to get DAOR. Then add 1 to each letter: D→E, A→B, O→P, R→S. That gives EBPS, so the rule is: reverse, then +1. For BIRD: reverse gives DRIB. Add 1: D→E, R→S, I→J, B→C. The code is ESJC.",
          },
          {
            level: "Hard",
            q: "In a code, \"fresh milk daily\" is \"ta ne ru\", \"milk is fresh\" is \"ne ta bo\", and \"daily milk\" is \"ne ru\". What is the code for \"fresh\"?",
            a: "Lines 1 and 2 share the words fresh and milk, and the codes ta and ne. Lines 1 and 3 share milk and daily, and the codes ne and ru. The only word in all three lines is milk, and the only code in all three lines is ne. So milk = ne. Then fresh = ta (from lines 1 and 2). The code for fresh is ta.",
          },
        ]}
      />
    </>
  );
}
