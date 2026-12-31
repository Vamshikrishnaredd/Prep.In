import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CoinChangeWidget, FibTreeWidget, KnapsackWidget, SequenceGridWidget } from "./widgets/dynamic-programming";

/** A staircase of 5 steps. The number on a step is the ways to reach it. Step 5 gets two arrows, from steps 3 and 4. */
function StaircasePicture() {
  return (
    <svg
      viewBox="0 0 240 174"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A staircase with 1, 2, 3, 5 and 8 written on its five steps. Arrows from step 3 and step 4 point into step 5, because 3 plus 5 makes 8."
    >
      {[1, 2, 3, 5, 8].map((ways, i) => (
        <g key={ways}>
          <rect x={20 + i * 42} y={118 - i * 22} width={42} height={22 + i * 22} fill={i === 2 || i === 3 ? "#ffedd5" : "#e0e7ff"} stroke="#4f46e5" />
          <text x={41 + i * 42} y={133 - i * 22} fontSize={12} textAnchor="middle" fill="#18181b">{ways}</text>
        </g>
      ))}
      <path d="M125 70 C125 20 160 14 195 25 M167 48 Q170 34 185 34" fill="none" stroke="#c2410c" strokeWidth={2} />
      <path d="M202 27 L193 29 L195 21 Z M193 34 L184 30 L184 38 Z" fill="#c2410c" />
      <text x={24} y={28} fontSize={13} fill="#c2410c">3 + 5 = 8</text>
      <text x={120} y={155} fontSize={10} textAnchor="middle" fill="#52525b">on each step: ways to reach it</text>
    </svg>
  );
}

const STAIRS_SLOW = `questions = 0

def ways(n):
    global questions              # lets the function change the counter above
    questions += 1
    if n <= 2:                    # 1 step: 1 way, 2 steps: 2 ways
        return n
    return ways(n - 1) + ways(n - 2)

for steps in [5, 10, 30]:
    questions = 0
    answer = ways(steps)
    print(steps, "steps:", answer, "ways,", questions, "questions")`;

const STAIRS_FAST = `def ways(n):
    notebook = {1: 1, 2: 2}       # a dict: number of steps -> number of ways
    for k in range(3, n + 1):     # k = 3, 4, ... up to n
        notebook[k] = notebook[k - 1] + notebook[k - 2]
    return notebook[n], len(notebook)

for steps in [5, 10, 30]:
    answer, lines = ways(steps)
    print(steps, "steps:", answer, "ways,", lines, "lines written")`;

const FIB_NAIVE = `def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)   # O(2^n) time, O(n) stack

print(fib(6), fib(30))`;

const FIB_TOP = `from functools import lru_cache

@lru_cache(maxsize=None)             # Python keeps the notebook for you
def fib(n):                          # top-down: recursion + memo
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)   # O(n) time, O(n) memo + stack

print(fib(30))
print(fib.cache_info().misses, "cases worked out")`;

const FIB_BOTTOM = `def fib(n):                          # bottom-up + rolling variables
    a, b = 0, 1                      # fib(0), fib(1)
    for _ in range(n):
        a, b = b, a + b              # both change at the same time
    return a                         # O(n) time, O(1) space

print(fib(6), fib(30))`;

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
    for i in range(n, 0, -1):                        # count down: n, ..., 1
        if dp[i][c] != dp[i - 1][c]:                 # value changed -> taken
            items.append(i - 1)
            c -= weights[i - 1]
    return dp[n][W], items[::-1]                     # [::-1] reverses the list

print(knapsack([3, 4, 2, 5], [4, 5, 3, 8], 8))       # items A, B, C, D`;

const KNAP_1D = `def knapsack_1d(weights, values, W):
    dp = [0] * (W + 1)
    for w, v in zip(weights, values):                # zip pairs them up
        for c in range(W, w - 1, -1):                # RIGHT to LEFT!
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[W]                                     # O(nW) time, O(W) space

print(knapsack_1d([3, 4, 2, 5], [4, 5, 3, 8], 8))
print(knapsack_1d([3, 4, 2, 5], [4, 5, 3, 8], 6))`;

const LCS = `def lcs(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]   # m + 1 rows of zeros
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:             # a[0] is the first letter
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]            # O(mn) time; O(min(m, n)) space if you only need the length

print(lcs("CAT", "CUT"), lcs("ABCBDAB", "BDCABA"))`;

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
    return prev[n]             # O(mn) time, O(n) space

