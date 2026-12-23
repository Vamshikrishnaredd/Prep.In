import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CodedRelations, FamilyTreeBuilder, RelationCalculator, RelationsDrill } from "./widgets/blood-relations";
import { LevelPractice } from "./practice/blood-relations";

function MiniTree() {
  return (
    <svg viewBox="0 0 240 176" className="h-auto w-full max-w-sm" role="img" aria-label="A three-generation family tree: grandparents joined by a double line, their son and daughter joined by a single line, and the son's child drawn as a diamond with a question mark because the gender is not given">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="48" y="10" width="24" height="24" />
        <circle cx="140" cy="22" r="12" />
        <line x1="72" y1="18" x2="128" y2="18" />
        <line x1="72" y1="26" x2="128" y2="26" />
        <line x1="100" y1="26" x2="100" y2="56" />
        <line x1="50" y1="56" x2="150" y2="56" />
        <line x1="50" y1="56" x2="50" y2="70" />
        <line x1="150" y1="56" x2="150" y2="70" />
        <rect x="38" y="70" width="24" height="24" />
        <circle cx="150" cy="82" r="12" />
        <line x1="50" y1="94" x2="50" y2="122" />
        <polygon points="50,122 70,142 50,162 30,142" />
      </g>
      <g fill="currentColor" fontSize="14" textAnchor="middle" fontWeight="700">
        <text x="60" y="27">+</text>
        <text x="140" y="27">&#8722;</text>
        <text x="50" y="87">+</text>
        <text x="150" y="87">&#8722;</text>
        <text x="50" y="147">?</text>
      </g>
      <g fill="currentColor" fontSize="11">
        <text x="168" y="26">Grandmother</text>
        <text x="4" y="52">Grandfather</text>
        <text x="168" y="86">Aunt</text>
        <text x="72" y="86">Father</text>
        <text x="80" y="146">Child: boy or girl?</text>
      </g>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Blood-relation questions look like riddles, but they are drawing problems. Read one statement, draw one small step, and the answer
        shows itself. The two ways to lose marks are holding the family in your head and guessing a gender that was never given.
      </Lead>

      <BigIdea
        hook="Draw one small step for every statement, and give a person a gender only when a word gives it."
        because="Brothers and sisters share parents, so the drawing shows every link at once. A word like 'mother' or 'brother' describes only the first person in the sentence, never the second."
        mnemonic="Left letter speaks, right letter waits: in 'A is the mother of B' only A gets a gender."
      >
        <MiniTree />
      </BigIdea>

      <Section id="draw" title="Draw the family, one statement at a time" eyebrow="Basics">
        <p>
          Use the standard picture. A <b>square with +</b> is a man. A <b>circle with &minus;</b> is a woman. A <b>diamond with ?</b> is a person whose gender
          is not given yet. A single line joins brothers and sisters, a double line joins husband and wife, and a line going down joins a parent to a child.
        </p>
        <Callout kind="intuition" title="Two facts do most of the work">
          Brothers and sisters share the same parents. A word like <i>father, mother, brother, sister, son, daughter, husband, wife</i> tells you the gender of
          the first person in the sentence only.
        </Callout>
        <QuickCheck
          kind="predict"
          question="A × B means A is the sister of B. What do we know about B?"
          options={["B is a brother", "B is a sister", "B is a brother or a sister, we cannot say", "B is the father of A"]}
          answer={2}
          explanation="The word 'sister' fixes A as female. B is only a sibling of A. B can be a boy or a girl, so never write a gender for B. The diamond in the figure below shows this."
        />
        <FamilyTreeBuilder />
        <p>
          Notice that the tree grew in the same order as the statements. You never needed to remember anything: the page held it for you. On exam
          day, your rough sheet does the same job.
        </p>
      </Section>

      <Section id="chains" title="Relation words and the chain method" eyebrow="Basics">
        <p>
          Many questions say &ldquo;my father&rsquo;s sister&rsquo;s son&rdquo;. Do not try to name it at once. Walk the chain from yourself, one word at a time,
          then name the person you land on. Learn these names first.
        </p>
        <CompareTable
          head={["Name", "Who it is", "Common Hindi word"]}
          rows={[
            ["Paternal uncle", "Father's brother", "Chacha / Tau"],
            ["Paternal aunt", "Father's sister", "Bua"],
            ["Maternal uncle", "Mother's brother", "Mama"],
            ["Maternal aunt", "Mother's sister", "Mausi"],
            ["Cousin", "Child of any uncle or aunt", "Chachera / Mamera / Phuphera"],
            ["Nephew / Niece", "Son / daughter of your brother or sister", "Bhatija / Bhanja"],
            ["Brother-in-law", "Wife's brother, sister's husband, husband's brother", "Saala / Jija / Devar"],
            ["Sister-in-law", "Brother's wife, wife's sister, husband's sister", "Bhabhi / Saali / Nanad"],
          ]}
          caption="Paternal means father's side. Maternal means mother's side."
        />
        <QuickCheck
          kind="predict"
          question="What is your father's wife's brother?"
          options={["Paternal uncle", "Maternal uncle", "Brother-in-law", "Cousin"]}
          answer={1}
          explanation="Father's wife is your mother. Her brother is your mother's brother: your maternal uncle. Try more chains in the calculator below."
        />
        <RelationCalculator />
        <p>Three rules shorten almost every long chain. Use them before you name anything.</p>
        <StepsList
          items={[
            { title: "A parent's husband or wife is the other parent", body: "Father's wife = mother. Mother's husband = father." },
            { title: "A brother's or sister's brother or sister is a brother or sister", body: "Sister's brother = brother. Brother's sister = sister." },
            { title: "A parent's other son or daughter is your brother or sister", body: "Mother's other son = brother. Father's other daughter = sister. (Without 'other', the person could be you.)" },
          ]}
        />
        <Trap
          title="'My mother's only daughter' is always my sister"
          wrong="Priya says: 'Pointing to her, this is my mother's only daughter.' We write: she is Priya's sister."
          right="Priya is a woman, and her mother has only one daughter, so that daughter is Priya herself. Only if the speaker is a man does the phrase mean his sister."
          why="The word 'only' makes the person unique, so check the speaker's gender before you simplify."
        />
      </Section>

      <Section id="coded" title="Coded relations" eyebrow="Intermediate">
        <p>
          Here the exam gives you a code, like &ldquo;A + B means A is the mother of B&rdquo;. A line such as P + Q &minus; R &times; S is a chain of three relations.
          Decode each sign into a sentence, draw it, then answer. The sign always relates the two letters on its sides, and the sentence is always
          &ldquo;left letter is the ___ of right letter&rdquo;.
        </p>
        <CodedRelations />
        <Trap
          title="The last letter in a coded chain has a gender too"
          wrong="Code: × brother, ÷ daughter, + father. In X × Y ÷ Z + W, X is Y's brother, Y is Z's daughter and Z is W's father. So W is X's brother."
          right="Only the left letter of each sign gets a gender. W was never described, so W is X's brother or sister: cannot be determined."
          why="If your answer needs the last letter's gender, say 'cannot be determined'."
        />
      </Section>

      <Section id="traps" title="Photograph questions and exam traps" eyebrow="Exam practice">
        <p>
          &ldquo;Pointing to a photograph, he said&hellip;&rdquo; is the same chain method. The speaker is you. Write &ldquo;Me&rdquo; at the bottom of your sheet and build
          upward or downward from there. Before you answer, run the checklist: did I simplify with the three rules, did I check &ldquo;only&rdquo;, and did I
          guess a gender?
        </p>
        <RelationsDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card and say the answer aloud first. If you hesitate, draw it.</p>
        <RecallCards
          cards={[
            { front: "What do the square, circle and diamond mean in a family drawing?", back: "Square + = man, circle − = woman, diamond ? = gender not given. Single line = siblings, double line = married, line down = parent to child." },
            { front: "What is your father's wife?", back: "Your mother. A parent's husband or wife is your other parent." },
            { front: "What is your mother's brother called?", back: "Your maternal uncle (mama). Maternal means mother's side, paternal means father's side." },
            { front: "A × B: A is the sister of B. B ÷ C: B is the father of C. What is A to C?", back: "A is a woman and the sister of C's father, so she is C's paternal aunt." },
            { front: "Why does only the first person in 'A is the mother of B' get a gender?", back: "The word 'mother' describes A. B is just her child, and can be a son or a daughter." },
            { front: "Why draw the family instead of holding it in your head?", back: "The page holds the family for you, so your mind stays free. One statement, one small drawing." },
            { front: "Is 'my mother's only daughter' always my sister?", back: "No. If I am a woman, it is me. If I am a man, it is my sister. Check the speaker's gender first." },
            { front: "In a coded chain, does the last letter have a gender?", back: "No, only the left letter of each sign gets one. If the answer needs the last letter's gender, say 'cannot be determined'." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/coding-decoding", title: "Coding-decoding", why: "A sign standing for a relation is a code you decode one step at a time." },
            { href: "/reasoning/direction-sense", title: "Direction sense", why: "Same habit: draw each statement as you read it, never hold it in your head." },
            { href: "/reasoning/logic-puzzles", title: "Logic puzzles", why: "Do not assume what the clues do not give, just like a missing gender." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "Draw, do not memorise", body: "Square + = male, circle − = female, single line = siblings, double line = married, line down = parent to child. One statement, one small drawing." },
            { title: "Gender comes from the word", body: "Father, brother, son, husband = male. Mother, sister, daughter, wife = female. Only the first person in 'A is the ___ of B' gets a gender." },
            { title: "Three shortcuts", body: "Father's wife = mother. Sibling's sibling = sibling. Parent's other child = brother or sister. Check 'only' against the speaker's gender first." },
            { title: "Names to know", body: "Paternal = father's side, maternal = mother's side. Parent's brother = uncle, parent's sister = aunt. Their children are cousins. Sibling's children are nephew and niece." },
            { title: "Coded relations", body: "'A sign B' means A is the ___ of B. Decode each sign on its own, join them on one tree, and say 'cannot be determined' when a needed gender is missing." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Pointing to a boy, Anita, a woman, says, “His mother is the only daughter of my mother.” How is the boy related to Anita?",
            a: "The only daughter of Anita's mother is Anita herself, because Anita is a woman. So the boy's mother is Anita, and the boy is her son. Answer: Son.",
          },
          {
            level: "Easy",
            q: "A is the brother of B. B is the sister of C. C is the father of D. How is A related to D?",
            a: "C is a father, so C is male. A and B are C's brother and sister, which means A is D's father's brother. Answer: Paternal uncle.",
          },
          {
            level: "Medium",
            q: "X is the father of Y. Y is the sister of Z. Z is the wife of W. How is X related to W?",
            a: "Y and Z are sisters, so X is the father of Z as well. Z is the wife of W. So X is the father of W's wife. Answer: Father-in-law.",
          },
          {
            level: "Medium",
            q: "A + B means A is the mother of B. A − B means A is the brother of B. A × B means A is the sister of B. A ÷ B means A is the father of B. In P − Q ÷ R × S, how is P related to S?",
            a: "P − Q: P is the brother of Q (P is male). Q ÷ R: Q is the father of R. R × S: R is the sister of S, so R and S have the same father Q. P is the brother of Q, so P is the brother of S's father. Answer: Paternal uncle.",
          },
          {
            level: "Hard",
            q: "Pointing to a woman, Anil says, “Her mother is the only sister of my father's wife.” How is the woman related to Anil?",
            a: "Anil's father's wife is Anil's mother. The only sister of Anil's mother is his maternal aunt. The woman's mother is that aunt, so the woman is the daughter of Anil's maternal aunt. Answer: Cousin.",
          },
          {
            level: "Hard",
            q: "A × B means A is the brother of B. A ÷ B means A is the daughter of B. A + B means A is the father of B. In X × Y ÷ Z + W, how is W related to X?",
            a: "X × Y: X is the brother of Y (X is male). Y ÷ Z: Y is the daughter of Z. Z + W: Z is the father of W. So X, Y and W are all children of Z. X is male and Y is female, but W's gender is never given. W is X's brother or sister, and we cannot say which. Answer: cannot be determined (brother or sister).",
          },
        ]}
      />
    </>
  );
}
