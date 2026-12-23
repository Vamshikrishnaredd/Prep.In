import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AlternateFigure, EfficiencyFigure, LcmUnitsFigure, ManDaysFigure, PipesFigure, TimeWorkDrill } from "./widgets/time-work";
import { LevelPractice } from "./practice/time-work";

function TankPicture() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="A tank of 36 units with two taps pouring in 3 and 2 units a day">
      <rect x="95" y="40" width="70" height="90" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <rect x="97" y="90" width="66" height="38" fill="#3b82f6" opacity="0.3" />
      <text x="130" y="72" textAnchor="middle" fontSize="13" fontWeight="700" fill="currentColor">36 units</text>
      <text x="130" y="112" textAnchor="middle" fontSize="12" fill="currentColor">3 + 2 = 5 a day</text>
      <rect x="30" y="20" width="60" height="8" fill="currentColor" opacity="0.6" />
      <rect x="82" y="20" width="8" height="30" fill="currentColor" opacity="0.6" />
      <text x="30" y="14" fontSize="12" fill="currentColor">A: +3 a day</text>
      <rect x="170" y="20" width="60" height="8" fill="currentColor" opacity="0.6" />
      <rect x="170" y="20" width="8" height="30" fill="currentColor" opacity="0.6" />
      <text x="230" y="14" textAnchor="end" fontSize="12" fill="currentColor">B: +2 a day</text>
      <text x="130" y="146" textAnchor="middle" fontSize="12" fill="currentColor">36 ÷ 5 = 7.2 days</text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        Every time and work question is the same story: a job has to be filled up. Each worker fills some part every day. Give the whole job a
        simple number of units (the LCM of the days), and the sums become easy whole numbers. Pipes and tanks are the same story with water.
      </Lead>

      <BigIdea
        hook="A job is a tank: every worker pours in some units a day, so call the tank a whole number of units and just add the pours."
        because="Daily shares add up, but days do not. So turn each 'days alone' into 'units a day', add those, then divide the tank by the total."
        mnemonic="Add the rates, never the days."
      >
        <TankPicture />
      </BigIdea>

      <Section id="lcm-units" title="The LCM-units method" eyebrow="Idea">
        <p>
          Say A finishes a job in 12 days and B in 18 days. Do not use fractions. Take the total work as the LCM of 12 and 18, which is 36
          units. Then A does 36 ÷ 12 = 3 units a day and B does 36 ÷ 18 = 2 units a day. Together they do 5 units a day, so the job takes
          36 ÷ 5 = 7.2 days.
        </p>
        <QuickCheck
          kind="predict"
          question="A alone needs 10 days and B alone needs 15 days. Working together, how long will they take?"
          options={["12.5 days (the middle of 10 and 15)", "25 days", "6 days", "5 days"]}
          answer={2}
          explanation="Together they must beat the faster worker alone (10 days), so the middle is wrong. Tank = LCM = 30 units. A does 3 a day, B does 2 a day, so 5 a day and 30 ÷ 5 = 6 days. Try other pairs in the figure below."
        />
        <LcmUnitsFigure />
        <Callout kind="intuition" title="Why LCM?">
          The LCM is the smallest number that both 12 and 18 divide exactly. So each worker&apos;s daily share is a whole number, and you never
          touch fractions until the very last step.
        </Callout>
        <Formula
          tex={String.raw`\text{Days together}=\frac{\text{Total units}}{\text{A's units per day}+\text{B's units per day}}=\frac{xy}{x+y}`}
          where={[
            ["x", "days A needs alone"],
            ["y", "days B needs alone"],
          ]}
        />
        <p>
          The shortcut <Tex>{String.raw`\frac{xy}{x+y}`}</Tex> works only for two workers. For three or more, use the units method.
        </p>
      </Section>

      <Section id="pipes" title="Pipes and cisterns" eyebrow="Same idea, water">
        <p>
          An inlet pipe is a worker who fills the tank. An outlet pipe or a leak is a worker who undoes the work, so its units are{" "}
          <strong>subtracted</strong>. Add the inlet units, subtract the outlet units, and divide the tank size by the net.
        </p>
        <QuickCheck
          kind="predict"
          question="A pipe fills a tank in 4 hours. A leak empties the full tank in 12 hours. Both are open. How long to fill the empty tank?"
          options={["8 hours", "6 hours", "16 hours", "3 hours"]}
          answer={1}
          explanation="Tank = 12 units. Pipe +3 an hour, leak −1 an hour, net +2. Time = 12 ÷ 2 = 6 hours. Shortcut: (4 × 12) ÷ (12 − 4) = 6. Try this pipe and leak in the figure below."
        />
        <PipesFigure />
        <Trap
          title="a leak only makes the tank fill more slowly"
          wrong="Pipe fills in 6 hours, leak empties in 3 hours. 'It will still fill, just slowly.'"
          right="Tank = 6 units. Pipe +1 an hour, leak −2 an hour. Net = −1 an hour, so the tank never fills."
          why="Compare the speeds first. If the leak is faster than the inflow, the net is zero or negative and there is no time answer."
        />
      </Section>

      <Section id="men-days" title="Men, days and hours" eyebrow="Method">
        <p>
          When many workers of equal speed share a job, count work in <strong>man-days</strong> (workers × days) or{" "}
          <strong>man-hours</strong> (workers × days × hours a day). More workers means fewer days. Bigger work means more man-days.
        </p>
        <Formula
          tex={String.raw`\frac{M_1\,D_1\,H_1}{W_1}=\frac{M_2\,D_2\,H_2}{W_2}`}
          where={[
            ["M", "number of workers"],
            ["D", "days"],
            ["H", "hours per day"],
            ["W", "amount of work"],
          ]}
        />
        <ManDaysFigure />
        <SubHeading>Efficiency</SubHeading>
        <p>
          &quot;A is twice as efficient as B&quot; means A does twice the work in the same time. So A needs <em>half</em> the time. The time
          ratio is the <strong>reverse</strong> of the efficiency ratio.
        </p>
        <EfficiencyFigure />
        <QuickCheck
          question="A is 3 times as efficient as B. A alone takes 8 days. How many days does B alone take?"
          options={["24 days", "8/3 days", "11 days", "12 days"]}
          answer={0}
          explanation="Efficiency A : B = 3 : 1, so time A : B = 1 : 3. B takes 3 × 8 = 24 days."
        />
      </Section>

      <Section id="alternate" title="Alternate days and leaving early" eyebrow="Exam traps">
        <p>
          When workers take turns, find the work done in one full cycle (A day plus B day). Take as many full cycles as fit, then handle what
          is left day by day. The last day is often only <em>part</em> of a day.
        </p>
        <AlternateFigure />
        <Trap
          title="when one worker leaves early, both work the same number of days"
          wrong="A takes 20 days, B takes 30. A leaves 5 days before the end. 'Both work x days: 5x = 60, so 12 days.'"
          right="Tank = 60 units, A +3 a day, B +2 a day. B works x days, A works x − 5. 2x + 3(x − 5) = 60, so 5x = 75 and x = 15 days."
          why="The one who leaves works fewer days. Give each person their own number of days before you add."
        />
        <CompareTable
          head={["Situation", "What to do"]}
          rows={[
            ["Someone leaves after k days", "Work done together for k days first, then the one who stays finishes the rest."],
            ["Someone leaves k days before the end", "Let the total time be x. One works x days, the other x - k days."],
            ["Alternate days", "Units in one cycle, count full cycles, then the leftover day by day."],
            ["Leak or outlet", "Subtract its units. If net is zero or negative, the tank never fills."],
          ]}
        />
      </Section>

      <Section id="practice" title="Practice drill" eyebrow="Speed">
        <p>Mixed questions from every type above. Pick the method, work in units, and watch the clock.</p>
        <TimeWorkDrill />
      </Section>

      <Section id="levels" title="Practice by level: easy to hard" eyebrow="Exam practice">
        <p>
          Original questions in the style of SSC, Railway, bank, UPSC CSAT and state Group exams. Start at Easy. When you score 80% or more, move up a
          level. Read the solution after every question, even the ones you get right.
        </p>
        <LevelPractice />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Flip each card and answer it in your head first. Add the rates, never the days.</p>
        <RecallCards
          cards={[
            { front: "A takes 12 days, B takes 18. How long together, by units?", back: "Tank = LCM = 36 units. A does 3 a day, B does 2 a day. Together 5 a day, so 36 ÷ 5 = 7.2 days." },
            { front: "What is the two-worker shortcut for the time together?", back: "xy ÷ (x + y). For 12 and 18: 216 ÷ 30 = 7.2 days. It works for two workers only; for three or more use units." },
            { front: "A pipe fills a tank in p hours, a leak empties it in q hours (q > p). Time with both open?", back: "pq ÷ (q − p). Check: p = 4, q = 12 gives 48 ÷ 8 = 6 hours." },
            { front: "Why do we take the LCM of the days as the total work?", back: "It is the smallest number that every 'days alone' divides exactly. So each daily share is a whole number and fractions wait until the last step." },
            { front: "Why does 'twice as efficient' mean half the time?", back: "Same job, double the daily share, so it ends in half the days. The time ratio is the reverse of the efficiency ratio." },
            { front: "Does a leak always just slow the filling down?", back: "No. If the leak is faster than the pipe, the net is zero or negative and the tank never fills. Pipe 6 h, leak 3 h: net −1 unit an hour." },
            { front: "A leaves 5 days before the end. Do A and B work the same number of days?", back: "No. If the job takes x days, B works x and A works x − 5. A 20 d, B 30 d: 2x + 3(x − 5) = 60, so x = 15 days." },
            { front: "A is 3 times as efficient as B and takes 8 days. How long does B take?", back: "Efficiency A : B = 3 : 1, so time A : B = 1 : 3. B takes 3 × 8 = 24 days." },
          ]}
        />
        <Connections
          items={[
            { href: "/quantitative-aptitude/hcf-lcm", title: "HCF & LCM", why: "The LCM-units trick is just an LCM: the smallest whole-number size for the job." },
            { href: "/quantitative-aptitude/ratio-proportion", title: "Ratio & proportion", why: "Efficiency and time are inversely proportional: the time ratio is the reverse of the efficiency ratio." },
            { href: "/quantitative-aptitude/speed-distance", title: "Speed & distance", why: "Work = rate × time, like distance = speed × time. Pipes and leaks add and subtract rates, as relative speed does." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Units", body: "Total work = LCM of the days. Each worker's daily units = total ÷ days alone." },
            { title: "Together", body: "Add the daily units, divide the total by the sum. Two workers: xy ÷ (x + y)." },
            { title: "Pipes", body: "Inlet adds, outlet or leak subtracts. Net zero or negative: the tank never fills. Pipe and leak: pq ÷ (q - p)." },
            { title: "Men, days, hours", body: "M1 D1 H1 ÷ W1 = M2 D2 H2 ÷ W2. More men, fewer days. Bigger work, more days." },
            { title: "Efficiency", body: "Time ratio is the reverse of the efficiency ratio. Twice as fast means half the time." },
          ]}
        />
      </Section>

      <InterviewQuestions
        title="Exam-style questions"
        items={[
          {
            level: "Easy",
            q: "A can do a piece of work in 12 days and B in 18 days. In how many days will they finish it together?",
            a: "Total work = LCM(12, 18) = 36 units. A: 36 ÷ 12 = 3 a day. B: 36 ÷ 18 = 2 a day. Together 5 a day. Time = 36 ÷ 5 = 7.2 days, which is 7 1/5 days. Check with the shortcut: (12 × 18) ÷ 30 = 216 ÷ 30 = 7.2.",
          },
          {
            level: "Easy",
            q: "A can do a job in 20 days and B in 30 days. They start together, but A leaves 5 days before the job is finished. In how many days is the job done?",
            a: "Total = LCM(20, 30) = 60 units. A: 3 a day, B: 2 a day. Let the job take x days. B works all x days: 2x units. A works x - 5 days: 3(x - 5) units. 2x + 3(x - 5) = 60, so 5x = 75 and x = 15 days. Check: B does 30, A works 10 days and does 30. Total 60.",
          },
          {
            level: "Medium",
            q: "A pipe fills a tank in 6 hours. Because of a leak it takes 8 hours. In how many hours will the leak alone empty the full tank?",
            a: "Take the tank as 24 units (LCM of 6 and 8). Pipe: +4 an hour. With the leak: 24 ÷ 8 = +3 an hour. So the leak takes away 4 - 3 = 1 unit an hour. Time to empty = 24 ÷ 1 = 24 hours. Check: (6 × 24) ÷ (24 - 6) = 144 ÷ 18 = 8.",
          },
          {
            level: "Medium",
            q: "15 men working 8 hours a day can finish a job in 24 days. How many days will 20 men working 6 hours a day need for the same job?",
            a: "Same work, so M1 D1 H1 = M2 D2 H2. 15 × 24 × 8 = 2880 man-hours. 20 men × 6 hours = 120 man-hours a day. Days = 2880 ÷ 120 = 24 days. More men, but fewer hours: the two changes cancel out.",
          },
          {
            level: "Medium",
            q: "A is twice as efficient as B. Together they finish a job in 18 days. In how many days can A alone finish it?",
            a: "Efficiency A : B = 2 : 1. Take B = 1 unit a day, A = 2 units a day. Together 3 units a day, so total work = 3 × 18 = 54 units. A alone: 54 ÷ 2 = 27 days. (B alone: 54 days.) Check: 1/27 + 1/54 = 3/54 = 1/18.",
          },
          {
            level: "Hard",
            q: "A can do a job in 12 days and B in 16 days. They work on alternate days, starting with A. In how many days is the job finished?",
            a: "Total = LCM(12, 16) = 48 units. A: 4 a day, B: 3 a day. One cycle (A day plus B day) = 7 units in 2 days. 6 cycles = 12 days = 42 units. Left: 6 units. Day 13 is A's: 4 units, so 2 are left. Day 14 is B's: B needs only 2 ÷ 3 = 2/3 of a day. Total = 13 2/3 days.",
          },
        ]}
      />
    </>
  );
}
