import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { MethodMap, SnowDetector, WhoIsAsking } from "./widgets/why-explain";

/** Two photos with the same snow and different animals: the model gives the same answer. */
function SameSnowPicture() {
  return (
    <svg
      viewBox="0 0 260 130"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A wolf on snow and a husky on snow. The model says wolf for both, because it looks at the snow."
    >
      {[0, 134].map((x) => (
        <g key={x}>
          <rect x={x} y={4} width={126} height={96} rx={6} fill="#bae6fd" />
          <rect x={x} y={62} width={126} height={38} fill="#f8fafc" />
          <rect x={x + 3} y={66} width={120} height={31} rx={4} fill="none" stroke="#ea580c" strokeWidth={3} />
          <ellipse cx={x + 58} cy={52} rx={28} ry={14} fill={x === 0 ? "#78716c" : "#334155"} />
          <circle cx={x + 88} cy={36} r={12} fill={x === 0 ? "#78716c" : "#334155"} />
          <path d={`M${x + 79} 28 l2 -13 l9 10 Z M${x + 91} 25 l9 -10 l1 14 Z`} fill={x === 0 ? "#78716c" : "#334155"} />
          <rect x={x + 38} y={60} width={6} height={18} fill={x === 0 ? "#78716c" : "#334155"} />
          <rect x={x + 70} y={60} width={6} height={18} fill={x === 0 ? "#78716c" : "#334155"} />
          <text x={x + 63} y={92} fontSize={10} textAnchor="middle" fill="#c2410c">
            it looks here
          </text>
          <text x={x + 63} y={115} fontSize={11} textAnchor="middle" fill="#71717a">
            {x === 0 ? "wolf → “wolf”" : "husky → “wolf”"}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function WhyExplain() {
  return (
    <>
      <Lead>
        <p>
          You show a computer program photos of wolves and huskies (a husky is a dog that looks a lot like a wolf). It names them correctly, again
          and again. Would you trust it with the next photo?
        </p>
        <p>
          A score tells you how often a model is right. It does not tell you why. This track is about finding out why: what the model looks at, what
          pushes its answer up or down, and how much you can believe the explanation.
        </p>
      </Lead>

      <BigIdea
        hook="A right answer can come from a wrong reason, so check what the model looks at, not only how often it is right."
        because="A model uses any pattern that works on its training examples. It does not know which pattern you meant it to learn."
      >
        <SameSnowPicture />
      </BigIdea>

      <Section id="by-hand" title="Twelve photos and one hidden problem" eyebrow="Start here">
        <p>
          All the data in this example is made up. A model learned from 8 photos, and we check its answers on those 8. “Ground” means what is behind
          and under the animal.
        </p>
        <CompareTable
          head={["Photo", "Animal", "Ground", "Model says"]}
          rows={[
            ["1", "wolf", "snow", "wolf ✓"],
            ["2", "wolf", "snow", "wolf ✓"],
            ["3", "wolf", "snow", "wolf ✓"],
            ["4", "wolf", "snow", "wolf ✓"],
            ["5", "husky", "grass", "husky ✓"],
            ["6", "husky", "grass", "husky ✓"],
            ["7", "husky", "grass", "husky ✓"],
            ["8", "husky", "grass", "husky ✓"],
          ]}
          caption="8 out of 8 right: an accuracy of 100%."
        />
        <p>Look at the table again. Every wolf stands on snow, and every husky stands on grass. Now we take 4 new photos where the grounds are swapped.</p>
        <QuickCheck
          kind="predict"
          question="The model got 8 of 8 right. How many of the 4 swapped photos will it get right?"
          options={["All 4: it knows wolves", "About 3: it is very accurate", "About 2: it is guessing", "None of them"]}
          answer={3}
          explanation="None. This model learned “snow means wolf”. On swapped photos, that rule is wrong every single time. That is worse than guessing with a coin. See the table below."
        />
        <CompareTable
          head={["Photo", "Animal", "Ground", "Model says"]}
          rows={[
            ["9", "wolf", "grass", "husky ✗"],
            ["10", "wolf", "grass", "husky ✗"],
            ["11", "husky", "snow", "wolf ✗"],
            ["12", "husky", "snow", "wolf ✗"],
          ]}
          caption="0 out of 4 right."
        />
        <p>
          The score of 100% was real. It could not show the problem, because on those photos “look at the snow” and “look at the animal” give the same
          answers. A new test set collected the same way, with wolves on snow, would not show it either.
        </p>
        <Callout kind="example" title="This comes from a real study">
          <p>
            In 2016, Ribeiro, Singh and Guestrin built a bad wolf-or-husky classifier <em>on purpose</em>. Every wolf in its training photos had snow
            behind it, and the huskies did not. They showed people its predictions and asked whether they trusted it. Then they showed an explanation:
            a picture of the parts of each photo the model had used. Mostly, those parts were snow. After seeing this, far fewer people trusted the
            model, and many more named snow as what it relied on. The question of the study was whether explanations help people notice. They did.
          </p>
        </Callout>
        <p>Now try it yourself. Swap the animal, swap the ground, or cover one of them. Watch which change moves the number.</p>
        <SnowDetector />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just saw", "Its name"]}
          rows={[
            ["A model that answers but does not tell you why", "black box"],
            ["The model uses an easy clue (snow) in place of the thing you meant (the animal)", "shortcut learning"],
            ["Snow and wolves appear together, though snow does not make an animal a wolf", "spurious correlation"],
            ["Finding out what the model relies on", "interpretability, or explainability"],
            ["Swapping or covering a part and watching the answer move", "a perturbation test"],
          ]}
        />
        <Callout kind="note" title="Going deeper: two words for one job">
          <p>
            Some authors keep “interpretable” for models you can read directly, and “explainable” for tools that explain a model afterwards. Many
            people use the two words as if they meant the same. In an interview, say which meaning you are using.
          </p>
        </Callout>
      </Section>

      <Section id="kinds" title="Four ways to describe an explanation" eyebrow="The words">
        <p>
          A small bank has a model that decides on loans. It reads four facts about a person and gives the chance that the loan is paid back. The bank
          approves at 50% or more. The bank, the model and the people are made up. Asha gets 38.6% and is refused. We use this example all through the
          track.
        </p>
        <p>
          An <strong>explanation</strong> is an answer to “why did the model say that?”. Before you pick a method, ask these questions about it.
        </p>
        <CompareTable
          head={["Question", "One side", "Other side"]}
          rows={[
            [
              "How much does it cover?",
              <>
                <strong>Local</strong>: one decision. “Why was Asha refused?”
              </>,
              <>
                <strong>Global</strong>: the whole model. “What does it lean on for everyone?”
              </>,
            ],
            [
              "Where does it come from?",
              <>
                <strong>Built-in</strong> (also <strong>intrinsic</strong>): the model is simple enough to read, such as a short list of weights or a
                small decision tree.
              </>,
              <>
                <strong>After the fact</strong> (<strong>post-hoc</strong>): the model is hard to read, so a second method studies it after training.
              </>,
            ],
            [
              "Which models does the method work on?",
              <>
                <strong>Model-specific</strong>: it needs the insides of one kind of model, such as the splits of a tree.
              </>,
              <>
                <strong>Model-agnostic</strong>: it only sends inputs in and reads answers out, so any model will do.
              </>,
            ],
          ]}
        />
        <p>
          The last two questions are different. “Post-hoc” says <em>when</em> you explain. “Agnostic” says <em>what the method needs</em>. A method
          that reads the inner numbers of a trained image network is post-hoc and model-specific at once.
        </p>

        <SubHeading>A readable model catches a dangerous pattern</SubHeading>
        <QuickCheck
          kind="predict"
          question="A model trained on hospital records says pneumonia patients WITH asthma have a LOWER risk of dying. What happened?"
          options={[
            "Asthma protects the lungs against pneumonia",
            "Asthma patients got faster, stronger treatment, and the records show that",
            "The model has a coding bug",
            "There were too few patients to learn anything",
          ]}
          answer={1}
          explanation="The pattern was true in the records. Hospitals treated patients with asthma as urgent cases, often in intensive care, so fewer of them died. The model cannot see that the treatment caused this. The story is told below."
        />
        <p>
          In a study in the 1990s, researchers built models to decide which pneumonia patients needed to be admitted to hospital. A neural network
          scored best. A second model wrote what it learned as readable rules, and one rule said roughly: “has asthma, so lower risk”. Doctors knew
          this was backwards as advice. If a model used it, a person with asthma might be sent home.
        </p>
        <p>
          If the readable model had found the pattern, the network had probably learned it too, and nobody could see inside it. So the network was not
          considered safe for patients. Rich Caruana and colleagues described this in 2015. They showed that a newer readable model finds the same
          pattern, in a place where a person can see it and remove it.
        </p>
      </Section>

      <Section id="readability" title="Do you lose accuracy by staying readable?" eyebrow="A trade-off">
        <p>
          Often people say “the more accurate the model, the harder it is to read”. That is sometimes true and often not. It depends on the kind of
          data.
        </p>
        <CompareTable
          head={["Kind of data", "What usually happens"]}
          rows={[
            ["Tables: columns such as income, age, number of late payments", "A well-built readable model is often about as good as a black box."],
            ["Images, sound and text", "Deep neural networks win clearly. You usually explain them after the fact."],
          ]}
        />
        <p>
          So do not guess. Train a readable model first, then a black box, and compare both on data neither has seen. Keep the black box only if the
          gain is large enough to pay for the loss in clarity. Cynthia Rudin argued in 2019 that for high-stakes decisions you should prefer a model
          that is readable from the start.
        </p>
      </Section>

      <Section id="who" title="Who is asking, and what for?" eyebrow="People">
        <p>
          “Explain the model” is not one request. Choose a person below. Look at their question, and at whether it needs a local or a global answer.
        </p>
        <WhoIsAsking />
        <p>Explanations are worth building for a few clear jobs:</p>
        <ul>
          <li>
            <strong>Finding bugs and leakage.</strong> <strong>Leakage</strong> means a column carries the answer in disguise. Example: “number of
            calls from the debt collector” predicts non-payment very well, but those calls happen after the loan is given.
          </li>
          <li>
            <strong>Deciding how far to trust the model</strong>, and on which kind of case it will fail.
          </li>
          <li>
            <strong>Giving people a reason.</strong> Some laws require it. In the United States, a lender that refuses credit must give the applicant
            the specific reasons, or say how to ask for them.
          </li>
          <li>
            <strong>Checking fairness</strong>: does the model lean on something it should not, or on a stand-in for it? A postcode can stand in for
            religion or caste even when those columns are removed.
          </li>
          <li>
            <strong>Learning something new</strong>: a surprising pattern can give a scientist an idea to test.
          </li>
        </ul>
        <p>
          What explanations are <strong>not</strong>: proof of cause and effect. They describe the model, not the world. Say “the model lowers
          Asha&apos;s chance because of her debt load”. Do not say “her debt will make her miss payments”. The asthma rule shows why. To claim a
          cause, you need an experiment or careful causal methods.
        </p>

        <SubHeading>True to the model, or pleasing to hear?</SubHeading>
        <p>
          Suppose the bank tells Asha: “Your credit history is too short.” It sounds sensible. But in this model her 6 years of history <em>raise</em>{" "}
          her chance, by 3.3 points compared with the average. The thing that pulls her down is debt load, by 20.0 points.
        </p>
        <ul>
          <li>
            A <strong>faithful</strong> explanation is true to what the model really computes. (This property is called <strong>faithfulness</strong>,
            or fidelity.)
          </li>
          <li>
            A <strong>plausible</strong> explanation sounds right to a person. (<strong>Plausibility</strong>.)
          </li>
        </ul>
        <p>You want both, but faithful comes first. A plausible and unfaithful explanation is worse than none, because people stop asking.</p>
        <Trap
          title="“the explanation makes sense, so it is correct”"
          wrong="The highlighted pixels sit on the wolf's face, as I expected, so the explanation is right and the model is fine."
          right="Test it. Cover the highlighted part: the answer should change a lot. Cover something marked as unimportant: it should hardly change."
          why="Your sense of what is reasonable checks plausibility. Only a test on the model checks faithfulness."
        />
      </Section>

      <Section id="map" title="The map of the methods ahead" eyebrow="Overview">
        <p>
          Two of the questions above give a map with four boxes. Tap a method to read what it answers. Then switch to sorting and place each one
          yourself. You do not need to know these methods yet.
        </p>
        <MethodMap />
        <p>
          The boxes are the usual home of each method, not a fence. SHAP answers for one decision, and many answers together describe the whole model.
        </p>
      </Section>

      <Section id="code" title="Catch a shortcut in code" eyebrow="Hands-on">
        <p>
          Here are the same 8 training photos as two columns of numbers: does the animal have long legs, and is there snow? Long legs is a fair clue
          for “wolf”, but it is right for only 6 of the 8. Snow is right for all 8, so the model takes snow.
        </p>
        <p>
          <strong>Permutation importance</strong> is the check. Shuffle the values in one column, so that they no longer belong to their rows. Then
          see how far the score falls. A big fall means the model leans on that column.
        </p>
        <CodeBlock
          title="A lucky column, and the check that exposes it"
          code={`from sklearn.tree import DecisionTreeClassifier
from sklearn.inspection import permutation_importance

# 8 training photos. Columns: [long_legs, snow]   label: 1 = wolf, 0 = husky
X_train = [[1, 1], [1, 1], [1, 1], [0, 1],
           [0, 0], [0, 0], [0, 0], [1, 0]]
y_train = [1, 1, 1, 1, 0, 0, 0, 0]

# 4 new photos with the backgrounds swapped: wolves on grass, huskies on snow
X_swap = [[1, 0], [1, 0], [0, 1], [0, 1]]
y_swap = [1, 1, 0, 0]

model = DecisionTreeClassifier(max_depth=1, random_state=0).fit(X_train, y_train)
print("training photos:", model.score(X_train, y_train))
print("swapped photos: ", model.score(X_swap, y_swap))

# shuffle one column at a time and see how far the score falls
result = permutation_importance(model, X_train, y_train, n_repeats=100, random_state=0)
for name, drop in zip(["long_legs", "snow"], result.importances_mean):
    print(name, round(float(drop), 2))`}
          output={`training photos: 1.0
swapped photos:  0.0
long_legs 0.0
snow 0.55`}
          highlightLines={[18]}
        />
        <p>
          Read the last two lines. Shuffling long legs changes nothing: the model never looks at that column. Shuffling snow costs 0.55, more than half
          of a perfect score. A person who knows that snow does not make a wolf now sees the problem.
        </p>
        <Callout kind="note" title="Going deeper: which data to use">
          <p>
            In real work, compute permutation importance on held-out data (rows the model did not train on). We used the training rows to keep the
            example small. Here a held-out set of wolves on snow would tell the same story. The method shows what the model uses, not whether using it
            is right. That judgement is yours.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Local or global explanation: what is the difference?", back: "Local explains one decision. Global explains how the model behaves as a whole." },
            {
              front: "Built-in or post-hoc: what is the difference?",
              back: "Built-in (intrinsic): the model itself is readable. Post-hoc: a separate method explains a trained model afterwards.",
            },
            {
              front: "Model-agnostic or model-specific?",
              back: "Agnostic needs only inputs and outputs, so it works on any model. Specific needs the insides of one kind of model.",
            },
            {
              front: "Why could 100% accuracy not reveal the snow shortcut?",
              back: "In those photos snow and wolf always came together, so looking at either one gave the same answers.",
            },
            {
              front: "Why does the asthma pattern make a model dangerous, though the data were right?",
              back: "Asthma patients got stronger treatment, so fewer died. A model used to choose who gets care could then give them less of it.",
            },
            {
              front: "The explanation sounds sensible. Is it therefore correct?",
              back: "No. That is plausibility. Faithfulness means it matches what the model computes, and you check that by testing the model.",
            },
            {
              front: "An explanation says debt lowers the score. Does debt cause non-payment?",
              back: "Not proven. It describes the model, not the world. Cause needs an experiment or causal methods.",
            },
            {
              front: "8 of 8 right on training, 0 of 4 on swapped photos. Accuracy over all 12?",
              back: "8 ÷ 12 ≈ 66.7%. One overall number can hide that a whole kind of case fails every time.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/interpretability/readable-models", title: "Readable models", why: "Models you can read directly, such as weights and small trees." },
            { href: "/interpretability/feature-importance", title: "Feature importance", why: "Permutation importance in full, with its traps." },
            { href: "/interpretability/explanation-traps", title: "Explanation traps", why: "How an explanation can mislead, and how to test it." },
            { href: "/machine-learning/feature-engineering", title: "Feature engineering", why: "Where leaky columns usually sneak in." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Why explain", body: "A score says how often, not why. Explanations find shortcuts and leakage, support trust, give reasons and help check fairness." },
            { title: "Local and global", body: "One decision, or the whole model. Match it to who is asking." },
            { title: "Built-in and post-hoc", body: "Read a simple model directly, or study a complex one afterwards." },
            { title: "Specific and agnostic", body: "Needs the model's insides, or only its inputs and outputs." },
            { title: "Faithful before plausible", body: "An explanation must match the model, not only your expectations. Test it." },
            { title: "Not causation", body: "Explanations describe the model. “The model lowers the score because…”, never “this causes…”." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Your model has 99% test accuracy. Why would you still want to explain it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it can be right for the wrong reason.
                </p>
                <p>
                  If the test set shares a spurious correlation or a leaked column with the training set, accuracy stays high and then drops in real
                  use. A model-agnostic check such as permutation importance, plus a look at single decisions, can show what the model relies on. It
                  also lets you give reasons to users and check fairness.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What is the difference between local and global explanations?",
            a: (
              <p>
                A local explanation is about one prediction: why this applicant was refused (LIME, SHAP, counterfactuals). A global explanation is about
                the model&apos;s overall behaviour: which features matter and how (permutation importance, partial dependence). Averaging many local
                explanations gives one kind of global view. A feature that matters little on average can still decide some individual cases.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Intrinsic versus post-hoc, and model-specific versus model-agnostic: are these the same split?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no. One is about the model and the timing. The other is about what the method needs.
                </p>
                <p>
                  Intrinsic (built-in) means the model is readable by design, so its explanation is specific to it. Post-hoc methods are applied after
                  training, and can be either: Grad-CAM and TreeSHAP are post-hoc and model-specific, while LIME, KernelSHAP and permutation importance
                  are post-hoc and model-agnostic.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is there always a trade-off between accuracy and interpretability?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, not always.
                </p>
                <p>
                  On structured (tabular) data with meaningful features, carefully built linear models, small trees or additive models often come close
                  to boosted trees or networks. On images, audio and text, deep networks are far ahead. So compare on held-out data before choosing, and
                  for high-stakes uses prefer the readable model when the gap is small.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is the difference between a faithful and a plausible explanation?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> faithful is true to the model. Plausible is convincing to a person.
                </p>
                <p>
                  They can come apart: a heat map that outlines the object may look right even if it mostly reflects edges in the image. Check
                  faithfulness by intervening: remove or change the features marked important and see whether the output moves as claimed. For gradient
                  maps, also check that the map changes when the model&apos;s weights are randomised (the sanity checks of Adebayo and colleagues, 2018).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A pneumonia model says asthma lowers the risk of death. The data are accurate. What do you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> do not use that pattern to decide who gets care.
                </p>
                <p>
                  The records reflect treatment: people with asthma were treated more intensively. The model predicts the outcome <em>under the old care
                  policy</em>, but you want the risk if the patient is not yet treated. Options: change the target or include treatment with a proper
                  causal design, edit or constrain that part of a readable model (as with an additive model), and have doctors review the other patterns,
                  because similar ones can hide elsewhere. Then monitor after release, since using the model changes the treatment it learned from.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A bank asks you to prove its loan model is fair by showing that it has no religion or caste column. Your answer?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a missing column proves little.
                </p>
                <p>
                  Other features can act as proxies (stand-ins), such as postcode or surname. Compare approval rates and error rates across groups,
                  using group data collected lawfully for the audit. Test which features carry the group information and whether the model leans on them.
                  Say which fairness definition you use, because common ones cannot all hold at once when groups have different base rates. Explanations
                  help the search, but they do not certify fairness.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
