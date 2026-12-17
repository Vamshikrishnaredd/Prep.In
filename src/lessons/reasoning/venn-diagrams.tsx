import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ReadTheDiagram, RelationPictures, ThreeSetRegions, TwoSetSurvey, VennDrill } from "./widgets/venn-diagrams";

export default function Lesson() {
  return (
    <>
      <Lead>
        A Venn diagram draws each group as a circle. Two kinds of questions come in exams: pick the picture that fits three words, and count people
        in a survey. Both are easy once you know what each region means.
      </Lead>

      <Section id="pictures" title="Which picture fits the words?" eyebrow="Basics">
        <p>
          Take any two groups. There are only three ways they can relate: one is <strong>inside</strong> the other, they <strong>overlap</strong>, or they
          are <strong>apart</strong>. For three groups, test the pairs one by one.
        </p>
        <Callout kind="tip" title="Three questions">
          Is every member of one group also in the other? (inside) Can one thing be in both? (overlap) Can nothing be in both? (apart)
        </Callout>
        <RelationPictures />
        <Callout kind="pitfall" title="Trap: the small circle">
          Mothers and women: every mother is a woman, so Mothers goes <em>inside</em> Women. Doctors can be women or not, so Doctors overlaps. Always
          think of the largest group first.
        </Callout>
      </Section>

      <Section id="two-sets" title="Two sets and a survey" eyebrow="Counting">
        <p>
          In a survey, some people like both things. If you add A and B, those people are counted <strong>twice</strong>. So subtract them once.
        </p>
        <Formula tex={String.raw`n(A\cup B)=n(A)+n(B)-n(A\cap B)`} label="Two sets">
          People in at least one circle. Neither = total − n(A ∪ B).
        </Formula>
        <TwoSetSurvey />
        <Callout kind="intuition" title="Fill the middle first">
          Write the &quot;both&quot; number in the overlap first. Then only A = A − both and only B = B − both. Last, neither = total − everything drawn.
        </Callout>
        <QuickCheck
          question={<>In a class of 50, 30 like tea, 25 like coffee, and 10 like neither. How many like both?</>}
          options={["5", "10", "15", "20"]}
          answer={2}
          explanation="At least one = 50 − 10 = 40. Both = 30 + 25 − 40 = 15."
        />
      </Section>

      <Section id="three-sets" title="Three sets: seven regions" eyebrow="Core">
        <p>
          Three circles make <strong>seven</strong> regions (and one more space outside for &quot;none&quot;). Name them by who is in them: only A, only
          B, only C, three &quot;only two&quot; overlaps, and the centre.
        </p>
        <Formula tex={String.raw`n(A\cup B\cup C)=n(A)+n(B)+n(C)-n(A\cap B)-n(B\cap C)-n(A\cap C)+n(A\cap B\cap C)`} label="Three sets">
          Here n(A ∩ B) means everyone in A and B, <em>including</em> the centre.
        </Formula>
        <ThreeSetRegions />
        <Callout kind="pitfall" title="Words that change the answer">
          &quot;Exactly two&quot; leaves out the centre. &quot;At least two&quot; includes the centre. &quot;Only A&quot; means inside A and outside B and C.
          Read the word before you add.
        </Callout>
        <QuickCheck
          question={<>In a three-circle diagram, which regions make &quot;exactly one&quot;?</>}
          options={["Only A, only B, only C", "The three overlaps", "The centre", "Everything inside the circles"]}
          answer={0}
          explanation="Exactly one means inside one circle and outside the other two: the three 'only' regions."
        />
      </Section>

      <Section id="shapes" title="Reading diagrams with shapes" eyebrow="Exam style">
        <p>
          Many exams use a circle, a square and a triangle that overlap. Each shape is a group (for example teachers, women, singers). The numbers
          are the people in that exact region. A question is just a list of regions to add: &quot;inside this, outside that&quot;.
        </p>
        <ReadTheDiagram />
        <Callout kind="note" title="Method">
          Step 1: find the shape(s) the person must be <em>in</em>. Step 2: find the shapes they must be <em>out of</em>. Step 3: add the numbers in
          the regions that fit. The shape only gives the group; it is the overlap that carries the count.
        </Callout>
      </Section>

      <Section id="practice" title="Practice" eyebrow="Drill">
        <p>
          Mixed questions: pictures, two-set surveys, three-set counts and the A ∪ B formula. Try to beat the pace bar.
        </p>
        <VennDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Pick the picture", body: "Test each pair: inside, overlap or apart. Largest group becomes the big circle." },
            { title: "Two sets", body: <Tex>{String.raw`n(A\cup B)=n(A)+n(B)-n(A\cap B)`}</Tex> },
            { title: "Regions of two sets", body: "Only A = A − both. Only B = B − both. Neither = total − (A ∪ B)." },
            { title: "Three sets", body: "Exactly one = three 'only' regions. Exactly two = three overlaps without the centre. At least two = those + centre." },
            { title: "Shape diagrams", body: "List the shapes the person is in and the shapes they are out of, then add the matching regions." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Which diagram fits Doctors, Women, Mothers?",
            a: "Every mother is a woman, so Mothers is a small circle inside Women. A doctor may be a woman or a mother, or not, so Doctors is a circle that cuts across both. Answer: a big circle with a smaller one inside, and a third circle overlapping both.",
          },
          {
            level: "Easy",
            q: "In a class of 60, 35 like cricket, 28 like kabaddi and 12 like both. How many like neither?",
            a: "At least one = 35 + 28 − 12 = 51. Neither = 60 − 51 = 9. (Only cricket = 35 − 12 = 23.)",
          },
          {
            level: "Medium",
            q: "In a group of 70 students, 45 passed Maths, 38 passed English and 10 failed both. How many passed both?",
            a: "Passed at least one = 70 − 10 = 60. Both = 45 + 38 − 60 = 23.",
          },
          {
            level: "Medium",
            q: "In a town of 400 people, 220 read Eenadu, 180 read Sakshi and 120 read The Hindu. 70 read Eenadu and Sakshi, 50 read Eenadu and The Hindu, 40 read Sakshi and The Hindu, and 30 read all three. How many read none? How many read exactly two?",
            a: "At least one = 220 + 180 + 120 − 70 − 50 − 40 + 30 = 390. None = 400 − 390 = 10. Exactly two = (70 − 30) + (50 − 30) + (40 − 30) = 40 + 20 + 10 = 70, because each pair count includes the 30 in the centre.",
          },
          {
            level: "Medium",
            q: "A diagram has circle = teachers, square = women, triangle = singers. The regions hold: only teachers 12, only women 9, only singers 14, teachers and women only 7, teachers and singers only 5, women and singers only 6, all three 3. How many women are there in all, and how many women are not teachers?",
            a: "All women = 9 + 7 + 6 + 3 = 25. Women who are not teachers = only women + women and singers only = 9 + 6 = 15.",
          },
          {
            level: "Hard",
            q: "In a group of 100 people, 70 speak Telugu and 60 speak Hindi. What is the least and the most that can speak both?",
            a: "Least: 70 + 60 = 130 is more than 100, so at least 130 − 100 = 30 people are counted twice. Both ≥ 30. Most: the overlap cannot be bigger than the smaller group, so Both ≤ 60 (all Hindi speakers also speak Telugu). Answer: least 30, most 60.",
          },
        ]}
      />
    </>
  );
}
