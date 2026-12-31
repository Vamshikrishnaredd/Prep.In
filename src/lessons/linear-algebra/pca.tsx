import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BestDirectionGame, CovarianceEllipse, ScreePlot, StandardizeHijack } from "./widgets/pca";

/** The four students (maths across, physics up; 1 mark = 2 px) with the two new directions. */
function FourStudentsPicture() {
  const dots = [
    [170, 40],
    [50, 160],
    [130, 120],
    [90, 80],
  ];
  return (
    <svg
      viewBox="0 0 240 200"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four dots for four students. A long arrow runs from bottom left to top right and holds 90 percent of the spread. A short arrow crosses it and holds 10 percent."
    >
      <line x1={20} y1={182} x2={228} y2={182} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={20} y1={182} x2={20} y2={24} stroke="#a1a1aa" strokeWidth={1.5} />
      <line x1={36} y1={174} x2={184} y2={26} stroke="#4f46e5" strokeWidth={3} />
      <path d="M 188 22 L 184 34 L 176 26 Z" fill="#4f46e5" />
      <path d="M 32 178 L 36 166 L 44 174 Z" fill="#4f46e5" />
      <line x1={84} y1={74} x2={136} y2={126} stroke="#ea580c" strokeWidth={3} />
      <path d="M 80 70 L 92 74 L 84 82 Z" fill="#ea580c" />
      <path d="M 140 130 L 128 126 L 136 118 Z" fill="#ea580c" />
      {dots.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={5} fill="#18181b" />
      ))}
      <text x={172} y={22} fontSize={11} textAnchor="end" fill="#4338ca">
        PC1: 90%
      </text>
      <text x={144} y={142} fontSize={11} fill="#c2410c">
        PC2: 10%
      </text>
      <text x={228} y={195} fontSize={10} textAnchor="end" fill="#52525b">
        maths →
      </text>
      <text x={16} y={16} fontSize={10} fill="#52525b">
        physics ↑
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Four students have a maths mark and a physics mark each. You may keep only <strong>one number</strong> per student. Which number do you keep,
          and how much do you lose?
        </p>
        <p>
          <strong>PCA</strong> (principal component analysis) answers this. It finds the direction in which the data is most spread out. You keep each
          point&apos;s position along that direction. With many columns, you keep a few such directions.
        </p>
      </Lead>

      <BigIdea
        hook="Turn your view until the dots are spread out as widely as possible. Keep that direction and drop the thin ones."
        because="Where dots barely differ, dropping that direction loses little."
      >
        <FourStudentsPicture />
      </BigIdea>

      <Section id="by-hand" title="Four students, one number each" eyebrow="Start here">
        <CompareTable head={["Student", "A", "B", "C", "D"]} rows={[["Maths", "90", "30", "70", "50"], ["Physics", "90", "30", "50", "70"]]} />
        <QuickCheck
          kind="predict"
          question="You keep one number per student. Which one spreads the four students out the most?"
          options={["The maths mark", "The physics mark", "The two marks added up", "The difference of the two marks"]}
          answer={2}
          explanation="The two marks added up: 180, 60, 120, 120. From top to bottom that is a gap of 120. Maths or physics alone gives a gap of only 60. But C and D get the same total, so something is lost. The steps below measure how much."
        />
        <StepsList
          items={[
            { title: "Find the averages", body: "Maths: 60. Physics: 60." },
            { title: "Measure each student from the average", body: "Subtract 60 from every mark. A becomes (30, 30), B (−30, −30), C (10, −10), D (−10, 10)." },
            {
              title: "Draw two new rulers through the middle",
              body: "The first points along “both marks up together”. The second crosses it at a right angle: “maths up, physics down”.",
            },
            {
              title: "Read each student on both rulers",
              body: "A sits straight along the first ruler. By Pythagoras it is √(30² + 30²) = 42.4 from the middle. C sits straight along the second: √(10² + 10²) = 14.1.",
            },
          ]}
        />
        <CompareTable
          head={["Student", "From average", "First ruler", "Second ruler"]}
          rows={[
            ["A", "(30, 30)", "+42.4", "0"],
            ["B", "(−30, −30)", "−42.4", "0"],
            ["C", "(10, −10)", "0", "+14.1"],
            ["D", "(−10, 10)", "0", "−14.1"],
          ]}
        />
        <p>
          Now measure the spread on each ruler. Square the positions, add them, and divide by the 4 students. This number is called the{" "}
          <strong>variance</strong>.
        </p>
        <CompareTable
          head={["Measured along", "Spread"]}
          rows={[
            ["Maths alone", "500"],
            ["Physics alone", "500"],
            ["First ruler", "900"],
            ["Second ruler", "100"],
          ]}
          caption="Both pairs add up to 1,000. Turning the rulers moves the spread around but does not change the total."
        />
        <p>
          The first ruler holds 900 ÷ 1,000 = <strong>90% of the spread</strong>. Keep that one number per student. The price: C and D both become 0,
          the middle. Turned back into marks, both look like (60, 60).
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Subtracting the averages", "centering", "x − x̄"],
            ["The first ruler", "first principal component (PC1)", "v₁"],
            ["The second ruler", "second principal component (PC2)", "v₂"],
            ["A student's position on a ruler", "score", "XV"],
            ["900 and 100, the spread on each ruler", "variance along the component", "λ₁, λ₂"],
            ["The 90%", "explained variance ratio", "EVR"],
          ]}
        />
      </Section>

      <Section id="idea" title="The idea: keep the directions with the most spread" eyebrow="Basics">
        <p>
          Picture a long, thin, tilted cloud of dots. Press it flat onto one line, as each dot drops a shadow straight onto the line. The shadow is the{" "}
          <strong>projection</strong>. The gap between a dot and its shadow is the <strong>reconstruction error</strong>: what you lose.
        </p>
        <p>
          You can ask for shadows that are <strong>most spread out</strong> (largest variance). Or you can ask for dots that are{" "}
          <strong>closest to their shadows</strong> (smallest squared error). Both pick the same line, because of Pythagoras:
        </p>
        <Formula
          label="One dot, split in two"
          tex={String.raw`\|x\|^2 = (u^\top x)^2 + \text{error}^2`}
          where={[
            [String.raw`x`, "one dot, measured from the average"],
            [String.raw`\|x\|`, "its distance from the middle (its length)"],
            [String.raw`u`, "an arrow of length 1 that gives the line's direction"],
            [String.raw`u^\top x`, "multiply matching entries and add (dot product): where the shadow lands"],
            [String.raw`\text{error}`, "distance from the dot to its shadow"],
          ]}
        >
          <strong>In words:</strong> distance² = shadow² + miss². Take the first ruler. For A: 1,800 = 1,800 + 0. For C: 200 = 0 + 200. The left side
          does not depend on your line, so a longer shadow means a smaller miss.
        </Formula>
        <p>In the game, turn the line. Watch the blue number rise while the orange number falls. Their sum stays put.</p>
        <BestDirectionGame />
        <QuickCheck
          question="You rotate the line and the projected variance rises from 2.1 to 3.4. The total variance of the data is 4.0. What happens to the mean squared perpendicular error?"
          options={["It rises to 3.4", "It falls from 1.9 to 0.6", "It stays at 1.9", "It falls from 2.1 to 0.6"]}
          answer={1}
          explanation="The spread of the shadows plus the error always equals the total variance. So the error goes from 4.0 − 2.1 = 1.9 to 4.0 − 3.4 = 0.6."
        />
      </Section>

      <Section id="math" title="From covariance to eigenvectors" eyebrow="Core">
        <p>
          A computer cannot turn rulers by eye. It first builds a small table that says how spread out each column is, and how the columns move
          together. Start by <strong>centering</strong>: subtract each column&apos;s average, so the middle of the cloud is at (0, 0). Put the centered
          data in a table <Tex>{String.raw`X \in \mathbb{R}^{n\times d}`}</Tex>: numbers in n rows (students) and d columns (marks).
        </p>
        <p>
          <strong>Covariance</strong> measures moving together: multiply a student&apos;s two distances from the average, then average these products.
          The <strong>covariance matrix</strong> holds the variances and covariances:
        </p>
        <Formula
          label="Covariance of centered data"
          tex={String.raw`\Sigma = \frac{1}{n-1}X^\top X`}
          where={[
            [String.raw`\Sigma`, "“sigma”: the covariance matrix"],
            [String.raw`X`, "the centered data table"],
            [String.raw`X^\top`, "X with rows turned into columns (transpose)"],
            [String.raw`n`, "the number of rows, here 4"],
          ]}
        >
          <strong>In words:</strong> multiply columns with each other and divide by n − 1 = 3. Each variance is 2,000 ÷ 3 = 666.7. The covariance is
          1,600 ÷ 3 = 533.3.
        </Formula>
        <p>
          We divided by 4 above. Software usually divides by 3, which suits a sample from a bigger group. Every variance grows by the same factor, so
          the share stays 90%.
        </p>
        <p>
          An <strong>eigenvector</strong> of a matrix is an arrow that keeps its direction when the matrix moves it. The <strong>eigenvalue</strong> λ
          (“lambda”) is how many times longer it gets. Divided by 4, our matrix has rows (500, 400) and (400, 500). It sends (1, 1) to (900, 900) and
          (1, −1) to (100, −100). So the eigenvectors are the two rulers, and 900 and 100 are their spreads.
        </p>
        <p>
          The spread of the shadows on a direction <Tex>u</Tex> is <Tex>{String.raw`u^\top \Sigma\, u`}</Tex>. The largest value
          comes from the eigenvector with the largest eigenvalue:
        </p>
        <Formula
          label="The best direction"
          tex={String.raw`\max_{\|u\|=1} u^\top \Sigma\, u = \lambda_1, \qquad \Sigma = V\Lambda V^\top`}
          where={[
            [String.raw`\max_{\|u\|=1}`, "the biggest value over all arrows of length 1"],
            [String.raw`u`, "a direction: an arrow of length 1"],
            [String.raw`V, {}^\top`, "the eigenvectors as columns; rows turned into columns"],
            [String.raw`\Lambda`, "“big lambda”: the eigenvalues down a diagonal, zeros elsewhere"],
            [String.raw`v_k`, "principal axis k: length 1, at right angles to the rest"],
            [String.raw`\lambda_k`, "variance along v_k (λ₁ is the largest)"],
          ]}
        >
          <strong>In words:</strong> the best spread is the top eigenvalue: 1,200 when we divide by 3. Σ can be rebuilt from its eigenvectors and
          eigenvalues.
        </Formula>
        <p>
          PC2 is the best direction at right angles to PC1, and so on. Below, the ellipse (a stretched circle) shows the covariance. Its
          long and short axes are the eigenvectors. Their lengths are <Tex>{String.raw`\sqrt{\lambda_k}`}</Tex>, the typical distance along each axis.
          Move the sliders.
        </p>
        <CovarianceEllipse />
        <Callout kind="note">
          <p>
            Push the second slider past the first: PC1 jumps to the axis with the larger eigenvalue. Turn the cloud: the sum <Tex>{String.raw`\lambda_1+\lambda_2 = \Sigma_{11}+\Sigma_{22}`}</Tex> stays the same. This is the{" "}
            <strong>trace</strong>: 500 + 500 = 900 + 100 for our students.
          </p>
        </Callout>
      </Section>

      <Section id="svd" title="Eigendecomposition vs SVD of the data" eyebrow="Core">
        <p>
          There is a second route to the same answer. The <strong>SVD</strong> (singular value decomposition) splits the centered table itself into
          three parts, without building Σ first. Finding eigenvectors and eigenvalues is called <strong>eigendecomposition</strong>.
        </p>
        <Formula
          label="The SVD route"
          tex={String.raw`X = U S V^\top \;\Rightarrow\; \Sigma = \frac{V S^\top S V^\top}{n-1} \;\Rightarrow\; \lambda_k = \frac{s_k^2}{n-1}`}
          where={[
            [String.raw`X`, "the centered data table"],
            [String.raw`U`, "one column of numbers per component: each row's place, scaled to length 1"],
            [String.raw`S`, "a table with the singular values down its diagonal"],
            [String.raw`V`, "right singular vectors = principal axes (columns)"],
            [String.raw`{}^\top`, "transpose: rows become columns"],
            [String.raw`s_k`, "k-th singular value of the centered data"],
            [String.raw`n`, "the number of rows"],
            [String.raw`XV = US`, "the scores: each row's position on the new axes"],
          ]}
        >
          <strong>In words:</strong> square a singular value and divide by n − 1 to get the spread. Our students give s = 60 and 20, so 3,600 ÷ 3 =
          1,200 and 400 ÷ 3 = 133.3. The arrow ⇒ means “so”.
        </Formula>
        <CompareTable
          head={["", "Eigen of covariance", "SVD of centered X"]}
          rows={[
            ["Input", "d × d matrix Σ", "n × d matrix X"],
            ["Gives you", "axes V and variances λ", "axes V and s, with λ = s²/(n−1)"],
            ["Rounding errors", "Larger: building Σ squares the data", "Smaller"],
            ["Best when", "d is small, Σ is already there", "Safe general choice, also when n < d"],
          ]}
          caption="n = number of rows, d = number of columns."
        />
        <Callout kind="note" title="Going deeper: why squaring hurts, and what scikit-learn does">
          <p>
            The <strong>condition number</strong> says how much rounding errors can grow. Forming <Tex>{String.raw`X^\top X`}</Tex> squares it.
            scikit-learn picks a method from the table&apos;s shape. In recent versions, many rows and few columns may use the covariance route.
          </p>
        </Callout>
        <Trap
          title="“PCA works fine without subtracting the averages”"
          wrong="Run the SVD on the raw marks. The first direction points from (0, 0) to the middle of the cloud, at (60, 60)."
          right="Subtract 60 from each column first. Then the directions describe how the students differ from each other."
          why="Far from zero, position outweighs spread. Here it looks like PC1 by luck. scikit-learn centers for you; a bare SVD does not."
        />
      </Section>

      <Section id="choosing-k" title="Explained variance and choosing k" eyebrow="Practice">
        <p>
          With many columns you keep the first k components. How big should k be? Each component has a share of the total spread, called the{" "}
          <strong>explained variance ratio</strong>. Add the shares of the ones you keep. What you drop is your error.
        </p>
        <Formula
          label="Share kept and error left"
          tex={String.raw`\text{EVR}_k = \frac{\lambda_k}{\sum_{j=1}^{d}\lambda_j}, \qquad \text{kept}(k)=\sum_{j\le k}\text{EVR}_j, \qquad \text{MSE}_k=\sum_{j>k}\lambda_j`}
          phoneTex={String.raw`\begin{gathered}\text{EVR}_k = \frac{\lambda_k}{\sum_{j=1}^{d}\lambda_j}\\ \text{kept}(k)=\sum_{j\le k}\text{EVR}_j\\ \text{MSE}_k=\sum_{j>k}\lambda_j\end{gathered}`}
          where={[
            [String.raw`\lambda_k`, "spread along component k"],
            [String.raw`\sum`, "add up (a different use of sigma from the matrix Σ)"],
            [String.raw`d`, "number of columns, so also of components"],
            [String.raw`j`, "a counter over the components"],
            [String.raw`k`, "which component, or how many you keep"],
            [String.raw`\text{MSE}_k`, "mean squared error after keeping k (mean taken over n − 1)"],
          ]}
        >
          <strong>In words:</strong> one component&apos;s spread ÷ all the spread. With k = 1: 1,200 ÷ (1,200 + 133.3) = 90% kept, and 133.3 is left
          as error.
        </Formula>
        <p>
          The figure has 8 columns. Its bar chart is called a <strong>scree plot</strong>. Move k and find where new bars stop adding much.
        </p>
        <ScreePlot />
        <StepsList
          items={[
            { title: "Look for the elbow", body: "Find where the bars stop dropping steeply and turn flat. The flat tail is mostly noise." },
            { title: "Or set a variance budget", body: "Keep the smallest k whose total share passes 90 to 95 percent." },
            {
              title: "Or let the next model decide",
              body: "Try several k. Keep the one where the model that uses the components does best on held-back data (cross-validation). k is then one more setting to tune (a hyperparameter).",
            },
          ]}
        />
        <QuickCheck
          question="A dataset has eigenvalues 5, 3, 1, 1 (total 10). What is the cumulative explained variance for k = 2?"
          options={["50%", "60%", "80%", "90%"]}
          answer={2}
          explanation="(5 + 3) / 10 = 0.8. The dropped eigenvalues 1 + 1 = 2 are the mean squared reconstruction error."
        />
      </Section>

      <Section id="limits" title="Scaling, and what PCA cannot do" eyebrow="Advanced">
        <p>
          PCA chases spread, and spread depends on units. Income in dollars has far bigger numbers than age in years, so it can take over PC1. The fix
          is to <strong>standardize</strong>: subtract the average, then divide by the standard deviation (the typical distance from the average). The
          results are called <strong>z-scores</strong>. Income in cents would have 10,000 times the variance of income in dollars. Try both buttons.
        </p>
        <StandardizeHijack />
        <p>
          After standardizing, the covariance matrix becomes the <strong>correlation</strong> matrix (moving together, on a scale from −1 to 1). Do
          this when columns have different units or very different scales. Skip it when they share a unit and their size matters, as with pixels.
        </p>
        <Callout kind="pitfall" title="Three limits to say out loud in an interview">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Straight lines only.</strong> A spiral or a ring has no good straight-line summary. Use methods that can bend: kernel PCA, t-SNE,
              UMAP or an autoencoder (a small neural network that squeezes data and rebuilds it).
            </li>
            <li>
              <strong>Spread is not importance.</strong> PCA never looks at what you want to predict (it is <strong>unsupervised</strong>). Suppose the
              question is “who is better at maths than physics?”. The answer lives on the 10% ruler. PC1 alone makes C and D identical.
            </li>
            <li>
              <strong>Components are hard to name.</strong> Each one is a mix of all columns, with plus and minus weights. The overall sign is free: v
              and −v describe the same axis.
            </li>
          </ul>
        </Callout>
        <p>The four students in code. In the last block, PC1 holds only 90%, so asking for 95% keeps both.</p>
        <CodeBlock
          lang="python"
          title="PCA by hand and with scikit-learn"
          code={`import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

# students A, B, C, D: maths, physics
X = np.array([[90, 90], [30, 30], [70, 50], [50, 70]], dtype=float)

# --- by hand: center, SVD, read off axes and variances ---
Xc = X - X.mean(axis=0)
U, s, Vt = np.linalg.svd(Xc, full_matrices=False)
eigvals = s**2 / (len(X) - 1)          # lambda_k = s_k^2 / (n - 1)
evr = eigvals / eigvals.sum()
scores = Xc @ Vt[:2].T                 # same as U[:, :2] * s[:2]
print(np.round(eigvals, 1), np.round(evr, 2))
print(np.round(np.abs(scores), 1))     # sizes only: signs are free

# --- keep only PC1, then go back to marks ---
one = PCA(n_components=1)
print(one.inverse_transform(one.fit_transform(X)).round(1))

# --- standardize first when units differ ---
Z = StandardScaler().fit_transform(X)
pca = PCA(n_components=0.95)           # keep enough PCs for 95% of the variance
Z2 = pca.fit_transform(Z)
print(pca.n_components_, pca.explained_variance_ratio_.cumsum().round(2))
X_back = pca.inverse_transform(Z2)     # reconstruction in standardized space`}
          output={`[1200.   133.3] [0.9 0.1]
[[42.4  0. ]
 [42.4  0. ]
 [ 0.  14.1]
 [ 0.  14.1]]
[[90. 90.]
 [30. 30.]
 [60. 60.]
 [60. 60.]]
2 [0.9 1. ]`}
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Covariance matrix of a centered table X?", back: "Σ = XᵀX ÷ (n − 1). Its eigenvectors are the principal components; its eigenvalues are the spread along them." },
            { front: "Explained variance ratio of component k?", back: "λₖ ÷ (sum of all eigenvalues)." },
            { front: "How do singular values give eigenvalues?", back: "λₖ = sₖ² ÷ (n − 1), where s comes from the SVD of the centered data." },
            { front: "Why is most spread the same as least error?", back: "For each dot, distance² = shadow² + miss². The distance is fixed, so longer shadows mean smaller misses." },
            { front: "Why center the data first?", back: "PCA describes spread around the middle. Without centering, the first direction can point at the average instead." },
            { front: "Is PC1 always the most useful for prediction?", back: "No. PCA never sees the target. A low-spread direction can be the one that separates the classes." },
            { front: "One column is in dollars, one in years. Run PCA as they are?", back: "Usually not. The dollar column can take over PC1 because of its units. Standardize first." },
            { front: "Spread is 900 along PC1 and 100 along PC2. Share of PC1?", back: "900 ÷ (900 + 100) = 90%. Dividing by n or by n − 1 gives the same share." },
          ]}
        />
        <Connections
          items={[
            { href: "/linear-algebra/eigenvalues-eigenvectors", title: "Eigenvalues and eigenvectors", why: "The arrows that keep their direction are PCA's new rulers." },
            { href: "/probability/covariance-correlation", title: "Covariance and correlation", why: "The table that PCA starts from." },
            { href: "/linear-algebra/projections-least-squares", title: "Projections and least squares", why: "The same shadows and the same squared misses." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Center first", body: "Standardize too if units or scales differ." },
            { title: "Max variance = min error", body: "Both goals pick the same line." },
            { title: "Axes = eigenvectors of Σ", body: "Σ = XᵀX/(n−1). λₖ is the variance along vₖ. The λ add up to the trace." },
            { title: "SVD route", body: "X = USVᵀ: axes V, variances s²/(n−1), scores XV = US." },
            { title: "Choose k", body: "Elbow, 90 to 95 percent budget, or cross-validation." },
            { title: "Limits", body: "Straight lines only. Spread is not importance." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does PCA do, in one or two sentences?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it describes data with fewer numbers while keeping as much of the spread as it can.
                </p>
                <p>
                  It finds directions at right angles (principal components), ordered by variance, and projects onto the top few.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why do you center the data before PCA?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> PCA is about spread around the middle, so the middle must be at zero.
                </p>
                <p>
                  Without centering, the first axis is pulled toward the average point, and XᵀX/(n−1) is no longer the covariance.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why is the first principal component the top eigenvector of the covariance matrix?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the direction with the most spread turns out to be that eigenvector.
                </p>
                <p>
                  The variance along a unit vector u is uᵀΣu. Maximize it with ‖u‖ = 1, using a Lagrange multiplier (the usual tool for a maximum
                  under a rule). This gives Σu = λu, and the value there is λ. So take the eigenvector with the largest λ. Σ is symmetric, so its
                  eigenvectors can be taken at right angles, and later components follow the same way.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How are the SVD of the data matrix and the eigendecomposition of the covariance related?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they give the same directions, and each variance is a singular value squared over n − 1.
                </p>
                <p>
                  If centered X = USVᵀ, then XᵀX = VSᵀSVᵀ. So the right singular vectors are the covariance eigenvectors, and λₖ = sₖ²/(n−1). The
                  SVD route avoids forming XᵀX, which squares the condition number. It also works when n &lt; d.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When should you standardize before PCA, and what happens if you do not?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> standardize when the columns are measured in different units or scales.
                </p>
                <p>
                  Otherwise the column with the largest variance can take over PC1 because of units: income in dollars beats age in years.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A colleague says the top components are the most important features for predicting the label. What is wrong with that?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> PCA ranks directions by spread and never looks at the label.
                </p>
                <p>
                  A low-variance direction can be the only one that separates the classes, and dropping it can ruin a classifier. Also, components are
                  mixes of all features, so they do not rank the original features. If prediction matters, use a method that sees the label (LDA or
                  PLS), or choose k by cross-validation.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
