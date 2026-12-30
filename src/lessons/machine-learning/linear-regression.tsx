import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DragTheData, FitByHand, GradientDescentLab, ResidualDiagnostics } from "./widgets/linear-regression";

/** Five students, the best line (39 + 7 × hours) and the miss of each student. 1 hour = 40 px, 1 mark = 4 px. */
function FiveStudentsPicture() {
  // [x, y of the real marks, y of the line]
  const pts = [
    [40, 140, 136],
    [80, 120, 108],
    [120, 60, 80],
    [160, 40, 52],
    [200, 40, 24],
  ];
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five dots for five students, a straight line through them, and a short vertical gap from each dot to the line"
    >
      <line x1={20} y1={160} x2={228} y2={160} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={20} y1={160} x2={20} y2={14} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={20} y1={150} x2={220} y2={10} stroke="#4f46e5" strokeWidth={2.5} />
      {pts.map(([x, y, line]) => (
        <g key={x}>
          <line x1={x} y1={y} x2={x} y2={line} stroke="#ea580c" strokeWidth={3} />
          <circle cx={x} cy={y} r={4} fill="#18181b" />
        </g>
      ))}
      <text x={113} y={73} fontSize={11} textAnchor="end" fill="#c2410c">
        a miss
      </text>
      <text x={228} y={174} fontSize={10} textAnchor="end" fill="#52525b">
        hours studied →
      </text>
      <text x={26} y={20} fontSize={10} fill="#52525b">
        marks ↑
      </text>
    </svg>
  );
}

/** What each line says for the five students, then (the miss → the miss squared). */
const TWO_LINES = [
  ["1", "45", "40 (5 → 25)", "46 (−1 → 1)"],
  ["2", "50", "50 (0 → 0)", "53 (−3 → 9)"],
  ["3", "65", "60 (5 → 25)", "60 (5 → 25)"],
  ["4", "70", "70 (0 → 0)", "67 (3 → 9)"],
  ["5", "70", "80 (−10 → 100)", "74 (−4 → 16)"],
  ["Average", "", "30", "12"],
].map((row) => row.map((cell) => cell.replaceAll(" ", "\u00a0")));

