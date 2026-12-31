import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { HundredDoors, MontyGame, MontySim, MontyTree } from "./widgets/monty-hall";

/** One door on its own (1 of 3) and two doors held together by a bracket (2 of 3). */
function GroupsPicture() {
  return (
    <svg
      viewBox="0 0 240 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three doors. The first door alone has 1 of 3 chances. A bracket over the other two doors shows 2 of 3 chances together."
    >
      <path d="M 104 42 L 104 32 L 220 32 L 220 42" fill="none" stroke="#4f46e5" strokeWidth={2} />
      <text x={162} y={22} fontSize={14} fontWeight={700} textAnchor="middle" fill="#4338ca">
        2 of 3
      </text>
      <text x={42} y={22} fontSize={14} fontWeight={700} textAnchor="middle" fill="#c2410c">
        1 of 3
      </text>
      {[20, 108, 172].map((x, i) => (
        <g key={x}>
          <rect x={x} y={50} width={44} height={74} rx={6} fill={i === 0 ? "#ffedd5" : "#e0e7ff"} stroke={i === 0 ? "#ea580c" : "#4f46e5"} strokeWidth={2} />
          <text x={x + 22} y={93} fontSize={16} textAnchor="middle" fill="#18181b">
            {i + 1}
          </text>
        </g>
      ))}
      <text x={120} y={142} fontSize={11} textAnchor="middle" fill="#52525b">
        one car, equally likely anywhere
      </text>
    </svg>
  );
}

