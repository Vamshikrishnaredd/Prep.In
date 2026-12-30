import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { OrderSampler, TaxiOrders, TeamBuilder } from "./widgets/shapley-values";

/** The six orders as bars (₹420 = 210 units). Each part is what one rider added. The last bar is the average. */
function SixOrdersPicture() {
  // [label, parts as [width, colour]]
  const bars: [string, [number, string][]][] = [
    ["A R M", [[30, "#2563eb"], [30, "#ea580c"], [150, "#7c3aed"]]],
    ["A M R", [[30, "#2563eb"], [180, "#7c3aed"]]],
    ["R A M", [[60, "#ea580c"], [150, "#7c3aed"]]],
    ["R M A", [[60, "#ea580c"], [150, "#7c3aed"]]],
    ["M A R", [[210, "#7c3aed"]]],
    ["M R A", [[210, "#7c3aed"]]],
    ["mean", [[10, "#2563eb"], [25, "#ea580c"], [175, "#7c3aed"]]],
  ];
  return (
    <svg
      viewBox="0 0 260 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Six bars of the same length, one for each order of getting in, split differently between three riders. A seventh bar shows the average split."
    >
      {bars.map(([label, parts], row) => {
        const y = 6 + row * 20 + (row === 6 ? 6 : 0);
        return (
          <g key={label}>
            <text x={36} y={y + 11} fontSize={10} textAnchor="end" fill="#52525b" fontWeight={row === 6 ? 700 : 400}>
              {label}
            </text>
            {parts.map(([w, colour], k) => (
              <rect key={colour} x={42 + parts.slice(0, k).reduce((s, p) => s + p[0], 0)} y={y} width={w} height={14} fill={colour} />
            ))}
          </g>
        );
      })}
      <text x={42} y={164} fontSize={10} fill="#2563eb">
        Asha 20
      </text>
      <text x={100} y={164} fontSize={10} fill="#ea580c">
        Ravi 50
      </text>
      <text x={252} y={164} fontSize={10} textAnchor="end" fill="#7c3aed">
        Meena 350
      </text>
    </svg>
  );
}

