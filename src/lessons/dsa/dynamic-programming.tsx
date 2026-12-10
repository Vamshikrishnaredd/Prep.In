import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CoinChangeWidget, FibTreeWidget, KnapsackWidget, SequenceGridWidget } from "./widgets/dynamic-programming";

const FIB_NAIVE = `def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)   # O(2^n) time, O(n) stack`;

const FIB_TOP = `from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):                          # top-down: recursion + memo
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)   # O(n) time, O(n) memo + stack`;

const FIB_BOTTOM = `def fib(n):                          # bottom-up + rolling variables
    a, b = 0, 1                      # fib(0), fib(1)
    for _ in range(n):
        a, b = b, a + b
    return a                         # O(n) time, O(1) space`;

const KNAP = `def knapsack(weights, values, W):
    n = len(weights)
    dp = [[0] * (W + 1) for _ in range(n + 1)]       # dp[i][c]
    for i in range(1, n + 1):
        w, v = weights[i - 1], values[i - 1]
        for c in range(W + 1):
            dp[i][c] = dp[i - 1][c]                  # skip item i
            if c >= w:
                dp[i][c] = max(dp[i][c], dp[i - 1][c - w] + v)  # take it
    # traceback: which items?
    items, c = [], W
    for i in range(n, 0, -1):
        if dp[i][c] != dp[i - 1][c]:                 # value changed -> taken
            items.append(i - 1)
            c -= weights[i - 1]
    return dp[n][W], items[::-1]                     # O(nW) time and space`;

const KNAP_1D = `def knapsack_1d(weights, values, W):
    dp = [0] * (W + 1)
    for w, v in zip(weights, values):
        for c in range(W, w - 1, -1):                # RIGHT to LEFT!
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[W]                                     # O(nW) time, O(W) space`;

const LCS = `def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]            # O(mn) time; O(min(m, n)) space if you only need the length`;

const EDIT = `def edit_distance(a, b):
    m, n = len(a), len(b)
    prev = list(range(n + 1))                 # row 0: dp[0][j] = j
    for i in range(1, m + 1):
        cur = [i] + [0] * n                   # dp[i][0] = i
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1]
            else:
                cur[j] = 1 + min(prev[j - 1],  # substitute
                                 prev[j],      # delete
                                 cur[j - 1])   # insert
        prev = cur                            # rolling row
    return prev[n]             # O(mn) time, O(n) space`;

const COIN = `def coin_change(coins, amount):
    INF = float("inf")
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return dp[amount] if dp[amount] != INF else -1   # O(amount * len(coins))`;