export default function MontyHall() {
  return (
    <>
      <Lead>
        <p>
          A game show has three doors. Behind one door is a car, and behind the other two are goats. Each door is equally likely to hide the car. You
          pick a door.
        </p>
        <p>
          The host knows where the car is. He always opens a different door with a goat behind it, picking at random if he has two. He always lets you
          switch to the other closed door. Should you?
        </p>
      </Lead>

      <BigIdea
        hook="Look at groups of doors, not only at single doors. One door holds 1 chance in 3. The other two together hold 2 in 3."
        because="The car is equally likely to be behind each of the three doors. So a group of two doors has two of the three chances."
      >
        <GroupsPicture />
      </BigIdea>

      <Section id="by-hand" title="Three cups and a coin" eyebrow="Start here">
        <p>
          Here is a smaller game. A coin is under one of three cups. All three places are equally likely. You may take <strong>one</strong> cup: cup 1.
          Or you may take <strong>two</strong> cups at once: cups 2 and 3. Which wins more often? Write down every place the coin can be.
        </p>
        <CompareTable
          head={["Coin under", "Take cup 1", "Take 2 and 3"]}
          rows={[
            ["cup 1", "win", "lose"],
            ["cup 2", "lose", "win"],
            ["cup 3", "lose", "win"],
            ["Total wins", "1 of 3", "2 of 3"],
          ]}
        />
        <p>Now one more thing. Look at cups 2 and 3. There is only one coin, so at least one of these two is empty. That is true every time.</p>
        <p>
          Suppose a friend knows where the coin is. The friend can always lift an empty cup among 2 and 3 and show it to you. Say the friend always does
          this. You already knew one of them was empty. So this tells you nothing new about cup 1.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["1 win in 3 equally likely cases", "probability", "1/3"],
            ["No cup is favoured", "equally likely", "1/3 each"],
            ["The friend knows, and always shows an empty cup", "the host's rule", "—"],
            ["The chance once you have seen something", "conditional probability", "P(A | B)"],
          ]}
        />
        <p>
          <strong>Probability</strong> is a part of 1: how often something happens over many tries. Read <code>P(A | B)</code> as “the chance of A,
          once you know B”.
        </p>
      </Section>

      <Section id="guess" title="Make your guess first" eyebrow="Basics">
        <p>Now the real puzzle, with doors. Choose your answer before you play. Many people get this wrong, including some famous mathematicians.</p>
        <QuickCheck
          kind="predict"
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
              Your first pick is right with probability 1/3. The host can <em>always</em> show a goat, so seeing one does not change that 1/3. Staying
              wins 1/3 of the time. The other 2/3 now sits on the one door the host left closed. The two closed doors are not alike: the host chose which
              one to leave closed.
            </>
          }
        />
        <p>Now play. Stay for a while, then switch for a while. Watch how often each choice wins.</p>
        <MontyGame />
        <SubHeading>The cups again, with doors</SubHeading>
        <p>
          Switching is the same as taking <strong>both</strong> other doors. The host opens the goat among them for you. You get whatever is behind the
          pair, like cups 2 and 3. That gives 2 wins in 3.
        </p>
      </Section>

      <Section id="simulate" title="Let the computer play 10,000 games" eyebrow="See it">
        <p>
          A few games can fool you. You can easily win 3 of 5 games by staying. After a few hundred games, the win rates settle down. This is called the{" "}
          <strong>law of large numbers</strong>. A <strong>simulation</strong> means the computer plays many games and counts.
        </p>
        <p>Press the buttons below to add games. Watch the two lines. Then change the host to random.</p>
        <MontySim />
        <p>This code plays 100,000 games with each choice and prints the share of wins.</p>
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
        <p>
          <strong>In words:</strong> staying won about 0.333 of the games, close to 1/3. Switching won about 0.669, close to 2/3.
        </p>
        <ul>
          <li>
            <code>random.seed(0)</code> gives the same random numbers on every run.
          </li>
          <li>
            <code>random.randrange(3)</code> picks 0, 1 or 2. <code>random.choice</code> picks one item from a list.
          </li>
          <li>
            <code>[d for d in range(n_doors) if d != pick]</code> builds a list of every door except yours. <code>!=</code> means “not equal”.
          </li>
          <li>
            <code>other if switch else pick</code> means: use <code>other</code> when switching, else <code>pick</code>.
          </li>
          <li>
            <code>sum(… for _ in range(N))</code> plays N times and counts the wins. <code>_</code> is a counter we never use.
          </li>
          <li>
            <code>: bool</code> and <code>-&gt; bool</code> are labels that say “true or false”. <code>100_000</code> is 100000.
          </li>
        </ul>
      </Section>

      <Section id="hundred-doors" title="The same game with 100 doors" eyebrow="Intuition">
        <p>
          Now make the game bigger. There are 100 doors and you pick one, so you have a 1 in 100 chance. The host opens 98 goat doors. He leaves exactly
          one other door closed. Do you still trust your first pick? The door he avoided almost surely has the car.
        </p>
        <p>Pick a door below, then stay or switch. Then slide the number of doors down to 3.</p>
        <HundredDoors />
        <Callout kind="intuition">
          <p>
            Switching is a bet that your <strong>first pick was wrong</strong>. With n doors, that bet wins with probability (n−1)/n. The goats add no
            chance to your door. All the “not your door” chance piles onto the one door left closed.
          </p>
        </Callout>
        <p>It is the cups trick, only bigger: switching takes all 99 other doors at once.</p>
      </Section>

      <Section id="proof" title="The proof, case by case" eyebrow="The math">
        <p>Say you picked door 1. Any other pick works the same way. Now list where the car can be and what the host then does.</p>
        <CompareTable
          head={["Car behind", "Chance", "Host opens", "Chance of this", "Stay gets", "Switch gets"]}
          rows={[
            ["Door 1", "1/3", "Door 2 or 3 (coin flip)", "1/6 + 1/6", "Car", "Goat"],
            ["Door 2", "1/3", "Door 3 (forced)", "1/3", "Goat", "Car"],
            ["Door 3", "1/3", "Door 2 (forced)", "1/3", "Goat", "Car"],
            ["Total", "1", "", "1", "Car 1/3", "Car 2/3"],
          ]}
        />
        <p>
          <strong>In words:</strong> add the chances of the rows where each choice gets the car. Staying: 1/3. Switching: 1/3 + 1/3 = 2/3.
        </p>
        <p>
          That answer covers all games together. But you have seen something: say the host opened door 3. To use that, ask which car places fit what
          you saw. Then compare how likely each one was to make the host open door 3. This method is called <strong>Bayes&apos; rule</strong>.
        </p>
        <Formula
          label="Bayes' rule, after the host opens door 3"
          tex={String.raw`P(\text{car}=1 \mid \text{opens }3) = \frac{P(\text{opens }3 \mid \text{car}=1)\,P(\text{car}=1)}{\sum_{c} P(\text{opens }3 \mid \text{car}=c)\,P(\text{car}=c)} = \frac{\tfrac12\cdot\tfrac13}{\tfrac12\cdot\tfrac13 + 1\cdot\tfrac13 + 0\cdot\tfrac13} = \frac13`}
          where={[
            [String.raw`P(\text{car}=1)`, "the chance the car is behind door 1, before you see anything"],
            [String.raw`P(\ldots \mid \ldots)`, "the chance of the left part, once you know the right part"],
            [String.raw`\textstyle\sum_c`, "add over all three car places c"],
          ]}
        >
          <strong>In words:</strong> car behind door 1 and door 3 opens: ½ × ⅓ = 1/6. All ways door 3 can open: 1/6 + 1/3 + 0 = 1/2. Your door gets
          1/6 ÷ 1/2 = 1/3. So door 2 gets 2/3.
        </Formula>
        <p>
          Why is door 2 ahead? If the car is behind door 2, the host <em>must</em> open door 3. If it is behind door 1, he opens door 3 only half the
          time. So seeing door 3 open fits “car behind 2” twice as well.
        </p>
        <Callout kind="note" title="Going deeper: the usual names">
          <p>
            The chance before you look is the <strong>prior</strong>. The chance of what you saw, for one car place, is the{" "}
            <strong>likelihood</strong>: 1/2 for door 1, 1 for door 2. The updated chance is the <strong>posterior</strong>: 1/3 and 2/3.
          </p>
        </Callout>
        <p>Here is a new twist. The host no longer knows where the car is. Guess first, then check it in the tree below.</p>
        <QuickCheck
          kind="predict"
          question="The host opens one of the two other doors completely at random. It happens to show a goat. Now what is P(switching wins)?"
          options={["2/3, same as before", "1/2", "1/3", "It can't be computed"]}
          answer={1}
          explanation={
            <>
              A random host opens door 3 and shows a goat half the time if the car is behind door 1. The same is true for door 2. For door 3 it never
              happens. Both places fit equally well, so they stay level: 1/2 each. You saw the same thing, but the host&apos;s rule was different. The
              clue is in the rule, not in the goat.
            </>
          }
        />
        <p>
          In this picture of all the cases, choose the host and what you saw. Thicker branches are more likely. Watch which endings stay bright.
        </p>
        <MontyTree />
      </Section>

      <Section id="variants" title="Other host rules interviewers ask about" eyebrow="Advanced">
        <p>
          Change the host&apos;s rule and the answer can change. In the table, “|” means “given that”. So the middle column is the chance switching
          wins, given that you saw a goat.
        </p>
        <CompareTable
          head={["Host's rule", "P(switch wins | goat shown)", "Why"]}
          rows={[
            ["Knows, always opens a goat door, picks at random when free (the usual game)", "2/3", "He can always show a goat, so it says nothing about your door"],
            ["Opens a random other door (called “Monty Fall”)", "1/2", "A goat is equally likely to appear if the car is yours or behind the other closed door"],
            ["You picked door 1, he opened door 3. When free, he opens 3 with chance q", "1/(1+q)", "If he likes door 3 anyway, seeing it open is a weaker clue"],
            ["Offers a switch only if you picked the car (“Monty from Hell”)", "0", "The offer itself tells you that you hold the car"],
            ["Offers a switch only if you picked a goat (“Angelic Monty”)", "1", "The offer tells you that you are wrong"],
            ["n doors, he knows, opens k goat doors, you switch to a random closed door", "(n−1) / (n(n−k−1))", "Your pick keeps 1/n. The other (n−1)/n is shared by n−k−1 doors"],
          ]}
        />
        <p>Check the last row with real numbers.</p>
        <ul>
          <li>n = 3 doors, k = 1 opened: 2 ÷ (3 × 1) = 2/3.</li>
          <li>n = 100 doors, k = 98 opened: 99 ÷ (100 × 1) = 99/100.</li>
        </ul>
        <Callout kind="note" title="Going deeper: switching beats staying with n doors">
          <p>
            Switching beats staying (1/n) whenever a knowing host opens at least one goat door. That is because{" "}
            <Tex>{String.raw`\frac{n-1}{n(n-k-1)} > \frac1n \iff k \ge 1`}</Tex>. The sign <Tex>{String.raw`\iff`}</Tex> means “exactly when”.
          </p>
        </Callout>
      </Section>

      <Section id="under-pressure" title="Saying it in an interview" eyebrow="In practice">
        <p>Use these four steps, in this order.</p>
        <StepsList
          items={[
            { title: "State the host's rules", body: "“I assume the host knows where the car is. He always opens a goat door and always offers the switch. With two goats, he picks at random.” Many people skip this step." },
            { title: "Give the one-line reason", body: "“My first pick is right 1/3 of the time, and the host can always show a goat. So staying wins 1/3 and switching wins 2/3.”" },
            { title: "Back it up", body: "Show Bayes' rule (chance 1 for a forced host against 1/2 for a free one). Or use 100 doors, where 98 goats are opened." },
            { title: "Offer the twist", body: "“If the host opened doors at random, it would be 50/50.” This shows you know why, not only what." },
          ]}
        />
        <Trap
          title="“two doors are left, so it is 50/50”"
          wrong="Door 1 and door 2 are closed. Two choices, so each has 1/2."
          right="Door 1 has 1/3 and door 2 has 2/3, when the host knows and always shows a goat."
          why="Two choices need not be equally likely. They are equal only if the process treats both doors the same. Here the host avoided the car on purpose."
        />
        <Trap
          title="“a goat was shown, so the host's rule does not matter”"
          wrong="I saw a goat behind door 3, so the answer is 2/3 whoever opened it."
          right="Knowing host: switching wins 2/3. Random host who happened to show a goat: 1/2."
          why="The clue comes from how the door was chosen. A blind host could have shown the car."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Usual game: chance that staying wins? That switching wins?", back: "Stay 1/3, switch 2/3. The host knows, always shows a goat, and always offers the switch." },
            { front: "Three cups, one coin. Cup 1 alone, or cups 2 and 3 together?", back: "Cup 1 wins 1 of 3. Cups 2 and 3 win 2 of 3. Switching doors is like taking both other doors." },
            { front: "n doors, host opens all but one other. Chance that switching wins?", back: "(n − 1) ÷ n. With 100 doors that is 99/100." },
            { front: "Why does seeing a goat leave your door at 1/3?", back: "A knowing host can always show a goat, wherever the car is. So it tells you nothing new about your own door." },
            { front: "Why is the other closed door better than yours?", back: "You picked yours blindly. The host had to avoid the car when choosing what to leave closed." },
            { front: "Two doors left. So is it always 50/50?", back: "No. Two choices are not always equally likely. In the usual game it is 1/3 against 2/3." },
            { front: "A random host happens to show a goat. Still 2/3?", back: "No, 1/2. A blind host could have shown the car. The rule decides the answer." },
            { front: "You picked 1, he opened 3. When free, he opens 3 with chance q = 1. Switch wins?", back: "1 ÷ (1 + q) = 1/2. Seeing door 3 open is then a weaker clue." },
          ]}
        />
        <Connections
          items={[
            { href: "/puzzles/airplane-seat", title: "The airplane seat", why: "Another puzzle where the first guess feels right and needs a careful count." },
            { href: "/puzzles/birthday-paradox", title: "The birthday paradox", why: "Count all the cases, because the gut answer is far off." },
            { href: "/puzzles/coin-flip-sequences", title: "Coin flip sequences", why: "Choices that look equal turn out not to be." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Answer", body: "Switch. With the usual host, staying wins 1/3 and switching wins 2/3." },
            { title: "One line", body: "Switching wins exactly when your first pick was wrong. That happens 2/3 of the time." },
            { title: "Bayes' rule", body: "The host opens door 3 with chance 1/2 if the car is yours, and 1 if it is behind door 2. So 1/3 against 2/3." },
            { title: "The host's rule decides", body: "Random host: 1/2. Host who likes door 3 (q): 1/(1+q). Hell or Angel host: 0 or 1." },
            { title: "Scale it", body: "n doors, host opens n−2 goats: switching wins (n−1)/n." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain why switching wins 2/3 of the time, in one or two sentences.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> switching wins whenever your first pick was wrong.
                </p>
                <p>
                  Your first pick is the car with probability 1/3. A knowing host can always open a goat door, so that 1/3 does not change. The other
                  case, a goat first, has probability 2/3, and then switching wins.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Two doors are left. Why isn't it 50/50?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the two doors were not treated the same way.
                </p>
                <p>
                  You chose your door before you had any clue. The other one is the door the host <em>chose not to open</em>, while he had to avoid the
                  car. Two options are equally likely only when the process treats them alike (this is called <strong>symmetry</strong>).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "The host opens a door at random (he doesn't know where the car is) and it shows a goat. Should you switch?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it does not matter, each closed door has 1/2.
                </p>
                <p>
                  P(goat at door 3 | car behind 1) = 1/2, and P(goat at door 3 | car behind 2) = 1/2. So the two places stay level. In a simulation, you
                  throw away the third of games where the host shows the car. In the rest, staying and switching tie.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When the host has a choice, he opens door 3 with probability q. You picked door 1 and he opened door 3. What's P(switch wins)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is 1/(1+q), so switching is never worse than staying.
                </p>
                <p>
                  P(opens 3 | car 1) = q and P(opens 3 | car 2) = 1. Bayes&apos; rule gives door 2: (1 · 1/3) / (q/3 + 1/3) = 1/(1+q). With q = 0 he
                  opens 3 only when forced, so the answer is 1. With q = 1 it is 1/2. A fair coin, q = 1/2, gives the usual 2/3.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "With n doors, the host opens k goat doors and you switch to one of the remaining closed doors at random. What's your win probability?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is (n−1) / (n(n−k−1)).
                </p>
                <p>
                  The host knows where the car is. Your door has 1/n. The other n − 1 doors share (n−1)/n. After k goats are opened, that share sits on
                  n − k − 1 closed doors, equally. Check: n = 3, k = 1 gives 2/3. With k = n − 2 it gives (n−1)/n.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Bertrand's box: three boxes hold two gold coins, two silver coins, and one of each. You draw a random coin from a random box and it's gold. What's the chance the other coin in that box is gold?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> 2/3, not 1/2.
                </p>
                <p>
                  There are three gold coins you could have drawn, all equally likely. Two of them are in the gold-gold box. With Bayes&apos; rule: that
                  box gives gold with chance 1, the mixed box with chance 1/2, so the odds are 2 to 1. It has the same shape as Monty Hall: what you saw
                  is twice as likely in one case.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A host only offers the switch when he wants to. Can you still say 'always switch'?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, because the offer itself can be a clue.
                </p>
                <p>
                  Suppose his offer depends on whether you picked the car. A “Monty from Hell” offers only when you hold the car, so switching always
                  loses. An “angelic” host offers only when you are wrong, so switching always wins. The 2/3 answer needs a host who <em>always</em>{" "}
                  opens a goat door and offers the switch. Say this without being asked. It shows that you understand the answer.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
