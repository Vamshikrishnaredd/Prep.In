import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { LimeLab, SameQuestionTwice, WordSwitch, ZoomIn } from "./widgets/lime";

/** A curve, a small box on it, and the same box blown up: inside it the curve is nearly a straight line. */
function ZoomPicture() {
  return (
    <svg viewBox="0 0 260 150" className="h-auto w-full max-w-sm" role="img" aria-label="A wavy curve with a small box around one point. The box, blown up, shows an almost straight line.">
      <path d="M8 110 C 30 20, 55 20, 75 70 S 120 140, 140 60" fill="none" stroke="#18181b" strokeWidth={2.5} />
      <rect x={66} y={55} width={24} height={30} fill="none" stroke="#257de0" strokeWidth={2} />
      <circle cx={78} cy={76} r={4} fill="#ea580c" />
      <line x1={90} y1={55} x2={160} y2={20} stroke="#257de0" strokeWidth={1} strokeDasharray="3 3" />
      <line x1={90} y1={85} x2={160} y2={120} stroke="#257de0" strokeWidth={1} strokeDasharray="3 3" />
      <rect x={160} y={20} width={90} height={100} fill="none" stroke="#257de0" strokeWidth={2} />
      <path d="M168 35 Q 208 68, 242 108" fill="none" stroke="#18181b" strokeWidth={2.5} />
      <circle cx={208} cy={72} r={5} fill="#ea580c" />
      <text x={70} y={138} fontSize={11} textAnchor="middle" fill="#52525b">
        the whole model: curvy
      </text>
      <text x={205} y={138} fontSize={11} textAnchor="middle" fill="#52525b">
        up close: straight
      </text>
    </svg>
  );
}

