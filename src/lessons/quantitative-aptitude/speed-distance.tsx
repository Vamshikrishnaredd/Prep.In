import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AverageSpeedFigure, BoatFigure, MeetingFigure, SpeedDrill, TrainsFigure } from "./widgets/speed-distance";

export default function Lesson() {
  return (
    <>
      <Lead>
        Every question in this chapter uses one small idea: distance = speed × time. The tricky part is deciding which
        distance and which speed to use. You will see trains, average speed, boats and meeting points, and each one has
        a simple method.
      </Lead>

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
        <AverageSpeedFigure />
        <Formula
          tex={String.raw`\text{Equal distances: } V_{avg} = \frac{2ab}{a+b}`}
          label="Same distance each way"
        />
        <QuickCheck
          question="A cyclist goes up a hill at 20 km/h and comes down the same road at 30 km/h. Average speed?"
          options={["25 km/h", "24 km/h", "26 km/h", "22 km/h"]}
          answer={1}
          explanation="Equal distances, so 2 × 20 × 30 ÷ 50 = 24 km/h. The tempting 25 is the simple mean, which is wrong here."
        />
      </Section>

      <Section id="boats" title="Boats and streams" eyebrow="Method">
        <p>
          The stream adds its speed going down and takes it away going up. Let the boat speed in still water be u and the
          stream speed v.
        </p>
        <BoatFigure />
        <Formula
          tex={String.raw`\text{down} = u+v,\quad \text{up} = u-v,\quad u = \frac{\text{down}+\text{up}}{2},\quad v = \frac{\text{down}-\text{up}}{2}`}
          label="Boats and streams"
        />
        <Callout kind="pitfall" title="Exam trap">
          Down and up speeds are speeds over the ground. If the question gives you them, find u and v with the formula
          above. If it gives u and v, add and subtract.
        </Callout>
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
