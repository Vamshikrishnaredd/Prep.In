import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { BellmanFordRounds, DijkstraWalkthrough, GridSearchCompare, NegativeEdgeBreaksDijkstra } from "./widgets/shortest-paths";

const DIJKSTRA = `import heapq

def dijkstra(graph, src):
    """graph: {u: [(v, w), ...]} with every w >= 0. Returns (dist, parent)."""
    dist = {u: float("inf") for u in graph}
    parent = {src: None}
    dist[src] = 0
    pq = [(0, src)]                      # min-heap of (distance, node)
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:                  # stale entry: a better one was already processed
            continue
        for v, w in graph[u]:
            nd = d + w
            if nd < dist[v]:             # relax edge u -> v
                dist[v] = nd
                parent[v] = u
                heapq.heappush(pq, (nd, v))
    return dist, parent

def path_to(parent, t):
    out = []
    while t is not None:
        out.append(t)
        t = parent.get(t)
    return out[::-1]                     # check dist[t] < inf first if t may be unreachable
`;

const BELLMAN = `def bellman_ford(n, edges, src):
    """edges: list of (u, v, w); w may be negative. Nodes are 0..n-1."""
    dist = [float("inf")] * n
    parent = [None] * n
    dist[src] = 0
    for _ in range(n - 1):               # a shortest path has at most n-1 edges
        changed = False
        for u, v, w in edges:
            if dist[u] + w < dist[v]:    # inf + w is never < anything finite
                dist[v] = dist[u] + w
                parent[v] = u
                changed = True
        if not changed:                  # early exit: already converged
            break
    for u, v, w in edges:                # one more pass: any improvement = negative cycle
        if dist[u] + w < dist[v]:
            raise ValueError("negative cycle reachable from src")
    return dist, parent
`;

