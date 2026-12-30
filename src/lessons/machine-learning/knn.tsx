import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CurseOfDimensionality, KRegions, NeighborVote, ScalingEffect } from "./widgets/knn";

/** The six known fruits and the mystery fruit. 1 point of sweetness or crunch = 20 px. */
function FruitMapPicture() {
  const oranges = [
    [170, 130],
    [210, 170],
    [190, 190],
  ];
  const apples = [
    [130, 70],
    [90, 90],
    [70, 50],
  ];
  return (
    <svg
      viewBox="0 0 250 230"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A map of fruits. A question mark sits in the middle. The closest fruit is an orange. A larger circle holds the three closest fruits: two apples and one orange."
    >
      <line x1={30} y1={210} x2={240} y2={210} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={30} y1={210} x2={30} y2={14} stroke="#a1a1aa" strokeWidth={1.5} />
      <circle cx={150} cy={110} r={36} fill="none" stroke="#ea580c" strokeWidth={1.5} strokeDasharray="4 3" />
      <circle cx={150} cy={110} r={74} fill="none" stroke="#4f46e5" strokeWidth={1.5} strokeDasharray="4 3" />
      {oranges.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={7} fill="#ea580c" />
      ))}
      {apples.map(([x, y]) => (
        <rect key={x} x={x - 6} y={y - 6} width={12} height={12} fill="#dc2626" />
      ))}
      <circle cx={150} cy={110} r={9} fill="#18181b" />
      <text x={150} y={114} fontSize={11} textAnchor="middle" fill="#ffffff">
        ?
      </text>
      <text x={185} y={90} fontSize={10} fill="#c2410c">
        nearest 1
      </text>
      <text x={150} y={28} fontSize={10} textAnchor="middle" fill="#4338ca">
        nearest 3
      </text>
      <text x={44} y={36} fontSize={10} fill="#52525b">
        apples ■
      </text>
      <text x={232} y={153} fontSize={10} textAnchor="end" fill="#52525b">
        oranges ●
      </text>
      <text x={240} y={224} fontSize={10} textAnchor="end" fill="#52525b">
        sweetness →
      </text>
      <text x={36} y={18} fontSize={10} fill="#52525b">
        crunch ↑
      </text>
    </svg>
  );
}

