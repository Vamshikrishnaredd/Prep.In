import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { ErrorCancellation, FermiWorkbench, ReferenceQuiz } from "./widgets/fermi-estimation";

/** The barber estimate as a tree: the answer on top, two parts below, four small numbers at the bottom. */
function BarberTree() {
  const leaves = [
    [35, "100,000", "people"],
    [95, "6", "cuts each"],
    [165, "10", "cuts a day"],
    [225, "300", "work days"],
  ] as const;
  return (
    <svg
      viewBox="0 0 260 176"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A tree: 200 barbers = 600,000 cuts wanted ÷ 3,000 per barber, built from 100,000 × 6 and 10 × 300."
    >
      <g stroke="#a1a1aa" strokeWidth={1.5}>
        <line x1={130} y1={34} x2={65} y2={62} />
        <line x1={130} y1={34} x2={195} y2={62} />
        <line x1={65} y1={100} x2={35} y2={128} />
        <line x1={65} y1={100} x2={95} y2={128} />
        <line x1={195} y1={100} x2={165} y2={128} />
        <line x1={195} y1={100} x2={225} y2={128} />
      </g>
      <rect x={78} y={8} width={104} height={26} rx={6} fill="#4f46e5" />
      <text x={130} y={26} fontSize={13} fontWeight={700} textAnchor="middle" fill="#ffffff">
        200 barbers
      </text>
      <rect x={14} y={62} width={102} height={38} rx={6} fill="#eef2ff" stroke="#4f46e5" />
      <text x={65} y={77} fontSize={10} textAnchor="middle" fill="#3f3f46">
        cuts wanted
      </text>
      <text x={65} y={93} fontSize={12} fontWeight={700} textAnchor="middle" fill="#18181b">
        600,000
      </text>
      <text x={130} y={86} fontSize={16} textAnchor="middle" fill="#18181b">
        ÷
      </text>
      <rect x={144} y={62} width={102} height={38} rx={6} fill="#fff7ed" stroke="#ea580c" />
      <text x={195} y={77} fontSize={10} textAnchor="middle" fill="#3f3f46">
        one barber
      </text>
      <text x={195} y={93} fontSize={12} fontWeight={700} textAnchor="middle" fill="#18181b">
        3,000
      </text>
      <text x={65} y={133} fontSize={13} textAnchor="middle" fill="#18181b">
        ×
      </text>
      <text x={195} y={133} fontSize={13} textAnchor="middle" fill="#18181b">
        ×
      </text>
      {leaves.map(([x, value, name]) => (
        <g key={name}>
          <rect x={x - 25} y={128} width={50} height={22} rx={5} fill="#ffffff" stroke="#71717a" />
          <text x={x} y={143} fontSize={11} textAnchor="middle" fill="#18181b">
            {value}
          </text>
          <text x={x} y={166} fontSize={10} textAnchor="middle" fill="#52525b">
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function FermiEstimation() {
  return (
    <>
      <Lead>
        <p>
          Here is the puzzle: how many piano tuners work in Chicago? A piano tuner is a person who fixes the sound of pianos. You may not look
          anything up. You must give a number, and you must show how you got it. You do not need the exact figure. Being close is enough.
        </p>
        <p>
          It sounds impossible, because nobody has told you this number. But you do know smaller things, and you can build the answer from them. This
          skill is called <strong>Fermi estimation</strong>, after the physicist Enrico Fermi, who liked such questions.
        </p>
      </Lead>

      <BigIdea
        hook="Do not guess the big number. Break it into small numbers that you can guess, then multiply and divide."
        because="You know small numbers much better than big ones. Some of your guesses are too high and some too low, so the errors often partly cancel."
      >
        <BarberTree />
      </BigIdea>

      <Section id="by-hand" title="How many barbers does a town need?" eyebrow="Start here">
        <p>
          Try a smaller puzzle first. A town has 100,000 people. How many barbers does it need? Assume the people get all their haircuts in town, and
          barbers only cut hair. Now guess four small numbers.
        </p>
        <CompareTable
          head={["Step", "Sum", "Result"]}
          rows={[
            ["Cuts wanted", "100,000 × 6", "600,000"],
            ["One barber", "10 × 300", "3,000"],
            ["Barbers", "600,000 ÷ 3,000", "200"],
          ]}
          caption="The guesses: each person gets 6 haircuts a year. One barber does 10 a day and works 300 days a year."
        />
        <QuickCheck
          kind="predict"
          question="A friend guesses differently: 9 haircuts a year, and 15 a day for one barber. Both numbers are 1.5 times yours. How many barbers do they get?"
          options={["200", "300", "450", "About 133"]}
          answer={0}
          explanation="200 again. 900,000 ÷ 4,500 = 200. The first change pushes the answer up 1.5 times. The second pushes it down 1.5 times. They cancel."
        />
        <CompareTable
          head={["Who", "Sum", "Barbers"]}
          rows={[
            ["You (6, 10)", "600,000÷3,000", "200"],
            ["Friend 1 (9,15)", "900,000÷4,500", "200"],
            ["Friend 2 (9,10)", "900,000÷3,000", "300"],
          ]}
          caption="In brackets: haircuts a year per person, haircuts a day per barber."
        />
        <p>The second friend changed only one number, and got 1.5 times more. None of you got 20 barbers, and none got 2,000.</p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Estimating an unknown number from small guesses", "Fermi estimate"],
            ["Breaking the big number into small numbers", "decomposition (the tree)"],
            ["One of the small numbers, such as 6 haircuts", "factor"],
            ["200 or 300, but never 2,000: right up to 10 times", "right order of magnitude"],
            ["Asking “can this be true?”: one barber per 500 people", "sanity check"],
          ]}
        />
      </Section>

      <Section id="framework" title="The four-step script" eyebrow="Basics">
        <p>You did four things for the barbers. Use the same four for any such question, and say each one out loud.</p>
        <StepsList
          items={[
            {
              title: "Clarify: what exactly is counted?",
              body: "The city alone, or the towns around it too? Full-time tuners, or anyone who tunes? Rides only, or food delivery too? Ask one question, then state your choice and go on.",
            },
            {
              title: "Decompose: break it into parts",
              body: "Write the answer as numbers multiplied or divided. Often it is work wanted ÷ work one person can do. Or people × share of them × how often. Two to six factors usually work well.",
            },
            {
              title: "Estimate each factor",
              body: "Use round numbers and say where each comes from. Give a range, such as 2 to 3. Keep one digit that matters (3 million, not 2.7 million) and count the zeros with care.",
            },
            {
              title: "Sanity-check",
              body: "Get the answer a second way, for example from the buyers' side and then from the workers' side. Compare with a number you already know. Say which factor you trust least.",
            },
          ]}
        />
        <Callout kind="tip">
          <p>Say your plan before any sum. Then the listener can follow, and correct, each number.</p>
        </Callout>
      </Section>

      <Section id="workbench" title="Build the tree, with ranges" eyebrow="See it">
        <p>
          Back to the piano tuners, the big puzzle. Guess the answer in your head first. The tree has the same shape as the barber tree: tunings
          wanted ÷ tunings one tuner can do. A “tuning” is one visit to fix one piano. This time each factor gets a low and a high value.
        </p>
        <CompareTable
          head={["Factor", "Low", "High"]}
          rows={[
            ["People", "2.5M", "3M"],
            ["Per home", "2", "3"],
            ["Homes w/ piano", "3.3%", "10%"],
            ["Tunings/year", "0.5", "1"],
            ["Tunings/day", "2", "4"],
            ["Work days", "200", "250"],
          ]}
          caption="“Per home” is people per household, the people who live in one home. “Tunings/year” is for one piano. M means million."
        />
        <QuickCheck
          kind="predict"
          question="You may ask one question to pin down one factor. Which factor is worth it?"
          options={[
            "Chicago's population: it is the biggest number",
            "Working days: it divides the whole answer",
            "Share of homes with a piano: high is 3 times low",
            "No difference: every factor is multiplied or divided",
          ]}
          answer={2}
          explanation="The share of homes with a piano. What counts is high ÷ low, not the size of the number. Population is 1.2 times and working days 1.25 times. The piano share is 3 times. The figure below shows its long bar."
        />
        <p>
          In the figure, set your own first guess and press the lock button. Then drag the ends of the ranges. Watch which factor has the longest bar
          at the bottom.
        </p>
        <FermiWorkbench />
        <p>
          With the starting ranges the answer is about <strong>70 tuners</strong>. A fair range is roughly 30 to 160. It hardly matters whether the
          truth is 50 or 200. What counts is the method and the order of magnitude: about 100, not 10,000. It is the barber trick, only bigger. Switch
          to the Uber question to see a second tree. It lands near 580,000 rides a day. Public trip records show the same order of magnitude.
        </p>

        <SubHeading>How sure are you? Joining the ranges</SubHeading>
        <p>
          Each factor has a middle value. For a range that you multiply, the useful middle is found by multiplying, not adding. For 2 and 8 it is 4,
          because 4 is 2 times 2, and 8 is 2 times 4. This is the <strong>geometric mean</strong>: low × high, then the square root.
        </p>
        <Formula label="Best guess: use the middles" tex={String.raw`\hat N = \text{(product of the multiplier middles)} \div \text{(product of the divisor middles)}, \quad \text{middle} = \sqrt{L H}`} phoneTex={String.raw`\begin{gathered}\hat N = \text{multipliers} \div \text{divisors}\\ \text{middle} = \sqrt{L H}\end{gathered}`}
          where={[
            [String.raw`\hat N`, "your best guess (say “N-hat”)"],
            [String.raw`L,\ H`, "the low and high end of one factor"],
          ]}
        >
          <strong>In words:</strong> 2.74M people ÷ 2.45 per home × 5.7% with a piano × 0.71 tunings gives about 45,000 tunings. One tuner does 2.83 ×
          224, about 630. And 45,000 ÷ 630 is about 72.
        </Formula>
        <p>
          Now the range. Do not take every worst end at once. That gives 14 to 375 tuners, which is far too wide, because it says every guess is wrong
          in the same direction. Errors that do not depend on each other partly cancel.
        </p>
        <p>
          To add errors up, use logarithms. A <strong>logarithm</strong> (log) turns “times” into “plus”: log(a × b) = log a + log b. Here{" "}
          <Tex>{String.raw`\ln`}</Tex> is one kind of log. We treat each range as a <strong>90% range</strong>: the truth is inside it 9 times in 10.
          We also assume the log of the factor follows the bell curve. This shape is called <strong>log-normal</strong>.
        </p>
        <Formula
          label="Joining the errors"
          tex={String.raw`\sigma_i = \frac{\ln(H_i/L_i)}{2 \times 1.645}, \qquad \sigma_{\text{total}} = \sqrt{\textstyle\sum_i \sigma_i^2}, \qquad \text{range} = \hat N \times e^{\pm 1.645\,\sigma_{\text{total}}}`}
          phoneTex={String.raw`\begin{gathered}\sigma_i = \frac{\ln(H_i/L_i)}{3.29}\\ \sigma_{\text{total}} = \sqrt{\textstyle\sum_i \sigma_i^2}\\ \text{range} = \hat N \times e^{\pm 1.645\,\sigma_{\text{total}}}\end{gathered}`}
          where={[
            [String.raw`\sigma_i`, "“sigma”: the typical size of the error of factor i, on the log scale"],
            [String.raw`1.645`, "the number of sigmas that covers 90% of a bell curve, on each side"],
            [String.raw`\textstyle\sum`, "add up over all the factors"],
            [String.raw`e^{x}`, "undoes ln: it turns the log back into “times”"],
          ]}
        >
          <strong>In words:</strong> the piano share is 3.3% to 10%, so its sigma is ln 3 ÷ 3.29 ≈ 0.34. Square all six sigmas, add, take the root:
          about 0.47. Then e to the power 1.645 × 0.47 is about 2.18. So 72 ÷ 2.18 ≈ 33 and 72 × 2.18 ≈ 157.
        </Formula>
        <Callout kind="note" title="Going deeper: the same thing in logs">
          <p>
            <Tex>{String.raw`\log \hat N = \sum_i \pm \log \sqrt{L_i H_i}`}</Tex>. Use plus for a multiplier and minus for a divisor. The 90% band is{" "}
            <Tex>{String.raw`\hat N e^{\pm 1.645\,\sigma_{\text{total}}}`}</Tex>. The squared sigmas are called <strong>variances</strong>. In the piano
            tree, the piano share holds about half of the total, so refine it first.
          </p>
        </Callout>
      </Section>

      <Section id="why-it-works" title="Why many small guesses beat one big guess" eyebrow="The math">
        <p>
          Think of each error as a step on a line. A step right means “too high”, a step left “too low”. Some steps undo others. So after several steps
          you are usually not very far from the start.
        </p>
        <p>
          Take <Tex>k</Tex> independent factors. Each has typical error <Tex>{String.raw`\sigma`}</Tex> on the log scale. Then the total is{" "}
          <Tex>{String.raw`\sigma\sqrt{k}`}</Tex>, not <Tex>{String.raw`k\sigma`}</Tex>. This is called a <strong>random walk</strong>.
        </p>
        <Formula label="Typical error of a product" tex={String.raw`\text{error of the answer} \approx f^{\sqrt{k}}`}
          where={[
            [String.raw`f`, "how far off one factor typically is, as “times”"],
            [String.raw`k`, "how many independent factors you use"],
          ]}
        >
          <strong>In words:</strong> five factors, each typically within 1.5 times, give an answer typically within 1.5 to the power √5 (about 2.2).
          So <Tex>{String.raw`1.5^{\sqrt5} \approx \times 2.5`}</Tex>. One wild guess at the whole thing is often off by 5 times or more.
        </Formula>
        <p>“Typically” means about 68 times in 100. So sometimes you will be further off.</p>
        <QuickCheck
          kind="predict"
          question="You multiply 4 independent factors. Each is typically within 2 times of the truth. How far off is the product, typically?"
          options={["16 times (2 × 2 × 2 × 2)", "4 times", "Not off at all: errors cancel completely", "8 times"]}
          answer={1}
          explanation={
            <>
              About 4 times, because <Tex>{String.raw`\sqrt4 \log 2 = \log 4`}</Tex>: 2 to the power √4 is 4. You get 16 times only if all four errors
              point the same way, which is rare. The figure below lets you try it.
            </>
          }
        />
        <p>
          Below, press a run button. Then raise the number of factors, or the error of each one, and run again. Watch when the tree stops being better
          than one guess.
        </p>
        <ErrorCancellation />
        <Trap
          title="more factors always give a better estimate"
          wrong={<>Break it into 10 factors, each only known within 2 times. More detail must be better.</>}
          right={<>The typical error is 2 to the power √10, about 9 times. Use a few factors that you know well.</>}
          why={<>A new factor helps only if you know it well, such as a population, hours in a day or a price you have paid.</>}
        />
        <Callout kind="note" title="Going deeper: linked factors">
          <p>If two factors are linked, such as income and owning a piano, their errors cancel less than √k says.</p>
        </Callout>
      </Section>

      <Section id="reference-numbers" title="Numbers worth remembering" eyebrow="In practice">
        <p>
          You can estimate fast when you know a few <strong>anchors</strong>: numbers you are sure of, which you start from. A few populations, times
          and rates cover most questions. Test yourself in the game first, then read the table. On the slider, each equal step means “times 10”.
        </p>
        <ReferenceQuiz />
        <CompareTable
          head={["Anchor", "Value", "Use it for"]}
          rows={[
            ["US population / households", "≈ 340M / 130M", "Anything US people buy"],
            ["World population", "≈ 8.1B", "World products, smartphone users"],
            ["Seconds per day / year", "86,400 ≈ 10⁵ / ≈ 3.15 × 10⁷", "Events a day → events a second"],
            ["Work hours per year", "≈ 2,000 (250 days × 8h)", "What one worker can do, yearly pay ↔ hourly pay"],
            ["US births per year", "≈ 3.6M", "One age group: diapers, schools, car seats"],
            ["Big cities", "NYC ≈ 8.3M, London ≈ 9M, Chicago ≈ 2.7M", "City questions"],
            ["Life expectancy", "≈ 80 years ≈ 29,000 days", "How often things are replaced, what a customer is worth"],
          ]}
          caption="M means million, B means billion. 10⁵ means 100,000."
        />
        <Callout kind="example" title="From requests a day to requests a second">
          <p>
            An app gets 100M requests a day. A day has about 10⁵ seconds, so that is about 1,000 requests a second on average. Engineers write this as{" "}
            <strong>QPS</strong>, queries per second. The busiest moment (the peak) is often 2 to 5 times the average. So plan for about 2,000 to 5,000
            QPS. This sum appears in most <Link href="/system-design/capacity-estimation" className="text-indigo-700 underline">system design estimates</Link>.
          </p>
        </Callout>
      </Section>

      <Section id="under-pressure" title="Talking it through while someone watches" eyebrow="In practice">
        <p>The sums are small. The hard part is to stay in order while someone watches. These habits help.</p>
        <ul>
          <li>
            <strong>Say the plan before any number.</strong> “Tuners = (homes × piano share × tunings a year) ÷ (tunings a day × work days).”
          </li>
          <li>
            <strong>Round boldly, out loud.</strong> “2.7 million, call it 3 million.”
          </li>
          <li>
            <strong>Give ranges for the shaky factors</strong>, and name the one that matters most: “I would check the piano share first.”
          </li>
          <li>
            <strong>Check from a second side.</strong> Buyers against workers, or a number for one person against a known national total.
          </li>
          <li>
            <strong>End with a number and how sure you are</strong>: “About 100, probably between 30 and 300.”
          </li>
        </ul>
        <p>
          You can also let the computer do the ranges. This sample draws 100,000 random values for each factor, combines them, and reads off the low,
          middle and high answers. Trying many random cases like this is called <strong>Monte Carlo</strong>.
        </p>
        <CodeBlock
          title="A Fermi estimate with ranges"
          code={`import numpy as np
rng = np.random.default_rng(0)            # random numbers, same every run

def factor(lo, hi, n=100_000):            # lo to hi is the 90% range
    mu = np.log(np.sqrt(lo * hi))         # middle, on the log scale
    sigma = np.log(hi / lo) / (2 * 1.645) # typical error, on the log scale
    return np.exp(rng.normal(mu, sigma, n))

homes = factor(2.5e6, 3e6) / factor(2, 3)
tunings_needed = homes * factor(0.033, 0.10) * factor(0.5, 1)
capacity = factor(2, 4) * factor(200, 250)
tuners = tunings_needed / capacity
print(np.percentile(tuners, [5, 50, 95]).round())`}
          output={`[ 33.  72. 157.]`}
        />
        <p>
          <strong>In words:</strong> <code>2.5e6</code> means 2.5 million. <code>rng.normal</code> draws bell-curve values and <code>np.exp</code>{" "}
          turns them back from logs. <code>np.percentile</code> finds the value that 5%, 50% and 95% of the answers stay below. So 9 tries in 10 lie
          between 33 and 157 tuners, and the middle one is 72.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card in your head, then turn it over.</p>
        <RecallCards
          cards={[
            { front: "What are the four steps of a Fermi estimate?", back: "Clarify what is counted. Break it into factors. Estimate each with a range. Sanity-check a second way." },
            { front: "What is the best middle of a range that you multiply?", back: "The geometric mean: √(low × high). For 2 and 8 it is 4." },
            { front: "Each of k independent factors is within f times. How far off is the product?", back: "Typically about f to the power √k. For 4 factors within 2 times: about 4 times." },
            { front: "Why do errors partly cancel?", back: "Some guesses are too high and some too low. When they do not depend on each other, they rarely all push the same way." },
            { front: "Why ask about the factor with the widest high ÷ low?", back: "Factors multiply, so the ratio decides how far the answer can move. The size of the number does not." },
            { front: "Are more factors always better?", back: "No. Each one adds error. Break a number down only while you know the parts much better than the whole." },
            { front: "Should the range use all the worst ends at once?", back: "No. That assumes every guess is wrong in the same direction, so the range is far too wide." },
            { front: "100,000 people, 6 haircuts a year, one barber does 3,000 a year. Barbers?", back: "600,000 ÷ 3,000 = 200. That is one barber for 500 people." },
          ]}
        />
        <Connections
          items={[
            { href: "/system-design/capacity-estimation", title: "Capacity estimation", why: "The same trick for servers, storage and requests a second." },
            { href: "/puzzles/birthday-paradox", title: "Birthday paradox", why: "Another place where the first gut guess is far off." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Script", body: "Clarify → decompose → estimate with ranges → sanity-check." },
            { title: "Plan first", body: "Demand ÷ capacity, or people × share × rate, before any number." },
            { title: "Ranges", body: "Middle = √(low × high). Spread grows like √k, not k." },
            { title: "Weakest factor", body: "Widest high ÷ low. Ask about it." },
            { title: "Anchors", body: "US 340M people, 130M homes. World 8.1B. Day ≈ 10⁵ s. Work year 2,000 h." },
            { title: "Finish", body: "Number, range, what you would check first." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How many piano tuners are there in Chicago? Walk me through it.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 100, found by dividing the tunings wanted by what one tuner can do.
                </p>
                <p>
                  Chicago has about 3M people, at 2.5 per home, so 1.2M homes. Maybe 1 home in 20 has a piano: 60,000 pianos, plus a few thousand in
                  schools and churches. A piano is tuned at most about once a year; take 0.75. That is about 45,000 tunings.
                </p>
                <p>
                  A tuner does 2 to 4 a day, with travel, over about 225 days: about 650 a year. 45,000 ÷ 650 ≈ 70. So on the order of 100, probably 30
                  to 200. The piano share is the weakest factor. I would check the answer against how many tuners a city directory lists.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Estimate the number of diapers sold in the US per year.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 20 billion a year.
                </p>
                <p>
                  About 3.6M babies are born each year, and a child wears diapers for about 2.5 years. So about 9M children wear them now. At about 6 a
                  day that is about 55M a day, or 20 billion a year. Check: at about $0.25 each it is a $5B market, which sounds right for a daily need.
                  The biggest doubt is the age when children stop. Stopping at 3 years instead of 2 means half as many diapers again.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Estimate daily Uber rides in New York City. How would you sanity-check it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about half a million a day, and a count from the drivers&apos; side gives a similar size.
                </p>
                <p>
                  Riders: about 8.4M residents, times 1.2 for commuters and tourists, so about 10M people. Maybe 15 to 35% take an app ride in a week,
                  about 2 to 3 rides each. That is about 5M rides a week, or 700,000 a day on all apps. Uber has about 70%, so about 500,000.
                </p>
                <p>
                  Drivers: say 60,000 to 80,000 active drivers, half of them working on a day, each doing about 10 trips. That is 300,000 to 400,000
                  trips a day on all apps. It is the same order of magnitude. The city&apos;s public trip records also show several hundred thousand app
                  trips a day.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you put a confidence interval on a Fermi estimate?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> give each factor a range, then combine the ranges so that errors can partly cancel.
                </p>
                <p>
                  A confidence interval is the range you expect to hold the truth. Treat each factor&apos;s low and high as a 90% range on a log scale
                  (log-normal). Then σ_i = ln(H/L) ÷ 3.29, σ_total = √(sum of σ_i²), and the interval is estimate × e^(±1.645 σ_total). This assumes
                  independent errors.
                </p>
                <p>
                  Or simulate: draw each factor at random, combine them, and take the 5th and 95th percentiles. Do not use all the worst ends together.
                  That range is far too wide.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "The interviewer says the real answer is 10× your estimate. What do you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> stay calm and look for the wrong part of the tree.
                </p>
                <p>
                  A miss of 10 times usually comes from one bad factor (often a share or a rate) or a missing branch. For example, you counted homes but
                  not schools, or residents but not business trips. Go through the factors, starting with the shakiest. Ask which one they doubt, and
                  update. Finding your own mistake is worth more than having been right.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How much storage does a photo-sharing app need for one year of uploads? (DS/infra flavored)",
            a: (
              <>
                <p>
                  <strong>In short:</strong> about 270 petabytes of disk, if it keeps three copies.
                </p>
                <p>
                  Storage = uploads a day × bytes each × 365 × number of copies. Say 100M uploads a day (a large app). Each photo is about 2 MB, plus
                  smaller versions of about 0.5 MB: 2.5 MB. That is 250 TB a day, about 90 PB a year (1 PB is 1,000 TB). With 3 copies it is about 270
                  PB.
                </p>
                <p>
                  Then name ways to save: better compression, cheaper “cold” storage for old photos, and removing duplicates. Keep the units and zeros
                  straight.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why can a 10-factor estimate be worse than a gut guess, and how many factors should you use?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> every factor adds error, so use only a few that you know well, usually 3 to 6.
                </p>
                <p>
                  On a log scale, k independent errors of size σ give a total of σ√k. Ten factors, each within 2 times, give about 2 to the power √10,
                  about 9 times. That can be worse than a decent gut guess. Breaking down helps only when each part is known much better than the whole.
                  Pick things you can anchor: population, time, price, a familiar rate. Stop once you know a factor to within about 1.5 times.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
