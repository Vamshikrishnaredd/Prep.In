import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { FloydCycle, GapPointers, MergeSorted, ReverseList } from "./widgets/linked-lists";

/** Three cards joined by arrows; a Bench card is slipped in between Tree and Well by writing two notes. */
function BenchPicture() {
  const cards = [
    [10, 20, "Gate"],
    [90, 20, "Tree"],
    [170, 20, "Well"],
  ] as const;
  return (
    <svg
      viewBox="0 0 240 156"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Cards Gate, Tree and Well joined by arrows. A Bench card goes between Tree and Well: first Bench points to Well, then Tree points to Bench"
    >
      {cards.map(([x, y, name]) => (
        <g key={name}>
          <rect x={x} y={y} width={54} height={32} rx={7} fill="#ffffff" stroke="#71717a" strokeWidth={2} />
          <text x={x + 27} y={y + 20} fontSize={12} textAnchor="middle" fill="#18181b">
            {name}
          </text>
        </g>
      ))}
      <rect x={130} y={96} width={54} height={32} rx={7} fill="#ffedd5" stroke="#ea580c" strokeWidth={2} />
      <text x={157} y={116} fontSize={12} textAnchor="middle" fill="#18181b">
        Bench
      </text>
      <path d="M64,36L84,36" stroke="#52525b" strokeWidth={2} />
      <path d="M90,36L82,32L82,40Z" fill="#52525b" />
      <path d="M144,36L170,36" stroke="#a1a1aa" strokeWidth={2} strokeDasharray="4 3" />
      <path d="M152,30L162,42M162,30L152,42" stroke="#dc2626" strokeWidth={2} />
      <path d="M119,52L145,91" stroke="#ea580c" strokeWidth={2.5} />
      <path d="M149,96L140,90L148,85Z" fill="#ea580c" />
      <path d="M170,96L192,57" stroke="#ea580c" strokeWidth={2.5} />
      <path d="M195,52L195,63L187,58Z" fill="#ea580c" />
      <text x={122} y={80} fontSize={11} textAnchor="end" fill="#c2410c">
        2nd
      </text>
      <text x={190} y={82} fontSize={11} fill="#c2410c">
        1st
      </text>
      <text x={120} y={148} fontSize={11} textAnchor="middle" fill="#52525b">
        only two notes are written
      </text>
    </svg>
  );
}