print(edit_distance("CAT", "CUT"), edit_distance("KITTEN", "SITTING"))`;

const COIN = `def coin_change(coins, amount):
    INF = float("inf")                   # infinity: "no way found yet"
    dp = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1
    return dp[amount] if dp[amount] != INF else -1   # O(amount * len(coins))

print(coin_change([1, 3, 4], 6))
print(coin_change([2, 5], 3))`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You climb a staircase. Each move takes you up 1 step or 2 steps. In how many different ways can you climb 30 steps? Listing them by hand is
          hopeless, because there are more than a million.
        </p>
        <p>
          There is a short way. Work out the small staircases first, write each answer down, and build the big one from them. This is{" "}
          <strong>dynamic programming</strong>, or <strong>DP</strong>.
        </p>
      </Lead>

      <BigIdea
        hook="Solve each small case once, write the answer down, and build bigger answers from the written ones."
        because="A big problem often asks the same small question again and again. A written answer is read in one step instead of being worked out again."
      >
        <StaircasePicture />
      </BigIdea>

      <Section id="by-hand" title="Count the ways up a staircase" eyebrow="Start here">
        <p>
          Take small staircases first. 1 step has 1 way. 2 steps have 2 ways: 1+1, or 2. 3 steps have 3 ways: 1+1+1, 1+2, or 2+1.
        </p>
        <p>
          Now 4 steps. Look only at your <strong>last move</strong>. If it was 1 step, you came from step 3, and there are 3 ways to get there. If it was
          2 steps, you came from step 2, with 2 ways. No other last move exists, so the answer is 3 + 2 = 5.
        </p>
        <CompareTable
          head={["Steps", "Ways", "Made from"]}
          rows={[
            ["1", "1", "counted"],
            ["2", "2", "counted"],
            ["3", "3", "2 + 1"],
            ["4", "5", "3 + 2"],
            ["5", "8", "5 + 3"],
            ["6", "13", "8 + 5"],
          ]}
          caption="Each line adds the two lines above it. Carry on and 10 steps give 89 ways."
        />
        <QuickCheck
          kind="predict"
          question="Forget the table. To solve 30 steps you use the same rule, but write nothing down. How many times do you ask “how many ways for this staircase?”"
          options={["About 30 times", "About 900 times", "About 10,000 times", "More than 1.6 million times"]}
          answer={3}
          explanation="1,664,079 times. The question for 30 steps asks about 29 and 28. The question for 29 asks about 28 again, and so on. The repeats pile up. The code below counts them."
        />
        <p>
          This code uses the rule and writes nothing down. The function calls itself (that is <strong>recursion</strong>) and counts every question.
        </p>
        <CodeBlock
          title="No notebook"
          lang="python"
          code={STAIRS_SLOW}
          output={`5 steps: 8 ways, 9 questions
10 steps: 89 ways, 109 questions
30 steps: 1346269 ways, 1664079 questions`}
        />
        <p>
          <strong>In words:</strong> <code>ways(5)</code> asks <code>ways(4)</code> and <code>ways(3)</code>. Those ask again, until they reach 1 or 2
          steps. That is 9 questions for 5 steps. For 30 steps it is 1,664,079.
        </p>
        <p>Now the same rule with a notebook. This code writes one line for each staircase, from small to big.</p>
        <CodeBlock
          title="With a notebook"
          lang="python"
          code={STAIRS_FAST}
          output={`5 steps: 8 ways, 5 lines written
