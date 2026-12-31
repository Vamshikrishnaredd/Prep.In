import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { BellmanFordRounds, DijkstraWalkthrough, GridSearchCompare, NegativeEdgeBreaksDijkstra } from "./widgets/shortest-paths";

/** Four places, minutes on each road, the quickest way from Home to Station coloured. */
function FourPlacesPicture() {
  const places = [
    ["Home", 30, 75],
    ["School", 120, 22],
    ["Market", 120, 128],
    ["Station", 208, 75],
  ] as const;
  return (
    <svg
      viewBox="0 0 240 164"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Home, School, Market and Station joined by roads with minutes. The quickest way, Home, School, Market, Station, is coloured and takes 8 minutes."
    >
      <line x1={30} y1={75} x2={120} y2={128} stroke="#d4d4d8" strokeWidth={2} />
      <line x1={120} y1={22} x2={208} y2={75} stroke="#d4d4d8" strokeWidth={2} />
      <line x1={30} y1={75} x2={120} y2={22} stroke="#4f46e5" strokeWidth={4} />
      <line x1={120} y1={22} x2={120} y2={128} stroke="#4f46e5" strokeWidth={4} />
      <line x1={120} y1={128} x2={208} y2={75} stroke="#4f46e5" strokeWidth={4} />
      {places.map(([name, x, y]) => (
        <g key={name}>
          <rect x={x - 24} y={y - 11} width={48} height={22} rx={8} fill="#ffffff" stroke="#3f3f46" strokeWidth={1.5} />
          <text x={x} y={y + 4} fontSize={11} textAnchor="middle" fill="#18181b">
            {name}
          </text>
        </g>
      ))}
      <text x={66} y={43} fontSize={12} textAnchor="end" fill="#3730a3">
        1
      </text>
      <text x={66} y={114} fontSize={12} textAnchor="end" fill="#52525b">
        4
      </text>
      <text x={128} y={79} fontSize={12} fill="#3730a3">
        2
      </text>
      <text x={172} y={43} fontSize={12} fill="#52525b">
        8
      </text>
      <text x={172} y={114} fontSize={12} fill="#3730a3">
        5
      </text>
      <text x={120} y={157} fontSize={11} textAnchor="middle" fill="#3730a3">
        1 + 2 + 5 = 8 minutes
      </text>
    </svg>
  );
}

const BY_HAND = `import heapq                        # a list that hands out its smallest item

roads = {                           # place: [(next place, minutes), ...]
    "Home":    [("School", 1), ("Market", 4)],
    "School":  [("Home", 1), ("Market", 2), ("Station", 8)],
    "Market":  [("Home", 4), ("School", 2), ("Station", 5)],
    "Station": [("School", 8), ("Market", 5)],
}
note = {"Home": 0}                  # best time found so far
todo = [(0, "Home")]                # pairs of (time, place)
done = set()                        # finished places
while todo:
    time, place = heapq.heappop(todo)        # take out the smallest time
    if place in done:
        continue                             # already finished: skip
    done.add(place)
    print("finish", place, time)
    for nxt, minutes in roads[place]:
        if time + minutes < note.get(nxt, float("inf")):   # better way?
            note[nxt] = time + minutes
            heapq.heappush(todo, (note[nxt], nxt))         # put it in
`;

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

roads = {
    "Home":    [("School", 1), ("Market", 4)],
    "School":  [("Home", 1), ("Market", 2), ("Station", 8)],
    "Market":  [("Home", 4), ("School", 2), ("Station", 5)],
    "Station": [("School", 8), ("Market", 5)],
}
dist, parent = dijkstra(roads, "Home")
print(dist)
print(path_to(parent, "Station"))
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

# S=0, A=1, B=2, C=3, one-way roads
edges = [(0, 1, 3), (0, 2, 4), (2, 1, -3), (1, 3, 1)]
dist, parent = bellman_ford(4, edges, 0)
print(dist)

try:                                     # a loop that costs 1 - 3 = -2
    bellman_ford(2, [(0, 1, 1), (1, 0, -3)], 0)
