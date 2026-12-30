import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AnchorRule, CheapestYes, CounterfactualMap, WhatIf } from "./widgets/counterfactuals";

/** A person on the "no" side of a line, with a short step and a long step to the "yes" side. */
function ShortestStepPicture() {
  return (
    <svg
      viewBox="0 0 260 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A dot on the refused side of a line. A short arrow and a long arrow both reach the approved side; the short one is better."
    >
      <polygon points="10,10 250,10 250,60 10,150" fill="#2563eb" opacity={0.14} />
      <polygon points="10,150 250,60 250,170 10,170" fill="#dc2626" opacity={0.14} />
      <line x1={10} y1={150} x2={250} y2={60} stroke="#71717a" strokeWidth={2.5} />
      <line x1={110} y1={145} x2={95} y2={105} stroke="#16a34a" strokeWidth={4} />
      <polygon points="92,97 103,108 91,112" fill="#16a34a" />
      <line x1={110} y1={145} x2={216} y2={55} stroke="#a1a1aa" strokeWidth={2} strokeDasharray="5 4" />
      <circle cx={110} cy={145} r={6} fill="#18181b" />
      <text x={120} y={160} fontSize={12} fill="#52525b">
        you: no
      </text>
      <text x={92} y={96} fontSize={12} textAnchor="end" fill="#15803d">
        smallest change
      </text>
      <text x={244} y={48} fontSize={12} textAnchor="end" fill="#52525b">
        a longer way
      </text>
      <text x={18} y={30} fontSize={12} fill="#1d4ed8">
        yes side
      </text>
    </svg>
  );
}

