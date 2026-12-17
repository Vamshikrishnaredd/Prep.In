import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { DirectionDrill, PathBuilder, ShadowLab, TurnCompass } from "./widgets/direction-sense";

export default function Lesson() {
  return (
    <>
      <Lead>
        Direction sense questions give you a short walk: go 5 km north, turn right, go 12 km. They ask how far you are from the start and in which direction. The method never changes. Draw the path, mark north at the top, and use Pythagoras at the end.
      </Lead>

      <Section id="compass" title="The compass and turning" eyebrow="Basics">
        <p>
          There are four main directions: North, East, South, West. Between them are four more: North-east, South-east, South-west, North-west. Going round clockwise, they are N, NE, E, SE, S, SW, W, NW.
        </p>
        <p>
          A right turn goes clockwise (like a clock hand). A left turn goes anticlockwise. Facing north, a right turn of 90° makes you face east. A left turn of 90° makes you face west. Two turns of 90° in the same direction make a U-turn.
        </p>
        <Callout kind="tip" title="Number trick">
          Give each direction a number: N=0, NE=1, E=2, SE=3, S=4, SW=5, W=6, NW=7. Each 45° is one step. A right turn adds, a left turn subtracts. If the answer goes below 0 or above 7, add or subtract 8.
        </Callout>
        <TurnCompass />
        <QuickCheck
          question="A man faces south-west. He turns 135° anticlockwise. Which way does he face?"
          options={["North-west", "South-east", "East", "North"]}
          answer={2}
          explanation="South-west is 5. Anticlockwise means left, so subtract. 135° is 3 steps of 45°. So 5 − 3 = 2, and 2 is East."
        />
      </Section>

      <Section id="path" title="Walking a path and finding the distance" eyebrow="Method">
        <p>
          Step 1: draw a small sketch with north at the top. Step 2: for each walk, draw a line in the direction you face. Step 3: after each turn, change the direction you face. Step 4: join the start to the end with a straight line. That line is the shortest distance.
        </p>
        <p>
          When the path makes a right angle, the shortest distance comes from Pythagoras. If the path goes back and forth on the same line, subtract: forward is plus, backward is minus.
        </p>
        <Formula
          tex={String.raw`d=\sqrt{x^2+y^2}`}
          label="Shortest distance from the start"
          where={[
            ["x", "net distance east (or west)"],
            ["y", "net distance north (or south)"],
          ]}
        />
        <PathBuilder />
        <Callout kind="pitfall" title="The classic trap">
          Anil walks 10 km, turns right, walks 6 km, turns right, walks 10 km. Many students say he is back at the start. He is not. He is 6 km to the east of the start, because the two long walks cancel but the 6 km sideways does not.
        </Callout>
      </Section>

      <Section id="triples" title="Shortcuts: triples and direction names" eyebrow="Shortcuts">
        <p>
          Exam numbers are chosen to make Pythagoras easy. Learn these triples and their multiples: 3-4-5, 5-12-13, 8-15-17, 7-24-25, 6-8-10, 9-12-15, 20-21-29. When you see two legs, check for a triple before you square anything.
        </p>
        <p>
          Naming the direction: if the person ended east and north of the start, the answer is north-east. If west and south, south-west. The word for the up-down axis comes first, so say north-east, not east-north, unless the question asks for a side.
        </p>
        <QuickCheck
          question="Kavya walks 24 km west, then 7 km south. How far is she from the start?"
          options={["17 km", "25 km", "31 km", "24 km"]}
          answer={1}
          explanation="The legs 7 and 24 make a right angle, and 7-24-25 is a triple. So the distance is 25 km."
        />
      </Section>

      <Section id="shadows" title="Shadow questions" eyebrow="Traps">
        <p>
          The sun rises in the east and sets in the west. A shadow always falls away from the sun. So in the morning the shadow falls to the west. In the evening it falls to the east. At noon the sun is high and the shadow is very short.
        </p>
        <p>
          Then use left and right. If the shadow falls on a person&apos;s right, the person faces 90° anticlockwise from the shadow. Example: morning, shadow towards the west, on the right. Facing south, the right hand points west. So the person faces south.
        </p>
        <ShadowLab />
        <Callout kind="tip" title="Quick test">
          Stretch your right arm towards the shadow. The way you are facing is the answer. This checks your logic in two seconds.
        </Callout>
      </Section>

      <Section id="drill" title="Practice drill" eyebrow="Practice">
        <p>Ten fresh questions each round. Aim for 40 seconds each. Sketch the path first, then check with the solution.</p>
        <DirectionDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Right is clockwise, left is anticlockwise", body: "N=0, NE=1, E=2, SE=3, S=4, SW=5, W=6, NW=7. Right adds, left subtracts, wrap at 8. Each 45° is 1 step." },
            { title: "Draw it, north at the top", body: "One line per walk, change direction at each turn, then join the start and the end." },
            { title: "Distance = √(x² + y²)", body: "Net east-west and net north-south. Subtract walks on the same line. Look for triples 3-4-5, 5-12-13, 8-15-17, 7-24-25." },
            { title: "Two same-side turns = U-turn", body: "Walk 10, turn right, walk 6, turn right, walk 10: the answer is 6 km east, not 0." },
            { title: "Shadows", body: "Morning shadow falls west. Evening shadow falls east. Right arm towards the shadow shows the way the person faces." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Ravi walks 5 km north, turns right and walks 12 km. How far is he from the start, and in which direction?",
            a: "North 5 km, then right turn means east 12 km. The legs are at 90°, so d = √(5² + 12²) = √169 = 13 km (a 5-12-13 triple). He ended east and north of the start, so he is 13 km to the north-east.",
          },
          {
            level: "Easy",
            q: "Anil walks 10 km north, turns right and walks 6 km, turns right again and walks 10 km. How far is he from the start?",
            a: "After the first turn he faces east and walks 6 km. After the second right turn he faces south and walks 10 km. The 10 km north and 10 km south cancel. The net movement is 6 km east. He is 6 km from the start, to the east.",
          },
          {
            level: "Medium",
            q: "A man faces north-west. He turns 90° clockwise, then 135° anticlockwise. Which direction does he face?",
            a: "North-west is 7. Clockwise 90° adds 2: 7 + 2 = 9, and 9 − 8 = 1 (north-east). Anticlockwise 135° subtracts 3: 1 − 3 = −2, and −2 + 8 = 6. Number 6 is West. Answer: West.",
          },
          {
            level: "Medium",
            q: "One morning, Suresh stands with the shadow of a pole falling on his right. Which direction is he facing?",
            a: "In the morning the sun is in the east, so the shadow falls to the west. The shadow is on his right, so his right hand points west. If the right hand points west, he faces south. Answer: South.",
          },
          {
            level: "Medium",
            q: "Kavya walks 7 km south, then turns west and walks 24 km. How far is she from home, and in which direction is home from her?",
            a: "She is 7 km south and 24 km west of home. d = √(7² + 24²) = √625 = 25 km (a 7-24-25 triple). She is south-west of home, so home is to her north-east. Answer: 25 km, and home is north-east of her.",
          },
          {
            level: "Hard",
            q: "A person facing east walks 20 km, turns left and walks 12 km, then turns left again and walks 4 km. How far is he from the start, and in which direction?",
            a: "Facing east, he walks 20 km: position (20, 0). A left turn from east points north: he walks 12 km to (20, 12). A left turn from north points west: he walks 4 km to (16, 12). Net east 16 km, net north 12 km. d = √(16² + 12²) = √400 = 20 km (4-3-5 times 4). He is 20 km to the north-east of the start.",
          },
        ]}
      />
    </>
  );
}
