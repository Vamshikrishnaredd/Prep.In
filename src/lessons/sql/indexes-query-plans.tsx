import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { CompositeIndex, ExplainPlan, ScanVsTree, WriteCost } from "./widgets/indexes-query-plans";

export default function Lesson() {
  return (
    <>
      <Lead>
        An index is a second, sorted copy of some columns that lets the database jump to the rows it needs instead of reading the whole table. Most
        &ldquo;why is this query slow?&rdquo; interview questions come down to three things: is there a usable index, will the planner choose it, and
        what does it cost to keep.
      </Lead>

      <Section id="btree" title="B+trees: why lookups are nearly free" eyebrow="Basics">
        <p>
          Default indexes in PostgreSQL, MySQL and SQL Server are B+trees. Each node is a disk page holding hundreds of sorted keys, so the tree is very wide and very
          shallow. Search starts at the root, picks the child whose range contains the key, and repeats until it reaches a leaf. Leaves hold the keys with a pointer
          to the row and are chained left to right, which makes range scans (BETWEEN, ORDER BY) cheap too.
        </p>
        <p>
          With about 250 keys per page, three levels already cover 250³ ≈ 15 million rows. Lookup cost grows like log base 250 of the table size, while a scan grows
          linearly. Try a hit, a miss and a bigger table below.
        </p>
        <ScanVsTree />
        <QuickCheck
          question="A table grows from 1 million to 250 million rows. Roughly how many more pages does a B+tree point lookup read?"
          options={["250 times more", "About 250 more", "About one or two more", "The same: 0 more"]}
          answer={2}
          explanation="Height is ceil(log250(rows)): 3 levels for 1M rows and 4 for 250M. The seq scan cost grows 250 times, but the index lookup only gains a level."
        />
      </Section>

      <Section id="composite" title="Composite indexes and the leftmost prefix" eyebrow="Intermediate">
        <p>
          A composite index on (a, b) is sorted by a, then by b within equal a. That ordering is the whole story: you can seek on a, or on a and b, but not on b alone, because
          the b values are scattered. The rule of thumb is equality columns first, then one range column; anything after a range can only filter.
        </p>
        <p>
          Also watch for <em>sargability</em>: the condition must compare the raw indexed column to a value. Wrapping the column in a function, a leading wildcard, or an OR across
          different columns all break the seek. Click through the cases.
        </p>
        <CompositeIndex />
        <Callout kind="tip" title="Column order">
          Put equality-filtered columns first and the range or ORDER BY column last. Between two equality columns, order rarely matters for seeks, so choose the order that
          lets one index serve the most queries (a leading column that other queries also filter on alone).
        </Callout>
      </Section>

      <Section id="kinds" title="Clustered, non-clustered and covering indexes" eyebrow="Intermediate">
        <CompareTable
          head={["Kind", "What it is", "Trade-off"]}
          rows={[
            ["Clustered", "The table itself is stored in index order (InnoDB primary key, SQL Server clustered index). One per table.", "Range scans on that key read neighbouring pages. Secondary indexes then point to the primary key."],
            ["Non-clustered (secondary)", "A separate B+tree whose leaves point to the row (heap location or primary key).", "Each hit needs an extra hop to fetch the row, which is random I/O."],
            ["Covering", "An index that contains every column the query needs (INCLUDE columns, or all in the key).", "Index-only scan: no heap visits at all, but a bigger index to maintain."],
          ]}
        />
        <p>
          PostgreSQL has no clustered index in this sense: its table is always a heap, and <code>CLUSTER</code> reorders it once without keeping it ordered. Be explicit about which
          engine you mean in an interview.
        </p>
        <CodeBlock
          lang="sql"
          title="A covering index"
          code={`-- Query: SELECT amount FROM payments WHERE user_id = 42 AND status = 'ok';
CREATE INDEX payments_user_status ON payments (user_id, status) INCLUDE (amount);
-- The whole query is answered from the index: Index Only Scan.`}
        />
      </Section>

      <Section id="planner" title="Reading plans and trusting the planner" eyebrow="Advanced">
        <p>
          The planner estimates the cost of each strategy from table statistics and takes the cheapest. An index isn&apos;t automatically better: reading 40% of the rows through
          an index means thousands of random page fetches, which is slower than one sequential pass. So the planner picks a Seq Scan when the filter is not <em>selective</em> enough
          (roughly, when more than a few percent of the rows match), when the table is tiny, or when its statistics say so. Stale statistics (run ANALYZE) are a common
          cause of a bad plan.
        </p>
        <p>
          Below, the same join runs with different indexes. Watch which nodes change, and which index actually moves the total cost.
        </p>
        <ExplainPlan />
        <CodeBlock
          lang="sql"
          title="Measuring instead of guessing"
          code={`EXPLAIN SELECT * FROM orders WHERE customer_id = 42;           -- the plan only, nothing runs
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE customer_id = 42;
-- ANALYZE actually runs it: compare "rows=" (estimate) with "actual rows=",
-- check "Buffers: shared hit/read", and look for a Seq Scan on a big table.`}
        />
        <Callout kind="pitfall" title="EXPLAIN ANALYZE really executes">
          EXPLAIN ANALYZE on an UPDATE or DELETE modifies data. Wrap it in BEGIN ... ROLLBACK when you are experimenting.
        </Callout>
        <QuickCheck
          question="WHERE status = 'active' matches 60% of a big table, and status is indexed. What will the planner most likely do?"
          options={["Index Scan, because an index exists", "Seq Scan, because it is cheaper than millions of random fetches", "Refuse to run the query", "Rebuild the index"]}
          answer={1}
          explanation="With low selectivity, nearly every page has to be read anyway. One sequential pass beats bouncing between the index and the heap."
        />
      </Section>

      <Section id="writes" title="The cost side: reads vs writes" eyebrow="Advanced">
        <p>
          Every index is a data structure that must be kept in step with the table. Each INSERT adds an entry to every index, and an UPDATE of an indexed column
          does too. Indexes also use disk and memory, and slow down bulk loads, so write-heavy tables should keep only the indexes that earn their keep (drop unused ones; check
          pg_stat_user_indexes).
        </p>
        <WriteCost />
        <SubHeading>When the table is just too big: partitioning</SubHeading>
        <p>
          Partitioning splits one huge table into physical pieces (for example by month), so queries filtering on the partition key read only the relevant pieces, and old data can
          be dropped instantly. It complements indexes; it doesn&apos;t replace them.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "B+tree lookups are logarithmic", body: "Height is about log base fanout of the row count, so 3 or 4 page reads find one row among millions. A full scan reads everything." },
            { title: "Leftmost prefix", body: "An index on (a, b) serves a, and (a, b), but not b alone. Equalities first, then one range; columns after a range only filter." },
            { title: "Keep predicates sargable", body: "No functions on the indexed column, no leading wildcards, and OR across different columns usually needs separate indexes or UNION." },
            { title: "Selectivity decides", body: "An index helps when it narrows the result to a small fraction of the table. For a big fraction the planner rightly chooses a Seq Scan." },
            { title: "Indexes cost writes", body: "Each index multiplies the work of INSERT and UPDATE and takes space. Measure with EXPLAIN (ANALYZE, BUFFERS), then add only what is used." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "What does an index do, and what is the downside?", a: "It keeps a sorted structure (usually a B+tree) over one or more columns so lookups, range scans and sorts avoid reading the whole table. The downside is extra storage and slower writes, since every INSERT, DELETE and indexed-column UPDATE must also maintain the index." },
          { level: "Easy", q: "Why can a query on an indexed column still do a sequential scan?", a: "The planner compares costs. If the filter matches a large share of the rows, or the table is small, or statistics suggest so, reading sequentially is cheaper than many random index-to-heap fetches. Another reason is a non-sargable predicate, such as a function on the column." },
          { level: "Medium", q: "You have an index on (last_name, first_name). Which of these use it: WHERE first_name = 'Bob'; WHERE last_name = 'Lee'; WHERE last_name LIKE 'L%'; WHERE last_name LIKE '%ee'?", a: "The second and third can seek (a leftmost-prefix equality and a trailing-wildcard range). The first can't seek because it skips the leading column (at best a full index scan, or a skip scan in engines that support it). The fourth has a leading wildcard, so ordering is useless and the index can't be used for a seek." },
          { level: "Medium", q: "What is a covering index and why is it fast?", a: "An index containing all columns a query needs, via key columns or INCLUDE. The engine answers from the index alone (an index-only scan) without visiting the table, which avoids the random heap I/O. The price is a larger index, and in PostgreSQL the visibility map must be up to date for it to work well." },
          { level: "Medium", q: "How would you debug a slow query?", a: "Run EXPLAIN (ANALYZE, BUFFERS) and find the costly node. Compare estimated and actual rows: a large mismatch means stale statistics (run ANALYZE) or correlated predicates. Look for Seq Scans on big tables, sorts that spill to disk, and nested loops with huge loop counts. Then fix with an index, a query rewrite or better statistics, and re-measure." },
          { level: "Hard", q: "A table gets 20,000 inserts per second and has 12 indexes. Reads are fine, writes are slow. What do you do?", a: "Each insert modifies 13 structures, so write amplification is the bottleneck. Audit usage (for example pg_stat_user_indexes), drop unused and redundant indexes (an index on (a) is redundant with (a, b)), merge overlapping ones, use partial indexes for hot subsets, and consider batching writes or partitioning. Keep only the indexes that read queries really need." },
        ]}
      />
    </>
  );
}
