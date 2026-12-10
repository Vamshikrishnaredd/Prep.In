"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useInterval, useStepper } from "@/components/viz/stepper";
import { Legend } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed, shuffle } from "@/lib/rng";
import {
  ChipList,
  CodeTrace,
  ROLE,
  lineOf,
  SPEEDS,
  TreeSvg,
  bstInsert,
  buildBst,
  idOfKey,
  layoutBinary,
  tint,
  treeHeight,
  type BinNode,
  type BstTree,
  type NodeLook,
} from "./_shared-b";

const inf = (v: number) => (v === Infinity ? "∞" : v === -Infinity ? "−∞" : String(v));

/** Build a tree from a nested spec [key, left?, right?]; ids in preorder. */
type Nested = [number, Nested?, Nested?] | [number, Nested | null, Nested?];
function fromNested(spec: Nested): BstTree {
  const nodes: Record<number, BinNode> = {};
  let next = 0;
  const build = (s: Nested | null | undefined): number | null => {
    if (!s) return null;
    const id = next++;
    nodes[id] = { id, key: s[0], left: null, right: null };
    const l = build(s[1]);
    const r = build(s[2]);
    nodes[id] = { id, key: s[0], left: l, right: r };
    return id;
  };
  const root = build(spec);
  return { nodes, root, next };
}

function inorderIds(t: BstTree): number[] {
  const out: number[] = [];
  const walk = (id: number | null) => {
    if (id === null) return;
    walk(t.nodes[id].left);
    out.push(id);
    walk(t.nodes[id].right);
  };
  walk(t.root);
  return out;
}

// ------------------------------------------------------------------
// 1. Traversals: recursion stack vs queue, with a "you try" mode.
// ------------------------------------------------------------------

type Order = "pre" | "in" | "post" | "level";
const ORDER_NAME: Record<Order, string> = { pre: "Pre-order", in: "In-order", post: "Post-order", level: "Level order" };
const FN: Record<Order, string> = { pre: "preorder", in: "inorder", post: "postorder", level: "level_order" };

const TRAV_CODE: Record<Order, string> = {
  pre: `def preorder(node):
    if node is None:
        return
    visit(node)              # node first
    preorder(node.left)
    preorder(node.right)`,
  in: `def inorder(node):
    if node is None:
        return
    inorder(node.left)
    visit(node)              # node in the middle
    inorder(node.right)`,
  post: `def postorder(node):
    if node is None:
        return
    postorder(node.left)
    postorder(node.right)
    visit(node)              # node last`,
  level: `from collections import deque

def level_order(root):
    q = deque([root])
    while q:
        node = q.popleft()
        visit(node)
        if node.left:
            q.append(node.left)
        if node.right:
            q.append(node.right)`,
};

type TFrame = { cur: number | null; stack: number[]; queue: number[]; out: number[]; line: number[]; msg: string };

// F B G A D I C E H: the classic example tree. Keys are char codes so the BST order is alphabetical.
const LETTER_TREE = buildBst("FBGADICEH".split("").map((ch) => ch.charCodeAt(0)));
const letter = (t: BstTree, id: number) => String.fromCharCode(t.nodes[id].key);

