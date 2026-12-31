import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { CallStackFigure, CombinationSumFigure, DecisionTreeFigure, NQueensFigure } from "./widgets/recursion-backtracking";

/** The seating tree: A = Asha, B = Ben, C = Chitra. Red = stop here, green = a row that works. */
function ChairTreePicture() {
  // [x, y, x of parent, y of parent, letter, 0 = plain, 1 = stop, 2 = works]
  const nodes: [number, number, number, number, string, number][] = [
    [45, 58, 125, 16, "A", 0],
    [125, 58, 125, 16, "B", 0],
    [205, 58, 125, 16, "C", 0],
    [25, 108, 45, 58, "B", 1],
    [65, 108, 45, 58, "C", 2],
    [105, 108, 125, 58, "A", 1],
    [145, 108, 125, 58, "C", 2],
    [185, 108, 205, 58, "A", 0],
    [225, 108, 205, 58, "B", 0],
    [65, 156, 65, 108, "B", 2],
    [145, 156, 145, 108, "A", 2],
    [185, 156, 185, 108, "B", 1],
    [225, 156, 225, 108, "A", 1],
  ];
  const stroke = ["#71717a", "#dc2626", "#16a34a"];
  const fill = ["#ffffff", "#fee2e2", "#dcfce7"];
  return (
    <svg
      viewBox="0 0 260 198"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A tree of seating choices. The branches that put Asha next to Ben are crossed out. Two rows work: A C B and B C A."
    >
      {nodes.map(([x, y, px, py, , kind]) => (
        <line key={`l${x}-${y}`} x1={px} y1={py} x2={x} y2={y} stroke={stroke[kind]} strokeWidth={kind === 2 ? 2.5 : 1.5} />
      ))}
      <circle cx={125} cy={16} r={5} fill="#18181b" />
      {nodes.map(([x, y, , , letter, kind]) => (
        <g key={`n${x}-${y}`}>
          <circle cx={x} cy={y} r={11} fill={fill[kind]} stroke={stroke[kind]} strokeWidth={1.5} />
          <text x={x} y={y + 4} fontSize={12} textAnchor="middle" fill="#18181b">
            {letter}
          </text>
          {kind === 1 && <line x1={x - 10} y1={y + 10} x2={x + 10} y2={y - 10} stroke="#dc2626" strokeWidth={2} />}
        </g>
      ))}
      <text x={65} y={188} fontSize={11} textAnchor="middle" fill="#15803d">
        A C B ✓
      </text>
      <text x={145} y={188} fontSize={11} textAnchor="middle" fill="#15803d">
        B C A ✓
      </text>
      <text x={258} y={188} fontSize={10} textAnchor="end" fill="#b91c1c">
        red = stop
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You get a box. Inside are some sweets and a smaller box. That box holds more sweets and an even smaller box. How many sweets are there
          in all? You can ask every box the same question.
        </p>
        <p>
          Now seat three friends in a row, where two of them must not sit together. You try a seat. If it breaks the rule, you stand that friend
          up and try another. These two habits are <strong>recursion</strong> and <strong>backtracking</strong>.
        </p>
      </Lead>

      <BigIdea
        hook="Ask a smaller copy of the same question. When you have choices: try one, explore it, undo it, try the next."
        because="A smaller question is easier, and the smallest one answers itself. Undoing gives every choice the same clean start. A choice that already breaks a rule cannot be repaired later, so you stop there."
      >
        <ChairTreePicture />
      </BigIdea>

      <Section id="by-hand" title="Three boxes, then three chairs" eyebrow="Start here">
        <p>
          <strong>Part 1: boxes.</strong> A box holds 3 sweets and a smaller box. That one holds 2 sweets and a smaller box. The last holds 5
          sweets and no box. Ask each box for “my sweets plus whatever is in the smaller box”.
        </p>
        <CompareTable
          head={["Step", "Who", "Answer"]}
          rows={[
            ["1", "Big box asks", "3 + ? (waits)"],
            ["2", "Middle asks", "2 + ? (waits)"],
            ["3", "Last box", "5"],
            ["4", "Middle box", "2 + 5 = 7"],
            ["5", "Big box", "3 + 7 = 10"],
          ]}
        />
        <p>
          The big box cannot answer until the small one does. In Python, write a box as a list: <code>[sweets, smaller box]</code>.{" "}
          <code>box[0]</code> is the first item and <code>box[1]</code> is the second. <code>len(box)</code> counts the items. This code asks each
          box the same question.
        </p>
        <CodeBlock
          lang="python"
          title="Count the sweets"
          code={`def count(box):
    if len(box) == 1:                # the last box: only sweets
        return box[0]
    return box[0] + count(box[1])    # ask the smaller box

print(count([3, [2, [5]]]))`}
          output={`10`}
        />
        <p>
          <strong>In words:</strong> <code>count</code> calls itself on <code>[2, [5]]</code>, then on <code>[5]</code>. The last one returns 5.
          Then come 2 + 5 = 7 and 3 + 7 = 10.
        </p>

        <p>
          <strong>Part 2: chairs.</strong> Asha, Ben and Chitra sit on three chairs in a row. Asha and Ben must not sit side by side. There are 6
          possible rows.
        </p>
        <QuickCheck
          kind="predict"
          question="Only one pair is not allowed to touch. How many of the 6 rows work?"
          options={["5", "4", "2", "3"]}
          answer={2}
          explanation="Only 2. With three chairs, Asha and Ben are apart only when Chitra sits between them. Count them below."
        />
        <p>Fill the chairs from the left. Stop as soon as a row breaks the rule.</p>
        <CompareTable
          head={["First chair", "What you try next", "Rows that work"]}
          rows={[
            ["Asha", "Ben: not allowed. Stop, take Ben back. Chitra: allowed, then Ben.", "A C B"],
            ["Ben", "Asha: not allowed. Stop. Chitra: allowed, then Asha.", "B C A"],
            ["Chitra", "Asha, then Ben: no. Ben, then Asha: no.", "none"],
          ]}
          caption="A = Asha, B = Ben, C = Chitra."
        />
        <p>
          The code below does the same. It skips names already seated with{" "}
          <code>continue</code> (go to the next name). <code>row[-1]</code> is the last person seated.
        </p>
        <CodeBlock
          lang="python"
          title="Seat three friends"
          code={`friends = ["Asha", "Ben", "Chitra"]

def seat(row):
    if len(row) == 3:                       # all chairs full
        print(" ".join(row))                # names with spaces between
        return
    for name in friends:
        if name in row:
            continue                        # already sitting
        if row and {row[-1], name} == {"Asha", "Ben"}:
            continue                        # they would touch
        row.append(name)                    # sit down
        seat(row)       
        row.pop()                           # stand up again

seat([])`}
          output={`Asha Chitra Ben
Ben Chitra Asha`}
        />
        <p>
          <strong>In words:</strong> Asha sits, Ben is skipped, Chitra and Ben follow. <code>pop()</code> frees a chair. <code>{"{a, b}"}</code> is
          a set (order does not matter), so it catches “Ben, Asha” too.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Asking a smaller box the same question", "recursion"],
            ["The last box, which answers at once", "base case"],
            ["Boxes waiting for an answer", "call stack"],
            ["Sit down, try, stand up again", "backtracking: choose, explore, un-choose"],
            ["Stopping early at “Asha, Ben”", "pruning"],
          ]}
        />
      </Section>

      <Section id="call-stack" title="Recursion and the call stack" eyebrow="Basics">
        <p>Each box that waits is one open call. A function that calls itself needs two things:</p>
        <ul>
          <li>
            A <strong>base case</strong>: the smallest input, answered directly.
          </li>
          <li>
            A <strong>recursive case</strong>: it calls itself on an input closer to the base case.
          </li>
        </ul>
        <p>
          Each call gets its own note card, holding its inputs and variables. The card is called a <strong>frame</strong>. Cards pile up like
          plates. This pile is the <strong>call stack</strong>. Answers come back from the top card down.
        </p>
        <p>
          A new example: <strong>factorial</strong>. factorial(4) means 4 × 3 × 2 × 1. It is also 4 × factorial(3).
        </p>
        <QuickCheck
          kind="predict"
          question="factorial(5) is called with the correct base case factorial(1) = 1. How many frames are on the stack at the deepest moment?"
          options={["4", "5", "6", "120"]}
          answer={1}
          explanation="The calls are factorial(5), (4), (3), (2), (1). None has returned before factorial(1) is reached. So 5 frames wait together. The stack depth equals n, so the extra memory is O(n): it grows in step with n. The figure below shows it."
        />
        <p>Press play and watch the pile. Then switch on “Remove base case”.</p>
        <CallStackFigure />
        <Trap
          title="“I wrote a base case, so it must stop”"
          wrong={
            <p>
              <code>if n == 0: return</code>, then call <code>f(n - 2)</code>. With f(5) you get 5, 3, 1, −1, … and 0 is never hit.
            </p>
          }
          right={
            <p>
              <code>if n &lt;= 0: return</code>. Now f(5) stops at −1.
            </p>
          }
          why="Every call must move to the base case and land in it. With no base case, or no progress, the stack only grows. Python then raises RecursionError (by default at about 1000 frames). Some languages, such as C, may crash with a stack overflow."
        />
      </Section>

      <Section id="template" title="The backtracking template" eyebrow="Core idea">
        <p>
          Draw every choice as a branch, as in the picture at the top. This drawing is a <strong>decision tree</strong>. A dot is a half-built
          answer, called the <strong>path</strong>. A line is one choice. A <strong>leaf</strong> (a dot with nothing below) is a finished try.
        </p>
        <p>
          You follow one branch to its end before you start the next. That is <strong>depth first</strong>. The loop is always{" "}
          <strong>choose, explore, un-choose</strong>. All branches share one list, so un-choose puts it back as it was.
        </p>
        <p>
          Play the figure. Watch the path grow and shrink. It builds <strong>subsets</strong> (any group of the items, even none) and{" "}
          <strong>permutations</strong> (every order of the items).
        </p>
        <DecisionTreeFigure />
        <p>
          This code builds both. The slice <code>path[:]</code> takes the whole list, so it is a copy.
        </p>
        <CodeBlock
          lang="python"
          title="Backtracking template"
          code={`def subsets(nums):
    res, path = [], []

    def dfs(i):
        if i == len(nums):             # base case: every item decided
            res.append(path[:])        # save a COPY of the path
            return
        path.append(nums[i])           # choose: take nums[i]
        dfs(i + 1)                     # explore
        path.pop()                     # un-choose
        dfs(i + 1)                     # now explore without it

    dfs(0)
    return res

def permutations(nums):
    res, path = [], []
    used = [False] * len(nums)

    def dfs():
        if len(path) == len(nums):
            res.append(path[:])
            return
        for k, x in enumerate(nums):   # k = position, x = item
            if used[k]:
                continue
            used[k] = True             # choose
            path.append(x)
            dfs()                      # explore
            path.pop()                 # un-choose
            used[k] = False

    dfs()
    return res

print(subsets([1, 2, 3]))
print(permutations([1, 2, 3]))`}
          output={`[[1, 2, 3], [1, 2], [1, 3], [1], [2, 3], [2], [3], []]
[[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]`}
        />
        <p>
          <strong>In words:</strong> <code>subsets</code> saves <code>[1, 2, 3]</code>, drops 3, and saves <code>[1, 2]</code>.{" "}
          <code>dfs</code> means depth first search.
        </p>
        <Trap
          title="“res.append(path) saves my answer”"
          wrong={
            <p>
              <code>res.append(path)</code> in <code>subsets([1, 2])</code> prints <code>[[], [], [], []]</code>.
            </p>
          }
          right={
            <p>
              <code>res.append(path[:])</code> or <code>list(path)</code> prints <code>[[1, 2], [1], [2], []]</code>.
            </p>
          }
          why="The first way stores the same list again and again, not a photo of it. That list keeps changing and ends empty. This is the most common backtracking bug."
        />
        <QuickCheck
          question="You delete the line that un-chooses (path.pop()) from the permutations code. What happens?"
          options={[
            "Nothing, Python cleans up automatically",
            "The path keeps growing, so later branches start from a dirty state and the output is wrong",
            "It becomes faster and still correct",
            "A RecursionError is always raised",
          ]}
          answer={1}
          explanation="All branches share one path. Without the undo, the second branch starts with the first branch's leftovers. Every choose needs its own un-choose. The other way is to pass a new copy to each call."
        />
      </Section>

      <Section id="pruning" title="Pruning: drop hopeless branches early" eyebrow="Making it fast">
        <p>
          Trying every full row means visiting every leaf. With the chairs, you stopped at “Asha, Ben” instead. Testing the rule early and
          skipping everything below is <strong>pruning</strong>.
        </p>
        <p>
          A safe prune never changes the answer. It only skips work that could not give one. If the choices are sorted, one failed check can drop
          all the bigger ones too.
        </p>
        <p>
          Here is a puzzle: add up to a target using 2, 3 and 5, as often as you like. Switch pruning off and on. Compare the number of calls.
        </p>
        <CombinationSumFigure />
        <p>
          The next puzzle is <strong>N-Queens</strong>. Put n chess queens on an n × n board so that no two attack each other. A queen attacks
          along its row, its column and both diagonals.
        </p>
        <NQueensFigure />
        <Callout kind="intuition" title="Why N-Queens is the classic example">
          <p>
            The blind way puts one queen in each row in every possible manner. That is n to the power n boards. But once two queens attack each
            other, no board that keeps them can work. For n = 8, a search for all answers places 2,056 queens. The blind way has about 16.7
            million boards.
          </p>
        </Callout>
        <p>
          The code keeps three sets of taken lines. A <strong>set</strong> answers “is it in here?” in <strong>O(1)</strong>: the same small work,
          however big it is. On one diagonal, row − column stays the same. On the other, row + column does.
        </p>
        <CodeBlock
          lang="python"
          title="N-Queens with O(1) attack checks"
          code={`def solve_n_queens(n):
    cols, diag1, diag2 = set(), set(), set()
    placed, out = [], []
    tried = 0                                  # queens placed so far

    def dfs(r):
        nonlocal tried                         # change the outer counter
        if r == n:
            out.append(placed[:])
            return
        for c in range(n):
            if c in cols or (r - c) in diag1 or (r + c) in diag2:
                continue                       # prune: square is attacked
            cols.add(c); diag1.add(r - c); diag2.add(r + c); placed.append(c)
            tried += 1
            dfs(r + 1)
            cols.remove(c); diag1.remove(r - c); diag2.remove(r + c); placed.pop()

    dfs(0)
    return out, tried

print(solve_n_queens(4)[0])
answers, tried = solve_n_queens(8)
print(len(answers), tried)`}
          output={`[[1, 3, 0, 2], [2, 0, 3, 1]]
92 2056`}
          highlightLines={[12, 13]}
        />
        <p>
          <strong>In words:</strong> <code>[1, 3, 0, 2]</code> means row 0 uses column 1, row 1 uses column 3, and so on. A <code>;</code> puts
          two steps on one line. The 8 × 8 board has 92 answers.
        </p>
      </Section>

      <Section id="complexity" title="How expensive is it?" eyebrow="Complexity">
        <p>
          The work is about the number of dots in the tree, times the work at each dot. Say every dot has b branches and the tree is d levels
          deep. Then it has <Tex>{String.raw`b^d`}</Tex> leaves. That is b multiplied by itself d times.
        </p>
        <p>
          Such growth is called <strong>exponential</strong>, and orders (n!) grow even faster. Pruning can save a lot, but the worst case usually
          stays this steep. Saving each answer also costs its length.
        </p>
        <p>
          Below, <strong>n!</strong> means n × (n − 1) × … × 1. <strong>C(n, k)</strong> is the number of ways to pick k items from n, where order
          does not matter. <strong>O(…)</strong> says how the work grows.
        </p>
        <CompareTable
          head={["Problem", "Leaves (results)", "Time", "Stack depth"]}
          rows={[
            ["Subsets of n items", <Tex key="a">{String.raw`2^n`}</Tex>, <Tex key="b">{String.raw`O(n\cdot 2^n)`}</Tex>, "O(n)"],
            ["Permutations of n items", <Tex key="c">{String.raw`n!`}</Tex>, <Tex key="d">{String.raw`O(n\cdot n!)`}</Tex>, "O(n)"],
            ["Combinations C(n, k)", <Tex key="e">{String.raw`\binom{n}{k}`}</Tex>, <Tex key="f">{String.raw`O(k\binom{n}{k})`}</Tex>, "O(k)"],
            ["N-Queens", "at most n!, far fewer after pruning", "exponential or worse", "O(n)"],
          ]}
          caption="Time includes copying each finished answer (up to n items) into the output."
        />
        <QuickCheck
          question="You generate all permutations of 10 distinct items. Roughly how many leaves does the decision tree have?"
          options={["100", "1,024", "3,628,800", "10 billion"]}
          answer={2}
          explanation="10! = 3,628,800. Subsets of 10 items would be only 2^10 = 1,024. So trying all orders works for n around 10, and is hopeless for n = 20."
        />
        <Callout kind="note" title="Going deeper: counting every dot">
          <p>This counts all the dots in the permutation tree, not only the leaves.</p>
          <Formula
            tex={String.raw`\#\text{nodes in the permutation tree}=\sum_{k=0}^{n}\frac{n!}{(n-k)!}\;\approx\; e\cdot n!`}
            phoneTex={String.raw`\text{nodes}=\sum_{k=0}^{n}\frac{n!}{(n-k)!}\approx e\cdot n!`}
            where={[
              [String.raw`\textstyle\sum_{k=0}^{n}`, "add up for k = 0, 1, …, n"],
              [String.raw`n!/(n-k)!`, "how many dots are k levels down"],
              [String.raw`e`, "a fixed number, about 2.718 (it is the sum of 1/j! over all j)"],
            ]}
          >
            <strong>In words:</strong> add the dots level by level. For three friends with no pruning: 1 + 3 + 6 + 6 = 16, close to 2.718 × 6 ≈ 16.3.
            Our pruned search made only 10 calls.
          </Formula>
        </Callout>
      </Section>

      <Section id="limits" title="Recursion limits and going iterative" eyebrow="Practical">
        <p>
          Python limits how deep calls can go (see <code>sys.getrecursionlimit()</code>), and every frame costs memory. In backtracking the depth
          is the length of one answer, not the number of answers. So it is rarely a problem.
        </p>
        <p>
          It does hurt on a long single chain, such as a million boxes. Then use a loop (<strong>iteration</strong>), a stack you keep yourself, or
          reshape the recursion so it is less deep.
        </p>
        <p>
          This code adds a list both ways. It also walks a <strong>graph</strong> (places joined by roads) with its own stack. Here a{" "}
          <strong>dict</strong> lists each place&apos;s neighbours.
        </p>
        <CodeBlock
          lang="python"
          title="Recursive vs loop with its own stack"
          code={`def total(xs, i=0):                # depth grows with len(xs)
    if i == len(xs):
        return 0
    return xs[i] + total(xs, i + 1)

def total_iter(xs):        
    acc = 0
    for x in xs:
        acc += x
    return acc

def dfs_iter(graph, start):
    seen, stack = set(), [start]
    while stack:
        u = stack.pop()
        if u in seen:
            continue
        seen.add(u)
        stack.extend(graph[u])
    return seen

print(total([3, 2, 5]), total_iter([3, 2, 5]))
print(total_iter([1] * 2000))
try:
    total([1] * 2000)
except RecursionError:
    print("RecursionError")

graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}
print(sorted(dfs_iter(graph, "A")))`}
          output={`10 10
2000
RecursionError
['A', 'B', 'C', 'D']`}
        />
        <p>
          <strong>In words:</strong> both give 10. For 2000 items only the loop works. The walk from A finds all four places.
        </p>
        <Callout kind="tip" title="Same question again and again? Write the answer down">
          <p>
            Some recursions repeat the same inputs, such as Fibonacci (each number is the sum of the two before) or counting paths.{" "}
            <code>functools.lru_cache</code> remembers past answers. This is called <strong>memoization</strong>, and it can turn exponential work
            into <strong>dynamic programming</strong> (solve each small case once). Backtracking lists different answers, so this usually does not
            help it.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What two things must a recursive function have?", back: "A base case that answers directly, and a recursive case that moves closer to it." },
            { front: "The three beats of backtracking?", back: "Choose, explore, un-choose." },
            { front: "How many subsets and permutations do n different items have?", back: "Subsets: 2ⁿ. Permutations: n! = n × (n − 1) × … × 1." },
            { front: "Why un-choose after exploring?", back: "All branches share one path. The undo gives the next branch a clean start." },
            { front: "Why is pruning safe?", back: "It skips a branch only when nothing below can work. The answers stay the same." },
            { front: "Does res.append(path) save the answer?", back: "No. It saves the same list, which keeps changing. Save a copy: path[:]." },
            { front: "Is having a base case enough to stop?", back: "No. The calls must reach it. f(n − 2) from 5 jumps over n == 0." },
            { front: "Asha, Ben, Chitra; Asha and Ben apart. Which rows work?", back: "2 of the 6: A C B and B C A. Chitra sits in the middle." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/stacks-queues", title: "Stacks and queues", why: "The call stack is a stack: last in, first out." },
            { href: "/dsa/trees-bst", title: "Trees", why: "Each branch of a tree is a smaller tree, so recursion fits it." },
            { href: "/dsa/graphs-bfs-dfs", title: "Graphs", why: "Depth first search is the same try, go deeper, come back." },
            { href: "/dsa/dynamic-programming", title: "Dynamic programming", why: "Recursion that writes down answers it has already found." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Base case + progress", body: "Every call must move toward a base case that answers directly. Otherwise the stack overflows." },
            { title: "Choose, explore, un-choose", body: "Change the shared state, recurse, then put it back exactly. Save a copy of the path." },
            { title: "Prune early", body: "Check the rules before going down. With sorted choices, one failure can drop all bigger ones." },
            { title: "Know the sizes", body: "Subsets 2^n, permutations n!, combinations C(n, k). Multiply by the cost of copying a result." },
            { title: "Depth costs memory", body: "Recursion uses O(depth) memory. Use a loop or your own stack when depth can reach thousands." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What are the two required parts of a recursive function?",
            a: (
              <p>
                <strong>In short:</strong> a way to stop, and a step toward it. The base case returns without calling again. The recursive case
                calls the function on a smaller input, so it must reach the base case. Miss either one and you get wrong answers or endless
                recursion.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What is the time and space complexity of generating all subsets of an n-element array?",
            a: (
              <p>
                <strong>In short:</strong> the work doubles with every extra item. There are 2^n subsets, each up to n long, so time is O(n * 2^n)
                with copying. The recursion needs O(n) extra space (its depth). The output itself takes O(n * 2^n).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why do you append path[:] instead of path when recording a result?",
            a: (
              <p>
                <strong>In short:</strong> you need a photo of the list, not the list itself. <code>path</code> is one list that changes all through
                the search. Appending it stores the same object many times. At the end they all show its final state, usually empty.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you avoid duplicate results when the input contains repeated values (Subsets II, Permutations II)?",
            a: (
              <p>
                <strong>In short:</strong> do not start the same branch twice from one dot. Sort the input, so equal values are neighbours. For
                subsets, loop over the next item to take, starting at index <code>start</code>, and use{" "}
                <code>if i &gt; start and nums[i] == nums[i-1]: continue</code>. For permutations, also skip <code>nums[i]</code> when it equals{" "}
                <code>nums[i-1]</code> and <code>nums[i-1]</code> is not used. This cuts the copies early instead of removing them later.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "How does pruning help N-Queens, and how do you test attacks in O(1)?",
            a: (
              <p>
                <strong>In short:</strong> one bad queen rules out every board built on it. One queen per row removes row clashes. Before going down,
                reject attacked squares. Keep three sets (or lists of True/False): used columns, <code>r - c</code> and <code>r + c</code>. The last
                two name the diagonals, so each check takes constant time.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "When is backtracking the wrong tool, and what do you use instead?",
            a: (
              <p>
                <strong>In short:</strong> when you need only a count or a best value, and the same small problems repeat. Listing every path wastes
                work. Use memoization or bottom-up dynamic programming (knapsack, edit distance, counting paths). Backtracking fits when you must
                list the actual answers, or the rules are too messy to describe as a small DP state.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
