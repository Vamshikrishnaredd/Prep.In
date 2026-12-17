import { Callout, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { ClockDrill, ClockExplorer, FastSlowClock, MeetingExplorer, MirrorClock } from "./widgets/clocks";

export default function Lesson() {
  return (
    <>
      <Lead>
        A clock question is a speed question in disguise. Two hands move round the same circle at two fixed speeds. Learn the two speeds
        and you can find any angle, any meeting time and any faulty clock.
      </Lead>

      <Section id="two-speeds" title="Two hands, two speeds" eyebrow="Basics">
        <p>
          The full circle is 360°. The minute hand makes one full turn in 60 minutes, so it moves <Tex>{String.raw`360 \div 60 = 6^\circ`}</Tex> every minute.
          The hour hand makes one full turn in 12 hours = 720 minutes, so it moves <Tex>{String.raw`360 \div 720 = 0.5^\circ`}</Tex> every minute.
        </p>
        <p>
          So the minute hand is faster by <Tex>{String.raw`6 - 0.5 = 5.5^\circ`}</Tex> every minute. This number, 5.5, is the key to every question in this lesson.
        </p>
        <Formula
          tex={String.raw`\theta = \left|\,30H - 5.5M\,\right|`}
          label="Angle between the hands at H hours M minutes"
          where={[
            ["H", "the hour (use 12 for 12 o'clock)"],
            ["M", "the minutes"],
            ["30H + 0.5M", "angle of the hour hand from 12"],
            ["6M", "angle of the minute hand from 12"],
          ]}
        >
          If the answer is more than 180°, subtract it from 360°. The big angle on the other side is 360° − θ.
        </Formula>
        <ClockExplorer />
        <Callout kind="tip" title="Why the hour hand moves">
          At 3:40 the hour hand is not on the 3. It has moved 40 × 0.5 = 20° past it. Forgetting this is the most common mistake.
        </Callout>
        <QuickCheck
          question="What is the angle between the hands at 9:30?"
          options={["90°", "105°", "120°", "75°"]}
          answer={1}
          explanation="|30 × 9 − 5.5 × 30| = |270 − 165| = 105°. The hour hand is halfway between 9 and 10, so it is 15° short of the 10 side, not on the 9."
        />
      </Section>

      <Section id="meetings" title="When do the hands meet?" eyebrow="Method">
        <p>
          The minute hand gains 5.5° every minute. To meet the hour hand again it must gain a full 360°. That takes{" "}
          <Tex>{String.raw`360 \div 5.5 = \tfrac{720}{11} = 65\tfrac{5}{11}`}</Tex> minutes. So in 12 hours the hands overlap 11 times, not 12. The 11th overlap is at 12:00 itself.
        </p>
        <p>Use one equation for all three questions. Let the minute hand be d degrees ahead of the hour hand:</p>
        <Formula tex={String.raw`5.5\,M = 30H + d \;\Rightarrow\; M = \frac{60H + 2d}{11}`} label="Minutes past H">
          Overlap: d = 0. Opposite: d = 180 (or −180). Right angle: d = 90 or 270 (or −90 or −270). Keep only answers with 0 ≤ M &lt; 60.
        </Formula>
        <MeetingExplorer />
        <CompareRows />
        <Callout kind="pitfall" title="Exam traps">
          Between 11 and 12 the hands never overlap (they meet at 12:00). Between 5 and 6 they are never opposite (they are opposite at 6:00). Do not give the
          same answer for the next hour.
        </Callout>
        <QuickCheck
          question="At what time between 2 and 3 do the hands overlap?"
          options={["2:10 10/11", "2:10", "2:11 1/11", "2:12"]}
          answer={0}
          explanation="M = 60 × 2 ÷ 11 = 120/11 = 10 10/11 minutes past 2."
        />
      </Section>

      <Section id="fast-slow" title="Fast and slow clocks" eyebrow="Method">
        <p>
          A clock that gains 4 minutes every hour shows 64 minutes when 60 true minutes pass. So shown time and true time are in the ratio (60 + 4) : 60. Use this ratio
          to move between the two.
        </p>
        <p>
          It will show the correct time again when it has gained or lost a full 12 hours = 720 minutes. If it gains k minutes every hour, that takes{" "}
          <Tex>{String.raw`720 \div k`}</Tex> hours.
        </p>
        <FastSlowClock />
        <Callout kind="tip" title="Going backwards">
          If the clock shows a time and you need the true time, divide, do not subtract. True time passed = shown time passed × 60 ÷ (60 + k).
        </Callout>
      </Section>

      <Section id="mirror" title="Mirror image" eyebrow="Shortcut">
        <p>
          In a mirror, left and right swap, so 3 becomes 9 and 4 becomes 8. The real time and the mirror time always add up to 12:00. So:
        </p>
        <Formula tex={String.raw`\text{mirror time} = 11{:}60 - \text{real time}`} label="Mirror image" />
        <MirrorClock />
        <Callout kind="note" title="Special case">
          The mirror image of 12:00 is 12:00, and of 6:00 is 6:00. For 1:00 to 11:00 hours, borrow: 11:60 − 4:35 = 7:25.
        </Callout>
      </Section>

      <Section id="practice" title="Practice: beat the clock" eyebrow="Drill">
        <ClockDrill />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Speeds", body: "Minute hand 6° a minute. Hour hand 0.5° a minute. Minute hand gains 5.5° a minute." },
            { title: "Angle", body: "θ = |30H − 5.5M|. If above 180°, take 360° − θ." },
            { title: "Meetings", body: "M = (60H + 2d) ÷ 11. d = 0 overlap, ±180 opposite, 90 or 270 (and minus) right angle. Keep 0 ≤ M < 60." },
            { title: "Counts in 12 hours", body: "Overlap 11, opposite 11, right angle 22. In a day: 22, 22, 44. Gap between overlaps: 65 5/11 minutes." },
            { title: "Faulty clock", body: "Right again after 720 ÷ k hours (k = minutes gained or lost per hour). Mirror image = 11:60 − time." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "Find the angle between the hands at 3:40.",
            a: "θ = |30 × 3 − 5.5 × 40| = |90 − 220| = 130°. It is under 180°, so the answer is 130°.",
          },
          {
            level: "Easy",
            q: "How many times do the hands of a clock overlap, point opposite ways, and form a right angle in one full day?",
            a: "In 12 hours: 11 overlaps, 11 opposites, 22 right angles. In 24 hours double them: 22, 22 and 44.",
          },
          {
            level: "Medium",
            q: "At what time between 4 and 5 do the hands overlap?",
            a: "M = 60 × 4 ÷ 11 = 240/11 = 21 9/11. The time is 21 9/11 minutes past 4, that is 4:21 9/11.",
          },
          {
            level: "Medium",
            q: "At what times between 5 and 6 are the hands at right angles?",
            a: "5.5M = 30 × 5 ± 90 gives M = (300 − 180) ÷ 11 and (300 + 180) ÷ 11. So M = 120/11 = 10 10/11 and M = 480/11 = 43 7/11. The times are 5:10 10/11 and 5:43 7/11.",
          },
          {
            level: "Medium",
            q: "What is the mirror image of 4:35?",
            a: "11:60 − 4:35 = 7:25. Check: 4:35 + 7:25 = 12:00.",
          },
          {
            level: "Hard",
            q: "A clock is set right at 8 AM. It gains 10 minutes in 24 hours. What is the true time when the clock shows 8 PM the same day?",
            a: "In 24 true hours = 1440 minutes the clock shows 1450 minutes. The clock shows 12 hours = 720 minutes, so true time = 720 × 1440 ÷ 1450 = 720 × 144 ÷ 145 = 715 1/29 minutes = 11 h 55 1/29 min. True time = 8 AM + 11 h 55 1/29 min = 7:55 1/29 PM.",
          },
        ]}
      />
    </>
  );
}

function CompareRows() {
  return (
    <Callout kind="example" title="Worked shortcut">
      Between H and H+1: overlap at (60H ÷ 11) minutes past H. Opposite at (60H + 360) ÷ 11 when H is below 6, and (60H − 360) ÷ 11 when H is 6 or more. Right angles at (60H ± 180) ÷ 11 and (60H ± 540) ÷ 11 (keep only values from 0 to 60).
    </Callout>
  );
}