function traversalFrames(t: BstTree, order: Order): TFrame[] {
  const frames: TFrame[] = [];
  const out: number[] = [];
  const L = (id: number) => letter(t, id);
  if (t.root === null) return [{ cur: null, stack: [], queue: [], out: [], line: [], msg: "Empty tree." }];
  if (order === "level") {
    const C_ = TRAV_CODE.level;
    const q: number[] = [t.root];
    frames.push({ cur: null, stack: [], queue: q.slice(), out: [], line: [lineOf(C_, "q = deque")], msg: `Put the root ${L(t.root)} in the queue.` });
    while (q.length) {
      const id = q.shift()!;
      out.push(id);
      frames.push({ cur: id, stack: [], queue: q.slice(), out: out.slice(), line: [lineOf(C_, "popleft"), lineOf(C_, "visit(node)")], msg: `Dequeue ${L(id)} from the front and visit it.` });
      const nd = t.nodes[id];
      if (nd.left !== null) {
        q.push(nd.left);
        frames.push({ cur: id, stack: [], queue: q.slice(), out: out.slice(), line: [lineOf(C_, "q.append(node.left)")], msg: `Enqueue ${L(id)}'s left child ${L(nd.left)} at the back.` });
      }
      if (nd.right !== null) {
        q.push(nd.right);
        frames.push({ cur: id, stack: [], queue: q.slice(), out: out.slice(), line: [lineOf(C_, "q.append(node.right)")], msg: `Enqueue ${L(id)}'s right child ${L(nd.right)} at the back.` });
      }
    }
    frames.push({ cur: null, stack: [], queue: [], out: out.slice(), line: [lineOf(C_, "while q")], msg: "Queue empty: done. Nodes came out level by level, left to right, because a queue is first-in, first-out." });
    return frames;
  }
  const visitLine = order === "pre" ? 4 : order === "in" ? 5 : 6;
  const callLine = { left: order === "pre" ? 5 : 4, right: order === "post" ? 5 : 6 };
  const steps: ("visit" | "left" | "right")[] = order === "pre" ? ["visit", "left", "right"] : order === "in" ? ["left", "visit", "right"] : ["left", "right", "visit"];
  const stack: number[] = [];
  const rec = (id: number, side: "left" | "right" | null) => {
    stack.push(id);
    frames.push({ cur: id, stack: stack.slice(), queue: [], out: out.slice(), line: [1], msg: `Call ${FN[order]}(${L(id)}): a new frame goes on the call stack (depth ${stack.length}).` });
    const nd = t.nodes[id];
    for (const s of steps) {
      if (s === "visit") {
        out.push(id);
        frames.push({ cur: id, stack: stack.slice(), queue: [], out: out.slice(), line: [visitLine], msg: `Visit ${L(id)} → output.` });
      } else {
        const child = s === "left" ? nd.left : nd.right;
        if (child === null)
          frames.push({ cur: id, stack: stack.slice(), queue: [], out: out.slice(), line: [callLine[s], 2, 3], msg: `${L(id)}.${s} is None, so that call hits the base case and returns at once.` });
        else rec(child, s);
      }
    }
    stack.pop();
    const parent = stack[stack.length - 1];
    frames.push({
      cur: parent ?? null,
      stack: stack.slice(),
      queue: [],
      out: out.slice(),
      line: side ? [callLine[side]] : [],
      msg: parent !== undefined ? `${FN[order]}(${L(id)}) is finished: pop its frame and resume ${FN[order]}(${L(parent)}) where it left off.` : `The root's call returns: traversal complete.`,
    });
  };
  rec(t.root, null);
  return frames;
}

