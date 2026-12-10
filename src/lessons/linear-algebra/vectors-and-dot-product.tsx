import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { DotProductExplorer, DotSignGame, EmbeddingSimilarity, L1VersusL2, NormBalls, VectorSum } from "./widgets/vectors-and-dot-product";

export default function VectorsAndDotProduct() {
  return (
    <>
      <Lead>
        <p>
          Every row of a dataset, every word embedding and every weight vector is just an arrow in a high-dimensional space. Interviewers ask about
          dot products, norms and cosine similarity because they sit inside linear models, attention, regularization and every nearest-neighbor search.
          By the end of this page you will be able to read a dot product as an angle and a shadow, pick the right norm, and explain why L1 gives sparse
          weights and why embeddings get normalized.
        </p>
      </Lead>

      <Section id="vectors" title="Vectors are arrows and lists of numbers" eyebrow="Basics">
        <p>
          A vector in <Tex>{String.raw`\mathbb R^n`}</Tex> is an ordered list of <Tex>n</Tex> numbers. In two or three dimensions we draw it as an arrow
          from the origin to that point. The two pictures are the same object: a house described by (bedrooms, area, age) is a point in{" "}
          <Tex>{String.raw`\mathbb R^3`}</Tex>, and a 768-number sentence embedding is an arrow in <Tex>{String.raw`\mathbb R^{768}`}</Tex>.
        </p>
        <p>Two operations define everything else. Both work coordinate by coordinate:</p>
        <Formula
          label="Addition and scalar multiplication"
          tex={String.raw`\mathbf u + \mathbf v = \begin{bmatrix} u_1 + v_1 \\ u_2 + v_2 \end{bmatrix}, \qquad a\,\mathbf u = \begin{bmatrix} a u_1 \\ a u_2 \end{bmatrix}`}
        >
          Adding chains arrows tip to tail. Multiplying by a number <Tex>a</Tex> stretches the arrow along its own line, and flips it if{" "}
          <Tex>{String.raw`a < 0`}</Tex>.
        </Formula>
        <VectorSum />
        <Callout kind="definition" title="Linear combination, span, independence">
          <p>
            <Tex>{String.raw`a\mathbf u + b\mathbf v`}</Tex> is a <strong>linear combination</strong>. The set of all of them is the <strong>span</strong>{" "}
            of u and v. If one vector is a combination of the others (here: parallel), the set is <strong>linearly dependent</strong> and the span is
            smaller than you might expect. These three words come back in every later lesson: column space, rank and PCA are all about spans.
          </p>
        </Callout>
      </Section>

      <Section id="dot-product" title="The dot product: an angle in disguise" eyebrow="Core">
        <p>
          The dot product multiplies matching coordinates and adds them up. The surprising part is that this mechanical recipe measures geometry: it equals
          the product of the lengths times the cosine of the angle between the vectors.
        </p>
        <Formula
          label="Two definitions, one number"
          tex={String.raw`\mathbf u \cdot \mathbf v = \sum_{i=1}^{n} u_i v_i = \|\mathbf u\|\,\|\mathbf v\|\cos\theta`}
          where={[
            [String.raw`\|\mathbf u\| = \sqrt{\mathbf u\cdot\mathbf u}`, "length (L2 norm) of u"],
            [String.raw`\theta`, "angle between u and v, in [0°, 180°]"],
          ]}
        >
          So the sign of u·v tells you the type of angle: positive means acute, zero means perpendicular (orthogonal), negative means obtuse.
        </Formula>
        <p>
          The geometric reading is a shadow. Shine a light perpendicular to v and u casts a shadow on v&apos;s line. The signed length of that shadow is{" "}
          <Tex>{String.raw`\mathbf u\cdot\mathbf v / \|\mathbf v\|`}</Tex>, and the shadow itself is the <strong>projection</strong>:
        </p>
        <Formula
          label="Projection of u onto v"
          tex={String.raw`\operatorname{proj}_{\mathbf v}\mathbf u = \frac{\mathbf u\cdot\mathbf v}{\mathbf v\cdot\mathbf v}\,\mathbf v, \qquad \mathbf u - \operatorname{proj}_{\mathbf v}\mathbf u \;\perp\; \mathbf v`}
        >
          The leftover piece is perpendicular to v. This one idea, “split a vector into a part along something and a part perpendicular to it”, is the
          whole of least squares and PCA later on.
        </Formula>
        <DotProductExplorer />
        <QuickCheck
          question="For one pair of vectors u·v = 12, for another pair u·w = 3. Which pair has the smaller angle between its vectors?"
          options={["u and v, because 12 > 3", "u and w, because a smaller dot product means closer", "You can't tell without the lengths", "They have the same angle"]}
          answer={2}
          explanation={
            <>
              The dot product mixes direction with length: <Tex>{String.raw`\|\mathbf u\|\|\mathbf v\|\cos\theta`}</Tex>. If v is 10 times longer than w,
              u·v can be bigger even at a wider angle. To compare directions only, divide the lengths out: that is cosine similarity.
            </>
          }
        />
        <p>Now train your eye. You will need this instinct for attention scores, gradients and decision boundaries.</p>
        <DotSignGame />
        <Callout kind="intuition" title="Where dot products hide in ML">
          <ul>
            <li>
              A linear model predicts <Tex>{String.raw`\hat y = \mathbf w\cdot\mathbf x + b`}</Tex>: the score is how far x reaches along w. The decision
              boundary <Tex>{String.raw`\mathbf w\cdot\mathbf x + b = 0`}</Tex> is a line (hyperplane) perpendicular to w, exactly the dotted line in the
              figure above.
            </li>
            <li>A neuron computes a dot product, then a nonlinearity.</li>
            <li>
              Attention scores are <Tex>{String.raw`\mathbf q\cdot\mathbf k/\sqrt d`}</Tex>: how much a query points in the same direction as each key.
            </li>
          </ul>
        </Callout>
        <p>
          One inequality is worth quoting by name. Since <Tex>{String.raw`|\cos\theta| \le 1`}</Tex>, we get <strong>Cauchy–Schwarz</strong>:{" "}
          <Tex>{String.raw`|\mathbf u\cdot\mathbf v| \le \|\mathbf u\|\,\|\mathbf v\|`}</Tex>, with equality exactly when the vectors are parallel. It
          is the reason cosine similarity and correlation always land in [−1, 1].
        </p>
      </Section>

      <Section id="norms" title="Norms: three ways to measure length" eyebrow="Core">
        <p>
          A norm assigns a length to a vector. It must be zero only for the zero vector, scale with the vector (
          <Tex>{String.raw`\|a\mathbf x\| = |a|\,\|\mathbf x\|`}</Tex>) and obey the triangle inequality (
          <Tex>{String.raw`\|\mathbf x + \mathbf y\| \le \|\mathbf x\| + \|\mathbf y\|`}</Tex>). The family you meet in ML is the{" "}
          <Tex>{String.raw`L_p`}</Tex> norm:
        </p>
        <Formula
          label="Lp norms"
          tex={String.raw`\|\mathbf x\|_p = \Big(\sum_i |x_i|^p\Big)^{1/p}, \qquad \|\mathbf x\|_1 = \sum_i |x_i|, \quad \|\mathbf x\|_2 = \sqrt{\sum_i x_i^2}, \quad \|\mathbf x\|_\infty = \max_i |x_i|`}
        >
          The clearest way to see a norm is its <strong>unit ball</strong>, the set of all vectors of length at most 1. Each norm draws a different
          shape.
        </Formula>
        <NormBalls />
        <CompareTable
          head={["Norm", "Formula", "Unit ball (2-D)", "Where you meet it"]}
          rows={[
            ["L1", "Σ |xᵢ|", "Diamond, corners on the axes", "Lasso, MAE loss, Manhattan distance, sparse recovery"],
            ["L2", "√(Σ xᵢ²)", "Circle", "Ridge / weight decay, MSE, Euclidean distance, gradient clipping"],
            ["L∞", "max |xᵢ|", "Square", "Adversarial robustness (each pixel moves ≤ ε), worst-case error"],
            ["L0 (not a norm)", "# of nonzeros", "Just the two axes", "True sparsity; NP-hard to optimize, so L1 is used as a convex stand-in"],
          ]}
          caption="In n dimensions: ‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁ ≤ √n ‖x‖₂ ≤ n ‖x‖∞."
        />
        <SubHeading>From unit balls to regularization</SubHeading>
        <p>
          Ridge and lasso add a penalty <Tex>{String.raw`\lambda\|\mathbf w\|_2^2`}</Tex> or <Tex>{String.raw`\lambda\|\mathbf w\|_1`}</Tex> to the
          loss. By Lagrange duality that is the same as minimizing the loss while staying inside a ball <Tex>{String.raw`\|\mathbf w\| \le t`}</Tex>,
          with a larger <Tex>{String.raw`\lambda`}</Tex> matching a smaller <Tex>t</Tex>. The shape of the ball then decides what the solution looks like:
        </p>
        <L1VersusL2 />
        <QuickCheck
          question="Why does lasso (L1) set some weights exactly to zero while ridge (L2) almost never does?"
          options={[
            "L1 penalizes large weights more heavily than L2",
            "The L1 ball has corners on the axes, and the loss contours usually touch the ball first at a corner",
            "L1 uses a smaller learning rate",
            "Ridge has a closed-form solution, lasso does not",
          ]}
          answer={1}
          explanation={
            <>
              It is the geometry. Corners of the diamond are points where some coordinates are exactly 0, and a growing ellipse is much more likely to hit
              a corner than the middle of an edge. (In fact L2 punishes <em>large</em> weights more: <Tex>{String.raw`w^2 > |w|`}</Tex> for{" "}
              <Tex>{String.raw`|w| > 1`}</Tex>. Near zero it is the opposite: the L2 gradient <Tex>2w</Tex> fades away, while the L1 pull stays at a
              constant strength.)
            </>
          }
        />
      </Section>

      <Section id="cosine" title="Cosine similarity and embeddings" eyebrow="In practice">
        <p>
          Divide the dot product by both lengths and only the angle is left. That is <strong>cosine similarity</strong>, the default way to compare text,
          image and user embeddings:
        </p>
        <Formula
          label="Cosine similarity"
          tex={String.raw`\cos(\mathbf u,\mathbf v) = \frac{\mathbf u\cdot\mathbf v}{\|\mathbf u\|\,\|\mathbf v\|} \in [-1, 1], \qquad \|\mathbf u - \mathbf v\|^2 = \|\mathbf u\|^2 + \|\mathbf v\|^2 - 2\,\mathbf u\cdot\mathbf v`}
        >
          It ignores length entirely: doubling a vector does not change it. The identity on the right links the three measures. For unit vectors it
          becomes <Tex>{String.raw`\|\mathbf u-\mathbf v\|^2 = 2 - 2\cos\theta`}</Tex>, so ranking by distance, dot product or cosine gives the same
          answer.
        </Formula>
        <EmbeddingSimilarity />
        <p>
          Why does length get in the way? In many embedding models a vector&apos;s length tracks something like frequency or popularity rather than
          meaning. Raw dot products then favor long, generic items (a popularity bias in recommenders), which is often not what you want. When length{" "}
          <em>is</em> meaningful, for example a model trained with a dot-product objective, use the dot product deliberately.
        </p>
        <CodeBlock
          title="Top-k cosine search over an embedding matrix"
          code={`import numpy as np

def top_k_cosine(query, E, k=5):
    """query: (d,), E: (n, d) matrix of embeddings, one per row."""
    En = E / np.linalg.norm(E, axis=1, keepdims=True)   # normalize rows once
    q = query / np.linalg.norm(query)
    sims = En @ q                          # (n,) cosine similarities
    idx = np.argpartition(-sims, k)[:k]    # O(n) partial sort, needs k < n
    return idx[np.argsort(-sims[idx])], sims[idx]`}
          highlightLines={[5, 7]}
        />
        <Callout kind="pitfall" title="Cosine in high dimensions">
          <p>
            Two random vectors in <Tex>{String.raw`\mathbb R^d`}</Tex> are almost orthogonal: for independent Gaussian vectors the cosine is roughly{" "}
            <Tex>{String.raw`\mathcal N(0, 1/d)`}</Tex>, so in 768 dimensions typical values are within ±0.04. A similarity of 0.3 can therefore be
            highly significant there, and absolute thresholds don&apos;t transfer between models of different dimension. Also, Pearson correlation is
            just the cosine similarity of the <em>mean-centered</em> vectors.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Dot product", body: "u·v = Σ uᵢvᵢ = ‖u‖‖v‖cos θ. Sign gives the angle type: + acute, 0 perpendicular, − obtuse." },
            { title: "Projection", body: "proj_v u = (u·v / v·v) v, and the residual u − proj is perpendicular to v. Least squares and PCA reuse this." },
            { title: "Norms", body: "L1 = Σ|xᵢ| (diamond), L2 = √Σxᵢ² (circle), L∞ = max|xᵢ| (square). ‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁." },
            { title: "Sparsity", body: "L1 gives exact zeros because its ball has corners on the axes; L2 shrinks every weight but rarely zeroes one." },
            { title: "Cosine similarity", body: "u·v / (‖u‖‖v‖) ∈ [−1, 1]: direction only. For unit vectors, distance² = 2 − 2 cos." },
            { title: "High dimensions", body: "Random vectors are nearly orthogonal (cos ≈ ±1/√d). Correlation = cosine of centered vectors." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does the dot product of two vectors tell you geometrically?",
            a: (
              <p>
                <Tex>{String.raw`\mathbf u\cdot\mathbf v = \|\mathbf u\|\|\mathbf v\|\cos\theta`}</Tex>. Its sign tells you whether the angle is acute
                (positive), right (zero) or obtuse (negative). Divided by <Tex>{String.raw`\|\mathbf v\|`}</Tex> it is the signed length of u&apos;s
                projection (shadow) onto v. Zero means orthogonal, which for centered data means uncorrelated.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Compute the cosine similarity of u = (1, 2, 2) and v = (2, 0, 1).",
            a: (
              <p>
                u·v = 2 + 0 + 2 = 4. ‖u‖ = √9 = 3 and ‖v‖ = √5 ≈ 2.236. Cosine = 4 / (3 × 2.236) ≈ <strong>0.596</strong>, an angle of about 53.4°.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "For semantic search over embeddings, would you use cosine similarity, dot product or Euclidean distance?",
            a: (
              <p>
                Usually cosine, because vector length often encodes things like frequency rather than meaning. In practice you L2-normalize all vectors
                once; then dot product equals cosine and <Tex>{String.raw`\|\mathbf u-\mathbf v\|^2 = 2-2\cos\theta`}</Tex>, so all three rank identically
                and you can use a fast inner-product index (FAISS, ScaNN). Use the raw dot product only when the model was trained with it and length is
                meaningful (some recommenders want popular items boosted).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why does L1 regularization produce sparse solutions but L2 does not?",
            a: (
              <p>
                Geometric answer: lasso is equivalent to minimizing the loss inside an L1 ball, a diamond (cross-polytope) whose corners lie on the axes.
                The loss contours usually touch it first at a corner or low-dimensional face, where some coordinates are exactly zero. The L2 ball is
                round, so the touching point is generically off-axis. Calculus answer: the L1 subgradient has constant magnitude λ near zero, enough to
                pin a small weight at exactly 0 (soft-thresholding), while the L2 gradient 2λw vanishes as w → 0, so weights shrink but don&apos;t hit
                zero.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why does scaled dot-product attention divide q·k by √d?",
            a: (
              <p>
                If the components of q and k are independent with mean 0 and variance 1, then <Tex>{String.raw`\mathbf q\cdot\mathbf k = \sum_{i=1}^d q_i k_i`}</Tex>{" "}
                has variance d, so its typical size grows like √d. Large logits push softmax into saturation, where it is nearly one-hot and gradients
                vanish. Dividing by √d brings the variance back to 1.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Two random vectors in high dimension are nearly orthogonal. Why, and why does it matter for nearest-neighbor search?",
            a: (
              <p>
                For independent standard Gaussian vectors, <Tex>{String.raw`\mathbf u\cdot\mathbf v`}</Tex> is a sum of d independent zero-mean terms with
                standard deviation √d, while each norm is about √d. So the cosine is about <Tex>{String.raw`\mathcal N(0,1/d)`}</Tex>, concentrating
                at 0. A related effect, distance concentration, makes the nearest and farthest neighbors almost equally far in unstructured
                high-dimensional data, so k-NN loses contrast. Real data live near a low-dimensional structure, which is why embeddings still work, and why
                dimensionality reduction often helps.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Is cosine distance (1 − cosine similarity) a metric?",
            a: (
              <p>
                No, it breaks the triangle inequality. Take unit vectors at 0°, 45° and 90°: d(a, c) = 1 − 0 = 1, but d(a, b) + d(b, c) = 2(1 − 0.707) ≈
                0.59 &lt; 1. Two fixes are metrics: the angular distance θ = arccos(cos) and the Euclidean distance between normalized vectors,{" "}
                <Tex>{String.raw`\sqrt{2-2\cos\theta}`}</Tex>. This matters for index structures (ball trees, VP-trees) that rely on the triangle
                inequality.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
