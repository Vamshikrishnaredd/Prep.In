import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BalancedVsDegenerate, BstPlayground, LcaExplorer, TraversalExplorer, ValidateBst } from "./widgets/trees-bst";

/** Seven name cards as a binary search tree; the path to Priya is coloured. */
function SevenCardsPicture() {
  // [name, x, y, on the path to Priya, index of the card above]
  const cards: [string, number, number, boolean, number][] = [
    ["Meena", 130, 24, true, 0], ["Dev", 66, 76, false, 0], ["Ravi", 194, 76, true, 0], ["Asha", 34, 128, false, 1],
    ["Gopi", 98, 128, false, 1], ["Priya", 162, 128, true, 2], ["Zoya", 226, 128, false, 2],
  ];
  return (
    <svg
      viewBox="0 0 260 172"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Seven name cards in a tree. Meena is at the top. Earlier names are to the left and later names to the right. The path Meena, Ravi, Priya is coloured."
    >
      {cards.slice(1).map(([name, x, y, on, up]) => (
        <line key={name} x1={cards[up][1]} y1={cards[up][2] + 11} x2={x} y2={y - 11} stroke={on ? "#ea580c" : "#a1a1aa"} strokeWidth={on ? 3 : 1.5} />
      ))}
      {cards.map(([name, x, y, on]) => (
        <g key={name}>
          <rect x={x - 26} y={y - 11} width={52} height={22} rx={6} fill={on ? "#ffedd5" : "#ffffff"} stroke={on ? "#ea580c" : "#71717a"} strokeWidth={1.5} />
          <text x={x} y={y + 4} fontSize={11} textAnchor="middle" fill="#18181b">
            {name}
          </text>
        </g>
      ))}
      <text x={8} y={28} fontSize={10} fill="#52525b">
        ← earlier
      </text>
      <text x={252} y={28} fontSize={10} textAnchor="end" fill="#52525b">
        later →
      </text>
      <text x={130} y={162} fontSize={11} textAnchor="middle" fill="#c2410c">
        3 looks find Priya
      </text>
    </svg>
  );
}