export function TraversalExplorer() {
  const [order, setOrder] = useState<Order>("in");
  const [mode, setMode] = useState<"watch" | "try">("watch");
  const [guesses, setGuesses] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [speed, setSpeed] = useState(550);
  const t = LETTER_TREE;
  const frames = useMemo(() => traversalFrames(t, order), [t, order]);
  const st = useStepper(frames.length, { interval: speed });
  const f = frames[st.i];
  const answer = frames[frames.length - 1].out;
  const lay = useMemo(() => layoutBinary(t.nodes, t.root, (nd) => String.fromCharCode(nd.key)), [t]);
  const L = (id: number) => letter(t, id);

  const watching = mode === "watch";
  const outIds = watching ? f.out : guesses;
  const finishedTry = !watching && guesses.length === answer.length;

  function resetTry() {
    setGuesses([]);
    setWrong(null);
    setMistakes(0);
  }

  function clickNode(id: number) {
    if (watching || finishedTry) return;
    if (guesses.includes(id)) return;
    if (answer[guesses.length] === id) {
      setGuesses([...guesses, id]);
      setWrong(null);
    } else {
      setWrong(id);
      setMistakes(mistakes + 1);
    }
  }

  const look = (id: number): NodeLook | undefined => {
    const visitedAt = outIds.indexOf(id);
    if (!watching) {
      if (wrong === id) return { fill: tint(C.red, 0.7), stroke: C.red, ring: C.red };
      if (visitedAt >= 0) return { fill: ROLE.done, stroke: ROLE.done };
      return { stroke: C.faint };
    }
    if (f.cur === id) return { fill: ROLE.active, stroke: ROLE.active, ring: ROLE.active };
    if (visitedAt >= 0) return { fill: tint(ROLE.done, 0.55), stroke: ROLE.done };
    if (f.stack.includes(id)) return { fill: tint(ROLE.active, 0.75), stroke: ROLE.active };
    if (f.queue.includes(id)) return { fill: tint(ROLE.compare, 0.7), stroke: ROLE.compare };
    return undefined;
  };

  const narration = watching
    ? f.msg
    : finishedTry
      ? mistakes === 0
        ? `Perfect ${ORDER_NAME[order].toLowerCase()}: ${answer.map(L).join(" ")}. Switch traversal and go again.`
        : `Done with ${mistakes} wrong click${mistakes === 1 ? "" : "s"}. The answer: ${answer.map(L).join(" ")}.`
      : wrong !== null
        ? `Not ${L(wrong)}. ${order === "level" ? "Finish the current level, left to right." : order === "pre" ? "Pre-order visits a node before either subtree." : order === "in" ? "In-order finishes the whole left subtree first." : "Post-order visits a node only after both subtrees."}`
        : `Your turn: click the nodes in ${ORDER_NAME[order].toLowerCase()} sequence. ${guesses.length} of ${answer.length} so far.`;

  return (
    <Figure
      title="Traversals, frame by frame"
      caption={
        <>
          The three depth-first orders run the same recursion and differ only in <em>where</em> the visit line sits; the call stack (orange) is the path
          from the root to the current node. Level order swaps the stack for a queue (yellow). Switch to <strong>You try</strong> and click the nodes in
          order before watching.
        </>
      }
      controls={
        <div className="space-y-4">
          {watching && <StepControls stepper={st} />}
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Segmented
              label="Traversal"
              size="sm"
              value={order}
              onChange={(v) => {
                setOrder(v);
                st.reset();
                resetTry();
              }}
              options={(["pre", "in", "post", "level"] as Order[]).map((o) => ({ value: o, label: ORDER_NAME[o] }))}
            />
            <Segmented
              label="Mode"
              size="sm"
              value={mode}
              onChange={(v) => {
                setMode(v);
                resetTry();
                st.reset();
              }}
              options={[
                { value: "watch", label: "Watch" },
                { value: "try", label: "You try" },
              ]}
            />
            {watching && <Segmented label="Speed" size="sm" value={speed} onChange={setSpeed} options={SPEEDS} />}
            {!watching && (
              <Button variant="ghost" onClick={resetTry}>
                Start over
              </Button>
            )}
          </div>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
        <div className="min-w-0 space-y-3">
          <TreeSvg
            specs={lay.specs}
            edges={lay.edges}
            depth={lay.depth}
            width={520}
            look={look}
            onNodeClick={watching ? undefined : clickNode}
            badge={(id) => {
              const k = outIds.indexOf(id);
              return k >= 0 ? { text: String(k + 1), color: C.green, pos: "above" } : undefined;
            }}
            linkLook={(a, b) => (watching && (f.stack.includes(b) || f.cur === b) && (f.stack.includes(a) || f.cur === a) ? { color: ROLE.active, width: 3 } : undefined)}
            ariaLabel="Binary tree with letters A to I"
          />
          <ChipList
            title="Output"
            items={outIds.map((id) => ({ key: id, label: L(id), color: ROLE.done }))}
            empty={watching ? "nothing visited yet" : "click the first node"}
          />
        </div>
        <div className="min-w-0 space-y-3">
          <CodeTrace code={TRAV_CODE[order]} line={watching ? f.line : []} title={`${ORDER_NAME[order]}`} />
          {watching &&
            (order === "level" ? (
              <ChipList title="Queue" items={f.queue.map((id) => ({ key: id, label: L(id), color: ROLE.compare }))} head="front" tail="back" />
            ) : (
              <ChipList
                title="Call stack (top first)"
                dir="col"
                items={f.stack
                  .slice()
                  .reverse()
                  .map((id, k) => ({ key: id, label: `${FN[order]}(${L(id)})`, color: ROLE.active, strong: k === 0 }))}
                empty="empty"
              />
            ))}
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. BST playground: insert, search, delete with the path animated.
// ------------------------------------------------------------------

type Anim = {
  kind: "insert" | "search" | "delete";
  path: number[];
  msgs: string[];
  final: string;
  step: number;
  pending: BstTree | null;
  hit: number | null;
};

const START_KEYS = [50, 30, 70, 20, 40, 60, 80, 35, 45, 65];

function bstDelete(t: BstTree, key: number): { tree: BstTree; path: number[]; msgs: string[]; final: string; hit: number | null } {
  const path: number[] = [];
  const msgs: string[] = [];
  let parent: number | null = null;
  let cur = t.root;
  while (cur !== null && t.nodes[cur].key !== key) {
    const k = t.nodes[cur].key;
    path.push(cur);
    msgs.push(`${key} ${key < k ? "<" : ">"} ${k}: go ${key < k ? "left" : "right"}.`);
    parent = cur;
    cur = key < k ? t.nodes[cur].left : t.nodes[cur].right;
  }
  if (cur === null) return { tree: t, path, msgs, final: `${key} is not in the tree: nothing to delete.`, hit: null };
  path.push(cur);
  const nodes = { ...t.nodes };
  const nd = nodes[cur];
  let root = t.root;
  const replace = (p: number | null, oldId: number, child: number | null) => {
    if (p === null) root = child;
    else if (nodes[p].left === oldId) nodes[p] = { ...nodes[p], left: child };
    else nodes[p] = { ...nodes[p], right: child };
  };
  if (nd.left !== null && nd.right !== null) {
    msgs.push(`Found ${key}. It has two children, so find its in-order successor: the smallest key in its right subtree.`);
    let sp = cur;
    let s = nd.right;
    path.push(s);
    msgs.push(`Step right once to ${nodes[s].key}…`);
    while (nodes[s].left !== null) {
      sp = s;
      s = nodes[s].left!;
      path.push(s);
      msgs.push(`…then left as far as possible: ${nodes[s].key}.`);
    }
    const succKey = nodes[s].key;
    nodes[cur] = { ...nodes[cur], key: succKey };
    if (sp === cur) nodes[cur] = { ...nodes[cur], right: nodes[s].right };
    else nodes[sp] = { ...nodes[sp], left: nodes[s].right };
    delete nodes[s];
    return {
      tree: { nodes, root, next: t.next },
      path,
      msgs,
      final: `Two children: copy the successor ${succKey} into ${key}'s node, then delete the successor (it has at most a right child). Order is preserved.`,
      hit: cur,
    };
  }
  const child = nd.left ?? nd.right;
  msgs.push(`Found ${key}.`);
  replace(parent, cur, child);
  delete nodes[cur];
  return {
    tree: { nodes, root, next: t.next },
    path,
    msgs,
    final: child === null ? `${key} was a leaf: just unlink it.` : `${key} had one child: splice that child (${t.nodes[child].key}) into its place.`,
    hit: child,
  };
}

export function BstPlayground() {
  const [tree, setTree] = useState<BstTree>(() => buildBst(START_KEYS));
  const [text, setText] = useState("42");
  const [anim, setAnim] = useState<Anim | null>(null);
  const busy = anim !== null && anim.step < anim.path.length;
  const value = Number.parseInt(text, 10);
  const valid = Number.isFinite(value) && value >= 0 && value <= 99;
  const size = Object.keys(tree.nodes).length;
  const lay = useMemo(() => layoutBinary(tree.nodes, tree.root), [tree]);
  const h = treeHeight(tree);

  useInterval(busy, 600, () => {
    if (!anim) return;
    if (anim.step + 1 >= anim.path.length) {
      if (anim.pending) setTree(anim.pending);
      setAnim({ ...anim, step: anim.path.length });
    } else setAnim({ ...anim, step: anim.step + 1 });
  });

  function start(a: Anim) {
    if (a.path.length === 0) {
      if (a.pending) setTree(a.pending);
      setAnim({ ...a, step: 0 });
    } else setAnim(a);
  }

  function insert(key: number) {
    if (size >= 31) {
      setAnim({ kind: "insert", path: [], msgs: [], final: "The tree is full for this demo (31 nodes). Delete some or reset.", step: 0, pending: null, hit: null });
      return;
    }
    const res = bstInsert(tree, key);
    const msgs = res.path.map((id) => {
      const k = tree.nodes[id].key;
      return key === k ? `${key} = ${k}: already in the tree.` : `${key} ${key < k ? "<" : ">"} ${k}: go ${key < k ? "left" : "right"}.`;
    });
    const last = res.path[res.path.length - 1];
    const final =
      res.id === null
        ? `${key} is already in the tree. (This BST keeps keys unique.)`
        : last === undefined
          ? `Empty tree: ${key} becomes the root.`
          : `Hit an empty spot: ${key} becomes the ${key < tree.nodes[last].key ? "left" : "right"} child of ${tree.nodes[last].key}. Cost: ${res.path.length} comparison${res.path.length === 1 ? "" : "s"}.`;
    start({ kind: "insert", path: res.path, msgs, final, step: 0, pending: res.id === null ? null : res.tree, hit: res.id });
  }

  function search(key: number) {
    const path: number[] = [];
    const msgs: string[] = [];
    let cur = tree.root;
    let found: number | null = null;
    while (cur !== null) {
      const k = tree.nodes[cur].key;
      path.push(cur);
      if (k === key) {
        msgs.push(`${key} = ${k}: found it.`);
        found = cur;
        break;
      }
      msgs.push(`${key} ${key < k ? "<" : ">"} ${k}: go ${key < k ? "left" : "right"}, skipping the whole ${key < k ? "right" : "left"} subtree.`);
      cur = key < k ? tree.nodes[cur].left : tree.nodes[cur].right;
    }
    const final = found !== null ? `Found ${key} after ${path.length} comparison${path.length === 1 ? "" : "s"} (height is ${h}).` : `Fell off the tree after ${path.length} comparisons: ${key} is not present.`;
    start({ kind: "search", path, msgs, final, step: 0, pending: null, hit: found });
  }

  function remove(key: number) {
    const res = bstDelete(tree, key);
    start({ kind: "delete", path: res.path, msgs: res.msgs, final: res.final, step: 0, pending: res.tree === tree ? null : res.tree, hit: res.hit });
  }

  const done = anim !== null && anim.step >= anim.path.length;
  const shownPath = anim ? anim.path.slice(0, Math.min(anim.step + 1, anim.path.length)) : [];
  const curId = anim && !done ? anim.path[anim.step] : null;

  const look = (id: number): NodeLook | undefined => {
    if (curId === id) return { fill: ROLE.active, stroke: ROLE.active, ring: ROLE.active };
    if (done && anim?.hit === id) return { fill: ROLE.done, stroke: ROLE.done, ring: ROLE.done, pop: anim.kind === "insert" };
    if (shownPath.includes(id)) return { fill: tint(ROLE.path, 0.6), stroke: ROLE.path };
    return undefined;
  };

  const narration = anim ? (done ? anim.final : anim.msgs[anim.step]) : "Type a key (0–99) and insert, search or delete it. Every decision discards one whole subtree.";

  return (
    <Figure
      title="BST playground"
      caption={
        <>
          Each comparison sends you left or right, so the cost of any operation is the length of one root-to-node path: <strong>O(h)</strong>. Try
          deleting a node with two children (like 30 or 50) to see the in-order successor trick, and search for a missing key to see where it would go.
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-[13px] font-medium text-zinc-700">
              Key
              <input
                type="number"
                min={0}
                max={99}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && valid && !busy) insert(value);
                }}
                className="w-20 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-sm text-zinc-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </label>
            <Button variant="primary" onClick={() => insert(value)} disabled={!valid || busy}>
              Insert
            </Button>
            <Button onClick={() => search(value)} disabled={!valid || busy}>
              Search
            </Button>
            <Button onClick={() => remove(value)} disabled={!valid || busy}>
              Delete
            </Button>
            <div className="flex-1" />
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                const have = new Set(Object.values(tree.nodes).map((n) => n.key));
                if (have.size >= 31) return;
                let k = Math.floor(Math.random() * 100);
                while (have.has(k)) k = Math.floor(Math.random() * 100);
                setText(String(k));
                insert(k);
              }}
            >
              Random insert
            </Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setTree(buildBst(START_KEYS));
                setAnim(null);
              }}
            >
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="Nodes n" value={size} />
            <Readout label="Height h" value={h} sub="edges on longest path" />
            <Readout label="Best possible h" value={size ? Math.ceil(Math.log2(size + 1)) - 1 : "—"} sub="⌈log₂(n+1)⌉ − 1" />
            <Readout label="Last op compares" value={anim ? Math.min(anim.step + 1, anim.path.length) : "—"} />
          </Readouts>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-3">
        <TreeSvg specs={lay.specs} edges={lay.edges} depth={lay.depth} minDepth={3} width={600} r={16} look={look} linkLook={(a, b) => (shownPath.includes(a) && shownPath.includes(b) ? { color: ROLE.path, width: 3.5 } : undefined)} ariaLabel="Binary search tree" />
      </div>
      <Legend
        className="mt-2"
        items={[
          { label: "Current comparison", color: ROLE.active, shape: "dot" },
          { label: "Path so far", color: ROLE.path, shape: "dot" },
          { label: "Found / inserted / replacement", color: ROLE.done, shape: "dot" },
        ]}
      />
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Balanced vs degenerate: same keys, different insertion order.
// ------------------------------------------------------------------

