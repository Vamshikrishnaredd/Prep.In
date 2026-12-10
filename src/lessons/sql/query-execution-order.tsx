import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { AliasScope, ClauseOrderGame, PipelineRunner, QeoTables, WillItRun } from "./widgets/query-execution-order";

export default function QueryExecutionOrder() {
  return (
    <>
      <Lead>
        <p>
          SQL is written in one order and evaluated in another. Almost every &quot;why does this query fail?&quot; question in an interview (aliases
          in WHERE, aggregates in WHERE, window functions you can&apos;t filter on, DISTINCT with ORDER BY) is answered by that hidden order. Learn
          the pipeline once and you can predict errors before you run anything, and explain them out loud like a senior engineer.
        </p>
      </Lead>

      <Section id="written-vs-run" title="Written order is not run order" eyebrow="Basics">
        <p>
          You write <code>SELECT … FROM … WHERE …</code>, but the database logically starts with <code>FROM</code>: first it needs rows, then it
          filters them, groups them, filters the groups, and only then computes the output columns. Before reading on, test your instinct.
        </p>
        <ClauseOrderGame />
        <CompareTable
          head={["#", "Clause", "What it does", "What it can see"]}
          rows={[
            ["1", "FROM", "Picks the source table(s)", "Raw table rows"],
            ["2", "JOIN … ON", "Combines rows from another table", "Columns of both tables"],
            ["3", "WHERE", "Keeps rows where the condition is TRUE", "Single rows; no aggregates, no SELECT aliases"],
            ["4", "GROUP BY", "Folds rows into one bucket per key", "Row columns"],
            ["5", "HAVING", "Keeps groups where the condition is TRUE", "Grouping columns and aggregates"],
            ["6", "SELECT", "Computes output columns, aggregates and window functions", "Groups (or rows if no GROUP BY)"],
            ["7", "DISTINCT", "Removes duplicate output rows", "Only the selected columns"],
            ["8", "ORDER BY", "Sorts the output", "SELECT aliases, plus input columns (unless DISTINCT)"],
            ["9", "LIMIT / OFFSET", "Keeps a slice of the sorted output", "The final rows"],
          ]}
        />
        <Callout kind="intuition">
          <p>
            Each clause receives the <em>output</em> of the previous one, like stages in a data pipeline. A clause can only refer to things that exist at
            its stage. That single rule explains every error in this lesson.
          </p>
        </Callout>
      </Section>

      <Section id="watch-it-run" title="Watch a query run" eyebrow="See it">
        <p>
          Here are the two tables we&apos;ll query. Note order 107: it references user 9, who doesn&apos;t exist (think: an account that was deleted).
        </p>
        <QeoTables />
        <p>
          Now step through the query below one clause at a time. Watch the row count at each stage: rows disappear at JOIN, WHERE and LIMIT; rows
          turn into groups at GROUP BY; whole groups disappear at HAVING; and new columns only appear at SELECT.
        </p>
        <PipelineRunner />
        <QuickCheck
          question={
            <>
              In <code>SELECT DISTINCT country … ORDER BY country LIMIT 2</code>, does LIMIT keep 2 rows before or after duplicates are removed?
            </>
          }
          options={[
            "Before: LIMIT picks 2 rows, then DISTINCT may shrink them to 1",
            "After: DISTINCT runs first, so you get 2 different countries",
            "It depends on whether there is an index on country",
            "LIMIT and DISTINCT can't be combined",
          ]}
          answer={1}
          explanation={
            <>
              DISTINCT is stage 7, ORDER BY stage 8, LIMIT stage 9. You always get up to 2 <em>distinct</em> countries, sorted. Indexes change speed,
              never the result.
            </>
          }
        />
      </Section>

      <Section id="aliases" title="Aliases are born in SELECT" eyebrow="Core">
        <p>
          A column alias (<code>AS net</code>) is created when SELECT runs, at stage 6. Clauses at stages 1–5 run before it exists; ORDER BY at stage 8
          runs after. The widget below lets you place a reference to the alias in different clauses and shows what PostgreSQL says.
        </p>
        <AliasScope />
        <p>Three standard workarounds when you need an alias earlier than stage 6:</p>
        <CodeBlock
          lang="sql"
          title="Filter on a computed column"
          code={`-- 1. Repeat the expression
SELECT order_id, amount - discount AS net
FROM orders
WHERE amount - discount > 50;

-- 2. Compute it in a CTE (or subquery), then filter
WITH t AS (
  SELECT order_id, amount - discount AS net
  FROM orders
)
SELECT * FROM t WHERE net > 50;

-- 3. PostgreSQL: LATERAL makes the value available to WHERE
SELECT o.order_id, x.net
FROM orders o
CROSS JOIN LATERAL (SELECT o.amount - o.discount AS net) AS x
WHERE x.net > 50;`}
        />
        <QuickCheck
          question="Which of these WHERE clauses is valid in PostgreSQL?"
          options={[
            <>
              <code>WHERE net &gt; 50</code>, where <code>net</code> is a SELECT alias
            </>,
            <>
              <code>WHERE amount - discount &gt; 50</code>
            </>,
            <>
              <code>WHERE ROW_NUMBER() OVER (ORDER BY amount) = 1</code>
            </>,
            <>
              <code>WHERE COUNT(*) &gt; 1</code>
            </>,
          ]}
          answer={1}
          explanation={
            <>
              Only plain row expressions are allowed in WHERE. Aliases don&apos;t exist yet (stage 6), aggregates need groups (stages 4–5), and window
              functions are computed in SELECT. The fix for the last two is HAVING and a subquery respectively.
            </>
          }
        />
      </Section>

      <Section id="predict-errors" title="Predict the error before you run it" eyebrow="Practice">
        <p>
          Interviewers love showing a short query and asking &quot;will this work?&quot;. With the pipeline in your head you can answer every one of
          these by asking a single question: <em>does this thing exist yet at this stage?</em>
        </p>
        <WillItRun />
        <SubHeading>Logical order vs physical execution</SubHeading>
        <p>
          The pipeline is the <strong>logical</strong> order: it defines what the result must be. The optimizer is free to execute things differently
          as long as the result is identical. It pushes WHERE filters down into scans and below joins, reorders joins, uses an index instead of
          reading the whole table, and turns <code>ORDER BY … LIMIT 10</code> into a cheap top-10 heap instead of a full sort. Use <code>EXPLAIN</code>{" "}
          to see the physical plan; use the logical order to reason about correctness.
        </p>
        <Callout kind="pitfall">
          <p>
            <code>LIMIT</code> without <code>ORDER BY</code> returns an arbitrary set of rows, and the set can change between runs (parallel scans,
            different plans). And if your ORDER BY key has ties, rows at the cut-off are also arbitrary: add a unique tie-breaker like{" "}
            <code>ORDER BY created_at DESC, order_id DESC</code>.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The order", body: "FROM → JOIN/ON → WHERE → GROUP BY → HAVING → SELECT (incl. window functions) → DISTINCT → ORDER BY → LIMIT." },
            { title: "WHERE vs HAVING", body: "WHERE filters rows before grouping (no aggregates). HAVING filters groups after aggregation." },
            { title: "Aliases", body: "Born in SELECT. Usable in ORDER BY; not in WHERE or HAVING. GROUP BY alias works in PostgreSQL/MySQL but isn't standard." },
            { title: "Window functions", body: "Computed in SELECT, so you can't filter on them in WHERE: wrap in a CTE/subquery or use QUALIFY." },
            { title: "DISTINCT + ORDER BY", body: "ORDER BY runs after DISTINCT, so it may only sort by selected columns." },
            { title: "Logical ≠ physical", body: "The optimizer reorders work for speed, but the result always matches the logical pipeline." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the logical order of evaluation of a SELECT statement, and why does it matter?",
            a: (
              <>
                <p>
                  FROM (and JOINs with their ON conditions) → WHERE → GROUP BY → HAVING → SELECT (expressions, aggregates, window functions) → DISTINCT →
                  ORDER BY → LIMIT/OFFSET. It matters because each clause can only reference what earlier clauses produced: that is why aliases fail in
                  WHERE, aggregates fail in WHERE, window functions can&apos;t be filtered without a subquery, and ORDER BY can use aliases.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: (
              <>
                Why does <code>WHERE revenue &gt; 100</code> fail when <code>revenue</code> is defined in the SELECT list? Give two fixes.
              </>
            ),
            a: (
              <>
                <p>
                  WHERE is evaluated before SELECT, so the alias doesn&apos;t exist yet. If revenue is a row expression, repeat it in WHERE or compute it in
                  a CTE first. If it&apos;s an aggregate (e.g. <code>SUM(amount) AS revenue</code>), the filter belongs in HAVING:
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT user_id, SUM(amount) AS revenue
FROM orders
GROUP BY user_id
HAVING SUM(amount) > 100;`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Can you use HAVING without GROUP BY? What does it return?",
            a: (
              <p>
                Yes. Without GROUP BY, an aggregate query treats the whole (filtered) table as a single group, so HAVING decides whether that one row is
                returned at all. <code>SELECT COUNT(*) FROM orders HAVING COUNT(*) &gt; 1000</code> returns one row if there are more than 1,000 orders
                and zero rows otherwise.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you keep only the latest order per user, given that window functions can't go in WHERE?",
            a: (
              <>
                <p>
                  Compute the window function in an inner query (stage 6 there), then filter in the outer query&apos;s WHERE (stage 3 there). Snowflake,
                  BigQuery and DuckDB also offer <code>QUALIFY</code>, a filter that runs after window functions.
                </p>
                <CodeBlock
                  lang="sql"
                  code={`WITH ranked AS (
  SELECT o.*,
         ROW_NUMBER() OVER (PARTITION BY user_id
                            ORDER BY created_at DESC, order_id DESC) AS rn
  FROM orders o
)
SELECT * FROM ranked WHERE rn = 1;`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Does the database really execute FROM first and SELECT sixth?",
            a: (
              <p>
                Logically yes, physically not necessarily. The logical order defines the result; the optimizer may push predicates into scans or below
                joins, reorder joins, read only an index, stream rows through several stages at once, or stop early for{" "}
                <code>ORDER BY … LIMIT</code> using a top-N sort. Any physical plan is allowed as long as it returns what the logical order defines.
              </p>
            ),
          },
          {
            level: "Hard",
            q: (
              <>
                Why does <code>SELECT DISTINCT country FROM users ORDER BY name</code> fail? Fix it to list countries ordered by their alphabetically
                first user.
              </>
            ),
            a: (
              <>
                <p>
                  DISTINCT (stage 7) collapses rows before ORDER BY (stage 8). After that, a country has several names, so there is no single value to
                  sort by and PostgreSQL raises &quot;for SELECT DISTINCT, ORDER BY expressions must appear in select list&quot;. Say which name you mean
                  with an aggregate:
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT country
FROM users
GROUP BY country
ORDER BY MIN(name);`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: (
              <>
                Is <code>SELECT * FROM orders ORDER BY created_at DESC LIMIT 10</code> deterministic?
              </>
            ),
            a: (
              <p>
                Only if <code>created_at</code> is unique. If the 10th and 11th rows tie on the timestamp, which one is returned depends on the physical
                plan and can change between runs, breaking pagination and tests. Add a unique tie-breaker:{" "}
                <code>ORDER BY created_at DESC, order_id DESC</code>. Without any ORDER BY the 10 rows are completely arbitrary.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