export default function TreesBst() {
  return (
    <>
      <Lead>
        <p>
          Seven friends write their names on cards. You lay the cards on the floor. Later someone asks, “Is Priya here?” Must you read all seven
          cards?
        </p>
        <p>
          Not if you lay them out by one rule. An earlier name goes to the left. A later name goes to the right. Then each look tells you which way to
          go, and you skip the rest.
        </p>
      </Lead>

      <BigIdea
        hook="Earlier goes left, later goes right. So each look picks one side and drops the other side."
        because="The rule holds for every card and everything under it. If the name you want is later than this card, it cannot be on the left."
      >
        <SevenCardsPicture />
      </BigIdea>

      <Section id="by-hand" title="Seven name cards on the floor" eyebrow="Start here">
        <p>
          The cards come in this order: Meena, Dev, Ravi, Asha, Gopi, Priya, Zoya. Meena goes at the top. Every new card starts at the top
          and walks down. Earlier in the alphabet means go left. Later means go right. It stops at the first empty spot.
        </p>
        <CompareTable
          head={["New card", "Walk from the top", "It lands"]}
          rows={[
            ["Dev", "before Meena", "left of Meena"],
            ["Ravi", "after Meena", "right of Meena"],
            ["Asha", "before Meena, before Dev", "left of Dev"],
            ["Gopi", "before Meena, after Dev", "right of Dev"],
            ["Priya", "after Meena, before Ravi", "left of Ravi"],
            ["Zoya", "after Meena, after Ravi", "right of Ravi"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="The seven cards are laid out. How many cards must you read to find Priya?"
          options={["3", "5", "6", "7"]}
          answer={0}
          explanation="Three. Read Meena: Priya is later, so go right. Read Ravi: Priya is earlier, so go left. Read Priya. You never touch Dev, Asha, Gopi or Zoya."
        />
        <p>
          With even sides, one look drops about half. Now read every card’s left side, then the card, then its right side. You get Asha, Dev, Gopi,
          Meena, Priya, Ravi, Zoya: alphabetical order.
        </p>
        <p>
          This code does it all. <code>None</code> means “no card”. <code>&lt;</code> compares strings by alphabet (capitals sort before small
          letters).
        </p>
        <CodeBlock
          title="The seven cards in Python"
          code={`class TreeNode:
    def __init__(self, val):
        self.val, self.left, self.right = val, None, None

def insert(node, name):
    if node is None:
        return TreeNode(name)
    if name < node.val:
        node.left = insert(node.left, name)
    else:
        node.right = insert(node.right, name)
    return node

def inorder(node):
    if node is None:
        return []
    return inorder(node.left) + [node.val] + inorder(node.right)

root = None
for name in ["Meena", "Dev", "Ravi", "Asha", "Gopi", "Priya", "Zoya"]:
    root = insert(root, name)

node, looks = root, [root.val]
while node.val != "Priya":
    node = node.left if "Priya" < node.val else node.right
    looks.append(node.val)

print(looks)
print(inorder(root))`}
          output={`['Meena', 'Ravi', 'Priya']
['Asha', 'Dev', 'Gopi', 'Meena', 'Priya', 'Ravi', 'Zoya']`}
        />
        <p>
          <strong>In words:</strong> <code>insert</code> walks to an empty spot. The loop looks at Meena, Ravi, Priya. <code>inorder</code> joins
          left, card, right.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A card", "node"],
            ["The name you compare by", "key, or value"],
            ["Meena, the top card", "root"],
            ["The cards just below a card", "its children"],
            ["A card with nothing below", "leaf"],
            ["Steps from top to lowest card: 2", "height, h"],
            ["Earlier left, later right", "binary search tree (BST)"],
            ["Left, card, right", "in-order traversal"],
          ]}
        />
      </Section>

      <Section id="anatomy" title="Tree words, and why height matters" eyebrow="Basics">
        <p>
          A <strong>binary tree</strong> is a node with at most two children. A child with everything under it is a <strong>subtree</strong>: a smaller binary tree. That is why a function
          for trees can call itself on the left and on the right. Calling itself is called <strong>recursion</strong>.
        </p>
        <p>
          The <strong>depth</strong> of a node counts the lines (<strong>edges</strong>) from the root down to it. The <strong>height</strong> of a
          tree is the largest depth. This lesson and its figures count edges. So one card alone has height 0, and our seven cards have height 2.
        </p>
        <p>Some shapes have names:</p>
        <ul>
          <li>
            <strong>Full</strong>: every node has 0 or 2 children.
          </li>
          <li>
            <strong>Complete</strong>: every level (row) is full, except perhaps the last. The last one fills from the left. <Link href="/dsa/heaps" className="text-indigo-700 underline">Heaps</Link> have this shape.
          </li>
          <li>
            <strong>Perfect</strong>: every level is completely full.
          </li>
          <li>
            <strong>Balanced</strong> (height-balanced): at every node, the left and right heights differ by at most 1. An empty side has height −1.
            This keeps the whole tree short.
          </li>
        </ul>
        <p>
          How many nodes can a short tree hold? The top level holds 1, then 2, then 4: it doubles each time. The formula below turns that around.
        </p>
        <Formula
          label="Nodes vs height"
          tex={String.raw`n \le 2^{h+1}-1 \quad\Longleftrightarrow\quad h \ \ge\ \lceil \log_2(n+1)\rceil - 1`}
          where={[
            [String.raw`n`, "the number of nodes"],
            [String.raw`h`, "the height, counted in edges"],
            [String.raw`\log_2`, "how many times you must double 1 to reach the number"],
            [String.raw`\lceil\ \rceil`, "round up to a whole number"],
          ]}
        >
          <strong>In words:</strong> height 2 holds at most 1 + 2 + 4 = 7 nodes. So 7 nodes need a height of at least log₂8 − 1 = 2. A million nodes
          fit in height 19. In one long chain they have height 999,999.
        </Formula>
        <p>This class makes three cards and links them.</p>
        <CodeBlock
          title="The node class every tree question assumes"
          code={`class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

root = TreeNode("Meena", TreeNode("Dev"), TreeNode("Ravi"))
print(root.left.val, root.val, root.right.val)`}
          output={`Dev Meena Ravi`}
        />
        <p>
          <strong>In words:</strong> a child is <code>None</code> (empty) unless you give one. Dev is Meena’s left child.
        </p>
      </Section>

      <Section id="traversals" title="Four ways to walk a tree" eyebrow="Core">
        <p>
          A <strong>traversal</strong> is a walk that visits every node once. “Visit” means do your work there, such as printing the name. Three walks
          go deep down one branch first. They are called <strong>depth-first</strong> (DFS). They differ only in when you visit the node itself.
        </p>
        <CompareTable
          head={["Traversal", "Order", "On the seven cards", "Typical use"]}
          rows={[
            ["Pre-order", "node, left, right", "Meena, Dev, Asha, Gopi, Ravi, Priya, Zoya", "Copy or save a tree; list folders"],
            ["In-order", "left, node, right", "Asha, Dev, Gopi, Meena, Priya, Ravi, Zoya", "Sorted order in a BST"],
            ["Post-order", "left, right, node", "Asha, Gopi, Dev, Priya, Zoya, Ravi, Meena", "Heights, sizes, deleting a tree"],
            ["Level order", "row by row", "Meena, Dev, Ravi, Asha, Gopi, Priya, Zoya", "Fewest steps from the root; per-row numbers"],
          ]}
        />
        <p>
          The fourth walk goes row by row. It is called <strong>breadth-first</strong> (BFS). It does not fit plain recursion. It uses a{" "}
          <strong>queue</strong>, a waiting line: first in, first out.
        </p>
        <p>
          The figure uses another tree, with letters A to I. Pick a walk and press play. Watch the <strong>call stack</strong>: the pile of calls that
          have started and not finished.
        </p>
        <TraversalExplorer />
        <p>
          All four walks take <Tex>{String.raw`O(n)`}</Tex> time: twice the nodes, twice the work. Depth-first ones need <Tex>{String.raw`O(h)`}</Tex>{" "}
          memory, level order <Tex>{String.raw`O(w)`}</Tex> for the widest row (up to about half the nodes).
        </p>
        <p>
          Python stops at about 1,000 nested calls by default. This code keeps its own pile in a list instead.
        </p>
        <CodeBlock
          title="In-order without recursion"
          code={`class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def inorder_iterative(root):
    out, stack, node = [], [], root
    while stack or node:
        while node:                  # dive left, remembering the path
            stack.append(node)
            node = node.left
        node = stack.pop()           # leftmost unvisited node
        out.append(node.val)
        node = node.right            # then its right subtree
    return out

dev = TreeNode("Dev", TreeNode("Asha"), TreeNode("Gopi"))
ravi = TreeNode("Ravi", TreeNode("Priya"), TreeNode("Zoya"))
print(inorder_iterative(TreeNode("Meena", dev, ravi)))`}
          output={`['Asha', 'Dev', 'Gopi', 'Meena', 'Priya', 'Ravi', 'Zoya']`}
        />
        <p>
          <strong>In words:</strong> push Meena, Dev, Asha. <code>pop()</code> takes the newest, Asha, then Dev. The pile holds only nodes still
          waiting.
        </p>
        <QuickCheck
          question="To process a node you first need the sizes of both of its subtrees. Which traversal fits?"
          options={["Pre-order", "In-order", "Post-order", "Level order"]}
          answer={2}
          explanation={
            <>
              Post-order handles both children before the node, so their answers are ready: <code>size(node) = size(left) + size(right) + 1</code>. For
              Dev that is 1 + 1 + 1 = 3. Height, sizes, sums and “is it balanced” all work this way.
            </>
          }
        />
      </Section>

      <Section id="bst" title="Binary search trees: one look, one side gone" eyebrow="Core">
        <p>
          A <strong>BST</strong> keeps one rule at every node. All keys in its left subtree are smaller. All keys in its right subtree are larger.
        </p>
        <p>
          <strong>Search</strong> compares at the root, goes one way, and repeats. In a balanced tree each step drops about half of what is left.{" "}
          <strong>Insert</strong> is a search that fails: put the new key at the empty spot where you fell off.
        </p>
        <p>
          <strong>Delete</strong> has three cases. A leaf: remove it. One child: the child moves up. Two children: take the next key in sorted order,
          the smallest on the right. It is called the <strong>in-order successor</strong>. For Meena that is Priya.
        </p>
        <p>Try number keys, and follow the coloured path.</p>
        <BstPlayground />
        <p>
          The next code is all three operations. It deletes Meena from the seven cards and prints the new top. <code>elif</code> means “else, if”.
        </p>
        <CodeBlock
          title="Search, insert and delete (each takes O(h) steps)"
          code={`class TreeNode:
    def __init__(self, val):
        self.val, self.left, self.right = val, None, None

def search(node, key):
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
        if node.left is None:         # 0 or 1 child: the child moves up
            return node.right
        if node.right is None:
            return node.left
        succ = node.right             # 2 children: in-order successor
        while succ.left:
            succ = succ.left
        node.val = succ.val
        node.right = delete(node.right, succ.val)
    return node

root = None
for name in ["Meena", "Dev", "Ravi", "Asha", "Gopi", "Priya", "Zoya"]:
    root = insert(root, name)
print(search(root, "Gopi").val, search(root, "Kiran"))
root = delete(root, "Meena")
print(root.val, root.left.val, root.right.val, root.right.left)`}
          highlightLines={[30, 31, 32, 33, 34]}
          output={`Gopi None
Priya Dev Ravi None`}
        />
        <p>
          <strong>In words:</strong> Gopi is found, Kiran is not. Meena has two children, so Priya moves to the top.
        </p>
        <p>
          Why the successor? It is the next key up, so both sides still obey the rule. It has no left child, so removing it is easy. The{" "}
          <strong>predecessor</strong> (the largest on the left) works too.
        </p>
      </Section>

      <Section id="balance" title="Height decides the speed" eyebrow="Core">
        <p>
          Search, insert and delete walk one path down. So they cost <Tex>{String.raw`O(h)`}</Tex>: the steps grow with the height. In a plain BST
          the height comes from the order the keys arrived in. The same keys can give very different trees.
        </p>
        <p>
          So “a BST search is always fast” is false. It is <Tex>{String.raw`O(\log n)`}</Tex> only when the tree stays short. A long chain takes{" "}
          <Tex>{String.raw`O(n)`}</Tex>.
        </p>
        <p>Compare the trees. The left one gets sorted keys.</p>
        <BalancedVsDegenerate />
        <QuickCheck
          question="You insert 1, 2, 3, 4, 5, 6, 7 (in that order) into an empty BST. What is its height, and how many comparisons does searching for 7 take?"
          options={["Height 2, 3 comparisons", "Height 3, 4 comparisons", "Height 6, 7 comparisons", "Height 7, 7 comparisons"]}
          answer={2}
          explanation={
            <>
              Each key is larger than all before it, so it becomes the right child of the previous one. A chain of 7 nodes has 6 edges. To reach 7 you
              compare with all 7 keys. The order 4, 2, 6, 1, 3, 5, 7 gives height 2 and at most 3 comparisons.
            </>
          }
        />
        <p>
          Libraries do not leave height to luck. A <strong>self-balancing</strong> BST repairs its shape after an insert or delete. It uses{" "}
          <em>rotations</em>: a child moves up, its parent moves down, and sorted order stays.
        </p>
        <CompareTable
          head={["Structure", "Balance rule", "Height bound", "Where you meet it"]}
          rows={[
            ["Plain BST", "None", "n − 1 (worst)", "Interview code; fine for keys in random order"],
            ["AVL tree", "Child heights differ by ≤ 1 everywhere", "≈ 1.44 log₂ n", "In-memory indexes that are mostly read"],
            ["Red-black tree", "Nodes are red or black; no red child of a red; every path down has equally many black nodes", "≤ 2 log₂(n + 1)", "Java TreeMap, C++ std::map (usually), Linux scheduler"],
            ["B-tree / B+ tree", "A node holds many keys; all leaves at one depth", "about log_B n (B in the hundreds)", "Databases and file systems"],
          ]}
          caption="B: children per node."
        />
        <Callout kind="tip">
          <p>
            Python has no built-in balanced BST. <code>sortedcontainers.SortedList</code> (extra package) inserts in about{" "}
            <Tex>{String.raw`O(\log n)`}</Tex> on average. <code>bisect</code> on a list searches in <Tex>{String.raw`O(\log n)`}</Tex> but inserts in{" "}
            <Tex>{String.raw`O(n)`}</Tex>. A heap is enough for the smallest only.
          </p>
        </Callout>
      </Section>

      <Section id="validate-lca" title="Two classic traps: check a BST, and find where paths split" eyebrow="Advanced">
        <SubHeading>Validate a BST</SubHeading>
        <p>
          To <strong>validate</strong> is to check that the rule really holds.
        </p>
        <Trap
          title="“if every parent and child are in order, it is a BST”"
          wrong="Put Neha where Gopi was, right of Dev. Neha is after Dev, so the check passes."
          right="Neha is after Meena but sits on Meena’s left. It is not a BST."
          why="A node must obey every node above it, not only its parent."
        />
        <p>
          So pass down an allowed range, or check that the in-order list only goes up. Try the two trap trees.
        </p>
        <ValidateBst />
        <SubHeading>Lowest common ancestor</SubHeading>
        <p>
          An <strong>ancestor</strong> is a node on the way up to the root. The <strong>lowest common ancestor</strong> (LCA) of two nodes is the
          deepest node that has both under it. A node counts as under itself. For Asha and Gopi it is Dev. For Asha and Priya it is Meena.
        </p>
        <p>In a BST, walk down one path until the two keys want different sides. Click two nodes and watch.</p>
        <LcaExplorer />
        <p>
          A plain binary tree has no left and right rule. So search both sides and pass the answers up. The first node that hears “found” from both
          sides is the LCA. The code assumes both nodes are in the tree.
        </p>
        <CodeBlock
          title="LCA in any binary tree: O(n) time, O(h) stack"
          code={`class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def lca(root, p, q):
    if root is None or root is p or root is q:
        return root
    left = lca(root.left, p, q)
    right = lca(root.right, p, q)
    if left and right:
        return root          # p and q were found on different sides
    return left or right     # both on one side (or neither)

asha, gopi, priya = TreeNode("Asha"), TreeNode("Gopi"), TreeNode("Priya")
dev = TreeNode("Dev", asha, gopi)
meena = TreeNode("Meena", dev, TreeNode("Ravi", priya, TreeNode("Zoya")))
print(lca(meena, asha, gopi).val, lca(meena, asha, priya).val)`}
          output={`Dev Meena`}
        />
        <p>
          <strong>In words:</strong> Asha and Gopi meet at Dev. Asha and Priya meet at Meena. <code>is</code> means “the very same node”.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "What is the BST rule?", back: "At every node, all keys in the left subtree are smaller and all keys in the right subtree are larger." },
            { front: "Name the order of pre-order, in-order and post-order.", back: "Pre: node, left, right.\nIn: left, node, right.\nPost: left, right, node." },
            { front: "Smallest and largest height for n nodes (in edges)?", back: "Smallest: ⌈log₂(n+1)⌉ − 1.\nLargest: n − 1, a chain." },
            { front: "Why does in-order on a BST give sorted keys?", back: "It reads all smaller keys (left), then the node, then all larger keys (right), at every node." },
            { front: "Why take the successor when deleting a node with two children?", back: "It is the next key in sorted order, so the rule still holds. It has no left child, so it is easy to remove." },
            { front: "Is a BST search always O(log n)?", back: "No. It is O(h). Sorted inserts into a plain BST make a chain, so it can be O(n)." },
            { front: "Is it enough to compare each node with its children?", back: "No. A deep node must also obey every node above it. Pass down a range (lo, hi)." },
            { front: "Meena is on top. How many looks to find Priya among the 7 cards?", back: "3: Meena (go right), Ravi (go left), Priya." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/binary-search", title: "Binary search", why: "Drop half, in a sorted array." },
            { href: "/dsa/recursion-backtracking", title: "Recursion", why: "Tree functions call themselves." },
            { href: "/dsa/heaps", title: "Heaps", why: "Smallest or largest on top." },
            { href: "/sql/indexes-query-plans", title: "Database indexes", why: "B-trees: many keys per node." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Memory", body: "Depth-first: O(h) stack. Level order: O(width) queue." },
            { title: "Validate", body: "Carry a range (lo, hi) down, or check that in-order only goes up. Parent-child checks are wrong." },
            { title: "Tree function recipe", body: "Answer for None; ask both children; combine at the node. For a best value over the whole tree, use nonlocal (change the outer variable)." },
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
                  <strong>In short:</strong> ask both children and add one to the deeper answer.
                </p>
                <p>
                  This is post-order: <Tex>{String.raw`O(n)`}</Tex> time, <Tex>{String.raw`O(h)`}</Tex> stack. Here depth is counted in nodes, as this
                  question usually does, so the seven cards give 3, one more than their height. For a very deep tree, count levels with a BFS to avoid
                  Python’s call limit.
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
                <p>
                  <strong>In short:</strong> swap the two children at every node.
                </p>
                <p>
                  Pre-order, post-order or level order all work, in <Tex>{String.raw`O(n)`}</Tex> time. With in-order, go left both times, because the
                  swap moves the other side there.
                </p>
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
                  <strong>In short:</strong> use a queue and take one whole row per round.
                </p>
                <p>
                  At the start of a round, <code>len(q)</code> is the number of nodes in this row. <code>deque</code> is a list with fast removal from
                  the front (<code>popleft</code>). It takes <Tex>{String.raw`O(n)`}</Tex> time and <Tex>{String.raw`O(w)`}</Tex> space for the widest
                  row.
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
                  <strong>In short:</strong> walk in-order and stop at the k-th node.
                </p>
                <p>
                  In-order gives sorted keys. The version with your own stack can stop early: <Tex>{String.raw`O(h + k)`}</Tex> time,{" "}
                  <Tex>{String.raw`O(h)`}</Tex> space. If you are asked again and again on a changing tree, keep each node’s subtree size in the node.
                  Then one query costs <Tex>{String.raw`O(h)`}</Tex>.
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
                <p>
                  <strong>In short:</strong> make the middle item the root, then do the same for each half.
                </p>
                <p>
                  This is the “middle first” order from the figure. <code>{"//"}</code> divides and drops the fraction. It takes{" "}
                  <Tex>{String.raw`O(n)`}</Tex> time.
                </p>
                <CodeBlock
                  code={`class TreeNode:
    def __init__(self, val):
        self.val, self.left, self.right = val, None, None
def sorted_to_bst(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo > hi:
        return None
    mid = (lo + hi) // 2
    node = TreeNode(a[mid])            # a[mid] is the item at position mid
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
                  <strong>In short:</strong> at every node, add the longest way down on the left to the longest way down on the right.
                </p>
                <p>
                  The longest path turns at some node. One post-order pass finds both lengths at each node and keeps the best sum. It takes{" "}
                  <Tex>{String.raw`O(n)`}</Tex> time. Measuring the heights again at every node costs <Tex>{String.raw`O(n^2)`}</Tex> on a chain. Note
                  that <code>height</code> here counts nodes, not edges.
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
                  <strong>In short:</strong> write the nodes in pre-order, with a mark for every empty child.
                </p>
                <p>
                  <strong>Serialize</strong> means turn into text. The <code>#</code> marks show where each subtree ends, so there is only one way to
                  read the text. Both directions take <Tex>{String.raw`O(n)`}</Tex>. In-order alone cannot give the shape back. Pre-order plus in-order
                  works only if no value repeats. This code is for whole-number values.
                </p>
                <CodeBlock
                  code={`class TreeNode:
    def __init__(self, val):
        self.val, self.left, self.right = val, None, None

def serialize(root):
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
    tokens = iter(s.split(","))        # hands out one piece at a time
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