except ValueError as error:
    print(error)
`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You want to get from Home to the Station. Some roads are short and some are long. The way with the fewest roads is not always the quickest one. How do you find the quickest way without trying every one?
        </p>
        <p>
          You write down the best time you know for each place. When a road gives a better time, you change the number. The only hard question is which place to look at next. Different methods answer it in different ways.
        </p>
      </Lead>

      <BigIdea
        hook="Keep the best time so far for each place. Next, finish the unfinished place with the smallest one."
        because="If no road takes less than 0 minutes, no longer way can come back and beat the smallest number."
      >
        <FourPlacesPicture />
      </BigIdea>

      <Section id="by-hand" title="From Home to the Station" eyebrow="Start here">
        <p>These are the roads, in minutes. You can use each road in both directions.</p>
        <CompareTable
          head={["Road", "Minutes"]}
          rows={[
            ["Home – School", "1"],
            ["Home – Market", "4"],
            ["School – Market", "2"],
            ["School – Station", "8"],
            ["Market – Station", "5"],
          ]}
        />
        <p>
          Write a note on each place: the best time from Home that you know. Home gets 0. A place you have not reached gets ∞ (“no way known yet”). Look at the roads from Home. School&apos;s note becomes 1 and Market&apos;s becomes 4.
        </p>
        <QuickCheck
          kind="predict"
          question="So far you have only looked at the roads from Home. School says 1 and Market says 4. Which of these notes can never get smaller?"
          options={["Both: they are direct roads", "Only School's 1", "Only Market's 4", "Neither: you must check every road first"]}
          answer={1}
          explanation="Only School's. Every other way out of Home starts with the 4 minute road, and more road never takes less than 0 minutes. Market is different: going through School takes 1 + 2 = 3. The table below shows it."
        />
        <p>
          Now repeat one step. Take the unfinished place with the smallest note and mark it finished. Then check each road out of it. If that road gives a smaller number, change the note.
        </p>
        <CompareTable
          head={["Step", "Home", "School", "Market", "Station"]}
          rows={[
            ["Start", "0", "∞", "∞", "∞"],
            ["Finish Home", "0", "1", "4", "∞"],
            ["Finish School", "0", "1", "3", "9"],
            ["Finish Market", "0", "1", "3", "8"],
            ["Finish Station", "0", "1", "3", "8"],
          ]}
          caption="Each row shows the notes after that step."
        />
        <p>
          The quickest way is Home, School, Market, Station: <strong>8 minutes over 3 roads</strong>. Both ways with only 2 roads take 9 minutes. Why could you finish School at once? Every other way starts with a longer road, and no road takes less than 0 minutes.
        </p>
        <p>
          Here is the same thing in Python. <code>heapq</code> keeps a list so that <code>heappop</code> takes out the smallest item. <code>float(&quot;inf&quot;)</code> is Python&apos;s ∞. <code>note.get(nxt, …)</code> reads a note, or ∞ if there is none. <code>set()</code> is a bag without repeats.
        </p>
        <CodeBlock
          title="The Home to Station notes in code"
          code={BY_HAND}
          output={`finish Home 0
