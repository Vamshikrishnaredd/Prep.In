import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { DeletionTest, FoolTheExplainer, TwinColumns, WhichMethod } from "./widgets/explanation-traps";

/** Two different stories lead to the same answer, so the answer cannot tell you which story is true. */
function TwoStoriesPicture() {
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Two different stories, debt is the reason and instalment is the reason, both lead to the same score of 64"
    >
      <rect x={6} y={10} width={116} height={46} rx={8} fill="#ffedd5" stroke="#ea580c" strokeWidth={2} />
      <rect x={138} y={10} width={116} height={46} rx={8} fill="#dbeafe" stroke="#2563eb" strokeWidth={2} />
      <text x={64} y={30} fontSize={11} textAnchor="middle" fill="#18181b">
        Story 1:
      </text>
      <text x={64} y={46} fontSize={11} textAnchor="middle" fill="#18181b">
        “it was the debt”
      </text>
      <text x={196} y={30} fontSize={11} textAnchor="middle" fill="#18181b">
        Story 2:
      </text>
      <text x={196} y={46} fontSize={11} textAnchor="middle" fill="#18181b">
        “the instalment”
      </text>
      <line x1={64} y1={58} x2={112} y2={96} stroke="#71717a" strokeWidth={2} />
      <line x1={196} y1={58} x2={148} y2={96} stroke="#71717a" strokeWidth={2} />
      <rect x={82} y={96} width={96} height={42} rx={8} fill="#4f46e5" />
      <text x={130} y={122} fontSize={14} textAnchor="middle" fill="#ffffff">
        score: 64
      </text>
    </svg>
  );
}

