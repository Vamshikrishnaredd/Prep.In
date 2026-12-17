import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { CodedRelations, FamilyTreeBuilder, RelationCalculator, RelationsDrill } from "./widgets/blood-relations";

export default function Lesson() {
  return (
    <>
      <Lead>
        Blood-relation questions look like riddles, but they are drawing problems. Read one statement, draw one small step, and the answer
        shows itself. The two ways to lose marks are holding the family in your head and guessing a gender that was never given.
      </Lead>

      <Section id="draw" title="Draw the family, one statement at a time" eyebrow="Basics">
        <p>
          Use the standard picture. A <b>square with +</b> is a man. A <b>circle with &minus;</b> is a woman. A <b>diamond with ?</b> is a person whose gender
          is not given yet. A single line joins brothers and sisters, a double line joins husband and wife, and a line going down joins a parent to a child.
        </p>
        <Callout kind="intuition" title="Two facts do most of the work">
          Brothers and sisters share the same parents. A word like <i>father, mother, brother, sister, son, daughter, husband, wife</i> tells you the gender of
          the first person in the sentence only.
        </Callout>
        <FamilyTreeBuilder />
        <p>
          Notice that the tree grew in the same order as the statements. You never needed to remember anything: the page held it for you. On exam
          day, your rough sheet does the same job.
        </p>
        <QuickCheck
          question="A × B means A is the sister of B. What do we know about B?"
          options={["B is a brother", "B is a sister", "B is a brother or a sister, we cannot say", "B is the father of A"]}
          answer={2}
          explanation="The word 'sister' fixes A as female. B is only a sibling of A. B can be a boy or a girl, so never write a gender for B."
        />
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
        <RelationCalculator />
        <p>Three rules shorten almost every long chain. Use them before you name anything.</p>
        <StepsList
          items={[
            { title: "A parent's husband or wife is the other parent", body: "Father's wife = mother. Mother's husband = father." },
            { title: "A brother's or sister's brother or sister is a brother or sister", body: "Sister's brother = brother. Brother's sister = sister." },
            { title: "A parent's son or daughter is your brother or sister", body: "Mother's son = brother. Father's daughter = sister." },
          ]}
        />
        <Callout kind="pitfall" title="The 'only' trap">
          &ldquo;My mother&rsquo;s only daughter&rdquo; is <b>you</b> if you are a woman, and your <b>sister</b> if you are a man. The word &ldquo;only&rdquo; makes the person
          unique, so check the speaker&rsquo;s gender before you simplify.
        </Callout>
        <QuickCheck
          question="What is your father's wife's brother?"
          options={["Paternal uncle", "Maternal uncle", "Brother-in-law", "Cousin"]}
          answer={1}
          explanation="Father's wife is your mother. Her brother is your mother's brother: your maternal uncle."
        />
      </Section>

      <Section id="coded" title="Coded relations" eyebrow="Intermediate">
        <p>
          Here the exam gives you a code, like &ldquo;A + B means A is the mother of B&rdquo;. A line such as P + Q &minus; R &times; S is a chain of three relations.
          Decode each sign into a sentence, draw it, then answer. The sign always relates the two letters on its sides, and the sentence is always
          &ldquo;left letter is the ___ of right letter&rdquo;.
        </p>
        <CodedRelations />
        <Callout kind="pitfall" title="The gender trap">
          Only the <b>left</b> letter of each sign gets a gender. The last letter in the chain often has no gender at all. If your answer needs that
          gender, the true answer is &ldquo;cannot be determined&rdquo;, or &ldquo;son or daughter&rdquo; in the exam&rsquo;s own words. Use the toggle in the figure to see this happen.
        </Callout>
      </Section>

      <Section id="traps" title="Photograph questions and exam traps" eyebrow="Exam practice">
        <p>
          &ldquo;Pointing to a photograph, he said&hellip;&rdquo; is the same chain method. The speaker is you. Write &ldquo;Me&rdquo; at the bottom of your sheet and build
          upward or downward from there. Before you answer, run the checklist: did I simplify with the three rules, did I check &ldquo;only&rdquo;, and did I
          guess a gender?
        </p>
        <RelationsDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Revise">
        <KeyIdeas
          items={[
            { title: "Draw, do not memorise", body: "Square + = male, circle − = female, single line = siblings, double line = married, line down = parent to child. One statement, one small drawing." },
            { title: "Gender comes from the word", body: "Father, brother, son, husband = male. Mother, sister, daughter, wife = female. Only the first person in 'A is the ___ of B' gets a gender." },
            { title: "Three shortcuts", body: "Father's wife = mother. Sibling's sibling = sibling. Parent's child = brother or sister. Check 'only' against the speaker's gender first." },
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
            q: "Pointing to a boy, Anita says, “His mother is the only daughter of my mother.” How is the boy related to Anita?",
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