finish School 1
finish Market 3
finish Station 8`}
        />
        <p>
          <strong>In words:</strong> the loop takes (0, Home), then (1, School), (3, Market) and (8, Station). Those are the rows of your table.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Symbol"]}
          rows={[
            ["A place", "node, or vertex", "V = how many"],
            ["A road between two places", "edge", "E = how many"],
            ["Minutes on a road", "weight", "w"],
            ["The note on a place", "tentative distance", "d[v]"],
            ["“Is this way better?”, then change the note", "relaxing an edge", "—"],
            ["Always taking the smallest note", "a greedy choice (best-looking now)", "—"],
            ["The list that hands out the smallest", "priority queue, built as a min-heap", "—"],
            ["The whole method", "Dijkstra's algorithm", "—"],
          ]}
        />
      </Section>

      <Section id="dijkstra" title="Relaxation and Dijkstra" eyebrow="Basics">
        <p>
          A set of places joined by roads is a <strong>graph</strong>. A <strong>shortest path</strong> is the way with the smallest total weight. Start with 0 at the <strong>source</strong> (where you begin) and ∞ everywhere else.
        </p>
        <p>
          Relaxing the edge <Tex>{String.raw`u \to v`}</Tex> asks one thing. Is it cheaper to reach u first and then take this road to v?
        </p>
        <Formula
          tex={String.raw`d[v] \leftarrow \min\bigl(d[v],\; d[u] + w(u,v)\bigr)`}
          label="Relaxation"
          where={[
            ["d[v]", "best known cost to reach v"],
            ["d[u]", "best known cost to reach u"],
            ["w(u,v)", "cost of the edge from u to v"],
            [String.raw`\leftarrow`, "“becomes”"],
            [String.raw`\min`, "take the smaller one"],
          ]}
        >
          <strong>In words:</strong> the new note is the smaller of the old note and the way through u. After you finish School, Market&apos;s note is min(4, 1 + 2) = 3.
        </Formula>
        <p>
          Dijkstra&apos;s rule: always take the <em>unsettled</em> (not finished) node with the <em>smallest</em> distance. No road is negative (below 0), so no later path can come in under it. That distance is final the moment you <strong>pop</strong> it (take it out). A <strong>min-heap</strong> finds the smallest item quickly.
        </p>
        <p>
          The figure has 7 new places, not the four above. Press play, or step one at a time. Watch B&apos;s number change.
        </p>
        <DijkstraWalkthrough />
        <Callout kind="intuition" title="Why greedy is safe">
          Suppose u is popped with distance 7. Any other way to u must leave the finished area through a node still waiting. That node already costs at least 7. The rest of the way adds 0 or more. So nothing can beat 7. Only negative edges break this argument.
        </Callout>
        <p>
          When a note gets better, the old pair is still in the heap. It is now out of date, or <strong>stale</strong>. A <strong>decrease-key</strong> operation would lower it in place. To <strong>push</strong> is to put a pair in. A pair&apos;s <strong>key</strong> is its distance.
        </p>
        <QuickCheck
          question="In the walkthrough, the heap can hold two entries for the same node (for example B with keys 4 and 3). What happens to the stale one?"
          options={[
            "It is removed from the heap the moment the better entry is pushed",
            "It stays in the heap and is skipped when popped, because its key exceeds dist[node]",
            "It forces a re-run of Dijkstra from the source",
            "It is processed normally and corrupts the answer",
          ]}
          answer={1}
          explanation="Python's heapq has no decrease-key. The standard trick is lazy deletion: push a fresh (smaller) entry and ignore any popped entry whose distance is larger than the current dist. This is why the heap can hold up to E entries. The total cost is O(E log E) = O(E log V)."
        />
        <Trap
          title="“the way with the fewest roads is the quickest”"
          wrong="Home – School – Station uses only 2 roads, so take it. It costs 9 minutes."
          right="Add up the minutes. Home – School – Market – Station uses 3 roads and costs 8."
          why="Counting roads is right only when every road has the same weight."
        />
      </Section>

      <Section id="negative-edges" title="Where Dijkstra breaks" eyebrow="Pitfalls">
        <p>
          Think of a road that <em>gives back</em> time or money, like a ticket with a refund. That is a <strong>negative edge</strong>: a weight below 0. Now “finished means final” can be false.
        </p>
        <p>
          Plain Dijkstra may finish a node and lock its number. <em>Later</em>, a waiting node may offer a cheaper way to it. Plain Dijkstra never goes back.
        </p>
        <p>
          The figure uses new one-way roads: S to A costs 3, S to B costs 4, and A to C costs 1. Slide the weight of B to A below −1 and play it.
        </p>
        <NegativeEdgeBreaksDijkstra />
        <p>
          One patch is to let a finished node enter the queue again. This is the <strong>re-insertion</strong> variant. It gets this example right. It is correct whenever there is no <strong>negative cycle</strong> (a loop whose weights add up to less than 0). The Python code further down has no “finished” list, so it behaves this way.
        </p>
        <Callout kind="note" title="Going deeper: why the patch is not a fix">
          In the worst case, nodes are processed exponentially many times (the count can double with each extra node). With a reachable negative cycle, it never stops.
        </Callout>
        <Trap
          title="“add the same number to every road to remove the negatives”"
          wrong="Add 3 to every road. S to A costs 6. S, B, A costs 7 + 0 = 7. So the direct road wins."
          right="On the real weights, S to A costs 3, but S, B, A costs 4 − 3 = 1. Keep the weights and use Bellman-Ford."
          why="A path with more roads gets the extra number more times, so the shortest path itself can change."
        />
      </Section>

      <Section id="bellman-ford" title="Bellman-Ford: negative edges and cycle detection" eyebrow="Intermediate">
        <p>
          <strong>Bellman-Ford</strong> does not try to be clever. It relaxes <em>every</em> edge, then does it all again. One pass over all edges is a <strong>round</strong>.
        </p>
        <p>
          After round k, every node whose shortest path uses at most k edges is correct. A shortest path does not need to loop, so it has at most <Tex>{String.raw`V-1`}</Tex> edges. So <Tex>{String.raw`V-1`}</Tex> rounds are enough.
        </p>
        <p>
          Now run one more, the V-th round. If it still improves something, a negative cycle can be reached from the source. Only such a loop can keep making the cost smaller.
        </p>
        <p>
          The figure has 5 new nodes. Play it, then switch on the negative cycle and compare.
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
          explanation="Without a negative cycle, every shortest path has at most V-1 = 5 edges, so round 5 already finalises all distances. Round 6 changes nothing. An improvement in round V proves a reachable negative cycle. Note it only detects cycles reachable from the source."
        />
      </Section>

      <Section id="code" title="The code interviewers expect" eyebrow="Implementation">
        <p>
          This is Dijkstra, run on the Home to Station roads. It keeps <code>parent</code>, the place you came from. <code>out[::-1]</code> is the list read backwards.
        </p>
        <CodeBlock
          code={DIJKSTRA}
          lang="python"
          title="dijkstra.py (heapq, lazy deletion)"
          output={`{'Home': 0, 'School': 1, 'Market': 3, 'Station': 8}