10 steps: 89 ways, 10 lines written
30 steps: 1346269 ways, 30 lines written`}
        />
        <p>
          <strong>In words:</strong> the notebook starts with lines 1 and 2. Line 3 is 2 + 1 = 3. Line 4 is 3 + 2 = 5. Line 5 is 5 + 3 = 8. Thirty
          steps need only 30 lines.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["One smaller staircase", "subproblem"],
            ["The number of steps, which says which staircase", "state"],
            ["Ways(n) = ways(n − 1) + ways(n − 2)", "recurrence"],
            ["The answers for 1 and 2 steps", "base cases"],
            ["The same question asked again", "overlapping subproblems"],
            ["The notebook", "memo, or table"],
            ["Start at 30, ask downwards, note each answer", "top-down (memoization)"],
            ["Fill the notebook from line 1 upwards", "bottom-up (tabulation)"],
            ["Keep only the last two lines", "space optimization"],
          ]}
        />
      </Section>

      <Section id="why" title="Why plain recursion explodes" eyebrow="The idea">
        <p>A problem suits DP when two things are true.</p>
        <ul>
          <li>
            The best answer to the big problem can be built from best answers to smaller ones. This is <strong>optimal substructure</strong>. (In a
            counting problem like the staircase, the counts add up instead.)
          </li>
          <li>
            The same small question comes back many times. This is <strong>overlapping subproblems</strong>.
          </li>
        </ul>
        <p>
          With only the first, you have <strong>divide and conquer</strong>: split, solve, join. Merge sort (sort two halves, then join them) works like
          that. No piece repeats, so a notebook would not help.
        </p>
        <p>
          The figure uses <strong>Fibonacci numbers</strong>. It is the same rule, “add the two before”, with other first numbers. Fibonacci goes 0, 1,
          1, 2, 3, 5, 8. The staircase goes 1, 2, 3, 5, 8. So the ways for 5 steps, 8, equal <code>fib(6)</code>.
        </p>
        <p>Press Play with the memo off and watch one color repeat. Then turn the memo on. With n = 5, the calls drop from 15 to 9.</p>
        <FibTreeWidget />
        <p>This function is the slow way for Fibonacci: it asks for the two numbers before, every single time.</p>
        <CodeBlock title="Naive recursion" lang="python" code={FIB_NAIVE} output={`8 832040`} />
        <p>
          <strong>In words:</strong> <code>fib(6)</code> asks <code>fib(5)</code> and <code>fib(4)</code>, down to 0 and 1, and returns 8. For{" "}
          <code>fib(30)</code> this takes 2,692,537 calls. (The staircase code stopped at 1 and 2 steps, so it needed fewer.)
        </p>
        <QuickCheck
          question="With memoization, what is the time complexity of fib(n), assuming O(1) cache lookups?"
          options={["O(log n)", "O(n)", "O(n log n)", "O(2^n)"]}
          answer={1}
          explanation="O(n) means the work grows in step with n. There are n + 1 cases, and each is worked out once. Every repeat is a single lookup. In general: time = (number of states) × (work per state)."
        />
        <Callout kind="note" title="Going deeper: the exact counts">
          <p>
            Count the work, not the lines of code. Without a memo, the number of calls is <Tex>{String.raw`2F(n+1)-1`}</Tex>, where F(n) is the n-th Fibonacci number. It grows like{" "}
            <Tex>{String.raw`\varphi^{\,n}`}</Tex> with <Tex>{String.raw`\varphi\approx1.618`}</Tex>. So O(2ⁿ) is a safe upper limit. With a memo there
            are about <Tex>{String.raw`2n-1`}</Tex> calls.
          </p>
        </Callout>
      </Section>

      <Section id="two-directions" title="Top-down vs bottom-up" eyebrow="Two ways to fill the table">
        <p>
          You can start at the big case and ask downwards, noting each answer. Or you can start at the smallest case and fill upwards with a loop.
        </p>
        <CompareTable
          head={["", "Top-down (memoization)", "Bottom-up (tabulation)"]}
          rows={[
            ["How", "Write the recursion, save each result", "Fill the table with loops, needed cells first"],
            ["Computes", "Only the states you reach", "Usually every state in the table"],
            ["Good", "Natural to write, skips useless states", "No recursion limit, can keep only a few rows, often faster"],
            ["Bad", "Calls pile up (the stack), each call costs time", "You must get the loop order right"],
          ]}
        />
        <p>This is the top-down way. The line starting with @ tells Python to remember every answer of the function.</p>
        <CodeBlock title="Top-down" lang="python" code={FIB_TOP} output={`832040
