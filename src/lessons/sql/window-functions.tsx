import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { FrameExplorer, GroupVsWindow, RankTies, WindowBuilder } from "./widgets/window-functions";

export default function Lesson() {
  return (
    <>
      <Lead>
        A window function computes a value for each row by looking at a related set of rows, its window, without collapsing
        anything. It is the tool behind most senior SQL interview questions: top-N per group, running totals, day-over-day change
        and deduplication.
      </Lead>

      <Section id="idea" title="Aggregate without collapsing" eyebrow="Basics">
        <p>
          <code>GROUP BY</code> folds many rows into one and throws the detail away. Add <code>OVER (...)</code> to an aggregate and
          the same calculation is computed per row instead, so you can show each rep next to their department total.
        </p>
        <GroupVsWindow />
        <Callout kind="definition" title="Anatomy">
          <code>func(...) OVER (PARTITION BY ... ORDER BY ... frame)</code>. <strong>PARTITION BY</strong> splits rows into
          independent groups, <strong>ORDER BY</strong> sorts inside each group, and the <strong>frame</strong> says which of those
          rows feed the function for the current row. All three parts are optional.
        </Callout>
      </Section>

      <Section id="builder" title="Build one yourself" eyebrow="Core">
        <p>
          Pick a function, a partition and an ordering and read the result column. Then click rows: the highlighted rows are the ones
          that row&apos;s window looked at. Try <code>LAG</code> with <code>ORDER BY day</code> to compare each sale with the previous
          one in the same department.
        </p>
        <WindowBuilder />
        <QuickCheck
          question={
            <>
              You write <code>SUM(amount) OVER (PARTITION BY dept)</code> with no ORDER BY. What does each East row show?
            </>
          }
          options={[
            "A running total that grows row by row",
            "The same East total on every East row",
            "The grand total of all departments",
            "An error, because ORDER BY is required",
          ]}
          answer={1}
          explanation="Without ORDER BY the frame is the entire partition, so every row in it sees the same sum. Adding ORDER BY is what turns it into a running total."
        />
      </Section>

      <Section id="ranking" title="Ranking, ties and top-N" eyebrow="Core">
        <p>
          The three ranking functions only differ when values tie. Imagine scores 100, 90, 90, 80:
        </p>
        <CompareTable
          head={["score", "ROW_NUMBER", "RANK", "DENSE_RANK"]}
          rows={[
            ["100", "1", "1", "1"],
            ["90", "2", "2", "2"],
            ["90", "3", "2", "2"],
            ["80", "4", "4", "3"],
          ]}
          caption="RANK leaves a gap after a tie, DENSE_RANK does not, ROW_NUMBER never repeats."
        />
        <RankTies />
        <Callout kind="pitfall" title="You cannot filter on a window result with WHERE">
          Window functions are evaluated after <code>WHERE</code>, <code>GROUP BY</code> and <code>HAVING</code>, so
          <code> WHERE rnk = 1</code> in the same query fails. Wrap the query in a CTE or subquery and filter outside (Snowflake,
          BigQuery and DuckDB also offer <code>QUALIFY</code>).
        </Callout>
        <CodeBlock
          lang="sql"
          title="Top 2 sales per department (ties included)"
          code={`WITH ranked AS (
  SELECT rep, dept, amount,
         DENSE_RANK() OVER (PARTITION BY dept ORDER BY amount DESC) AS rnk
  FROM   sales
)
SELECT rep, dept, amount
FROM   ranked
WHERE  rnk <= 2;          -- the filter lives outside the window query`}
          highlightLines={[8]}
        />
        <QuickCheck
          question="Amounts in one partition are 200, 200, 150, 80, ordered DESC. What does RANK give the 150?"
          options={["2", "3", "4", "1"]}
          answer={1}
          explanation="Two rows sort ahead of it, so RANK = 2 + 1 = 3. DENSE_RANK would say 2, because only one distinct value is ahead."
        />
      </Section>

      <Section id="frames" title="Frames: running totals and moving averages" eyebrow="Advanced">
        <p>
          Once you add <code>ORDER BY</code> to an aggregate, the frame decides how much of the partition each row sees. The
          default is <code>RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>: everything from the start through the
          current row <em>and all of its ties</em>. <code>ROWS</code> counts physical rows instead.
        </p>
        <FrameExplorer />
        <Callout kind="pitfall" title="The default frame bites LAST_VALUE">
          <code>LAST_VALUE(x) OVER (PARTITION BY g ORDER BY d)</code> returns the current row&apos;s value, because the default frame
          stops at the current row. Use <code>ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING</code>, or flip the sort and
          use <code>FIRST_VALUE</code>.
        </Callout>
      </Section>

      <Section id="patterns" title="Interview patterns" eyebrow="Advanced">
        <CodeBlock
          lang="sql"
          title="Running total and 7-row moving average"
          code={`SELECT day, revenue,
       SUM(revenue) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       AVG(revenue) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)         AS moving_avg_7
FROM   daily_revenue;`}
        />
        <CodeBlock
          lang="sql"
          title="Day-over-day change with LAG"
          code={`WITH d AS (
  SELECT day, revenue,
         LAG(revenue) OVER (ORDER BY day) AS prev_revenue
  FROM   daily_revenue
)
SELECT day, revenue,
       revenue - prev_revenue                                    AS change,
       ROUND(100.0 * (revenue - prev_revenue) / NULLIF(prev_revenue, 0), 1) AS pct_change
FROM   d;                  -- first day has prev_revenue = NULL, so change is NULL`}
        />
        <CodeBlock
          lang="sql"
          title="Deduplicate: keep the latest row per email"
          code={`WITH d AS (
  SELECT *,
         ROW_NUMBER() OVER (PARTITION BY email ORDER BY created_at DESC, id DESC) AS rn
  FROM   users
)
SELECT * FROM d WHERE rn = 1;     -- the id tiebreaker makes the winner deterministic`}
        />
        <CodeBlock
          lang="sql"
          title="Share of department total"
          code={`SELECT rep, dept, amount,
       ROUND(100.0 * amount / SUM(amount) OVER (PARTITION BY dept), 1) AS pct_of_dept
FROM   sales;`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Windows keep rows", body: "GROUP BY collapses to one row per group; OVER (...) adds a computed column to every input row." },
            { title: "Ranking on ties", body: "ROW_NUMBER is unique (ties broken arbitrarily), RANK repeats then skips, DENSE_RANK repeats without gaps." },
            { title: "Filter via CTE", body: "Windows run after WHERE/GROUP BY/HAVING, so filter on rn or rnk in an outer query (or QUALIFY where supported)." },
            { title: "Default frame", body: "With ORDER BY it is RANGE UNBOUNDED PRECEDING to CURRENT ROW, so ties share a value. Without ORDER BY it is the whole partition." },
            { title: "ROWS vs RANGE", body: "ROWS counts physical rows (moving averages); RANGE groups tied values or value distances (calendar windows). Add a unique tiebreaker to ORDER BY." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between GROUP BY and a window function?",
            a: "GROUP BY reduces each group to a single row, so non-aggregated columns disappear. A window function computes the same aggregate but returns it on every input row, so the detail columns stay available next to the aggregate.",
          },
          {
            level: "Easy",
            q: "ROW_NUMBER vs RANK vs DENSE_RANK?",
            a: "All number rows in a partition by the ORDER BY. ROW_NUMBER gives a unique 1..n and breaks ties arbitrarily. RANK gives tied rows the same number and skips the following ones (1, 2, 2, 4). DENSE_RANK gives ties the same number without gaps (1, 2, 2, 3).",
          },
          {
            level: "Medium",
            q: "Why does WHERE ROW_NUMBER() OVER (...) = 1 fail, and how do you fix it?",
            a: "WHERE is evaluated before window functions exist, and window calls are not allowed there. Compute the number in a subquery or CTE, then filter in the outer query. Snowflake, BigQuery and DuckDB provide QUALIFY, which filters after windows are computed.",
          },
          {
            level: "Medium",
            q: "Return the top 3 salaries per department, including ties at the boundary.",
            a: "Use DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) in a CTE and keep rnk <= 3. RANK would also keep tied rows but could skip numbers, and ROW_NUMBER would drop tied people arbitrarily.",
          },
          {
            level: "Hard",
            q: "LAST_VALUE(x) OVER (PARTITION BY g ORDER BY d) returns each row's own x. Why?",
            a: "With ORDER BY and no explicit frame, the frame is RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW, so the last row in the frame is the current row (or its last tie). Specify ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING, or use FIRST_VALUE with the reverse sort.",
          },
          {
            level: "Hard",
            q: "A 7-day moving average over a table with missing days gives wrong numbers. Why, and what is the fix?",
            a: "ROWS BETWEEN 6 PRECEDING AND CURRENT ROW counts the previous 6 rows, not 6 days, so gaps stretch the window over more calendar time. Either join to a calendar table so every day has a row (filled with 0 or NULL as appropriate), or use RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW where the engine supports it (PostgreSQL 11+).",
          },
        ]}
      />
    </>
  );
}
