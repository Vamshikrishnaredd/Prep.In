import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DartBoard, FitExplorer, ResampledFits, TradeoffCurve } from "./widgets/bias-variance";

/** Three targets: tight but off centre, centred but scattered, tight and near the centre. */
function ThreeTargetsPicture() {
  const targets = [
    { cx: 43, name: "too simple", note: "off centre", darts: [[25, 37], [29, 33], [31, 40]] },
    { cx: 130, name: "too wiggly", note: "scattered", darts: [[106, 50], [132, 26], [152, 74]] },
    { cx: 217, name: "in between", note: "close", darts: [[210, 47], [215, 52], [221, 46]] },
  ];
  return (
    <svg
      viewBox="0 0 260 130"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Three targets. Too simple: darts close together but away from the centre. Too wiggly: darts spread widely around the centre. In between: darts close together near the centre."
    >
      {targets.map((t) => (
        <g key={t.name}>
          <circle cx={t.cx} cy={50} r={38} fill="#f4f4f5" stroke="#a1a1aa" />
          <circle cx={t.cx} cy={50} r={24} fill="#ffffff" stroke="#a1a1aa" />
          <circle cx={t.cx} cy={50} r={10} fill="#fecaca" stroke="#a1a1aa" />
          {t.darts.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill="#4f46e5" />
          ))}
          <text x={t.cx} y={106} fontSize={12} textAnchor="middle" fill="#18181b">
            {t.name}
          </text>
          <text x={t.cx} y={121} fontSize={10} textAnchor="middle" fill="#52525b">
            {t.note}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You want to guess what a house is worth. One friend says the same price for every house. Another copies the price of the last similar sale,
          whatever it was. Both can be badly wrong. But are they wrong in the same way?
        </p>
        <p>
          No. One friend leans the same way again and again. The other jumps around. A model (a rule that a computer learns from examples) fails in
          these two ways too. Once you can tell them apart, you know which fix to try.
        </p>
      </Lead>

      <BigIdea
        hook="A model can miss like a dart player: always off to one side, or all over the board."
        because="Some of the error comes from a rule that is too stiff to follow the pattern. Some comes from a rule that changes a lot when the examples change. These need different fixes."
      >
        <ThreeTargetsPicture />
      </BigIdea>

      <Section id="by-hand" title="One house, three kinds of model" eyebrow="Start here">
        <p>
          One house is really worth <strong>60</strong> (in ₹ lakh). We build three kinds of model. Each kind learns three times, from three different
          small lists of sold houses. So each kind gives three guesses for our house.
        </p>
        <ul>
          <li>
            <strong>Too simple</strong>: ignores the house and quotes the average price in its list.
          </li>
          <li>
            <strong>Too wiggly</strong>: copies the price of the single most similar house in its list.
          </li>
          <li>
            <strong>In between</strong>: finds a steady price per square foot and uses the house&apos;s size.
          </li>
        </ul>
        <CompareTable
          head={["Model", "List 1", "List 2", "List 3"]}
          rows={[
            ["Too simple", "48", "50", "52"],
            ["Too wiggly", "40", "60", "80"],
            ["In between", "55", "58", "61"],
          ]}
          caption="The guesses for one house that is really worth 60."
        />
        <QuickCheck
          kind="predict"
          question="The wiggly model's three guesses average exactly 60, the true value. Is it the best of the three?"
          options={["Yes: its average is perfect", "No: each single guess can be far off", "All three are equally good", "We cannot compare them"]}
          answer={1}
          explanation="No. In real life you get one list and one guess, not the average of three. The wiggly guess can be 20 away. The count below shows how much that costs."
        />
        <StepsList
          items={[
            {
              title: "How far is the average guess from the truth?",
              body: "Too simple: average 50, so 50 − 60 = −10. Too wiggly: average 60, so 0. In between: average 58, so −2.",
            },
            {
              title: "How much do the guesses jump around?",
              body: "Take each guess minus the model's own average, square it, then average. Too simple: (4 + 0 + 4) ÷ 3 = 2.7. Too wiggly: (400 + 0 + 400) ÷ 3 = 266.7. In between: (9 + 0 + 9) ÷ 3 = 6.",
            },
            {
              title: "What is the average squared error?",
              body: "Take each guess minus 60, square it, then average. Too simple: (144 + 100 + 64) ÷ 3 = 102.7. Too wiggly: (400 + 0 + 400) ÷ 3 = 266.7. In between: (25 + 4 + 1) ÷ 3 = 10.",
            },
          ]}
        />
        <CompareTable
          head={["Model", "Off by", "Jumps", "Error"]}
          rows={[
            ["Too simple", "−10", "2.7", "102.7"],
            ["Too wiggly", "0", "266.7", "266.7"],
            ["In between", "−2", "6", "10"],
          ]}
          caption="“Error” here means the average squared error. Lower is better."
        />
        <p>
          Look across each row. Square the first number and add the second. You get the third: 100 + 2.7 = 102.7, then 0 + 266.7 = 266.7, then 4 + 6 =
          10. This is not luck. It always works.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Average guess minus the truth (−10, 0, −2)", "bias"],
            ["How much guesses jump around their own average (2.7, 266.7, 6)", "variance"],
            ["A model too stiff to follow the pattern (too simple)", "underfitting"],
            ["A model that follows the accidents in its own list (too wiggly)", "overfitting"],
            ["Price differences that no model can guess (see below)", "irreducible noise"],
          ]}
        />
        <Callout kind="example" title="The part no model can remove">
          <p>
            Two houses that look the same can sell for different prices. A seller is in a hurry, or a buyer loves the view. Say our house sells for 57
            or 63, equally often. The true value is still 60. But even a perfect guess of 60 misses by 3, so its squared error is 9. That 9 is the{" "}
            <strong>irreducible noise</strong>: “irreducible” means it cannot be reduced by a better model. Measured against real sale prices, the
            in-between model scores 10 + 9 = 19.
          </p>
        </Callout>
      </Section>

      <Section id="two-misses" title="Two ways to miss" eyebrow="Basics">
        <p>
          Think of a dart board. The bullseye is the truth. Each dart is the guess from one model, trained on one list of examples. A new list gives a
          new dart.
        </p>
        <p>
          <strong>Bias</strong> asks: is the middle of the darts on the bullseye? <strong>Variance</strong> asks: how far do the darts spread around
          their own middle? The two are separate. A model can be bad at one, both or neither.
        </p>
        <p>Press the four preset buttons. Watch which number grows in each case.</p>
        <DartBoard />
        <Callout kind="intuition" title="Bias is about the middle, variance is about the spread">
          A high-bias model is wrong in the same direction, whichever list it learns from. A high-variance model changes a lot from list to list. Its
          average may be good, but the one model you actually train can be far off.
        </Callout>
      </Section>

      <Section id="underfit-overfit" title="Underfitting and overfitting" eyebrow="Basics">
        <p>
          A student who learns only “every answer is about 50” does badly in practice and in the exam. A student who memorises last year&apos;s
          answers does great in practice and badly in the exam. Models do both.
        </p>
        <p>
          The examples a model learns from are the <strong>training data</strong>. Examples we hide from it, to check it later, are the{" "}
          <strong>test data</strong>. The <strong>training error</strong> and <strong>test error</strong> are the average squared errors on each.
        </p>
        <p>
          We need a dial for how bendy a model can be. A <strong>polynomial</strong> is a curve built from powers of x (x, x², x³ …). Its{" "}
          <strong>degree</strong> is the highest power. Degree 0 is a flat line, degree 1 a slanted line, and degree 12 can turn up to 11 times. This
          dial is often called <strong>flexibility</strong> or <strong>complexity</strong>.
        </p>
        <p>
          In the figure, the true pattern is a wave and the dots are noisy examples of it. “MSE” means mean squared error, the average squared error.
          Slide the degree up from 0. Compare the two errors.
        </p>
        <FitExplorer />
        <p>
          More flexibility lets the curve pass closer to the training dots. With ordinary least squares, training error never rises as the degree goes
          up. Test error usually falls first and then rises again, like a <strong>U</strong>. The left side of the U is underfitting. The right side is
          overfitting. The best degree is near the bottom.
        </p>
        <QuickCheck
          question="Training error is 0.01 and test error is 0.40. What is the most likely problem?"
          options={["High bias (underfitting)", "High variance (overfitting)", "There is no noise in the data", "Nothing: small training error is enough"]}
          answer={1}
          explanation="The model does very well on what it has seen and much worse on new examples. It has learned the accidents of its training data. With high bias, the training error itself would be high."
        />
        <Trap
          title="“the lowest training error means the best model”"
          wrong="Degree 12 has a training error near 0, far below degree 3. So pick degree 12."
          right="Compare the error on examples the model has not seen. Degree 12 can swing wildly between the training dots."
          why="A very flexible curve can pass through the noise as well as the pattern. The noise will be different next time."
        />
      </Section>

      <Section id="decomposition" title="The split, written as a formula" eyebrow="Core idea">
        <p>
          You saw it with the house: error = bias squared + variance. Real targets are noisy too, so there is a third part. Splitting one number into
          parts like this is called a <strong>decomposition</strong>.
        </p>
        <p>
          In symbols, the real value is <Tex>{String.raw`y = f(x) + \varepsilon`}</Tex>. Here f is the true pattern and ε (“epsilon”) is random noise
          that averages 0. Your trained model is <Tex>{String.raw`\hat f`}</Tex> (“f-hat”). E[ ] means “the average over many repeats”.
        </p>
        <Formula
          label="Bias–variance decomposition (squared error)"
          tex={String.raw`\mathbb{E}\big[(y-\hat f(x))^2\big] = \underbrace{\big(\mathbb{E}[\hat f(x)]-f(x)\big)^2}_{\text{bias}^2} + \underbrace{\mathbb{E}\big[(\hat f(x)-\mathbb{E}[\hat f(x)])^2\big]}_{\text{variance}} + \underbrace{\sigma^2}_{\text{irreducible noise}}`}
          phoneTex={String.raw`\begin{aligned} \mathbb{E}\big[(y-\hat f)^2\big] &= \big(\mathbb{E}[\hat f]-f\big)^2 \\ &+ \mathbb{E}\big[(\hat f-\mathbb{E}[\hat f])^2\big] \\ &+ \sigma^2 \end{aligned}`}
          where={[
            [String.raw`x`, "the input, for example one house"],
            [String.raw`f(x)`, "the true value for that input"],
            [String.raw`\hat f(x)`, "the guess of one trained model"],
            [String.raw`\mathbb{E}[\hat f(x)]`, "the average guess over all possible training lists"],
            [String.raw`\sigma^2`, "the variance of the noise ε (σ is “sigma”)"],
          ]}
        >
          <strong>In words:</strong> expected squared error = bias squared + variance + noise. “Expected” means averaged over training lists and noise.
          For the in-between model: (58 − 60)² + 6 + 9 = 19.
        </Formula>
        <p>
          In the next figure, press <strong>Play</strong>. Each thin line is one model trained on a fresh list. The gap between the thick average line
          and the dashed truth is bias. The spread of the thin lines is variance. Try degree 1, then 3, then 12.
        </p>
        <ResampledFits />
        <Trap
          title="“variance and noise are the same thing”"
          wrong="Real prices are random, so that randomness is the model's variance. A better model will remove it."
          right="Variance is how much your model's guess changes between training lists (6 for the in-between model). Noise is how much real prices differ around the true value (9)."
          why="You can reduce variance with more data or a steadier model. No model can remove the noise, so the expected test error never goes below σ²."
        />
      </Section>

      <Section id="tradeoff" title="The trade-off" eyebrow="Core idea">
        <p>
          A stiff rule is steady but leans. A bendy rule can follow the truth but jumps. Turning the dial usually lowers one part and raises the other.
          This is the <strong>bias–variance trade-off</strong>. You want the lowest total, not the lowest of one part.
        </p>
        <QuickCheck
          kind="predict"
          question="You collect 10 times more data of the same kind. For a very flexible model, which part shrinks the most?"
          options={["Bias squared", "Variance", "Noise", "All three equally"]}
          answer={1}
          explanation="Variance. With more examples, two training lists look more alike, so the fitted models agree more. The noise stays the same, and bias mostly depends on what shapes the model can draw. Try the list sizes in the figure below."
        />
        <p>
          The figure repeats the experiment for every degree. Move the degree slider and find the lowest point of the red curve. Then change n, the
          number of examples in each training list. The vertical scale is a log scale: each step up means 10 times more.
        </p>
        <TradeoffCurve />
      </Section>

      <Section id="levers" title="Which fix moves which part" eyebrow="In practice">
        <p>Think of your two dart problems. To fix a lean, give the model more freedom or better clues. To fix a spread, steady it.</p>
        <CompareTable
          head={["What you do", "Bias", "Variance"]}
          rows={[
            ["Use a more flexible model (higher degree, deeper tree)", "down", "up"],
            ["Regularize: hold the model back", "up a little", "down"],
            ["Get more training data", "about the same", "down"],
            ["Bagging or random forest", "about the same", "down"],
            ["Boosting", "down", "can go up"],
            ["Add better features (inputs)", "down", "can go up"],
          ]}
          caption="These are the usual directions, not guarantees."
        />
        <ul>
          <li>
            <strong>Regularization</strong> puts a limit or a fee on the model so it cannot react too strongly. <strong>Ridge</strong>,{" "}
            <strong>lasso</strong> and <strong>weight decay</strong> charge for large weights (the numbers the model learns).{" "}
            <strong>Early stopping</strong> ends training before the model starts memorising.
          </li>
          <li>
            <strong>Bagging</strong> trains many models on random resamples of the data and averages them. A <strong>random forest</strong> does this
            with decision trees (chains of yes/no questions).
          </li>
          <li>
            <strong>Boosting</strong> adds small models one after another. Each one works on what the earlier ones still get wrong.
          </li>
        </ul>
        <Callout kind="tip" title="How to tell which problem you have">
          Plot the error on training data and on <strong>validation data</strong> (held-back examples used to choose settings) as you add more data.
          This is a <strong>learning curve</strong>. Both errors high and close together: bias, so add flexibility or features. A big gap: variance, so
          add data, regularize or average several models.
        </Callout>
        <CodeBlock
          lang="python"
          title="The house example in Python"
          code={`import numpy as np

truth = 60
models = {"too simple": [48, 50, 52], "too wiggly": [40, 60, 80], "in between": [55, 58, 61]}

for name, guesses in models.items():
    g = np.array(guesses)
    bias = g.mean() - truth
    variance = g.var()                    # average squared distance from g's own average
    error = ((g - truth) ** 2).mean()     # equals bias**2 + variance
    print(name, bias, round(variance, 1), round(error, 1))`}
          output={"too simple -10.0 2.7 102.7\ntoo wiggly 0.0 266.7 266.7\nin between -2.0 6.0 10.0"}
        />
        <p>
          On real data you do not know the truth, so you pick the degree by <strong>cross-validation</strong>. Cut the data into 5 parts. Train on 4,
          check on the 5th, and repeat so that each part is checked once.
        </p>
        <CodeBlock
          lang="python"
          title="Choosing the degree with cross-validation"
          code={`import numpy as np
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from sklearn.linear_model import Ridge
from sklearn.model_selection import validation_curve

rng = np.random.default_rng(0)
X = rng.uniform(0, 1, (60, 1))
y = np.sin(2 * np.pi * X[:, 0]) + rng.normal(0, 0.3, 60)

model = make_pipeline(PolynomialFeatures(), StandardScaler(), Ridge(alpha=1e-3))
degrees = np.arange(1, 13)
train, val = validation_curve(
    model, X, y, param_name="polynomialfeatures__degree", param_range=degrees,
    cv=5, scoring="neg_mean_squared_error",   # scores are negative errors
)
print("best degree:", degrees[(-val.mean(axis=1)).argmin()])  # bottom of the validation U`}
          output="best degree: 4"
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is bias?", back: "The average prediction (over many training sets) minus the truth. A lean in one direction." },
            { front: "What is variance?", back: "How much predictions spread around their own average when the training set changes." },
            { front: "The split of expected squared error?", back: "Bias² + variance + irreducible noise." },
            {
              front: "Why does more data help a wiggly model?",
              back: "Different training sets then look more alike, so the fitted models agree more. Variance falls. Noise stays.",
            },
            {
              front: "Why does averaging many trees help?",
              back: "Their separate jumps partly cancel, so variance falls. It helps most when the trees do not all make the same mistakes.",
            },
            {
              front: "Is a model that is right on average always a good model?",
              back: "No. Its single guesses can be far off. You train one model, so variance counts too.",
            },
            {
              front: "Will more data fix an underfitting model?",
              back: "Usually not. A straight line stays straight. Add flexibility or better features.",
            },
            { front: "Truth 60. Guesses 40, 60, 80. Bias, variance, average squared error?", back: "Bias 0. Variance (400 + 0 + 400) ÷ 3 = 266.7. Error 0² + 266.7 = 266.7." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "A straight line is the classic steady but stiff model." },
            { href: "/machine-learning/regularization", title: "Regularization", why: "Accept a little bias to cut a lot of variance." },
            { href: "/machine-learning/cross-validation", title: "Cross-validation", why: "How to find the bottom of the U with the data you have." },
            { href: "/machine-learning/random-forests", title: "Random forests", why: "Averaging many jumpy trees to get one steady model." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Bias", body: "The average guess is off the truth, often because the model is too stiff. Leads to underfitting." },
            { title: "Variance", body: "The guess changes a lot with the training set. Leads to overfitting." },
            { title: "The split", body: "Expected squared error = bias² + variance + irreducible noise." },
            { title: "Two errors", body: "Training error falls as flexibility grows. Test error is often U-shaped. A big gap between them signals overfitting." },
            {
              title: "Fixes",
              body: "High variance: more data, regularization, bagging, a simpler model. High bias: a more flexible model, better features, less regularization.",
            },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What are bias and variance?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> bias is a steady lean away from the truth, and variance is how much the answer jumps when the data change.
                </p>
                <p>
                  Bias is the gap between a model&apos;s average prediction (over training sets) and the truth. It comes from wrong assumptions or too
                  little flexibility. Variance is how much predictions change from one training set to another.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How can you tell overfitting from underfitting?",
            a: (
              <p>
                Compare two errors. Underfitting: training and validation error are both high. Overfitting: training error is low but validation error
                is much higher. A learning curve or a validation curve (error against model flexibility) shows which.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "State the bias-variance decomposition for squared error.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> expected squared error = bias² + variance + noise.
                </p>
                <p>
                  E[(y − f̂(x))²] = (E[f̂(x)] − f(x))² + Var(f̂(x)) + σ². The expectation is over training sets and noise. The last term is irreducible.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does regularization affect bias and variance?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it usually trades a little more bias for less variance.
                </p>
                <p>
                  It shrinks the learned weights, so the model reacts less to the particular sample, at the cost of a small systematic distortion. It
                  helps when the drop in variance is bigger than the rise in bias². Choose its strength by cross-validation.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why do random forests reduce variance but not bias much?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> averaging cancels the jumps of single trees, but it cannot cancel a lean they all share.
                </p>
                <p>
                  Each deep tree has low bias and high variance. Say each of B trees has variance σ² (here the variance of a tree, not the noise) and
                  any two have correlation ρ (“rho”, how alike their errors are). Their average has variance ρσ² + (1 − ρ)σ²/B. Training each tree on a
                  resample and letting it see a random subset of features lowers ρ. The average of low-bias trees stays low-bias.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Modern deep nets fit the training data exactly yet do well on new data. Does that break the trade-off?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it breaks the simple U-shaped picture, not the formula.
                </p>
                <p>
                  Fitting every training point exactly is called interpolation. Past that point, test error can fall a second time as the model grows.
                  This is <strong>double descent</strong>. It is linked to implicit regularization: the way the training method and the network design
                  favour smoother solutions. The decomposition still holds, but variance need not keep rising with the number of parameters.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
