import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AdjacencyViews, GridSearch, IslandCounter, KahnTopoSort } from "./widgets/graphs-bfs-dfs";

/** Five friends and their phone links, coloured by the round in which each one hears the news. */
function NewsPicture() {
  const links = [
    [40, 85, 100, 40],
    [40, 85, 100, 130],
    [100, 40, 160, 85],
    [100, 130, 160, 85],
    [160, 85, 215, 85],
  ];
  // [x, y, round, fill, text colour, name, name y]
  const people: [number, number, number, string, string, string, number][] = [
    [40, 85, 0, "#3730a3", "#ffffff", "Asha", 115],
    [100, 40, 1, "#6366f1", "#ffffff", "Ben", 18],
    [100, 130, 1, "#6366f1", "#ffffff", "Chitra", 160],
    [160, 85, 2, "#a5b4fc", "#18181b", "Dev", 115],
    [215, 85, 3, "#e0e7ff", "#18181b", "Esha", 115],
  ];
  return (
    <svg
      viewBox="0 0 240 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five friends joined by phone links. Asha is round 0, Ben and Chitra round 1, Dev round 2, Esha round 3."
    >
      {links.map(([x1, y1, x2, y2]) => (
        <line key={`${x1}-${y1}-${x2}-${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#a1a1aa" strokeWidth={2} />
      ))}
      {people.map(([x, y, round, fill, ink, name, nameY]) => (
        <g key={name}>
          <circle cx={x} cy={y} r={16} fill={fill} />
          <text x={x} y={y + 5} fontSize={14} textAnchor="middle" fill={ink}>
            {round}
          </text>
          <text x={x} y={nameY} fontSize={11} textAnchor="middle" fill="#3f3f46">
            {name}
          </text>
        </g>
      ))}
      <text x={236} y={176} fontSize={10} textAnchor="end" fill="#52525b">
        number = round
      </text>
    </svg>
  );
}

export default function GraphsBfsDfs() {
  return (
    <>
      <Lead>
        <p>
          Asha has some news. Her friends phone their friends, and so on. Who hears it, and after how many calls? Maps, course plans and puzzle mazes
          ask the same kind of question.
        </p>
        <p>
          There are two ways to walk through such a web of links. One spreads out round by round. The other follows one chain as far as it goes. Here
          you learn both, and when each one helps.
        </p>
      </Lead>

      <BigIdea
        hook="Spread round by round and you reach everybody by the shortest way. Follow one chain and you still reach everybody, but maybe the long way round."
        because="Round by round finishes all the 1-call people before any 2-call person. A single chain does not care how many calls it has made."
      >
        <NewsPicture />
      </BigIdea>

      <Section id="by-hand" title="News among five friends" eyebrow="Start here">
        <p>
          There are five friends: Asha, Ben, Chitra, Dev and Esha. These pairs can phone each other: Asha–Ben, Asha–Chitra, Ben–Dev, Chitra–Dev and
          Dev–Esha. Asha has the news. A person who already heard it is not called again.
        </p>
        <p>
          In the <strong>one-chain way</strong>, only one call happens at a time. The newest listener calls next, and tries names in A to Z order. If
          they have nobody new to call, the turn goes back to the person before them.
        </p>
        <QuickCheck
          kind="predict"
          question="Chitra is Asha's direct friend. In the one-chain way, over how many calls does the news reach Chitra?"
          options={["1 call", "2 calls", "3 calls", "Chitra never hears it"]}
          answer={2}
          explanation="3 calls: Asha → Ben → Dev → Chitra. The chain runs down Ben's side first. The two tables below show both ways."
        />
        <p>
          <strong>Round by round:</strong> everybody who heard in one round calls their friends in the next round.
        </p>
        <CompareTable
          head={["Round", "Who hears"]}
          rows={[
            ["0", "Asha"],
            ["1", "Ben, Chitra"],
            ["2", "Dev"],
            ["3", "Esha"],
          ]}
          caption="Both Ben and Chitra could call Dev. Dev is counted once."
        />
        <p>
          The order is Asha, Ben, Chitra, Dev, Esha. The round number is the <strong>smallest number of calls</strong> the news needs to reach that
          person.
        </p>
        <p>
          <strong>One chain:</strong>
        </p>
        <CompareTable
          head={["Call", "New person", "Calls used"]}
          rows={[
            ["Asha → Ben", "Ben", "1"],
            ["Ben → Dev", "Dev", "2"],
            ["Dev → Chitra", "Chitra", "3"],
            ["Dev → Esha", "Esha", "3"],
          ]}
          caption="Chitra has nobody new to call, so the turn goes back to Dev, who calls Esha."
        />
        <p>
          The order is Asha, Ben, Dev, Chitra, Esha. Everybody hears it too. But Chitra got it over 3 calls, although one call was enough. So a deep
          walk does not give the shortest way.
        </p>
        <p>
          <strong>Why tick people off?</strong> Without ticks, the news goes Asha, Ben, Dev, Chitra, Asha, … round the ring for ever.
        </p>
        <p>
          This code does both walks. <code>deque</code> is a line that lets you add at the back and take from the front (<code>popleft</code>).
        </p>
        <CodeBlock
          title="Both walks on the five friends"
          code={`from collections import deque

friends = {
    "Asha": ["Ben", "Chitra"],
    "Ben": ["Asha", "Dev"],
    "Chitra": ["Asha", "Dev"],
    "Dev": ["Ben", "Chitra", "Esha"],
    "Esha": ["Dev"],
}

def bfs(start):                      # round by round
    rounds = {start: 0}              # the ticks, with the round
    line = deque([start])
    while line:
        person = line.popleft()      # take from the front
        for friend in friends[person]:
            if friend not in rounds:
                rounds[friend] = rounds[person] + 1
                line.append(friend)  # join at the back
    return rounds

def dfs(person, calls, heard):       # one chain
    heard[person] = calls            # tick
    for friend in friends[person]:
        if friend not in heard:
            dfs(friend, calls + 1, heard)
    return heard

print("rounds:", bfs("Asha"))
print("chain: ", dfs("Asha", 0, {}))`}
          output={`rounds: {'Asha': 0, 'Ben': 1, 'Chitra': 1, 'Dev': 2, 'Esha': 3}
chain:  {'Asha': 0, 'Ben': 1, 'Dev': 2, 'Chitra': 3, 'Esha': 3}`}
        />
        <p>
          <strong>In words:</strong> <code>bfs</code> takes Asha from the front and adds Ben and Chitra at the back. Ben is next and adds Dev.{" "}
          <code>dfs</code> calls itself on the first new friend at once. So it goes Asha, Ben, Dev, Chitra before it returns to Dev for Esha.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A friend", "node, or vertex (V = how many)"],
            ["A phone link", "edge (E = how many)"],
            ["Friends and links together", "graph"],
            ["The list of who knows whom", "adjacency list"],
            ["Round by round", "BFS, breadth-first search (uses a queue)"],
            ["One chain, as far as it goes", "DFS, depth-first search (uses a stack or recursion)"],
            ["Ticking people off", "visited set"],
            ["Work: each person once, each link from both ends", "O(V + E)"],
          ]}
        />
        <p>
          A <strong>queue</strong> is a line at a counter: first in, first out. A <strong>stack</strong> is a pile of plates: last in, first out.{" "}
          <strong>Recursion</strong> means a function that calls itself. O(V + E) means the work grows in step with the number of nodes plus edges.
          Here that is 5 people, and 5 links looked at from both ends.
        </p>
      </Section>

      <Section id="representation" title="How to store a graph" eyebrow="Basics">
        <p>
          A link can go both ways, like friendship. That is an <strong>undirected</strong> edge. It can go one way, like “a follows b” on an app. That
          is a <strong>directed</strong> edge. An edge can also carry a number, such as a distance. Then the graph is <strong>weighted</strong>.
        </p>
        <p>
          A node&apos;s <strong>degree</strong> is how many edges touch it; Dev has degree 3. A graph is <strong>sparse</strong> when it has few edges:
          E is closer to V than to V². Most real networks are like that.
        </p>
        <p>
          You can keep a graph in three ways. An <strong>adjacency list</strong> keeps each node&apos;s neighbours. An <strong>adjacency matrix</strong>{" "}
          is a V by V table of 1s and 0s. An <strong>edge list</strong> is the plain list of pairs.
        </p>
        <p>Below, click two circles to add or remove a link. Watch the list and the table change.</p>
        <AdjacencyViews />
        <p>
          In this table, u and v are two nodes, and deg u is the degree of u. <Tex>{String.raw`O(1)`}</Tex> means the same work however big the graph
          is.
        </p>
        <CompareTable
          head={["", "Adjacency list", "Adjacency matrix", "Edge list"]}
          rows={[
            ["Memory", "O(V + E)", "O(V²)", "O(E)"],
            ["Is u–v an edge?", "O(deg u)", "O(1)", "O(E)"],
            ["Visit neighbours of u", "O(deg u)", "O(V)", "O(E)"],
            ["Full BFS/DFS", "O(V + E)", "O(V²)", "Convert first"],
            ["Use it for", "Default choice; sparse graphs", "Dense graphs (many edges)", "Sorting edges; input format"],
          ]}
        />
        <Callout kind="note" title="Going deeper: names you may hear">
          <p>
            A matrix also suits the Floyd–Warshall method (all shortest paths) and bit tricks on rows. An edge list suits Kruskal (cheapest way to
            connect all nodes) and Bellman–Ford (shortest paths with negative weights).
          </p>
        </Callout>
        <p>
          The next code builds an adjacency list from pairs. It also shows a grid, such as a maze. There you work out the neighbours when you need them
          and never store them. <code>defaultdict(list)</code> is a dict that starts every new key with an empty list.
        </p>
        <CodeBlock
          title="Adjacency list from an edge list, and neighbours on a grid"
          code={`from collections import defaultdict

edges = [("Asha", "Ben"), ("Asha", "Chitra"), ("Ben", "Dev"),
         ("Chitra", "Dev"), ("Dev", "Esha")]

graph = defaultdict(list)
for u, v in edges:
    graph[u].append(v)
    graph[v].append(u)      # leave this out for a directed graph

for name, near in graph.items():
    print(name, near)

# A grid is a graph too: its neighbours are computed, never stored
def neighbors(grid, r, c):  # r = row, c = column, "#" = wall
    for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):  # up, right, down, left
        nr, nc = r + dr, c + dc
        if 0 <= nr < len(grid) and 0 <= nc < len(grid[0]) and grid[nr][nc] != "#":
            yield nr, nc    # hand back one neighbour at a time

grid = ["..#",
        "...",
        "#.."]
print(list(neighbors(grid, 1, 2)))`}
          output={`Asha ['Ben', 'Chitra']
Ben ['Asha', 'Dev']
Chitra ['Asha', 'Dev']
Dev ['Ben', 'Chitra', 'Esha']
Esha ['Dev']
[(2, 2), (1, 1)]`}
        />
        <p>
          <strong>In words:</strong> the pair Asha–Ben puts Ben in Asha&apos;s list and Asha in Ben&apos;s. For cell (1, 2), up is a wall and right is
          outside the grid. So only down (2, 2) and left (1, 1) come out.
        </p>
      </Section>

      <Section id="bfs-dfs" title="BFS and DFS on the same maze" eyebrow="Core">
        <p>
          Now leave the friends and walk a maze. Each open square is a node, and squares side by side share an edge. Both walks can visit every square
          they can reach. With an adjacency list, both cost <Tex>{String.raw`O(V + E)`}</Tex>. What differs is the order. It comes from the box that
          holds the waiting squares: a <strong>queue</strong> for BFS, a <strong>stack</strong> for DFS.
        </p>
        <p>Press Play. Compare the two path lengths when both finish.</p>
        <GridSearch />
        <Callout kind="intuition" title="Why does BFS find the shortest path?">
          <p>
            BFS handles every square 3 steps away before any square 4 steps away. So the first time it meets the goal, no shorter way is still
            waiting. This holds only when every step costs the same. If steps have different costs (weights of 0 or more), use{" "}
            <Link href="/dsa/shortest-paths" className="text-indigo-700 underline">
              Dijkstra&apos;s method
            </Link>
            .
          </p>
        </Callout>
        <Trap
          title="“DFS finds the shortest way too, because it reaches the goal”"
          wrong="DFS reached Chitra, so the news needs 3 calls to get there."
          right="Run BFS. It reaches Chitra in round 1, so 1 call is enough."
          why="DFS follows its first choice as far as it goes. It returns a path, not the shortest path."
        />
        <QuickCheck
          question="A BFS ticks a square only when it takes it out of the queue, not when it puts it in. What happens?"
          options={[
            "It returns wrong (too long) distances",
            "Distances stay correct, but a square can join the queue many times, so the queue can grow to about one entry per edge",
            "It turns into DFS",
            "It never stops on graphs with loops",
          ]}
          answer={1}
          explanation="Entries still leave the queue in order of distance. So the first time a square comes out, its distance is right, and later copies are skipped. But every neighbour that sees an unticked square adds it again. Tick when you put it in."
        />
        <SubHeading>DFS without recursion</SubHeading>
        <p>
          In CPython, a function can by default call itself only about 1,000 deep. A 100×100 grid can make a DFS 10,000 deep. So keep your own stack
          instead. This code does that on the five friends.
        </p>
        <CodeBlock
          title="DFS with your own stack"
          code={`friends = {
    "Asha": ["Ben", "Chitra"],
    "Ben": ["Asha", "Dev"],
    "Chitra": ["Asha", "Dev"],
    "Dev": ["Ben", "Chitra", "Esha"],
    "Esha": ["Dev"],
}

def dfs_iterative(graph, start):
    seen, stack, order = set(), [start], []
    while stack:
        u = stack.pop()               # take the newest
        if u in seen:
            continue                  # an old copy: skip it
        seen.add(u)
        order.append(u)
        for v in reversed(graph[u]):  # so the first name comes out first
            if v not in seen:
                stack.append(v)
    return order

print(dfs_iterative(friends, "Asha"))`}
          output={`['Asha', 'Ben', 'Dev', 'Chitra', 'Esha']`}
        />
        <p>
          <strong>In words:</strong> Asha comes out, and Chitra then Ben go on the pile. Ben is on top, so Ben is next. The order is the same as the
          recursive walk, because the tick happens when a name comes out.
        </p>
        <p>Which walk should you pick? The words in the last column are explained further down.</p>
        <CompareTable
          head={["You need", "Use", "Why"]}
          rows={[
            ["Fewest edges from a start s (no weights)", "BFS", "Round number = distance"],
            ["Spreading from many places (rotting oranges, fire, distance to nearest)", "BFS that starts with all of them", "All starts are round 0"],
            ["Separate groups, or colouring a region (flood fill)", "Either", "Both reach the whole group"],
            ["Finding a loop in a directed graph", "DFS with three colours", "An edge back to a node still open = loop"],
            ["An order that respects “do this first”", "Kahn (BFS style) or DFS finish order", "Both are O(V + E)"],
            ["All paths or all choices", "DFS + backtracking (try, undo, try next)", "One path at a time, so little memory"],
          ]}
        />
      </Section>

      <Section id="toposort" title="Topological sort: what to do first" eyebrow="Core">
        <p>
          Some courses need other courses first. You want an order in which every course comes after the ones it needs. Draw an arrow from “first” to
          “later”. A <strong>topological order</strong> lists the nodes so that every arrow points forward.
        </p>
        <p>
          It exists exactly when no arrows form a loop. Such a graph is called a <strong>DAG</strong> (directed acyclic graph). Tools that build
          software, plan courses, recalculate spreadsheets or schedule tasks all need this.
        </p>
        <p>
          The first method is <strong>Kahn&apos;s algorithm</strong>. A node&apos;s <strong>in-degree</strong> is the number of arrows coming into it.
          Take a node with in-degree 0, remove its arrows, and repeat. Watch the numbers drop below.
        </p>
        <KahnTopoSort />
        <p>
          The second method uses DFS. A node is finished only after everything you can reach from it is finished. So the finishing order, read
          backwards, is a topological order.
        </p>
        <p>
          To find loops, give each node one of three colours. White means not seen. Gray means still on the current chain. Black means finished. An
          edge to a gray node is a <strong>back edge</strong>, and it means a loop. The code below uses a new graph of four numbered tasks.
        </p>
        <CodeBlock
          title="Topological sort by DFS, with loop detection"
          code={`def topo_dfs(n, graph):
    WHITE, GRAY, BLACK = 0, 1, 2
    color, order = [WHITE] * n, []
    def visit(u):
        color[u] = GRAY                 # on the current chain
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
    return order[::-1]                  # [::-1] reads the list backwards

diamond = [[1, 2], [3], [3], []]        # 0→1→3 and 0→2→3
print(topo_dfs(4, diamond))

try:
    topo_dfs(3, [[1], [2], [0]])        # 0→1→2→0
except ValueError as problem:
    print("found a", problem)`}
          highlightLines={[7, 8]}
          output={`[0, 2, 1, 3]
found a cycle`}
        />
        <p>
          <strong>In words:</strong> in the diamond, tasks finish in the order 3, 1, 2, 0, so the answer is 0, 2, 1, 3. When DFS reaches 3 a second
          time, 3 is black, and that is fine. In the ring, 2 points at 0 while 0 is still gray.
        </p>
        <Trap
          title="“one visited set is enough to find a loop in a directed graph”"
          wrong="In the diamond 0→1→3, 0→2→3, we reach 3 a second time, so there is a loop."
          right="3 is black (finished). Only an edge to a gray node, still on the current chain, is a loop."
          why="Two roads to one place is not a loop. In an undirected graph the test differs: a visited neighbour other than the one you came from closes a loop (if no link is listed twice)."
        />
      </Section>

      <Section id="components" title="Separate groups and flood fill" eyebrow="In practice">
        <p>
          Suppose two more friends, Farah and Gopal, only know each other. A walk from Asha never reaches them. So start a walk from every node that is
          not ticked yet. Each walk finds exactly one group, called a <strong>connected component</strong>. With the two new friends there are 2.
        </p>
        <p>
          On a map grid this is the well-known “number of islands” question. <strong>Flood fill</strong> means colouring a whole region from one square.
          The total work is still <Tex>{String.raw`O(V + E)`}</Tex>, because each node is filled once, however many walks start. Draw land below and
          press Play.
        </p>
        <IslandCounter />
        <Callout kind="note" title="Going deeper: links that arrive one by one">
          <p>
            Sometimes you are asked “are a and b connected yet?” while new links keep arriving. Running a new walk each time is too slow. A{" "}
            <strong>union-find</strong> structure keeps track of the groups. It answers each question in nearly constant time on average; see the last
            interview question.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you turn the card.</p>
        <RecallCards
          cards={[
            { front: "BFS uses which container? DFS uses which?", back: "BFS: a queue (first in, first out). DFS: a stack or recursion (last in, first out)." },
            { front: "Time cost of BFS and DFS with an adjacency list?", back: "O(V + E): each node once, each edge once from each end. With a matrix it is O(V²)." },
            { front: "Memory: adjacency list vs adjacency matrix?", back: "List: O(V + E). Matrix: O(V²), but it tests one edge in O(1)." },
            { front: "Why does BFS give the shortest path?", back: "It finishes all nodes at distance d before any at d + 1. True only if every edge costs the same." },
            { front: "Why tick visited nodes?", back: "Without ticks, a walk can go round a loop for ever: Asha, Ben, Dev, Chitra, Asha, …" },
            { front: "Does DFS give the shortest path?", back: "Not reliably. Among the five friends DFS reached Chitra in 3 calls; BFS needs 1." },
            { front: "In a directed graph, is reaching a visited node always a loop?", back: "No. A finished (black) node is fine. A node still on the current chain (gray) means a loop." },
            { front: "Edges 0→1, 0→2, 1→3, 2→3. In-degrees of 0 and 3?", back: "0 and 2. So Kahn's algorithm starts with node 0." },
          ]}
        />
        <Connections
          items={[
            { href: "/dsa/shortest-paths", title: "Shortest paths", why: "The same question when edges have different costs." },
            { href: "/dsa/stacks-queues", title: "Stacks and queues", why: "The two containers that decide the order of the walk." },
            { href: "/dsa/recursion-backtracking", title: "Recursion and backtracking", why: "DFS is the engine behind trying, undoing and trying again." },
            { href: "/dsa/trees-bst", title: "Trees", why: "A tree is a graph with no loops, walked in the same two ways." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Representation", body: "Adjacency list (dict of lists): O(V + E) memory. Matrix: O(V²), O(1) edge test, for graphs with many edges." },
            { title: "BFS", body: "Queue. Tick when you put a node in. Round by round. Shortest paths when edges have no weights. Many sources: put all in first." },
            { title: "DFS", body: "Stack or recursion. Go deep, then step back. Groups, loops (3 colours), topological order, listing all paths." },
            { title: "Cost", body: "Both O(V + E) time with a list, O(V) memory (a DFS stack with copies can reach O(E)). For big grids in Python, use your own stack." },
            { title: "Topological sort", body: "Kahn: keep taking nodes with in-degree 0. Fewer than V come out ⇒ loop. DFS: finishing order, backwards." },
            { title: "Grids", body: "Cells are nodes, the 4 side neighbours are edges. You can mark visited in the grid itself (sink the island) to save memory." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "When do you choose BFS over DFS, and vice versa?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> BFS for the fewest steps, DFS to explore how things are connected.
                </p>
                <p>
                  Use BFS for the shortest path in an unweighted graph or grid, the fewest moves, level-by-level work, or “the nearest X”. Use DFS for
                  separate groups, loop detection, topological order, “is there a path”, or listing all paths with backtracking. Both are{" "}
                  <Tex>{String.raw`O(V + E)`}</Tex>. BFS memory follows the widest round (the frontier); DFS memory follows the deepest chain.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Rotting oranges: every minute, rotten oranges rot their 4 neighbours. How many minutes until none are fresh (or −1)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> start a BFS from all rotten oranges at once; one round is one minute.
                </p>
                <p>
                  This is called multi-source BFS. In the grid, 2 is rotten, 1 is fresh and 0 is empty. The cost is{" "}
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
        for _ in range(len(q)):                 # one minute = one BFS round
            r, c = q.popleft()
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2            # it rots: this is also the tick
                    fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1

print(oranges_rotting([[2, 1, 1], [1, 1, 0], [0, 1, 1]]))`}
                  output={`4`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Course schedule: given prerequisite pairs, can all courses be finished?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes, unless the courses wait on each other in a loop.
                </p>
                <p>
                  So check that the directed graph has no cycle. Run Kahn&apos;s algorithm (as in the figure) and check that all n courses came out. Or
                  run the three-colour DFS and look for a back edge. Both are <Tex>{String.raw`O(V + E)`}</Tex>. If they also ask for an order, return
                  the topological order.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Is an undirected graph bipartite?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> bipartite means you can paint the nodes in two colours so no edge joins the same colour.
                </p>
                <p>
                  Try it with BFS: neighbours get the other colour. A neighbour with the <em>same</em> colour proves a loop of odd length, so the answer
                  is no. Start from every uncoloured node to cover each group. <Tex>{String.raw`O(V + E)`}</Tex>.
                </p>
                <CodeBlock
                  code={`from collections import deque

def is_bipartite(graph):                # graph: list of neighbour lists
    color = [-1] * len(graph)           # -1 = not coloured yet
    for s in range(len(graph)):         # every group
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
                    return False        # loop of odd length
    return True

# the five friends: 0 = Asha, 1 = Ben, 2 = Chitra, 3 = Dev, 4 = Esha
print(is_bipartite([[1, 2], [0, 3], [0, 3], [1, 2, 4], [3]]))
print(is_bipartite([[1, 2], [0, 2], [0, 1]]))   # a triangle`}
                  output={`True
False`}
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
                  <strong>In short:</strong> walk the graph with DFS and keep a note of which copy belongs to which node.
                </p>
                <p>
                  Write the copy into the map <em>before</em> you visit its neighbours. Otherwise a loop makes the calls go on for ever.{" "}
                  <Tex>{String.raw`O(V + E)`}</Tex>.
                </p>
                <CodeBlock
                  code={`class Node:
    def __init__(self, val):
        self.val = val
        self.neighbors = []

def clone_graph(node):
    copies = {}                         # original -> copy
    def dfs(u):
        if u in copies:
            return copies[u]
        copy = Node(u.val)
        copies[u] = copy                # register first: handles loops
        copy.neighbors = [dfs(v) for v in u.neighbors]
        return copy
    return dfs(node) if node else None

a, b = Node("Asha"), Node("Ben")
a.neighbors, b.neighbors = [b], [a]
twin = clone_graph(a)
print(twin.val, twin.neighbors[0].val, twin is a)`}
                  output={`Asha Ben False`}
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
                  <strong>In short:</strong> each word is a node, words one letter apart are joined, and BFS finds the shortest chain.
                </p>
                <p>
                  You never build all the edges. Instead, group words by patterns such as <code>h*t</code>. A word of L letters has only L patterns, so
                  you do not compare it with every other word. With N words the total is <Tex>{String.raw`O(N L^2)`}</Tex>, because cutting and joining
                  a string costs L. In the code, <code>w[:i]</code> is the part before letter i and <code>w[i + 1:]</code> is the part after it.
                </p>
                <CodeBlock
                  code={`from collections import defaultdict, deque

def ladder_length(begin, end, words):
    words = set(words)
    if end not in words:
        return 0
    buckets = defaultdict(list)                    # "h*t" -> ["hot", "hit"]
    for w in words | {begin}:                      # | joins two sets
        for i in range(len(w)):
            buckets[w[:i] + "*" + w[i + 1:]].append(w)
    seen, q = {begin}, deque([(begin, 1)])
    while q:
        w, d = q.popleft()
        if w == end:
            return d                               # number of words in the chain
        for i in range(len(w)):
            for nxt in buckets.pop(w[:i] + "*" + w[i + 1:], []):   # use each bucket once
                if nxt not in seen:
                    seen.add(nxt)
                    q.append((nxt, d + 1))
    return 0

print(ladder_length("hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"]))`}
                  output={`5`}
                />
                <p>
                  The 5 counts words (hit, hot, dot, dog, cog), so there are 4 changes. 0 means there is no chain.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Edges arrive one at a time. After each, report the number of connected components (or whether the edge closed a cycle).",
            a: (
              <>
                <p>
                  <strong>In short:</strong> give every group one leader, and merge two groups when an edge joins them.
                </p>
                <p>
                  This is <strong>union-find</strong>. Each node points towards its leader, called the root. <code>find</code> follows the pointers and
                  shortens the path as it goes. <code>union</code> hangs the smaller tree under the larger one. With both tricks, each operation costs{" "}
                  <Tex>{String.raw`O(\alpha(n))`}</Tex> on average over many operations. <Tex>{String.raw`\alpha(n)`}</Tex> grows so slowly that it is
                  almost constant. If two nodes already share a root, the new edge closes a loop. Kruskal&apos;s method for the cheapest connecting tree
                  uses exactly this test.
                </p>
                <CodeBlock
                  code={`class DSU:
    def __init__(self, n):
        self.parent = list(range(n))      # everybody leads themselves
        self.size = [1] * n
        self.components = n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # shorten the path
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                  # already connected: this edge closes a loop
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra              # smaller tree under the larger
        self.size[ra] += self.size[rb]
        self.components -= 1
        return True

d = DSU(5)   # 0 = Asha, 1 = Ben, 2 = Chitra, 3 = Dev, 4 = Esha
for a, b in [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4)]:
    print((a, b), d.union(a, b), d.components)`}
                  output={`(0, 1) True 4
(0, 2) True 3
(1, 3) True 2
(2, 3) False 2
(3, 4) True 1`}
                />
              </>
            ),
          },
        ]}
      />
    </>
  );
}