export default function LinkedLists() {
  return (
    <>
      <Lead>
        <p>
          In a treasure hunt, each card says only where the next card is. You start at the Gate. The Gate card sends you to the Tree, and so on. How
          would you add one more stop in the middle?
        </p>
        <p>A linked list stores data in this way. You change a note or two, and nothing else has to move. The price: you cannot jump to a card.</p>
      </Lead>

      <BigIdea
        hook="Each card knows only the next card. So changing the order means rewriting a few notes, and finding a card means walking to it."
        because="Nothing is numbered, so nothing has to be moved or renumbered. But a card can only be found through the card before it."
        mnemonic="Save, then change: hold on to the next card before you rewrite a note."
      >
        <BenchPicture />
      </BigIdea>

      <Section id="by-hand" title="A treasure hunt with three cards" eyebrow="Start here">
        <p>You begin with one note: “start at the Gate”. Here are the cards.</p>
        <CompareTable
          head={["Card", "It says"]}
          rows={[
            ["Gate", "go to Tree"],
            ["Tree", "go to Well"],
            ["Well", "the end"],
          ]}
        />
        <p>
          To reach the Well, you must walk past the Gate and the Tree. You cannot jump to card 3. With 1,000 cards, you visit 999 cards before the last
          one.
        </p>
        <QuickCheck
          kind="predict"
          question="The hunt has 1,000 cards. You want a new card before all of them. How many of the old cards must you rewrite?"
          options={["All 1,000", "999", "None", "500"]}
          answer={2}
          explanation="None. You write one new card that says “go to the Gate”. Then you change the start note to point at the new card. The other cards do not care."
        />
        <p>On a numbered sheet of 1,000 lines, a new first line means moving all 1,000 lines down. In the hunt, you write 1 card.</p>
        <p>Now add a Bench between the Tree and the Well. Only two notes are written, in this order:</p>
        <CompareTable
          head={["Step", "Write", "The hunt is now"]}
          rows={[
            ["1", "Bench says Well", "Gate, Tree, Well"],
            ["2", "Tree says Bench", "Gate, Tree, Bench, Well"],
          ]}
          caption="After step 1 the Bench card exists, but no card leads to it yet."
        />
        <p>
          The order matters. Suppose you change the Tree first. The only note that said where the Well is has been erased. Nobody can find the Well any
          more.
        </p>
        <p>
          The same hunt in Python comes next. A <code>class</code> is a template for a card. Each card has a <code>place</code> and a <code>next</code>.{" "}
          <code>self</code> means “this card”.
        </p>
        <CodeBlock
          title="Walk the hunt, then add the Bench"
          code={`class Card:
    def __init__(self, place, next=None):
        self.place = place
        self.next = next             # where next

def walk(card):
    places = []
    while card:                      # stops at None
        places.append(card.place)
        card = card.next
    return " -> ".join(places)

gate = Card("Gate", Card("Tree", Card("Well")))
print(walk(gate))

tree = gate.next
bench = Card("Bench")
bench.next = tree.next               # 1. Bench says Well
tree.next = bench                    # 2. Tree says Bench
print(walk(gate))`}
          output={`Gate -> Tree -> Well
Gate -> Tree -> Bench -> Well`}
        />
        <p>
          <strong>In words:</strong> <code>walk</code> follows <code>next</code> until it gets <code>None</code>, Python&apos;s word for “nothing”.{" "}
          <code>join</code> glues the names with arrows. Then two lines add the Bench.
        </p>
        <Trap
          title="“the order of the two notes does not matter”"
          wrong="tree.next = bench, then bench.next = tree.next. Now tree.next is the Bench, so the Bench points to itself and the Well is cut off."
          right="bench.next = tree.next first, so the Bench holds the Well. Then tree.next = bench."
          why="A note that is overwritten is gone, unless something else already holds what it said."
        />
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A card", "node"],
            ["“Where next” on a card", "next pointer (a reference to a node)"],
            ["The cards, one leading to the next", "linked list"],
            ["The first card (the start note)", "head"],
            ["“The end”", "None"],
            ["Walking past 1,000 cards", "O(n): twice the cards, twice the work"],
            ["Changing two notes where you stand", "O(1): same work for any length"],
          ]}
        />
      </Section>

      <Section id="nodes" title="Nodes and pointers" eyebrow="Basics">
        <p>
          In a <strong>singly linked list</strong>, each node holds a value and a pointer to the next node. The last one points to <code>None</code>. You
          only hold the head. There is no <strong>index</strong> (box number): to reach the k-th node you walk from link to link.
        </p>
        <p>
          Interviews call the node <code>ListNode</code>. This code builds 1, 2, 3 and walks it.
        </p>
        <CodeBlock
          title="The node every interview uses"
          code={`class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

head = ListNode(1, ListNode(2, ListNode(3)))   # 1 -> 2 -> 3 -> None
node = head
while node:
    print(node.val)
    node = node.next`}
          output={`1
2
3`}
        />
        <p>
          <strong>In words:</strong> print 1, step to 2, then 3. The next step is <code>None</code>, so the loop ends.
        </p>
        <p>
          A Python <code>list</code> is an <strong>array</strong>: boxes in a row, numbered from 0. Here is how the two compare. O(k) means the work
          grows with k.
        </p>
        <CompareTable
          head={["Operation", "Array (Python list)", "Singly linked list"]}
          rows={[
            ["Access the k-th element", "O(1)", "O(k): walk from the head"],
            ["Insert / delete at the front", "O(n): shift everything", "O(1): relink the head"],
            ["Insert / delete after a node you hold", "O(n)", "O(1)"],
            ["Append at the end", "O(1) amortized", "O(1) with a tail pointer, else O(n)"],
            ["Memory and cache", "One block, side by side: fast to read", "Scattered nodes, plus a pointer in each"],
          ]}
          caption="Amortized: the average over many appends. A tail pointer is a second note that says where the last card is."
        />
        <Callout kind="intuition">
          <p>
            One rule covers every pointer change: <strong>before you overwrite a link, make sure something else still holds what it pointed to.</strong>
          </p>
          <p>
            Most bugs are one of two. A lost link: the rest of the list can no longer be reached. Or a step from <code>None</code>: asking{" "}
            <code>None</code> for its <code>next</code> raises an error.
          </p>
        </Callout>
      </Section>

      <Section id="reverse" title="Reversal: the three-pointer dance" eyebrow="Core">
        <p>
          Imagine turning the hunt around, so that the Well leads to the Tree and the Tree to the Gate. You flip one note at a time. This is the most
          asked linked-list question. It is also a step inside bigger ones.
        </p>
        <p>
          You need three fingers: <code>prev</code> (the part already turned), <code>curr</code> (the node you are flipping) and <code>nxt</code> (the
          rest, saved before the flip). Doing it without a second list is called <strong>in place</strong>.
        </p>
        <p>Press Step. Watch which line saves the rest before the arrow turns.</p>
        <ReverseList />
        <QuickCheck
          question="What goes wrong if you execute curr.next = prev before nxt = curr.next?"
          options={[
            "Nothing; the two lines commute",
            "nxt becomes prev, so the walk jumps backward and the rest of the original list is lost",
            "It raises AttributeError on the first node",
            "The list ends up reversed twice",
          ]}
          answer={1}
          explanation={
            <>
              After the flip, <code>curr.next</code> already points backward, so reading it gives prev. That link was the only way to the nodes not yet
              visited. Always save the next node first.
            </>
          }
        />
        <p>
          A second way uses <strong>recursion</strong>: a function that asks itself to do a smaller copy of the job. This one reverses 1, 2, 3.
        </p>
        <CodeBlock
          title="The recursive version (O(n) stack space)"
          code={`class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def reverse_list(head):
    if head is None or head.next is None:
        return head
    new_head = reverse_list(head.next)   # reverse everything after head
    head.next.next = head                # the old next now points back at head
    head.next = None
    return new_head

node = reverse_list(ListNode(1, ListNode(2, ListNode(3))))
while node:
    print(node.val)
    node = node.next`}
          output={`3
2
1`}
        />
        <p>
          <strong>In words:</strong> the call for 1 waits for the call for 2, which waits for 3. A single node is already reversed. On the way back, 3
          is told to point to 2, then 2 to point to 1.
        </p>
        <p>
          Each waiting call takes memory, called a <strong>stack frame</strong>. So it needs O(n) extra space. CPython, the usual Python, stops at
          about 1,000 nested calls by default. Prefer the loop unless you are asked for recursion.
        </p>
      </Section>

      <Section id="dummy-head" title="Merging, and the dummy head trick" eyebrow="Core">
        <p>
          Two queues of children are each sorted by height. You make one sorted queue: again and again, take the shorter of the two front children. On
          linked lists this is the merge step of <strong>merge sort</strong> (a sorting method).
        </p>
        <p>
          The awkward part is the first node: which list does the result start with? So you put a fake card in front, called a{" "}
          <strong>dummy node</strong>. Now there is always a last card, the <code>tail</code>, to attach to. Every step is the same: “add after tail”.
        </p>
        <p>Press Step. Watch the smaller front number move down each time.</p>
        <MergeSorted />
        <Callout kind="tip">
          <p>
            Use a dummy node when the head of the result might change. Examples: merging, removing nodes (maybe the head), splitting a list into two
            groups, adding numbers digit by digit. Return <code>dummy.next</code> at the end.
          </p>
        </Callout>
      </Section>

      <Section id="fast-slow" title="Fast/slow pointers and fixed gaps" eyebrow="Core">
        <p>
          Two walkers can find places that have no number. One takes 1 card per turn, the other 2. In a list of 5, slow goes 1, 2, 3 while fast goes 1,
          3, 5. When fast is at the end, slow is in the <strong>middle</strong>.
        </p>
        <p>
          Or both move at the same speed, but one starts n cards ahead. This finds the <strong>n-th node from the end</strong>. Both tricks need one
          pass and O(1) extra space. You never count the length first.
        </p>
        <p>Pick a mode, press Step, and watch where slow stops.</p>
        <GapPointers />
        <QuickCheck
          question="In remove-n-th-from-end, why start slow and fast at a dummy node instead of at the head?"
          options={[
            "It makes the loop faster",
            "slow must stop at the node before the target; when the target is the head, the only node before it is the dummy",
            "Python requires a dummy node to delete objects",
            "So that fast can never reach None",
          ]}
          answer={1}
          explanation={
            <>
              To remove a node, you change the note on the node before it. If n equals the length, the target is the head, and nothing is before it. The
              dummy adds that node. Then “remove the head” needs no special code.
            </>
          }
        />
      </Section>

      <Section id="cycles" title="Cycle detection: Floyd's tortoise and hare" eyebrow="Advanced">
        <p>
          Back to the hunt. By mistake, the Well card says “go to the Tree”. Now you walk Tree, Well, Tree, Well for ever. This loop is called a{" "}
          <strong>cycle</strong>.
        </p>
        <p>
          How do you notice? Two children start at the Gate. One walks one card per turn, the other two. After turn 1 they are at the Tree and the Well.
          After turn 2, both are at the Well. They meet, so there is a circle.
        </p>
        <p>
          Why must they meet in a circle? Once both are inside, fast gets 1 card closer to slow on every turn. A gap that shrinks by 1 cannot skip over
          0.
        </p>
        <p>
          You could also write every visited card in a set (a bag with fast lookup). That takes O(n) memory. Two walkers take only O(1). This is{" "}
          <strong>Floyd&apos;s algorithm</strong>, or “tortoise and hare”. The walkers are the <strong>slow and fast pointers</strong>.
        </p>
        <p>
          A second phase finds where the circle begins. Put one walker back at the start and leave one at the meeting card. Move both one card at a
          time. In the hunt, one goes Gate to Tree and the other Well to Tree. They meet at the Tree, the <strong>entry</strong>.
        </p>
        <p>In the figure, the <strong>tail</strong> means the nodes before the circle. Change both lengths and count the steps of phase 2.</p>
        <FloydCycle />
        <p>
          The formula below says why. <code>≡</code> with <code>(mod λ)</code> means “same remainder after dividing by λ”.
        </p>
        <Formula
          label="Why phase 2 lands on the entry"
          tex={String.raw`\underbrace{2t}_{\text{fast}} - \underbrace{t}_{\text{slow}} = t \equiv 0 \pmod{\lambda},\qquad t \equiv \mu + a \ \Longrightarrow\ \mu \equiv -a \pmod{\lambda}`}
          phoneTex={String.raw`\begin{gathered}\underbrace{2t}_{\text{fast}} - \underbrace{t}_{\text{slow}} = t \equiv 0 \pmod{\lambda}\\ t \equiv \mu + a \ \Longrightarrow\ \mu \equiv -a \pmod{\lambda}\end{gathered}`}
          where={[
            [String.raw`\mu`, "nodes before the circle (the tail length)"],
            [String.raw`\lambda`, "circle length"],
            [String.raw`a`, "how far past the entry they meet"],
            [String.raw`t`, "turns until the meeting"],
          ]}
        >
          <strong>In words:</strong> in the hunt, μ = 1 (the Gate), λ = 2 (Tree, Well), t = 2 and a = 1. Fast walked 4 and slow 2. The extra 2 is one
          full lap. From the meeting card, μ = 1 more step reaches the entry. A walker from the head also needs μ steps, so they meet there. Phase 1
          takes at most μ + λ turns. So the whole job is O(μ + λ), which is O(n) time, with O(1) space.
        </Formula>
        <Callout kind="note" title="Going deeper: a repeated number, and the circle's length">
          <p>
            An array holds n + 1 numbers, each from 1 to n, so some number repeats (LeetCode 287). Read <code>nums[i]</code> (the value in box{" "}
            <code>i</code>) as “from box <code>i</code>, go to box <code>nums[i]</code>”. Start at box 0. This is a linked list with a circle.
          </p>
          <p>
            The repeated number is a box that two or more arrows lead to: the circle&apos;s entry. Floyd finds it without changing the array. For the
            circle&apos;s length, keep one walker at the meeting point. Move the other until it comes back, and count the steps.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Adding the Bench between Tree and Well: which note first?", back: "Bench says Well first. Then Tree says Bench. In code: new.next = node.next, then node.next = new." },
            { front: "Reverse a list: the four lines inside the loop?", back: "nxt = curr.next\ncurr.next = prev\nprev = curr\ncurr = nxt\nAt the end, return prev." },
            { front: "Remove the n-th node from the end: how?", back: "Start both at a dummy. Move fast n ahead. Move both until fast is on the last node. Then slow.next = slow.next.next." },
            { front: "Why can slow and fast not miss each other in a circle?", back: "Inside the circle, fast gets exactly 1 node closer on every turn. A gap that shrinks by 1 must reach 0." },
            { front: "Why use a dummy node?", back: "It puts a node in front of the head. So changing the head is the same code as changing any other node." },
            { front: "Is inserting into a linked list always O(1)?", back: "No. Changing the links is O(1) only when you already hold the node before the spot. Walking there is O(n)." },
            { front: "Can you jump to the 500th node?", back: "No. There is no index. You start at the head and follow 499 links." },
            { front: "Gate → Tree → Well → back to Tree. Where do slow and fast meet?", back: "At the Well, on turn 2. Slow: Tree, Well. Fast: Well, Well." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/arrays-two-pointers", title: "Arrays and two pointers", why: "Two walkers again, on boxes that you can number." },
            { href: "/dsa/big-o", title: "Big O", why: "What O(1), O(n) and amortized mean, step by step." },
            { href: "/dsa/hash-maps", title: "Hash maps", why: "A map plus a linked list with links both ways makes an LRU cache." },
            { href: "/dsa/recursion-backtracking", title: "Recursion", why: "The waiting calls behind the recursive reversal." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Save before you overwrite", body: "nxt = curr.next before curr.next = prev. Lost links are the most common bug." },
            { title: "Reverse", body: "prev, curr, nxt: four lines in a loop, return prev. O(n) time, O(1) space." },
            { title: "Dummy head", body: "Use one when the head might change (merge, delete, split). Return dummy.next." },
            { title: "Fast/slow", body: "Fast moves 2, slow moves 1: slow ends at the middle (the second middle if the length is even)." },
            { title: "Fixed gap", body: "Start both at a dummy. Move fast n ahead, then both: slow stops right before the n-th node from the end." },
            { title: "Floyd", body: "Meet inside the circle. Put one walker back at the head. Step both once each until they meet at the entry. O(1) space." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "When would you choose a linked list over an array?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when you already hold a node and want to add or remove right there.
                </p>
                <p>
                  That costs O(1). (Removing the held node itself needs the one before it, so lists often link both ways.) Examples: an LRU cache (it
                  throws out the least recently used item; a dict plus a <strong>doubly</strong> linked list), free lists (unused memory blocks) and
                  queues with removal in the middle.
                </p>
                <p>
                  Arrays win for jumping to an index, speed of reading in order (cache locality: neighbours load together) and memory use. So
                  Python&apos;s <code>list</code> is an array, and linked lists are rare outside interviews and low-level code.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Check whether a linked list is a palindrome in O(n) time and O(1) space.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> turn the second half around, then compare the two halves.
                </p>
                <p>
                  A <strong>palindrome</strong> reads the same both ways, like 1, 2, 1. Find the middle with fast and slow. Reverse the second half in
                  place. Then walk both halves and compare. This changes the list, so say that you can reverse it back if the caller cares.
                </p>
                <CodeBlock
                  code={`class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def is_palindrome(head):
    slow = fast = head
    while fast and fast.next:                # find the middle
        slow, fast = slow.next, fast.next.next
    prev = None                              # reverse the second half
    while slow:
        slow.next, prev, slow = prev, slow, slow.next
    left, right = head, prev
    while right:                             # compare the halves
        if left.val != right.val:
            return False
        left, right = left.next, right.next
    return True`}
                />
                <p>
                  <code>a, b = x, y</code> reads both right sides first, then stores them from left to right.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Find the node where two singly linked lists intersect, in O(1) space.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> walk both lists, and at the end of one, jump to the start of the other.
                </p>
                <p>
                  Then both walkers cover the same total: length of a plus length of b. So they reach the shared node at the same moment. If there is
                  none, both reach <code>None</code> together. Time is O(m + n), where m and n are the two lengths.
                </p>
                <CodeBlock
                  code={`def get_intersection_node(a, b):
    p, q = a, b
    while p is not q:              # "is not": not the same node
        p = p.next if p else b
        q = q.next if q else a
    return p`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Add two numbers stored as reversed digit lists (2→4→3 + 5→6→4 = 7→0→8).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> add digit by digit as on paper, and carry the 1.
                </p>
                <p>
                  The lists mean 342 + 465 = 807, with the last digit first. Build the answer after a dummy node. Keep looping while a list or the
                  carry is left. <code>divmod(s, 10)</code> gives the tens and the last digit of <code>s</code>.
                </p>
                <CodeBlock
                  code={`class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def add_two_numbers(l1, l2):
    dummy = tail = ListNode(0)
    carry = 0
    while l1 or l2 or carry:
        s = carry + (l1.val if l1 else 0) + (l2.val if l2 else 0)
        carry, digit = divmod(s, 10)
        tail.next = ListNode(digit)
        tail = tail.next
        l1 = l1.next if l1 else None
        l2 = l2.next if l2 else None
    return dummy.next`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Deep-copy a list whose nodes also have a random pointer to any node (or None).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> first make all the new nodes, then connect them.
                </p>
                <p>
                  A <strong>deep copy</strong> makes new nodes, not new names for old ones. A dict maps each old node to its copy. Pass 1 makes the
                  copies. Pass 2 sets <code>next</code> and <code>random</code> through the dict. O(n) time and space.
                </p>
                <CodeBlock
                  code={`class Node:
    def __init__(self, val=0):
        self.val = val
        self.next = None
        self.random = None

def copy_random_list(head):
    clone = {None: None}
    node = head
    while node:
        clone[node] = Node(node.val)
        node = node.next
    node = head
    while node:
        clone[node].next = clone[node.next]
        clone[node].random = clone[node.random]
        node = node.next
    return clone[head]`}
                />
                <p>
                  An O(1) extra space version puts each copy right after its original. It sets the random pointers, then pulls the two lists apart.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Reverse the nodes of a list in groups of k (leave a final group shorter than k as is).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> reverse one group at a time and join it back to the rest.
                </p>
                <p>
                  With k = 2, the list 1, 2, 3, 4, 5 becomes 2, 1, 4, 3, 5. Use a dummy, and hold the node before the current group. Check that k nodes
                  exist. Reverse them so the old first node points to what follows. Then join the group back and move on. O(n) time, O(1) space.
                </p>
                <CodeBlock
                  code={`class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def reverse_k_group(head, k):
    dummy = ListNode(0, head)
    group_prev = dummy
    while True:
        kth = group_prev
        for _ in range(k):                 # is there a full group?
            kth = kth.next
            if not kth:
                return dummy.next
        group_next = kth.next
        prev, curr = group_next, group_prev.next
        while curr is not group_next:      # reverse this group
            curr.next, prev, curr = prev, curr, curr.next
        first = group_prev.next            # old first is the new tail
        group_prev.next = kth
        group_prev = first`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Prove that Floyd's phase 2 finds the start of the cycle.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> from the meeting point, the steps left to the entry match the tail length, give or take whole laps.
                </p>
                <p>
                  Let the tail have μ nodes and the circle λ. Let them meet a steps past the entry after t turns. Fast walked 2t and slow t. They are on
                  the same node, so the extra t is whole laps: t ≡ 0 (mod λ).
                </p>
                <p>
                  Slow walked μ to the entry, then a more, maybe plus whole laps. So t ≡ μ + a. Then μ + a ≡ 0, that is μ ≡ −a (mod λ). A walker at
                  the meeting point that takes μ steps is at a + μ ≡ 0: the entry. A walker from the head reaches the entry after the same μ steps. So
                  they meet there.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