function medianOrder(lo: number, hi: number): number[] {
  // Breadth-first midpoints: inserting in this order builds a perfectly balanced tree.
  const out: number[] = [];
  const q: [number, number][] = [[lo, hi]];
  while (q.length) {
    const [a, b] = q.shift()!;
    if (a > b) continue;
    const m = (a + b) >> 1;
    out.push(m);
    q.push([a, m - 1], [m + 1, b]);
  }
  return out;
}

function compareCount(tree: BstTree, key: number): number | null {
  let d = 0;
  let cur = tree.root;
  while (cur !== null) {
    if (tree.nodes[cur].key === key) return d + 1;
    cur = key < tree.nodes[cur].key ? tree.nodes[cur].left : tree.nodes[cur].right;
    d++;
  }
  return null;
}

function GrowingTree({ keys, k, title, accent }: { keys: number[]; k: number; title: ReactNode; accent: string }) {
  const tree = buildBst(keys.slice(0, k));
  const n = keys.length;
  const lay = layoutBinary(tree.nodes, tree.root);
  const h = treeHeight(tree);
  const W = 400;
  const hSpacing = (W - 40) / Math.max(1, n - 1);
  const levelGap = Math.min(54, 280 / Math.max(1, lay.depth));
  const r = Math.max(6, Math.min(15, levelGap * 0.42, hSpacing * 0.9));
  const specs = r < 10 ? lay.specs.map((s) => ({ ...s, label: "" })) : lay.specs;
  const lastId = k > 0 ? idOfKey(tree, keys[k - 1]) : null;
  const maxKey = n;
  const depthOfMax = compareCount(tree, maxKey);
  return (
    <div className="min-w-0 rounded-xl border border-zinc-200 p-3" style={{ borderTop: `3px solid ${accent}` }}>
      <div className="mb-1 text-[13px] font-semibold text-zinc-800">{title}</div>
      <p className="mb-2 truncate font-mono text-[11px] text-zinc-500">
        order:{" "}
        {keys.map((x, i) => (
          <span key={i} className={i < k ? "font-semibold text-zinc-800" : ""}>
            {x}
            {i < n - 1 ? ", " : ""}
          </span>
        ))}
      </p>
      <TreeSvg
        specs={specs}
        edges={lay.edges}
        depth={lay.depth}
        width={W}
        levelGap={levelGap}
        r={r}
        padX={20}
        padTop={20}
        padBottom={14}
        look={(id) => (id === lastId ? { fill: accent, stroke: accent, pop: true } : { fill: tint(accent, 0.8), stroke: accent })}
        ariaLabel="Binary search tree built from the insertion order"
      />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Readout label="Height" value={k ? h : "—"} color={accent} />
        <Readout label={`Compares to find ${maxKey}`} value={depthOfMax ?? "—"} />
      </div>
    </div>
  );
}

