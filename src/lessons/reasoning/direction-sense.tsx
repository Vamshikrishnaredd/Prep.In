import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DirectionDrill, PathBuilder, ShadowLab, TurnCompass } from "./widgets/direction-sense";
import { LevelPractice } from "./practice/direction-sense";

function WalkTriangle() {
  return (
    <svg viewBox="0 0 300 130" className="h-auto w-full max-w-sm" role="img" aria-label="A walk of 4 km north then 3 km east. The straight line back to the start is 5 km.">
      <line x1={40} y1={110} x2={40} y2={30} stroke="#6366f1" strokeWidth={3} strokeLinecap="round" />
      <line x1={40} y1={30} x2={100} y2={30} stroke="#6366f1" strokeWidth={3} strokeLinecap="round" />
      <line x1={40} y1={110} x2={100} y2={30} stroke="#16a34a" strokeWidth={2.5} strokeDasharray="6 5" />
      <circle cx={40} cy={110} r={5} fill="#18181b" />
      <circle cx={100} cy={30} r={5} fill="#16a34a" />
      <text x={22} y={74} fontSize={12} fill="#4338ca" fontWeight={600}>4</text>
      <text x={66} y={22} fontSize={12} fill="#4338ca" fontWeight={600}>3</text>
      <text x={76} y={80} fontSize={12} fill="#15803d" fontWeight={700}>5</text>
      <text x={30} y={126} fontSize={11} fill="#52525b">start</text>
      <text x={130} y={34} fontSize={13} fill="#18181b" fontWeight={600}>net north 4, net east 3</text>
      <text x={130} y={56} fontSize={13} fill="#3f3f46">distance = √(4² + 3²) = 5</text>
      <text x={130} y={78} fontSize={12} fill="#71717a">direction: north-east</text>
      <text x={280} y={112} fontSize={12} fill="#18181b" fontWeight={700} textAnchor="middle">N</text>
      <line x1={280} y1={124} x2={280} y2={116} stroke="#18181b" strokeWidth={2} />
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Direction sense questions give you a short walk: go 5 km north, turn right, go 12 km. They ask how far you are from the start and in which direction. The method never changes. Draw the path, mark north at the top, and use Pythagoras at the end.
      </Lead>

      <BigIdea
        hook={<>Never do it in your head. Draw it with north at the top, and the whole walk becomes just two numbers: net east and net north.</>}
        because={<>However many turns there are, every walk collapses into one east–west total and one north–south total. The distance from the start is the slanted side of that right triangle.</>}
        mnemonic={<><b>N</b>ever <b>E</b>at <b>S</b>oggy <b>W</b>affles: N, E, S, W going clockwise. A right turn moves you to the next word; a left turn moves you back one.</>}
      >
        <WalkTriangle />
      </BigIdea>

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
        <Trap
          title="right always means east"
          wrong={<>Raju faces south and turns right, so he now faces east.</>}
          right={<>Right is clockwise from the way <i>he</i> faces. Clockwise from south is west, so he faces west.</>}
          why={<>left and right belong to the walker, not to the page. Only someone facing north has east on the right.</>}
        />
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
        <QuickCheck
          kind="predict"
          question="Anil faces north. He walks 10 km, turns right, walks 6 km, turns right again, and walks 10 km. Where is he now?"
          options={["Back at the start", "6 km east of the start", "26 km from the start", "10 km south of the start"]}
          answer={1}
          explanation="North 10, east 6, south 10. The two 10 km walks cancel, but the 6 km east does not. Build this walk in the figure below and watch the dashed line."
        />
        <PathBuilder />
        <Trap
          title="two long walks in opposite directions bring you home"
          wrong={<>10 km north, right, 6 km, right, 10 km south: the 10s cancel, so Anil is back at the start.</>}
          right={<>Net north–south = 10 − 10 = 0, but net east–west = 6. He is 6 km east of the start.</>}
          why={<>only walks on the same line cancel. Keep two running totals, one for each axis, and never drop the sideways part.</>}
        />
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

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card before you flip it. Picture the compass in your head; that picture is what you are training.</p>
        <RecallCards
          cards={[
            { front: "Name the 8 directions clockwise, starting from north.", back: "N, NE, E, SE, S, SW, W, NW.\nNever Eat Soggy Waffles gives N, E, S, W." },
            { front: "Is a right turn clockwise or anticlockwise?", back: "Clockwise. A left turn is anticlockwise. Both are measured from the way the person faces, not from the page." },
            { front: "Facing south, you turn right. Which way do you face now?", back: "West. Clockwise from south is west." },
            { front: "What is the number trick for turns?", back: "N=0, NE=1, E=2, SE=3, S=4, SW=5, W=6, NW=7. Each 45° is 1 step. Right adds, left subtracts, wrap around at 8." },
            { front: "How do you find the shortest distance after a long walk?", back: "Keep two totals: net east–west (x) and net north–south (y). Distance = √(x² + y²)." },
            { front: "Which right-angle triples should you spot at once?", back: "3-4-5, 5-12-13, 8-15-17, 7-24-25, and multiples like 6-8-10 and 9-12-15." },
            { front: "Which way does a shadow fall in the morning? In the evening?", back: "Morning: west, because the sun is in the east. Evening: east. A shadow always falls away from the sun." },
            { front: "10 km north, turn right, 6 km, turn right, 10 km. Back at the start?", back: "No. The 10 km walks cancel, but the 6 km east stays. He is 6 km east of the start." },
          ]}
        />
        <Connections
          items={[
            { href: "/reasoning/seating-arrangement", title: "Seating arrangement", why: "Left and right again depend on which way each person faces." },
            { href: "/reasoning/blood-relations", title: "Blood relations", why: "Same habit: draw the diagram first, then read the answer off it." },
            { href: "/reasoning/clocks", title: "Clocks", why: "Clockwise turns and angles, 30° and 6° steps instead of 45°." },
          ]}
        />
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
