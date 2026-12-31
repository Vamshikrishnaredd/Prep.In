import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { FrameExplorer, GroupVsWindow, RankTies, WindowBuilder } from "./widgets/window-functions";

/** Old money is light, the day's own money is dark. */
function JarPicture() {
  const bars: [number, string, string, number, number, number][] = [
    [20, "Mon +20", "20", 118, 0, 22],
    [80, "Tue +30", "50", 85, 22, 33],
    [140, "Wed +10", "60", 74, 55, 11],
    [200, "Thu +40", "100", 30, 66, 44],
  ];
  return (
    <svg
      viewBox="0 0 260 180"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four bars, one per day: 20, 50, 60, 100"
    >
      <line x1={10} y1={140} x2={250} y2={140} stroke="#a1a1aa" strokeWidth={1.5} />
      {bars.map(([x, day, total, top, old, add]) => (
        <g key={day}>
          <rect x={x} y={top + add} width={40} height={old} fill="#c7d2fe" />
          <rect x={x} y={top} width={40} height={add} fill="#4f46e5" />
          <text x={x + 20} y={top - 5} fontSize={12} textAnchor="middle" fill="#18181b">
            {total}
          </text>
          <text x={x + 20} y={155} fontSize={10} textAnchor="middle" fill="#52525b">
            {day}
          </text>
        </g>
      ))}
      <text x={130} y={175} fontSize={11} textAnchor="middle" fill="#4338ca">
        4 lines in, 4 lines out
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          You drop money into a jar: ₹20 on Monday, ₹30 on Tuesday, ₹10 on Wednesday, ₹40 on Thursday. Next to each day, you want the money in the
          jar by then. You want to keep all four lines.
        </p>
        <p>
          A <strong>window function</strong> does this in SQL, the language for asking a database questions.
        </p>
      </Lead>

      <BigIdea
        hook="Every line stays. Each line peeks at some other lines and writes a number next to itself."
        because="A plain total squashes lines into one. The word OVER keeps them all."
      >
        <JarPicture />
      </BigIdea>

      <Section id="by-hand" title="A savings jar, four days" eyebrow="Start here">
        <p>
          Here is the jar as a <strong>table</strong>. Each line is a <strong>row</strong>. Day numbers sort by time, names do not.
        </p>
        <CompareTable head={["day", "name", "put"]} rows={[["1", "Mon", "20"], ["2", "Tue", "30"], ["3", "Wed", "10"], ["4", "Thu", "40"]]} />
        <p>Add all four and you get one number, 100. The four lines are gone. Now keep the lines and write something next to each one.</p>
        <QuickCheck
          kind="predict"
          question="Next to each day you write how much more or less you put in than the day before. What goes next to Monday?"
          options={["0", "+20", "Nothing: leave it blank", "−20"]}
          answer={2}
          explanation="Leave it blank: there is no day before Monday. A 0 would claim “same as the day before”. A database writes NULL, which means “we do not know”."
        />
        <p>Next to each line: the money so far, a place (biggest first), the change, and the share of all the money.</p>
        <CompareTable
          head={["Day", "Put", "So far", "Place", "Change", "Share"]}
          rows={[
            ["Mon", "20", "20", "3", "blank", "20%"],
            ["Tue", "30", "50", "2", "+10", "30%"],
            ["Wed", "10", "60", "4", "−20", "10%"],
            ["Thu", "40", "100", "1", "+30", "40%"],
          ]}
        />
        <p>
          No line disappeared. In SQL you write a <strong>query</strong>, a question to
          the table. This one asks for all four columns.
        </p>
        <CodeBlock
          lang="sql"
          title="All four answers, four lines"
          code={`SELECT name, put,
       SUM(put) OVER (ORDER BY day)          AS so_far,
       RANK()   OVER (ORDER BY put DESC)     AS place,
       put - LAG(put) OVER (ORDER BY day)    AS change,
       100 * put / SUM(put) OVER ()          AS share_pct
FROM   jar
ORDER  BY day;`}
          output={`name  put  so_far  place  change  share_pct
Mon   20   20      3      NULL    20
Tue   30   50      2      10      30
Wed   10   60      4      -20     10
Thu   40   100     1      30      40`}
        />
        <p>
          <strong>In words:</strong> <code>SELECT</code> picks columns, <code>FROM</code> names the table, and <code>AS</code> names a new column.{" "}
          <code>OVER (...)</code> says which lines to look at. Inside it, <code>ORDER BY day</code> means “walk day by day and stop here”. So
          Wednesday&apos;s <code>SUM</code> is 20 + 30 + 10 = 60. <code>RANK()</code> gives a place, and <code>DESC</code> means biggest first.{" "}
          <code>LAG(put)</code> fetches the line before, so Tuesday gets 30 − 20 = 10. Empty brackets mean “every line”, so Monday&apos;s share is
          100 × 20 / 100 = 20.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The lines a line may look at", "the window"],
            ["“Look at these lines”", <code key="o">OVER (...)</code>],
            ["The order of walking through them", "ORDER BY inside OVER"],
            ["“From the start up to this line”", "the frame"],
            ["Money in the jar so far", "running total"],
          ]}
        />
        <p>
          One more part: <code>PARTITION BY</code> means “stay inside your own pile”. With two jars, each line would only see its own jar.
        </p>
      </Section>

      <Section id="idea" title="Add up without squashing the lines" eyebrow="Basics">
        <p>
          <code>GROUP BY</code> piles up rows that share a value and gives <strong>one line per pile</strong>. A function that turns a pile into one
          number, such as <code>SUM</code>, is an <strong>aggregate</strong>. Add <code>OVER (...)</code> and the sum is written on <em>every</em> row.
        </p>
        <p>A shop&apos;s <code>sales</code> table has 10 sellers (<code>rep</code>) in three departments (<code>dept</code>).</p>
        <CompareTable
          head={["rep", "dept", "day", "amount"]}
          rows={[
            ["Ana", "East", "1", "120"],
            ["Ben", "East", "2", "150"],
            ["Cy", "East", "3", "150"],
            ["Dee", "East", "5", "90"],
            ["Eli", "North", "1", "200"],
            ["Fay", "North", "2", "80"],
            ["Gus", "North", "4", "200"],
            ["Hal", "West", "1", "60"],
            ["Ivy", "West", "3", "110"],
            ["Jo", "West", "4", "110"],
          ]}
        />
        <p>
          Click a department. Left: one line per department. Right: every seller stays.
        </p>
        <GroupVsWindow />
        <Callout kind="definition" title="The parts of a window function">
          <p>
            <code>func(...) OVER (PARTITION BY ... ORDER BY ... frame)</code>. <strong>PARTITION BY</strong> splits rows into piles.{" "}
            <strong>ORDER BY</strong> sorts each pile. The <strong>frame</strong> says which rows <code>func</code> uses. All three are optional.
          </p>
        </Callout>
      </Section>

      <Section id="builder" title="Build one yourself" eyebrow="Core">
        <p>
          Pick a function, a pile and an order, then read the <code>result</code> column. Click a row to light up the rows it looked at. Try{" "}
          <code>LAG</code> with <code>ORDER BY day</code>: each sale sees the sale before it in the same department. <code>LEAD</code> looks at the line
          after.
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
          explanation="With no ORDER BY there is no “up to here”, so every row looks at its whole pile. All East rows show the same East total. Adding ORDER BY turns it into a running total."
        />
      </Section>

      <Section id="ranking" title="Places, ties and the top few" eyebrow="Core">
        <p>
          Think of exam marks: 100, 90, 90, 80. SQL has three ways to hand out places, and they differ only when values tie.
        </p>
        <CompareTable
          head={["score", "ROW_NUMBER", "RANK", "DENSE_RANK"]}
          rows={[
            ["100", "1", "1", "1"],
            ["90", "2", "2", "2"],
            ["90", "3", "2", "2"],
            ["80", "4", "4", "3"],
          ]}
          caption="ROW_NUMBER never repeats. RANK repeats, then skips a number. DENSE_RANK repeats without skipping."
        />
        <p>
          <strong>RANK</strong> works like a race: two people share 2nd, and nobody is 3rd. <strong>DENSE_RANK</strong> counts the different scores.
        </p>
        <p>
          Below, shuffle the ties and watch <code>ROW_NUMBER</code>. <code>WINDOW w AS (...)</code> in the query gives the brackets a short name.
        </p>
        <RankTies />
        <Trap
          title="you can filter on a place with WHERE"
          wrong={
            <p>
              <code>WHERE rnk = 1</code> in the same query that creates <code>rnk</code>. You get an error.
            </p>
          }
          right={<p>Make <code>rnk</code> in an inner step. Filter it in the outer query.</p>}
          why="The database drops rows with WHERE first. It works out window functions later, so rnk does not exist yet."
        />
        <p>
          This query keeps the top two amounts per department. <code>WITH ranked AS (...)</code> is a named step, a <strong>CTE</strong>.
        </p>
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
WHERE  rnk <= 2          -- the filter lives outside the window query
ORDER  BY dept, rnk, rep;`}
          highlightLines={[8]}
          output={`rep  dept   amount