export default function Counterfactuals() {
  return (
    <>
      <Lead>
        <p>
          You missed the pass mark by three marks. You could ask your teacher, “Why did I fail?” and get a long list of weak points. Or you could ask,
          “What would I have needed to pass?” The answer is short: “Three more marks. One more correct question in part B would have done it.”
        </p>
        <p>
          A model that says no to a person can answer the same second question. It searches for the <em>smallest change</em> in the person&apos;s facts
          that would have turned the no into a yes.
        </p>
      </Lead>

      <BigIdea
        hook="Do not ask only why the answer was no. Ask for the nearest person who got a yes, and read off what is different."
        because="A model is a rule you can question again and again. Change the facts, ask again, and keep the cheapest change that crosses the line."
        mnemonic="Counterfactual: what to CHANGE. Anchor: what HOLDS the answer."
      >
        <ShortestStepPicture />
      </BigIdea>

      <Section id="by-hand" title="Asha asks: what would I have needed?" eyebrow="Start here">
        <p>
          A small bank has a loan model. The model, the bank and the people are made up. The model looks at four facts and returns the chance that the
          loan is repaid. The bank says yes at 50% or more. Here is Asha:
        </p>
        <CompareTable head={["Income", "Debt load", "History", "Late"]} rows={[["₹42k", "44%", "6 years", "1"]]} />
        <p>
          Income is per month. <strong>Debt load</strong> is the share of income that already goes to other loans. <strong>History</strong> is years
          since the first loan or card. <strong>Late</strong> is payments missed in the last two years. The model gives Asha <strong>38.6%</strong>: a
          no.
        </p>
        <p>
          Now play “what if”. Change one fact, keep the other three, and ask the model again. You may pay loans off, earn more, wait for your history to
          grow, or wait until the late payment is too old to count.
        </p>
        <QuickCheck
          kind="predict"
          question="You may change only one fact. Which one can never get Asha to 50%, however far you push it?"
          options={["Debt load", "Income", "Late payments", "Years of credit history"]}
          answer={3}
          explanation="Credit history. Even with 20 years, the model says 47.5%. The model stops giving extra credit after 8 years. The table below shows each try."
        />
        <CompareTable
          head={["Change", "New answer", "Enough?"]}
          rows={[
            ["Debt 44 → 40", "49.7%", "No, so close"],
            ["Debt 44 → 39", "52.7%", "Yes"],
            ["Income 42 → 65", "50.3%", "Yes"],
            ["Late 1 → 0", "53.7%", "Yes"],
            ["History 6 → 20", "47.5%", "No"],
          ]}
          caption="Each row changes one fact and leaves the other three as they were."
        />
        <p>
          Three single changes work. But which is the <em>easiest</em>? “₹23k more a month” and “5 points less debt” are in different units. To compare
          them, divide each change by the <strong>typical spread</strong> of that fact: how far people usually sit from the average. In our 240 past
          applicants the spread is about ₹20.5k for income, 13.8 points for debt load, 4 years for history and 1 for late payments. Call the result the{" "}
          <strong>cost</strong> of the change.
        </p>
        <CompareTable
          head={["Change", "Sum", "Cost"]}
          rows={[
            ["Income +₹23k", "23 ÷ 20.5", "1.12"],
            ["Late −1", "1 ÷ 1.0", "1.00"],
            ["Debt −5", "5 ÷ 13.8", "0.36"],
          ]}
        />
        <p>
          Paying off debt is the cheapest single change. Now try <em>two small changes together</em>. Debt 40 alone gave 49.7%, a hair short. Add only
          ₹1k of income:
        </p>
        <CompareTable
          head={["Change", "New answer", "Cost"]}
          rows={[
            ["Debt 44 → 39", "52.7%", "0.36"],
            ["Debt 40, ₹43k", "50.5%", "0.34"],
          ]}
          caption="The pair costs 4 ÷ 13.8 + 1 ÷ 20.5 = 0.34, a little less than the single change."
        />
        <p>So the closest yes for Asha is: “debt load 40% instead of 44%, and income ₹43k instead of ₹42k”.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["“If debt had been 40% and income ₹43k, the answer would have been yes”", "counterfactual explanation"],
            ["The facts you altered (debt and income)", "changed inputs"],
            ["The size of the change, in comparable units (0.34)", "distance, or cost"],
            ["The route from a no to a yes that a person can follow", "recourse"],
          ]}
        />
        <Callout kind="definition" title="Counterfactual explanation">
          <p>
            A statement of the form “if your facts had been <em>this</em>, the answer would have been <em>that</em>”. “Counter-factual” means against
            the facts: it describes a case that did not happen.
          </p>
        </Callout>
      </Section>

      <Section id="good" title="What makes a counterfactual useful?" eyebrow="Basics">
        <p>
          Many changes turn Asha&apos;s no into a yes. “Earn ₹1.2 lakh and clear every loan” is one of them. It is true and useless. A good
          counterfactual passes these tests:
        </p>
        <CompareTable
          head={["Name", "The question it asks", "A failure"]}
          rows={[
            ["Validity", "Does the model really say yes after the change?", "Debt 40 alone gives 49.7%"],
            ["Proximity", "Is it close to the person as they are now?", "“Triple your income”"],
            ["Sparsity", "Are only a few facts changed?", "Nudging all four facts"],
            ["Plausibility", "Could a real person look like this?", "20 years of history at age 22"],
            ["Actionability", "Can the person change it?", "“Be five years younger”"],
            ["Diversity", "Are several different routes offered?", "Three copies of one debt route"],
          ]}
        />
        <p>
          <strong>Actionability</strong> deserves care. Income and debt can be changed. Age cannot, if a model used it. History only grows, and only
          with time. A late payment cannot be undone; it can only grow old. So a search must be told which facts are <strong>locked</strong> and which
          may move in one direction only.
        </p>
        <p>
          Try to beat the computer. Pick a person, move the sliders and reach a yes. Then pull each slider back as far as you can while keeping the yes.
        </p>
        <WhatIf />
        <QuickCheck
          question="Change A: income +₹10k (spread 20.5). Change B: debt load −10 points (spread 13.8). Which has the lower cost?"
          options={["A, because 10 ÷ 20.5 ≈ 0.49", "B, because percent points are smaller than rupees", "They are equal: both are 10", "You cannot compare them"]}
          answer={0}
          explanation="A costs 10 ÷ 20.5 ≈ 0.49 and B costs 10 ÷ 13.8 ≈ 0.72. The raw number 10 means different things for different facts. The spread puts them on one scale."
        />
      </Section>

      <Section id="search" title="The search, written as a formula" eyebrow="Core">
        <p>
          You did a search by hand: of all the changes that reach 50%, keep the cheapest. In symbols, call Asha&apos;s facts <Tex>x</Tex> and a changed
          version <Tex>{String.raw`x'`}</Tex> (“x prime”).
        </p>
        <Formula
          label="The closest counterfactual"
          tex={String.raw`x^{*} = \arg\min_{x' \in A} \; d(x, x') \quad \text{with} \quad f(x') \ge 0.5`}
          where={[
            [String.raw`f(x')`, "the model's answer for the changed person, from 0 to 1"],
            [String.raw`d(x, x')`, "the cost: how far the changed person is from the real one"],
            [String.raw`A`, "the allowed changes (locks and one-way facts)"],
            [String.raw`\arg\min`, "“the x′ that gives the smallest value”, not the value itself"],
            [String.raw`x^{*}`, "the winner: the best counterfactual"],
          ]}
        >
          <strong>In words:</strong> among the allowed people whom the model approves, pick the one nearest to you. For Asha the winner is income 43,
          debt 40, history 6, late 1, at cost 0.34.
        </Formula>
        <Formula
          label="The cost used on this page"
          tex={String.raw`d(x, x') = \sum_{j} \frac{|x'_j - x_j|}{s_j}`}
          where={[
            [String.raw`j`, "one fact: income, debt, history or late"],
            [String.raw`|x'_j - x_j|`, "the size of its change, ignoring the sign"],
            [String.raw`s_j`, "the typical spread (standard deviation) of that fact"],
            [String.raw`\textstyle\sum`, "add this up over all the facts"],
          ]}
        >
          <strong>In words:</strong> measure every change in “spreads”, then add. A distance that adds up sizes like this is called an{" "}
          <strong>L1 distance</strong>. It tends to change few facts, which gives sparsity.
        </Formula>
        <p>
          Now let the computer search. Lock facts and search again. Look for two things: how the routes change, and what happens when nothing useful is
          left.
        </p>
        <CheapestYes />
        <CodeBlock
          title="The same search in Python"
          code={`import itertools
import numpy as np

names = ["income", "debt", "history", "late"]
asha = np.array([42, 44, 6, 1])
spread = np.array([20.5, 13.8, 4.0, 1.0])   # typical spread of each fact

def chance(a):                               # the loan model, from 0 to 1
    income, debt, history, late = a
    z = -0.4 + 2.2 * (1 - np.exp(-(income - 15) / 30))
    z += -2.4 / (1 + np.exp(-(debt - 40) / 5)) + 1.2 * min(history, 8) / 8
    z -= 0.55 * min(late, 4) * (1 + 1 / (1 + np.exp(-(4 - history))))
    return 1 / (1 + np.exp(-z))

choices = [range(42, 121),                   # income can only go up
           range(0, 45),                     # debt can only go down
           range(6, 11),                     # history only grows (by waiting)
           [1]]                              # LOCKED: the late payment stays

best, best_cost = None, float("inf")
for person in itertools.product(*choices):
    cost = np.sum(np.abs(person - asha) / spread)
    if cost < best_cost and chance(person) >= 0.5:
        best, best_cost = person, cost

print(f"before: {chance(asha):.1%}   after: {chance(best):.1%}")
for name, old, new in zip(names, asha, best):
    if old != new:
        print(f"change {name}: {old} -> {new}")
print(f"cost: {best_cost:.2f}")`}
          highlightLines={[19, 23, 24]}
          output={`before: 38.6%   after: 50.5%
change income: 42 -> 43
change debt: 44 -> 40
cost: 0.34`}
        />
        <p>
          Trying every mix works for four facts. It does not work for 200, because the number of mixes explodes. Then people use smarter searches:
          small downhill steps (gradients) when the model is smooth, or random and genetic searches when you can only ask it for answers.
        </p>
        <Callout kind="note" title="Going deeper: the original recipe">
          <p>
            Wachter, Mittelstadt and Russell (2018) made this idea popular for automated decisions. They turn the condition into a penalty and minimise{" "}
            <Tex>{String.raw`\lambda\,(f(x') - y')^2 + d(x, x')`}</Tex>. Here <Tex>{String.raw`y'`}</Tex> is the answer you want and{" "}
            <Tex>{String.raw`\lambda`}</Tex> says how much missing it hurts. They raise <Tex>{String.raw`\lambda`}</Tex> until the answer is close
            enough. Their suggested distance divides each change by the <strong>median absolute deviation</strong> (the middle distance from the middle
            value), which is less upset by extreme people than the standard deviation.
          </p>
        </Callout>
      </Section>

      <Section id="many" title="One person, many honest answers" eyebrow="Core">
        <p>
          Ask three friends how Asha could have passed and you may hear three different, correct answers. Counterfactuals work the same way. This is
          called the <strong>Rashomon effect</strong>, after a film in which witnesses tell different stories about one event. “Pay off debt”, “earn
          more” and “wait out the late payment” can all be true at once.
        </p>
        <p>
          Which one is “closest” depends on your cost. If extra income is very hard for Asha and paying off debt is easy, the nearest yes changes. On
          the map, move the price of income and watch the arrow turn. Then switch to Meena.
        </p>
        <CounterfactualMap />
        <Callout kind="tip">
          <p>
            Show more than one route, and say which facts were locked and how cost was measured. A single answer quietly makes a choice for the person.
          </p>
        </Callout>
        <SubHeading>Why people like counterfactuals</SubHeading>
        <ul>
          <li>
            <strong>No need to open the model.</strong> You only need to ask it questions. Such a method is called <strong>model-agnostic</strong>.
          </li>
          <li>
            <strong>Short.</strong> One or two changes are easy to remember.
          </li>
          <li>
            <strong>Useful.</strong> They point to something to do, not only to what went wrong.
          </li>
        </ul>
        <SubHeading>What they are not</SubHeading>
        <p>
          They are not a promise. The bank may <strong>retrain</strong> the model (fit it again on newer data) before Asha returns. And facts move
          together in real life: taking a second job may raise income, but leaving an old loan account may shorten history. They are also not a cause in
          the real world. “The model would say yes at 40% debt” does not mean that lower debt would make Asha repay.
        </p>
        <Trap
          title="“the counterfactual guarantees a yes next time”"
          wrong="“Bring your debt load down to 39% and the loan is yours.”"
          right="“With today's model, and with your other facts unchanged, a debt load of 39% gives 52.7%, which is above the line.”"
          why="It is a statement about one model at one moment. A new model or a changed second fact can give a different answer."
        />
        <Callout kind="note" title="Going deeper: the evil twin">
          <p>
            An <strong>adversarial example</strong> is also a tiny change that flips a model&apos;s answer. The difference is the aim: it is chosen to
            fool the model, often with changes too small for a person to notice, while a counterfactual is chosen to help a person with a change that
            means something.
          </p>
        </Callout>
      </Section>

      <Section id="anchors" title="Anchors: which facts are enough?" eyebrow="Core">
        <p>
          A counterfactual asks what would flip the answer. An <strong>anchor</strong> asks the opposite. Which few facts are enough to{" "}
          <em>keep</em> the answer, whatever the other facts are? Think of a boat held by an anchor: the waves move it a little, but it stays put.
        </p>
        <p>An anchor is an if-then rule that fits the person. For example: “IF at least one late payment THEN refuse”. Two numbers judge a rule:</p>
        <ul>
          <li>
            <strong>Precision</strong>: of the people who fit the rule, what share gets the same answer? High means the facts really are enough.
          </li>
          <li>
            <strong>Coverage</strong>: what share of all people fits the rule? High means the rule speaks about many cases.
          </li>
        </ul>
        <QuickCheck
          kind="predict"
          question="Asha has 1 late payment and is refused. Of all past applicants with at least one late payment, how many does the model refuse?"
          options={["Nearly all, about 95%", "About 3 out of 4", "About half", "Almost none"]}
          answer={2}
          explanation="About half: 73 of 143, which is 51.0%. A late payment alone is far from enough. Build a better rule in the figure below."
        />
        <p>
          Switch conditions on and off. Look for a rule that fits Asha and has precision of at least 95%. Among those, prefer the one with the most
          coverage.
        </p>
        <AnchorRule />
        <CompareTable
          head={["Rule (then refuse)", "Precision", "Coverage"]}
          rows={[
            ["1 late or more", "51.0%", "59.6%"],
            ["Debt over 40%", "78.7%", "25.4%"],
            ["Both together", "97.2%", "15.0%"],
          ]}
          caption="“Both together” means debt load over 40% and at least one late payment. It fits 36 of 240 people and 35 are refused."
        />
        <Formula
          label="Precision and coverage of a rule A"
          tex={String.raw`\text{precision}(A) = \frac{\#\{\text{fit } A,\ \text{same answer}\}}{\#\{\text{fit } A\}}, \qquad \text{coverage}(A) = \frac{\#\{\text{fit } A\}}{N}`}
          phoneTex={String.raw`\begin{gathered}\text{precision} = \frac{\#\text{ fit and same answer}}{\#\text{ fit}} \\ \text{coverage} = \frac{\#\text{ fit}}{N}\end{gathered}`}
          where={[
            [String.raw`A`, "the rule, a list of conditions joined by AND"],
            [String.raw`\#`, "“the number of”"],
            [String.raw`N`, "the number of people, here 240"],
          ]}
        >
          <strong>In words:</strong> for Asha&apos;s rule, precision is 35 ÷ 36 = 97.2% and coverage is 36 ÷ 240 = 15%.
        </Formula>
        <p>
          Adding a condition usually raises precision and always lowers coverage, or leaves it the same. That is the trade-off. Notice the one
          exception to Asha&apos;s rule: a person with 43% debt and one late payment, but ₹104k income and 14 years of history, is approved at 68.7%. So
          “enough” means “enough almost every time”, not “always”.
        </p>
        <Trap
          title="“an anchor tells you what to change”"
          wrong="“My anchor is debt over 40% and a late payment. So at 40% debt I will be approved.”"
          right="At 40% debt Asha is still refused, at 49.7%. The anchor only speaks about people who fit it."
          why="Leaving a rule does not flip the answer. To learn what flips it, you need a counterfactual."
        />
        <Callout kind="note" title="Going deeper: how the real method works">
          <p>
            Ribeiro, Singh and Guestrin (2018) proposed Anchors. Their method does not only count past people. It creates many new versions of the case
            that keep the rule true and vary the other facts, then asks the model about each. It adds conditions step by step and samples more where it
            is unsure, until it is confident that precision is above a chosen bar such as 95%. Counting our 240 applicants is a simple stand-in for
            that.
          </p>
        </Callout>
      </Section>

      <Section id="practice" title="In real work" eyebrow="Practice">
        <p>
          In Python, the <strong>DiCE</strong> library (Diverse Counterfactual Explanations, by Mothilal, Sharma and Tan, 2020) generates several
          different counterfactuals for one case. You can tell it which features may vary and within what ranges.
        </p>
        <p>
          In the United States, lenders that refuse credit must generally give the applicant specific <strong>principal reasons</strong> (or tell them
          they can ask for them). A reason such as “debt is high compared with income” is not the same as a counterfactual: it does not say how much
          change would have been enough. Do not offer one as a substitute for the other without legal advice.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            {
              front: "What is a counterfactual explanation?",
              back: "“If your facts had been X, the answer would have been Y.” Usually the smallest change that flips the model's answer.",
            },
            {
              front: "The search for the closest counterfactual, in one line?",
              back: "Minimise the distance d(x, x′) over allowed x′, with the model's answer f(x′) on the other side of the line.",
            },
            { front: "Precision and coverage of an anchor?", back: "Precision: share of people fitting the rule who get the same answer.\nCoverage: share of all people who fit the rule." },
            {
              front: "Why divide each change by the spread of that fact?",
              back: "Rupees, points and years cannot be added as they are. Dividing by the typical spread puts every change on one scale.",
            },
            {
              front: "Why show more than one counterfactual?",
              back: "Many different changes flip the answer (Rashomon effect). Which is easiest depends on the person, so offer diverse routes.",
            },
            {
              front: "Does a counterfactual guarantee approval next time?",
              back: "No. It holds for this model, with the other facts unchanged. The model may be retrained, and real facts move together.",
            },
            {
              front: "If you break an anchor's condition, does the answer flip?",
              back: "Not necessarily. An anchor says what keeps the answer. It says nothing about people who do not fit it.",
            },
            {
              front: "A change of −4 debt points (spread 13.8) and +₹1k (spread 20.5). Cost?",
              back: "4 ÷ 13.8 + 1 ÷ 20.5 ≈ 0.29 + 0.05 = 0.34.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/interpretability/shapley-values", title: "Shapley values", why: "They split the gap between a person's answer and the average. Counterfactuals say what to change." },
            { href: "/interpretability/lime", title: "LIME", why: "Also asks the model about many changed versions of one case." },
            { href: "/interpretability/explanation-traps", title: "Explanation traps", why: "Why a statement about a model is not a statement about causes." },
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "With a straight 50% line, the nearest counterfactual can be calculated directly." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Counterfactual", body: "The smallest allowed change that flips the answer. Model-agnostic: you only ask the model questions." },
            { title: "Good ones are", body: "Valid, close (proximity), sparse, plausible, actionable, and offered as diverse routes." },
            { title: "The formula", body: "x* = argmin d(x, x′) with f(x′) ≥ 0.5 and x′ allowed. Distance: changes divided by spread, then added." },
            { title: "Limits", body: "Not a promise, not a real-world cause, and never the only answer. State the locks and the cost measure." },
            { title: "Anchor", body: "An if-then rule that is nearly enough to keep the answer. Judge it by precision and coverage." },
            { title: "Cousins", body: "Adversarial example: a tiny change to fool. Recourse: a route a person can really follow." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is a counterfactual explanation? Give an example.",
            a: (
              <p>
                It tells you the change that would have led to a different answer. “If your debt load had been 39% instead of 44%, the model would have
                approved the loan.” Formally, it is a point close to the input whose prediction is the desired one. It describes the model, not the
                world.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you find a counterfactual for a black-box model?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> search for the cheapest allowed change that makes the model say yes.
                </p>
                <p>
                  Choose a distance (for example L1 with each feature scaled by its MAD or standard deviation), constraints (immutable features, one-way
                  features, realistic ranges) and a search. With few discrete features, try a grid. With a differentiable model, use gradient descent on
                  prediction loss plus distance. With a true black box, use random, genetic or heuristic search. Return several diverse, sparse results
                  and check that each really flips the answer.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How are counterfactuals different from SHAP values?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> SHAP says which facts pushed the score up or down; a counterfactual says what to change to get another
                  answer.
                </p>
                <p>
                  SHAP splits the difference between this prediction and an average prediction into one share per feature. A large negative share does
                  not say how much change is needed, or whether it is possible. A counterfactual is about the decision line and recourse, but it gives no
                  full account of the score.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is an anchor, and how do precision and coverage trade off?",
            a: (
              <p>
                An anchor is an if-then rule that fits the case and, with high probability, keeps the model&apos;s prediction when the other features
                vary. Precision is how often the prediction stays the same among cases that fit. Coverage is how often cases fit. Adding conditions
                usually raises precision but shrinks coverage, so you pick the widest rule above a precision bar such as 95%.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A counterfactual says “increase income by ₹1k”. What can go wrong in production?",
            a: (
              <p>
                The model may be retrained or its threshold moved, so the advice expires. Changing income may change other inputs, which the search held
                fixed (no causal model). The answer may sit very close to the line, so small noise flips it back. The change may be easy to fake, which
                invites gaming. Fixes: aim a margin above the line, check robustness across retrained models, use causal constraints where you know them,
                and date the advice.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How do counterfactual explanations relate to adversarial examples?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the same maths with a different aim.
                </p>
                <p>
                  Both look for a small input change that changes the output. Adversarial search wants a change that fools the model, usually invisible
                  to people and not meant to be realistic. Counterfactual search wants a change a person can understand and act on, so it adds sparsity,
                  plausibility and actionability constraints. Without those constraints a counterfactual search can return an adversarial example.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Your counterfactuals suggest impossible people. How do you make them plausible?",
            a: (
              <p>
                Restrict ranges and one-way features, keep derived features consistent, and penalise points far from the training data (for example the
                distance to the nearest real neighbours, or a density model). One simple option is to pick the counterfactual from real records that got
                the desired answer. If you know how features affect each other, use a causal model so that changing one updates the others.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