['Home', 'School', 'Market', 'Station']`}
        />
        <p>
          <strong>In words:</strong> Market gets 4, then 3, so the pair (4, Market) goes stale and is skipped. So does (9, Station). <code>parent</code> leads from Station to Market, School and Home. Reversed, that is the route. This is <strong>lazy deletion</strong>: leave old pairs in the heap and ignore them later.
        </p>
        <p>
          This is Bellman-Ford. It runs on the one-way roads from the negative-edge figure, with weight −3 from B to A. Then it tries a bad loop. <code>raise</code> stops with an error, and <code>try … except</code> catches it.
        </p>
        <CodeBlock
          code={BELLMAN}
          lang="python"
          title="bellman_ford.py (with negative-cycle check)"
          output={`[0, 1, 4, 2]
negative cycle reachable from src`}
        />
        <p>
          <strong>In words:</strong> S is 0, B is 4, A is 4 − 3 = 1, and C is 1 + 1 = 2. In the second run the loop keeps getting cheaper, so the extra pass raises the error.
        </p>
        <p>
          <strong>Cost.</strong> <Tex>{String.raw`O(\dots)`}</Tex> says how the work grows. <Tex>{String.raw`\log V`}</Tex> grows slowly: it goes up by one step each time V doubles. With a <strong>binary heap</strong> (the kind <code>heapq</code> uses), Dijkstra costs <Tex>{String.raw`O((V+E)\log V)`}</Tex>. Each edge adds at most one entry, at <Tex>{String.raw`O(\log E)=O(\log V)`}</Tex> each, if no road is listed twice. Each entry is popped once.
        </p>
        <p>
          Bellman-Ford takes <Tex>{String.raw`O(VE)`}</Tex> time and <Tex>O(V)</Tex> extra memory. It is much slower but works on more graphs. To get the actual route, follow <code>parent</code> back from the target.
        </p>
      </Section>

      <Section id="choosing" title="Choosing the right algorithm" eyebrow="Advanced">
        <p>Start from the weights, then ask how many answers you need. Three new names appear here:</p>
        <ul>
          <li>
            <Link href="/dsa/graphs-bfs-dfs" className="text-indigo-700 underline">BFS</Link> (breadth-first search) visits places ring by ring, counting roads.
          </li>
          <li>
            <strong>A*</strong> (“A star”) is Dijkstra with a guess about how far the goal still is.
          </li>
          <li>
            <strong>Floyd-Warshall</strong> finds the distance between every pair of places.
          </li>
        </ul>
        <CompareTable
          caption="From one source, unless noted. V nodes, E edges. A dense graph has a road between most pairs."
          head={["Algorithm", "Edge weights", "Time", "Use it when"]}
          rows={[
            ["BFS", "Unweighted (all equal)", "O(V + E)", "Fewest hops (roads taken): grids, word ladders (change one letter at a time)"],
            ["Dijkstra", "Non-negative (0 or more)", "O((V + E) log V)", "Road maps, network delay, any positive costs"],
            ["Bellman-Ford", "Any, negative allowed", "O(V · E)", "Negative edges; find negative cycles (such as a money-exchange loop that pays, called arbitrage)"],
            ["A*", "Non-negative, plus a safe guess", "Depends on the guess; worst case like Dijkstra", "One start, one target, and a good distance guess"],
            ["Floyd-Warshall", "Any, no negative cycles", "O(V³)", "All pairs on small dense graphs (V up to a few hundred)"],
          ]}
        />
        <p>
          A* picks the node with the smallest <Tex>{String.raw`f(v) = g(v) + h(v)`}</Tex>. Here g is the cost so far, and h is a guess of the cost still to go. The guess is called a <strong>heuristic</strong>.
        </p>
        <p>
          If h never guesses too high, it is <strong>admissible</strong>. Then A* can still find the best path. A stricter rule, <strong>consistent</strong>, is even better. With <Tex>{String.raw`h=0`}</Tex>, A* is exactly Dijkstra.
        </p>
        <p>
          On a grid, the <strong>Manhattan distance</strong> is a good guess: rows apart plus columns apart. Try all three below, and compare the cells each one opens and the path cost.
        </p>
        <GridSearchCompare />
        <Callout kind="tip" title="Rule of thumb">
          All roads equal: BFS. Weights of 0 or more: Dijkstra. Negative edges: Bellman-Ford. One target with map positions: A*. Every pair: Floyd-Warshall, or Dijkstra from each node if there are few roads (a sparse graph) and none is negative.
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What does it mean to relax the edge u → v?", back: "Check if going through u is cheaper:\nd[v] = the smaller of d[v] and d[u] + w(u, v)." },
            { front: "Which node does Dijkstra finish next?", back: "The unfinished node with the smallest distance so far. A min-heap hands it out." },
            { front: "Time of Dijkstra (binary heap) and of Bellman-Ford?", back: "Dijkstra: O((V + E) log V).\nBellman-Ford: O(V × E)." },
            { front: "Why is the smallest distance already final in Dijkstra?", back: "Any other way goes through a node that costs at least as much, then adds 0 or more. This needs no negative edges." },
            { front: "Why are V − 1 rounds enough in Bellman-Ford?", back: "With no negative cycle, a shortest path needs at most V − 1 edges. Each round gets at least one more edge of it right." },
            { front: "Does adding a constant to every edge fix negative weights?", back: "No. Paths with more edges get the constant more times, so the shortest path can change." },
            { front: "Is BFS enough when roads have different costs?", back: "No. BFS finds the fewest roads, not the smallest total cost. Use Dijkstra if no cost is negative." },
            { front: "Home–School 1, School–Market 2, Home–Market 4. Best time to Market?", back: "3 minutes, through School: 1 + 2 = 3 beats 4." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/graphs-bfs-dfs", title: "Graphs: BFS and DFS", why: "BFS is the shortest-path method when every road counts the same." },
            { href: "/dsa/heaps", title: "Heaps", why: "The structure that hands Dijkstra the smallest distance." },
            { href: "/dsa/dynamic-programming", title: "Dynamic programming", why: "Bellman-Ford builds answers with k edges from answers with fewer." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Relaxation is the basic step", body: "d[v] = min(d[v], d[u] + w). Each shortest-path method picks its own order for these checks." },
            { title: "Dijkstra = greedy + min-heap", body: "Pop the smallest distance, lock it, relax its edges. Needs w ≥ 0. O((V+E) log V). Skip stale heap entries." },
            { title: "Negative edge? Change method", body: "Use Bellman-Ford: V−1 rounds over all edges, O(VE). If a V-th round improves, there is a reachable negative cycle." },
            { title: "BFS only for equal weights", body: "On a weighted graph BFS gives the fewest roads, not the lowest cost. It walks straight through mud. Dijkstra gives the lowest cost." },
            { title: "A* adds a hint about the goal", body: "Order by g + h with a consistent h. It usually opens far fewer nodes than Dijkstra and still finds the best path." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Why can't Dijkstra handle negative edge weights?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it locks a node too early.
                </p>
                <p>
                  It assumes that the node popped with the smallest key can no longer be improved, since any other way adds a cost of 0 or more. With a negative edge, a longer-looking way can become cheaper later. By then the node is already settled, and Dijkstra never revisits it. Use Bellman-Ford instead.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What is the time complexity of Dijkstra with a binary heap, and why?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> O((V + E) log V), because each heap step costs about log V.
                </p>
                <p>
                  Each relaxation may push one entry costing O(log V), and each entry is popped once. With lazy deletion the heap holds about E entries at most, and log E = O(log V) when edges are not repeated. An array version (scan all nodes for the smallest) is O(V²), which can win on very dense graphs. A Fibonacci heap, a fancier heap, gives O(E + V log V).
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Python's heapq has no decrease-key. How do you implement Dijkstra anyway?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> push a new entry and skip the old one later.
                </p>
                <p>
                  Each time you improve a node, push (smaller distance, node). When popping, skip any entry whose distance is greater than <code>dist[node]</code>. The stale entries do no harm and are thrown away as they come up.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does Bellman-Ford detect a negative cycle, and what are its limits?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> run one extra round and see if anything still improves.
                </p>
                <p>
                  Do V−1 rounds of relaxing all edges, then one more. If any edge still relaxes, a negative cycle is reachable from the source. It only sees cycles reachable from the source. Nodes that such a cycle can reach have distance −∞, not any finite number. To find a cycle anywhere, add a virtual (extra, made-up) source with a 0-weight edge to every node, and start there.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A grid has cells with different movement costs. Is BFS enough?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> no, BFS counts moves, not cost.
                </p>
                <p>
                  BFS finds the path with the fewest moves. That is best only when every move costs the same. With different costs use Dijkstra, or A* if you have a target and a heuristic. For tiny whole-number weights, you can split an edge of weight k into k edges of weight 1. For large weights that makes the graph far too big.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "When is A* guaranteed to return an optimal path, and how does it relate to Dijkstra?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> when its guess is never too high; with a zero guess it is Dijkstra.
                </p>
                <p>
                  With an admissible h (never above the true remaining cost), tree-search A* (which may reach a node again) is optimal. With a consistent h, meaning h(u) ≤ w(u,v) + h(v), it is optimal with a closed set (a list of finished nodes) and never reopens them. Then A* is Dijkstra on changed weights, w(u,v) − h(u) + h(v), which are never negative. h = 0 gives Dijkstra. Manhattan distance is consistent on a grid with moves up, down, left and right (4-connected) whose cheapest step costs 1.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
