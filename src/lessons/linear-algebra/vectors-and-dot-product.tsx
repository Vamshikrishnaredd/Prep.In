import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { DotProductExplorer, DotSignGame, EmbeddingSimilarity, L1VersusL2, NormBalls, VectorSum } from "./widgets/vectors-and-dot-product";

/** Origin at (110, 110), 1 step = 18 px. */
function FilmArrowsPicture() {
  return (
    <svg
      viewBox="0 0 260 210"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four arrows from one point: Asha, film A, film B and film C, each pointing its own way."
    >
      <line x1={20} y1={110} x2={244} y2={110} stroke="#d4d4d8" strokeWidth={1.5} />
      <line x1={110} y1={14} x2={110} y2={196} stroke="#d4d4d8" strokeWidth={1.5} />
      <path d="M116 102 L124 108 L118 116" fill="none" stroke="#71717a" strokeWidth={1.5} />
      {[
        [164, 38, "164,38 162,48 156,43", "#4f46e5", 150, 30, "Asha"],
        [182, 56, "182,56 177,64 173,58", "#15803d", 188, 56, "film A"],
        [182, 164, "182,164 173,162 177,156", "#71717a", 188, 172, "film B"],
        [56, 182, "56,182 58,173 64,177", "#dc2626", 24, 198, "film C"],
      ].map(([x, y, head, colour, tx, ty, name]) => (
        <g key={name}>
          <line x1={110} y1={110} x2={x} y2={y} stroke={String(colour)} strokeWidth={3} />
          <polygon points={String(head)} fill={String(colour)} />
          <text x={tx} y={ty} fontSize={11} fill={String(colour)}>
            {name}
          </text>
        </g>
      ))}
      <text x={244} y={124} fontSize={10} textAnchor="end" fill="#52525b">
        action →
      </text>
      <text x={104} y={20} fontSize={10} textAnchor="end" fill="#52525b">
        comedy ↑
      </text>
    </svg>
  );
}

