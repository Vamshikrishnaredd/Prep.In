import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AverageSpeedFigure, BoatFigure, MeetingFigure, SpeedDrill, TrainsFigure } from "./widgets/speed-distance";
import { LevelPractice } from "./practice/speed-distance";

function PlatformCrossing() {
  return (
    <svg viewBox="0 0 260 120" className="h-auto w-full max-w-sm" role="img" aria-label="A train of length L behind a platform of length P: to cross it, the train travels L plus P">
      <line x1="10" y1="70" x2="250" y2="70" stroke="currentColor" strokeWidth="2" opacity="0.4" />
      <rect x="130" y="50" width="110" height="20" rx="2" fill="currentColor" opacity="0.15" stroke="currentColor" />
      <rect x="20" y="40" width="90" height="30" rx="4" fill="currentColor" opacity="0.3" stroke="currentColor" />
      <text x="65" y="60" textAnchor="middle" fontSize="12" fill="currentColor">train L</text>
      <text x="185" y="64" textAnchor="middle" fontSize="12" fill="currentColor">platform P</text>
      <line x1="20" y1="92" x2="240" y2="92" stroke="currentColor" strokeWidth="2" />
      <polyline points="232,87 240,92 232,97" fill="none" stroke="currentColor" strokeWidth="2" />
      <text x="130" y="112" textAnchor="middle" fontSize="12" fill="currentColor">front to start, back to end: L + P</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Every question in this chapter uses one small idea: distance = speed × time. The tricky part is deciding which
        distance and which speed to use. You will see trains, average speed, boats and meeting points, and each one has
        a simple method.
      </Lead>

      <BigIdea
        hook={<>Every problem is one road: find the distance that must be covered, then divide by the speed that covers it.</>}
        because={<>Speed is the distance covered in one hour (or one second), so speed × time rebuilds the distance. Most mistakes come from using the wrong road: a train must cover its own length too, and an average speed must use total distance over total time.</>}
        mnemonic={<><b>36 km/h = 10 m/s.</b> Every other speed is a multiple of that pair: 72 km/h = 20 m/s, 108 km/h = 30 m/s.</>}
      >
        <PlatformCrossing />
      </BigIdea>

      <Section id="basics" title="Speed, distance, time and units" eyebrow="Basics">
        <Formula
          tex={String.raw`D = S \times T \qquad S = \frac{D}{T} \qquad T = \frac{D}{S}`}
          label="The one formula"
          where={[["D", "distance"], ["S", "speed"], ["T", "time"]]}
        />
        <p>
          Keep the units in the same family. If distance is in metres and time is in seconds, speed must be in m/s. To
          change km/h into m/s, multiply by <Tex>{String.raw`\frac{5}{18}`}</Tex>. To go back, multiply by{" "}
          <Tex>{String.raw`\frac{18}{5}`}</Tex>.
        </p>
        <CompareTable
          caption="Numbers you will meet again and again"
          head={["km/h", "m/s"]}
          rows={[["36", "10"], ["54", "15"], ["72", "20"], ["90", "25"], ["108", "30"]]}
        />
        <Callout kind="tip" title="Quick memory trick">
          36 km/h is exactly 10 m/s. Every other speed is a multiple of that. 72 is 2 × 36, so it is 20 m/s.
        </Callout>
      </Section>

      <Section id="trains" title="Trains: what distance must the train cover?" eyebrow="Method">
        <p>
          A train has length, so &quot;crossing&quot; means the whole train must pass. Ask: which two points must meet at the
          start, and which two at the end? The distance between those two moments is what you divide by the speed.
        </p>
        <TrainsFigure />
        <Callout kind="intuition" title="Add or subtract?">
          Opposite directions: the trains rush at each other, so speeds add. Same direction: the fast one closes the gap
          only by the difference, so speeds subtract. In both cases the distance is L1 + L2.
        </Callout>
        <QuickCheck
          question="A train of 150 m runs at 54 km/h. How long does it take to cross a pole?"
          options={["5 s", "10 s", "15 s", "27 s"]}
          answer={1}
          explanation="54 km/h = 15 m/s. Pole means only the train length: 150 ÷ 15 = 10 s."
        />
      </Section>

      <Section id="average" title="Average speed" eyebrow="Trap">
        <p>
          Average speed is total distance divided by total time. It is NOT the mean of the two speeds, unless the two legs
          last the same time.
        </p>
        <QuickCheck
          kind="predict"
          question="A cyclist goes up a hill at 20 km/h and comes down the same road at 30 km/h. Average speed?"
          options={["25 km/h", "24 km/h", "26 km/h", "22 km/h"]}
          answer={1}
          explanation="Equal distances, so 2 × 20 × 30 ÷ 50 = 24 km/h. The tempting 25 is the simple mean, which is wrong here: the slow climb takes more time. Move the sliders in the figure below to see it."
        />
        <AverageSpeedFigure />
        <Formula
          tex={String.raw`\text{Equal distances: } V_{avg} = \frac{2ab}{a+b}`}
          label="Same distance each way"
        />
        <Trap
          title="the average of 40 km/h and 60 km/h is 50 km/h"
          wrong={<>Go at 40 km/h, come back at 60 km/h: (40 + 60) ÷ 2 = 50 km/h.</>}
          right={<>Take 120 km each way: 120 ÷ 40 = 3 h and 120 ÷ 60 = 2 h. Total 240 km in 5 h = 48 km/h.</>}
          why={<>you spend more time at the slow speed, so the slow speed counts for more. The true average is always below the simple mean when distances are equal.</>}
        />
      </Section>

      <Section id="boats" title="Boats and streams" eyebrow="Method">
        <p>
          The stream adds its speed going down and takes it away going up. Let the boat speed in still water be u and the
          stream speed v.
        </p>
        <QuickCheck
          kind="predict"
          question="A boat does 10 km/h in still water. It goes 12 km down a river flowing at 2 km/h and comes back. Compared with the same trip on a lake, the round trip takes:"
          options={["The same time", "Less time", "More time"]}
          answer={2}
          explanation="Downstream: 12 ÷ 12 = 1 h. Upstream: 12 ÷ 8 = 1.5 h. Total 2.5 h. On the lake: 24 ÷ 10 = 2.4 h. The stream helps for a short time and hurts for a longer time, so you lose. Try the boat figure below."
        />
        <BoatFigure />
        <Formula
          tex={String.raw`\text{down} = u+v,\quad \text{up} = u-v,\quad u = \frac{\text{down}+\text{up}}{2},\quad v = \frac{\text{down}-\text{up}}{2}`}
          label="Boats and streams"
        />
        <Trap
          title="if down and up speeds are given, the boat's speed is the bigger one"
          wrong={<>Down 15 km/h, up 10 km/h, so the boat does 15 km/h.</>}
          right={<>Both numbers include the stream. Boat u = (15 + 10) ÷ 2 = 12.5 km/h and stream v = (15 − 10) ÷ 2 = 2.5 km/h.</>}
          why={<>down = u + v and up = u − v are speeds over the ground. The boat sits exactly halfway between them. If the question gives u and v instead, add and subtract.</>}
        />
      </Section>

      <Section id="meeting" title="Meeting and chasing" eyebrow="Advanced">
        <p>
          Draw time on the horizontal axis and distance on the vertical axis. Each person is a straight line and the
          steeper line is the faster one. Where lines cross, the two people meet.
        </p>
        <MeetingFigure />
        <Callout kind="tip" title="Method for late starts">
          First find how far the early person has gone. That is the gap now. Then divide the gap by the closing speed: the
          sum of speeds if they come towards each other, the difference if one chases the other.
        </Callout>
      </Section>

      <Section id="practice" title="Practice" eyebrow="Drill">
        <p>Ten fresh questions, each with a clock. Use the methods above, then read the solution.</p>
        <SpeedDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Close your eyes for each card and answer before you flip. Getting it wrong now is fine: it is how memory gets stronger.</p>
        <RecallCards
          cards={[
            { front: "Convert 72 km/h to m/s.", back: "× 5/18 gives 20 m/s. Anchor: 36 km/h = 10 m/s, so 72 is double: 20 m/s." },
            { front: "A train of length L crosses a pole, then a platform of length P. What distance each time?", back: "Pole: L. Platform: L + P. Divide by the train's speed." },
            { front: "Two trains of lengths L1 and L2 cross each other. How long?", back: "(L1 + L2) ÷ relative speed. Opposite ways: add the speeds. Same way: subtract them." },
            { front: "Why is the average speed over equal distances not the simple mean?", back: "The slow part takes more time, so it counts for more. 40 and 60 km/h give 48, not 50." },
            { front: "Why is the boat's speed (down + up) ÷ 2?", back: "Down = u + v, up = u − v. Add them and the stream cancels: 2u. So u = (down + up) ÷ 2." },
            { front: "Is the average of 20 and 30 km/h (equal distances) 25 km/h?", back: "No. Take 60 km each way: 3 h + 2 h = 5 h for 120 km, so 24 km/h." },
            { front: "Down 15 km/h, up 10 km/h. Is the boat's own speed 15 km/h?", back: "No. Both include the stream. u = (15 + 10) ÷ 2 = 12.5 km/h, v = (15 − 10) ÷ 2 = 2.5 km/h." },
            { front: "Bus at 40 km/h leaves at 6 am. Car at 60 km/h leaves the same place at 8 am. When does the car catch up?", back: "Bus head start 80 km. Closing speed 60 − 40 = 20 km/h. 80 ÷ 20 = 4 h after 8 am, so 12 noon, 240 km out." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/ratio-proportion", title: "Ratio & proportion", why: "For the same distance, speeds and times are in inverse ratio: double the speed, half the time." },
            { href: "/quantitative-aptitude/time-work", title: "Time & work", why: "Same shape: rate × time = work, just as speed × time = distance." },
            { href: "/quantitative-aptitude/averages", title: "Averages", why: "Average speed is a weighted average: each speed counts in proportion to the time spent at it." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Units", body: "km/h to m/s: × 5/18. m/s to km/h: × 18/5. Keep the units the same family." },
            { title: "Trains", body: "Pole: L. Platform: L + P. Two trains: L1 + L2. Opposite way: add speeds. Same way: subtract speeds." },
            { title: "Average speed", body: "Total distance ÷ total time. Equal distances: 2ab/(a+b). Equal times: (a+b)/2." },
            { title: "Boats", body: "Down = u + v. Up = u − v. u = (down + up)/2. v = (down − up)/2." },
            { title: "Meeting", body: "Towards: time = gap ÷ (a+b). Chase: time = gap ÷ (b−a). Remove the head start from the gap first." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A train 150 m long runs at 54 km/h. How long does it take to pass a telegraph pole?",
            a: "54 km/h = 54 × 5/18 = 15 m/s. Distance = 150 m. Time = 150 ÷ 15 = 10 seconds.",
          },
          {
            level: "Easy",
            q: "A man goes to his office at 40 km/h and comes back by the same road at 60 km/h. What is his average speed?",
            a: "Equal distances, so average = 2ab/(a+b) = 2 × 40 × 60 ÷ 100 = 48 km/h.",
          },
          {
            level: "Medium",
            q: "A train 200 m long crosses a platform 300 m long in 25 seconds. Find the speed of the train in km/h.",
            a: "Distance = 200 + 300 = 500 m. Speed = 500 ÷ 25 = 20 m/s. In km/h: 20 × 18/5 = 72 km/h.",
          },
          {
            level: "Medium",
            q: "Two trains 120 m and 180 m long run on parallel tracks in opposite directions at 60 km/h and 90 km/h. In how many seconds do they cross?",
            a: "Relative speed = 60 + 90 = 150 km/h = 150 × 5/18 = 125/3 m/s. Distance = 120 + 180 = 300 m. Time = 300 × 3/125 = 7.2 seconds.",
          },
          {
            level: "Hard",
            q: "A boat goes 30 km downstream in 2 hours and returns the 30 km upstream in 3 hours. Find the speed of the boat in still water and the speed of the stream.",
            a: "Downstream speed = 30 ÷ 2 = 15 km/h. Upstream speed = 30 ÷ 3 = 10 km/h. Boat u = (15 + 10) ÷ 2 = 12.5 km/h. Stream v = (15 − 10) ÷ 2 = 2.5 km/h.",
          },
          {
            level: "Hard",
            q: "A bus leaves a town at 6 am at 40 km/h. A car leaves the same town at 8 am at 60 km/h on the same road. When and how far from the town does the car catch the bus?",
            a: "Head start of the bus = 40 × 2 = 80 km. The car gains 60 − 40 = 20 km every hour. Time to catch = 80 ÷ 20 = 4 hours after 8 am, i.e. at 12 noon. Distance from the town = 60 × 4 = 240 km. Check with the bus: 40 × 6 = 240 km.",
          },
        ]}
      />
    </>
  );
}
