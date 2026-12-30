import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BoostingStepper, LearningRateTradeoff, NegativeGradient, OverfitCurve } from "./widgets/gradient-boosting";

/** Three golf shots, each aimed at the distance that is still left to the hole. */
function GolfPicture() {
  return (
    <svg
      viewBox="0 0 260 130"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A golf course: a long first shot lands short of the hole, a second shorter shot covers part of the rest, and a third tiny shot gets closer still"
    >
      <line x1={10} y1={100} x2={250} y2={100} stroke="#a1a1aa" strokeWidth={1.5} />
      <path d="M 20 100 Q 80 10 140 100" fill="none" stroke="#4f46e5" strokeWidth={2.5} />
      <path d="M 140 100 Q 170 45 200 100" fill="none" stroke="#ea580c" strokeWidth={2.5} />
      <path d="M 200 100 Q 213 70 226 100" fill="none" stroke="#16a34a" strokeWidth={2.5} />
      <line x1={240} y1={100} x2={240} y2={50} stroke="#52525b" strokeWidth={1.5} />
      <polygon points="240,50 222,57 240,64" fill="#dc2626" />
      {[20, 140, 200, 226].map((x) => (
        <circle key={x} cx={x} cy={100} r={4} fill="#18181b" />
      ))}
      <text x={80} y={46} fontSize={11} textAnchor="middle" fill="#4f46e5">
        first guess
      </text>
      <text x={171} y={64} fontSize={11} textAnchor="middle" fill="#c2410c">
        fix 1
      </text>
      <text x={213} y={76} fontSize={11} textAnchor="middle" fill="#15803d">
        fix 2
      </text>
      <text x={240} y={118} fontSize={11} textAnchor="middle" fill="#52525b">
        hole
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          In golf, your first shot rarely drops into the hole. It only gets you closer. You do not go back and start again. You look at the distance
          that is still left, and aim the next shot at exactly that.
        </p>
        <p>
          Gradient boosting predicts numbers the same way, for example house prices. It starts with a rough guess. Then it adds many small fixes, one
          after another. Each fix is aimed at what the guess is still missing.
        </p>
      </Lead>

      <BigIdea
        hook="Make a rough guess. Then keep adding small fixes, each one trained on what is still missing."
        because="Every fix only has to handle the mistake that is left, so many weak helpers add up to a strong predictor."
      >
        <GolfPicture />
      </BigIdea>

      <Section id="by-hand" title="Three houses, two fixes" eyebrow="Start here">
        <p>Three houses, with their size and their price (say in lakh rupees):</p>
        <CompareTable head={["", "House 1", "House 2", "House 3"]} rows={[["Size", "1", "2", "3"], ["Price", "10", "20", "60"]]} />
        <p>
          <strong>First guess:</strong> give every house the average price, (10 + 20 + 60) ÷ 3 = <strong>30</strong>.
        </p>
        <p>
          <strong>The misses</strong> (real price minus guess) are −20, −10 and +30. To score the guess, square each miss and add them up: 400 + 100 +
          900 = <strong>1400</strong>. Lower is better.
        </p>
        <p>
          <strong>A tiny fixer:</strong> now build a <strong>tree</strong>, which is a set of yes/no questions. Ours asks only one: “is the size 3 or
          more?” Each answer gets the average miss of its houses. Yes (house 3) gets +30. No (houses 1 and 2) gets (−20 − 10) ÷ 2 = −15. We tried the
          other possible question, “size 2 or more?”, and it leaves bigger misses.
        </p>
        <p>
          <strong>Be careful:</strong> we add only <strong>half</strong> of what the tree says.
        </p>
        <CompareTable
          head={["Round 1", "House 1", "House 2", "House 3"]}
          rows={[
            ["Guess before", "30", "30", "30"],
            ["Miss", "−20", "−10", "+30"],
            ["Tree says", "−15", "−15", "+30"],
            ["Add half", "−7.5", "−7.5", "+15"],
            ["New guess", "22.5", "22.5", "45"],
            ["New miss", "−12.5", "−2.5", "+15"],
          ]}
        />
        <p>The squared misses now add up to 387.5, down from 1400.</p>
        <QuickCheck
          kind="predict"
          question="We build a second tree. What numbers should it learn?"
          options={["The prices: 10, 20, 60", "The first misses again: −20, −10, +30", "The new misses: −12.5, −2.5, +15", "The new guesses: 22.5, 22.5, 45"]}
          answer={2}
          explanation="Only what is still missing. The second tree never sees the prices. Its target is the list of misses left after round 1. The table below does that round."
        />
        <CompareTable
          head={["Round 2", "House 1", "House 2", "House 3"]}
          rows={[
            ["Guess before", "22.5", "22.5", "45"],
            ["Miss", "−12.5", "−2.5", "+15"],
            ["Tree says", "−7.5", "−7.5", "+15"],
            ["Add half", "−3.75", "−3.75", "+7.5"],
            ["New guess", "18.75", "18.75", "52.5"],
            ["New miss", "−8.75", "1.25", "+7.5"],
          ]}
        />
        <p>
          The second tree asked the same question again. Later trees may ask a different one. The total is now <strong>134.375</strong>. It fell every round: 1400 → 387.5 → 134.375. The guesses are creeping towards 10, 20 and 60.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["The first guess of 30", "initial constant", "F₀"],
            ["Real price minus current guess", "residual", "y − F"],
            ["A tiny tree with one question", "weak learner (a stump)", "h"],
            ["One round: fit a tree, add part of it", "stage", "m"],
            ["Adding only half", "learning rate, or shrinkage", "η (say “eta”)"],
            ["How many rounds you run", "number of trees", "M"],
          ]}
        />
      </Section>

      <Section id="additive" title="The model is a running total" eyebrow="Basics">
        <p>
          Think of a shop bill. It starts with one amount, and each item adds a little. Here the final guess is the first guess plus all the small
          fixes. That is called an <strong>additive model</strong>.
        </p>
        <Formula
          tex={String.raw`F_m(x) = F_{m-1}(x) + \eta\, h_m(x)`}
          label="Additive update"
          where={[
            [String.raw`x`, "what you know about one row (the house size)"],
            [String.raw`F_m(x)`, "the guess after m trees"],
            [String.raw`F_0`, "the first guess, here the average price"],
            [String.raw`h_m(x)`, "what tree number m says, having learnt the current misses"],
            [String.raw`\eta`, "learning rate, typically 0.01 to 0.3 (we used 0.5 to keep the sums short)"],
          ]}
        >
          <strong>In words:</strong> new guess = old guess + learning rate × what the new tree says. For house 3 in round 1: 30 + 0.5 × 30 = 45.
        </Formula>
        <p>
          Below is the same loop on 40 noisy points. Press the step buttons. Watch the red lines (the misses) get shorter and lose their pattern.
        </p>
        <BoostingStepper />
        <Callout kind="intuition" title="Why small trees?">
          <p>
            Each tree only needs to catch a part of what is left. A deep tree (many questions in a row) would chase every miss at once, including
            random luck. So trees usually have a <strong>depth</strong> (questions in a row) between 1 and 8. Depth 1 is called a{" "}
            <strong>stump</strong>.
          </p>
          <p>
            Boosting mainly reduces <strong>bias</strong>: mistakes made because a model is too simple. A random forest does the opposite job. It
            averages many deep trees to reduce <strong>variance</strong>: how much the answer changes when the training rows change.
          </p>
        </Callout>
        <QuickCheck
          question="With a learning rate of 0.1 instead of 1, what happens after the same small number of trees?"
          options={["The guesses have moved closer to the targets", "Each tree moves them only a tenth as far, so you need more trees", "Nothing changes, since the trees are the same", "The model is always more overfit"]}
          answer={1}
          explanation="Each tree adds only a tenth of what it says, so the model walks in smaller steps. You make up for it with more trees. (Later trees are also different, because the misses they see are different.)"
        />
      </Section>

      <Section id="overfitting" title="When to stop adding trees" eyebrow="Core">
        <p>
          A student who memorizes last year&apos;s paper scores full marks on it and poorly on a new one. A model can do the same. So we keep some rows
          aside and never train on them. They are the <strong>validation set</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="You keep adding trees long past the best point. What happens to the miss on the training rows?"
          options={["It goes up", "It usually keeps falling", "It freezes"]}
          answer={1}
          explanation="It usually keeps falling, so it cannot tell you when to stop. The miss on the validation rows turns upward instead. The figure below shows both."
        />
        <p>
          Drag “Trees shown” and compare the two curves. The height is the <strong>MSE</strong> (mean squared error: the average squared miss). Then raise
          the depth or the learning rate. The validation curve usually turns up sooner.
        </p>
        <OverfitCurve />
        <p>
          Fitting random luck in the training rows is <strong>overfitting</strong>. The usual cure is <strong>early stopping</strong>: watch the
          validation miss and keep the number of trees where it was lowest.
        </p>
        <Trap
          title="“the validation error at the best tree count is the model's real error”"
          wrong="Validation MSE was lowest at 40 trees, so report that MSE as the result."
          right="Keep a third pile of rows, the test set. Choose 40 on validation, then report the error on the test set (or use nested cross-validation)."
          why="You picked 40 because it looked best on those rows. That makes their score a little too kind."
        />
      </Section>

      <Section id="shrinkage" title="Small steps or many trees?" eyebrow="Core">
        <p>
          Small steps need more steps. The learning rate <Tex>{String.raw`\eta`}</Tex> and the number of trees <Tex>{String.raw`M`}</Tex> trade off
          against each other. With small steps, many different trees share the work. That often gives a slightly lower validation error, though not on
          every data set.
        </p>
        <p>In the figure, compare the four curves. Look at where each dot (best point) sits, and how fast each curve rises after it.</p>
        <LearningRateTradeoff />
        <Callout kind="tip">
          <p>
            A good recipe: fix a small learning rate such as 0.05, allow a large number of trees, and let early stopping choose{" "}
            <Tex>{String.raw`M`}</Tex>.
          </p>
        </Callout>
      </Section>

      <Section id="gradient" title="Why it is called gradient boosting" eyebrow="Advanced">
        <p>
          Walking downhill in fog, you feel the slope under your feet and step the other way from uphill. Here the hill is the{" "}
          <strong>loss</strong>: a number that says how wrong one guess is. You move the guess.
        </p>
        <p>
          Use half the squared miss as the loss. For house 3 at the start, the guess is 30 and the price is 60. The slope of the loss there is −30: the
          loss falls as the guess rises. Flip the sign and you get +30, which is exactly the miss.
        </p>
        <p>
          That slope is the <strong>gradient</strong>. So the miss points downhill. A tree cannot move each row freely, so it learns the downhill
          numbers as well as its questions allow. This is <strong>gradient descent</strong> (step by step downhill) done with trees.
        </p>
        <Formula
          tex={String.raw`r_{im} = -\left.\frac{\partial L(y_i, F(x_i))}{\partial F(x_i)}\right|_{F=F_{m-1}}`}
          label="Pseudo-residual"
          where={[
            [String.raw`r_{im}`, "the number tree m must learn for row i"],
            [String.raw`L`, "the loss"],
            [String.raw`y_i`, "the real value of row i"],
            [String.raw`F(x_i)`, "the current guess for row i"],
            [String.raw`\partial L / \partial F`, "the slope: how fast the loss changes when you nudge the guess"],
            [String.raw`F = F_{m-1}`, "measure the slope at the guess made so far"],
          ]}
        >
          <strong>In words:</strong> for each row, take the slope of the loss at your current guess and flip its sign. With{" "}
          <Tex>{String.raw`L = \tfrac12 (y - F)^2`}</Tex> this is <Tex>{String.raw`y - F`}</Tex>, so 60 − 30 = 30.
        </Formula>
        <p>
          Because these numbers are not always the plain miss, they are called <strong>pseudo-residuals</strong>. Any loss that has a slope can be
          plugged in. Absolute error (the size of the miss, without its sign) gives only +1 or −1. <strong>Log loss</strong>, used for yes/no
          questions, gives <Tex>{String.raw`y - p`}</Tex>. Here y is 1 or 0 and p is the predicted chance of 1.
        </p>
        <p>
          In the figure, slide the guess and watch the red line (the slope). Then switch the loss. <strong>Huber</strong> loss acts like squared error
          for small misses and like absolute error for big ones.
        </p>
        <NegativeGradient />
        <QuickCheck
          question="For yes/no prediction with log loss, what does each new tree learn?"
          options={["y − F, where F is a raw score", "y − p, where p is the current predicted chance", "The sign of y − p", "p(1 − p)"]}
          answer={1}
          explanation="The model keeps a raw score F, called the log-odds. The sigmoid function squeezes it into a chance p between 0 and 1. The downhill number for F is y − p. Trees learn it, and F is updated."
        />
        <Callout kind="note" title="Going deeper: what goes in the leaves">
          <p>
            A <strong>leaf</strong> is an end of the tree, where its answer sits. For squared error the answer is the average miss. For other losses,
            libraries first choose the questions, then recompute each leaf value to lower the true loss (a “line search”). XGBoost takes a{" "}
            <strong>Newton step</strong>: it uses both the slope (gradient) and how fast the slope changes (second derivative, or Hessian). It uses both
            to choose the questions too.
          </p>
        </Callout>
      </Section>

      <Section id="practice" title="Settings and comparisons" eyebrow="Practice">
        <p>These are the settings you turn most, with their names in two popular libraries, XGBoost and LightGBM.</p>
        <CompareTable
          caption="The knobs that matter most. A setting you choose before training is called a hyperparameter."
          head={["Role", "XGBoost", "LightGBM", "Effect"]}
          rows={[
            ["Step size", "learning_rate (eta)", "learning_rate", "Smaller is safer, needs more trees"],
            ["Number of trees", "n_estimators", "n_estimators", "Set high, use early stopping"],
            ["Tree size", "max_depth", "num_leaves, max_depth", "Main control of bias against variance"],
            ["Rows per tree (subsampling)", "subsample", "bagging_fraction", "Random part of the rows, steadier model"],
            ["Columns per tree", "colsample_bytree", "feature_fraction", "Makes trees less alike"],
            ["Regularization (penalties)", "lambda, alpha, gamma", "lambda_l2, lambda_l1, min_gain_to_split", "Holds back large leaf values and weak questions"],
            ["Leaf size", "min_child_weight", "min_data_in_leaf", "Stops tiny, noisy leaves"],
          ]}
        />
        <p>
          Boosting is often compared with a <strong>random forest</strong>, which uses <strong>bagging</strong>: many trees, each trained on a random
          resample of the rows, then averaged.
        </p>
        <CompareTable
          caption="Random forest (bagging) against boosting."
          head={["", "Random forest", "Gradient boosting"]}
          rows={[
            ["Training", "Independent trees, side by side", "One after another, each uses the last"],
            ["Trees", "Deep: low bias, high variance", "Shallow: high bias, low variance"],
            ["Main effect", "Reduces variance", "Reduces bias; small steps also tame variance"],
            ["More trees overfit?", "No, the score levels off", "Yes, so stop early"],
            ["Needs tuning", "Little", "A lot"],
            ["Wrong labels and odd values", "Copes well", "Can chase them"],
          ]}
        />
        <p>Three well-known libraries do gradient boosting:</p>
        <ul>
          <li>
            <strong>XGBoost</strong> uses slope and curvature, and penalizes big leaf values and big trees.
          </li>
          <li>
            <strong>LightGBM</strong> grows the most useful leaf first (leaf-wise). It groups values into bins (histograms) for speed.
          </li>
          <li>
            <strong>CatBoost</strong> handles category columns (such as city) itself. Its “ordered boosting” limits a row from learning its own answer.
          </li>
        </ul>
        <p>First, the three houses with scikit-learn. It gives the same guesses and totals as our tables:</p>
        <CodeBlock
          lang="python"
          title="The three houses"
          code={`import numpy as np
from sklearn.ensemble import GradientBoostingRegressor

size = np.array([[1], [2], [3]])
price = np.array([10, 20, 60])

model = GradientBoostingRegressor(n_estimators=2, learning_rate=0.5, max_depth=1)
model.fit(size, price)
for guess in model.staged_predict(size):
    print(guess, ((price - guess) ** 2).sum())`}
          output={`[22.5 22.5 45. ] 387.5
[18.75 18.75 52.5 ] 134.375`}
        />
        <p>Early stopping needs more rows, so here we make up 1,000 of them:</p>
        <CodeBlock
          lang="python"
          title="Gradient boosting with early stopping"
          code={`import xgboost as xgb
from sklearn.datasets import make_regression
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import train_test_split

# made-up data: 1,000 rows, 5 inputs, noisy target
X, y = make_regression(n_samples=1000, n_features=5, noise=20, random_state=0)
X_tr, X_val, y_tr, y_val = train_test_split(X, y, test_size=0.2, random_state=0)

# scikit-learn: stop after 10 rounds with no improvement
gbr = GradientBoostingRegressor(
    n_estimators=1000, learning_rate=0.05, max_depth=3, subsample=0.8,
    validation_fraction=0.2, n_iter_no_change=10, random_state=0,
).fit(X_tr, y_tr)
print(gbr.n_estimators_)  # trees actually used

# XGBoost: you hand it the validation rows yourself
model = xgb.XGBRegressor(
    n_estimators=2000, learning_rate=0.05, max_depth=4,
    subsample=0.8, colsample_bytree=0.8, reg_lambda=1.0,
    early_stopping_rounds=50, eval_metric="rmse", random_state=0,
)
model.fit(X_tr, y_tr, eval_set=[(X_val, y_val)], verbose=False)
print(model.best_iteration)  # best round, counted from 0`}
          output={`315
311`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "The update rule of gradient boosting?", back: "New guess = old guess + learning rate × new tree.\nF_m = F_(m−1) + η × h_m" },
            { front: "For squared error, what is the first guess and what does each tree learn?", back: "First guess: the average of the target. Each tree learns the residuals: real value − current guess." },
            { front: "What is a pseudo-residual?", back: "The slope of the loss at the current guess, with its sign flipped. For ½ × squared error it is y − F. For log loss it is y − p." },
            { front: "Why is it called “gradient” boosting?", back: "Each tree learns the negative gradient of the loss, the downhill direction. So adding trees is gradient descent on the predictions." },
            { front: "Why add only a small part of each tree?", back: "No single tree gets too much say. Many small steps usually do better on new data, but you need more trees." },
            { front: "Do more trees never hurt, as in a random forest?", back: "No. Boosting can overfit: the training miss keeps falling while the validation miss rises. Use early stopping." },
            { front: "Is the best validation score a fair final score?", back: "No. You picked the tree count using those rows, so it is a little too kind. Report the score on a separate test set." },
            { front: "Real 50, guess 30, tree says +20, η = 0.1. New guess and miss?", back: "New guess = 30 + 0.1 × 20 = 32.\nNew miss = 50 − 32 = 18." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/decision-trees", title: "Decision trees", why: "The small yes/no trees that do each fix." },
            { href: "/machine-learning/random-forests", title: "Random forests", why: "Also many trees, but built side by side and averaged." },
            { href: "/machine-learning/linear-regression", title: "Linear regression", why: "The same squared misses and the same downhill steps." },
            { href: "/interpretability/shap", title: "SHAP", why: "Explains which inputs pushed a boosted model's answer up or down." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Running total", body: "F_m = F_{m-1} + η h_m. Each tree learns the pseudo-residuals of the model so far." },
            { title: "Gradient view", body: "Pseudo-residuals are negative gradients of the loss. For squared error that is y − F; for log loss, y − p." },
            { title: "Small trees, small steps", body: "Weak learners reduce bias. A small η slows each step and usually helps on new data." },
            { title: "Early stopping", body: "The training miss usually keeps falling. Choose the tree count where the validation miss is lowest." },
            { title: "Versus random forest", body: "Boosting is one after another and cuts bias. Forests are side by side and cut variance. Boosting needs more tuning but is often more accurate." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How does gradient boosting differ from a random forest?",
            a: (
              <p>
                <strong>In short:</strong> a forest averages independent trees; boosting adds trees that fix each other. A random forest averages many
                deep, independently trained trees to reduce variance. Gradient boosting trains shallow trees one after another, each fitted to the errors
                of the model so far, to reduce bias. Boosting can overfit as trees are added; forests level off.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What does the learning rate do?",
            a: "It shrinks how much each tree adds. Smaller values make progress more gradual, which acts as a brake on overfitting and usually helps on new data. The price is more trees and longer training.",
          },
          {
            level: "Medium",
            q: "Why do we say we fit the negative gradient?",
            a: (
              <p>
                <strong>In short:</strong> it is the direction that lowers the loss fastest. Treat the predictions themselves as the things to adjust.
                The steepest way down is the negative gradient of the loss with respect to F. The tree approximates this direction using the features. For
                half the squared error it equals the residual y − F.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you choose the number of trees?",
            a: "Use a small learning rate, a generous maximum number of trees, and early stopping on a validation set or cross-validation (repeating the split several ways). Then report performance on an untouched test set.",
          },
          {
            level: "Hard",
            q: "What does XGBoost add beyond plain gradient boosting?",
            a: (
              <p>
                <strong>In short:</strong> a better step, built-in penalties and faster tree building. It uses a second-order Taylor approximation of the
                loss (gradient and Hessian), an explicit regularization term on the number of leaves and on leaf weights (gamma, lambda), shrinkage, row
                and column subsampling, splits that handle missing and sparse values, and parallel split finding.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Your boosted model has low training error but high validation error. What do you try?",
            a: (
              <p>
                <strong>In short:</strong> make the model more careful, then check the data. Lower the learning rate, reduce depth or num_leaves, raise
                min_child_weight or min_data_in_leaf, add subsample and colsample, increase lambda or alpha, and use early stopping. Also check for target
                leakage (an input that secretly contains the answer) and noisy or duplicated rows. Consider a robust loss such as Huber if outliers
                dominate.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
