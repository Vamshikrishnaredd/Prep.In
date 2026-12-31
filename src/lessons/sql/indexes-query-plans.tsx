import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CompositeIndex, ExplainPlan, ScanVsTree, WriteCost } from "./widgets/indexes-query-plans";

/** Left: every page is read. Right: an A–Z index points to one page. */
function IndexPicture() {
  const cols = [0, 1, 2, 3, 4];
  const rows = [0, 1, 2, 3];
  return (
    <svg
      viewBox="0 0 260 144"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Left: twenty pages, all marked, because without an index you read every page. Right: a small A to Z index with one arrow from the word mango to page 212"
    >
      <text x={62} y={14} fontSize={11} textAnchor="middle" fill="#c2410c">
        no index
      </text>
      {rows.map((r) =>
        cols.map((c) => <rect key={`${r}-${c}`} x={17 + c * 19} y={24 + r * 23} width={14} height={18} rx={2} fill="#fed7aa" stroke="#ea580c" />),
      )}
      <text x={62} y={132} fontSize={10} textAnchor="middle" fill="#52525b">
        read every page
      </text>
      <line x1={124} y1={8} x2={124} y2={136} stroke="#d4d4d8" strokeWidth={1.5} />
      <text x={194} y={14} fontSize={11} textAnchor="middle" fill="#4338ca">
        with an index
      </text>
      <rect x={134} y={24} width={68} height={88} rx={4} fill="#ffffff" stroke="#4f46e5" strokeWidth={1.5} />
      <text x={168} y={40} fontSize={10} textAnchor="middle" fill="#52525b">
        A → Z
      </text>
      <text x={141} y={60} fontSize={10} fontFamily="monospace" fill="#18181b">
        apple
      </text>
      <rect x={137} y={68} width={62} height={16} rx={3} fill="#e0e7ff" />
      <text x={141} y={79} fontSize={10} fontFamily="monospace" fill="#18181b">
        mango 212
      </text>
      <text x={141} y={100} fontSize={10} fontFamily="monospace" fill="#18181b">
        rice
      </text>
      <line x1={202} y1={76} x2={214} y2={76} stroke="#4f46e5" strokeWidth={2} />
      <path d="M214 72 L221 76 L214 80 Z" fill="#4f46e5" />
      <rect x={222} y={58} width={28} height={36} rx={3} fill="#bbf7d0" stroke="#16a34a" strokeWidth={1.5} />
      <text x={236} y={108} fontSize={10} textAnchor="middle" fill="#15803d">
        page 212
      </text>
      <text x={194} y={132} fontSize={10} textAnchor="middle" fill="#52525b">
        jump to the page
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You have a cook book with 1,000 pages. You want every recipe with mango. Do you turn all the pages, or do you look in the index at the
          back?
        </p>
        <p>
          A database has the same choice. A <strong>table</strong> is a sheet of rows and columns. A <strong>query</strong> is a question you ask it.
          An <strong>index</strong> is an extra sorted list that says where each value is. This lesson shows when it helps, what it costs, and how to
          see which way the database chose.
        </p>
      </Lead>

      <BigIdea
        hook="An index is the sorted list at the back of the book: look up the word, then go only to the pages it names."
        because="A sorted list lets you throw away a big part of it at every step. But the list must be updated whenever the book changes."
      >
        <IndexPicture />
      </BigIdea>

      <Section id="by-hand" title="Find “mango” in a 1,000-page cook book" eyebrow="Start here">
        <p>
          Without an index you turn every page. That can be up to 1,000 pages. The index at the back lists words in A–Z order. Say it has 1,000
          words. You open it in the middle, go left or right, and halve again.
        </p>
        <QuickCheck
          kind="predict"
          question="You keep halving a sorted list of 1,000 words. About how many steps until only one word is left?"
          options={["About 500", "About 100", "About 32", "About 10"]}
          answer={3}
          explanation="About 10. Doubling 1 ten times gives 1,024, so halving 1,000 ten times gets you down to one word."
        />
        <CompareTable
          head={["Step", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]}
          rows={[["Words left", "1,000", "500", "250", "125", "63", "32", "16", "8", "4", "2", "1"]]}
        />
        <p>The index says “mango: pages 212 and 640”. You turn to those two pages and you are done.</p>
        <CompareTable
          head={["Way", "Steps"]}
          rows={[
            ["No index", "up to 1,000"],
            ["Halve index", "about 10"],
            ["Turn to pages", "2"],
            ["With index", "about 12"],
          ]}
        />
        <p>The index has a price and a limit:</p>
        <ul>
          <li>When you add a recipe, you must also write its words into the index, in the right place.</li>
          <li>If “salt” is on 900 of the 1,000 pages, the index does not help. Read the whole book.</li>
          <li>The index is sorted by word, then by page. It helps with “starts with ma”, but not with “ends with go”.</li>
        </ul>
        <p>
          Here is the same lookup as a query. A small table called <code>recipe_words</code> holds the index entries. The query asks for the pages of
          one word. <code>SELECT</code> names the column you want, <code>WHERE</code> keeps only matching rows, and <code>ORDER BY</code> sorts the
          result.
        </p>
        <CompareTable
          head={["word", "page"]}
          rows={[
            ["apple", "31"],
            ["mango", "640"],
            ["rice", "87"],
            ["mango", "212"],
            ["salt", "5"],
            ["salt", "6"],
          ]}
        />
        <CodeBlock
          lang="sql"
          title="Which pages have mango?"
          code={`SELECT page
FROM recipe_words
WHERE word = 'mango'
ORDER BY page;`}
          output={`page
212
640`}
        />
        <p>
          <strong>In words:</strong> look at <code>recipe_words</code>, keep the rows where the word is mango, and show their pages, 212 then 640.
          The query says <em>what</em> you want. The database decides <em>how</em> to find it: read everything, or use an index.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A page of the book", "page (one block read from the disk)"],
            ["Turning every page", "sequential scan (Seq Scan)"],
            ["The sorted list at the back", "index (usually a B-tree)"],
            ["Going to the page the index names", "fetching the row"],
            ["A word that is on few pages", "selective"],
            ["Choosing between the two ways", "the query planner"],
          ]}
        />
      </Section>

      <Section id="btree" title="B+trees: why lookups are nearly free" eyebrow="Basics">
        <p>
          A database index is like the A–Z list, split over many pages. A top page says which lower page to open. That page may point lower again,
          until you reach the bottom. This shape is called a <strong>B+tree</strong>. It is the default index in PostgreSQL, MySQL and SQL Server.
          (PostgreSQL calls it a B-tree.)
        </p>
        <ul>
          <li>Each box in the tree is a <strong>node</strong>: one disk page with hundreds of sorted keys. A <strong>key</strong> here is a value you search by.</li>
          <li>The top node is the <strong>root</strong>. The bottom nodes are the <strong>leaves</strong>.</li>
          <li>Each leaf entry says where its row is. Leaves are also linked left to right.</li>
        </ul>
        <p>
          So the search starts at the root, picks the child whose range holds your key, and repeats down to a leaf. The leaf links make
          <strong> range</strong> searches cheap too: find the first value, then walk right. That serves <code>BETWEEN</code> (from one value to
          another) and <code>ORDER BY</code>.
        </p>
        <p>
          Halving splits the list in 2. One index page splits it in hundreds, so the tree stays very short. With 100 entries a page, three levels
          reach 100 × 100 × 100 = 1,000,000 rows. With about 250 entries a page:
        </p>
        <CompareTable
          head={["Levels", "Rows reached"]}
          rows={[
            ["1", "250"],
            ["2", "62,500"],
            ["3", "15,625,000"],
            ["4", "3,906,250,000"],
          ]}
        />
        <p>
          The number of levels is the tree&apos;s <strong>height</strong>. In short it is ceil(log250(rows)). log250 asks how many times 250 must be
          multiplied by itself to reach the row count. ceil means round up. A full scan grows in step with the table: twice the rows, twice the
          pages.
        </p>
        <p>In the figure, pick a key and a table size, then press “Run lookup”. Compare the two page counts.</p>
        <ScanVsTree />
        <p>A “point lookup” means finding one key.</p>
        <QuickCheck
          question="A table grows from 1 million to 250 million rows. Roughly how many more pages does a B+tree point lookup read?"
          options={["250 times more", "About 250 more", "About one or two more", "The same: 0 more"]}
          answer={2}
          explanation="Height is ceil(log250(rows)): 3 levels for 1M rows and 4 for 250M. The seq scan cost grows 250 times, but the index lookup only gains a level."
        />
      </Section>

      <Section id="composite" title="Composite indexes and the leftmost prefix" eyebrow="Intermediate">
        <p>
          A phone book is sorted by last name, then by first name. An index over two or more columns works the same way. It is called a{" "}
          <strong>composite index</strong>. An index on (a, b) is sorted by a. Rows with the same a are then sorted by b.
        </p>
        <p>
          So you can jump to a value of a, or to a pair of a and b. Jumping like this is called a <strong>seek</strong>. You cannot seek on b alone,
          because equal b values are scattered. This is the <strong>leftmost prefix</strong> rule: use the columns from the left, without skipping.
        </p>
        <p>
          Put columns tested with <code>=</code> first, then one range column (a test such as <code>&gt;</code>). Columns after a range can only
          filter, which means they are checked entry by entry.
        </p>
        <p>
          The condition must also compare the column itself to a value. The term for such a condition is <strong>sargable</strong>. These usually
          break the seek:
        </p>
        <ul>
          <li>a function around the column, such as <code>LOWER(name)</code>, which turns the name into small letters;</li>
          <li>
            a pattern that starts with <code>%</code>: <code>LIKE</code> matches a text pattern, and <code>%</code> means “any letters”;
          </li>
          <li>an <code>OR</code> across different columns.</li>
        </ul>
        <p>
          A pattern like <code>&apos;Br%&apos;</code> can seek. In PostgreSQL this needs the “C” sorting rules or a special index option,{" "}
          <code>text_pattern_ops</code>.
        </p>
        <p>Click each condition below. Watch how many entries are read and how many are returned.</p>
        <CompositeIndex />
        <Trap
          title="“an index on (a, b) helps any search on a or b”"
          wrong="Index on (last_name, first_name). WHERE first_name = 'Bob' will jump to the Bobs."
          right="It cannot seek. The Bobs are spread all over the list. Add an index that starts with first_name."
          why="The list is sorted by last_name first."
        />
        <Callout kind="tip" title="Column order">
          Put columns tested with = first. Put the range or ORDER BY column last. Between two = columns, the order rarely matters for seeks. Choose
          the order that serves the most queries. For example, lead with a column that other queries filter on alone.
        </Callout>
      </Section>

      <Section id="kinds" title="Clustered, non-clustered and covering indexes" eyebrow="Intermediate">
        <p>
          The cook book&apos;s index is separate from the recipes. A dictionary is different: the words themselves are in A–Z order. A{" "}
          <strong>covering</strong> index is a third case: the list already holds the answer, so you never open a page of the book.
        </p>
        <CompareTable
          head={["Kind", "What it is", "Trade-off"]}
          rows={[
            [
              "Clustered",
              "The table itself is stored in index order. Examples: the primary key in MySQL’s InnoDB, the clustered index in SQL Server. One per table.",
              "Range searches on that key read neighbouring pages. Other indexes then point to this key.",
            ],
            [
              "Non-clustered (secondary)",
              "A separate B+tree. Its leaves point to the row (a place in the table, or the primary key).",
              "Each match needs one more jump to get the row. Jumping around the disk is slow.",
            ],
            [
              "Covering",
              "An index that holds every column the query needs (in the key, or added with INCLUDE).",
              "Index-only scan: the table is not visited, but the index is bigger to keep up to date.",
            ],
          ]}
        />
        <p>
          (The <strong>primary key</strong> is the column that names each row and never repeats.) PostgreSQL has no clustered index in this sense.
          Its table is a <strong>heap</strong>: rows with no kept order. The command <code>CLUSTER</code> sorts it once but does not keep it sorted.
          In an interview, say which database you mean.
        </p>
        <p>
          This PostgreSQL sample builds a covering index for one query. <code>CREATE INDEX name ON table (columns)</code> builds an index.{" "}
          <code>INCLUDE</code> stores extra columns in the leaves without sorting by them.
        </p>
        <CodeBlock
          lang="sql"
          title="A covering index"
          code={`-- Query: SELECT amount FROM payments WHERE user_id = 42 AND status = 'ok';
CREATE INDEX payments_user_status ON payments (user_id, status) INCLUDE (amount);
-- The index holds all three columns, so PostgreSQL can use an Index Only Scan.`}
        />
        <p>
          <strong>In words:</strong> sort by <code>user_id</code>, then <code>status</code>, and carry <code>amount</code> along. The query finds
          user 42 with status ok and reads the amount right there. Lines starting with <code>--</code> are comments that the database skips.
        </p>
        <Callout kind="note" title="Going deeper: the visibility map">
          PostgreSQL notes which table pages hold only rows that everyone may see. This note is the <strong>visibility map</strong>. A cleanup job
          called <code>VACUUM</code> updates it. For pages not marked there, an index-only scan must still visit the table.
        </Callout>
      </Section>

      <Section id="planner" title="Reading plans and trusting the planner" eyebrow="Advanced">
        <p>
          For “salt” you read the whole book, even though there is an index. The database makes the same call. The part that decides is the{" "}
          <strong>query planner</strong>. It guesses the work for each way and takes the cheapest. The chosen route is the{" "}
          <strong>query plan</strong>.
        </p>
        <p>
          To guess, it uses <strong>statistics</strong>: stored facts about the table, such as how many rows have each value. It usually picks a Seq
          Scan when:
        </p>
        <ul>
          <li>
            the condition is not <strong>selective</strong> enough (as a rough guide, more than a few percent of rows match, but it depends);
          </li>
          <li>the table is tiny;</li>
          <li>
            the statistics suggest it. Old statistics are a common cause of a bad plan. The command <code>ANALYZE</code> refreshes them.
          </li>
        </ul>
        <p>
          Reading 40% of the rows through an index means thousands of jumps between pages. One pass from start to end is then cheaper.
        </p>
        <p>
          The figure joins two tables. A <strong>join</strong> puts rows side by side when a key matches. There are two ways you will see here:
        </p>
        <ul>
          <li><strong>Nested Loop</strong>: for each row on one side, look up its matches on the other.</li>
          <li><strong>Hash Join</strong>: build a quick lookup list in memory from the small side, then pass the big side through it.</li>
        </ul>
        <p>“Cost” is the planner&apos;s own unit of work. Choose which indexes exist, and watch the total cost and the steps change.</p>
        <ExplainPlan />
        <p>
          To see a real plan, put <code>EXPLAIN</code> in front of a query. This PostgreSQL sample does it in two ways.
        </p>
        <CodeBlock
          lang="sql"
          title="Measuring instead of guessing"
          code={`EXPLAIN SELECT * FROM orders WHERE customer_id = 42;           -- the plan only, nothing runs
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE customer_id = 42;
-- ANALYZE actually runs it: compare "rows=" (estimate) with "actual rows=",
-- check "Buffers: shared hit/read", and look for a Seq Scan on a big table.`}
        />
        <p>
          <strong>In words:</strong> the first line shows the planned route for customer 42&apos;s orders. The second runs the query and reports what
          really happened. <code>*</code> means all columns. In “Buffers”, “hit” pages were already in memory and “read” pages were not.
        </p>
        <Trap
          title="“EXPLAIN only looks, so it is always safe”"
          wrong="Run EXPLAIN ANALYZE on a DELETE to see its plan."
          right="EXPLAIN ANALYZE really runs it, so rows are deleted. Put BEGIN before it and ROLLBACK after it to undo."
          why="Plain EXPLAIN only plans. Adding ANALYZE executes the statement, and that includes UPDATE."
        />
        <QuickCheck
          question="WHERE status = 'active' matches 60% of a big table, and status is indexed. What will the planner most likely do?"
          options={["Index Scan, because an index exists", "Seq Scan, because it is cheaper than millions of random fetches", "Refuse to run the query", "Rebuild the index"]}
          answer={1}
          explanation="With low selectivity, nearly every page has to be read anyway. One sequential pass beats bouncing between the index and the heap."
        />
      </Section>

      <Section id="writes" title="The cost side: reads vs writes" eyebrow="Advanced">
        <p>
          Every new recipe must be written into the book&apos;s index too. In a database, each <code>INSERT</code> (add a row) adds an entry to every
          index. An <code>UPDATE</code> (change a row) of an indexed column adds index entries too.
        </p>
        <p>
          Indexes also use disk and memory, and slow down loading lots of rows at once. So a table with many writes should keep only the indexes
          that earn their keep. Drop unused ones. PostgreSQL counts index use in <code>pg_stat_user_indexes</code>.
        </p>
        <p>Move the slider and switch the operation. Watch how many pages change.</p>
        <WriteCost />
        <SubHeading>When the table is too big: partitioning</SubHeading>
        <p>
          Think of one cook book per season. <strong>Partitioning</strong> splits a huge table into pieces, for example one per month. The column
          that decides the piece is the <strong>partition key</strong>. A query that filters on it reads only the matching pieces. Old data can be
          dropped almost at once. Partitioning works together with indexes. It does not replace them.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "Finding “mango”: no index vs index, in the 1,000-page book?", back: "No index: up to 1,000 pages. Index: about 10 halvings of 1,000 words + 2 pages = about 12 steps." },
            { front: "About how many rows can a 3-level tree with 100 entries a page reach?", back: "100 × 100 × 100 = 1,000,000 rows." },
            { front: "Which searches can an index on (a, b) seek on?", back: "On a, or on a and b. Not on b alone." },
            { front: "Why can the database skip an index that exists?", back: "If many rows match, or the table is tiny, jumping to rows costs more than one pass through the table." },
            { front: "Why does every index make writes slower?", back: "Each new row also needs an entry in every index, kept in sorted order." },
            { front: "Is WHERE LOWER(name) = 'lee' served by an index on name?", back: "Not by a plain one: it stores name, not LOWER(name). Make an index on LOWER(name)." },
            { front: "Does EXPLAIN ANALYZE on a DELETE only show the plan?", back: "No. It runs the DELETE. Use BEGIN and ROLLBACK to undo it." },
            { front: "What is a covering index?", back: "One that holds every column the query needs, so the table may not be visited at all." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/filtering-and-nulls", title: "Filtering and NULLs", why: "The WHERE tests that an index can or cannot help with." },
            { href: "/sql/joins", title: "Joins", why: "An index on the join key can change how two tables are matched." },
            { href: "/sql/query-execution-order", title: "Query execution order", why: "What a query means, as opposed to the route the planner takes." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "B+tree lookups are logarithmic", body: "Logarithmic means the steps grow very slowly. Usually 3 or 4 page reads find one row among millions. A full scan reads everything." },
            { title: "Leftmost prefix", body: "An index on (a, b) serves a, and (a, b), but not b alone by seeking. = columns first, then one range. Columns after a range only filter." },
            { title: "Keep conditions sargable", body: "No function on the indexed column and no leading %. OR across columns usually needs separate indexes or UNION (join two results)." },
            { title: "Selectivity decides", body: "An index helps when it narrows the result to a small part of the table. For a big part, a Seq Scan is usually right." },
            { title: "Indexes cost writes", body: "Each index adds work to INSERT and many UPDATEs, and takes space. Measure with EXPLAIN (ANALYZE, BUFFERS), and keep what is used." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What does an index do, and what is the downside?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it makes finding rows faster and makes changing them slower.
                </p>
                <p>
                  It keeps a sorted structure (usually a B+tree) over one or more columns. Lookups, range searches and sorting can then avoid reading
                  the whole table. The price is extra storage and slower writes: <code>INSERT</code>, <code>DELETE</code> and updates of indexed
                  columns cause index work, now or at cleanup.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why can a query on an indexed column still do a sequential scan?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the database thinks reading the whole table is cheaper.
                </p>
                <p>
                  The planner compares costs. If many rows match, the table is small, or the statistics say so, one pass beats many jumps from index
                  to table. Another reason is a condition that is not sargable, such as a function on the column.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "You have an index on (last_name, first_name). Which of these use it: WHERE first_name = 'Bob'; WHERE last_name = 'Lee'; WHERE last_name LIKE 'L%'; WHERE last_name LIKE '%ee'?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the second and third can seek; the first and fourth cannot.
                </p>
                <p>
                  <code>= &apos;Lee&apos;</code> uses the left column. <code>LIKE &apos;L%&apos;</code> is a range (in PostgreSQL with the “C” rules or{" "}
                  <code>text_pattern_ops</code>). The first skips the left column: at best the whole index is read, or a “skip scan” is used where the
                  database supports it. <code>&apos;%ee&apos;</code> starts with <code>%</code>, so the sorted order gives no place to jump to.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is a covering index and why is it fast?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the index already holds everything the query asks for.
                </p>
                <p>
                  The columns are in the key or in <code>INCLUDE</code>. The database answers from the index alone (an index-only scan) and avoids
                  jumping into the table. The price is a bigger index. In PostgreSQL the visibility map must be up to date for this to work well.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How would you debug a slow query?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> measure the real plan, find the expensive step, fix it, and measure again.
                </p>
                <p>
                  Run <code>EXPLAIN (ANALYZE, BUFFERS)</code>. Compare estimated and actual rows. A big gap points to old statistics (run{" "}
                  <code>ANALYZE</code>) or to conditions on columns that move together. Look for Seq Scans on big tables, sorts that run out of memory
                  and use the disk, and nested loops that repeat a huge number of times. Then add an index, rewrite the query or improve the
                  statistics.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A table gets 20,000 inserts per second and has 12 indexes. Reads are fine, writes are slow. What do you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> remove the indexes that reads do not need.
                </p>
                <p>
                  Each insert changes 13 structures: the table and 12 indexes. This extra work is called <strong>write amplification</strong>. Check
                  use with <code>pg_stat_user_indexes</code>. Drop unused and repeated indexes (one on (a) usually adds nothing beside one on (a, b)),
                  and merge overlapping ones. Use <strong>partial indexes</strong>, which cover only the rows you search often. Consider writing rows
                  in batches, or partitioning.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
