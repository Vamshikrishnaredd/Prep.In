import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { CallStackFigure, CombinationSumFigure, DecisionTreeFigure, NQueensFigure } from "./widgets/recursion-backtracking";

export default function Lesson() {
  return (
    <>
      <Lead>
        Recursion solves a problem by calling itself on a smaller version of it. Backtracking is recursion with an undo button: build a
        solution one choice at a time, and the moment a choice cannot work, step back and try another. Almost every &quot;generate all
        ...&quot; interview question is this one pattern.
      </Lead>

      <Section id="call-stack" title="Recursion and the call stack" eyebrow="Basics">
        <p>
          Every recursive function needs two things: a <b>base case</b> that answers directly, and a <b>recursive case</b> that moves
          strictly toward it. Each call gets its own frame on the call stack holding its arguments and local variables. Frames pile up on
          the way down; the answer is assembled on the way back up as each frame returns to the one beneath it.
        </p>
        <CallStackFigure />
        <Callout kind="pitfall" title="No base case, no progress, no answer">
          Forget the base case, or recurse on an input that does not shrink, and the stack never unwinds. Python raises{" "}
          <code>RecursionError</code> (default limit about 1000 frames); languages without a guard simply crash with a stack overflow.
        </Callout>
        <QuickCheck
          question="factorial(5) is called with the correct base case factorial(1) = 1. How many frames are on the stack at the deepest moment?"
          options={["4", "5", "6", "120"]}
          answer={1}
          explanation="The calls are factorial(5), (4), (3), (2), (1), and none has returned before factorial(1) is reached. So 5 frames coexist: stack depth equals n, which is also the space cost, O(n)."
        />
      </Section>

      <Section id="template" title="The backtracking template" eyebrow="Core idea">
        <p>
          Backtracking explores a <b>decision tree</b> depth first. A node is a partial solution (the current path), each edge is a choice,
          and the leaves are complete candidates. The loop is always <b>choose, explore, un-choose</b>: the un-choose step restores the
          shared state so the next sibling starts from a clean path. Results are recorded at the leaves (or at every node, depending on the
          problem).
        </p>
        <DecisionTreeFigure />
        <CodeBlock
          lang="python"
          title="Backtracking template"
          code={`def subsets(nums):
    res, path = [], []

    def dfs(i):
        if i == len(nums):             # base case: a full decision sequence
            res.append(path[:])        # COPY the path, it keeps mutating
            return
        path.append(nums[i])           # choose: take nums[i]
        dfs(i + 1)                     # explore
        path.pop()                     # un-choose
        dfs(i + 1)                     # explore the "skip" branch

    dfs(0)
    return res

def permutations(nums):
    res, path, used = [], [], [False] * len(nums)

    def dfs():
        if len(path) == len(nums):
            res.append(path[:])
            return
        for k, x in enumerate(nums):
            if used[k]:
                continue
            used[k] = True; path.append(x)   # choose
            dfs()                            # explore
            path.pop(); used[k] = False      # un-choose
    dfs()
    return res`}
        />
        <Callout kind="pitfall" title="Always copy the path when you record it">
          <code>res.append(path)</code> stores a reference to the one list that keeps changing, so every result ends up empty (or equal) by
          the time the search finishes. Append <code>path[:]</code> or <code>list(path)</code>. This is the single most common backtracking bug.
        </Callout>
        <QuickCheck
          question="You delete the line that un-chooses (path.pop()) from the permutations code. What happens?"
          options={[
            "Nothing, Python cleans up automatically",
            "The path keeps growing, so later branches start from a polluted state and the output is wrong",
            "It becomes faster and still correct",
            "A RecursionError is always raised",
          ]}
          answer={1}
          explanation="The path is shared mutable state. Without the undo, the second sibling begins with the first sibling's leftovers. Every choose needs a matching un-choose (or pass a new copy of the path at each call)."
        />
      </Section>

      <Section id="pruning" title="Pruning: abandon doomed branches early" eyebrow="Making it fast">
        <p>
          Plain enumeration visits every leaf. <b>Pruning</b> adds a feasibility test before (or right after) a choice: if the partial
          solution already breaks a constraint, the whole subtree below it is skipped. Pruning never changes the answer; it only avoids
          work that could not have produced one. Sorting the candidates lets a single failed check cut off every larger sibling too.
        </p>
        <CombinationSumFigure />
        <NQueensFigure />
        <Callout kind="intuition" title="Why N-Queens is the classic example">
          Brute force would try every way to put one queen in each row: n^n boards. But the instant two queens attack each other, none of
          the boards that extend that placement can be valid, so the search discards them all at once. For n = 8 the full search places
          only about two thousand queens in total instead of 16.7 million boards.
        </Callout>
        <CodeBlock
          lang="python"
          title="N-Queens with O(1) attack checks"
          code={`def solve_n_queens(n):
    cols, diag1, diag2 = set(), set(), set()   # attacked columns and both diagonals
    placed, out = [], []

    def dfs(r):
        if r == n:
            out.append(placed[:])
            return
        for c in range(n):
            if c in cols or (r - c) in diag1 or (r + c) in diag2:
                continue                        # prune: this square is attacked
            cols.add(c); diag1.add(r - c); diag2.add(r + c); placed.append(c)
            dfs(r + 1)
            cols.remove(c); diag1.remove(r - c); diag2.remove(r + c); placed.pop()

    dfs(0)
    return out`}
          highlightLines={[8, 9]}
        />
      </Section>

      <Section id="complexity" title="How expensive is it?" eyebrow="Complexity">
        <p>
          The cost is the size of the decision tree times the work per node. A tree that fans out by a factor of b for d levels has about{" "}
          <Tex>{String.raw`b^d`}</Tex> leaves, so backtracking is exponential or worse in general; pruning shrinks the constant, not the
          shape. Copying each result adds a factor for its length.
        </p>
        <CompareTable
          head={["Problem", "Leaves (results)", "Time", "Stack depth"]}
          rows={[
            ["Subsets of n items", <Tex key="a">{String.raw`2^n`}</Tex>, <Tex key="b">{String.raw`O(n\cdot 2^n)`}</Tex>, "O(n)"],
            ["Permutations of n items", <Tex key="c">{String.raw`n!`}</Tex>, <Tex key="d">{String.raw`O(n\cdot n!)`}</Tex>, "O(n)"],
            ["Combinations C(n, k)", <Tex key="e">{String.raw`\binom{n}{k}`}</Tex>, <Tex key="f">{String.raw`O(k\binom{n}{k})`}</Tex>, "O(k)"],
            ["N-Queens", "about n! upper bound, far fewer after pruning", "exponential", "O(n)"],
          ]}
          caption="Time includes copying each finished path of length up to n into the output."
        />
        <Formula
          tex={String.raw`\#\text{nodes in the permutation tree}=\sum_{k=0}^{n}\frac{n!}{(n-k)!}\;\approx\; e\cdot n!`}
          where={[
            [String.raw`n!/(n-k)!`, "number of ordered prefixes of length k, i.e. nodes at depth k"],
            [String.raw`e`, "Euler's number: the sum of 1/j! tends to e"],
          ]}
        />
        <QuickCheck
          question="You generate all permutations of 10 distinct items. Roughly how many leaves does the decision tree have?"
          options={["100", "1,024", "3,628,800", "10 billion"]}
          answer={2}
          explanation="10! = 3,628,800. Subsets of 10 items would be only 2^10 = 1,024. Factorial growth is why permutation search is feasible for n around 10 but hopeless for n = 20."
        />
      </Section>

      <Section id="limits" title="Recursion limits and going iterative" eyebrow="Practical">
        <p>
          Python caps recursion depth (see <code>sys.getrecursionlimit()</code>), and every frame costs memory. Depth is rarely a problem
          for backtracking (depth is the solution length, not the number of solutions), but it bites on deep linear recursion such as a
          linked list of a million nodes or a DFS on a long path graph. Two standard escapes: an explicit stack, or reshaping the recursion.
        </p>
        <CodeBlock
          lang="python"
          title="Recursive vs iterative (explicit stack)"
          code={`def total(xs, i=0):                # depth = len(xs): fails around 1000 items
    if i == len(xs): return 0
    return xs[i] + total(xs, i + 1)

def total_iter(xs):                # same result, O(1) extra stack
    acc = 0
    for x in xs: acc += x
    return acc

def dfs_iter(graph, start):        # DFS with a stack you manage yourself
    seen, stack = set(), [start]
    while stack:
        u = stack.pop()
        if u in seen: continue
        seen.add(u)
        stack.extend(graph[u])
    return seen`}
        />
        <Callout kind="tip" title="Overlapping subproblems? Memoize">
          If the same arguments show up again and again (for example Fibonacci or counting paths), cache results with{" "}
          <code>functools.lru_cache</code>. That turns exponential recursion into dynamic programming. Backtracking enumerates distinct
          solutions, so it usually cannot be memoized; DP counts or optimizes them.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Base case + progress", body: "Every recursive call must move toward a base case that returns directly. Otherwise the stack overflows." },
            { title: "Choose, explore, un-choose", body: "Mutate shared state, recurse, then restore it exactly. Record a copy of the path at the leaves." },
            { title: "Prune early", body: "Check constraints before descending; sort candidates so one failure cuts off all larger siblings." },
            { title: "Know the sizes", body: "Subsets 2^n, permutations n!, combinations C(n,k). Multiply by the cost of copying a result." },
            { title: "Stack depth is space", body: "Recursion uses O(depth) memory. Use an explicit stack or iteration when depth can reach thousands." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What are the two required parts of a recursive function?",
            a: "A base case that returns without recursing, and a recursive case that calls the function on a smaller input so it is guaranteed to reach the base case. Missing either one gives wrong answers or infinite recursion.",
          },
          {
            level: "Easy",
            q: "What is the time and space complexity of generating all subsets of an n-element array?",
            a: "There are 2^n subsets and each can be up to n long, so time is O(n * 2^n) including copying. Extra space for the recursion is O(n) (depth), plus the output itself which is O(n * 2^n).",
          },
          {
            level: "Medium",
            q: "Why do you append path[:] instead of path when recording a result?",
            a: "path is one list mutated throughout the search. Appending the reference stores the same object many times, so after backtracking finishes they all show the final (usually empty) state. Copying snapshots the path at that moment.",
          },
          {
            level: "Medium",
            q: "How would you avoid duplicate results when the input contains repeated values (Subsets II, Permutations II)?",
            a: "Sort the input first. At each level, skip a value equal to the previous sibling at that same level (for subsets: if i > start and nums[i] == nums[i-1]: continue; for permutations also require the earlier equal element to be used). This prunes identical subtrees instead of deduplicating afterwards.",
          },
          {
            level: "Hard",
            q: "How does pruning help N-Queens, and how do you test attacks in O(1)?",
            a: "Placing one queen per row already removes row clashes. Before descending you reject squares attacked by earlier queens, which discards every board extending that placement. Track used columns plus the two diagonals: r - c is constant along one diagonal and r + c along the other, so three hash sets (or boolean arrays) give constant-time checks.",
          },
          {
            level: "Hard",
            q: "When is backtracking the wrong tool, and what do you use instead?",
            a: "When you only need a count or an optimum and subproblems repeat, enumerating every path is wasteful: use memoization or bottom-up dynamic programming (for example knapsack, edit distance, counting paths). Backtracking fits when you must list the actual solutions or the constraints are too irregular for a DP state.",
          },
        ]}
      />
    </>
  );
}