export default function Lesson() {
  return (
    <>
      <Lead>
        Dynamic programming is recursion that refuses to repeat itself. When a problem breaks into smaller versions of
        the same problem, and those smaller problems overlap, you solve each one once, write the answer in a table, and
        look it up forever after. An exponential tree collapses into a table with a few thousand cells.
      </Lead>

      <Section id="why" title="Why recursion explodes" eyebrow="The idea">
        <p>
          Two properties make a problem a DP problem. <strong>Optimal substructure</strong>: the best answer to the big
          problem is built from best answers to smaller ones. <strong>Overlapping subproblems</strong>: the recursion
          asks the same small question many times. Without the second property you just have divide and conquer
          (merge sort); there is nothing to cache.
        </p>
        <p>
          Fibonacci is the cleanest picture of the second property. Step through the tree below with the memo off, watch
          how often each color appears, then turn the memo on.
        </p>
        <FibTreeWidget />
        <CodeBlock title="Naive recursion" lang="python" code={FIB_NAIVE} />
        <Callout kind="intuition" title="Count the work, not the code">
          Without memoization the number of calls is <Tex>{String.raw`2F(n+1)-1`}</Tex>, which grows like{" "}
          <Tex>{String.raw`\varphi^{\,n}`}</Tex> with <Tex>{String.raw`\varphi\approx1.618`}</Tex>. With a memo there
          are only <Tex>{String.raw`n+1`}</Tex> distinct subproblems, and each is expanded once, so about{" "}
          <Tex>{String.raw`2n-1`}</Tex> calls in total.
        </Callout>
        <QuickCheck
          question="With memoization, what is the time complexity of fib(n), assuming O(1) cache lookups?"
          options={["O(log n)", "O(n)", "O(n log n)", "O(2^n)"]}
          answer={1}
          explanation="There are n + 1 distinct subproblems, and each is computed once with O(1) extra work. Every repeat call is a single lookup. In general: time = (number of states) x (work per state)."
        />
      </Section>

      <Section id="two-directions" title="Top-down vs bottom-up" eyebrow="Two ways to fill the table">
        <CompareTable
          head={["", "Top-down (memoization)", "Bottom-up (tabulation)"]}
          rows={[
            ["How", "Write the recursion, cache results", "Fill the table in dependency order with loops"],
            ["Computes", "Only states actually reached", "Every state in the table"],
            ["Pros", "Natural to write, skips useless states", "No recursion limit, easy to roll rows, faster constants"],
            ["Cons", "Recursion depth, call overhead", "Must get the loop order right"],
          ]}
        />
        <CodeBlock title="Top-down" lang="python" code={FIB_TOP} />
        <CodeBlock title="Bottom-up, with the space optimization built in" lang="python" code={FIB_BOTTOM} />
        <p>
          Both do the same arithmetic on the same states. In an interview, start with the recursion (it is easier to get
          right), add the memo, and mention bottom-up as the next step if the interviewer asks about stack depth or
          space.
        </p>
      </Section>

      <Section id="recipe" title="The four-step recipe" eyebrow="A method that always works">
        <StepsList
          items={[
            { title: "State", body: "What is the smallest set of numbers that fully describes a subproblem? (index i, remaining capacity c, prefix lengths i and j.) The table has one cell per state." },
            { title: "Transition", body: "How does a state's answer come from smaller states? This is the recurrence, usually a max or min over a few choices." },
            { title: "Base case", body: "Which states have an answer you know without recursion (empty prefix, zero capacity, amount 0)?" },
            { title: "Order", body: "Fill so every cell is computed after the cells it reads. This decides the loop direction and what can be rolled away." },
          ]}
        />
        <SubHeading>Worked example: 0/1 knapsack</SubHeading>
        <p>
          Each item may be used at most once. State: <Tex>{String.raw`dp[i][c]`}</Tex> is the best value using only the
          first <Tex>{String.raw`i`}</Tex> items with capacity <Tex>{String.raw`c`}</Tex>. For item <Tex>{String.raw`i`}</Tex>{" "}
          there are exactly two choices: skip it or take it.
        </p>
        <Formula
          tex={String.raw`dp[i][c]=\max\bigl(dp[i-1][c],\; dp[i-1][c-w_i]+v_i\bigr)\quad (c\ge w_i)`}
          label="Knapsack recurrence"
          where={[
            [String.raw`w_i,\,v_i`, "weight and value of item i"],
            [String.raw`dp[i-1][c]`, "skip: best without item i"],
            [String.raw`dp[i-1][c-w_i]+v_i`, "take: spend w_i of the capacity, gain v_i"],
          ]}
        >
          If <Tex>{String.raw`c<w_i`}</Tex> the item does not fit and only the skip option exists. Base:{" "}
          <Tex>{String.raw`dp[0][c]=0`}</Tex>.
        </Formula>
        <KnapsackWidget />
        <p>
          Try capacity 8. A greedy strategy that takes the best value-per-weight first grabs D and C for 11, but the
          table finds A + D for 12. That gap is exactly why greedy fails here and DP does not: the table considers both
          branches of every decision.
        </p>
        <CodeBlock title="Knapsack with traceback" lang="python" code={KNAP} />
        <Callout kind="pitfall" title="Pseudo-polynomial">
          O(nW) looks polynomial, but W is a value, not an input length. Encoded in binary, W needs only log W bits, so
          the running time is exponential in the input size. Knapsack is NP-hard in general; the table is only fast when
          W is small.
        </Callout>
      </Section>

      <Section id="sequences" title="Two strings, one grid" eyebrow="LCS and edit distance">
        <p>
          When the input is two sequences, the state is a pair of prefix lengths, so the table is{" "}
          <Tex>{String.raw`(m+1)\times(n+1)`}</Tex> and every cell depends on its left, upper and diagonal neighbours.
        </p>
        <Formula
          tex={String.raw`\text{LCS}[i][j]=\begin{cases}\text{LCS}[i-1][j-1]+1 & a_i=b_j\\[2pt]\max\bigl(\text{LCS}[i-1][j],\,\text{LCS}[i][j-1]\bigr) & a_i\ne b_j\end{cases}`}
          label="Longest common subsequence"
        />
        <Formula
          tex={String.raw`D[i][j]=\begin{cases}D[i-1][j-1] & a_i=b_j\\[2pt]1+\min\bigl(D[i-1][j-1],\,D[i-1][j],\,D[i][j-1]\bigr) & a_i\ne b_j\end{cases}`}
          label="Edit (Levenshtein) distance"
          where={[
            [String.raw`D[i-1][j-1]`, "substitute a_i with b_j"],
            [String.raw`D[i-1][j]`, "delete a_i"],
            [String.raw`D[i][j-1]`, "insert b_j"],
          ]}
        >
          Base cases: <Tex>{String.raw`D[i][0]=i`}</Tex> and <Tex>{String.raw`D[0][j]=j`}</Tex>.
        </Formula>
        <SequenceGridWidget />
        <p>
          The table gives you only the number. To get the actual alignment, remember which neighbour each cell came from
          (or recompute it) and walk back from the bottom-right corner. Each diagonal step is a match or substitution,
          each vertical step a deletion, each horizontal step an insertion.
        </p>
        <CodeBlock title="LCS" lang="python" code={LCS} />
        <CodeBlock title="Edit distance with a rolling row" lang="python" code={EDIT} />
        <Callout kind="note" title="Subsequence vs substring">
          A subsequence keeps the order but may skip letters (&quot;ACE&quot; in &quot;ABCDE&quot;); a substring must be
          contiguous. Longest common substring uses almost the same grid but resets to 0 on a mismatch and takes the
          maximum cell anywhere.
        </Callout>
      </Section>

      <Section id="1d" title="A one-dimensional table" eyebrow="Coin change">
        <p>
          Minimum coins for an amount: the state is just the amount <Tex>{String.raw`a`}</Tex>, and the choice is which
          coin to use last.
        </p>
        <Formula tex={String.raw`dp[a]=\min_{c\,\in\,\text{coins},\;c\le a}\bigl(dp[a-c]+1\bigr),\qquad dp[0]=0`} label="Coin change" />
        <CoinChangeWidget />
        <p>
          With coins {"{1, 3, 4}"} and amount 6, greedy takes 4 + 1 + 1 (three coins) while DP finds 3 + 3 (two). Greedy
          only works for special coin systems such as 1, 5, 10, 25.
        </p>
        <CodeBlock title="Coin change" lang="python" code={COIN} />
      </Section>

      <Section id="space" title="Space optimization" eyebrow="Rolling rows">
        <p>
          Look at which cells a row reads. Knapsack row <Tex>{String.raw`i`}</Tex> only needs row <Tex>{String.raw`i-1`}</Tex>;
          LCS and edit distance also read only the previous row plus the current row. So you can keep one or two rows
          instead of the whole table, turning O(mn) space into O(n).
        </p>
        <CodeBlock title="Knapsack in a single row" lang="python" code={KNAP_1D} />
        <Callout kind="pitfall" title="Direction matters">
          In 1D knapsack the capacity loop must run from right to left. Going left to right lets dp[c - w] already
          include the current item, so the item is counted several times and you accidentally solve the{" "}
          <em>unbounded</em> knapsack. (Coin change is unbounded on purpose, so its loop runs left to right.)
        </Callout>
        <p>
          The price of rolling rows: you lose the table needed for the traceback. If you need the actual items or
          alignment, keep the full table, or use Hirschberg&apos;s divide-and-conquer trick to recover the path in linear
          space.
        </p>
        <QuickCheck
          question="You roll 0/1 knapsack into a single array dp[0..W]. Which loop order is correct for each item?"
          options={["c from 0 up to W", "c from W down to the item's weight", "Either order gives the same result", "Only c = W matters"]}
          answer={1}
          explanation="Going downward means dp[c - w] still holds the value from before this item was considered, so each item is used at most once. Going upward would reuse the item (unbounded knapsack)."
        />
      </Section>

      <Section id="spot-it" title="Spotting DP problems" eyebrow="In the interview">
        <ul className="list-disc space-y-1 pl-5">
          <li>It asks for a count, a min or max, or a yes/no (&quot;can we reach...&quot;) over many combinations.</li>
          <li>Each decision shrinks the problem to a similar, smaller one (an index moves, a capacity drops).</li>
          <li>A brute-force search would revisit the same sub-situation through different paths.</li>
          <li>Greedy looks tempting but you can build a small counterexample (coin change 1, 3, 4).</li>
          <li>Constraints are polynomial-sized (n, m, W up to a few thousand), not 10^9.</li>
        </ul>
        <p>
          Recurring families: 1D sequences (climbing stairs, house robber, LIS), two-sequence grids (LCS, edit
          distance), knapsack variants (subset sum, partition, coin change), grid paths, and interval or tree DP.
        </p>
        <CompareTable
          head={["Problem", "State", "Time", "Space (best)"]}
          rows={[
            ["Fibonacci", "n", "O(n)", "O(1)"],
            ["0/1 knapsack", "(i, c)", "O(nW)", "O(W)"],
            ["LCS / edit distance", "(i, j)", "O(mn)", "O(min(m, n))"],
            ["Coin change (min coins)", "a", "O(amount x k)", "O(amount)"],
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Two ingredients", body: "Optimal substructure plus overlapping subproblems. Memoization turns a repeated-call tree into one visit per state." },
            { title: "Complexity", body: "Time = (number of states) x (work per state). Fib: n x 1. Knapsack: nW x 1. LCS: mn x 1. Coin change: amount x k." },
            { title: "Recipe", body: "State, transition, base case, order. Write the recurrence before any code." },
            { title: "Top-down vs bottom-up", body: "Same answer. Top-down is easier to write and skips unused states; bottom-up avoids recursion and enables rolling rows." },
            { title: "Space and traceback", body: "Keep only the rows you read to cut space, but keep the table (or choice pointers) if you must rebuild the solution." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What makes a problem suitable for dynamic programming?",
            a: "Optimal substructure (an optimal solution is composed of optimal solutions to subproblems) and overlapping subproblems (the same subproblems recur). Without overlap, plain recursion or divide and conquer is enough.",
          },
          {
            level: "Easy",
            q: "Difference between memoization and tabulation?",
            a: "Memoization is top-down: recurse and cache results, solving only the states that are reached. Tabulation is bottom-up: fill the table in dependency order with loops. They have the same asymptotic time; tabulation avoids recursion depth and makes space optimization easy.",
          },
          {
            level: "Medium",
            q: "Why is the 1D knapsack loop run backwards, while coin change runs forwards?",
            a: "In 0/1 knapsack each item can be used once, so dp[c - w] must still be the value from before this item; iterating c downward guarantees that. In coin change coins are reusable, so we want dp[a - c] to already include the current coin, which iterating upward does.",
          },
          {
            level: "Medium",
            q: "Is O(nW) knapsack a polynomial-time algorithm?",
            a: "No, it is pseudo-polynomial. W is a number, and the input size is about log W bits, so the runtime is exponential in the input length. Knapsack remains NP-hard; the DP is practical only when W is moderate.",
          },
          {
            level: "Medium",
            q: "How do you recover the actual solution (not just its value) from a DP table?",
            a: "Walk back from the final state, at each cell choosing the predecessor that produced its value (either stored as a pointer, or re-derived by comparing neighbours). For knapsack, an item is taken when dp[i][c] differs from dp[i-1][c]; for LCS/edit distance, follow the diagonal, up or left move.",
          },
          {
            level: "Hard",
            q: "Edit distance needs O(mn) time. How low can the space go, and what do you lose?",
            a: "Two rows (or one row plus a saved diagonal value) give O(min(m, n)) space for the distance itself. You lose the full table, so you cannot trace the alignment directly; Hirschberg's algorithm recovers the alignment in O(mn) time and O(m + n) space by splitting at the middle row with forward and backward passes.",
          },
        ]}
      />
    </>
  );
}
