import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { FloydCycle, GapPointers, MergeSorted, ReverseList } from "./widgets/linked-lists";

export default function LinkedLists() {
  return (
    <>
      <Lead>
        <p>
          Linked-list questions are rarely about linked lists. They test whether you can manipulate pointers without losing track of anything:
          which reference to save before overwriting it, where each pointer is after a loop, what happens at the head and at None. Every problem
          here reduces to a handful of moves you can watch, one pointer at a time.
        </p>
      </Lead>

      <Section id="nodes" title="Nodes and pointers" eyebrow="Basics">
        <p>
          A singly linked list is a chain of nodes, each holding a value and a reference to the next node; the last one points to{" "}
          <code>None</code>. You only hold the head. There is no index: to reach the k-th node you walk k links.
        </p>
        <CodeBlock
          title="The node every interview uses"
          code={`class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

head = ListNode(1, ListNode(2, ListNode(3)))   # 1 -> 2 -> 3 -> None`}
        />
        <CompareTable
          head={["Operation", "Array (Python list)", "Singly linked list"]}
          rows={[
            ["Access the k-th element", "O(1)", "O(k): walk from the head"],
            ["Insert / delete at the front", "O(n): shift everything", "O(1): relink the head"],
            ["Insert / delete after a node you hold", "O(n)", "O(1)"],
            ["Append at the end", "O(1) amortized", "O(1) with a tail pointer, else O(n)"],
            ["Memory and cache", "Contiguous, cache-friendly", "Scattered nodes plus a pointer each"],
          ]}
        />
        <Callout kind="intuition">
          <p>
            Every pointer operation follows one rule: <strong>before you overwrite a link, make sure something else still references what it
            pointed to.</strong> Most linked-list bugs are a lost reference (the rest of the list becomes unreachable) or a None dereference at
            the boundary.
          </p>
        </Callout>
      </Section>

      <Section id="reverse" title="Reversal: the three-pointer dance" eyebrow="Core">
        <p>
          Reversing a list in place is the most-asked linked-list question and a building block for many others (palindrome check, reverse in
          groups, reorder list). Three pointers walk the list together: <code>prev</code> (the reversed part), <code>curr</code> (the node being
          flipped), <code>nxt</code> (the rest, saved before the flip).
        </p>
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
              After the flip, <code>curr.next</code> already points backward, so reading it gives prev. The only reference to the unvisited part was
              that link, and it&apos;s gone. Always save the next node first.
            </>
          }
        />
        <CodeBlock
          title="The recursive version (O(n) stack space)"
          code={`def reverse_list(head):
    if head is None or head.next is None:
        return head
    new_head = reverse_list(head.next)   # reverse everything after head
    head.next.next = head                # the old next now points back at head
    head.next = None
    return new_head`}
        />
        <p>
          Elegant, but every node adds a stack frame: O(n) space, and Python hits its recursion limit near 1,000 nodes. Prefer the iterative
          version unless asked.
        </p>
      </Section>

      <Section id="dummy-head" title="Merging, and the dummy head trick" eyebrow="Core">
        <p>
          Merging two sorted lists is merge sort&apos;s merge step on pointers. The subtle part is the first node: which list does the result start
          with? A <strong>dummy</strong> node in front of the result removes that special case. The tail always exists, so every step is the same
          &quot;append after tail&quot;.
        </p>
        <MergeSorted />
        <Callout kind="tip">
          <p>
            Reach for a dummy node whenever the head of the result might change: merging, removing nodes (including possibly the head), partitioning
            a list, adding numbers digit by digit. Return <code>dummy.next</code> at the end.
          </p>
        </Callout>
      </Section>

      <Section id="fast-slow" title="Fast/slow pointers and fixed gaps" eyebrow="Core">
        <p>
          Two pointers moving at different speeds, or at the same speed with a fixed gap, find positions you can&apos;t index directly: the middle,
          the n-th from the end, the start of a cycle. All in one pass and O(1) space, with no need to compute the length first.
        </p>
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
              To unlink a node you need its predecessor. With n = length the target is the head, which has no predecessor unless you add one. The
              dummy makes &quot;remove the head&quot; the same code path as &quot;remove any other node&quot;.
            </>
          }
        />
      </Section>

      <Section id="cycles" title="Cycle detection: Floyd's tortoise and hare" eyebrow="Advanced">
        <p>
          If a list has a cycle, a plain traversal never ends. A set of visited nodes detects it in O(n) space. Floyd&apos;s algorithm does it in
          O(1) space: run a slow pointer (one step) and a fast pointer (two steps). Without a cycle, fast falls off the end. With one, fast laps slow
          and they must meet, because inside the cycle the gap between them shrinks by exactly one node per step, so fast can&apos;t jump over slow.
        </p>
        <FloydCycle />
        <Formula
          label="Why phase 2 lands on the entry"
          tex={String.raw`\underbrace{2t}_{\text{fast}} - \underbrace{t}_{\text{slow}} = t \equiv 0 \pmod{\lambda},\qquad t = \mu + a \ \Longrightarrow\ \mu \equiv -a \pmod{\lambda}`}
          where={[
            [String.raw`\mu`, "nodes before the cycle (tail length)"],
            [String.raw`\lambda`, "cycle length"],
            [String.raw`a`, "how far past the entry they meet"],
            [String.raw`t`, "steps until the meeting"],
          ]}
        >
          Starting at the meeting point (a past the entry), walking μ more steps reaches position a + μ ≡ 0: the entry. A pointer from the head also
          reaches the entry after exactly μ steps, so the two meet there. Phase 1 takes at most μ + λ steps, so the whole algorithm is O(μ + λ) =
          O(n) time and O(1) space.
        </Formula>
        <Callout kind="note">
          <p>
            The same idea finds the duplicate in an array of n + 1 values from 1…n without modifying it (LeetCode 287): treat <code>i → nums[i]</code>{" "}
            as a linked list. The duplicate value is a node with two incoming links, which is exactly a cycle entry. Length of the cycle, if asked:
            keep one pointer at the meeting point and count steps until the other returns.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Save before you overwrite", body: "nxt = curr.next before curr.next = prev. Lost references are the #1 bug." },
            { title: "Reverse", body: "prev/curr/nxt, four lines in a loop, return prev. O(n) time, O(1) space." },
            { title: "Dummy head", body: "Use one whenever the head might change (merge, delete, partition). Return dummy.next." },
            { title: "Fast/slow", body: "Fast moves 2, slow moves 1: slow ends at the middle (second middle for even length)." },
            { title: "Fixed gap", body: "Move fast n ahead, then both together: slow stops right before the n-th node from the end." },
            { title: "Floyd", body: "Meet inside the cycle, then restart one pointer at the head; both step once until they meet at the entry. O(1) space." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "When would you choose a linked list over an array?",
            a: (
              <p>
                When you hold references to nodes and need O(1) insertion or removal there: LRU caches (dict + doubly linked list), free lists, queues
                with removal in the middle. Arrays win for indexing, iteration speed (cache locality) and memory overhead, which is why Python&apos;s
                list is an array and linked lists are rare outside interviews and low-level code.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Check whether a linked list is a palindrome in O(n) time and O(1) space.",
            a: (
              <>
                <p>
                  Find the middle with fast/slow, reverse the second half in place, then walk both halves comparing values. (Mention that this
                  mutates the list; reverse the second half again to restore it if the caller cares.)
                </p>
                <CodeBlock
                  code={`def is_palindrome(head):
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
              </>
            ),
          },
          {
            level: "Medium",
            q: "Find the node where two singly linked lists intersect, in O(1) space.",
            a: (
              <>
                <p>
                  Walk two pointers; when one falls off its list, restart it at the head of the <em>other</em> list. Both then travel lenA + lenB
                  nodes, so they arrive at the intersection at the same moment, or both reach None together if there is none. O(m + n) time.
                </p>
                <CodeBlock
                  code={`def get_intersection_node(a, b):
    p, q = a, b
    while p is not q:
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
                <p>Walk both lists with a carry, building the result after a dummy node. Keep looping while either list or the carry remains.</p>
                <CodeBlock
                  code={`def add_two_numbers(l1, l2):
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
                  Two passes with a map from original to clone: first create every clone, then wire next and random through the map. O(n) time and
                  space. (An O(1)-space variant interleaves clones between originals, sets randoms, then unzips the two lists.)
                </p>
                <CodeBlock
                  code={`def copy_random_list(head):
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
              </>
            ),
          },
          {
            level: "Hard",
            q: "Reverse the nodes of a list in groups of k (leave a final group shorter than k as is).",
            a: (
              <>
                <p>
                  Use a dummy and a pointer to the node before the current group. Check that k nodes exist, reverse them with the standard loop while
                  pointing the group&apos;s first node at whatever follows the group, then splice the group back in and move on. O(n) time, O(1) space.
                </p>
                <CodeBlock
                  code={`def reverse_k_group(head, k):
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
              <p>
                Let the tail have μ nodes, the cycle λ, and let them meet a steps past the entry after t steps. Fast walked 2t, slow t, and fast is
                ahead by a whole number of laps: t ≡ 0 (mod λ). Slow is μ + a steps from the head (it can&apos;t complete a lap before being caught),
                so μ + a ≡ 0, i.e. μ ≡ −a (mod λ). A pointer at the meeting point that walks μ steps is at a + μ ≡ 0: the entry. A pointer from the
                head reaches the entry after the same μ steps, so they meet exactly there.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
