import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AdjacencyViews, GridSearch, IslandCounter, KahnTopoSort } from "./widgets/graphs-bfs-dfs";

export default function GraphsBfsDfs() {
  return (
    <>
      <Lead>
        <p>
          A huge share of interview problems are graph searches in disguise: grids, word ladders, course prerequisites, friend networks, dependency
          builds. Two traversals do nearly all the work. <strong>BFS</strong> explores in rings of increasing distance and finds shortest paths in
          unweighted graphs; <strong>DFS</strong> dives as deep as it can and backs up, which is what you want for cycles, components and ordering.
          After this page you will pick the right representation, write both traversals from memory, and recognise topological sort and flood fill on
          sight.
        </p>
      </Lead>

      <Section id="representation" title="Vertices, edges and how to store them" eyebrow="Basics">
        <p>
          A graph is a set of <strong>vertices</strong> V joined by <strong>edges</strong> E, which can be directed (a follows b) or undirected (a and b
          are friends), and weighted or not. A node’s <strong>degree</strong> is its number of edges. A graph is <strong>sparse</strong> when E is
          closer to V than to V², which describes almost every real network.
        </p>
        <AdjacencyViews />
        <CompareTable
          head={["", "Adjacency list", "Adjacency matrix", "Edge list"]}
          rows={[
            ["Memory", "O(V + E)", "O(V²)", "O(E)"],
            ["Is u–v an edge?", "O(deg u)", "O(1)", "O(E)"],
            ["Iterate neighbours of u", "O(deg u)", "O(V)", "O(E)"],
            ["Full BFS/DFS", "O(V + E)", "O(V²)", "Convert first"],
            ["Use it for", "Default choice; sparse graphs", "Dense graphs, Floyd–Warshall, bitset tricks", "Kruskal, Bellman–Ford, input format"],
          ]}
        />
        <CodeBlock
          title="Build an adjacency list from an edge list"
          code={`from collections import defaultdict

graph = defaultdict(list)
for u, v in edges:
    graph[u].append(v)
    graph[v].append(u)      # leave this out for a directed graph

# Grids are implicit graphs: neighbours are computed, never stored
def neighbors(grid, r, c):
    for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
        nr, nc = r + dr, c + dc
        if 0 <= nr < len(grid) and 0 <= nc < len(grid[0]) and grid[nr][nc] != "#":
            yield nr, nc`}
        />
      </Section>

      <Section id="bfs-dfs" title="BFS vs DFS on the same maze" eyebrow="Core">
        <p>
          Both visit every reachable vertex once and look at every edge once (twice if undirected), so both are <Tex>{String.raw`O(V + E)`}</Tex>. The
          difference is the order, and that order comes entirely from the container: a <strong>queue</strong> (first in, first out) or a{" "}
          <strong>stack</strong> (last in, first out, often the call stack).
        </p>
        <GridSearch />
        <Callout kind="intuition">
          <p>
            Why is BFS’s first arrival the shortest path? It processes every vertex at distance d before any at distance d + 1 (the queue only ever holds
            two consecutive distances, as the chips above show). So when the goal is first discovered, no shorter route can still be waiting in the
            queue. This only holds when every edge costs the same; with weights you need Dijkstra.
          </p>
        </Callout>
        <QuickCheck
          question="A BFS marks a cell as visited when it is popped from the queue rather than when it is pushed. What happens?"
          options={[
            "It returns wrong (too long) distances",
            "Distances stay correct, but a cell can be enqueued many times, inflating the queue to O(E)",
            "It turns into DFS",
            "It never terminates on graphs with cycles",
          ]}
          answer={1}
          explanation={
            <>
              Entries still leave the queue in nondecreasing distance, so the first pop of each cell carries its true distance, and later pops are skipped.
              But every neighbour that sees an unvisited cell enqueues it again, so the queue can hold one entry per edge. Mark when you push.
            </>
          }
        />
        <SubHeading>DFS without recursion</SubHeading>
        <p>
          Python’s default recursion limit is 1,000 frames, and a 100×100 grid can produce a 10,000-deep DFS. Use an explicit stack. Marking on pop (and
          skipping stale duplicates) reproduces the exact recursive visiting order:
        </p>
        <CodeBlock
          title="Iterative DFS"
          code={`def dfs_iterative(graph, start):
    seen, stack, order = set(), [start], []
    while stack:
        u = stack.pop()
        if u in seen:
            continue                  # stale duplicate
        seen.add(u)
        order.append(u)
        for v in reversed(graph[u]):  # so neighbours pop in list order
            if v not in seen:
                stack.append(v)
    return order`}
        />
        <CompareTable
          head={["Need", "Use", "Why"]}
          rows={[
            ["Fewest edges from s (unweighted)", "BFS", "Layers = distances"],
            ["Multi-source spreading (rotting oranges, fire, distance to nearest)", "BFS seeded with every source", "All sources form layer 0"],
            ["Connected components, flood fill", "Either", "Both reach the whole component"],
            ["Cycle detection in a directed graph", "DFS with three colours", "A back edge to a gray (in-progress) node = cycle"],
            ["Topological order", "Kahn (BFS on in-degrees) or DFS finish order", "Both are O(V + E)"],
            ["All paths / combinations", "DFS + backtracking", "Explores one path at a time with O(depth) memory"],
          ]}
        />
      </Section>

      <Section id="toposort" title="Topological sort: order with dependencies" eyebrow="Core">
        <p>
          A <strong>topological order</strong> lists the vertices of a directed graph so that every edge points forward. It exists exactly when the graph
          has no directed cycle (a <strong>DAG</strong>). Build systems, course planning, spreadsheet recalculation and task schedulers all need one.
        </p>
        <KahnTopoSort />
        <p>
          The DFS alternative: a vertex finishes only after everything reachable from it has finished, so the <em>reverse</em> of the finishing order is
          topological. Three colours detect cycles: meeting a gray vertex (still on the recursion stack) means you have found a back edge.
        </p>
        <CodeBlock
          title="Topological sort by DFS, with cycle detection"
          code={`def topo_dfs(n, graph):
    WHITE, GRAY, BLACK = 0, 1, 2
    color, order = [WHITE] * n, []
    def visit(u):
        color[u] = GRAY                 # on the current path
        for v in graph[u]:
            if color[v] == GRAY:
                raise ValueError("cycle")   # back edge
            if color[v] == WHITE:
                visit(v)
        color[u] = BLACK                # finished
        order.append(u)
    for u in range(n):
        if color[u] == WHITE:
            visit(u)
    return order[::-1]                  # reverse finishing order`}
          highlightLines={[7, 8]}
        />
        <Callout kind="pitfall">
          <p>
            A plain “visited” set is not enough to detect cycles in a <em>directed</em> graph: reaching an already-finished (black) vertex through a
            different route is fine (a diamond A→B→D, A→C→D), while reaching a gray one is a cycle. In an <em>undirected</em> graph the test is different
            again: any visited neighbour other than your parent closes a cycle.
          </p>
        </Callout>
      </Section>

      <Section id="components" title="Connected components and flood fill" eyebrow="In practice">
        <p>
          Run a traversal from every vertex that is not yet visited; each run discovers exactly one connected component. On a grid this is the famous
          “number of islands”. The total cost is still <Tex>{String.raw`O(V + E)`}</Tex> because each vertex is flooded once, no matter how many runs
          start.
        </p>
        <IslandCounter />
        <p>
          When edges arrive over time (“are a and b connected yet?”), re-running BFS per query is too slow. A <strong>union-find</strong> (disjoint set
          union) structure answers each union or query in nearly constant amortized time; see the last interview question.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Representation", body: "Adjacency list (dict of lists): O(V + E) memory. Matrix: O(V²), O(1) edge test, only for dense graphs." },
            { title: "BFS", body: "Queue; mark on push; layer by layer. Shortest paths in unweighted graphs. Multi-source: seed all sources." },
            { title: "DFS", body: "Stack or recursion; dives then backtracks. Components, cycles (3 colours), topological order, path enumeration." },
            { title: "Cost", body: "Both O(V + E) time, O(V) memory. Watch Python's recursion limit: go iterative for big grids." },
            { title: "Topological sort", body: "Kahn: repeatedly take in-degree-0 vertices. Fewer than V output ⇒ cycle. DFS: reverse finishing order." },
            { title: "Grids", body: "Cells are vertices, 4 neighbours are edges. Mark visited in place (sink the island) to save memory." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "When do you choose BFS over DFS, and vice versa?",
            a: (
              <p>
                BFS when distance in edges matters: shortest path in an unweighted graph or grid, minimum number of moves, level-by-level processing,
                nearest X. DFS when you need to explore structure: connected components, cycle detection, topological order, path existence, or
                enumerating all paths/combinations with backtracking. Both are <Tex>{String.raw`O(V + E)`}</Tex>; BFS memory is the widest frontier, DFS
                memory is the deepest path.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Rotting oranges: every minute, rotten oranges rot their 4 neighbours. How many minutes until none are fresh (or −1)?",
            a: (
              <>
                <p>
                  Multi-source BFS: start the queue with <em>all</em> rotten oranges at time 0 and process it one layer per minute.{" "}
                  <Tex>{String.raw`O(rows \times cols)`}</Tex>.
                </p>
                <CodeBlock
                  code={`from collections import deque

def oranges_rotting(grid):
    rows, cols = len(grid), len(grid[0])
    q = deque((r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2)
    fresh = sum(row.count(1) for row in grid)
    minutes = 0
    while q and fresh:
        for _ in range(len(q)):                 # one minute = one BFS layer
            r, c = q.popleft()
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Course schedule: given prerequisite pairs, can all courses be finished?",
            a: (
              <p>
                Only if the prerequisite graph has no directed cycle. Run Kahn’s algorithm (as in the figure) and check that all n courses were output, or
                run the three-colour DFS and look for a back edge. Both are <Tex>{String.raw`O(V + E)`}</Tex>. The follow-up “return an order” is the
                topological order itself.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Is an undirected graph bipartite?",
            a: (
              <>
                <p>
                  Try to 2-colour it with BFS: neighbours get the opposite colour, and a neighbour with the <em>same</em> colour proves an odd cycle. Loop
                  over all start vertices to cover every component. <Tex>{String.raw`O(V + E)`}</Tex>.
                </p>
                <CodeBlock
                  code={`from collections import deque

def is_bipartite(graph):                # graph: list of neighbour lists
    color = [-1] * len(graph)
    for s in range(len(graph)):         # every component
        if color[s] != -1:
            continue
        color[s] = 0
        q = deque([s])
        while q:
            u = q.popleft()
            for v in graph[u]:
                if color[v] == -1:
                    color[v] = 1 - color[u]
                    q.append(v)
                elif color[v] == color[u]:
                    return False        # odd cycle
    return True`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Deep-copy a connected undirected graph (clone graph).",
            a: (
              <>
                <p>
                  DFS with a map from original node to copy. Register the copy <em>before</em> recursing into neighbours, otherwise a cycle recurses
                  forever. <Tex>{String.raw`O(V + E)`}</Tex>.
                </p>
                <CodeBlock
                  code={`def clone_graph(node):
    copies = {}
    def dfs(u):
        if u in copies:
            return copies[u]
        copy = Node(u.val)
        copies[u] = copy                # register first: handles cycles
        copy.neighbors = [dfs(v) for v in u.neighbors]
        return copy
    return dfs(node) if node else None`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Word ladder: the fewest one-letter changes from begin to end, using only dictionary words.",
            a: (
              <>
                <p>
                  The graph is implicit: words are vertices, one-letter differences are edges. BFS gives the shortest chain. Bucketing words by wildcard
                  patterns (<code>h*t</code>) finds neighbours in <Tex>{String.raw`O(L)`}</Tex> patterns instead of comparing against every word, for{" "}
                  <Tex>{String.raw`O(N L^2)`}</Tex> total with string slicing.
                </p>
                <CodeBlock
                  code={`from collections import defaultdict, deque

def ladder_length(begin, end, words):
    words = set(words)
    if end not in words:
        return 0
    buckets = defaultdict(list)                    # "h*t" -> ["hot", "hit"]
    for w in words | {begin}:
        for i in range(len(w)):
            buckets[w[:i] + "*" + w[i + 1:]].append(w)
    seen, q = {begin}, deque([(begin, 1)])
    while q:
        w, d = q.popleft()
        if w == end:
            return d
        for i in range(len(w)):
            for nxt in buckets.pop(w[:i] + "*" + w[i + 1:], []):   # use each bucket once
                if nxt not in seen:
                    seen.add(nxt)
                    q.append((nxt, d + 1))
    return 0`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Edges arrive one at a time. After each, report the number of connected components (or whether the edge closed a cycle).",
            a: (
              <>
                <p>
                  Union-find. Each vertex points toward a representative; <code>find</code> follows pointers (compressing the path as it goes) and{" "}
                  <code>union</code> links the smaller tree under the larger. With both tricks every operation is <Tex>{String.raw`O(\alpha(n))`}</Tex>,
                  effectively constant. A union of two vertices that already share a root means the edge closes a cycle (the core of Kruskal’s MST).
                </p>
                <CodeBlock
                  code={`class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # path halving
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                  # already connected: edge closes a cycle
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra              # smaller tree under the larger
        self.size[ra] += self.size[rb]
        self.components -= 1
        return True`}
                />
              </>
            ),
          },
        ]}
      />
    </>
  );
}