export default function VectorsAndDotProduct() {
  return (
    <>
      <Lead>
        <p>
          Asha likes action films, and comedy a little more. You have three films, each scored for action and comedy. Which should she watch?
        </p>
        <p>
          A little multiplying and adding answers it. Search engines, film apps and chatbots use the same sum. It has a picture too: two arrows and the
          angle between them.
        </p>
      </Lead>

      <BigIdea
        hook="Multiply the matching numbers and add. A positive answer means two arrows lean the same way, zero means a right angle, negative means they disagree."
        because="Each matching pair adds a positive amount when both numbers have the same sign. It takes away when their signs differ."
      >
        <FilmArrowsPicture />
      </BigIdea>

      <Section id="by-hand" title="Which film suits Asha?" eyebrow="Start here">
        <p>
          Both scores run from −5 to 5. So −4 comedy is a very serious film. Asha&apos;s taste uses the same two scores.
        </p>
        <CompareTable
          head={["Who", "Action", "Comedy"]}
          rows={[
            ["Asha", "3", "4"],
            ["Film A", "4", "3"],
            ["Film B", "4", "−3"],
            ["Film C", "−3", "−4"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="Which film suits her best?"
          options={["Film A", "Film B", "Film C", "A and B equally"]}
          answer={0}
          explanation="Film A. B has the same action score, but its comedy is the opposite of what Asha likes. The sum below shows the cost."
        />
        <p>For each film, multiply action by action and comedy by comedy. Then add the two results.</p>
        <StepsList
          items={[
            { title: "Film A: 3 × 4 + 4 × 3 = 24", body: "Both parts help." },
            { title: "Film B: 3 × 4 + 4 × (−3) = 0", body: "The action helps by 12. The wrong comedy takes all 12 away." },
            { title: "Film C: 3 × (−3) + 4 × (−4) = −25", body: "Both parts hurt." },
          ]}
        />
        <p>Draw each row as an arrow from (0, 0): action goes right, comedy goes up. The picture at the top shows the four arrows.</p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["Asha's list (3, 4), also an arrow", "vector", "u or v"],
            ["One number in the list, such as 3", "entry, or component", "u₁, u₂"],
            ["Multiply matching entries, then add: 24", "dot product", "u · v"],
            ["Length of an arrow: √(3² + 4²) = 5", "norm", "‖u‖ (say “norm of u”)"],
            ["24 ÷ (5 × 5) = 0.96", "cosine similarity", "cos θ (θ: angle)"],
          ]}
        />
        <p>
          All four arrows have length 5. Film A gets 0.96 (about 16°), film B gets 0 (90°) and film C gets −1 (180°).
        </p>
      </Section>

      <Section id="vectors" title="Vectors are arrows and lists of numbers" eyebrow="Basics">
        <p>
          A <strong>vector</strong> is a list of numbers in a fixed order. With two or three numbers you can draw it as an arrow from (0, 0), called the{" "}
          <strong>origin</strong>. The list and the arrow are the same thing.
        </p>
        <p>
          Longer lists work the same way. A house written as (bedrooms, area, age) is a point in{" "}
          <Tex>{String.raw`\mathbb R^3`}</Tex> (“R three”, all lists of three real numbers). Computers often turn a sentence into a list of 768 numbers
          that captures its meaning. That list is called an <strong>embedding</strong>, and it is an arrow in <Tex>{String.raw`\mathbb R^{768}`}</Tex>.
        </p>
        <p>
          You can do two things with vectors: add two of them, or multiply one by a single number. A single number is called a <strong>scalar</strong>.
          Both work entry by entry.
        </p>
        <Formula
          label="Addition and scalar multiplication"
          tex={String.raw`\mathbf u + \mathbf v = \begin{bmatrix} u_1 + v_1 \\ u_2 + v_2 \end{bmatrix}, \qquad a\,\mathbf u = \begin{bmatrix} a u_1 \\ a u_2 \end{bmatrix}`}
          where={[
            [String.raw`\mathbf u,\ \mathbf v`, "vectors"],
            [String.raw`u_1,\ v_2`, "entry 1 of u, entry 2 of v"],
            [String.raw`a`, "a scalar"],
          ]}
        >
          <strong>In words:</strong> (3, 4) + (4, 3) = (7, 7), and 2 × (4, 3) = (8, 6). Adding puts one arrow at the tip of the other. Multiplying
          stretches an arrow, and flips it if <Tex>a</Tex> is negative.
        </Formula>
        <p>Drag the arrow tips, then try the a·u + b·v mode.</p>
        <VectorSum />
        <Callout kind="definition" title="Linear combination, span, independence">
          <p>
            Stretch two arrows and add them: <Tex>{String.raw`a\mathbf u + b\mathbf v`}</Tex> is a <strong>linear combination</strong>. All the points you
            can reach this way form the <strong>span</strong> of u and v.
          </p>
          <p>
            If one vector can be built from the others, the set is <strong>linearly dependent</strong>: two arrows on one line span only that line.
            Rank and PCA later build on spans.
          </p>
        </Callout>
      </Section>

      <Section id="dot-product" title="The dot product: an angle in disguise" eyebrow="Core">
        <p>
          You already know the sum: multiply matching entries and add. The surprise is that it also measures a shape. It equals the two lengths times the{" "}
          <strong>cosine</strong> of the angle between the arrows.
        </p>
        <p>
          The cosine, written cos, is a number from −1 to 1 that depends only on the angle. It is 1 at 0°, 0 at 90° and −1 at 180°. The angle itself is
          written θ (“theta”).
        </p>
        <Formula
          label="Two definitions, one number"
          tex={String.raw`\mathbf u \cdot \mathbf v = \sum_{i=1}^{n} u_i v_i = \|\mathbf u\|\,\|\mathbf v\|\cos\theta`}
          where={[
            [String.raw`\mathbf u \cdot \mathbf v`, "“u dot v”"],
            [String.raw`\textstyle\sum`, "“sigma”: add up over every position i"],
            [String.raw`u_i,\ v_i`, "entry number i"],
            [String.raw`n`, "number of entries"],
            [String.raw`\|\mathbf u\| = \sqrt{\mathbf u\cdot\mathbf u}`, "length of u (its L2 norm)"],
            [String.raw`\theta`, "angle between them, 0° to 180°"],
          ]}
        >
          <strong>In words:</strong> 3 × 4 + 4 × 3 = 24. Also 5 × 5 × 0.96 = 24. So the sign gives the kind of angle, if neither length is 0.
          Positive: under 90° (<strong>acute</strong>). Zero: exactly 90° (<strong>perpendicular</strong>, or <strong>orthogonal</strong>). Negative:
          over 90° (<strong>obtuse</strong>).
        </Formula>
        <p>
          Now shine a light straight down onto the line of v. The shadow of u on that line is its <strong>projection</strong> onto v. Its length is <Tex>{String.raw`\mathbf u\cdot\mathbf v / \|\mathbf v\|`}</Tex>, with a minus sign if
          it points backwards.
        </p>
        <Formula
          label="Projection of u onto v"
          tex={String.raw`\operatorname{proj}_{\mathbf v}\mathbf u = \frac{\mathbf u\cdot\mathbf v}{\mathbf v\cdot\mathbf v}\,\mathbf v, \qquad \mathbf u - \operatorname{proj}_{\mathbf v}\mathbf u \;\perp\; \mathbf v`}
          where={[
            [String.raw`\operatorname{proj}_{\mathbf v}\mathbf u`, "the shadow of u on the line of v"],
            [String.raw`\mathbf v\cdot\mathbf v`, "length of v, squared (not 0)"],
            [String.raw`\perp`, "is at a right angle to"],
          ]}
        >
          <strong>In words:</strong> for film A on Asha&apos;s line, 24 ÷ 25 × (3, 4) = (2.88, 3.84). The leftover (4, 3) − (2.88, 3.84) = (1.12, −0.84)
          is at a right angle to Asha. This split is the heart of least
          squares (best-fit lines) and PCA.
        </Formula>
        <p>Drag u and watch the shadow and sign.</p>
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
        <p>Now guess the sign from the picture.</p>
        <DotSignGame />
        <Callout kind="intuition" title="Where dot products hide in machine learning">
          <ul>
            <li>
              A <strong>linear model</strong> predicts with <Tex>{String.raw`\hat y = \mathbf w\cdot\mathbf x + b`}</Tex>. x is the input. The
              <strong> weights</strong> w say how much each entry counts. b is a starting value, and ŷ (“y-hat”) is the prediction.
            </li>
            <li>
              The points where <Tex>{String.raw`\mathbf w\cdot\mathbf x + b = 0`}</Tex> split “yes” from “no”. They form a line at a right angle to w (in
              more dimensions, a flat sheet called a hyperplane).
            </li>
            <li>A neuron in a neural network takes a dot product, then bends the result with a simple curve.</li>
            <li>
              <strong>Attention</strong>, inside chatbots, scores <Tex>{String.raw`\mathbf q\cdot\mathbf k/\sqrt d`}</Tex>. A query q is what a
              word looks for. A key k is what another word offers. d is the number of entries.
            </li>
          </ul>
        </Callout>
        <Callout kind="note" title="Going deeper: Cauchy–Schwarz">
          <p>
            Since <Tex>{String.raw`|\cos\theta| \le 1`}</Tex>, <Tex>{String.raw`|\mathbf u\cdot\mathbf v| \le \|\mathbf u\|\,\|\mathbf v\|`}</Tex>: the dot product is
            never bigger in size than the two lengths multiplied. They are equal exactly when the arrows lie on one line. This rule is called{" "}
            <strong>Cauchy–Schwarz</strong>. So cosine and correlation stay in [−1, 1].
          </p>
        </Callout>
      </Section>

      <Section id="norms" title="Norms: three ways to measure length" eyebrow="Core">
        <p>
          How long is the arrow (3, 4)? Along city streets it is 7, in a straight line 5, and if only the biggest step counts, 4.
        </p>
        <p>
          Each rule for length is a <strong>norm</strong>. The three rules are called L1, L2 and L∞ (“L infinity”). They belong to one family, the{" "}
          <Tex>{String.raw`L_p`}</Tex> norms.
        </p>
        <Formula
          label="Lp norms"
          tex={String.raw`\|\mathbf x\|_p = \Big(\sum_i |x_i|^p\Big)^{1/p}, \qquad \|\mathbf x\|_1 = \sum_i |x_i|, \quad \|\mathbf x\|_2 = \sqrt{\sum_i x_i^2}, \quad \|\mathbf x\|_\infty = \max_i |x_i|`}
          where={[
            [String.raw`\mathbf x,\ x_i`, "a vector and its entry number i"],
            [String.raw`|x_i|`, "the size of the entry, ignoring a minus sign"],
            [String.raw`p`, "a number, 1 or more, that picks the rule"],
            [String.raw`\textstyle\sum_i`, "add up over all entries"],
            [String.raw`\max_i`, "take the largest"],
          ]}
        >
          <strong>In words:</strong> for (3, 4), L1 is 3 + 4 = 7. L2 is √(3² + 4²) = 5. L∞ is the larger entry, 4. To see a norm, draw every point
          with length at most 1. That shape is its <strong>unit ball</strong>, and each norm draws a different one.
        </Formula>
        <p>Drag the point and compare.</p>
        <NormBalls />
        <CompareTable
          head={["Norm", "Formula", "Unit ball (2-D)", "Where you meet it"]}
          rows={[
            ["L1", "Σ |xᵢ|", "Diamond, corners on the axes", "Lasso, mean absolute error, street-grid distance, recovering sparse (mostly zero) signals"],
            ["L2", "√(Σ xᵢ²)", "Circle", "Ridge (weight decay), mean squared error, straight-line distance, gradient clipping (capping a training step)"],
            ["L∞", "max |xᵢ|", "Square", "Attacks on image models where each pixel moves by at most a small ε (“epsilon”), worst-case error"],
            ["L0 (not a norm)", "# of nonzeros", "Just the two axes (one entry in use)", "Counts the entries in use. Very hard (NP-hard) to optimise in general, so L1 stands in for it"],
          ]}
          caption="With n entries: ‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁ ≤ √n ‖x‖₂ ≤ n ‖x‖∞."
        />
        <Callout kind="note" title="Going deeper: what makes a norm">
          <p>
            A norm is zero only for the all-zero vector. Stretching a vector stretches its length the same way:{" "}
            <Tex>{String.raw`\|a\mathbf x\| = |a|\,\|\mathbf x\|`}</Tex>. And it obeys the <strong>triangle inequality</strong>:{" "}
            <Tex>{String.raw`\|\mathbf x + \mathbf y\| \le \|\mathbf x\| + \|\mathbf y\|`}</Tex>, so a detour is never shorter.
          </p>
        </Callout>

        <SubHeading>From unit balls to regularization</SubHeading>
        <p>
          A model can fit its training data too closely by using huge weights. The cure is to charge for big weights, called{" "}
          <strong>regularization</strong>. The model&apos;s error score is its <strong>loss</strong>. You add a penalty to it.
        </p>
        <p>
          <strong>Ridge</strong> adds <Tex>{String.raw`\lambda\|\mathbf w\|_2^2`}</Tex> and <strong>lasso</strong> adds{" "}
          <Tex>{String.raw`\lambda\|\mathbf w\|_1`}</Tex>. Here w is the list of weights and λ (“lambda”) sets how strong the charge is.
        </p>
        <p>
          You can also say it this way: keep w inside a ball, <Tex>{String.raw`\|\mathbf w\| \le t`}</Tex>. A bigger λ matches a smaller limit t. For
          convex (bowl-shaped) losses such as squared error the two forms match, by <strong>Lagrange duality</strong>.
        </p>
        <p>Drag the black dot below, the best weights with no limit. Watch where each shape is first touched.</p>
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
              It is the shape. A <strong>contour</strong> is a ring of points with the same loss. At a corner of the diamond some weights are exactly 0,
              and a growing ring often hits a corner first, especially when the ball is small. L2 in fact punishes <em>large</em> weights more:{" "}
              <Tex>{String.raw`w^2 > |w|`}</Tex> for <Tex>{String.raw`|w| > 1`}</Tex>. Near zero it is the opposite. The L2 pull <Tex>2w</Tex> fades away,
              while the L1 pull keeps the same strength.
            </>
          }
        />
      </Section>

      <Section id="cosine" title="Cosine similarity and embeddings" eyebrow="In practice">
        <p>
          Take film A twice as strong: (8, 6). Its dot product with Asha is 48, not 24, but it points the same way. Divide by both lengths and you
          get 48 ÷ (10 × 5) = 0.96, as before.
        </p>
        <p>
          That is <strong>cosine similarity</strong>, the usual way to compare embeddings.
        </p>
        <Formula
          label="Cosine similarity"
          tex={String.raw`\cos(\mathbf u,\mathbf v) = \frac{\mathbf u\cdot\mathbf v}{\|\mathbf u\|\,\|\mathbf v\|} \in [-1, 1], \qquad \|\mathbf u - \mathbf v\|^2 = \|\mathbf u\|^2 + \|\mathbf v\|^2 - 2\,\mathbf u\cdot\mathbf v`}
          where={[
            [String.raw`\|\mathbf u\|,\ \|\mathbf v\|`, "the two lengths (not 0)"],
            [String.raw`\in [-1, 1]`, "lies between −1 and 1"],
            [String.raw`\|\mathbf u - \mathbf v\|`, "straight-line distance between the two tips"],
          ]}
        >
          <strong>In words:</strong> for Asha and film A, 24 ÷ (5 × 5) = 0.96. Their distance squared is 25 + 25 − 2 × 24 = 2. If both lengths are 1,
          distance squared is 2 − 2 cos θ. Then ranking by distance, dot product or cosine gives the same order.
        </Formula>
        <p>Click a word below and compare the three rankings. Then switch on the length-1 option.</p>
        <EmbeddingSimilarity />
        <p>
          Why can length get in the way? In many embedding models it tracks how common or popular something is, not what it means. A raw dot product then
          favours popular items (<strong>popularity bias</strong>).
        </p>
        <p>But if the model was trained to use the dot product and length carries meaning, use the dot product on purpose.</p>
        <p>The code below sets every row to length 1 (<strong>normalizing</strong>). Then one dot product per row gives the cosine.</p>
        <CodeBlock
          title="Top-k cosine search over an embedding matrix"
          code={`import numpy as np

def top_k_cosine(query, E, k=5):
    """query: (d,), E: (n, d) matrix of embeddings, one per row."""
    En = E / np.linalg.norm(E, axis=1, keepdims=True)   # normalize rows once
    q = query / np.linalg.norm(query)
    sims = En @ q                          # (n,) cosine similarities
    idx = np.argpartition(-sims, k)[:k]    # O(n) partial sort, needs k < n
    idx = idx[np.argsort(-sims[idx])]      # best first
    return idx, sims[idx]

films = np.array([[4, 3], [4, -3], [-3, -4]])   # A, B, C
asha = np.array([3, 4])
idx, sims = top_k_cosine(asha, films, k=2)
for i, s in zip(idx, sims):
    print("ABC"[i], f"{s:.2f}")`}
          output={`A 0.96
B 0.00`}
          highlightLines={[5, 7]}
        />
        <Trap
          title="a cosine of 0.3 is always a weak match"
          wrong="0.3 is far from 1, so the two items have little to do with each other, in any model."
          right="With 768 entries, random arrows mostly score within ±0.04. There, 0.3 is very far from chance."
          why="“High” depends on the model. A cut-off need not carry over."
        />
        <Callout kind="note" title="Going deeper: many dimensions, correlation">
          <p>
            In <Tex>{String.raw`\mathbb R^d`}</Tex> (lists of d numbers), two random arrows are almost at a right angle when d is large. Suppose all
            entries are independent draws from a bell curve centred on 0 (<strong>Gaussian</strong>). Then the cosine is roughly{" "}
            <Tex>{String.raw`\mathcal N(0, 1/d)`}</Tex>: a bell curve around 0 with variance 1/d. For d = 768 the spread is about 0.036.
          </p>
          <p>
            Also, <strong>Pearson correlation</strong> is the cosine similarity of the two lists after you subtract each list&apos;s own average from it.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer, then turn the card.</p>
        <RecallCards
          cards={[
            { front: "How do you work out a dot product?", back: "Multiply matching entries, then add.\n(3, 4) · (4, 3) = 12 + 12 = 24." },
            { front: "What is cosine similarity?", back: "Dot product ÷ (length of u × length of v). Asha and film A: 24 ÷ (5 × 5) = 0.96." },
            { front: "The three lengths of (3, 4)?", back: "L1 = 3 + 4 = 7. L2 = √(9 + 16) = 5. L∞ = the larger entry = 4." },
            { front: "Why can the lasso set a weight to exactly 0?", back: "Its ball has corners on the axes, often touched first, especially when the ball is small." },
            { front: "Why normalize embeddings to length 1?", back: "Then dot product = cosine, and distance² = 2 − 2 cos. All three give the same ranking." },
            { front: "u·v = 12 and u·w = 3. Is the angle to v smaller?", back: "You can't tell. The dot product also grows with length. Divide by the lengths first." },
            { front: "Is 1 − cosine similarity a true distance (metric)?", back: "No. At 0°, 45°, 90° the two short steps add to 0.59, less than the direct 1." },
            { front: "Asha (3, 4) · film B (4, −3) = ?", back: "12 − 12 = 0. The arrows are at a right angle." },
          ]}
        />
        <Connections
          items={[
            { href: "/linear-algebra/matrices-as-transformations", title: "Matrices as transformations", why: "A table of numbers moves every arrow." },
            { href: "/linear-algebra/projections-least-squares", title: "Projections and least squares", why: "The shadow gives the best fit." },
            { href: "/machine-learning/regularization", title: "Regularization", why: "Diamond against circle." },
            { href: "/deep-learning/attention-transformers", title: "Attention and transformers", why: "Query · key, divided by √d." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Dot product", body: "u·v = Σ uᵢvᵢ = ‖u‖‖v‖cos θ. + under 90°, 0 at 90°, − over 90°." },
            { title: "Projection", body: "(u·v / v·v) v. The leftover is at a right angle to v." },
            { title: "Norms", body: "L1 = Σ|xᵢ| (diamond), L2 = √Σxᵢ² (circle), L∞ = max|xᵢ| (square)." },
            { title: "Sparsity", body: "L1 can give exact zeros (corners). L2 shrinks but rarely zeroes." },
            { title: "Cosine similarity", body: "Direction only. For length-1 vectors, distance² = 2 − 2 cos." },
            { title: "Many dimensions", body: "Random vectors are nearly at right angles. Correlation = cosine after subtracting averages." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does the dot product of two vectors tell you geometrically?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it tells you how much two arrows point the same way, scaled by their lengths.
                </p>
                <p>
                  <Tex>{String.raw`\mathbf u\cdot\mathbf v = \|\mathbf u\|\|\mathbf v\|\cos\theta`}</Tex>. For non-zero vectors, the sign says acute (+),
                  right (0) or obtuse (−). Divided by <Tex>{String.raw`\|\mathbf v\|`}</Tex> it is the signed length
                  of u&apos;s shadow on v. Zero means orthogonal. For data with the average subtracted, that means uncorrelated.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Compute the cosine similarity of u = (1, 2, 2) and v = (2, 0, 1).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it is about 0.596.
                </p>
                <p>u·v = 2 + 0 + 2 = 4. ‖u‖ = √9 = 3 and ‖v‖ = √5 ≈ 2.236. Cosine = 4 / (3 × 2.236) ≈ 0.596, an angle of about 53.4°.</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "For semantic search over embeddings, would you use cosine similarity, dot product or Euclidean distance?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> usually cosine, because length often reflects things like how common a text is, not its meaning.
                </p>
                <p>
                  L2-normalize all vectors once. Then dot product equals cosine and <Tex>{String.raw`\|\mathbf u-\mathbf v\|^2 = 2-2\cos\theta`}</Tex>,
                  so all three rank the same, and a fast dot-product library (FAISS, ScaNN) works. Use the raw dot product when the model was trained
                  with it and length means something (boosting popular items).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does L1 regularization produce sparse solutions but L2 does not?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the L1 shape has sharp corners where some weights are zero, and the L2 shape is round.
                </p>
                <p>
                  Shape view: lasso keeps the weights inside a diamond with corners on the axes. Loss contours often touch a corner or a
                  low-dimensional face first, where some weights are exactly zero. The round L2 ball is almost never touched exactly on an axis.
                </p>
                <p>
                  Calculus view: the L1 pull (its subgradient) keeps size λ near zero, so a weaker loss pull leaves the weight at 0 (soft-thresholding).
                  The L2 pull 2λw fades as w → 0, so weights shrink but don&apos;t hit zero.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does scaled dot-product attention divide q·k by √d?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> to stop the scores growing just because the vectors have more entries.
                </p>
                <p>
                  If all entries of q and k are independent with mean 0 and variance 1,{" "}
                  <Tex>{String.raw`\mathbf q\cdot\mathbf k = \sum_{i=1}^d q_i k_i`}</Tex> has variance d, so its size grows like √d. Big scores make
                  softmax (which turns scores into shares) nearly one-hot, and gradients vanish. Dividing by √d brings the variance back to 1.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Two random vectors in high dimension are nearly orthogonal. Why, and why does it matter for nearest-neighbor search?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the many small products mostly cancel, compared with how long the arrows are.
                </p>
                <p>
                  For independent standard Gaussian vectors, <Tex>{String.raw`\mathbf u\cdot\mathbf v`}</Tex> has standard deviation √d and each norm
                  is about √d. So the cosine is about <Tex>{String.raw`\mathcal N(0,1/d)`}</Tex>. Relatedly, in data with no structure the nearest and
                  farthest points become almost equally far (distance concentration), so k-nearest-neighbors loses contrast. Real data has
                  lower-dimensional structure, so embeddings still work, and reducing dimensions often helps.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Is cosine distance (1 − cosine similarity) a metric?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, a detour can come out shorter than the direct way.
                </p>
                <p>
                  A metric must obey the triangle inequality. Take unit vectors a, b, c at 0°, 45° and 90°: d(a, c) = 1 − 0 = 1, but d(a, b) + d(b, c) =
                  2(1 − 0.707) ≈ 0.59 &lt; 1. On length-1 vectors, two fixes are metrics: the angle θ = arccos(cos), and the straight-line distance{" "}
                  <Tex>{String.raw`\sqrt{2-2\cos\theta}`}</Tex>. This matters for search structures (ball trees, VP-trees) that rely on the triangle
                  inequality.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
