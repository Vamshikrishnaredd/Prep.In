import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { EncodingFigure, ImputationFigure, ScalingKnnFigure, TargetLeakFigure, TransformFigure } from "./widgets/feature-engineering";

/** Four people: A, B, C, D. Left: raw numbers, so age almost vanishes. Right: both columns from 0 to 1. 1 = 100 px. */
function SameScalePicture() {
  return (
    <svg
      viewBox="0 0 260 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four people drawn twice. With raw numbers they sit on one upright line and B is closest to A. With both columns on a 0 to 1 scale they spread out and C is closest to A."
    >
      <text x={50} y={16} fontSize={11} textAnchor="middle" fill="#52525b">
        raw numbers
      </text>
      <text x={190} y={16} fontSize={11} textAnchor="middle" fill="#52525b">
        same 0 to 1 scale
      </text>
      <line x1={50} y1={150} x2={50} y2={50} stroke="#a1a1aa" strokeWidth={1.5} />
      <rect x={140} y={50} width={100} height={100} fill="none" stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={140} y1={150} x2={150} y2={138} stroke="#ea580c" strokeWidth={3} />
      <circle cx={50} cy={150} r={4} fill="#4f46e5" />
      <circle cx={50} cy={148} r={4} fill="#18181b" />
      <circle cx={50} cy={138} r={4} fill="#18181b" />
      <circle cx={50} cy={50} r={4} fill="#18181b" />
      <circle cx={140} cy={150} r={4} fill="#4f46e5" />
      <circle cx={240} cy={148} r={4} fill="#18181b" />
      <circle cx={150} cy={138} r={4} fill="#18181b" />
      <circle cx={190} cy={50} r={4} fill="#18181b" />
      <text x={58} y={155} fontSize={11} fill="#18181b">
        A and B
      </text>
      <text x={58} y={140} fontSize={11} fill="#18181b">
        C
      </text>
      <text x={58} y={54} fontSize={11} fill="#18181b">
        D
      </text>
      <text x={132} y={158} fontSize={11} textAnchor="end" fill="#18181b">
        A
      </text>
      <text x={248} y={144} fontSize={11} fill="#18181b">
        B
      </text>
      <text x={154} y={134} fontSize={11} fill="#18181b">
        C
      </text>
      <text x={198} y={54} fontSize={11} fill="#18181b">
        D
      </text>
      <text x={190} y={168} fontSize={10} textAnchor="middle" fill="#52525b">
        age →
      </text>
      <text x={8} y={100} fontSize={10} fill="#52525b" transform="rotate(-90 14 100)">
        salary →
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Anil is 25 and earns ₹5,00,000 a year. Bina is 65 and earns ₹5,10,000. Chitra is 29 and earns ₹5,60,000. Who is most like Anil? You would
          probably say Chitra. A computer that compares the plain numbers says Bina.
        </p>
        <p>
          A model sees only numbers, in whatever units you give it. Feature engineering means preparing those numbers so that the model reads them
          fairly. We will fix Anil&apos;s case by hand first.
        </p>
      </Lead>

      <BigIdea
        hook="A model believes your numbers exactly as you write them. So put them on fair scales, and never invent an order or a value."
        because="Salaries differ by thousands and ages differ by tens. Added together raw, salary drowns out age. After both columns run from 0 to 1, each one can matter."
      >
        <SameScalePicture />
      </BigIdea>

      <Section id="by-hand" title="Who is most like Anil?" eyebrow="Start here">
        <p>Here are four people. Dev is new.</p>
        <CompareTable
          head={["Person", "Age", "Salary"]}
          rows={[
            ["Anil", "25", "₹5,00,000"],
            ["Bina", "65", "₹5,10,000"],
            ["Chitra", "29", "₹5,60,000"],
            ["Dev", "45", "₹10,00,000"],
          ]}
        />
        <p>
          A computer measures how far apart two people are, much as you measure a line on graph paper. Take the age gap and the salary gap. Square
          both, add them, and take the square root. The result is the <strong>distance</strong>. A small distance means “alike”.
        </p>
        <QuickCheck
          kind="predict"
          question="The computer uses the plain numbers. Who comes out closest to Anil?"
          options={["Chitra: nearly the same age", "Bina: 40 years older, ₹10,000 more", "Dev: in the middle by age", "Bina and Chitra tie"]}
          answer={1}
          explanation="Bina. The salary gap of 10,000 is far smaller than Chitra's gap of 60,000. A 40-year age gap hardly changes the total. The table below shows it."
        />
        <CompareTable
          head={["Anil to", "Age gap", "Salary gap", "Distance"]}
          rows={[
            ["Bina", "40", "10,000", "10,000.1"],
            ["Chitra", "4", "60,000", "60,000.0"],
            ["Dev", "20", "5,00,000", "5,00,000.0"],
          ]}
        />
        <p>
          The distance is almost exactly the salary gap. Age has no real say, only because salary is written with bigger numbers. The fix is to give
          both columns the same range, from 0 to 1.
        </p>
        <StepsList
          items={[
            { title: "Find the smallest and largest of each column", body: "Age: 25 and 65, a range of 40. Salary: ₹5,00,000 and ₹10,00,000, a range of ₹5,00,000." },
            { title: "Turn every value into (value − smallest) ÷ range", body: "Chitra's age: (29 − 25) ÷ 40 = 0.1. Chitra's salary: 60,000 ÷ 5,00,000 = 0.12." },
            { title: "Measure the distances again", body: "Anil is now (0, 0). Chitra is (0.1, 0.12), so the distance is √(0.01 + 0.0144) = 0.156." },
          ]}
        />
        <CompareTable
          head={["Person", "Age", "Salary", "Distance"]}
          rows={[
            ["Anil", "0", "0", "-"],
            ["Bina", "1", "0.02", "1.000"],
            ["Chitra", "0.1", "0.12", "0.156"],
            ["Dev", "0.5", "1", "1.118"],
          ]}
          caption="Distance is measured from Anil. Chitra is now by far the closest."
        />

        <SubHeading>A second tiny case: a city column</SubHeading>
        <p>
          Anil lives in Delhi, Bina in Mumbai, Chitra in Chennai and Dev in Delhi. A model adds and multiplies, and it cannot do that with a name. You
          could number the cities: Chennai = 1, Delhi = 2, Mumbai = 3. But now the numbers claim that Mumbai is three times Chennai, and that Delhi
          sits halfway between them. You never meant that.
        </p>
        <p>Instead, give each city its own column. Write 1 if the person lives there and 0 if not.</p>
        <CompareTable
          head={["Person", "Chennai", "Delhi", "Mumbai"]}
          rows={[
            ["Anil", "0", "1", "0"],
            ["Bina", "0", "0", "1"],
            ["Chitra", "1", "0", "0"],
            ["Dev", "0", "1", "0"],
          ]}
          caption="Each row has exactly one 1. No city is bigger than another."
        />

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["One column of facts, such as age", "feature"],
            ["Putting columns on similar ranges", "scaling"],
            ["(value − smallest) ÷ range", "min-max scaling"],
            ["(value − average) ÷ usual spread (next section)", "standardization"],
            ["One 0/1 column for each city", "one-hot encoding"],
            ["Cities numbered 1, 2, 3", "ordinal codes"],
          ]}
        />
        <p>
          Preparing features like this is <strong>feature engineering</strong>. Next you will see more about scaling and encoding. Then come lopsided
          columns, missing values, new columns you build yourself, and how to do it all without cheating.
        </p>
      </Section>

      <Section id="scaling" title="Scaling: who gets a say" eyebrow="Basics">
        <p>
          Picture a group vote where one person shouts. In raw numbers, salary shouts. <strong>Scaling</strong> makes every column speak at a similar
          volume. There are three common recipes.
        </p>
        <ul>
          <li>
            <strong>Standardization</strong>: subtract the average (the <strong>mean</strong>), then divide by the usual distance from it (the{" "}
            <strong>standard deviation</strong>, or std).
          </li>
          <li>
            <strong>Min-max</strong>: your by-hand recipe. The smallest becomes 0 and the largest becomes 1.
          </li>
          <li>
            <strong>Robust scaling</strong>: subtract the middle value (the <strong>median</strong>). Then divide by the width of the middle half of the
            data (the <strong>interquartile range</strong>, or IQR).
          </li>
        </ul>
        <Formula
          label="Standardization, min-max, robust scaling"
          tex={String.raw`z=\frac{x-\mu}{\sigma}\qquad x'=\frac{x-x_{\min}}{x_{\max}-x_{\min}}\qquad x''=\frac{x-\text{median}}{\text{IQR}}`}
          where={[
            [String.raw`x`, "one value in a column"],
            [String.raw`\mu,\ \sigma`, "mean and std of the column, taken from the training rows (the rows the model learns from)"],
            [String.raw`x_{\min},\ x_{\max}`, "smallest and largest training value"],
            [String.raw`\text{IQR}`, "75th percentile minus 25th percentile (the values a quarter and three quarters of the way up)"],
          ]}
        >
          <strong>In words:</strong> move the column so that a chosen centre becomes 0, then divide by a measure of its width. For Anil&apos;s age of
          25: standardized (25 − 41) ÷ 15.7 = −1.02; min-max (25 − 25) ÷ 40 = 0; robust (25 − 37) ÷ 22 = −0.55.
        </Formula>
        <CodeBlock
          title="The four people in Python"
          code={`import numpy as np
from sklearn.preprocessing import MinMaxScaler, StandardScaler, OneHotEncoder

# Anil, Bina, Chitra, Dev: age, yearly salary
people = np.array([[25, 500000], [65, 510000], [29, 560000], [45, 1000000]])

def from_anil(X):
    return np.linalg.norm(X[1:] - X[0], axis=1)    # to Bina, Chitra, Dev

print(from_anil(people).round(1))
print(from_anil(MinMaxScaler().fit_transform(people)).round(3))
print(from_anil(StandardScaler().fit_transform(people)).round(3))

city = [["Delhi"], ["Mumbai"], ["Chennai"], ["Delhi"]]
enc = OneHotEncoder(sparse_output=False)
table = enc.fit_transform(city)
print(enc.categories_[0])
print(table.astype(int))`}
          output={`[ 10000.1  60000.  500000. ]
[1.    0.156 1.118]
[2.54  0.385 2.722]
['Chennai' 'Delhi' 'Mumbai']
[[0 1 0]
 [0 0 1]
 [1 0 0]
 [0 1 0]]`}
        />
        <p>Standardization gives the same winner as min-max: Chitra, at 0.385.</p>
        <p>
          The figure uses <strong>k-NN</strong> (k nearest neighbours). To label a new person, it finds the k closest known people and lets them vote.
          Here the true group depends on age and income equally. Press each scaler and watch the coloured areas. Then add one huge income with the
          outlier slider. An <strong>outlier</strong> is a value far away from the rest.
        </p>
        <ScalingKnnFigure />
        <Callout kind="intuition" title="What you should see">
          <p>
            With no scaling the border is flat: income decides everything, and 80% of new people are labelled correctly. After standardizing, the
            border tilts and the score is 87%. Now push the outlier to the end. That one income stretches the std and the range, so all normal incomes
            get squeezed together. Standardization falls to 61% and min-max to 57%. Robust scaling stays at 87%, because one row barely moves the median
            and the IQR.
          </p>
        </Callout>
        <p>
          Which models care? It helps to know that many models multiply each column by a number they learn, called its <strong>weight</strong>.
        </p>
        <CompareTable
          head={["Model", "Scale?", "Why"]}
          rows={[
            ["k-NN, k-means (grouping by distance), SVM (finds a wide border between classes)", "Yes", "They measure distances, so units matter"],
            ["PCA (finds the directions in which data spreads most)", "Yes", "A column in big units looks more spread out"],
            ["Linear and logistic regression, neural nets", "Usually", "Helps training, and makes the penalty on weights fair"],
            ["Decision trees, random forests, boosting", "No", "They only ask “is x above some cut?”, so order is all that matters"],
            ["Naive Bayes", "No", "It looks at each column separately"],
          ]}
        />
        <p>
          Two words in that table. <strong>Gradient descent</strong> trains a model in small steps, and columns of very different sizes make it slow.{" "}
          <strong>Regularization</strong> (ridge, lasso) charges a fee for large weights. A column in tiny units needs a large weight, so it pays an
          unfair fee.
        </p>
        <Callout kind="note" title="Going deeper: exceptions">
          <p>
            Plain linear regression with no penalty, solved with its direct formula, gives the same predictions with or without scaling. An SVM with an
            RBF kernel (a similarity score based on distance) is very sensitive to units.
          </p>
        </Callout>
        <p>
          One rule matters more than the choice of recipe. You keep some rows aside to test the model later: the <strong>test</strong> rows. The rest
          are the <strong>training</strong> rows. A scaler learns numbers, such as a mean. It must learn them from the training rows only.
        </p>
        <Trap
          title="“scaling is harmless, so I can do it before splitting the data”"
          wrong="Take the mean and std of all 1,000 rows. Scale everything. Then keep 200 rows aside for testing."
          right="Keep the 200 test rows aside first. Take the mean and std of the other 800. Use those same two numbers on the test rows."
          why="Otherwise facts about the test rows slip into training. This is called leakage, and it makes the test score look better than it should."
        />
        <QuickCheck
          question="You standardize all features and then train a gradient-boosted tree model (many small trees added one after another). What changes?"
          options={["It trains much faster", "It gets more accurate because the features are comparable", "Essentially nothing", "It can no longer split on those features"]}
          answer={2}
          explanation="A tree rule such as income > 60,000 becomes z > some other number, and picks exactly the same training rows. Trees only care about the order of the values."
        />
      </Section>

      <Section id="encoding" title="Turning names into numbers" eyebrow="Core">
        <p>
          A <strong>categorical</strong> column holds names, such as city or plan. Each different name is a <strong>category</strong>, or level. Turning
          names into numbers is called <strong>encoding</strong>.
        </p>
        <ul>
          <li>
            <strong>One-hot</strong>: one 0/1 column per category. It invents no order, but 500 categories need 500 columns.
          </li>
          <li>
            <strong>Ordinal codes</strong>: one column of numbers. It is right only when a real order exists, such as small = 1, medium = 2, large = 3.
          </li>
        </ul>
        <p>
          A third way replaces each city by the average answer of its rows. The answer you want to predict is the <strong>target</strong> (also called
          the <strong>label</strong>), so this is <strong>target encoding</strong>. In the figure, y = 1 means the customer left. Press each encoding and
          read the new columns the model would receive.
        </p>
        <EncodingFigure />
        <Trap
          title="“numbering the cities 0, 1, 2, 3 is a fine way to save columns”"
          wrong="Austin = 0, Boston = 1, Chicago = 2, Denver = 3. A linear model now treats Denver as three times Boston."
          right="Use one 0/1 column per city, so each city gets its own weight."
          why="A linear model multiplies the code by one weight, and k-NN measures gaps between codes. Trees cope better, because they can cut the codes many times."
        />

        <SubHeading>Thousands of categories, and target encoding</SubHeading>
        <p>
          Some columns have thousands of categories: PIN codes, user ids. This is called <strong>high cardinality</strong> (cardinality = the number of
          different values). One-hot then makes thousands of columns that are almost all zeros. Target encoding needs one column. The danger: a
          row&apos;s own answer is part of its own category average. If a PIN code has only one row, the “average” is that row&apos;s answer.
        </p>
        <QuickCheck
          kind="predict"
          question="The categories are random labels, unrelated to the answer. There are 40 of them and 120 training rows. After plain target encoding, how does the new column look on the training rows?"
          options={["Useless, as it should be", "Strongly linked to the answer", "All zeros", "Exactly equal to the answer in every row"]}
          answer={1}
          explanation="Strongly linked: the correlation is about 0.56 (0 means no link, 1 a perfect straight-line link). Each category holds about 3 rows, so each row's answer is a big part of its average. On new rows the link is about 0. Try it below."
        />
        <p>
          Move the slider. Compare the training bar with the test bar. A large gap means the model would learn something that is not real.
        </p>
        <TargetLeakFigure />
        <p>The safe recipe has two parts.</p>
        <ul>
          <li>
            <strong>Out-of-fold</strong>: cut the training rows into parts, called folds. Encode each row using the answers of the other folds only.
          </li>
          <li>
            <strong>Smoothing</strong>: a category with few rows is pulled toward the overall average.
          </li>
        </ul>
        <Formula
          label="Smoothed target encoding"
          tex={String.raw`\tilde{\mu}_c=\frac{n_c\,\bar y_c+m\,\bar y}{n_c+m}`}
          where={[
            [String.raw`\tilde{\mu}_c`, "the new number for category c"],
            [String.raw`n_c`, "how many rows category c has"],
            [String.raw`\bar y_c`, "the average answer in category c"],
            [String.raw`\bar y`, "the average answer over all rows"],
            [String.raw`m`, "how hard to pull toward the overall average (you choose it)"],
          ]}
        >
          <strong>In words:</strong> mix the category&apos;s own average with the overall average. Few rows: trust the overall average. A category with
          one row, answer 1, an overall average of 0.5 and m = 2 gets (1 × 1 + 2 × 0.5) ÷ (1 + 2) = 0.67, not 1.
        </Formula>
        <p>Test rows use the averages learned from all the training rows.</p>
        <Callout kind="tip" title="Other choices for many categories">
          <p>
            Group rare categories into “other”. Use how often each category appears (<strong>frequency encoding</strong>). Let a fixed function send
            each name to one of, say, 1,000 columns (<strong>hashing</strong>). Or let a neural net learn a short list of numbers for each category (an{" "}
            <strong>embedding</strong>).
          </p>
        </Callout>
      </Section>

      <Section id="transforms" title="Lopsided columns" eyebrow="Core">
        <p>
          Picture the salaries in a town. Most are modest, and a few are enormous. A column with a long tail on the large side is{" "}
          <strong>right-skewed</strong>. Prices, counts and waiting times often look like this. The few huge values pull the average up and can tilt a
          straight-line fit on their own.
        </p>
        <p>
          A <strong>log</strong> squeezes large values much more than small ones. With base 10, the values 10, 100 and 1,000 become 1, 2 and 3. Unequal
          gaps of 90 and 900 become equal. The log is one member of the <strong>Box-Cox</strong> family of reshaping rules.
        </p>
        <Formula
          label="Box-Cox (requires x > 0)"
          tex={String.raw`x^{(\lambda)}=\begin{cases}\dfrac{x^{\lambda}-1}{\lambda}&\lambda\neq 0\\[6pt]\ln x&\lambda=0\end{cases}`}
          where={[
            [String.raw`x^{(\lambda)}`, "the new value"],
            [String.raw`\lambda`, "“lambda”, the strength setting; usually picked so the result looks most like a bell curve (maximum likelihood)"],
            [String.raw`\ln x`, "the natural log of x"],
          ]}
        >
          <strong>In words:</strong> raise x to the power λ, subtract 1 and divide by λ. When λ = 0, take the log instead. λ = 1 leaves the shape
          unchanged, λ = 0.5 acts like a square root, and λ = 0 is the log.
        </Formula>
        <p>
          <strong>Yeo-Johnson</strong> is a version that also works with zero and negative values. A <strong>quantile transform</strong> goes further: it
          uses only each value&apos;s rank, and can force a bell shape. You lose how far apart the values were.
        </p>
        <p>
          In the figure, try each transform. Look for a balanced bar chart (a histogram) on the left and points that follow the line on the right. R squared is the
          share of the ups and downs that the line explains.
        </p>
        <TransformFigure />
        <Callout kind="note" title="Going deeper: transforming the target">
          <p>
            You can also take the log of the thing you predict, such as a house price. Then turn each prediction back with exp, the opposite of ln. If
            the errors on the log scale are balanced, this gives the typical (median) price, not the average price.
          </p>
        </Callout>
      </Section>

      <Section id="missing" title="Missing values" eyebrow="Core">
        <p>
          Some people leave the income box empty. Filling a gap with a value is called <strong>imputation</strong>. The common choice is to write the
          average of the others into every gap (<strong>mean imputation</strong>).
        </p>
        <p>
          Suppose the gaps fall purely by chance. This is called <strong>missing completely at random</strong>. Then the average stays about right. But
          many rows now share one exact value. So the column looks less spread out (its <strong>variance</strong>, the std squared, falls). Its links
          with other columns (<strong>correlations</strong>) look weaker too.
        </p>
        <ul>
          <li>
            <strong>Median</strong> filling is safer for lopsided columns, because a few huge values do not move the median much.
          </li>
          <li>
            A <strong>missing indicator</strong> is an extra 0/1 column that says “this was empty”. It helps when the gap itself is a clue, for example
            when high earners skip the question.
          </li>
        </ul>
        <p>
          Raise the fraction missing and watch the red bar grow while the std falls. Then switch on “high earners skip the question”.
        </p>
        <ImputationFigure />
        <Callout kind="intuition" title="What you should see">
          <p>
            When high earners skip, the gaps are no longer random (<strong>missing not at random</strong>). The filled mean is now too low. The missing
            flag wins back much of the fit: at 30% missing, R squared rises from 0.11 to 0.43. But no simple fill recovers the incomes that are gone.
          </p>
        </Callout>
        <QuickCheck
          question="A column has 40% of its values missing completely at random, and you fill them with the mean. What is the biggest side effect?"
          options={["The column mean changes a lot", "The spread is too small and correlations with other columns are weaker", "The model cannot be trained", "The column becomes categorical"]}
          answer={1}
          explanation="The mean stays about right, but 40% of the rows now sit on one value. Predicting each gap from the other columns, or filling several times with different plausible values (multiple imputation), reduces the problem."
        />
      </Section>

      <Section id="creating" title="Building new features, safely" eyebrow="Advanced">
        <p>Sometimes the useful number is not in the table yet. You build it.</p>
        <ul>
          <li>
            <strong>Interactions and polynomials</strong>: a linear model only adds up separate columns. To use age times income, you must make that
            column. Degree-2 polynomial features add all squares and all pairs, about d² ÷ 2 columns for d features, written{" "}
            <Tex>{String.raw`O(d^2)`}</Tex>. They need scaling and regularization. Trees find such combinations by themselves.
          </li>
          <li>
            <strong>Date and time</strong>: pull out the hour, weekday, month, weekend flag or days since an event. On a clock, 23:00 and 00:00 are
            neighbours, but 23 and 0 are far apart. So place the hour on a circle with its sine and cosine.
          </li>
          <li>
            <strong>Ratios and summaries</strong>: spend per visit, or visits in the last 30 days, often beat the raw columns.
          </li>
        </ul>
        <p>
          One test for every new feature: would you know this value at the moment you must predict? If not, it is leakage.
        </p>
        <p>
          A <strong>Pipeline</strong> chains the preparation steps and the model into one object. In <strong>cross-validation</strong> you train several
          times, each time testing on a different fold. The Pipeline relearns every step from the training folds each time. Read the code from the
          bottom up: the model is preparation followed by logistic regression (a model that outputs a chance).
        </p>
        <CodeBlock
          title="A Pipeline: every step is learned inside the training folds"
          code={`import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder, PowerTransformer, TargetEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score

# 400 made-up customers. y = 1 means the customer left.
rng = np.random.default_rng(0)
n = 400
X = pd.DataFrame({
    "salary": rng.lognormal(13.2, 0.6, n),
    "age": rng.integers(25, 66, n).astype(float),
    "tenure": rng.integers(0, 10, n).astype(float),
    "plan": rng.choice(["basic", "plus"], n),
    "city": rng.choice(["Chennai", "Delhi", "Mumbai"], n),
    "pin_code": rng.integers(0, 50, n).astype(str),
})
score = 1.5 - 0.4 * X["tenure"] + 1.0 * (X["plan"] == "basic") - 0.5
y = (rng.random(n) < 1 / (1 + np.exp(-score))).astype(int)
X.loc[rng.random(n) < 0.1, "salary"] = np.nan          # some gaps

pre = ColumnTransformer([
    ("skewed", Pipeline([
        ("impute", SimpleImputer(strategy="median", add_indicator=True)),
        ("power", PowerTransformer(method="yeo-johnson")),
    ]), ["salary"]),
    ("plain", Pipeline([
        ("impute", SimpleImputer(strategy="median")),
        ("scale", StandardScaler()),
    ]), ["age", "tenure"]),
    ("low", OneHotEncoder(handle_unknown="ignore"), ["plan", "city"]),
    ("high", TargetEncoder(smooth="auto", random_state=0), ["pin_code"]),
])

model = Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=1000))])
# ROC AUC: 0.5 is guessing, 1.0 is perfect
scores = cross_val_score(model, X, y, cv=5, scoring="roc_auc")
print(scores.round(2), scores.mean().round(2))`}
          output={`[0.7  0.8  0.86 0.8  0.8 ] 0.79`}
          highlightLines={[28, 35, 38, 40]}
        />
        <Callout kind="note" title="Why a Pipeline">
          <p>
            <code>fit</code> means “learn the numbers” and <code>transform</code> means “apply them”. The Pipeline learns on the training folds and only
            applies on the validation fold (the one held back for scoring). Preparing the whole dataset before <code>cross_val_score</code> is the
            classic leakage bug. <code>TargetEncoder</code> also does its own out-of-fold encoding on the training rows.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Standardization: what is the recipe?", back: "z = (value − mean) ÷ standard deviation. Both numbers come from the training rows." },
            { front: "Min-max scaling: what is the recipe?", back: "(value − smallest) ÷ (largest − smallest). On the training rows the results run from 0 to 1." },
            { front: "Age 29, youngest 25, oldest 65. Min-max value?", back: "(29 − 25) ÷ (65 − 25) = 4 ÷ 40 = 0.1." },
            { front: "Why does k-NN need scaling?", back: "It adds up squared gaps. A column with big numbers, such as salary, decides the distance almost alone." },
            { front: "Why do decision trees not need scaling?", back: "A split only asks whether a value is above a cut. Scaling keeps the order, so the same rows go left and right." },
            { front: "Can you number cities 1, 2, 3 for a linear model?", back: "No. That invents an order and equal steps. Use one 0/1 column per city (one-hot)." },
            { front: "Can you fit the scaler on all the data before splitting?", back: "No. Test rows would leak into training. Split first, learn on the training rows, apply to the test rows." },
            { front: "Smoothed target encoding: the formula?", back: "(rows × category mean + m × overall mean) ÷ (rows + m). Use other folds only for training rows." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/knn", title: "k-NN", why: "The model in the Anil example. Distances make scaling essential." },
            { href: "/machine-learning/cross-validation", title: "Cross-validation", why: "Where leakage hides, and why every preparation step goes inside the folds." },
            { href: "/machine-learning/regularization", title: "Regularization", why: "Its fee on large weights is fair only when columns are on similar scales." },
            { href: "/machine-learning/decision-trees", title: "Decision trees", why: "They split on order, so they skip the scaling step." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Scale for distances and gradient descent", body: "k-NN, SVM, k-means, PCA, neural nets and penalized linear models need it. Trees do not." },
            { title: "Learn from training rows only", body: "Scalers, imputers, encoders and transforms learn numbers. Put them in a Pipeline so each fold learns its own." },
            { title: "Pick the scaler", body: "Standardize by default. Min-max for columns with known limits. Robust (median, IQR) when there are outliers." },
            { title: "Encode by meaning", body: "One-hot for a few unordered categories. Ordinal only for a real order. Smoothed out-of-fold target encoding or hashing for thousands." },
            { title: "Skew and gaps", body: "Log, Box-Cox or Yeo-Johnson for long tails. Median plus a missing flag for gaps. Mean filling shrinks the spread." },
          ]}
        />
      </Section>

      <Section id="interview" title="Interview questions">
        <InterviewQuestions
          items={[
            {
              level: "Easy",
              q: "Why does k-NN need feature scaling?",
              a: "In short: otherwise the column with the biggest numbers decides who is a neighbour. k-NN ranks neighbours by distance. A large-range feature (income) dominates the sum of squared differences and drowns out a small-range one (age). Scaling gives each feature a comparable influence.",
            },
            {
              level: "Easy",
              q: "Do random forests need scaling? Why not?",
              a: "In short: no, because trees only care about order. A random forest is many decision trees voting. Each split compares one feature with a threshold, so a strictly increasing change of that feature (one that never changes the order) can produce the same groups of training rows. Only the threshold's value changes.",
            },
            {
              level: "Medium",
              q: "When do you prefer robust scaling to standardization?",
              a: "In short: when the column has outliers or a heavy tail. Extreme values pull the mean and the std, which squeezes the typical rows together. The median and the IQR barely move. Robust scaling does not remove the outlier. It only stops the outlier from setting the scale.",
            },
            {
              level: "Medium",
              q: "What is wrong with one-hot encoding a PIN-code or zip-code column, and what are the options?",
              a: "In short: far too many columns for far too little data each. You get thousands of sparse (almost all zero) columns, high memory use, overfitting on rare codes, and codes at test time that were never seen. Options: group rare codes, frequency encoding, feature hashing, embeddings, or smoothed out-of-fold target encoding.",
            },
            {
              level: "Hard",
              q: "Explain target leakage in naive target encoding and how to prevent it.",
              a: "In short: a row's own answer hides inside its encoded value. For rare categories the value is nearly the label itself, so the model trusts it too much and fails on new data. Prevent it by encoding each training row from other folds, smoothing toward the global mean with the row count and a prior weight m, and using full training statistics for validation and test rows. Keep all of this inside cross-validation.",
            },
            {
              level: "Hard",
              q: "You impute missing values with the mean before splitting into train and test. What goes wrong, and what is the right way?",
              a: "In short: the test set leaks into training. The fill value was computed using test rows, so the test score can be a little too good. Split first, learn the fill value on the training rows, and apply it to the test rows, for example with SimpleImputer inside a Pipeline. Also consider a missing-indicator column, because mean filling hides which values were absent and shrinks the variance.",
            },
          ]}
        />
      </Section>
    </>
  );
}