31 cases worked out`} />
        <p>
          <strong>In words:</strong> <code>fib(30)</code> asks downwards. Each of the cases 0 to 30 is worked out once, so 31 cases. A repeat question
          reads the saved answer.
        </p>
        <p>This is the bottom-up way. It keeps only the last two numbers.</p>
        <CodeBlock title="Bottom-up, with the space optimization built in" lang="python" code={FIB_BOTTOM} output={`8 832040`} />
        <p>
          <strong>In words:</strong> the pair (a, b) starts at (0, 1). Then (1, 1), (1, 2), (2, 3). After 6 rounds it is (8, 13), so the answer is 8.
        </p>
        <p>In an interview, start with the recursion, which is easier to get right. Add the memo. Mention bottom-up if asked about depth or memory.</p>
      </Section>

      <Section id="recipe" title="The four-step recipe" eyebrow="A method to follow">
        <StepsList
          items={[
            { title: "State", body: "Which few numbers describe one small case? On the staircase it is the number of steps. The table has one box per state." },
            { title: "Transition", body: "How does one answer come from smaller ones? This is the recurrence. Usually you add the choices, or take the largest or smallest." },
            { title: "Base case", body: "Which cases do you know without any work? For example 1 step, an empty bag, or an amount of 0." },
            { title: "Order", body: "Fill each box after the boxes it reads. This decides the loop direction and which rows you can throw away." },
          ]}
        />
        <SubHeading>Worked example: 0/1 knapsack</SubHeading>
        <p>
          You have a bag that holds a limited weight. Each item has a weight and a value. You want the most value. You take an item once or not at all (“0/1”). This puzzle is called the <strong>knapsack</strong> problem.
        </p>
        <CompareTable head={["Item", "A", "B", "C", "D"]} rows={[["Weight", "3", "4", "2", "5"], ["Value", "4", "5", "3", "8"]]} />
        <p>
          The state is <code>dp[i][c]</code>: the best value using the first <code>i</code> items, with room for weight <code>c</code>. Here{" "}
          <code>dp</code> is the usual name for the table. For item <code>i</code> you have two choices: skip it or take it.
        </p>
        <Formula
          tex={String.raw`dp[i][c]=\max\bigl(dp[i-1][c],\; dp[i-1][c-w_i]+v_i\bigr)\quad (c\ge w_i)`}
          label="Knapsack recurrence"
          where={[
            [String.raw`dp[i][c]`, "best value with the first i items and room c"],
            [String.raw`\max`, "the larger of the two"],
            [String.raw`w_i,\,v_i`, "weight and value of item i"],
            [String.raw`dp[i-1][c]`, "skip: best without item i"],
            [String.raw`dp[i-1][c-w_i]+v_i`, "take: use w_i of the room, gain v_i"],
          ]}
        >
          <strong>In words:</strong> take item D (weight 5, value 8) with room 8. Skip it: the best of A, B, C is 9 (A + B). Take it: 3 room is left,
          worth 4 (A), so 4 + 8 = 12. The larger is 12. If <Tex>{String.raw`c<w_i`}</Tex> the item does not fit, so you must skip. With no items,{" "}
          <Tex>{String.raw`dp[0][c]=0`}</Tex>.
        </Formula>
        <p>Set the capacity to 8 and step through. Watch each box pick the larger of “skip” and “take”.</p>
        <KnapsackWidget />
        <p>
          A <strong>greedy</strong> method takes what looks best now. Here it takes the most value per unit of weight first: D, then C, for 11. The
          table finds A + D for 12. The table wins because it tries both choices for every item.
        </p>
        <p>This code fills the table, then walks back to find which items were taken (the <strong>traceback</strong>).</p>
        <CodeBlock title="Knapsack with traceback" lang="python" code={KNAP} output={`(12, [0, 3])`} />
        <p>
          <strong>In words:</strong> the best value is 12, using items number 0 and 3, which are A and D. On the way back, row D changed the box, so D
          was taken. That leaves room 3, where row A changed it.
        </p>
        <Callout kind="note" title="Going deeper: O(nW) is not truly polynomial">
          <p>
            With n items and capacity W, the table has about n × W boxes, so the time is O(nW). That looks polynomial (like n² or n³), but W is a value,
            not the length of the input. Written in binary, W needs only about log W bits. So the time is exponential in the input size. This is called{" "}
            <strong>pseudo-polynomial</strong>. Knapsack is <strong>NP-hard</strong>: no truly polynomial method is known. The table is fast only when W
            is small.
          </p>
        </Callout>
      </Section>

      <Section id="sequences" title="Two words, one grid" eyebrow="LCS and edit distance">
        <p>Two questions about two words:</p>
        <ul>
          <li>
            <strong>Longest common subsequence (LCS)</strong>: the most letters found in both words, in the same order, gaps allowed. For CAT and CUT it
            is CT, length 2.
          </li>
          <li>
            <strong>Edit distance</strong>: the fewest changes that turn one word into the other. A change inserts, deletes or substitutes (swaps) one
            letter. CAT to CUT takes 1.
          </li>
        </ul>
        <p>
          The state is a pair: the first <code>i</code> letters of word a and the first <code>j</code> letters of word b. Such a starting part is a{" "}
          <strong>prefix</strong>. With m and n letters, the table has <Tex>{String.raw`(m+1)\times(n+1)`}</Tex> boxes. Each box reads the box above,
          the box to the left, and the diagonal one.
        </p>
        <Formula
          tex={String.raw`\text{LCS}[i][j]=\begin{cases}\text{LCS}[i-1][j-1]+1 & a_i=b_j\\[2pt]\max\bigl(\text{LCS}[i-1][j],\,\text{LCS}[i][j-1]\bigr) & a_i\ne b_j\end{cases}`}
          label="Longest common subsequence"
        >
          <strong>In words:</strong> for CAT and CUT, the last letters are both T. So take the answer for CA and CU, which is 1, and add 1. You get 2.
          Here aᵢ and bⱼ are the last letters. If they differ, drop one and keep the better result.
        </Formula>
        <Formula
          tex={String.raw`D[i][j]=\begin{cases}D[i-1][j-1] & a_i=b_j\\[2pt]1+\min\bigl(D[i-1][j-1],\,D[i-1][j],\,D[i][j-1]\bigr) & a_i\ne b_j\end{cases}`}
          label="Edit (Levenshtein) distance"
          where={[
            [String.raw`D[i][j]`, "fewest changes for those two prefixes"],
            [String.raw`\min`, "the smallest of the three"],
            [String.raw`D[i-1][j-1]`, "substitute a_i with b_j"],
            [String.raw`D[i-1][j]`, "delete a_i"],
            [String.raw`D[i][j-1]`, "insert b_j"],
          ]}
        >
          <strong>In words:</strong> for CAT and CUT, both end in T, so it costs nothing: copy the answer for CA and CU, which is 1 (swap A for U). The
          base cases are <Tex>{String.raw`D[i][0]=i`}</Tex> and <Tex>{String.raw`D[0][j]=j`}</Tex>: delete or insert every letter.
        </Formula>
        <p>Step through KITTEN and SITTING. Watch which neighbour each box chooses. Then switch to LCS.</p>
        <SequenceGridWidget />
        <p>
          The last box gives only a number. To see the changes, note which neighbour each box used, and walk back from the bottom-right corner. In edit
          distance, a diagonal step is a match or a substitution. A step up is a deletion. A step left is an insertion.
        </p>
        <p>This code fills the LCS grid, one row for each letter of the first word.</p>
        <CodeBlock title="LCS" lang="python" code={LCS} output={`2 4`} />
        <p>
          <strong>In words:</strong> CAT and CUT share 2 letters (C and T). ABCBDAB and BDCABA, the other example in the figure, share 4.
        </p>
        <p>
          This code finds the edit distance. It keeps only two rows: <code>prev</code> (above) and <code>cur</code> (being filled).
        </p>
        <CodeBlock title="Edit distance with a rolling row" lang="python" code={EDIT} output={`1 3`} />
        <p>
          <strong>In words:</strong> CAT to CUT costs 1. KITTEN to SITTING costs 3: swap K for S, swap E for I, add G.
        </p>
        <Callout kind="note" title="Going deeper: subsequence vs substring">
          <p>
            A subsequence keeps the order but may skip letters: “ACE” in “ABCDE”. A substring has no gaps: “BCD”. Longest common substring uses almost
            the same grid. A mismatch resets the box to 0, and the answer is the largest box anywhere.
          </p>
        </Callout>
      </Section>

      <Section id="1d" title="A one-row table" eyebrow="Coin change">
        <p>
          What is the fewest coins that add up to an amount? You may use each coin as often as you like. The state is the amount <code>a</code> alone.
          The choice is which coin comes last, like the last move on the stairs.
        </p>
        <Formula
          tex={String.raw`dp[a]=\min_{c\,\in\,\text{coins},\;c\le a}\bigl(dp[a-c]+1\bigr),\qquad dp[0]=0`}
          label="Coin change"
          where={[
            [String.raw`dp[a]`, "fewest coins that make amount a"],
            [String.raw`c`, "one coin no bigger than a"],
          ]}
        >
          <strong>In words:</strong> with coins 1, 3, 4, amount 6 can end in a 1, a 3 or a 4. The rest is then 5, 3 or 2, which need 2, 1 and 2 coins.
          The smallest is 1, so the answer is 1 + 1 = 2.
        </Formula>
        <p>Step through amount 6. Each box tries every coin and keeps the smallest count.</p>
        <CoinChangeWidget />
        <Trap
          title="“taking the biggest coin first gives the fewest coins”"
          wrong="Coins 1, 3, 4 and amount 6: take 4, then 1, then 1. That is three coins."
          right="The table tries every last coin and finds 3 + 3. That is two coins."
          why="Biggest-first works for some coin sets, such as 1, 5, 10, 25, but not for all."
        />
        <p>This code fills the amounts from 1 upwards. It returns −1 when the amount cannot be made.</p>
        <CodeBlock title="Coin change" lang="python" code={COIN} output={`2