export default function Lesson() {
  return (
    <>
      <Lead>
        Shortest paths are one idea with several engines. The idea is <strong>relaxation</strong>: if going through u makes the trip to v cheaper, update v. Dijkstra picks the
        order of relaxations greedily with a priority queue, Bellman-Ford just repeats everything, and A* adds a hint about where the goal is. Knowing which engine fits
        which graph is exactly what interviewers probe.
      </Lead>

      <Section id="dijkstra" title="Relaxation and Dijkstra" eyebrow="Basics">
        <p>
          Keep a tentative distance <Tex>{String.raw`d[v]`}</Tex> for every node (start: 0 at the source, ∞ elsewhere). Relaxing the edge <Tex>{String.raw`u \to v`}</Tex> of weight{" "}
          <Tex>w</Tex> asks whether the route through u is an improvement:
        </p>
        <Formula
          tex={String.raw`d[v] \leftarrow \min\bigl(d[v],\; d[u] + w(u,v)\bigr)`}
          label="Relaxation"
          where={[
            ["d[u]", "best known cost to reach u"],
            ["w(u,v)", "cost of the edge from u to v"],
          ]}
        />
        <p>
          Dijkstra&apos;s rule: always process the unsettled node with the <em>smallest</em> tentative distance. Because every weight is non-negative, no later path can sneak in
          below it, so that distance is final the moment the node is popped. A min-heap makes &ldquo;find the smallest&rdquo; cheap.
        </p>
        <DijkstraWalkthrough />
        <Callout kind="intuition" title="Why greedy is safe">
          Suppose u is popped with distance 7. Any other route to u must leave the settled region through some node still in the queue, whose key is at least 7, and then
          add a non-negative amount. So nothing can beat 7. Negative edges are the only thing that breaks this argument.
        </Callout>
        <QuickCheck
          question="In the walkthrough, the heap can hold two entries for the same node (for example B with keys 4 and 3). What happens to the stale one?"
          options={[
            "It is removed from the heap the moment the better entry is pushed",
            "It stays in the heap and is skipped when popped, because its key exceeds dist[node]",
            "It forces a re-run of Dijkstra from the source",
            "It is processed normally and corrupts the answer",
          ]}
          answer={1}
          explanation="Python's heapq has no decrease-key. The standard trick is lazy deletion: push a fresh (smaller) entry and ignore any popped entry whose distance is larger than the current dist. This is why the heap can hold up to E entries and the total cost is O(E log E) = O(E log V)."
        />
      </Section>

      <Section id="negative-edges" title="Where Dijkstra breaks" eyebrow="Pitfalls">
        <p>
          The settled-means-final promise needs non-negative weights. With a negative edge, a node can be popped, locked in, and <em>later</em> be reachable more cheaply
          through a node that was still waiting. Plain Dijkstra never revisits it.
        </p>
        <NegativeEdgeBreaksDijkstra />
        <Callout kind="pitfall" title="The re-insertion patch is not a fix">
          Letting settled nodes re-enter the queue repairs this small example, and it is correct whenever there is no negative cycle. But nodes can be processed
          exponentially many times in the worst case, and with a negative cycle it never terminates. Adding a constant to every edge to make them positive does not work
          either: paths with more edges get penalised more, so the shortest path itself changes.
        </Callout>
      </Section>

      <Section id="bellman-ford" title="Bellman-Ford: negative edges and cycle detection" eyebrow="Intermediate">
        <p>
          Bellman-Ford drops the cleverness. Relax <em>every</em> edge, repeat. After round k, every node whose shortest path uses at most k edges is correct. A shortest path
          (with no cycle) has at most <Tex>{String.raw`V-1`}</Tex> edges, so <Tex>{String.raw`V-1`}</Tex> rounds suffice. If a V-th round still improves something, a negative cycle
          must be reachable, because only a cycle can keep shaving the cost.
        </p>
        <BellmanFordRounds />
        <QuickCheck
          question="A graph has 6 nodes. Bellman-Ford from s runs 6 full rounds and the 6th round still lowers some distance. What does that tell you?"
          options={[
            "The code has a bug; this cannot happen",
            "Some distances are only approximate and need one more round",
            "A negative cycle is reachable from s, so shortest distances are undefined for the nodes it affects",
            "The graph must be disconnected",
          ]}
          answer={2}
          explanation="Without a negative cycle, every shortest path has at most V-1 = 5 edges, so round 5 already finalises all distances and round 6 changes nothing. An improvement in round V proves a reachable negative cycle. Note it only detects cycles reachable from the source."
        />
      </Section>

      <Section id="code" title="The code interviewers expect" eyebrow="Implementation">
        <CodeBlock code={DIJKSTRA} lang="python" title="dijkstra.py (heapq, lazy deletion)" />
        <CodeBlock code={BELLMAN} lang="python" title="bellman_ford.py (with negative-cycle check)" />
        <p>
          Dijkstra with a binary heap costs <Tex>{String.raw`O((V+E)\log V)`}</Tex>: each edge pushes at most one entry (<Tex>{String.raw`O(\log E)=O(\log V)`}</Tex> each), and each
          entry is popped once. Bellman-Ford is <Tex>{String.raw`O(VE)`}</Tex> time and <Tex>O(V)</Tex> extra space, much slower but more general. To recover an actual route,
          follow <code>parent</code> pointers back from the target.
        </p>
      </Section>

      <Section id="choosing" title="Choosing the right algorithm" eyebrow="Advanced">
        <CompareTable
          caption="Single-source unless noted. V nodes, E edges."
          head={["Algorithm", "Edge weights", "Time", "Use it when"]}
          rows={[
            ["BFS", "Unweighted (all equal)", "O(V + E)", "Fewest hops; grids and word ladders"],
            ["Dijkstra", "Non-negative", "O((V + E) log V)", "Road networks, latency, any positive costs"],
            ["Bellman-Ford", "Any, negative allowed", "O(V · E)", "Negative edges; detect negative cycles (arbitrage)"],
            ["A*", "Non-negative + admissible heuristic", "Depends on heuristic; worst case like Dijkstra", "One source to one target with a good distance estimate"],
            ["Floyd-Warshall", "Any, no negative cycles", "O(V³)", "All pairs on small dense graphs (V up to a few hundred)"],
          ]}
        />
        <p>
          A* is Dijkstra with the queue ordered by <Tex>{String.raw`f(v) = g(v) + h(v)`}</Tex>, where g is the cost so far and h estimates the cost remaining. It stays optimal if h
          never overestimates (admissible; consistent is even better). With <Tex>{String.raw`h=0`}</Tex> it is exactly Dijkstra. Try all three on a grid with mud:
        </p>
        <GridSearchCompare />
        <Callout kind="tip" title="Rule of thumb">
          Unweighted: BFS. Weighted and non-negative: Dijkstra. Negative edges: Bellman-Ford. One target and coordinates available: A*. Every pair: Floyd-Warshall, or
          Dijkstra from each node if the graph is sparse.
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Relaxation is the primitive", body: "d[v] = min(d[v], d[u] + w). Every shortest-path algorithm is a strategy for ordering relaxations." },
            { title: "Dijkstra = greedy + min-heap", body: "Pop the smallest tentative distance, lock it, relax its edges. Needs w ≥ 0. O((V+E) log V). Skip stale heap entries." },
            { title: "Negative edge, negative answer", body: "Use Bellman-Ford: V-1 rounds over all edges, O(VE). A V-th improving round means a reachable negative cycle." },
            { title: "BFS only for equal weights", body: "On a weighted graph BFS minimises hops, not cost (it wades through mud). Dijkstra minimises cost." },
            { title: "A* adds a goal-directed hint", body: "Order by g + h with an admissible h. It expands far fewer nodes than Dijkstra and is still optimal." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why can't Dijkstra handle negative edge weights?",
            a: "Its correctness rests on the claim that the node popped with the smallest key can no longer be improved, since any other route adds non-negative cost. A negative edge lets a longer-looking route become cheaper later, after the node was already settled, and Dijkstra never revisits settled nodes. Use Bellman-Ford instead.",
          },
          {
            level: "Easy",
            q: "What is the time complexity of Dijkstra with a binary heap, and why?",
            a: "O((V + E) log V). Each edge relaxation may push one heap entry costing O(log V), and each entry is popped once. With lazy deletion the heap holds at most E entries, and log E = O(log V). An array-based version is O(V²), which can win on very dense graphs; a Fibonacci heap gives O(E + V log V).",
          },
          {
            level: "Medium",
            q: "Python's heapq has no decrease-key. How do you implement Dijkstra anyway?",
            a: "Push a new (smaller distance, node) entry whenever you improve a node, and when popping, skip any entry whose distance is greater than dist[node]. The stale entries are harmless and are discarded as they surface.",
          },
          {
            level: "Medium",
            q: "How does Bellman-Ford detect a negative cycle, and what are its limits?",
            a: "Run V-1 rounds of relaxing all edges, then one more. If any edge still relaxes, there is a negative cycle reachable from the source. It only sees cycles reachable from the source, and the affected distances are -∞ rather than any finite number. To find a cycle anywhere, start from a virtual source connected to all nodes with weight 0.",
          },
          {
            level: "Medium",
            q: "A grid has cells with different movement costs. Is BFS enough?",
            a: "No. BFS finds the path with the fewest moves, which is optimal only when every move costs the same. With varying costs use Dijkstra (or A* if you have a target and a heuristic). A common trick for tiny integer weights is to split an edge of weight k into k unit edges, but that blows up the graph for large weights.",
          },
          {
            level: "Hard",
            q: "When is A* guaranteed to return an optimal path, and how does it relate to Dijkstra?",
            a: "When the heuristic h is admissible (never overestimates the true remaining cost), tree-search A* is optimal; with a consistent heuristic (h(u) ≤ w(u,v) + h(v)) it is optimal with a closed set and never reopens nodes. A* is Dijkstra with edge weights reweighted by the heuristic, and h = 0 recovers Dijkstra. Manhattan distance is consistent on a 4-connected grid whose cheapest step costs 1.",
          },
        ]}
      />
    </>
  );
}