Ben  East   150
Cy   East   150
Ana  East   120
Eli  North  200
Gus  North  200
Fay  North  80
Ivy  West   110
Jo   West   110
Hal  West   60`}
        />
        <p>
          <strong>In words:</strong> in East, Ben and Cy (150) get 1, Ana (120) gets 2 and Dee (90) gets 3. So only Dee is dropped.
        </p>
        <Callout kind="note" title="Going deeper: exactly when windows run">
          <p>
            Windows run after <code>WHERE</code>, <code>GROUP BY</code> and <code>HAVING</code>. So <code>WHERE</code> also changes what they see.
            Snowflake, BigQuery and DuckDB offer <code>QUALIFY</code>, a filter that runs after windows. PostgreSQL does not.
          </p>
        </Callout>
        <QuickCheck
          question="Amounts in one partition are 200, 200, 150, 80, ordered DESC (biggest first). What does RANK give the 150?"
          options={["2", "3", "4", "1"]}
          answer={1}
          explanation="Two rows are ahead of it, so RANK = 2 + 1 = 3. DENSE_RANK would say 2, because only one different amount is ahead."
        />
      </Section>

      <Section id="frames" title="Frames: how far each line looks" eyebrow="Advanced">
        <p>
          In the jar, each line added up “from the start to here”. That stretch is the <strong>frame</strong>. When you write <code>ORDER BY</code> and
          no frame, you get this one:
        </p>
        <p>
          <code>RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>
        </p>
        <p>
          Read it as: from the very first line (<code>UNBOUNDED PRECEDING</code>) up to this one (<code>CURRENT ROW</code>). The word{" "}
          <code>RANGE</code> also pulls in every row that <strong>ties</strong> with this one. The word <code>ROWS</code> counts lines one by one
          instead.
        </p>
        <p>
          Take the East amounts 90, 120, 150, 150. With <code>RANGE</code>, both 150s get 510. With <code>ROWS</code>, one gets 360 and the other
          510, and which is which is not promised.
        </p>
        <p>Click a row below to see its frame. Order by amount, then switch between RANGE and ROWS.</p>
        <FrameExplorer />
        <Trap
          title="LAST_VALUE gives the last value of the whole pile"
          wrong={
            <p>
              <code>LAST_VALUE(put) OVER (ORDER BY day)</code> gives 20, 30, 10, 40. Each line gets its own <code>put</code>.
            </p>
          }
          right={
            <p>
              Add <code>ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING</code> (to the very last line). Every line gets 40.
            </p>
          }
          why="The default frame stops at the current line (and its ties), so the “last” line is the one you are on."
        />
      </Section>

      <Section id="patterns" title="Four jobs you will meet often" eyebrow="Advanced">
        <p>Two jobs use a shop&apos;s money per day: <code>daily_revenue</code>.</p>
        <CompareTable
          head={["day", "1", "2", "3", "4", "5", "6", "7", "8"]}
          rows={[["revenue", "10", "30", "20", "40", "50", "30", "30", "80"]]}
        />
        <p>
          This query adds a running total, and the average of the last 7 rows (a <strong>moving average</strong>).
        </p>
        <CodeBlock
          lang="sql"
          title="Running total and 7-row moving average"
          code={`SELECT day, revenue,
       SUM(revenue) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       AVG(revenue) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)         AS moving_avg_7