-1`} />
        <p><strong>In words:</strong> amount 6 needs 2 coins. Amount 3 with coins 2 and 5 is impossible.</p>
      </Section>

      <Section id="space" title="Using less memory" eyebrow="Rolling rows">
        <p>
          Look at what a row reads. Knapsack row <code>i</code> needs only row <code>i − 1</code>. LCS and edit distance read the row above and the
          current row. So you can keep one or two rows, not the whole table. Memory drops from O(mn) to O(n). This is the{" "}
          <strong>space optimization</strong>.
        </p>
        <p>This code solves knapsack with one row, filled from right to left.</p>
        <CodeBlock title="Knapsack in a single row" lang="python" code={KNAP_1D} output={`12
8`} />
        <p>
          <strong>In words:</strong> the same items give 12 with room 8, as before. With room 6 the best is 8 (B + C, or D alone).
        </p>
        <Trap
          title="“in the one-row knapsack, either loop direction works”"
          wrong="Fill left to right with room 6: item C (weight 2, value 3) gets used three times. The answer is 9."
          right="Fill right to left. dp[c − w] is still the old value, without this item. The answer is 8."
          why="Left to right, you read boxes that already include the item. That solves the unbounded knapsack (items can repeat). Coin change wants repeats, so it goes left to right."
        />
        <p>
          The price: the full table is gone, so you cannot walk back to find the items or the changes. If you need them, keep the full table.
        </p>
        <Callout kind="note" title="Going deeper: a path with little memory">
          <p>
            For LCS and edit distance, <strong>Hirschberg&apos;s algorithm</strong> rebuilds the path with little
            memory. It splits the problem in half, again and again.
          </p>
        </Callout>
        <QuickCheck
          question="You roll 0/1 knapsack into a single array dp[0..W]. Which loop order is correct for each item?"
          options={["c from 0 up to W", "c from W down to the item's weight", "Either order gives the same result", "Only c = W matters"]}
          answer={1}
          explanation="Going downward, dp[c - w] still holds the value from before this item, so each item is used at most once. Going upward would reuse the item (unbounded knapsack)."
        />
      </Section>

      <Section id="spot-it" title="Spotting DP problems" eyebrow="In the interview">
        <p>Think of DP when you see these signs:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>It asks for a count, a smallest or largest, or yes or no (“can you reach …”) over many combinations.</li>
          <li>Each choice leaves a smaller problem of the same kind.</li>
          <li>Trying everything (brute force) would meet the same situation by different routes.</li>
          <li>Greedy looks tempting, but you can find a small case where it fails (coins 1, 3, 4).</li>
          <li>The inputs are small enough for a table, such as n, m, W up to a few thousand, not 10⁹.</li>
        </ul>
        <p>Common families:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>One row: climbing stairs, house robber (best sum, no two neighbours), longest increasing subsequence (LIS).</li>
          <li>Two words: LCS, edit distance.</li>
          <li>Knapsack types: subset sum, partition into two equal halves, coin change.</li>
          <li>Also: paths in a grid, DP on a range (interval DP), DP on a tree.</li>
        </ul>
        <CompareTable
          head={["Problem", "State", "Time", "Space (best)"]}
          rows={[
            ["Fibonacci", "n", "O(n)", "O(1)"],
            ["0/1 knapsack", "(i, c)", "O(nW)", "O(W)"],
            ["LCS / edit distance", "(i, j)", "O(mn)", "O(min(m, n))"],
            ["Coin change (min coins)", "a", "O(amount × k)", "O(amount)"],
          ]}
          caption="n items or number, W capacity, m and n word lengths, k kinds of coin."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Ways to climb n steps, taking 1 or 2 at a time?", back: "ways(n) = ways(n − 1) + ways(n − 2)\nStart: ways(1) = 1, ways(2) = 2." },
            { front: "The knapsack rule for one box?", back: "dp[i][c] = the larger of dp[i−1][c] (skip) and dp[i−1][c−w] + v (take, only if w ≤ c)." },
            { front: "The time of a DP, in one line?", back: "Number of states × work per state.\nKnapsack: n × W states, 1 step each, so O(nW)." },
            { front: "Why does a notebook (memo) save so much?", back: "The same small cases repeat. 30 steps: 1,664,079 questions without it, 30 lines with a bottom-up table." },
            { front: "Why does one-row 0/1 knapsack loop right to left?", back: "So dp[c − w] is still the value from before this item. Then each item is used at most once." },
            { front: "Is taking the biggest coin first always right?", back: "No. Coins 1, 3, 4 and amount 6: biggest first gives 4+1+1 (3 coins). The best is 3+3 (2 coins)." },
            { front: "Does O(nW) make knapsack a polynomial-time method?", back: "No. It is pseudo-polynomial: W is a value that takes only about log W bits to write." },
            { front: "How many ways to climb 6 steps?", back: "13, which is ways(5) + ways(4) = 8 + 5." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/recursion-backtracking", title: "Recursion and backtracking", why: "DP starts as a recursion. The memo removes its repeats." },
            { href: "/dsa/shortest-paths", title: "Shortest paths", why: "The best route to a place is built from best routes to places before it." },
            { href: "/dsa/hash-maps", title: "Hash maps", why: "A dict is the usual notebook for a memo." },
            { href: "/dsa/big-o", title: "Big-O", why: "How to say what “states × work” costs." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Two ingredients", body: "Best answers built from smaller best answers (optimal substructure), and small cases that repeat (overlap). A memo then solves each state once." },
            { title: "Complexity", body: "Time = (number of states) × (work per state). Fib: n × 1. Knapsack: nW × 1. LCS: mn × 1. Coin change: amount × k." },
            { title: "Recipe", body: "State, transition, base case, order. Write the recurrence before any code." },
            { title: "Top-down vs bottom-up", body: "Same answer. Top-down is easier to write and skips unused states. Bottom-up avoids recursion and lets you keep only a few rows." },
            { title: "Space and traceback", body: "Keep only the rows you read to save memory. Keep the table (or a note of each choice) if you must rebuild the solution." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What makes a problem suitable for dynamic programming?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> big answers come from small ones, and the small ones repeat.
                </p>
                <p>
                  The terms are optimal substructure (a best solution is made of best solutions to subproblems) and overlapping subproblems (the same
                  subproblems come back). Without overlap, plain recursion or divide and conquer is enough.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Difference between memoization and tabulation?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> memoization asks from the top and saves answers. Tabulation fills a table from the bottom.
                </p>
                <p>
                  Memoization recurses and caches, so it solves only the states it reaches. Tabulation uses loops in dependency order (needed cells
                  first). They usually have the same time in Big-O terms. Tabulation avoids deep recursion and makes saving memory easy.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why is the 1D knapsack loop run backwards, while coin change runs forwards?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> knapsack uses each item once, but a coin may be used again.
                </p>
                <p>
                  In 0/1 knapsack, <code>dp[c - w]</code> must still be the value from before this item. Going downward guarantees that. In coin change
                  we want <code>dp[a - c]</code> to already include the current coin, which going upward does.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is O(nW) knapsack a polynomial-time algorithm?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, it is only pseudo-polynomial.
                </p>
                <p>
                  W is a number, and writing it takes about log W bits. So the running time is exponential in the input length. Knapsack remains
                  NP-hard, and the table is practical only when W is moderate.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you recover the actual solution (not only its value) from a DP table?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> walk back from the last box, asking which earlier box gave each value.
                </p>
                <p>
                  Store a pointer (a note of the choice) in each box, or work it out again from the neighbours. In knapsack, item i was taken when{" "}
                  <code>dp[i][c]</code> differs from <code>dp[i-1][c]</code>. In LCS and edit distance, follow the diagonal, up or left move.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Edit distance needs O(mn) time. How low can the space go, and what do you lose?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> two rows are enough for the number, but you lose the path.
                </p>
                <p>
                  Two rows (or one row plus a saved diagonal value) give O(min(m, n)) space, if the shorter word runs along the row. You cannot trace
                  the changes from them. Hirschberg&apos;s algorithm recovers them in O(mn) time and O(m + n) space. It splits at the middle row, using
                  one pass forward and one backward.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
