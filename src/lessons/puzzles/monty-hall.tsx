import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { HundredDoors, MontyGame, MontySim, MontyTree } from "./widgets/monty-hall";

export default function MontyHall() {
  return (
    <>
      <Lead>
        <p>
          Three doors, one car, two goats. You pick a door, the host (who knows where the car is) opens a different door to show a goat, and offers you a
          switch. Most people say it doesn&apos;t matter. It does: switching wins 2/3 of the time. Interviewers love this puzzle because the right answer
          depends entirely on <em>how the host behaves</em>, which makes it a perfect test of conditional probability and of whether you state your
          assumptions.
        </p>
      </Lead>

      <Section id="guess" title="Make your guess first" eyebrow="Basics">
        <p>Commit to an answer before you play. Most people (including a few famous mathematicians, historically) get this wrong.</p>
        <QuickCheck
          question="You picked door 1. The host, who knows where the car is and always opens a goat door, opens door 3 and shows a goat. Should you switch to door 2?"
          options={[
            "No: staying is better because the host may be trying to trick you",
            "It doesn't matter: two doors left, so it's 50/50",
            "Yes: switching wins with probability 2/3",
            "Yes: switching wins with probability 1/2 + 1/3",
          ]}
          answer={2}
          explanation={
            <>
              Your first pick is right with probability 1/3, and the host&apos;s action can&apos;t change that because he can <em>always</em> show a goat.
              So staying wins 1/3, and the remaining 2/3 moves entirely onto the one door he left closed. &quot;Two doors so 50/50&quot; assumes the two doors
              are symmetric; they aren&apos;t, because the host chose which one to leave closed.
            </>
          }
        />
        <p>Now play. Try staying for a while, then switching for a while, and watch your own tally.</p>
        <MontyGame />
      </Section>

      <Section id="simulate" title="Let the computer play 10,000 games" eyebrow="See it">
        <p>
          A handful of games is noisy: you can easily win 3 of 5 by staying. The law of large numbers needs a few hundred games before the rates settle,
          which is exactly what a simulation gives you in a second.
        </p>
        <MontySim />
        <CodeBlock
          title="Monty Hall in a few lines of Python"
          code={`import random
random.seed(0)

def play(switch: bool, n_doors: int = 3) -> bool:
    car, pick = random.randrange(n_doors), random.randrange(n_doors)
    # Host opens every other door except one, never the car.
    # The door he leaves closed is the car, unless you already hold it.
    if pick == car:
        other = random.choice([d for d in range(n_doors) if d != pick])
    else:
        other = car
    return (other if switch else pick) == car

N = 100_000
print("stay  ", sum(play(False) for _ in range(N)) / N)
print("switch", sum(play(True)  for _ in range(N)) / N)`}
          output={`stay   0.3326
switch 0.66902`}
          highlightLines={[8, 9, 10, 11]}
        />
      </Section>

      <Section id="hundred-doors" title="The 100-door version makes it obvious" eyebrow="Intuition">
        <p>
          The trick for explaining Monty Hall to anyone: scale it up. With 100 doors, you pick one (1% chance), and the host opens 98 goat doors, skipping
          exactly one. Nobody believes their random pick was the 1-in-100 car. The door he went out of his way to avoid is almost certainly it.
        </p>
        <HundredDoors />
        <Callout kind="intuition">
          <p>
            Switching is a bet that your <strong>first pick was wrong</strong>. With n doors that bet wins with probability (n−1)/n. The host&apos;s goat
            reveals don&apos;t add probability to your door; they concentrate all of the &quot;not your door&quot; probability onto the single door left
            closed.
          </p>
        </Callout>
      </Section>

      <Section id="proof" title="The clean proof" eyebrow="The math">
        <p>
          Fix your pick as door 1 (by symmetry it doesn&apos;t matter). Enumerate the car&apos;s location and the host&apos;s forced or random choice:
        </p>
        <CompareTable
          head={["Car behind", "Prior", "Host opens", "Probability", "Stay gets", "Switch gets"]}
          rows={[
            ["Door 1", "1/3", "Door 2 or 3 (coin flip)", "1/6 + 1/6", "Car", "Goat"],
            ["Door 2", "1/3", "Door 3 (forced)", "1/3", "Goat", "Car"],
            ["Door 3", "1/3", "Door 2 (forced)", "1/3", "Goat", "Car"],
            ["Total", "1", "", "1", "1/3", "2/3"],
          ]}
        />
        <p>That is the unconditional answer. The sharper version conditions on what you actually saw, say &quot;the host opened door 3&quot;, with Bayes&apos; rule:</p>
        <Formula
          label="Bayes, conditioning on the host opening door 3"
          tex={String.raw`P(\text{car}=1 \mid \text{opens }3) = \frac{P(\text{opens }3 \mid \text{car}=1)\,P(\text{car}=1)}{\sum_{c} P(\text{opens }3 \mid \text{car}=c)\,P(\text{car}=c)} = \frac{\tfrac12\cdot\tfrac13}{\tfrac12\cdot\tfrac13 + 1\cdot\tfrac13 + 0\cdot\tfrac13} = \frac13`}
        >
          The likelihoods are the whole story: if the car is behind door 2 the host is <em>forced</em> to open door 3 (likelihood 1), but if the car is
          behind your door he opens door 3 only half the time (likelihood 1/2). Door 3 opening is twice as likely in the &quot;car behind 2&quot; world, so
          that world gets twice the posterior weight.
        </Formula>
        <MontyTree />
        <QuickCheck
          question="The host opens one of the two other doors completely at random. It happens to show a goat. Now what is P(switching wins)?"
          options={["2/3, same as before", "1/2", "1/3", "It can't be computed"]}
          answer={1}
          explanation={
            <>
              With a random host, the likelihood of &quot;door 3 opened and showed a goat&quot; is 1/2 whether the car is behind door 1 or door 2 (and 0 if it
              is behind door 3). Equal likelihoods leave the prior ratio 1:1 untouched, so it&apos;s 1/2 vs 1/2. Same observation, different host policy,
              different answer: the information is in the host&apos;s rules, not in the goat.
            </>
          }
        />
      </Section>

      <Section id="variants" title="Variants interviewers ask next" eyebrow="Advanced">
        <CompareTable
          head={["Host's rule", "P(switch wins | goat shown)", "Why"]}
          rows={[
            ["Knows, always opens a goat door, picks randomly when free (classic)", "2/3", "His action is guaranteed, so it carries no information about your door"],
            ["Opens a random other door (Monty Fall)", "1/2", "Goat appearing is equally likely whether you hold the car or door 2 does"],
            ["Prefers door 3 with probability q when free", "1/(1+q)", "Seeing door 3 opened is weaker evidence when he likes door 3 anyway"],
            ["Offers a switch only if you picked the car (Monty from Hell)", "0", "The offer itself tells you you're holding the car"],
            ["Offers a switch only if you picked a goat (Angelic Monty)", "1", "The offer tells you you're wrong"],
            ["n doors, opens k goat doors, you switch to a random closed door", "(n−1) / (n(n−k−1))", "Your pick keeps 1/n; the other (n−1)/n spreads over n−k−1 doors"],
          ]}
        />
        <p>
          The general formula checks out on the extremes: n = 3, k = 1 gives 2/3; n = 100, k = 98 gives 99/100. Note that switching always beats staying
          (1/n) as long as the host opens at least one goat door, because <Tex>{String.raw`\frac{n-1}{n(n-k-1)} > \frac1n \iff k \ge 1`}</Tex>.
        </p>
      </Section>

      <Section id="under-pressure" title="Talking it through under pressure" eyebrow="In practice">
        <StepsList
          items={[
            { title: "State the host's rules", body: "\"I'll assume the host knows where the car is, always opens a goat door, and picks at random when he has a choice.\" This is the step most candidates skip." },
            { title: "Give the one-line argument", body: "\"My first pick is right 1/3 of the time and the host can always show a goat, so staying wins 1/3 and switching wins the other 2/3.\"" },
            { title: "Back it with Bayes or the 100-door picture", body: "Likelihood 1 vs 1/2 for the forced vs free host; or 99 goats opened out of 100." },
            { title: "Offer the twist", body: "\"If the host were opening doors at random, it would be 50/50.\" Volunteering this shows you understand why, not just what." },
          ]}
        />
        <Callout kind="pitfall">
          <p>
            &quot;Two doors remain, so it&apos;s 50/50&quot; is the classic trap: equal counts are not equal probabilities. Symmetry only holds when the
            process treats both doors the same, and here the host deliberately avoided one of them.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Answer", body: "Switch. Stay wins 1/3, switch wins 2/3 under the standard host." },
            { title: "One-liner", body: "Switching wins exactly when your first pick was wrong, which happens 2/3 of the time." },
            { title: "Bayes", body: "Likelihood of 'opens 3': 1/2 if car is yours, 1 if car is behind 2. Posterior 1/3 vs 2/3." },
            { title: "Host policy is everything", body: "Random host → 1/2. Biased host (q) → 1/(1+q). Hell/Angel hosts → 0 or 1." },
            { title: "Scale it", body: "n doors, host opens n−2 goats: switch wins (n−1)/n." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain why switching wins 2/3 of the time, in one or two sentences.",
            a: (
              <p>
                Your first pick is the car with probability 1/3, and the host can always open a goat door, so his action doesn&apos;t change that 1/3.
                Switching wins exactly in the other case, when your first pick was a goat: probability 2/3.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Two doors are left. Why isn't it 50/50?",
            a: (
              <p>
                Because the two doors weren&apos;t treated symmetrically. Your door was chosen at random before any information; the other closed door is the
                one the host <em>chose not to open</em> while forced to avoid the car. Equal numbers of options only mean equal probabilities when the
                process is symmetric.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "The host opens a door at random (he doesn't know where the car is) and it shows a goat. Should you switch?",
            a: (
              <p>
                It doesn&apos;t matter: 1/2 each. P(goat at door 3 | car behind 1) = 1/2 and P(goat at door 3 | car behind 2) = 1/2, so the posterior stays
                1:1. In a simulation, one third of games are discarded because the host reveals the car, and among the rest stay and switch tie.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When the host has a choice, he opens door 3 with probability q. You picked door 1 and he opened door 3. What's P(switch wins)?",
            a: (
              <p>
                Bayes: P(opens 3 | car 1) = q, P(opens 3 | car 2) = 1. Posterior for door 2 is (1 · 1/3) / (q/3 + 1/3) = 1/(1+q). It ranges from 1 (q = 0:
                he&apos;d never open 3 unless forced) to 1/2 (q = 1). Switching is never worse than staying, and equals 2/3 for the unbiased host.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "With n doors, the host opens k goat doors and you switch to one of the remaining closed doors at random. What's your win probability?",
            a: (
              <p>
                Your door has 1/n. The other n − 1 doors share (n−1)/n, and after k goat doors are opened that mass sits on the n − k − 1 closed doors
                that aren&apos;t yours, equally by symmetry. So P = (n−1) / (n(n−k−1)). Check: n = 3, k = 1 → 2/3; k = n − 2 → (n−1)/n.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Bertrand's box: three boxes hold two gold coins, two silver coins, and one of each. You draw a random coin from a random box and it's gold. What's the chance the other coin in that box is gold?",
            a: (
              <p>
                2/3, not 1/2. There are three equally likely gold coins you could have drawn; two of them live in the gold-gold box. Equivalently, Bayes: the
                gold-gold box produces gold with likelihood 1, the mixed box with likelihood 1/2, priors equal → 2:1. It&apos;s the same structure as Monty:
                the observation is twice as likely under one hypothesis.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A host only offers the switch when he wants to. Can you still say 'always switch'?",
            a: (
              <p>
                No. If his offer depends on whether you picked the car, the offer itself is evidence. A &quot;Monty from Hell&quot; who offers only when you
                hold the car makes switching lose every time; an &quot;angelic&quot; host who offers only when you&apos;re wrong makes it win every time. The
                2/3 answer needs the host to <em>always</em> open a goat door and offer the switch. Saying this unprompted is what separates a memorized
                answer from understanding.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
