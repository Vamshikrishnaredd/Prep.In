import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BalancedVsDegenerate, BstPlayground, LcaExplorer, TraversalExplorer, ValidateBst } from "./widgets/trees-bst";

export default function TreesBst() {
  return (
    <>
      <Lead>
        <p>
          Tree questions are the interviewer’s favourite test of recursive thinking: almost every one is “do something at this node, combine what the
          two subtrees return”. Binary search trees add an ordering rule that makes search, insert and delete cost one root-to-leaf path. After this
          page you will be able to run all four traversals in your head (recursively and with an explicit stack or queue), operate on a BST, explain
          why its height is everything, and solve validate-BST and lowest-common-ancestor without falling into their traps.
        </p>
      </Lead>

      <Section id="anatomy" title="Vocabulary in one picture" eyebrow="Basics">
        <p>
          A <strong>binary tree</strong> is a node with up to two children, each the root of a smaller binary tree. The <strong>depth</strong> of a node
          is its number of edges from the root; the <strong>height</strong> of a tree is the largest depth (a single node has height 0). A{" "}
          <strong>leaf</strong> has no children. Shapes you will hear named:
        </p>
        <ul>
          <li>
            <strong>Full</strong>: every node has 0 or 2 children. <strong>Complete</strong>: every level is full except possibly the last, which fills
            left to right (heaps live here). <strong>Perfect</strong>: all leaves at the same depth.
          </li>
          <li>
            <strong>Balanced</strong> (height-balanced): for every node the subtree heights differ by at most 1, which forces{" "}
            <Tex>{String.raw`h = O(\log n)`}</Tex>.
          </li>
        </ul>
        <Formula
          label="Nodes vs height"
          tex={String.raw`n \le 2^{h+1}-1 \quad\Longleftrightarrow\quad h \ \ge\ \lceil \log_2(n+1)\rceil - 1`}
        >
          Level <Tex>d</Tex> holds at most <Tex>{String.raw`2^d`}</Tex> nodes, so a tree of height <Tex>h</Tex> holds at most{" "}
          <Tex>{String.raw`1 + 2 + \dots + 2^h`}</Tex>. A million nodes fit in height 19; a degenerate chain of a million nodes has height 999,999.
        </Formula>
        <CodeBlock
          title="The node class every tree question assumes"
          code={`class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right`}
        />
      </Section>

      <Section id="traversals" title="Four ways to walk a tree" eyebrow="Core">
        <p>
          Depth-first traversals recurse; the only difference is where the visit happens relative to the two recursive calls. Breadth-first (level
          order) cannot be written as plain recursion: it needs a queue so that nodes come out in the order they were discovered.
        </p>
        <TraversalExplorer />
        <CompareTable
          head={["Traversal", "Order", "Typical use"]}
          rows={[
            ["Pre-order", "node, left, right", "Copy or serialize a tree; print a directory listing; prefix expressions"],
            ["In-order", "left, node, right", "BST → sorted order; k-th smallest; validate a BST"],
            ["Post-order", "left, right, node", "Anything that needs the children’s answers first: height, subtree sums, deleting a tree"],
            ["Level order", "level by level", "Shortest number of edges from the root, right-side view, per-level averages, zigzag"],
          ]}
        />
        <p>
          All four are <Tex>{String.raw`O(n)`}</Tex> time. Extra space is <Tex>{String.raw`O(h)`}</Tex> for the call stack of the DFS versions
          (beware: Python’s default recursion limit is 1,000, and a degenerate tree reaches it) and <Tex>{String.raw`O(w)`}</Tex> for the queue, where{" "}
          <Tex>w</Tex> is the widest level, up to about <Tex>n/2</Tex>. Interviewers often ask for the iterative in-order, which simulates exactly the
          orange call stack above:
        </p>
        <CodeBlock
          title="In-order without recursion"
          code={`def inorder_iterative(root):
    out, stack, node = [], [], root
    while stack or node:
        while node:                  # dive left, remembering the path
            stack.append(node)
            node = node.left
        node = stack.pop()           # leftmost unvisited node
        out.append(node.val)
        node = node.right            # then its right subtree
    return out`}
        />
        <QuickCheck
          question="To process a node you first need the sizes of both of its subtrees. Which traversal fits?"
          options={["Pre-order", "In-order", "Post-order", "Level order"]}
          answer={2}
          explanation={
            <>
              Post-order handles both children before the node, so their results are ready when you reach it:{" "}
              <code>size(node) = size(left) + size(right) + 1</code>. Height, diameter, subtree sums and “is balanced” all follow this pattern.
            </>
          }
        />
      </Section>

      <Section id="bst" title="Binary search trees: one comparison, one subtree gone" eyebrow="Core">
        <p>
          A <strong>BST</strong> stores keys so that for every node, all keys in its left subtree are smaller and all keys in its right subtree are
          larger. Search compares at the root and discards half the remaining tree (if it is balanced). Insert is a failed search that attaches the
          new key where the search fell off. In-order traversal of a BST yields the keys sorted.
        </p>
        <BstPlayground />
        <CodeBlock
          title="Search, insert and delete (each O(h))"
          code={`def search(node, key):
    while node and node.val != key:
        node = node.left if key < node.val else node.right
    return node

def insert(node, key):
    if node is None:
        return TreeNode(key)
    if key < node.val:
        node.left = insert(node.left, key)
    elif key > node.val:
        node.right = insert(node.right, key)
    return node                       # duplicates ignored

def delete(node, key):
    if node is None:
        return None
    if key < node.val:
        node.left = delete(node.left, key)
    elif key > node.val:
        node.right = delete(node.right, key)
    else:
        if node.left is None:         # 0 or 1 child: splice it out
            return node.right
        if node.right is None:
            return node.left
        succ = node.right             # 2 children: in-order successor
        while succ.left:
            succ = succ.left
        node.val = succ.val
        node.right = delete(node.right, succ.val)
    return node`}
          highlightLines={[25, 26, 27, 28, 29]}
        />
        <Callout kind="intuition">
          <p>
            Why the successor? It is the smallest key larger than the deleted one, so dropping it into the hole keeps everything on the left smaller
            and everything on the right larger. It can never have a left child (otherwise that child would be smaller), so removing it is the easy
            case. The in-order predecessor (max of the left subtree) works equally well.
          </p>
        </Callout>
      </Section>

      <Section id="balance" title="Height is the whole story" eyebrow="Core">
        <p>
          Every BST operation costs <Tex>{String.raw`O(h)`}</Tex>, and <Tex>h</Tex> depends only on the order the keys arrived in. Same keys, very
          different trees:
        </p>
        <BalancedVsDegenerate />
        <QuickCheck
          question="You insert 1, 2, 3, 4, 5, 6, 7 (in that order) into an empty BST. What is its height, and how many comparisons does searching for 7 take?"
          options={["Height 2, 3 comparisons", "Height 3, 4 comparisons", "Height 6, 7 comparisons", "Height 7, 7 comparisons"]}
          answer={2}
          explanation={
            <>
              Each key is larger than everything before it, so it becomes the right child of the previous key: a chain of 7 nodes has 6 edges, and 7 is
              at the bottom, reached after comparing with all 7 keys. Inserting 4, 2, 6, 1, 3, 5, 7 instead gives height 2 and at most 3 comparisons.
            </>
          }
        />
        <p>
          Real libraries never leave height to chance. <strong>Self-balancing</strong> BSTs restore balance with <em>rotations</em> after each insert or
          delete:
        </p>
        <CompareTable
          head={["Structure", "Balance rule", "Height bound", "Where you meet it"]}
          rows={[
            ["Plain BST", "None", "n − 1 (worst)", "Interview code, random keys only"],
            ["AVL tree", "Child heights differ by ≤ 1 everywhere", "≈ 1.44 log₂ n", "Read-heavy in-memory indexes"],
            ["Red-black tree", "No red-red edge; equal black height on every path", "≤ 2 log₂(n + 1)", "Java TreeMap, C++ std::map, Linux scheduler"],
            ["B-tree / B+ tree", "Nodes hold many keys; all leaves at one depth", "log_B n (B ≈ 100s)", "Databases and file systems"],
          ]}
        />
        <Callout kind="tip">
          <p>
            Python has no built-in balanced BST. If you need ordered keys with fast insert, say so and reach for <code>sortedcontainers.SortedList</code>{" "}
            (<Tex>{String.raw`O(\log n)`}</Tex> amortized), <code>bisect</code> on a plain list (<Tex>{String.raw`O(\log n)`}</Tex> search but{" "}
            <Tex>{String.raw`O(n)`}</Tex> insert), or a heap if you only need the minimum.
          </p>
        </Callout>
      </Section>

      <Section id="validate-lca" title="Two classic traps: validate and LCA" eyebrow="Advanced">
        <SubHeading>Validate a BST</SubHeading>
        <p>
          The bug interviewers are waiting for: checking only <code>node.left.val &lt; node.val &lt; node.right.val</code>. A node deep in the left
          subtree must also be smaller than every ancestor it went left from. Pass the allowed interval down instead (or check that the in-order
          sequence strictly increases).
        </p>
        <ValidateBst />
        <SubHeading>Lowest common ancestor</SubHeading>
        <p>
          The LCA of two nodes is the deepest node that has both as descendants (a node counts as its own descendant). In a BST the ordering tells
          you which way both keys go, so you walk a single path:
        </p>
        <LcaExplorer />
        <p>
          In a general binary tree there is no ordering to steer by, so search both subtrees and let the answers bubble up. The first node that
          receives a hit from both sides is the LCA:
        </p>
        <CodeBlock
          title="LCA in any binary tree: O(n) time, O(h) stack"
          code={`def lca(root, p, q):
    if root is None or root is p or root is q:
        return root
    left = lca(root.left, p, q)
    right = lca(root.right, p, q)
    if left and right:
        return root          # p and q were found on different sides
    return left or right     # both on one side (or neither)`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Traversals", body: "Pre: node-left-right. In: left-node-right (sorted for a BST). Post: children first. Level: queue. All O(n)." },
            { title: "Space", body: "DFS uses O(h) stack (Python recursion limit 1,000); BFS uses O(width) queue." },
            { title: "BST operations", body: "Search, insert, delete all walk one path: O(h). Delete with two children copies the in-order successor." },
            { title: "Height", body: "Between ⌈log₂(n+1)⌉ − 1 and n − 1. Sorted inserts give the chain; AVL/red-black guarantee O(log n)." },
            { title: "Validate", body: "Carry (lo, hi) bounds down, or check in-order is strictly increasing. Parent-child checks are wrong." },
            { title: "Tree recursion recipe", body: "Base case for None; ask the children; combine at the node. Use nonlocal for a global best (diameter, max path)." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Return the maximum depth of a binary tree.",
            a: (
              <>
                <p>
                  Post-order: the depth of a node is one more than the deeper child. <Tex>{String.raw`O(n)`}</Tex> time, <Tex>{String.raw`O(h)`}</Tex> stack.
                  For a very deep tree, a BFS that counts levels avoids recursion limits.
                </p>
                <CodeBlock
                  code={`def max_depth(root):
    if root is None:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))`}
                />
              </>
            ),
          },
          {
            level: "Easy",
            q: "Invert (mirror) a binary tree.",
            a: (
              <>
                <p>Swap the children at every node; any traversal order works. O(n) time.</p>
                <CodeBlock
                  code={`def invert(root):
    if root:
        root.left, root.right = invert(root.right), invert(root.left)
    return root`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Return the level-order traversal as a list of levels.",
            a: (
              <>
                <p>
                  BFS, but snapshot <code>len(q)</code> at the start of each round: exactly those nodes form the current level. O(n) time, O(width) space.
                </p>
                <CodeBlock
                  code={`from collections import deque

def levels(root):
    if not root:
        return []
    out, q = [], deque([root])
    while q:
        level = []
        for _ in range(len(q)):        # exactly this level's nodes
            node = q.popleft()
            level.append(node.val)
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        out.append(level)
    return out`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Find the k-th smallest key in a BST.",
            a: (
              <>
                <p>
                  In-order visits keys in sorted order, so stop at the k-th visit. The iterative version stops early: <Tex>{String.raw`O(h + k)`}</Tex> time,{" "}
                  <Tex>{String.raw`O(h)`}</Tex> space. If asked repeatedly on a changing tree, store subtree sizes in each node for{" "}
                  <Tex>{String.raw`O(h)`}</Tex> queries.
                </p>
                <CodeBlock
                  code={`def kth_smallest(root, k):
    stack, node = [], root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        k -= 1
        if k == 0:
            return node.val
        node = node.right`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Build a height-balanced BST from a sorted array.",
            a: (
              <>
                <p>Make the middle element the root and recurse on each half: exactly the “medians first” order from the figure. O(n) time.</p>
                <CodeBlock
                  code={`def sorted_to_bst(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo > hi:
        return None
    mid = (lo + hi) // 2
    node = TreeNode(a[mid])
    node.left = sorted_to_bst(a, lo, mid - 1)
    node.right = sorted_to_bst(a, mid + 1, hi)
    return node`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Return the diameter of a binary tree (the longest path between any two nodes, in edges).",
            a: (
              <>
                <p>
                  The longest path bends at some node, where it uses the deepest path into each child. One post-order pass computes each node’s height and
                  updates a global best with <code>left + right</code>. O(n) time. The naive “diameter of children vs through root” recursion that
                  recomputes heights is <Tex>{String.raw`O(n^2)`}</Tex> on a chain.
                </p>
                <CodeBlock
                  code={`def diameter(root):
    best = 0
    def height(node):                # nodes on the deepest downward path
        nonlocal best
        if node is None:
            return 0
        l, r = height(node.left), height(node.right)
        best = max(best, l + r)      # edges on the path bending here
        return 1 + max(l, r)
    height(root)
    return best`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Serialize a binary tree to a string and rebuild it.",
            a: (
              <>
                <p>
                  Pre-order with explicit markers for missing children makes the encoding unambiguous: the reader knows exactly when a subtree ends. Both
                  directions are O(n). (In-order alone is ambiguous; pre-order plus in-order works only with unique values.)
                </p>
                <CodeBlock
                  code={`def serialize(root):
    out = []
    def pre(node):
        if node is None:
            out.append("#")
            return
        out.append(str(node.val))
        pre(node.left)
        pre(node.right)
    pre(root)
    return ",".join(out)

def deserialize(s):
    tokens = iter(s.split(","))
    def build():
        t = next(tokens)
        if t == "#":
            return None
        node = TreeNode(int(t))
        node.left = build()
        node.right = build()
        return node
    return build()`}
                />
              </>
            ),
          },
        ]}
      />
    </>
  );
}