export default function Knn() {
  return (
    <>
      <Lead>
        <p>
          Someone hands you a fruit you have never seen. Is it an apple or an orange? You might compare it with fruits you already know. You find
          the ones most like it, and you see what they are.
        </p>
        <p>
          <strong>k-nearest neighbors</strong> (k-NN) does exactly this with numbers. It finds the k most similar known examples and lets them
          vote. Here k is a number you pick, such as 1 or 3.
        </p>
      </Lead>

      <BigIdea
        hook="To judge something new, find the k known things closest to it and go with the majority."
        because="Things with similar measurements usually belong to the same kind. So the closest known examples are good evidence."
        mnemonic="Measure, sort, vote."
      >
        <FruitMapPicture />
      </BigIdea>

      <Section id="by-hand" title="Name the mystery fruit" eyebrow="Start here">
        <p>
          Each fruit gets two scores from 0 to 10: how sweet it is and how crunchy it is. The mystery fruit has sweetness 6 and crunch 5. You also
          know six fruits:
        </p>
        <CompareTable
          head={["Fruit", "Kind", "Sweet", "Crunch"]}
          rows={[
            ["A", "orange", "7", "4"],
            ["B", "apple", "5", "7"],
            ["C", "apple", "3", "6"],
            ["D", "orange", "9", "2"],
            ["E", "orange", "8", "1"],
            ["F", "apple", "2", "8"],
          ]}
        />
        <p>
          Now measure how far each known fruit is from the mystery fruit. Picture the two scores as a map. The straight-line distance comes from the
          rule for a right triangle. Take the two gaps, square them, add them, and take the square root.
        </p>
        <CompareTable
          head={["Fruit", "Two gaps", "Squared, added", "Distance"]}
          rows={[
            ["A orange", "1 and 1", "1 + 1 = 2", "1.41"],
            ["B apple", "1 and 2", "1 + 4 = 5", "2.24"],
            ["C apple", "3 and 1", "9 + 1 = 10", "3.16"],
            ["D orange", "3 and 3", "9 + 9 = 18", "4.24"],
            ["E orange", "2 and 4", "4 + 16 = 20", "4.47"],
            ["F apple", "4 and 3", "16 + 9 = 25", "5.00"],
          ]}
          caption="Already sorted: the closest fruit is at the top."
        />
        <p>Now read the list from the top:</p>
        <ul>
          <li>
            <strong>Ask the nearest 1.</strong> It is fruit A. The answer is <strong>orange</strong>.
          </li>
          <li>
            <strong>Ask the nearest 3.</strong> They are A, B and C: one orange and two apples. The answer is <strong>apple</strong>.
          </li>
        </ul>
        <QuickCheck
          kind="predict"
          question="Same fruit, same data, two different answers. Which one would you usually trust more?"
          options={["The nearest 1: it is the closest match", "The nearest 3: one odd fruit cannot decide alone", "Neither can ever be used"]}
          answer={1}
          explanation="Usually the 3. A single neighbor may be a strange or wrongly labelled fruit, and then you copy its mistake. This is not a law: three is not always better than one. You find a good number by testing on examples whose answers you hid."
        />

        <SubHeading>What if one score uses a different unit?</SubHeading>
        <p>
          Keep the same six fruits and the same crunch scores. Replace sweetness with weight in grams. The mystery fruit weighs 160 g and still has
          crunch 5.
        </p>
        <CompareTable
          head={["Fruit", "Grams, crunch", "Squared, added", "Distance"]}
          rows={[
            ["E orange", "150, 1", "100 + 16", "10.8"],
            ["D orange", "145, 2", "225 + 9", "15.3"],
            ["B apple", "180, 7", "400 + 4", "20.1"],
            ["A orange", "135, 4", "625 + 1", "25.0"],
            ["C apple", "130, 6", "900 + 1", "30.0"],
            ["F apple", "210, 8", "2500 + 9", "50.1"],
          ]}
          caption="Sorted again. In each sum, the first number comes from weight and the second from crunch."
        />
        <p>
          The nearest 3 are now E, D and B, so the answer flips to <strong>orange</strong>. Look at E. Its crunch is 1 and the mystery fruit&apos;s is 5,
          yet it ranks first. Weight gaps are tens of grams, while crunch gaps are a few points. After squaring, <strong>crunch almost stops
          counting</strong>.
        </p>
        <p>
          The fix is to measure each gap against how spread out that column usually is. The typical spread is about 28 g for weight and 2.56 points
          for crunch. Divide each gap by its spread, then measure as before. The nearest 3 become A (0.97), B (1.06) and C (1.14). The answer is{" "}
          <strong>apple</strong> again.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Sweetness, crunch, weight", "features", "x"],
            ["Apple or orange", "label, or class", "y"],
            ["How many neighbors you asked", "the hyperparameter k (a setting you choose)", "k"],
            ["The rule that turns two gaps into one number", "distance metric", "d"],
            ["The answer with the most neighbors", "majority vote", ""],
            ["Dividing each column by its spread", "feature scaling", ""],
            ["No study beforehand: the work happens when you ask", "lazy learner", ""],
          ]}
        />
      </Section>

      <Section id="algorithm" title="The algorithm: ask the neighbors" eyebrow="Basics">
        <p>
          Training k-NN means storing the examples. Nothing else is learned. That is why it is called <strong>lazy</strong>. It is also{" "}
          <strong>non-parametric</strong>: it has no fixed set of learned numbers, so the model grows as the data grows. To answer for a new point x:
        </p>
        <StepsList
          items={[
            { title: "Measure", body: "Compute the distance from x to every stored example." },
            { title: "Pick", body: "Take the k closest ones. They are the neighborhood of x." },
            {
              title: "Answer",
              body: "To pick a class (classification), take the majority label. To predict a number (regression), take the average of the neighbors' numbers.",
            },
          ]}
        />
        <Formula
          label="k-NN prediction"
          tex={String.raw`\hat y(x) = \arg\max_{c}\sum_{i \in N_k(x)} w_i\,\mathbf 1[y_i = c] \qquad\qquad \hat y_{\text{reg}}(x) = \frac{\sum_{i\in N_k(x)} w_i\, y_i}{\sum_{i\in N_k(x)} w_i}`}
          where={[
            [String.raw`\hat y`, "the prediction (say “y-hat”)"],
            [String.raw`N_k(x)`, "the k stored examples closest to x"],
            [String.raw`\sum`, "add up over those neighbors"],
            [String.raw`w_i`, "how much neighbor i's vote counts: 1, or 1 ÷ its distance"],
            [String.raw`\mathbf 1[\cdot]`, "1 if the statement inside is true, else 0"],
            [String.raw`\arg\max_c`, "the class c with the biggest total"],
          ]}
        >
          <strong>In words:</strong> add up the votes for each class and pick the biggest total. For a number, average the neighbors&apos; numbers.
          For the fruit with k = 3 and one vote each: apple 2, orange 1. With votes of 1 ÷ distance: apple 0.45 + 0.32 = 0.76, orange 0.71.
        </Formula>
        <p>
          The share of neighbors in a class also works as a rough probability. Two of three neighbors were apples, so the model says 67% apple.
          In scikit-learn this is <code>predict_proba</code>.
        </p>
        <p>
          Drag the black point below and watch which points vote. Then change k and see whether the answer changes.
        </p>
        <NeighborVote />
      </Section>

      <Section id="choosing-k" title="Choosing k" eyebrow="Core">
        <p>
          A small k is like asking only your closest friend. A large k is like asking the whole town. The friend knows your case but may be wrong. The
          town is steady but ignores what is special about you.
        </p>
        <ul>
          <li>
            <strong>Small k</strong> follows every odd point. Change the data a little and the answers change a lot. This is <strong>high
            variance</strong>. It is also <strong>low bias</strong>: the model can follow any shape.
          </li>
          <li>
            <strong>Large k</strong> gives smooth, steady answers but misses real curves. This is <strong>high bias</strong> (too simple) and low
            variance.
          </li>
          <li>
            <strong>k = n</strong> (every example votes) gives every new point the most common class.
          </li>
        </ul>
        <p>
          The line where the answer switches from one class to another is the <strong>decision boundary</strong>.
        </p>
        <QuickCheck
          kind="predict"
          question="Use k = 1. Then test the model on the very examples it stored (no two identical). What share does it get right?"
          options={["About 50%", "The same share as on new data", "100%", "It depends on how you measure distance"]}
          answer={2}
          explanation="100%. Each stored point is its own nearest neighbor, at distance 0, so it copies its own label. This says nothing about new data. (Identical points with different labels are the one exception.) The figure below starts at k = 1, so you can see it."
        />
        <p>
          Slide k from 1 to 99. Watch the colored areas, then compare the error on stored points with the error on new points.
        </p>
        <KRegions />
        <p>
          So do not choose k by the score on the stored data: it always favors k = 1. Use <strong>cross-validation</strong>. Split your data into,
          say, 5 parts. Hide one part, predict it from the other four, and repeat for each part. Keep the k with the best average score.
        </p>
        <p>
          A common first guess is <Tex>{String.raw`k \approx \sqrt n`}</Tex>, where n is the number of examples. Treat it only as a starting point.
          With two classes, use an odd k so that the vote cannot tie. With more classes, ties can be broken by distance, or by letting closer
          neighbors count more.
        </p>
        <Trap
          title="“a bigger k is always safer”"
          wrong="You have 90 healthy and 10 sick patients. You set k = 100 so that every patient gets a say. Now everyone is called healthy."
          right="Try several values of k and keep the one that does best on hidden data."
          why="With k = n the neighbors are the whole data set, so the features of the new patient no longer matter."
        />
        <CodeBlock
          title="The fruits in Python"
          code={`from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

kinds = ["orange", "apple", "apple", "orange", "orange", "apple"]   # fruits A to F

scores = [[7, 4], [5, 7], [3, 6], [9, 2], [8, 1], [2, 8]]           # sweetness, crunch
for k in (1, 3):
    model = KNeighborsClassifier(n_neighbors=k).fit(scores, kinds)
    print(k, model.predict([[6, 5]])[0])

grams = [[135, 4], [180, 7], [130, 6], [145, 2], [150, 1], [210, 8]]  # weight, crunch
raw = KNeighborsClassifier(n_neighbors=3).fit(grams, kinds)
scaled = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=3)).fit(grams, kinds)
print(raw.predict([[160, 5]])[0], scaled.predict([[160, 5]])[0])`}
          output={`1 orange
3 apple
orange apple`}
        />
        <p>
          On real data you let the computer try many settings. A <strong>pipeline</strong> is a chain of steps run as one model: here, scale and
          then vote.
        </p>
        <CodeBlock
          title="Choose k by cross-validation (scaling included)"
          code={`from sklearn.datasets import make_moons
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = make_moons(n_samples=300, noise=0.3, random_state=0)   # practice data
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

pipe = make_pipeline(StandardScaler(), KNeighborsClassifier())
grid = {"kneighborsclassifier__n_neighbors": range(1, 52, 2),
        "kneighborsclassifier__weights": ["uniform", "distance"],
        "kneighborsclassifier__p": [1, 2]}          # Manhattan or Euclidean
search = GridSearchCV(pipe, grid, cv=5, scoring="accuracy").fit(X_train, y_train)
print(search.best_params_, search.best_score_)
print(search.score(X_test, y_test))                  # data never used so far`}
          highlightLines={[10]}
        />
        <Callout kind="note" title="Going deeper: why a larger k is steadier">
          <p>
            The prediction is an average of k labels. Suppose the labels are noisy and roughly independent. Averaging k of them shrinks the variance
            (how much the answer jumps around) roughly like 1/k. But the extra neighbors come from farther away, where the true answer may differ.
            That drift is bias.
          </p>
        </Callout>
      </Section>

      <Section id="distance" title="Distance metrics and feature scaling" eyebrow="Core">
        <p>
          “Nearest” needs a rule for distance. On a map you can fly straight, like a bird. In a city with square blocks you walk along the streets.
          Gaps of 3 and 4 give 5 for the bird (<strong>Euclidean</strong> distance) and 3 + 4 = 7 for the walker (<strong>Manhattan</strong>{" "}
          distance). Both belong to one family, the <strong>Minkowski distance</strong>.
        </p>
        <Formula
          label="Minkowski distance"
          tex={String.raw`d_p(x, z) = \Big(\sum_{j=1}^{d} |x_j - z_j|^p\Big)^{1/p}, \qquad p=1:\ \text{Manhattan},\quad p=2:\ \text{Euclidean},\quad p\to\infty:\ \max_j |x_j - z_j|`}
          where={[
            [String.raw`x,\ z`, "the two points you compare"],
            [String.raw`j`, "which feature; there are d features"],
            [String.raw`|x_j - z_j|`, "the gap in feature j, without its sign"],
            [String.raw`p`, "the power that picks the member of the family"],
          ]}
        >
          <strong>In words:</strong> raise each gap to the power p, add them up, and take the p-th root. For fruit B the gaps are 1 and 2. With p = 2
          the distance is √(1 + 4) = 2.24. With p = 1 it is 1 + 2 = 3. A very large p leaves only the biggest gap, 2.
        </Formula>
        <p>
          Every feature enters this sum in its own units. A feature with big numbers, such as income, can drown one with small numbers, such as age.
          It does so even when the small one matters more. The usual cure is to <strong>standardize</strong> each feature: subtract its average, then
          divide by its spread (the standard deviation). The result is called a <strong>z-score</strong>. Switch the toggle below and watch which
          people become neighbors.
        </p>
        <ScalingEffect />
        <Trap
          title="“scale the whole data set first, then split off the test data”"
          wrong="Compute the average and spread from all 1,000 rows, then keep 200 rows for testing."
          right="Split first. Compute the average and spread from the 800 training rows, and use those same numbers on the 200 test rows. A Pipeline does this for you."
          why="The test rows must stay unseen. Using them for the average and spread lets information leak into training."
        />
        <p>Other kinds of data call for other rules:</p>
        <CompareTable
          head={["Metric", "Formula", "Use it for"]}
          rows={[
            ["Euclidean (L2)", "√Σ(xⱼ − zⱼ)²", "Number features that are on similar scales (after standardizing)."],
            ["Manhattan (L1)", "Σ|xⱼ − zⱼ|", "Block-by-block movement. One very large gap distorts it a bit less."],
            ["Cosine distance", "1 − x·z / (‖x‖‖z‖)", "Text and embeddings (lists of numbers that stand for meaning). Direction matters, length does not."],
            ["Hamming", "number of positions that differ", "Yes/no features, including one-hot columns (one column per category)."],
            ["Mahalanobis", "√((x−z)ᵀ Σ⁻¹ (x−z))", "Features that move together. Σ (the covariance) records how, and the formula corrects for it."],
          ]}
          caption="Σ means add up over all features j. x·z is the dot product: multiply matching entries and add. ‖x‖ is the length of x. ᵀ turns a column into a row."
        />
      </Section>

      <Section id="curse" title="The curse of dimensionality" eyebrow="Advanced">
        <p>
          Finding a house near yours is easy along one street. Now ask for a house that is also near in price, age, size, color and 100 other things.
          Almost no house is close in all of them. Each feature is one <strong>dimension</strong>. With very many, every point is far from every
          other, and the nearest is hardly nearer than the farthest. This is the <strong>curse of dimensionality</strong>.
        </p>
        <p>
          To see it, scatter points at random, with every feature between 0 and 1. That space is a <strong>unit cube</strong> with d dimensions. Each
          feature adds its own random squared gap, 1/6 on average. So the squared distance between two random points stays close to d/6 when d is
          large.
        </p>
        <Formula
          label="Distance concentration"
          tex={String.raw`\mathbb E\,\|x - z\|^2 = \frac{d}{6}, \qquad \operatorname{sd}\big(\|x-z\|^2\big) = \sqrt{\tfrac{7d}{180}} \quad\Longrightarrow\quad \frac{\operatorname{sd}(\|x - z\|)}{\mathbb E\,\|x - z\|} \approx \frac{0.59}{\sqrt d} \to 0`}
          where={[
            [String.raw`x,\ z`, "two points picked at random"],
            [String.raw`\|x - z\|`, "the straight-line distance between them"],
            [String.raw`\mathbb E`, "the average over many random picks"],
            [String.raw`\operatorname{sd}`, "standard deviation: the typical spread"],
            [String.raw`\to 0`, "gets closer and closer to 0"],
          ]}
        >
          <strong>In words:</strong> the distance itself grows like √(d/6), but its spread hardly grows. So the spread becomes tiny compared with the
          distance. At d = 100 the ratio is about 0.06, so most distances differ from the average by only a few percent.
        </Formula>
        <p>Move the slider and watch the pile of distances turn into a thin spike.</p>
        <CurseOfDimensionality />
        <p>
          Here is a second view. To hold a share r of evenly spread points, a small box needs sides of length <Tex>{String.raw`r^{1/d}`}</Tex>. For
          just 1% of the points in 10 dimensions, that is <Tex>{String.raw`0.01^{1/10} \approx 0.63`}</Tex>. Your “local” box covers 63% of every
          feature&apos;s range.
        </p>
        <Callout kind="note" title="Going deeper: why k-NN still works on real data">
          <p>
            Real data is rarely spread evenly. It usually lies near a thin, lower-dimensional shape inside the big space (a{" "}
            <strong>manifold</strong>). That is why k-NN on good embeddings works well. The fixes are still useful: drop features that do not matter,
            squeeze many features into a few (PCA, autoencoders), or learn a distance that matches true similarity.
          </p>
        </Callout>
        <QuickCheck
          question="Your k-NN model uses 5 useful features. You add 200 columns of random noise. What happens?"
          options={["Nothing: k-NN ignores useless columns", "Accuracy usually drops, because noise takes over the distances", "Accuracy rises: more columns, more information", "Only the training time changes"]}
          answer={1}
          explanation="Every column counts in the distance. The 200 noise columns add far more than the 5 useful ones, so the “nearest” neighbors become nearly random. A linear model can learn to give a column zero weight. Plain k-NN cannot."
        />
      </Section>

      <Section id="speed" title="Making it fast" eyebrow="In practice">
        <p>
          Storing the data takes almost no work. Answering is the slow part: you measure the distance to every stored point. With n points and d
          features that is about n × d steps for one question, written <strong>O(n·d)</strong> (the work grows in proportion). This is called{" "}
          <strong>brute force</strong>. With millions of points you want an <strong>index</strong>: a way of arranging the data so that most points
          can be skipped.
        </p>
        <CompareTable
          head={["Method", "Query cost", "Notes"]}
          rows={[
            ["Brute force", "O(n·d)", "Exact. Easy to run in parallel on a GPU. Fine up to about 10⁵–10⁶ points."],
            ["KD-tree", "~O(log n) for low d", "Exact. Splits the space on one feature at a time. Above about 20 features it is hardly better than brute force."],
            ["Ball tree", "~O(log n) for moderate d", "Exact. Groups points into nested balls. Needs a true distance (the direct way is never longer than a detour)."],
            ["Approximate NN (HNSW, IVF, LSH)", "Less than O(n)", "May miss a few true neighbors, and is far faster. Libraries: FAISS, ScaNN, Annoy. Standard for searching embeddings."],
          ]}
          caption="log n grows very slowly: a million points is only about 20 halvings."
        />
        <SubHeading>k-NN for regression</SubHeading>
        <p>
          To predict a number, such as a rent, average the neighbors&apos; rents. As you move the new point, the answer jumps in steps. It can never
          go above the highest or below the lowest training value. So it cannot continue a trend past the data (it cannot{" "}
          <strong>extrapolate</strong>). Interviewers often ask this.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How does k-NN classify a new point?", back: "Measure the distance to every stored point, take the k closest, and pick the majority label." },
            { front: "Euclidean and Manhattan distance, in short?", back: "Euclidean: √(sum of squared gaps).\nManhattan: sum of the gaps without their signs." },
            { front: "How do you standardize a feature?", back: "z = (value − average) ÷ standard deviation.\nUse the average and spread of the training data only." },
            { front: "Why scale features before k-NN?", back: "Distance adds gaps in raw units, so the feature with the biggest numbers takes over, useful or not." },
            { front: "Why does k-NN struggle with very many features?", back: "Distances become nearly equal, so the nearest point is hardly nearer than the farthest. Noise features make it worse." },
            { front: "1-NN scores 100% on its training data. Is it a great model?", back: "No. Each point found itself at distance 0. Judge it on data it has not stored." },
            { front: "Is k-NN fast because it has no training?", back: "No. The work moved to prediction: brute force costs O(n·d) for every single question." },
            { front: "Gaps of 3 and 4: Euclidean and Manhattan distance?", back: "Euclidean: √(9 + 16) = 5.\nManhattan: 3 + 4 = 7." },
          ]}
        />
        <Connections
          items={[
            { href: "/machine-learning/bias-variance", title: "Bias and variance", why: "The same trade-off that k controls, studied for any model." },
            { href: "/machine-learning/cross-validation", title: "Cross-validation", why: "The fair way to choose k." },
            { href: "/machine-learning/k-means", title: "k-means", why: "Also uses distance and a k, but groups data that has no labels." },
            { href: "/gen-ai/vector-search", title: "Vector search", why: "Nearest neighbors among embeddings, made fast with approximate indexes." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Lazy, non-parametric", body: "Store the data. Predict by a vote (or an average) of the k nearest points. No training work, slow prediction." },
            { title: "k is the dial", body: "Small k: jagged boundary, low bias, high variance. Large k: smooth, high bias. Choose by cross-validation." },
            { title: "Scale features", body: "Distances add raw units, so standardize inside a pipeline, or the feature with the biggest numbers wins." },
            { title: "Metric matters", body: "Euclidean for numbers, cosine for text and embeddings, Hamming for yes/no. Votes of 1 ÷ distance favor closer points." },
            { title: "Curse of dimensionality", body: "With many features, near and far look alike. Remove noise features or reduce the number of features." },
            { title: "Speed", body: "Brute force O(n·d) per query. KD or ball trees for few features. Approximate search (HNSW, FAISS) at large scale." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How does k-NN work, and what does 'lazy learner' mean?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it remembers all examples and lets the closest ones vote.
                </p>
                <p>
                  It stores the training set. At prediction time it finds the k training points closest to the new point. It returns the majority label
                  (classification) or the average value (regression). “Lazy” means that all the work waits until prediction time. Training is almost
                  instant, but each prediction searches the data or an index.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why must you scale features before k-NN?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> otherwise the feature with the biggest numbers decides alone.
                </p>
                <p>
                  Distance adds up gaps in each feature&apos;s own units. Income in rupees swamps age in years, even if age is the useful one.
                  Standardizing (z-scores) or min-max scaling (squeezing each feature into 0 to 1) puts them on a common scale. Fit the scaler on the
                  training data only.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does the choice of k affect bias and variance? How would you choose it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> small k copies noise, large k blurs real patterns, so test several values.
                </p>
                <p>
                  Small k gives a flexible, jagged boundary: low bias, high variance (1-NN has zero training error). Large k averages more points:
                  smoother, lower variance, higher bias. k = n predicts the majority class everywhere. Choose k by cross-validation over a range of
                  values (odd ones for two classes), using validation error, not training error. Also try distance weighting.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What's the time and memory cost of k-NN, and how do you speed it up?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> you keep all the data, and every question scans it unless you build an index.
                </p>
                <p>
                  Memory is O(n·d). A brute-force prediction costs O(n·d) for the distances, plus O(n) to select the k smallest (or O(n log k)
                  with a heap, a structure that keeps the worst of the best k on top). Speedups: KD-trees or ball trees for low to moderate dimension. Approximate
                  indexes (HNSW graphs, IVF and product quantization in FAISS, LSH) for large or high-dimensional data. Also reduce the number of
                  features, or keep only the training points that shape the boundary.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How would you handle categorical features in k-NN?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> do not number the categories 1, 2, 3. Count whether they match.
                </p>
                <p>
                  Euclidean distance on number codes invents a fake order: is “blue” between “red” and “green”? Use one-hot columns with Hamming or
                  scaled Euclidean distance. For mixed data, use Gower distance, which treats number and category columns separately. Also decide how
                  much a mismatch should weigh against a number gap.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Explain the curse of dimensionality and why it hurts k-NN specifically.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> with many features, all points look about equally far, so “nearest” loses its meaning.
                </p>
                <p>
                  For random points with independent features, the squared distance is a sum of d terms. Its mean grows like d, while its standard
                  deviation grows only like √d. So the ratio of nearest to farthest distance tends to 1. Also, a box holding a fixed share r of the
                  data needs sides of <Tex>{String.raw`r^{1/d}`}</Tex>, almost the whole range. k-NN assumes that close points share labels, and here
                  nothing is close. Use feature selection, PCA or learned embeddings, which work because real data often lies on a low-dimensional
                  manifold.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "With unlimited training data, how good can 1-NN get?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> its error is at most twice the best error any method could reach.
                </p>
                <p>
                  The best possible error is called the Bayes error, <Tex>{String.raw`R^*`}</Tex>. Cover and Hart (1967) showed that, as n grows
                  without limit, the error of 1-NN is at most <Tex>{String.raw`R^*(2 - \tfrac{K}{K-1}R^*)`}</Tex> for K classes. If k also grows while
                  k/n shrinks to 0, the error of k-NN approaches <Tex>{String.raw`R^*`}</Tex> itself (universal consistency). The catch: the data you
                  need grows exponentially with the number of dimensions.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