FROM   daily_revenue
ORDER  BY day;`}
          output={`day  revenue  running_total  moving_avg_7
1    10       10             10
2    30       40             20
3    20       60             20
4    40       100            25
5    50       150            30
6    30       180            30
7    30       210            30
8    80       290            40`}
        />
        <p>
          <strong>In words:</strong> <code>6 PRECEDING</code> means 6 rows before this one. Day 8 averages days 2 to 8: 280 ÷ 7 = 40.
        </p>
        <p>
          The next query finds the change from the day before, also as a percent. <code>NULLIF(x, 0)</code> turns a 0 into <code>NULL</code>, so you
          never divide by zero.
        </p>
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
FROM   d                  -- first day has prev_revenue = NULL, so change is NULL
ORDER  BY day;`}
          output={`day  revenue  change  pct_change
1    10       NULL    NULL
2    30       20      200
3    20       -10     -33.3
4    40       20      100
5    50       10      25
6    30       -20     -40
7    30       0       0
8    80       50      166.7`}
        />
        <p>
          <strong>In words:</strong> day 2 sees 10 from day 1. The change is 30 − 10 = 20, which is 200% of 10.
        </p>
        <p>
          The third job: a <code>users</code> table has the same email more than once. Keep only the newest row for each email.
        </p>
        <CompareTable
          head={["id", "email", "created_at"]}
          rows={[
            ["1", "asha@example.com", "2026-01-05"],
            ["2", "ravi@example.com", "2026-01-07"],
            ["3", "asha@example.com", "2026-02-10"],
            ["4", "meena@example.com", "2026-03-01"],
            ["5", "ravi@example.com", "2026-01-07"],
          ]}
        />
        <p>
          Number the rows inside each email, newest first, and keep number 1. <code>*</code> means “all columns”. A comma in{" "}
          <code>ORDER BY</code> adds a second rule that settles ties.
        </p>
        <CodeBlock
          lang="sql"
          title="Remove duplicates: keep the latest row per email"
          code={`WITH d AS (
  SELECT *,
         ROW_NUMBER() OVER (PARTITION BY email ORDER BY created_at DESC, id DESC) AS rn
  FROM   users
)
SELECT * FROM d WHERE rn = 1     -- the id tiebreaker makes the winner the same every time
ORDER  BY email;`}
          output={`id  email              created_at  rn
3   asha@example.com   2026-02-10  1
4   meena@example.com  2026-03-01  1
5   ravi@example.com   2026-01-07  1`}
        />
        <p>
          <strong>In words:</strong> Asha&apos;s newer row is id 3. Ravi&apos;s two rows have the same date, so the bigger id, 5, wins.
        </p>
        <p>The last job: each sale as a percent of its own department.</p>
        <CodeBlock
          lang="sql"
          title="Share of department total"
          code={`SELECT rep, dept, amount,
       ROUND(100.0 * amount / SUM(amount) OVER (PARTITION BY dept), 1) AS pct_of_dept
FROM   sales
ORDER  BY dept, id;`}
          output={`rep  dept   amount  pct_of_dept
Ana  East   120     23.5
Ben  East   150     29.4
Cy   East   150     29.4
Dee  East   90      17.6
Eli  North  200     41.7
Fay  North  80      16.7
Gus  North  200     41.7
Hal  West   60      21.4
Ivy  West   110     39.3
Jo   West   110     39.3`}
        />
        <p>
          <strong>In words:</strong> East adds to 510, so Ana has 100 × 120 ÷ 510 = 23.5%. <code>100.0</code> keeps decimals.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer before you flip.</p>
        <RecallCards
          cards={[
            { front: "What does OVER (...) change about SUM?", back: "Every row stays and gets the sum written next to it." },
            { front: "Jar: 20, 30, 10, 40. SUM(put) OVER (ORDER BY day)?", back: "20, 50, 60, 100." },
            { front: "Scores 100, 90, 90, 80. RANK? DENSE_RANK?", back: "RANK: 1, 2, 2, 4. DENSE_RANK: 1, 2, 2, 3." },
            { front: "Why can't WHERE filter on a window result?", back: "WHERE runs first. Compute in a CTE, then filter outside." },
            { front: "Why can LAST_VALUE return the row's own value?", back: "The default frame stops at the current row (and its ties)." },
            { front: "Is ROWS 6 PRECEDING the same as “the last 7 days”?", back: "Only if every day has exactly one row. It counts rows." },
            { front: "By default, do tied rows get different running totals?", back: "No. RANGE includes all ties, so they match. ROWS counts one by one." },
            { front: "Latest row per email?", back: "ROW_NUMBER() OVER (PARTITION BY email ORDER BY created_at DESC, id DESC), keep 1." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/group-by-having", title: "GROUP BY and HAVING", why: "The squashing version." },
            { href: "/sql/query-execution-order", title: "Query execution order", why: "Why WHERE is too early." },
            { href: "/sql/subqueries-ctes", title: "Subqueries and CTEs", why: "The wrapper for filtering." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Windows keep rows", body: "GROUP BY gives one row per pile. OVER (...) adds a column." },
            { title: "Ties", body: "ROW_NUMBER never repeats. RANK repeats, then skips. DENSE_RANK has no gap." },
            { title: "Filter outside", body: "Filter on a place in an outer query (or QUALIFY where it exists)." },
            { title: "Default frame", body: "With ORDER BY: start to this row and its ties. Without: the whole pile." },
            { title: "ROWS vs RANGE", body: "ROWS counts rows. RANGE keeps ties together." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between GROUP BY and a window function?",
            a: (
              <>
                <strong>In short:</strong> GROUP BY squashes each pile into one line, and a window function keeps every line. So with GROUP BY you lose
                the columns you did not group by or add up. A window function returns the same sum on every input row, next to the detail.
              </>
            ),
          },
          {
            level: "Easy",
            q: "ROW_NUMBER vs RANK vs DENSE_RANK?",
            a: (
              <>
                <strong>In short:</strong> they differ only on ties. All three number the rows of a pile in <code>ORDER BY</code> order.{" "}
                <code>ROW_NUMBER</code> gives 1 to n with no repeats and splits ties by luck. <code>RANK</code> repeats and then skips (1, 2, 2, 4).{" "}
                <code>DENSE_RANK</code> repeats with no gap (1, 2, 2, 3).
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does WHERE ROW_NUMBER() OVER (...) = 1 fail, and how do you fix it?",
            a: (
              <>
                <strong>In short:</strong> <code>WHERE</code> runs before window functions, so you are not allowed to call one there. Compute the number
                in a subquery or CTE, then filter in the outer query. Snowflake, BigQuery and DuckDB have <code>QUALIFY</code>, which filters after
                windows.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Return the top 3 salaries per department, including ties at the boundary.",
            a: (
              <>
                <strong>In short:</strong> number the different salaries, then keep 1 to 3. Use{" "}
                <code>DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC)</code> in a CTE and keep <code>rnk &lt;= 3</code>. If you mean the top
                3 people plus ties, use <code>RANK</code>. <code>ROW_NUMBER</code> would drop tied people by luck.
              </>
            ),
          },
          {
            level: "Hard",
            q: "LAST_VALUE(x) OVER (PARTITION BY g ORDER BY d) returns each row's own x. Why?",
            a: (
              <>
                <strong>In short:</strong> the frame stops at the current row. With <code>ORDER BY</code> and no frame, you get{" "}
                <code>RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>. So the last row in it is this row, or its last tie. Write{" "}
                <code>ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING</code>, or sort the other way and use <code>FIRST_VALUE</code>.
              </>
            ),
          },
          {
            level: "Hard",
            q: "A 7-day moving average over a table with missing days gives wrong numbers. Why, and what is the fix?",
            a: (
              <>
                <strong>In short:</strong> the query counts rows, not days. <code>ROWS BETWEEN 6 PRECEDING AND CURRENT ROW</code> takes 6 earlier rows,
                so gaps stretch it over more days. Join to a calendar table (one row for every day) and fill the gaps. Use 0 if no row means no money,
                because <code>AVG</code> skips <code>NULL</code>. Or, on a date column, use{" "}
                <code>RANGE BETWEEN INTERVAL &apos;6 days&apos; PRECEDING AND CURRENT ROW</code> where the database supports it (PostgreSQL 11 and
                later).
              </>
            ),
          },
        ]}
      />
    </>
  );
}