export function BalancedVsDegenerate() {
  const [n, setN] = useState(15);
  const [k, setK] = useState(15);
  const [mode, setMode] = useState<"random" | "balanced">("random");
  const [seed, setSeed] = useState(4);
  const [playing, setPlaying] = useState(false);
  const sorted = useMemo(() => Array.from({ length: n }, (_, i) => i + 1), [n]);
  const other = useMemo(() => (mode === "balanced" ? medianOrder(1, n) : shuffle(mulberry32(seed), sorted)), [mode, n, seed, sorted]);

  useInterval(playing, 380, () => {
    if (k >= n) setPlaying(false);
    else setK(k + 1);
  });

  return (
    <Figure
      title="Same keys, different order, very different trees"
      caption={
        <>
          Both trees receive the keys 1…n. Inserting them <strong>in sorted order</strong> sends every key right, so the BST degenerates into a linked
          list of height n − 1 and search becomes O(n). A random order usually lands within a small factor of the optimum (expected height is O(log n));
          inserting medians first gives the perfect ⌈log₂(n+1)⌉ − 1. Self-balancing trees (AVL, red-black) keep the right-hand shape automatically.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider
              label="Number of keys n"
              value={n}
              min={3}
              max={31}
              step={1}
              onChange={(v) => {
                setN(v);
                setK(v);
                setPlaying(false);
              }}
            />
            <Slider label="Keys inserted so far" value={Math.min(k, n)} min={0} max={n} step={1} onChange={(v) => {
                setK(v);
                setPlaying(false);
              }} />
          </ControlGrid>
          <div className="flex flex-wrap items-end gap-3">
            <Segmented
              label="Right-hand order"
              size="sm"
              value={mode}
              onChange={setMode}
              options={[
                { value: "random", label: "Random" },
                { value: "balanced", label: "Medians first" },
              ]}
            />
            <div className="flex-1" />
            {mode === "random" && (
              <Button variant="ghost" onClick={() => setSeed(newSeed())}>
                Reshuffle
              </Button>
            )}
            <Button
              variant="primary"
              onClick={() => {
                setK(0);
                setPlaying(true);
              }}
            >
              Insert one by one ▶
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <GrowingTree keys={sorted} k={Math.min(k, n)} title="Sorted insertion order" accent={C.red} />
        <GrowingTree keys={other} k={Math.min(k, n)} title={mode === "random" ? "Random insertion order" : "Medians first"} accent={C.blue} />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Validate a BST with min/max bounds. Edit node values to break it.
// ------------------------------------------------------------------

type Preset = "valid" | "trapLeft" | "trapDeep";
const PRESETS: Record<Preset, Nested> = {
  valid: [50, [30, [20], [40, [35], [45]]], [70, [60], [80]]],
  trapLeft: [50, [30, [20], [40]], [70, [45], [80]]],
  trapDeep: [50, [30, [20], [40, [35], [55]]], [70, [60], [80]]],
};

const VALID_CODE = `def is_valid_bst(node, lo=float("-inf"), hi=float("inf")):
    if node is None:
        return True
    if not (lo < node.val < hi):
        return False
    return (is_valid_bst(node.left, lo, node.val) and
            is_valid_bst(node.right, node.val, hi))`;

type VFrame = { cur: number | null; bounds: Record<number, [number, number]>; bad: number | null; line: number[]; msg: string };

function validateFrames(t: BstTree): { frames: VFrame[]; ok: boolean } {
  const frames: VFrame[] = [];
  const bounds: Record<number, [number, number]> = {};
  let bad: number | null = null;
  const rec = (id: number | null, lo: number, hi: number): boolean => {
    if (id === null) return true;
    const k = t.nodes[id].key;
    bounds[id] = [lo, hi];
    const ok = lo < k && k < hi;
    if (!ok) bad = id;
    frames.push({
      cur: id,
      bounds: { ...bounds },
      bad,
      line: ok ? [4, 6] : [4, 5],
      msg: ok
        ? `${k} must lie in (${inf(lo)}, ${inf(hi)}): it does ✓. Its left subtree inherits (${inf(lo)}, ${k}), its right subtree (${k}, ${inf(hi)}).`
        : `${k} must lie in (${inf(lo)}, ${inf(hi)}): it does not ✗. Return False.`,
    });
    if (!ok) return false;
    return rec(t.nodes[id].left, lo, k) && rec(t.nodes[id].right, k, hi);
  };
  const ok = rec(t.root, -Infinity, Infinity);
  frames.push({
    cur: null,
    bounds: { ...bounds },
    bad,
    line: ok ? [6, 7] : [5],
    msg: ok ? "Every node fit its inherited interval: this is a valid BST. O(n) time, O(h) stack." : "False short-circuits all the way up (the `and` stops early): not a BST.",
  });
  return { frames, ok };
}

function naiveCheck(t: BstTree): boolean {
  return Object.values(t.nodes).every((nd) => (nd.left === null || t.nodes[nd.left].key < nd.key) && (nd.right === null || t.nodes[nd.right].key > nd.key));
}

export function ValidateBst() {
  const [preset, setPreset] = useState<Preset>("trapDeep");
  const [tree, setTree] = useState<BstTree>(() => fromNested(PRESETS.trapDeep));
  const [sel, setSel] = useState<number | null>(null);
  const { frames, ok } = useMemo(() => validateFrames(tree), [tree]);
  const st = useStepper(frames.length, { interval: 900 });
  const f = frames[st.i];
  const naive = naiveCheck(tree);
  const lay = useMemo(() => layoutBinary(tree.nodes, tree.root), [tree]);
  const ino = inorderIds(tree);
  const firstDrop = ino.findIndex((id, i) => i > 0 && tree.nodes[ino[i - 1]].key >= tree.nodes[id].key);

  const look = (id: number): NodeLook | undefined => {
    const ring = sel === id ? C.violet : undefined;
    if (f.bad === id) return { fill: C.red, stroke: C.red, ring: ring ?? C.red };
    if (f.cur === id) return { fill: ROLE.active, stroke: ROLE.active, ring };
    if (f.bounds[id]) return { fill: tint(ROLE.done, 0.6), stroke: ROLE.done, ring };
    return ring ? { ring } : undefined;
  };

  return (
    <Figure
      title="Find the bug: validating a BST"
      caption={
        <>
          The tempting check, “every left child is smaller and every right child is bigger”, only looks one level down. A BST needs every node to
          respect <em>all</em> of its ancestors, so each recursive call carries the interval it must fall in. Click a node and drag its value slider to
          break or repair the tree; the trace updates live.
        </>
      }
      controls={
        <div className="space-y-4">
          <StepControls stepper={st} />
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Segmented
              label="Tree"
              size="sm"
              value={preset}
              onChange={(v) => {
                setPreset(v);
                setTree(fromNested(PRESETS[v]));
                setSel(null);
                st.reset();
              }}
              options={[
                { value: "valid", label: "Valid" },
                { value: "trapLeft", label: "Trap A" },
                { value: "trapDeep", label: "Trap B" },
              ]}
            />
          </div>
          <Slider
            label={sel === null ? "Click a node to edit its value" : `Value of the selected node`}
            value={sel === null ? 50 : tree.nodes[sel].key}
            min={1}
            max={99}
            step={1}
            disabled={sel === null}
            onChange={(v) => {
              if (sel === null) return;
              setTree({ ...tree, nodes: { ...tree.nodes, [sel]: { ...tree.nodes[sel], key: v } } });
              st.reset();
            }}
          />
          <Readouts cols={3}>
            <Readout label="Parent-child check" value={naive ? "valid" : "invalid"} color={naive === ok ? ROLE.done : C.red} sub={naive === ok ? "agrees" : "wrong!"} />
            <Readout label="Min/max bounds" value={ok ? "valid" : "invalid"} color={ROLE.done} sub="correct" />
            <Readout label="In-order increasing?" value={firstDrop < 0 ? "yes" : "no"} sub="equivalent test" />
          </Readouts>
        </div>
      }
    >
      <Narration>{f.msg}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
        <div className="min-w-0 space-y-3">
          <TreeSvg
            specs={lay.specs}
            edges={lay.edges}
            depth={lay.depth}
            minDepth={3}
            width={560}
            look={look}
            onNodeClick={(id) => setSel(sel === id ? null : id)}
            badge={(id) => (f.bounds[id] ? { text: `(${inf(f.bounds[id][0])}, ${inf(f.bounds[id][1])})`, pos: "below", color: f.bad === id ? C.red : C.text } : undefined)}
            ariaLabel="Binary tree being validated with min and max bounds"
          />
          <ChipList
            title="In-order sequence (must strictly increase)"
            items={ino.map((id, i) => ({ key: id, label: tree.nodes[id].key, color: i === firstDrop || i === firstDrop - 1 ? C.red : ROLE.idle, strong: i === firstDrop }))}
          />
        </div>
        <CodeTrace code={VALID_CODE} line={f.line} title="Bounds check" />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Lowest common ancestor in a BST: click two nodes.
// ------------------------------------------------------------------

const LCA_TREE = buildBst([40, 20, 60, 10, 30, 50, 70, 5, 15, 25, 35, 45, 55, 65, 75]);

const LCA_CODE = `def lca_bst(root, p, q):
    node = root
    while node:
        if p < node.val and q < node.val:
            node = node.left
        elif p > node.val and q > node.val:
            node = node.right
        else:
            return node  # p and q split here`;

type LFrame = { cur: number; line: number[]; msg: string; done: boolean };

function lcaFrames(t: BstTree, p: number, q: number): LFrame[] {
  const frames: LFrame[] = [];
  let cur = t.root;
  while (cur !== null) {
    const k = t.nodes[cur].key;
    if (p < k && q < k) {
      frames.push({ cur, line: [4, 5], msg: `${p} and ${q} are both < ${k}: both live in the left subtree, so the LCA does too.`, done: false });
      cur = t.nodes[cur].left;
    } else if (p > k && q > k) {
      frames.push({ cur, line: [6, 7], msg: `${p} and ${q} are both > ${k}: go right.`, done: false });
      cur = t.nodes[cur].right;
    } else {
      frames.push({
        cur,
        line: [8, 9],
        msg: p === k || q === k ? `${k} is one of the two nodes and the other is below it, so ${k} is the LCA.` : `${p} and ${q} fall on different sides of ${k}: the paths split here, so ${k} is the lowest common ancestor.`,
        done: true,
      });
      break;
    }
  }
  return frames;
}

function ancestors(t: BstTree, key: number): number[] {
  const out: number[] = [];
  let cur = t.root;
  while (cur !== null) {
    out.push(cur);
    if (t.nodes[cur].key === key) break;
    cur = key < t.nodes[cur].key ? t.nodes[cur].left : t.nodes[cur].right;
  }
  return out;
}

export function LcaExplorer() {
  const t = LCA_TREE;
  const [sel, setSel] = useState<number[]>([25, 35]);
  const [showPaths, setShowPaths] = useState(true);
  const ready = sel.length === 2;
  const frames = useMemo(() => (ready ? lcaFrames(t, sel[0], sel[1]) : []), [t, ready, sel]);
  const st = useStepper(Math.max(1, frames.length), { interval: 900 });
  const f = ready ? frames[st.i] : null;
  const lay = useMemo(() => layoutBinary(t.nodes, t.root), [t]);
  const pathP = ready ? ancestors(t, sel[0]) : [];
  const pathQ = ready ? ancestors(t, sel[1]) : [];
  const walked = ready ? frames.slice(0, st.i + 1).map((x) => x.cur) : [];

  function click(id: number) {
    const k = t.nodes[id].key;
    if (sel.length === 2 || sel.includes(k)) setSel([k]);
    else setSel([...sel, k]);
    st.reset();
  }

  const look = (id: number): NodeLook | undefined => {
    const k = t.nodes[id].key;
    const isSel = sel.includes(k);
    if (f && f.done && f.cur === id) return { fill: ROLE.done, stroke: ROLE.done, ring: isSel ? C.violet : ROLE.done };
    if (f && f.cur === id) return { fill: ROLE.active, stroke: ROLE.active, ring: isSel ? C.violet : undefined };
    if (isSel) return { fill: tint(C.violet, 0.65), stroke: C.violet, ring: C.violet };
    if (walked.includes(id)) return { fill: tint(ROLE.active, 0.75), stroke: ROLE.active };
    return undefined;
  };

  return (
    <Figure
      title="Lowest common ancestor: follow both keys until they split"
      caption={
        <>
          Click any two nodes (violet). In a BST the LCA is the first node on the way down where the two keys stop going the same direction, found in
          O(h) without ever visiting either subtree fully. The faint lines show each key’s root path; the LCA is where they diverge.
        </>
      }
      controls={
        <div className="space-y-4">
          {ready ? <StepControls stepper={st} /> : <p className="text-[13px] text-zinc-600">Pick a second node.</p>}
          <Toggle label="Show both root-to-node paths" checked={showPaths} onChange={setShowPaths} />
        </div>
      }
    >
      <Narration>{f ? f.msg : `Selected ${sel[0]}. Click one more node.`}</Narration>
      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
        <TreeSvg
          specs={lay.specs}
          edges={lay.edges}
          depth={lay.depth}
          width={560}
          r={16}
          look={look}
          onNodeClick={click}
          badge={(id) => (f && f.done && f.cur === id ? { text: "LCA", color: C.green, pos: "above" } : undefined)}
          linkLook={(a, b) => {
            if (walked.includes(a) && walked.includes(b)) return { color: ROLE.active, width: 3.5 };
            if (showPaths && pathP.includes(a) && pathP.includes(b)) return { color: C.violet, width: 2.5, dash: "5 4" };
            if (showPaths && pathQ.includes(a) && pathQ.includes(b)) return { color: C.violet, width: 2.5, dash: "5 4" };
            return undefined;
          }}
          ariaLabel="Binary search tree for lowest common ancestor queries"
        />
        <CodeTrace code={LCA_CODE} line={f ? f.line : []} title="LCA in a BST" />
      </div>
    </Figure>
  );
}