export default function ExplanationTraps() {
  return (
    <>
      <Lead>
        <p>
          Ask a friend why they chose that film. You get a good story: the actor, the reviews, the director. The real reason may be the first poster they
          saw. Your friend is not lying. A story that sounds right is just not a test.
        </p>
        <p>
          Explanations of a model work the same way. A bar chart of reasons can look sensible and still mislead you. This lesson shows the common traps,
          then gives you ways to check an explanation before you believe it.
        </p>
      </Lead>

      <BigIdea
        hook="An explanation is a claim about the model. Test it like any other claim before you trust it."
        because="Different stories can fit the same answers. Only a test, where you change something and watch the model, can separate them."
      >
        <TwoStoriesPicture />
      </BigIdea>

      <Section id="by-hand" title="Two columns that say the same thing" eyebrow="Start here">
        <p>
          A small bank has six applicants. All of them earn ₹50,000 a month. The bank records two things: the monthly loan instalment, and the{" "}
          <strong>debt load</strong> (the share of income that goes to that instalment). With the same income for everyone, debt load is always twice the
          instalment in ₹ thousand. The bank, the people and the numbers are all made up.
        </p>
        <CompareTable
          head={["Applicant", "A", "B", "C", "D", "E", "F"]}
          rows={[
            ["Instalment ₹k", "4", "8", "10", "12", "14", "18"],
            ["Debt load %", "8", "16", "20", "24", "28", "36"],
          ]}
        />
        <p>Three people each build a model that turns these facts into a score:</p>
        <ul>
          <li>
            <strong>Model 1</strong> uses only debt: score = 100 − debt.
          </li>
          <li>
            <strong>Model 2</strong> uses only the instalment: score = 100 − 2 × instalment.
          </li>
          <li>
            <strong>Model 3</strong> uses half of each: score = 100 − 0.5 × debt − instalment.
          </li>
        </ul>
        <p>
          F scores 64 in all three models. The average score of the six is 78, so F is 14 points below average. An explanation shares those 14 points
          between the columns. For a model like this, a column&apos;s share is its weight × (F&apos;s value − the average value). The averages are 22 for
          debt and 11 for the instalment.
        </p>
        <QuickCheck
          kind="predict"
          question="All three models give F exactly 64. Which column is the reason F is below average?"
          options={["Debt load", "The instalment", "Half each, since that is the fair split", "It depends on which model you ask"]}
          answer={3}
          explanation="It depends on the model. All three answer every one of the six applicants identically, yet they give different reasons. The data cannot say which is right. The table below shows the three stories."
        />
        <CompareTable
          head={["Model", "Score of F", "Debt share", "Instal. share"]}
          rows={[
            ["1: debt only", "64", "−14", "0"],
            ["2: instal. only", "64", "0", "−14"],
            ["3: half each", "64", "−7", "−7"],
          ]}
          caption="Each row adds up to the same −14 points."
        />
        <p>
          Now move the weight yourself. Watch which things stay still and which things move. Then switch on the odd applicant, who breaks the link between
          the two columns.
        </p>
        <TwinColumns />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just saw", "Its name"]}
          rows={[
            ["Two columns that move together", "correlated inputs (here: perfect twins)"],
            ["The model shares one effect between the twins", "credit splitting"],
            ["Many equally good models with different stories", "the Rashomon effect"],
          ]}
        />
        <p>
          <strong>Correlated</strong> means that when one column is high, the other tends to be high too. The <strong>Rashomon effect</strong> is named
          after a Japanese film in which witnesses tell different stories about one event. Leo Breiman used the name in 2001 for this problem in
          modelling. Real columns are rarely perfect twins, but near twins are common: income and spending, height and weight, age and years of work.
        </p>
        <Trap
          title="“this column got zero importance, so it has nothing to do with the outcome”"
          wrong="Model 1 gives the instalment an importance of 0, so the instalment tells us nothing about these applicants."
          right="The instalment carries exactly the same information as debt. Model 1 happens not to use it. Model 2 uses nothing else."
          why="Importance describes one fitted model. Before you drop or dismiss a column, look for its twins, and explain correlated columns as one group."
        />
      </Section>

      <Section id="cause" title="The model's reason is not the world's cause" eyebrow="Trap 1">
        <p>Here are four summer weeks at a beach town (made-up numbers):</p>
        <CompareTable
          head={["Temperature °C", "20", "25", "30", "35"]}
          rows={[
            ["Ice creams sold", "100", "150", "200", "250"],
            ["Drownings", "2", "3", "4", "5"],
          ]}
        />
        <p>
          A model that only sees ice cream sales can predict drownings perfectly: drownings = 0.02 × ice creams. Its explanation says that ice cream
          sales drive the prediction. That is true <em>of the model</em>. It does not mean that ice cream drowns people. Heat sends people both to the ice
          cream stall and into the water.
        </p>
        <p>
          Ban ice cream on a 30 °C day. The model now predicts 0 drownings. The sea is still full of swimmers, so the real number stays about 4. A hidden
          thing that drives both sides is called a <strong>confounder</strong>.
        </p>
        <p>
          An explanation shows what the model <strong>uses</strong>. To claim that changing something will change the world, you need an experiment (change
          it for a randomly chosen group and compare). Or you need a <strong>causal design</strong>: a careful method that rules out hidden causes in data
          you only observed.
        </p>
        <Callout kind="note" title="Going deeper: why SHAP does not fix this">
          <p>
            SHAP and partial dependence set an input to a new value <em>inside the model</em>. That answers “what would the model say?”, not “what would
            happen?”. Statisticians write the difference as P(y | x), what we see when x takes a value, against P(y | do(x)), what happens when we force
            x to that value.
          </p>
        </Callout>
      </Section>

      <Section id="confirmation" title="We stop looking when it matches" eyebrow="Trap 2">
        <p>
          You expect the loan model to refuse Asha because of debt. The explanation shows a large debt bar. You nod and close the screen. This is{" "}
          <strong>confirmation bias</strong>: we accept what matches our belief and check no further.
        </p>
        <p>
          Checking a few cases does not help as much as it feels. Suppose 1 explanation in 5 shows something wrong. You open three cases at random. The
          chance that all three look fine is 0.8 × 0.8 × 0.8 = 51%. So you miss the problem about half the time. With 14 random cases, you miss it only
          about 4% of the time. Cases you pick by hand because they look typical are worse than random ones.
        </p>
        <p>
          The cure: before you look, write down what would prove you wrong. For example, “if postcode appears in the top three reasons, we stop and
          investigate”.
        </p>
      </Section>

      <Section id="fooled" title="A model can be built to fool the explainer" eyebrow="Trap 3">
        <p>
          A shop knows that the food inspector always arrives in a white van. On van days the kitchen is spotless. On other days it is not. The inspector
          sees only clean kitchens.
        </p>
        <p>
          <strong>LIME</strong> and <strong>KernelSHAP</strong> explain a model by changing a person&apos;s inputs and asking the model about the changed
          rows. They often mix values from different people. Many of those rows look like nobody real: for example a very high income together with a very
          high debt load, in a town where that never happens. We call such rows <strong>off-manifold</strong> or <strong>out of distribution</strong>:
          they lie outside the region where real data lives.
        </p>
        <p>
          Slack and colleagues showed in 2020 how to use this. They wrapped a biased model in a detector. If a row looks real, the biased rule answers.
          If a row looks made up, a harmless rule answers. LIME and KernelSHAP mostly ask made-up rows, so the report looked clean.
        </p>
        <QuickCheck
          kind="predict"
          question="A model decides every real applicant by group alone. The explainer asks 200 questions. Can it report that group matters little?"
          options={["No: real people are all judged by group", "Yes, if most of its questions look unlike real people", "Only if the model's code is secret and encrypted", "Only if the explainer has a bug"]}
          answer={1}
          explanation="Yes. The explainer learns only from the answers to its own questions. If most of them are odd rows, the model can answer those differently. Try it in the figure below."
        />
        <p>
          In the figure, press <strong>Explain</strong> and read the bars. Then switch on realistic rows and compare. Press the button again to see how
          much the numbers move between runs. It is a toy: the detector is a simple band, where the real attack trains a classifier.
        </p>
        <FoolTheExplainer />
        <p>
          Asking only realistic questions closes this gap, but it has its own cost. When inputs always move together, realistic rows cannot separate them:
          you are back to the twin problem. To check fairness, do not rely on explanations alone. Compare what the model actually does to each group on
          real data.
        </p>
      </Section>

      <Section id="proxies" title="Dropping a column does not make a model fair" eyebrow="Trap 4">
        <p>
          A team wants a fair model, so they delete the group column. But another column still knows the group. Such a stand-in is called a{" "}
          <strong>proxy</strong>. A postcode, a surname or a school can act as one. Ten people from each group (made up):
        </p>
        <CompareTable
          head={["Group", "In postcode 1", "In postcode 2", "Approved"]}
          rows={[
            ["A (10 people)", "9", "1", "90%"],
            ["B (10 people)", "1", "9", "10%"],
          ]}
          caption="The model never sees the group. It approves postcode 1 and refuses postcode 2."
        />
        <p>
          The explanation honestly says “postcode”. It never says “group”, because the model has no group column. Yet group A is approved nine times as
          often.
        </p>
        <Trap
          title="“we removed the sensitive column, so the model cannot discriminate”"
          wrong="Gender and caste are not in the table, and SHAP shows only postcode and surname. The model is fair."
          right="Keep the sensitive column aside for testing. Compare approval rates and error rates between groups, and check whether other columns can predict the group."
          why="The information lives on in the proxies. “Fairness through unawareness” (not looking at the group) is not a fairness test."
        />
      </Section>

      <Section id="disagreement" title="Methods disagree about the same decision" eyebrow="Trap 5">
        <p>
          Asha&apos;s chance in the track&apos;s loan model is 38.6%, so she is refused. SHAP starts from an average answer and shares out the difference.
          But average over whom? That group is the <strong>background data</strong>. Here are exact Shapley values for the same person and the same model:
        </p>
        <CompareTable
          head={["Background", "Everyone", "Approved", "Refused"]}
          rows={[
            ["Average", "55.7", "72.4", "28.3"],
            ["Income", "+1.3", "−0.4", "+4.0"],
            ["Debt load", "−20.0", "−26.7", "−9.0"],
            ["History", "+3.3", "−1.2", "+10.7"],
            ["Late", "−1.7", "−5.6", "+4.6"],
          ]}
          caption="Percentage points. Each column answers: why is Asha different from this group? Totals can differ by 0.1 from rounding."
        />
        <p>
          Her credit history helps compared with everyone, and hurts a little compared with approved people. Against refused people it is her biggest
          help, and even bigger in size than debt. None of the three columns is wrong. They answer three different questions.
        </p>
        <p>
          Different methods diverge too: LIME, SHAP and other scores can rank the reasons differently for one decision. Krishna and colleagues called this
          the <strong>disagreement problem</strong> in 2022. So always report three things: <strong>which method</strong>, <strong>which background data</strong>{" "}
          and <strong>which settings</strong> (number of samples, neighbourhood width, random seed). Fix them before you see the results. Do not try methods
          until one tells the story you like.
        </p>
      </Section>

      <Section id="testing" title="How to test an explanation" eyebrow="The cure">
        <p>
          A friend says, “I came for the actor.” You can check: take the actor out and see if they still want to go. Do the same with a model. Five tests:
        </p>
        <StepsList
          items={[
            { title: "Deletion test", body: "Hide the inputs in the order the explanation calls important. The answer should move to average faster than with a random order." },
            { title: "Run it twice (stability)", body: "Change only the random seed, or nudge an input very slightly. The top reasons should stay the same." },
            { title: "Randomise the model", body: "Scramble the model's weights, or retrain on shuffled labels. If the explanation barely changes, it does not describe the model." },
            { title: "Use a model you know", body: "Plant a rule, such as “only debt counts”. The explanation should find debt and nothing else." },
            { title: "Ask a person to predict", body: "Show explanations to someone, then give new cases. Do they guess the model's answers better than before?" },
          ]}
        />
        <SubHeading>The deletion test, step by step</SubHeading>
        <p>
          “Hiding” a fact means replacing it with the values other applicants have, and averaging the model&apos;s answers over all 240 past applicants.
          When all four facts are hidden, you are left with the average answer, 55.7%. So every line in the figure ends there. A better explanation gets
          close sooner. For Asha, start with Shapley&apos;s order, then try Meena and Ravi.
        </p>
        <DeletionTest />
        <p>
          The score is the gap that remains along the way. It is related to the <strong>area between the curve and the average line</strong>: less area is
          better. Always compare with random orders, because a number alone means little. Petsiuk and colleagues used this kind of deletion score for
          image explanations in 2018. The stronger name for the idea is <strong>faithfulness</strong>: does the explanation match what the model really
          does?
        </p>
        <Callout kind="note" title="Going deeper: what these tests can miss">
          <p>
            Hidden rows can also look unreal, so the deletion test inherits the off-manifold problem. One remedy is to delete and then retrain the model,
            called ROAR (remove and retrain). The randomising test comes from Adebayo and colleagues (2018). They found that some image heat maps looked
            almost the same after the network&apos;s weights were randomised.
          </p>
        </Callout>
        <QuickCheck
          question="You scramble all the weights of a photo model. Its heat map still outlines the dog. What does that tell you?"
          options={["The explanation is very stable, which is good", "The map mostly shows the edges in the photo, not what the model learned", "The model still knows what a dog is", "The model was never trained on dogs"]}
          answer={1}
          explanation="A scrambled model knows nothing. If the picture barely changes, it is not reading the model. It is behaving like an edge finder."
        />
        <CodeBlock
          title="Twin columns in scikit-learn: same accuracy, opposite importances"
          code={`import numpy as np
from sklearn.tree import DecisionTreeClassifier

instalment = np.array([4, 8, 10, 12, 14, 18])   # ₹ thousand a month
debt = 2 * instalment                           # everyone earns ₹50k: twins
X = np.column_stack([debt, instalment])
y = (debt <= 20).astype(int)                    # 1 = approved

new_person = [[10, 18]]                         # debt 10%, instalment ₹18k

for seed in (0, 2):
    model = DecisionTreeClassifier(random_state=seed).fit(X, y)
    print("seed", seed)
    print("  accuracy   ", model.score(X, y))
    print("  importance (debt, instalment)", model.feature_importances_)
    print("  new person ", model.predict(new_person)[0])`}
          output={`seed 0
  accuracy    1.0
  importance (debt, instalment) [0. 1.]
  new person  0
seed 2
  accuracy    1.0
  importance (debt, instalment) [1. 0.]
  new person  1`}
        />
        <p>
          Both trees are perfect on the data. Only the seed differs, and it decides which twin the tree picks. On the new person, whose columns no longer
          agree, they give opposite decisions.
        </p>
      </Section>

      <Section id="choose" title="Which method for which question?" eyebrow="The whole track">
        <p>Start from the question, not from your favourite tool.</p>
        <CompareTable
          head={["You want to know", "Use", "Watch out for"]}
          rows={[
            ["Which columns matter overall?", "Permutation importance (shuffle a column, see how much worse the model gets)", "Twins share or hide credit; shuffling makes unreal rows"],
            ["Which way do they push?", "PDP, ICE or ALE curves", "PDP averages over unreal rows; ALE handles correlated inputs better"],
            ["Why this one person?", "SHAP or LIME", "Background data, sampling, settings"],
            ["What would change the answer?", "Counterfactuals", "Changes nobody can make; the model may change later"],
            ["Is the photo model looking at the right place?", "Grad-CAM or saliency maps", "Maps that ignore the weights; run the randomising test"],
            ["What does a language model carry inside?", "Probes, activation patching, sparse autoencoders", "A probe shows information is there, not that the model uses it"],
          ]}
        />
        <p>Tap through the chooser below. Change who is asking and see how the advice changes.</p>
        <WhichMethod />
        <p>
          When the stakes are high, also ask whether you need a black box at all. A <strong>readable model</strong> (a short scorecard or a small tree) is
          its own explanation, if it is accurate enough.
        </p>
        <SubHeading>A checklist to say in an interview</SubHeading>
        <StepsList
          items={[
            { title: "Who is asking?", body: "A customer, a loan officer, a model builder or an auditor need different things." },
            { title: "Which model?", body: "A readable model, trees, a neural network or a language model." },
            { title: "One decision or all of them?", body: "Local (one person) or global (the whole model)." },
            { title: "How will you test it?", body: "Deletion, stability, randomisation, a known model, a user study." },
            { title: "What are the limits?", body: "Correlated inputs, background data, no causal claim, no proof of fairness." },
          ]}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is the Rashomon effect in modelling?", back: "Many models fit the data about equally well but tell different stories about which inputs matter." },
            { front: "What is the deletion test?", back: "Hide inputs in the explanation's order of importance. The answer should reach the average faster than with a random order." },
            { front: "Name five ways to test an explanation.", back: "Deletion test, run it twice, randomise the model, try a model with a known rule, and see if people predict the model better with it." },
            { front: "Why can LIME and KernelSHAP be fooled?", back: "They ask about made-up rows. A wrapped model can spot them and answer with a harmless rule, while real people get the biased rule." },
            { front: "Why can two correct SHAP charts for one person differ?", back: "Different background data. Each chart explains the gap from a different average, so it answers a different question." },
            { front: "Is a model fair once the sensitive column is dropped?", back: "No. Proxies such as postcode or surname can carry it. Compare outcomes and errors between groups." },
            { front: "SHAP says ice cream sales drive drownings. Do ice creams cause them?", back: "No. It shows what the model uses. Heat drives both. A causal claim needs an experiment or a causal design." },
            { front: "1 case in 5 is bad. Chance that 3 random checks all look fine?", back: "0.8 × 0.8 × 0.8 = 0.512, about 51%." },
          ]}
        />
        <Connections
          items={[
            { href: "/interpretability/shap", title: "SHAP", why: "The background data you choose there decides which question the bars answer." },
            { href: "/interpretability/lime", title: "LIME", why: "Its made-up neighbours are what an adversarial model can detect." },
            { href: "/interpretability/feature-importance", title: "Feature importance", why: "Correlated columns split or hide importance, as the twins did here." },
            { href: "/interpretability/counterfactuals", title: "Counterfactuals", why: "Also a claim about the model, not a promise about the world." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Twins", body: "Correlated inputs can split credit any way with almost no change in predictions. Explain them as a group." },
            { title: "Not cause", body: "Explanations describe the model. Causes need experiments or causal designs." },
            { title: "Fooling", body: "Methods that ask about off-manifold rows can be gamed. Check outcomes on real data too." },
            { title: "Proxies", body: "Removing a sensitive column does not remove the information. Test group outcomes." },
            { title: "Report", body: "Say which method, which background data and which settings. Choose them before looking." },
            { title: "Test", body: "Deletion, stability, randomised model, known model, human prediction." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "A SHAP chart says income is the top reason for a prediction. Can you tell the customer that raising income will get the loan?",
            a: (
              <p>
                <strong>In short:</strong> not from the chart alone. SHAP shares out the gap between this answer and an average answer. It does not say what
                happens after a change. Use a counterfactual and check it against the model, offer only changes the person can make, and say that it
                describes today&apos;s model, not a cause in the world.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Two features are highly correlated. What happens to your explanations, and what do you do?",
            a: (
              <p>
                <strong>In short:</strong> the credit between them is unstable. The model can put weight on either with almost the same accuracy, so
                importances change between retrains. Permutation importance and common SHAP settings also ask about unreal combinations. Group the features and explain the
                group, check stability across retrains, consider ALE or conditional methods (they use only realistic combinations, but can give credit to a
                column the model never uses).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you check that an explanation method is telling the truth about your model?",
            a: (
              <p>
                <strong>In short:</strong> test faithfulness, do not judge by how sensible it looks. Run a deletion (or insertion) test against random
                orders, repeat with other seeds and backgrounds, randomise the model as a sanity check, and try it on a model or data with a planted rule.
                If people will use it, measure whether they predict the model&apos;s behaviour better with it.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "You removed gender from a hiring model. Is it now free of gender bias?",
            a: (
              <p>
                <strong>In short:</strong> no. Other columns can act as proxies, and the old hiring labels may carry bias themselves. Keep gender for
                auditing, compare selection and error rates between groups, and test how well the remaining features predict gender. Explanations help you
                find proxies, but cannot prove fairness.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How can a biased model pass a LIME or KernelSHAP audit?",
            a: (
              <p>
                <strong>In short:</strong> it behaves differently on the auditor&apos;s made-up questions. Slack et al. (2020) trained a detector to tell
                perturbed rows from real ones. Real rows go to the biased classifier, perturbed rows to one that uses a harmless feature. Defences: sample
                on or near the data manifold, audit real outcomes by group, and inspect the model and its code.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "LIME and SHAP give different top reasons for the same decision. Which do you report?",
            a: (
              <p>
                <strong>In short:</strong> neither by default; find out why they differ. They answer different questions: LIME fits a simple model near the
                point, SHAP averages contributions against a background. Fix the question and the background first, check stability, run a deletion test on
                both, and report the method and settings. If they still disagree, say that the reason is not clear-cut.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A bank asks you to explain its loan model. Walk me through your plan.",
            a: (
              <p>
                <strong>In short:</strong> ask who, what and why before choosing a tool. Customers need a few reasons and possible changes
                (counterfactuals, local SHAP). Builders and auditors need global views (permutation importance, PDP or ALE) plus group comparisons. Test the
                explanations, document method, background and settings, state that nothing is causal, and ask whether a readable model would be accurate
                enough to use instead.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
