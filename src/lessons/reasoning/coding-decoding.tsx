import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { AlphabetStrip, CodingDrill, CrackTheCode, NumberCodes, SentenceCoding, ShiftLab } from "./widgets/coding-decoding";

export default function Lesson() {
  return (
    <>
      <Lead>
        A code is a secret rule that changes a word into another word or a number. Your job in the exam is to find the
        rule from one example and use it on a new word. Every coding question in SSC, bank and Group exams is one of a
        few rule types, so learn to spot them fast.
      </Lead>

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
        <p>Use the lab below. Step through each letter and read the working. When you wrap past Z, subtract 26.</p>
        <ShiftLab />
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
        <Callout kind="pitfall" title="Two common words">
          If two sentences share two words, they also share two codes, and you cannot tell which is which yet. Use a
          third sentence to split them.
        </Callout>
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