export default function LinearRegression() {
  return (
    <>
      <Lead>
        <p>
          You know how long five students studied and what marks they got. A new student studied for 3.5 hours. What marks would you expect? Linear
          regression answers this by drawing the best straight line through the five dots and reading the answer off the line.
        </p>
        <p>
          We will do it by hand first, then give every part its proper name. The same steps come back in almost every model: make a guess, score the
          guess, improve it, then check whether you can trust it.
        </p>
      </Lead>

      <BigIdea
        hook="Draw the straight line that makes the squared misses as small as possible. Then read your predictions off that line."
        because="A miss is the gap between a real value and the line. Squaring the gap makes one big miss cost more than several small ones, so the best line avoids big misses."
      >
        <FiveStudentsPicture />
      </BigIdea>

      <Section id="by-hand" title="Five students, two lines" eyebrow="Start here">
        <p>Here are the five students:</p>
        <CompareTable head={["Hours studied", "1", "2", "3", "4", "5"]} rows={[["Marks", "45", "50", "65", "70", "70"]]} />
        <p>Two friends each suggest a line that turns hours into marks:</p>
        <ul>
          <li>
            <strong>Line A</strong>: start at 30 marks and add 10 for every hour.
          </li>
          <li>
            <strong>Line B</strong>: start at 39 marks and add 7 for every hour.
          </li>
        </ul>
        <QuickCheck
          kind="predict"
          question="Line A is exactly right for two of the five students. Line B is not exactly right for anyone. Which line fits better overall?"
          options={["Line A: two perfect hits beat none", "Line B: it has no very big miss", "They are equally good", "Two lines cannot be compared"]}
          answer={1}
          explanation="Line B. We score a line by its average squared miss. Line A is perfect for two students but misses the last one by 10 marks, and 10 × 10 = 100 is a heavy price. The table below shows the full count."
        />
        <CompareTable
          head={["Hours", "Real", "Line A", "Line B"]}
          rows={TWO_LINES}
          caption="In each cell: what the line says, then (the miss → the miss squared). The last row is the average of the squared misses."
        />
        <p>
          Line B wins, 12 against 30. In fact <strong>no straight line scores below 12</strong> for these five students. Linear regression is the
          recipe that finds Line B for you.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Hours: the thing you know", "feature, or input", "x"],
            ["Real marks: the thing you want to predict", "target", "y"],
            ["What the line says", "prediction", "ŷ (say “y-hat”)"],
            ["Real marks minus what the line says", "residual, or error", "y − ŷ"],
            ["7 marks added for each extra hour", "slope, or weight", "w"],
            ["39 marks at zero hours", "intercept, or bias", "b"],
            ["12, the average squared miss", "mean squared error", "MSE"],
          ]}
        />
        <Callout kind="example" title="Using the finished model">
          <p>
            The new student studied for 3.5 hours. Line B says 39 + 7 × 3.5 = <strong>63.5 marks</strong>. That is all a trained model does: it puts
            the new x into the line.
          </p>
        </Callout>
      </Section>

      <Section id="the-model" title="The score, written as a formula" eyebrow="Basics">
        <p>
          The model is <Tex>{String.raw`\hat y = w x + b`}</Tex>. Every pair (w, b) is a different line, so we need one number that says how good a
          line is. That number is the <strong>mean squared error</strong>: take each miss, square it, and average the squares. Lower is better.
        </p>
        <Formula
          label="Mean squared error"
          tex={String.raw`\text{MSE}(w,b) = \frac{1}{n}\sum_{i=1}^{n}\big(y_i - (w x_i + b)\big)^2`}
          where={[
            [String.raw`y_i`, "the real value of point i"],
            [String.raw`w x_i + b`, "what the line says for it"],
            [String.raw`y_i - \hat y_i`, "the residual (the miss)"],
            [String.raw`\textstyle\sum`, "add this up over all points"],
            [String.raw`n`, "the number of points"],
          ]}
        >
          <strong>In words:</strong> real value minus line, squared, added up over all points, divided by how many points there are. For Line B: (1 + 9
          + 25 + 9 + 16) ÷ 5 = 12.
        </Formula>
        <p>Why square the misses? Three reasons:</p>
        <ul>
          <li>
            <strong>Nothing cancels out.</strong> Without squares, a miss of +5 and a miss of −5 would add up to 0 and look perfect.
          </li>
          <li>
            <strong>Big misses cost more.</strong> A miss twice as large costs four times as much.
          </li>
          <li>
            <strong>It is easy to solve.</strong> The score becomes a smooth bowl, so there is a formula for its lowest point.
          </li>
        </ul>
        <p>
          In the game below, every miss is drawn as a real square. Drag the two ends of the line until the squares look as small as you can make them.
          Then press <strong>Snap to best fit</strong> and compare.
        </p>
        <FitByHand />
        <QuickCheck
          question="One point has a miss of 4 and nine points have a miss of 1. Which adds more to the total squared error?"
          options={["The nine small misses (9 vs 4)", "The single big miss (16 vs 9)", "They add the same", "It depends on the slope"]}
          answer={1}
          explanation={
            <>
              Squared, the big miss adds 4² = 16, while the nine small ones add 9 × 1² = 9. This is why the best line works so hard to avoid big
              misses, and why one odd point (an <strong>outlier</strong>) can pull it away from all the others.
            </>
          }
        />
      </Section>

      <Section id="closed-form" title="Find the best line without guessing" eyebrow="Core">
        <p>
          You do not have to try thousands of lines. There is a direct recipe. People call it the <strong>closed-form solution</strong>, which only
          means: an answer you can calculate in one go. Here it is for the five students.
        </p>
        <StepsList
          items={[
            { title: "Find the two averages", body: "Average hours = 3. Average marks = 60." },
            {
              title: "Do hours and marks move together?",
              body: "For each student, multiply (hours − 3) by (marks − 60), then add up: 30 + 10 + 0 + 10 + 20 = 70. A big positive number means more hours go with more marks.",
            },
            { title: "How spread out are the hours?", body: "Square each (hours − 3) and add up: 4 + 1 + 0 + 1 + 4 = 10." },
            { title: "Slope = step 2 ÷ step 3", body: "70 ÷ 10 = 7 marks per hour." },
            { title: "Slide the line so that it passes through the averages", body: "Intercept = 60 − 7 × 3 = 39." },
          ]}
        />
        <p>The slope is 7 and the intercept is 39: exactly Line B. The formula says the same thing in symbols:</p>
        <Formula
          label="Simple linear regression (one input)"
          tex={String.raw`w^* = \frac{\sum_i (x_i-\bar x)(y_i-\bar y)}{\sum_i (x_i-\bar x)^2} = \frac{\operatorname{Cov}(x,y)}{\operatorname{Var}(x)} = r\,\frac{s_y}{s_x}, \qquad b^* = \bar y - w^*\bar x`}
          where={[
            [String.raw`\bar x,\ \bar y`, "the averages of x and y"],
            [String.raw`\operatorname{Cov}`, "covariance: how x and y move together"],
            [String.raw`\operatorname{Var}`, "variance: how spread out x is"],
            [String.raw`r`, "correlation, between −1 and 1"],
            [String.raw`s_x,\ s_y`, "standard deviations: the typical spread"],
            [String.raw`w^*,\ b^*`, "the star means “the best one”"],
          ]}
        >
          <strong>In words:</strong> slope = how much x and y move together ÷ how much x moves on its own. The second formula says that the best line
          always passes through the point of averages <Tex>{String.raw`(\bar x, \bar y)`}</Tex>.
        </Formula>
        <Callout kind="note" title="Going deeper: where the recipe comes from">
          <p>
            Picture the score as a bowl. One direction on the floor is w, the other is b, and the height is the MSE. At the lowest point the bowl is
            flat in both directions. “Flat” means that the derivative (how fast the height changes when you nudge one setting) is zero. Write down
            that both derivatives are zero, solve the two equations, and you get the two formulas above. The full derivation is in the interview
            questions at the end.
          </p>
        </Callout>
        <QuickCheck
          kind="predict"
          question="You raise one student's marks by 10. Which student tilts the line more: the one at 3 hours (the middle) or the one at 5 hours (the end)?"
          options={["The student at 3 hours", "The student at 5 hours", "Both tilt it equally", "Neither: one point cannot move the line"]}
          answer={1}
          explanation="The one at the end. Raising the middle student lifts the whole line by 2 marks, but the slope stays 7. Raising the last student changes the slope from 7 to 9. A point far from the average x works like a weight at the end of a lever, so we say it has high leverage. Drag the points below to feel it."
        />
        <DragTheData />

        <SubHeading>With many inputs</SubHeading>
        <p>
          Marks depend on more than hours. Sleep and attendance matter too. Give each input its own weight: marks = w₁ × hours + w₂ × sleep + w₃ ×
          attendance + b. We store the inputs in a table called <Tex>X</Tex>: one row per student, one column per input, and a column of 1s for the
          intercept. One formula then gives all the weights together:
        </p>
        <Formula
          label="Normal equations"
          tex={String.raw`\hat{\boldsymbol\beta} = (X^\top X)^{-1} X^\top \mathbf y`}
          where={[
            [String.raw`X \in \mathbb R^{n\times p}`, "the table: n rows (students), p columns"],
            [String.raw`\mathbf y \in \mathbb R^{n}`, "the list of n real values"],
            [String.raw`X^\top`, "X turned on its side: rows become columns"],
            [String.raw`\hat{\boldsymbol\beta}`, "all the weights, with the intercept"],
          ]}
        >
          <strong>In words:</strong> the same recipe as before, for all columns at once. <Tex>{String.raw`X^\top \mathbf y`}</Tex> is “how the inputs
          move with y”, and <Tex>{String.raw`X^\top X`}</Tex> is “how the inputs move with each other”. With matrices, dividing means multiplying by the
          inverse <Tex>{String.raw`(\cdot)^{-1}`}</Tex>.
        </Formula>
        <p>
          How do we know that no better line exists? Look at Line B&apos;s misses: −1, −3, 5, 3, −4. They add up to 0. Multiply each by its hours and
          they add up to 0 again, so the misses do not rise or fall with hours. If they did, we could tilt the line and do better. At the best line
          there is nothing left to gain.
        </p>
        <Callout kind="note" title="Going deeper: the same fact in matrix language">
          <p>
            The residuals are perpendicular to every column of <Tex>X</Tex>. So <Tex>{String.raw`X\hat{\boldsymbol\beta}`}</Tex> is the{" "}
            <strong>projection</strong> of y onto everything the columns of <Tex>X</Tex> can build, which means the closest point to y that the model
            can reach. Solving costs about <Tex>{String.raw`O(np^2 + p^3)`}</Tex> steps. That is instant for 50 inputs and far too slow for 100,000,
            which is when we switch to gradient descent.
          </p>
        </Callout>
        <CodeBlock
          title="The five students in Python"
          code={`import numpy as np
from sklearn.linear_model import LinearRegression

hours = np.array([1, 2, 3, 4, 5])
marks = np.array([45, 50, 65, 70, 70])

# scikit-learn does it in one line
model = LinearRegression().fit(hours.reshape(-1, 1), marks)
model.coef_, model.intercept_            # slope 7.0, intercept 39.0
model.predict([[3.5]])                   # 63.5 marks

# the same thing by hand
X = np.c_[np.ones(5), hours]             # a column of 1s for the intercept
np.linalg.solve(X.T @ X, X.T @ marks)    # normal equations: 39, 7
np.linalg.lstsq(X, marks, rcond=None)[0] # QR/SVD, numerically safer: 39, 7`}
          highlightLines={[8]}
        />
        <Callout kind="tip">
          <p>
            Say &quot;I&apos;d solve it with QR or SVD (<code>lstsq</code>) rather than inverting <Tex>{String.raw`X^\top X`}</Tex>.&quot; In plain
            words: when two inputs are almost copies of each other, the direct inverse blows up tiny rounding errors, and <code>lstsq</code> does not.
            The precise reason is that forming <Tex>{String.raw`X^\top X`}</Tex> squares the condition number, which measures how much small errors
            grow.
          </p>
        </Callout>
      </Section>

      <Section id="gradient-descent" title="Or walk downhill, one small step at a time" eyebrow="Core">
        <p>
          Imagine standing on a hill in thick fog. You want to reach the lowest point, but you cannot see it. You can only feel which way the ground
          slopes under your feet. So you take a small step downhill, feel again, and repeat. That is <strong>gradient descent</strong>.
        </p>
        <p>
          Here the height of the ground is the MSE, and your position is the pair (w, b). Two words to know:
        </p>
        <ul>
          <li>
            <strong>Gradient</strong>: the direction in which the error grows fastest. We step the opposite way.
          </li>
          <li>
            <strong>Learning rate</strong> <Tex>{String.raw`\eta`}</Tex> (“eta”): how big each step is.
          </li>
        </ul>
        <p>
          Try it on the five students. Start with a silly line, w = 0 and b = 0, which predicts 0 marks for everyone. Use a learning rate of 0.01:
        </p>
        <CompareTable
          head={["Steps taken", "w", "b", "MSE"]}
          rows={[
            ["0", "0", "0", "3,710"],
            ["1", "3.88", "1.20", "2,256"],
            ["10", "15.11", "5.42", "229"],
            ["100", "13.80", "14.47", "122"],
            ["1,000", "7.32", "37.84", "12.2"],
          ]}
          caption="The best possible MSE is 12, at w = 7 and b = 39."
        />
        <p>
          The first ten steps do most of the work. After that it crawls. Hold on to that question (why so slow?), because the figure below answers it.
          First, the rule for one step:
        </p>
        <Formula
          label="Gradient of MSE and the update rule"
          tex={String.raw`\frac{\partial\,\text{MSE}}{\partial w} = -\frac{2}{n}\sum_i x_i\,(y_i-\hat y_i),\quad \frac{\partial\,\text{MSE}}{\partial b} = -\frac{2}{n}\sum_i (y_i-\hat y_i),\qquad \theta \leftarrow \theta - \eta\,\nabla_\theta \text{MSE}`}
        >
          <strong>In words:</strong> for b, take the average miss and multiply by −2. For w, do the same, but multiply each miss by its x first. The
          last part is the step: new value = old value − learning rate × gradient (<Tex>{String.raw`\theta`}</Tex> stands for w and b together).{" "}
          <strong>Check step 1:</strong> the average miss is 60, so the gradient for b is −120, and b moves to 0 − 0.01 × (−120) = 1.2.
        </Formula>
        <p>
          On the left map below, every spot is one line. Press <strong>Play</strong> and watch the path. Then raise the learning rate past the limit
          and see what happens.
        </p>
        <GradientDescentLab />
        <p>
          The valley is long and narrow. Steps bounce between its steep walls and only creep along its floor, which is why progress slows down. It is
          narrow because w and b are tangled: when every x is well above 0, raising w or raising b does nearly the same thing to the line.
        </p>
        <p>
          The cure is to <strong>standardize</strong> each input first: subtract its average, then divide by its spread. With one input, the narrow
          valley becomes a round bowl. Every step then points straight at the bottom, and a larger learning rate is safe. That is the real reason we
          scale features before gradient-based training.
        </p>
        <CompareTable
          head={["", "Direct recipe (normal equations)", "Step by step (gradient descent)"]}
          rows={[
            ["Answer", "Exact, in one go", "Gets closer with every step"],
            ["Work", "O(np² + p³)", "O(np) for each pass over the data"],
            ["Settings to choose", "None", "Learning rate and number of steps"],
            ["Scale the inputs?", "Not needed", "Strongly recommended"],
            ["Use it when", "Up to a few thousand inputs", "Very many rows or inputs, data that keeps arriving, or another loss"],
          ]}
          caption="n = number of rows, p = number of inputs."
        />
      </Section>

      <Section id="assumptions" title="When can you trust the line?" eyebrow="Advanced">
        <p>
          You can push a straight line through anything, even through dots that form a circle. Whether you should believe it depends on four
          conditions. The word <strong>LINE</strong> helps you remember them:
        </p>
        <CompareTable
          head={["Letter", "In plain words", "An example where it breaks"]}
          rows={[
            ["L: linearity", "The true pattern is roughly a straight line.", "Advertising lifts sales at first, then each extra rupee helps less and less."],
            ["I: independence", "One row's miss tells you nothing about the next row's miss.", "Daily temperatures: a hot day usually follows a hot day."],
            [
              "N: normal errors",
              "The misses follow a bell curve. Needed for exact p-values and intervals on small data, not for the line itself.",
              "Incomes: most misses are small and a few are huge.",
            ],
            ["E: equal spread", "The misses are about the same size everywhere (homoscedasticity).", "Cheap houses are missed by ₹1 lakh, costly ones by ₹50 lakh."],
          ]}
        />
        <p>
          With several inputs, add one more: no input may be an exact copy or mix of the others (<strong>no perfect multicollinearity</strong>).
          Otherwise the model cannot tell which of them deserves the weight.
        </p>
        <p>
          The quickest check is a <strong>residual plot</strong>: draw each miss against the predicted value. A healthy plot looks like random dust
          around zero. A curve, a funnel or one far-away dot is a warning. Switch between the four cases:
        </p>
        <ResidualDiagnostics />

        <SubHeading>R²: how much did the line explain?</SubHeading>
        <p>
          Suppose you ignored hours and guessed the average, 60, for every student. The squared misses would add up to 550. With Line B they add up to
          60. So the line removed 490 of the 550, which is 89%. That share is <strong>R²</strong> = 0.89. An R² of 1 means that every point sits on the
          line. An R² of 0 means no better than guessing the average.
        </p>
        <Formula
          label="Coefficient of determination"
          tex={String.raw`R^2 = 1-\frac{\sum_i (y_i-\hat y_i)^2}{\sum_i (y_i-\bar y)^2},\qquad R^2_{\text{adj}} = 1-(1-R^2)\frac{n-1}{n-p-1}`}
        >
          <strong>In words:</strong> 1 − (what the line still misses ÷ what you would miss by always guessing the average). Adjusted R² also charges a
          small fee for every input you add (here p counts the inputs without the intercept). On new data R² can even fall below 0, which means worse
          than guessing the average.
        </Formula>
        <Trap
          title="“R² went up, so the new input helps”"
          wrong="Adding a column of random numbers raised R² from 0.80 to 0.81, so keep it."
          right="On training data, R² never falls when you add a column, even pure noise. Compare adjusted R², or the error on data the model has not seen."
          why="The model can always give the new column a weight of 0 and be no worse than before. Any lucky match then pushes R² up a little."
        />
        <Trap
          title="“the weight tells you what happens if you change that input”"
          wrong="The house-price model gives bathrooms a negative weight, so adding a bathroom lowers the price."
          right="A weight is the expected change in y when that input goes up by 1 and all other inputs stay the same. Big houses have more bathrooms, so area and bathrooms share the credit, and one of the two can even turn negative."
          why="When inputs move together (multicollinearity), single weights become shaky even though the predictions stay good. Check the variance inflation factor (VIF) before you read meaning into a weight."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What does linear regression make as small as possible?", back: "The mean squared error: the average of (real value − predicted value)²." },
            { front: "Best slope and intercept with one input?", back: "w = Cov(x, y) ÷ Var(x)\nb = ȳ − w × x̄\nThe line always passes through the point of averages." },
            { front: "The formula for many inputs (normal equations)?", back: "β̂ = (XᵀX)⁻¹Xᵀy\nIn code, use lstsq (QR or SVD) instead of inverting XᵀX." },
            {
              front: "Why square the misses instead of just adding them?",
              back: "Plus and minus misses cannot cancel, big misses cost much more, and the score becomes a smooth bowl with a formula for its lowest point.",
            },
            {
              front: "Why scale the inputs before gradient descent?",
              back: "Unscaled inputs make a long, narrow valley, so the steps zig-zag and crawl. Scaling makes it rounder, so larger steps are safe.",
            },
            {
              front: "R² went up after you added an input. Did the input help?",
              back: "Not proven. Training R² never falls when you add a column, even random noise. Check adjusted R² or the error on unseen data.",
            },
            {
              front: "Does a weight of 3 mean that the input causes +3?",
              back: "No. It is the expected change in y per unit, with the other inputs held fixed. It shows a link, not a cause.",
            },
            {
              front: "Points (1, 2), (2, 3), (3, 7). Best line?",
              back: "Averages are 2 and 4. Slope = (2 + 0 + 3) ÷ (1 + 0 + 1) = 2.5. Intercept = 4 − 2.5 × 2 = −1.",
            },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/logistic-regression", title: "Logistic regression", why: "The same weighted sum, squeezed into a probability between 0 and 1." },
            { href: "/machine-learning/regularization", title: "Regularization", why: "The same squared error plus a fee on large weights, which calms shaky weights." },
            { href: "/machine-learning/gradient-boosting", title: "Gradient boosting", why: "Each new tree is trained on the misses (residuals) of the model so far." },
            { href: "/deep-learning/neuron-perceptron", title: "The neuron", why: "A neuron computes wx + b too, then passes it through one more function." },
            { href: "/interpretability/readable-models", title: "Models you can read", why: "What a weight tells you about one decision, and how its units can fool you." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The goal", body: "Find the line with the smallest mean squared error. If the errors follow a bell curve, it is also the maximum likelihood line." },
            { title: "The direct recipe", body: "One input: w = Cov(x,y)/Var(x), and the line passes through (x̄, ȳ). Many inputs: β̂ = (XᵀX)⁻¹Xᵀy." },
            { title: "Step by step", body: "Gradient descent reaches the same line. Scale the inputs first. A learning rate that is too large makes it blow up." },
            { title: "Outliers", body: "Squaring makes big misses expensive, so one far-off point can drag the line. Huber loss or MAE is calmer." },
            { title: "Check the misses", body: "Plot residuals against predictions. Curve: the pattern is not a straight line. Funnel: uneven spread. Lone dot: an outlier." },
            { title: "R²", body: "The share of the spread that the line explains. It never falls when you add inputs, so use adjusted R² or held-out error." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why do we minimize squared error rather than absolute error?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> squared error is easier to solve and punishes big misses more.
                </p>
                <p>
                  It is smooth and convex (a single bowl), so there is a direct formula. It is also the maximum likelihood choice when the noise is
                  Gaussian (bell-shaped), and it predicts the conditional <em>mean</em>. Absolute error (MAE) predicts the conditional <em>median</em> and
                  is calmer with outliers, but it has a corner at zero and no direct formula. It is solved with linear programming or subgradients.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "How do you interpret a coefficient of 3.2 on 'years of experience' in a salary model (salary in $1000s)?",
            a: (
              <p>
                Take two people who are the same on every other input but differ by one year of experience. The model expects $3,200 more salary for the
                one with the extra year. This is an association, not proof that the year causes the raise, unless the data come from an experiment or you
                have controlled for all confounders (hidden factors that affect both).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What happens if two features are perfectly collinear?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the model cannot tell them apart, so there is no single best answer.
                </p>
                <p>
                  Example: if x₂ is always 2x₁, then 4x₁ + 0x₂ and 0x₁ + 2x₂ give the same predictions. In matrix terms{" "}
                  <Tex>{String.raw`X^\top X`}</Tex> is singular (it has no inverse). If the features are only nearly collinear, a solution exists, but the
                  coefficients have huge variance and unstable signs. Fixes: drop or combine features, use PCA, or add ridge (L2) regularization, which
                  makes <Tex>{String.raw`X^\top X + \lambda I`}</Tex> invertible.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Your R² is 0.92 on training data and 0.41 on test data. What's going on and what do you do?",
            a: (
              <p>
                The model has memorized the training data instead of learning the pattern. That is overfitting, usually because there are many features or
                polynomial terms for the number of rows. Reduce complexity, add regularization (ridge or lasso), get more data, and choose features with
                cross-validation. Also check that no feature leaks the answer, and that the test rows come from the same kind of data as the training rows.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Derive the slope of simple linear regression.",
            a: (
              <p>
                At the lowest point of the bowl both partial derivatives of <Tex>{String.raw`\sum (y_i - w x_i - b)^2`}</Tex> are zero. From{" "}
                <Tex>{String.raw`\partial/\partial b = 0`}</Tex> we get <Tex>{String.raw`b = \bar y - w \bar x`}</Tex>. Put that into{" "}
                <Tex>{String.raw`\partial/\partial w = 0`}</Tex> and simplify to{" "}
                <Tex>{String.raw`w = \sum (x_i-\bar x)(y_i-\bar y) / \sum (x_i-\bar x)^2`}</Tex>, which is Cov(x, y) / Var(x).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Residuals fan out as predictions grow. Are the coefficients biased? What do you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the line is still right on average, but your confidence in it is wrong.
                </p>
                <p>
                  This is heteroscedasticity (uneven spread). OLS (ordinary least squares, the method on this page) stays unbiased and consistent, but it
                  is no longer the most efficient, and the usual standard errors are wrong, so p-values and intervals can&apos;t be trusted. Use
                  heteroscedasticity-robust (Huber–White) standard errors, weighted least squares, or transform the target (log y often steadies noise that
                  grows with the value).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Show that least squares is maximum likelihood under Gaussian noise.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> if misses follow a bell curve, the most likely line is the one with the smallest squared misses.
                </p>
                <p>
                  If <Tex>{String.raw`y_i = w x_i + b + \varepsilon_i`}</Tex> with <Tex>{String.raw`\varepsilon_i \sim \mathcal N(0, \sigma^2)`}</Tex> i.i.d.,
                  the log-likelihood is <Tex>{String.raw`-\frac{n}{2}\log(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum (y_i - w x_i - b)^2`}</Tex>. The first
                  term doesn&apos;t depend on (w, b), so making the whole thing as large as possible means making the sum of squared residuals as small as
                  possible. Laplace noise gives MAE instead.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