export default function ShapleyValues() {
  return (
    <>
      <Lead>
        <p>
          Three friends share one taxi home. They live along the same road, at different distances. The taxi costs ₹420 by the end. How much should each
          friend pay, so that nobody can call it unfair?
        </p>
        <p>
          The same question comes up when a computer model says no to a loan. Four facts about the person went in, and one number came out. How much of
          that number is each fact&apos;s doing? One old idea answers both: let them join one at a time, note what each one adds, and average.
        </p>
      </Lead>

      <BigIdea
        hook="Let everyone join one at a time, note what each one adds, then average over every possible order."
        because="What you add depends on who is already there. Averaging over all orders means nobody gains or loses from the place in the queue."
        mnemonic="Join, note, average."
      >
        <SixOrdersPicture />
      </BigIdea>

      <Section id="by-hand" title="Three friends, one taxi" eyebrow="Start here">
        <p>
          Riding alone, Asha would pay ₹60, Ravi ₹120 and Meena ₹420. A shared taxi costs as much as its farthest rider. So one taxi for all three costs
          ₹420.
        </p>
        <QuickCheck
          kind="predict"
          question="What is a fair share of the ₹420 for Asha, who lives nearest?"
          options={["₹140: split it equally", "₹60: the price of Asha's own ride", "₹20", "₹0: the taxi was going that way anyway"]}
          answer={2}
          explanation="₹20. An equal split charges Asha more than a ride alone would cost. ₹60 gives Asha no gain from sharing. The count below shows where ₹20 comes from."
        />
        <p>
          Let the friends get in one at a time. Each time, write down how much the fare <strong>goes up</strong>. Suppose Asha gets in first, then Ravi,
          then Meena:
        </p>
        <StepsList
          items={[
            { title: "Asha gets in", body: "The fare goes from ₹0 to ₹60. Asha adds ₹60." },
            { title: "Ravi gets in", body: "The fare goes from ₹60 to ₹120. Ravi adds ₹60." },
            { title: "Meena gets in", body: "The fare goes from ₹120 to ₹420. Meena adds ₹300." },
          ]}
        />
        <p>
          But these amounts depend on the order. If Meena gets in first, Meena adds all ₹420 and the others add nothing.
          So do every order. Three people can line up in 6 ways.
        </p>
        <CompareTable
          head={["Order", "Asha", "Ravi", "Meena"]}
          rows={[
            ["A, R, M", "60", "60", "300"],
            ["A, M, R", "60", "0", "360"],
            ["R, A, M", "0", "120", "300"],
            ["R, M, A", "0", "120", "300"],
            ["M, A, R", "0", "0", "420"],
            ["M, R, A", "0", "0", "420"],
            ["Average", "20", "50", "350"],
          ]}
          caption="What each friend adds, in ₹. A = Asha, R = Ravi, M = Meena. Every row adds up to 420."
        />
        <p>
          Asha&apos;s column is 60 + 60 + 0 + 0 + 0 + 0 = 120, and 120 ÷ 6 = <strong>₹20</strong>. Ravi pays <strong>₹50</strong> and Meena pays{" "}
          <strong>₹350</strong>. Together that is exactly ₹420.
        </p>
        <p>
          Press through the orders below. Watch who adds what, and how the averages settle. Then move the stops and see the shares change.
        </p>
        <TaxiOrders />
        <Callout kind="note" title="Going deeper: a shortcut that only works for the taxi">
          <p>
            Cut the road into pieces. All three use the first ₹60, so each pays ₹20 of it. Ravi and Meena use the next ₹60, so each pays ₹30. Meena
            alone uses the last ₹300. That gives 20, 50 and 350 again. Game theorists call this the airport problem (who pays for a runway), studied by
            Littlechild and Owen in 1973. Most games have no such shortcut.
          </p>
        </Callout>

        <SubHeading>Now give the parts their names</SubHeading>
        <p>
          This way of sharing comes from <strong>game theory</strong>, the maths of people whose results depend on each other. A “game” here is any job
          done together that ends in one number.
        </p>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A friend", "player", "i"],
            ["The set of friends already in the taxi", "coalition, or team", "S"],
            ["The fare for that set", "value function", "v(S)"],
            ["How much the fare goes up when one gets in", "marginal contribution", "v(S ∪ {i}) − v(S)"],
            ["The average over all orders: 20, 50, 350", "Shapley value", "φ (say “phi”)"],
            ["The fare with nobody in: ₹0", "base value", "v(∅)"],
          ]}
        />
        <p>
          The sign ∪ means “joined by”, so S ∪ {"{i}"} is the team after i gets in. The sign ∅ means the empty team. The method is named after Lloyd
          Shapley, who published it in 1953.
        </p>
      </Section>

      <Section id="model" title="The same game, with a loan model" eyebrow="Core">
        <p>
          A small bank has a <strong>model</strong>: a rule learned from past data. It reads four facts about a person and returns the chance that a
          loan is repaid. It approves at 50% or more. The bank, the model and the people are all made up.
        </p>
        <p>
          Asha, the applicant, earns ₹42k a month. 44% of that already goes to other loans (the <strong>debt load</strong>). Asha has 6 years of credit
          history and 1 late payment. The model says <strong>38.6%</strong>, so the loan is refused. Why?
        </p>
        <p>Play the taxi game again, with new actors:</p>
        <CompareTable
          head={["In the taxi", "In the loan model"]}
          rows={[
            ["The three friends", "The four facts about Asha. Each fact is called a feature."],
            ["The fare", "The model's answer"],
            ["Who is in the taxi", "Which facts the model is allowed to know"],
            ["The empty taxi: ₹0", "No facts known: the average answer, 55.7%"],
            ["The full taxi: ₹420", "All four facts known: Asha's answer, 38.6%"],
          ]}
        />
        <p>
          But a model cannot run with a blank box. So what does “not knowing Asha&apos;s income” mean? We borrow. Take another past applicant, keep the
          facts we know from Asha, and fill the unknown ones from that applicant. Ask the model. Repeat with all 240 applicants and average the answers.
          That average is the value of the team. The 240 rows we borrow from are called the <strong>background data</strong>.
        </p>
        <Callout kind="example" title="One team, by the recipe">
          <p>
            The team is {"{debt}"}: we only know Asha&apos;s debt load of 44%. Give each of the 240 applicants a debt load of 44%, leave their other
            facts alone, and average the model&apos;s answers. You get 37.4%. Knowing only the debt, the answer fell 18.3 points from 55.7%. A{" "}
            <strong>point</strong> here means one percentage point.
          </p>
        </Callout>
        <QuickCheck
          kind="predict"
          question="Added to an empty team, Asha's credit history lifts the answer by 3.9 points. If the model already knows the debt load, what does history add?"
          options={["Still 3.9: it is the same history", "About 2.1", "About 7.8, twice as much", "Nothing at all"]}
          answer={1}
          explanation="About 2.1. A fact has no single effect. What it adds depends on which facts are already known. Try it below: pick “history” and compare the eight bars."
        />
        <p>
          Switch facts on and off and read the team&apos;s value. Then pick one fact and see how much it adds to each team that does not have it.
        </p>
        <TeamBuilder />
        <p>
          Why does the same fact add different amounts? Two reasons. First, the model turns its inner score into a chance with an S-shaped curve, so the
          same push moves the chance by different amounts in different places. Second, inside this model late payments hurt more when the history is
          short. When two facts change each other&apos;s effect like this, we call it an <strong>interaction</strong>. Look at “late pay”: it takes 2.2
          points when only debt is known, and 1.8 when history is known too.
        </p>
        <p>
          So we average over all orders, as before. Four facts can join in 24 orders. The averages are Asha&apos;s Shapley values:
        </p>
        <CompareTable
          head={["Step", "Points", "Answer"]}
          rows={[
            ["Base value", "", "55.7%"],
            ["Income", "+1.3", "56.9%"],
            ["Debt load", "−20.0", "37.0%"],
            ["History", "+3.3", "40.3%"],
            ["Late payment", "−1.7", "38.6%"],
          ]}
          caption="Each answer is the running total, rounded. It starts at the average and ends at Asha's answer."
        />
        <p>
          Read it like this: “compared with the average, the debt load is what pulls Asha&apos;s chance down, by about 20 points.” It describes what the{" "}
          <strong>model</strong> does with the facts. It does not say that debt makes Asha fail to repay.
        </p>
      </Section>

      <Section id="formula" title="The same average, as a formula" eyebrow="Core">
        <p>
          Writing out every order is slow, and many orders repeat the same work. In the taxi, the orders “Asha, Ravi, Meena” and “Ravi, Asha, Meena” give
          Meena the same ₹300. Both times, the team already inside is {"{Asha, Ravi}"}. So count each team once, and weigh it by how often it happens.
        </p>
        <Formula
          label="Shapley value of player i"
          tex={String.raw`\phi_i = \sum_{S \subseteq N \setminus \{i\}} \frac{|S|!\,(n-|S|-1)!}{n!}\,\Big(v(S \cup \{i\}) - v(S)\Big)`}
          where={[
            [String.raw`\phi_i`, "the Shapley value of player i"],
            [String.raw`N,\ n`, "all the players, and how many there are"],
            [String.raw`S \subseteq N \setminus \{i\}`, "every team that can be formed without i"],
            [String.raw`|S|`, "how many are in team S"],
            [String.raw`!`, "factorial: 3! = 3 × 2 × 1 = 6, and 0! = 1"],
            [String.raw`\textstyle\sum`, "add this up over all those teams"],
          ]}
        >
          <strong>In words:</strong> for every team without you, take what you add to it. Multiply by the share of orders in which exactly this team is
          already in the taxi when you get in. Add it all up. For Meena: 2/6 × 420 + 1/6 × 360 + 1/6 × 300 + 2/6 × 300 = 350.
        </Formula>
        <p>
          Check one weight. How often is exactly {"{Asha}"} inside when Meena gets in? Only in the order Asha, Meena, Ravi: 1 order out of 6. The
          formula agrees. With |S| = 1 and n = 3 it gives 1! × 1! ÷ 3! = <strong>1/6</strong>.
        </p>
        <p>
          With Asha&apos;s four facts, the weights are 1/4 for the empty team, 1/12 for each team of one or two, and 1/4 for the team of all three
          others. For the debt load that gives −20.0: between −18.3 (debt joins first) and −21.8 (debt joins last).
        </p>
        <Trap
          title="“a share is what you add when you join last”"
          wrong="Join last and see: Asha adds ₹0, Ravi adds ₹0, Meena adds ₹300. That explains only ₹300 of the ₹420."
          right="Average over every order: ₹20 + ₹50 + ₹350 = ₹420."
          why="“Remove one thing and see the drop” looks at only one team per player. It misses what players share, so the parts need not add up to the total."
        />
        <CodeBlock
          title="Exact Shapley values for the taxi"
          code={`from itertools import permutations

alone = {"Asha": 60, "Ravi": 120, "Meena": 420}

def fare(team):                       # the value function v(S)
    return max((alone[name] for name in team), default=0)

orders = list(permutations(alone))    # every order of getting in
shapley = {name: 0.0 for name in alone}

for order in orders:
    team = []
    for name in order:
        added = fare(team + [name]) - fare(team)   # marginal contribution
        shapley[name] += added / len(orders)       # average over orders
        team.append(name)

print({name: round(value, 2) for name, value in shapley.items()})
print(round(sum(shapley.values()), 2))`}
          output={`{'Asha': 20.0, 'Ravi': 50.0, 'Meena': 350.0}
420.0`}
          highlightLines={[14, 15]}
        />
      </Section>

      <Section id="fairness" title="Why this split and no other?" eyebrow="Core">
        <p>
          You could invent many ways to share a bill. So agree first on what “fair” means. Here are four rules that most people accept. In textbooks they
          are called the <strong>axioms</strong> (rules taken as the starting point).
        </p>
        <CompareTable
          head={["Rule", "In plain words", "Taxi example"]}
          rows={[
            ["Efficiency", "The shares add up to the total (minus the base).", "20 + 50 + 350 = 420."],
            ["Symmetry", "Two players who always add the same get the same share.", "Two friends who live at the same stop pay the same."],
            ["Dummy (null player)", "A player who never adds anything gets nothing.", "A friend whose stop is where the taxi waits (₹0 alone) pays ₹0."],
            [
              "Additivity",
              "Score two games separately, then add. You get the score of the combined game.",
              "Add a ₹30 toll that all share: each pays ₹10 more, so 30, 60 and 360.",
            ],
          ]}
        />
        <p>
          Shapley proved in 1953 that <strong>only one</strong> way of sharing obeys all four rules: the Shapley value. That is the reason people trust
          it. If you accept the rules, you have no other choice.
        </p>
        <Callout kind="note" title="Going deeper: what each rule buys you in a model">
          <p>
            Efficiency means an explanation has no missing part: base value + all Shapley values = the model&apos;s answer. Dummy means a feature the
            model ignores gets exactly 0 (with the fill-in recipe on this page). Additivity means that for a model that is a sum of parts, such as a
            forest that averages many trees, you can explain each part and combine the results.
          </p>
        </Callout>
      </Section>

      <Section id="cost" title="The price: too many teams" eyebrow="Core">
        <p>
          Each fact is either in a team or out: 2 choices. So n facts give 2 × 2 × … × 2 = <strong>2ⁿ teams</strong>. And each team needs the model to
          be run on every background row.
        </p>
        <CompareTable
          head={["Facts (n)", "Teams (2ⁿ)"]}
          rows={[
            ["4", "16"],
            ["10", "1,024"],
            ["30", "1,073,741,824"],
          ]}
          caption="Thirty facts already mean about a billion teams."
        />
        <p>
          Real tools therefore avoid the full count. One way is <strong>sampling</strong>: pick random orders, note what each fact adds, and average.
          The answer is an estimate that gets closer as you add orders. Other ways are <strong>shortcuts</strong> that use the inside of a certain kind of
          model, such as trees. The next lesson, on SHAP (a popular Python library for this), is about these.
        </p>
        <p>
          Below, add random orders and watch the averages close in on the exact values. You can pick Asha, or two other applicants who happen to be
          called Ravi and Meena, like the friends in the taxi. Then push the slider and watch 2ⁿ explode.
        </p>
        <OrderSampler />
        <QuickCheck
          question="You estimate with 100 random orders and want the random error to be about half as big. How many orders do you need?"
          options={["200", "400", "1,000", "2ⁿ, there is no other way"]}
          answer={1}
          explanation="About 400. The typical error of an average shrinks with the square root of the number of samples. To halve the error, use four times as many orders."
        />
      </Section>

      <Section id="limits" title="What a Shapley value does not tell you" eyebrow="Advanced">
        <p>The rules make the split fair. They do not make it mean everything you might hope.</p>
        <p>
          <strong>It depends on how you fill in the unknown facts.</strong> We took them from other applicants and glued them to Asha&apos;s known facts.
          This ignores how facts go together. In real life, older people tend to earn more and have longer histories. Gluing can build a person who
          hardly exists, and the model has to guess about them. Another choice is to borrow only from applicants who resemble Asha on the known facts.
          That gives different numbers. Also, a different background group (say, only approved applicants) changes the base and every share.
        </p>
        <Callout kind="note" title="Going deeper: the two names for the two choices">
          <p>
            Filling unknown facts from the whole background, as here, gives the <strong>marginal</strong> (often called <strong>interventional</strong>)
            value function, E[f(x<sub>S</sub>, X<sub>rest</sub>)]. Here E[·] means “the average of” and f is the model. Borrowing only from similar rows
            gives the <strong>conditional</strong> value function, E[f(X) | X<sub>S</sub> = x<sub>S</sub>], where | means “given that”. The first stays
            faithful to the model: an unused feature gets 0. The second respects how the data hang together, but it can give credit to a feature the
            model never reads, because that feature hints at one it does read.
          </p>
        </Callout>
        <p>
          <strong>It is not “delete the feature and retrain”.</strong> The model stays exactly as it is. A new model trained without debt load could
          lean on other facts instead.
        </p>
        <p>
          <strong>It is not cause and effect.</strong> It does not promise what happens to Asha after paying off a loan. To answer “what would change
          the decision?”, change the fact and ask the model again. For example, the model approves Asha if the debt load falls from 44% to 39%.
        </p>
        <Trap
          title="“debt is −20 points, so removing the debt adds 20 points”"
          wrong="Asha's debt load has a Shapley value of −20.0, so with no other loans Asha's chance is exactly 38.6 + 20.0 = 58.6%."
          right="−20.0 is Asha's debt compared with the background debt loads, averaged over teams. To know the chance at a new debt load, run the model: with no other loans it says 76.7%, not 58.6%."
          why="A Shapley value splits today's answer. It is not a forecast for a different input."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How do you find a Shapley value by hand?", back: "Let players join one at a time, note what each adds, and average that over every possible order." },
            { front: "The weight of a team S in the formula?", back: "|S|! × (n − |S| − 1)! ÷ n!\nIt is the share of orders in which exactly S is already there when you join." },
            { front: "How many teams do n features have?", back: "2ⁿ. So 4 features give 16, 10 give 1,024 and 30 give about a billion." },
            {
              front: "Why average over all orders, not use one?",
              back: "What a player adds depends on who is already there. One order would reward or punish a player for its place in the queue.",
            },
            {
              front: "Why pick the Shapley value over other ways of sharing?",
              back: "It is the only split with all four: efficiency (adds up), symmetry, dummy (no help, no share) and additivity. Shapley, 1953.",
            },
            {
              front: "A feature's value is −20. Does removing and retraining cost 20 points?",
              back: "No. It splits this model's answer for this row, against a background. A retrained model can lean on other features.",
            },
            {
              front: "Is a Shapley value a fixed fact about the model and the person?",
              back: "No. It also depends on the background data and on how unknown features are filled in. Change these and the values change.",
            },
            { front: "Alone: ₹100 and ₹300, one shared taxi. Fair shares?", back: "Two orders. First adds 100 or 0, average ₹50. Second adds 200 or 300, average ₹250. Total ₹300." },
          ]}
        />
        <Connections
          items={[
            { href: "/interpretability/shap", title: "SHAP in practice", why: "The same values for real models, with fast methods and plots." },
            { href: "/interpretability/lime", title: "LIME", why: "Another way to explain one answer: fit a simple model near that person." },
            { href: "/interpretability/pdp-ice-ale", title: "PDP, ICE and ALE", why: "The same trick of swapping in values and averaging the model's answers." },
            { href: "/interpretability/feature-importance", title: "Feature importance", why: "Which features matter across all people, not for one person." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The recipe", body: "Join one at a time, record the marginal contribution, average over all n! orders." },
            { title: "The formula", body: "Sum over teams without i: |S|!(n−|S|−1)!/n! × [v(S ∪ {i}) − v(S)]." },
            { title: "In a model", body: "Players are features, v(S) is the average prediction when only S is known, the base value is the average prediction." },
            { title: "Adds up", body: "Base value + all Shapley values = the model's answer for this row." },
            { title: "Four axioms", body: "Efficiency, symmetry, dummy, additivity. Only the Shapley value satisfies all of them." },
            { title: "Cost and limits", body: "2ⁿ teams, so sample or use model-specific shortcuts. Depends on the background data. Not causal." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain Shapley values to a non-technical manager.",
            a: (
              <p>
                <strong>In short:</strong> they are a fair way to split one result among the things that produced it. Start from the model&apos;s average
                answer. Reveal the facts about this person one at a time and note how far each moves the answer. Do it in every order and average. The
                moves add up exactly to the gap between the average answer and this person&apos;s answer.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What are the players, the value function and the base value when explaining a model?",
            a: (
              <p>
                The players are the features of one row. The value v(S) is the expected model output when only the features in S are fixed to this
                row&apos;s values, and the others are averaged over background data. The base value is v(∅), the average output over that background.
                Efficiency then gives: f(x) = base value + Σφ<sub>i</sub>, where f(x) is the model&apos;s output for this row.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Name the four axioms and say why they matter.",
            a: (
              <p>
                <strong>Efficiency:</strong> the values sum to v(N) − v(∅). <strong>Symmetry:</strong> players with equal marginal contributions to every
                coalition get equal values. <strong>Dummy:</strong> a player that never changes v gets 0. <strong>Additivity:</strong> the values for
                v + w are the values for v plus the values for w. The Shapley value is the unique allocation satisfying all four, so the attribution is
                not an arbitrary design choice. The choice of v still is.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why is exact computation expensive, and how is it approximated?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the number of teams doubles with every feature.
                </p>
                <p>
                  Exact computation needs v(S) for all 2ⁿ subsets, and each v(S) averages over the background rows. Permutation sampling draws random
                  orders and averages marginal contributions: it is unbiased, its error shrinks like 1/√m for m orders, and each order&apos;s
                  contributions already add up to f(x) − base when the same background is used. Kernel SHAP instead fits a weighted linear model over
                  sampled subsets. Tree SHAP uses the tree structure to compute values exactly in polynomial time.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "For f(x) = w₁x₁ + w₂x₂ + b, what is the Shapley value of x₁ with the marginal value function?",
            a: (
              <p>
                φ₁ = w₁ × (x₁ − E[x₁]), where E[x₁] is the average of x₁ in the background data. With no interaction, x₁ adds the same amount to every
                team, so the average over orders is that amount. Example: w₁ = 3, x₁ = 5 and an average of 2 give φ₁ = 9.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Two features are highly correlated. What happens to their Shapley values?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the credit is divided between them in a way that depends on your choices, so read them with care.
                </p>
                <p>
                  With the marginal value function, you evaluate the model on combinations that barely occur in the data, so you rely on its
                  extrapolation. Credit follows what the model actually reads: if it uses only one of two copies, the other gets 0. With the conditional
                  value function, both copies share the credit even if the model reads only one, and estimating the conditional distribution is hard.
                  Common practice: state which one you used, and consider grouping correlated features into one player.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A loan officer says: “The Shapley value for income is +1.3, so income hardly matters for this model.” Do you agree?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no. It only says that this person&apos;s income moved this answer little, compared with the background.
                </p>
                <p>
                  A Shapley value is local (one row) and relative (to the base value). Someone with a typical income gets a small value even if income is
                  important in general. In this example, Ravi&apos;s high income is worth +11.1 points and Meena&apos;s low one −8.4. For a global view,
                  compute values for many rows and look at the mean absolute value per feature.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