export default function Lime() {
  return (
    <>
      <Lead>
        <p>
          The Earth is round. Yet your street looks flat, because you see only a tiny piece of it. A curve behaves the same way: zoom in far enough and
          it looks like a straight line.
        </p>
        <p>
          A bank&apos;s computer model refuses Asha a loan. The model is complicated, so why did it say no? LIME zooms in on Asha alone. It tries small
          changes around her, watches the answers, and draws a straight line there.
        </p>
      </Lead>

      <BigIdea
        hook="Zoom in on one person until the complicated model looks straight, then read the straight line."
        because="Small changes in the facts usually change the answer in a nearly steady way. A steady change is easy to read: so many points for each step."
      >
        <ZoomPicture />
      </BigIdea>

      <Section id="by-hand" title="Explain Asha with five questions" eyebrow="Start here">
        <p>
          A small bank has a <strong>model</strong>: a program that reads four facts about you and returns the chance that you repay a loan. It approves at
          50% or more. The model, the bank and the people are made up. An explanation tells you what the <em>model</em> does, not what is true in real
          life.
        </p>
        <p>
          Asha earns ₹42k a month. Her <strong>debt load</strong> (the share of income already going to other loans) is 44%. She has 6 years of credit
          history and 1 late payment. The model gives her <strong>38.6%</strong>, so she is refused.
        </p>
        <p>
          We pretend we cannot look inside the model. We can only ask it questions. So we ask about five slightly different Ashas: we change her debt load
          and nothing else. Copies close to the real Asha get more say, called the <strong>weight</strong>.
        </p>
        <CompareTable
          head={["Debt load", "40", "42", "44", "46", "48"]}
          rows={[
            ["Chance %", "49.7", "43.9", "38.6", "34.2", "30.9"],
            ["Weight", "1", "2", "3", "2", "1"],
          ]}
        />
        <p>Now find the straight line that stays closest to these five points, counting the heavier points more. Its slope takes two sums:</p>
        <StepsList
          items={[
            {
              title: "Do debt and chance move together?",
              body: "For each copy: weight × (debt − 44) × chance. Add them: −198.8 − 175.6 + 0 + 136.8 + 123.6 = −114.",
            },
            { title: "How far did we move the debt?", body: "For each copy: weight × (debt − 44)². Add them: 16 + 8 + 0 + 8 + 16 = 48." },
            { title: "Slope = step 1 ÷ step 2", body: "−114 ÷ 48 = −2.4 (rounded). Around Asha, each extra point of debt load lowers her chance by about 2.4 points." },
          ]}
        />
        <p>
          That sentence is an explanation a person can use. “Points” means percentage points: from 38.6% down to about 36.2%. Now try the same five
          questions far away, at debt loads 11, 13, 15, 17 and 19.
        </p>
        <QuickCheck
          kind="predict"
          question="Near a debt load of 44%, one point of debt costs about 2.4 points of chance. What does one point cost near 15%?"
          options={["About 2.4 points too: it is the same model", "About 1.2 points: half as much", "Almost nothing", "About 5 points: low debt matters most"]}
          answer={2}
          explanation="Almost nothing. The model answers 76.5, 76.5, 76.4, 76.2 and 76.0%. The same two sums give a slope of −3.2 ÷ 48, about −0.07. The slope you found belongs to one neighbourhood only. The figure in the next section shows why."
        />
        <CompareTable
          head={["Around debt", "Slope", "Meaning"]}
          rows={[
            ["44%", "−2.4", "debt matters"],
            ["15%", "−0.07", "hardly at all"],
          ]}
        />

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The model you may only ask", "black box"],
            ["The slightly different Ashas", "perturbations (changed copies)"],
            ["More say for closer copies", "proximity weights"],
            ["The simple line fitted to the answers", "local surrogate model (a stand-in)"],
            ["The slope, −2.4", "local effect of debt load"],
          ]}
        />
      </Section>

      <Section id="local" title="Local: true here, not everywhere" eyebrow="Basics">
        <p>
          A hiking path goes up and down. Ask “is it climbing?” and the answer depends on where you stand. A complicated model is like that path. So the
          explanation is <strong>local</strong>: it holds near one person. A <strong>global</strong> explanation would describe the model for everyone at
          once.
        </p>
        <p>
          Stretch the slope too far and it gives nonsense. From 44% debt down to 15% is 29 points. 38.6 + 29 × 2.4 is more than 100%, which no chance can
          be.
        </p>
        <p>
          Below is a wavy curve that stands for a model with one input. Move the orange point, then slide <strong>Zoom in</strong>. Watch the gap between
          the curve and the dashed line shrink.
        </p>
        <ZoomIn />
        <QuickCheck
          question="LIME says that debt has a strong negative effect for Asha. Can you tell Ravi (debt load 20%) the same thing?"
          options={["Yes, the model is the same", "No, run it again for Ravi", "Yes, if both were refused"]}
          answer={1}
          explanation="The explanation was built from copies around Asha. Ravi lives in another part of the model, where the slope can be very different."
        />
      </Section>

      <Section id="five-steps" title="LIME in five steps" eyebrow="Core">
        <p>
          You have now done LIME by hand with one fact. The name stands for <strong>Local Interpretable Model-agnostic Explanations</strong> (Ribeiro,
          Singh and Guestrin, 2016). <strong>Local</strong>: about one prediction. <strong>Interpretable</strong>: a person can read it.{" "}
          <strong>Model-agnostic</strong>: it works with any model, because it only asks questions.
        </p>
        <StepsList
          items={[
            { title: "Pick the one case to explain", body: "Here: Asha." },
            { title: "Make many slightly changed copies", body: "Nudge several facts at random, usually hundreds or thousands of times." },
            { title: "Ask the black box about every copy", body: "Write down its answer for each one." },
            { title: "Weigh the copies by closeness", body: "A copy that is almost Asha counts nearly fully. A very different one counts close to zero." },
            {
              title: "Fit a small readable model and read its weights",
              body: "Usually a linear model (one weight per fact), often told to keep only a few facts. That is called sparse.",
            },
          ]}
        />
        <p>
          The rule that turns distance into weight is the <strong>proximity kernel</strong>. “Kernel” here means a smooth bump: 1 at the person, falling
          towards 0 far away. How wide the bump is, is the <strong>kernel width</strong>. It is your zoom control.
        </p>
        <Formula
          label="Closeness weight"
          tex={String.raw`\pi_x(z) = \exp\!\left(-\frac{D(x,z)^2}{\sigma^2}\right)`}
          where={[
            [String.raw`x`, "the case being explained"],
            [String.raw`z`, "one changed copy"],
            [String.raw`D(x,z)`, "the distance between them"],
            [String.raw`\sigma`, "the kernel width (say “sigma”)"],
            [String.raw`\exp(a)`, "the number e ≈ 2.72 raised to the power a"],
            [String.raw`\pi_x(z)`, "the weight of copy z, between 0 and 1 (here π is a name, not 3.14)"],
          ]}
        >
          <strong>In words:</strong> the further the copy, the smaller its weight. A copy at distance 0 gets 1. A copy one width away gets about 0.37.
        </Formula>
        <p>
          How good is the small model? Compare its answers with the black box&apos;s answers on the copies, counting close copies more. This score is the{" "}
          <strong>local fidelity</strong> (how faithful the copy is). A common choice is the weighted <strong>R²</strong>: 1 means a perfect copy, and 0
          means no better than always guessing the average answer.
        </p>
        <p>
          Now the real thing, with income and debt load changing together. History and late payments stay as the chosen person has them. Move the zoom
          width, then press <strong>Sample again</strong> and see which numbers move.
        </p>
        <LimeLab />

        <SubHeading>The same idea as one line of math</SubHeading>
        <p>You want two things at once: a small model that copies well near the person, and one short enough to read.</p>
        <Formula
          label="The LIME objective"
          tex={String.raw`\xi(x) = \arg\min_{g \in G}\; \mathcal L(f, g, \pi_x) + \Omega(g), \qquad \mathcal L = \sum_z \pi_x(z)\,\big(f(z) - g(z')\big)^2`}
          phoneTex={String.raw`\begin{aligned}\xi(x) &= \arg\min_{g \in G}\; \mathcal L + \Omega(g)\\ \mathcal L &= \sum_z \pi_x(z)\big(f(z)-g(z')\big)^2\end{aligned}`}
          where={[
            [String.raw`f`, "the black box"],
            [String.raw`g`, "a small readable model"],
            [String.raw`G`, "the family of small models you allow"],
            [String.raw`z'`, "the copy written in the readable form (explained just below)"],
            [String.raw`\Omega(g)`, "“omega”: the fee for a complicated explanation, such as too many weights"],
            [String.raw`\arg\min`, "“pick the one that makes this smallest”"],
            [String.raw`\xi(x)`, "“xi”: the explanation chosen for x"],
          ]}
        >
          <strong>In words:</strong> pick the small model with the lowest closeness-weighted error, plus a fee for being complicated. In the by-hand case,
          G was “all straight lines” and the weights were 1, 2, 3, 2, 1.
        </Formula>

        <SubHeading>Text and images: switch pieces on and off</SubHeading>
        <p>
          A model that reads text may work with thousands of hidden numbers. Nobody can read weights on those. So LIME explains in pieces that people
          understand, called the <strong>interpretable representation</strong>. For text, each word is switched on or off. For an image, the pieces are
          patches of similar neighbouring pixels, called <strong>superpixels</strong>, and a switched-off patch is greyed out.
        </p>
        <p>Below, a toy program scores a made-up review. It knows that “not” flips “good” and that “very” makes “kind” stronger.</p>
        <QuickCheck
          kind="predict"
          question="The review is “The food was not good but the waiter was very kind”, scored 56.2% positive. You delete only the word “good”. What happens?"
          options={["The score falls: a positive word is gone", "The score rises", "Nothing changes"]}
          answer={1}
          explanation="It rises to 85.2%. “good” sat behind “not”, so it was pulling the score down. In this sentence, LIME gives the word “good” a negative weight. Try it below."
        />
        <WordSwitch />
        <p>
          Notice the low fidelity, 0.75. The effect of “good” depends on “not”. A model with one weight per word cannot express “it depends”, so it
          settles for an average.
        </p>
      </Section>

      <Section id="code" title="LIME from scratch" eyebrow="Practice">
        <p>
          The five steps in Python. All four facts change at once. A “typical step” (₹15k income, 10 points of debt, 3 years, 1 late payment) puts them
          on one scale, so that one distance makes sense.
        </p>
        <CodeBlock
          title="lime_from_scratch.py"
          code={`import numpy as np
from sklearn.linear_model import LinearRegression

def model(X):  # the black box: the made-up loan model
    income, debt, history, late = X.T
    sig = lambda s: 1 / (1 + np.exp(-s))
    score = (-0.4 + 2.2 * (1 - np.exp(-(income - 15) / 30)) - 2.4 * sig((debt - 40) / 5)
             + 0.15 * np.minimum(history, 8) - 0.55 * np.minimum(late, 4) * (1 + sig(4 - history)))
    return sig(score)

asha = np.array([42, 44, 6, 1])         # 1. the case to explain
step = np.array([15, 10, 3, 1])         # a "typical step" for each fact
rng = np.random.default_rng(0)
Z = rng.normal(size=(5000, 4))          # 2. changed copies, counted in steps
X = np.maximum(asha + Z * step, 0)      #    no negative values
y = 100 * model(X)                      # 3. ask the black box
dist2 = (((X - asha) / step) ** 2).sum(axis=1)
w = np.exp(-dist2 / 1.5 ** 2)           # 4. closer copies weigh more (width 1.5)
small = LinearRegression().fit(X - asha, y, sample_weight=w)  # 5. small model

for name, c in zip(["income", "debt", "history", "late"], small.coef_):
    print(f"{name:8s} {c:+.2f} points per unit")
print(f"fidelity (weighted R2): {small.score(X - asha, y, sample_weight=w):.2f}")`}
          highlightLines={[18, 19]}
          output={`income   +0.63 points per unit
debt     -1.69 points per unit
history  +3.50 points per unit
late     -13.27 points per unit
fidelity (weighted R2): 0.93`}
        />
        <p>
          Read it as: near Asha, one more late payment costs about 13 points, and ₹1k more income adds about 0.6. The debt slope is −1.69 here, not the
          −2.4 you found by hand. This run looks at a much wider neighbourhood. In the <code>lime</code> package the class for tables like this is{" "}
          <code>LimeTabularExplainer</code>.
        </p>
        <Callout kind="note" title="Going deeper: how the library differs">
          <p>
            By default <code>LimeTabularExplainer</code> draws copies from the spread of the training data as a whole, not centred on your case (set{" "}
            <code>sample_around_instance=True</code> to change that). It also cuts number columns into ranges by default, so you read weights on
            statements such as “debt load above some value”. Its default width is 0.75 × √(number of columns). The idea stays the same.
          </p>
        </Callout>
      </Section>

      <Section id="global-surrogate" title="One stand-in for the whole model" eyebrow="Core">
        <p>
          You can also build a single readable stand-in for <em>everyone</em>. This is a <strong>global surrogate</strong>. Take many real applicants,
          ask the black box about each, and train a readable model to predict <em>its answers</em> (not who really repaid). Then check how well it copies.
        </p>
        <p>
          On our 240 made-up applicants, a straight-line model copies the loan model with an R² of 0.84. A small decision tree (three yes/no questions
          deep) reaches 0.76. So each stand-in misses part of what the black box does. Report that number with the explanation.
        </p>
      </Section>

      <Section id="traps" title="Four ways LIME can mislead you" eyebrow="Advanced">
        <SubHeading>1. The zoom width changes the answer</SubHeading>
        <p>Same code, same Asha, three widths:</p>
        <CompareTable
          head={["Width", "0.5", "1.5", "4"]}
          rows={[
            ["Debt effect", "−2.20", "−1.69", "−1.42"],
            ["Fidelity", "0.98", "0.93", "0.90"],
          ]}
        />
        <p>
          No rule gives the one correct width. A narrow one is faithful but describes a tiny area, and few copies count. A wide one covers more cases but
          copies them worse. Try several widths and say which one you used.
        </p>
        <SubHeading>2. A second run can give other numbers</SubHeading>
        <p>
          The copies are random. The starting number of the random generator is called the <strong>seed</strong>: a different seed gives different copies.
          Below, run LIME 12 times with 30 copies, then with 1,000. Watch the dots gather.
        </p>
        <SameQuestionTwice />
        <Trap
          title="“I ran LIME once, so these are Asha's weights”"
          wrong="One run with 30 copies says each point of debt load costs 1.4 points. Report it as a fact."
          right="Across 20 runs with 30 copies it ranged from 1.3 to 2.0. Use more copies (5,000 gave 1.67 to 1.71), fix the seed, and report the spread."
          why="A fixed seed makes the run repeatable. It does not make it accurate. Only the spread over several seeds tells you how much to trust a weight."
        />
        <SubHeading>3. The copies can be impossible people</SubHeading>
        <p>
          LIME often changes each fact on its own. Real facts are linked: in our data, older people tend to earn more and have longer histories.
          Independent changes can create a combination that no applicant ever has. The black box was never trained there, so its answers may be strange,
          and they still enter your fit.
        </p>
        <SubHeading>4. A poor copy explains nothing</SubHeading>
        <Trap
          title="“the weights are printed, so the explanation is good”"
          wrong="Fidelity is 0.20. Tell Asha that debt is the main reason anyway."
          right="At 0.20 the small model misses most of what the black box does nearby. Change the width or the features, or say that LIME cannot explain this case."
          why="A linear fit always returns weights, even for a shape that is nothing like a line. Only the fidelity shows the difference."
        />
      </Section>

      <Section id="vs-shap" title="LIME or SHAP?" eyebrow="Compare">
        <p>
          <strong>SHAP</strong> is the other famous method for explaining one prediction. It starts from the average answer, 55.7% here, and shares the
          gap to 38.6% among the four facts. Each share is a <strong>Shapley value</strong>, an idea from game theory for splitting a team&apos;s result
          fairly. For Asha, debt gets −20.0 points.
        </p>
        <CompareTable
          head={["Question", "LIME", "SHAP"]}
          rows={[
            ["What do you get?", "A slope or weight of a local stand-in", "Each fact's share of the difference from the average"],
            ["Do the parts add up to the prediction?", "Not guaranteed", "Yes: average + shares = prediction"],
            ["Speed", "You choose the number of copies", "Exact is slow for many facts; fast for trees (TreeSHAP)"],
            ["Stability", "Can change with seed and width", "Exact values repeat; sampled versions (KernelSHAP) can vary"],
          ]}
          caption="SHAP's answer also depends on the background data that defines “average”."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What are LIME's five steps?", back: "Pick a case. Make changed copies. Ask the black box. Weigh copies by closeness. Fit a small readable model and read its weights." },
            { front: "The LIME objective, in words?", back: "Choose the small model with the lowest closeness-weighted error, plus a fee for being complicated." },
            { front: "The usual closeness weight (proximity kernel)?", back: "weight = exp(−distance² ÷ width²). It is 1 at distance 0 and about 0.37 at one width away." },
            { front: "Why can a straight line explain a curvy model?", back: "Zoom in far enough and a smooth curve looks straight. So the line is trustworthy only near the case it was fitted on." },
            { front: "Why check fidelity?", back: "A linear fit returns weights even when it copies the black box badly. Fidelity (for example weighted R²) shows how well it copies near the case." },
            { front: "Is one LIME run enough?", back: "No. The copies are random. Use more of them, fix the seed, and check the spread over several seeds." },
            { front: "Does a LIME weight tell you what causes repayment?", back: "No. It describes how the model's answer changes near one case. It says nothing proven about the real world." },
            { front: "Weights 1, 2, 1 at x = 1, 2, 3; answers 10, 14, 16. Local slope?", back: "Top: 1×(−1)×10 + 0 + 1×1×16 = 6. Bottom: 1 + 0 + 1 = 2. Slope = 3." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "LIME's small model is a weighted version of it, scored with the same R²." },
            { href: "/interpretability/shapley-values", title: "Shapley values", why: "Another way to split one prediction among the facts, with shares that add up." },
            { href: "/interpretability/counterfactuals", title: "Counterfactuals", why: "Changed copies again, used to find the smallest change that flips the answer." },
            { href: "/interpretability/explanation-traps", title: "Explanation traps", why: "Impossible copies and unstable answers return there." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The idea", body: "A complicated model looks simple up close. Explain one prediction with a small model fitted near it." },
            { title: "The recipe", body: "Perturb, ask the black box, weigh by proximity, fit a sparse linear model, read the weights." },
            { title: "Model-agnostic", body: "It needs only inputs and outputs, so it works for any model. Text uses words on/off; images use superpixels." },
            { title: "Choices that matter", body: "Kernel width, how copies are drawn, number of copies, seed, and the readable features." },
            { title: "Always report", body: "The fidelity, the width, and how much the weights move between runs." },
            { title: "Limits", body: "Local only, can be unstable, may use unrealistic copies, and describes the model, not cause and effect." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does LIME stand for, and what problem does it solve?",
            a: (
              <p>
                <strong>In short:</strong> it explains one prediction of any model. The letters mean Local Interpretable Model-agnostic Explanations. It
                fits a readable stand-in (a surrogate) to the black box&apos;s answers near one case, and you read that stand-in.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is the difference between a local and a global explanation?",
            a: (
              <p>
                <strong>In short:</strong> local explains one prediction, global describes the model&apos;s behaviour overall. LIME is local. A global
                surrogate, such as a shallow tree trained to copy the model&apos;s predictions on a whole dataset, is global. Its fidelity must be
                reported too.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why does LIME weigh the perturbed samples, and what does the kernel width do?",
            a: (
              <p>
                <strong>In short:</strong> nearby samples should matter most, and the width says what “nearby” means. Without weights the fit would
                describe the whole sampled region. A small width gives a very local fit but few effective samples, so it can be noisy, especially with many
                features. A large width approaches a global linear fit. There is no universally correct value, so check sensitivity and fidelity.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Two LIME runs on the same case give different top features. Why, and what do you do?",
            a: (
              <p>
                <strong>In short:</strong> the samples are random. Increase the number of samples, fix the seed for repeatability, and repeat with several
                seeds to report the spread. Also check the kernel width, the fidelity and correlated features: two linked features can swap credit with
                little change in fit.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does LIME explain an image classifier?",
            a: (
              <p>
                <strong>In short:</strong> it hides parts of the picture and watches the score. The image is split into superpixels. Many versions are made
                with some superpixels greyed out. The model scores each. A weighted sparse linear model on the on/off switches then shows which patches
                support the class.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Compare LIME and SHAP. When would you use each?",
            a: (
              <p>
                <strong>In short:</strong> LIME gives a quick local stand-in; SHAP gives shares that add up. SHAP values are Shapley values: the baseline
                plus the values equals the prediction, and the method has stated fairness properties. TreeSHAP is fast and exact for tree models under its
                chosen definition of “feature absent”. LIME is flexible about the readable representation and cheap to control, but depends on sampling and
                kernel choices and need not add up. KernelSHAP is itself a weighted linear regression with one special kernel chosen so that the result is
                Shapley values.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Can a model be built to fool LIME?",
            a: (
              <p>
                <strong>In short:</strong> yes, in principle and in published experiments. LIME&apos;s perturbed copies often look unlike real data. Slack
                and co-authors (2020, “Fooling LIME and SHAP”) built a classifier that behaves unfairly on realistic inputs but differently on inputs it
                detects as perturbations, so the explanations hid the unfair feature. Sample more realistically and audit the model&apos;s behaviour on
                real data as well.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
