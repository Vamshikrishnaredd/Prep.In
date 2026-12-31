import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CohortHeatmap, GapsAndIslands, PatternGallery, SpotTheBug } from "./widgets/sql-interview-patterns";

/** Eight days, six of them walked, and under each walked day: day − line number. */
function StreakPicture() {
  const boxes = [
    { day: 1, grp: "0", fill: "#c7d2fe" },
    { day: 2, grp: "0", fill: "#c7d2fe" },
    { day: 3, grp: "0", fill: "#c7d2fe" },
    { day: 4, grp: "", fill: "#ffffff" },
    { day: 5, grp: "1", fill: "#fed7aa" },
    { day: 6, grp: "1", fill: "#fed7aa" },
    { day: 7, grp: "", fill: "#ffffff" },
    { day: 8, grp: "2", fill: "#bbf7d0" },
  ];
  return (
    <svg
      viewBox="0 0 244 112"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Eight day boxes, with days 1, 2, 3, 5, 6 and 8 filled in. Under them the numbers 0 0 0, then 1 1, then 2: days in one streak get the same number"
    >
      <text x={4} y={14} fontSize={11} fill="#52525b">
        days walked
      </text>
      {boxes.map((b, i) => (
        <g key={b.day}>
          <rect x={4 + i * 30} y={22} width={26} height={28} rx={4} fill={b.fill} stroke="#a1a1aa" />
          <text x={17 + i * 30} y={40} fontSize={12} textAnchor="middle" fill="#18181b">
            {b.day}
          </text>
          <text x={17 + i * 30} y={70} fontSize={14} fontWeight={700} textAnchor="middle" fill="#3730a3">
            {b.grp}
          </text>
        </g>
      ))}
      <text x={122} y={90} fontSize={11} textAnchor="middle" fill="#52525b">
        day − line number
      </text>
      <text x={122} y={106} fontSize={11} textAnchor="middle" fill="#18181b">
        same answer = same streak
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Asha walked on days 1, 2, 3, 5, 6 and 8. What is the most days in a row that she walked? You can see it by eye. A database needs a
          method.
        </p>
        <p>
          SQL job tests often ask questions like this: streaks, the top few in each team, who came back, how sales grew. Start each the same way. Say what one row of the table stands for. Work a tiny example on paper. Then write the query (your question to the tables).
        </p>
      </Lead>

      <BigIdea
        hook="Number the days 1, 2, 3 and subtract that number from the day. Days in one streak all give the same answer."
        because="Inside a streak, the day and its number both go up by 1, so the difference stays the same. A missed day makes the difference jump."
      >
        <StreakPicture />
      </BigIdea>

      <Section id="by-hand" title="Asha’s longest streak" eyebrow="Start here">
        <p>
          By eye: 1-2-3 is 3 days, 5-6 is 2 days and 8 is 1 day. So the longest run is 3. Now a method for a computer. Number the
          lines 1, 2, 3 and so on. Then take each day minus its line number.
        </p>
        <CompareTable
          head={["Day", "Line no.", "Day − line"]}
          rows={[
            ["1", "1", "0"],
            ["2", "2", "0"],
            ["3", "3", "0"],
            ["5", "4", "1"],
            ["6", "5", "1"],
            ["8", "6", "2"],
          ]}
        />
        <p>Make one pile for each answer in the last column. The piles hold 3, 2 and 1 days: the runs.</p>
        <QuickCheck
          kind="predict"
          question="By mistake, day 3 is written twice: 1, 2, 3, 3, 5, 6, 8. You number the lines and subtract. What is the biggest pile now?"
          options={["Still 3 days", "4 days: the extra 3 is counted", "5 lines, and it seems to run from day 1 to day 6"]}
          answer={2}
          explanation="The answers are 0, 0, 0, −1, 0, 0, 1. The second 3 gets −1, and it pushes the later line numbers up by one. So days 5 and 6 now give 0 and fall into the first pile. The trick needs one line per day."
        />
        <p>
          Here is the same method as a query. <code>WITH t AS ( … )</code> makes a named step called <code>t</code>.{" "}
          <code>ROW_NUMBER() OVER (ORDER BY day)</code> numbers the lines, and <code>OVER (…)</code> says in which order. <code>AS</code> gives a
          column a name. <code>GROUP BY grp</code> makes the piles. <code>MIN</code>, <code>MAX</code> and <code>COUNT(*)</code> give each
          pile&apos;s first day, last day and size. <code>DESC</code> means biggest first.
        </p>
        <CodeBlock
          lang="sql"
          title="Asha's streaks"
          code={`WITH t AS (
  SELECT day, day - ROW_NUMBER() OVER (ORDER BY day) AS grp
  FROM walks
)
SELECT MIN(day) AS first_day, MAX(day) AS last_day, COUNT(*) AS days
FROM t
GROUP BY grp
ORDER BY days DESC;`}
          output={`first_day  last_day  days
1          3         3
5          6         2
8          8         1`}
        />
        <p>
          <strong>In words:</strong> step <code>t</code> writes 0, 0, 0, 1, 1, 2 next to the six days. The piles become days 1 to 3 (3 days), 5 to
          6 (2 days) and 8 to 8 (1 day).
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A run of days with no break", "island"],
            ["The missed days between two runs", "gap"],
            ["Subtracting the line number from the day", "the gaps and islands trick"],
            ["Numbering the lines", "ROW_NUMBER()"],
            ["What one line of the table stands for", "grain"],
            ["A named step made with WITH", "CTE (common table expression)"],
          ]}
        />
      </Section>

      <Section id="approach" title="A routine that works for most questions" eyebrow="Approach">
        <p>Follow these four steps. NULL means a blank: we do not know the value.</p>
        <StepsList
          items={[
            {
              title: "Say what one row means",
              body: "Do this for each table and for the answer. Is it one row per person, per day, or per group of people who joined in the same week?",
            },
            {
              title: "Ask about ties, blanks and empty groups",
              body: "If two people share the top pay, what is “second highest”? Should a customer with no orders appear?",
            },
            {
              title: "Write one named step for one idea",
              body: "First add things up, then number or compare rows, then filter. Run each step alone and look at it.",
            },
            {
              title: "Check the result",
              body: "Count rows before and after you combine tables. Parts of a whole must add to 100%. Check one case by hand.",
            },
          ]}
        />
        <p>Four classic questions:</p>
        <ul>
          <li>
            <strong>Nth highest per group</strong>: for example, the 2nd highest pay in each team. A <strong>window function</strong> looks at other
            rows while keeping every row. <code>DENSE_RANK()</code> is one: it gives places 1, 2, 3, and equal pay shares a place.{" "}
            <code>PARTITION BY dept</code> restarts the places in each team.
          </li>
          <li>
            <strong>Month-over-month (MoM) growth</strong>: how much sales changed since last month. <code>LAG(rev)</code> copies the value from the
            row before.
          </li>
          <li>
            <strong>Cumulative %</strong> (also called Pareto): which few products bring most of the money. <code>SUM(…) OVER (…)</code> keeps a
            running total.
          </li>
          <li>
            <strong>Duplicates</strong>: the same thing saved twice.
          </li>
        </ul>
        <p>
          Pick a question in the figure and press Next. Watch the table on the right: it shows what the highlighted lines of the query produce.
          Small steps beat a clever one-line query.
        </p>
        <PatternGallery />
        <Trap
          title="I can filter on the rank in WHERE"
          wrong={
            <p>
              <code>WHERE DENSE_RANK() OVER (…) = 2</code>. This is an error: WHERE picks rows before the ranks exist.
            </p>
          }
          right={
            <p>
              Make the rank in a named step (or a subquery, a query inside a query). Then write <code>WHERE dr = 2</code> outside it.
            </p>
          }
          why="“The Nth” and “the first” questions usually need this."
        />
        <QuickCheck
          question="Eng salaries are 150, 140, 140, 120. You keep the rows with rank = 2. What do you get with DENSE_RANK, RANK and ROW_NUMBER?"
          options={[
            "All three return 140 for both tied rows",
            "DENSE_RANK and RANK return 140 twice (both tied rows have rank 2); ROW_NUMBER returns 140 once, an arbitrary one of the pair",
            "DENSE_RANK returns 140, RANK returns 120, ROW_NUMBER returns 140",
          ]}
          answer={1}
          explanation="DENSE_RANK gives 1, 2, 2, 3. RANK gives 1, 2, 2, 4 (it skips a place after a tie). ROW_NUMBER gives 1, 2, 3, 4. So ROW_NUMBER puts only one 140 row at rank 2. Which one is not fixed unless you add a second sort column. At rank 3, DENSE_RANK returns 120 and RANK returns nothing."
        />
      </Section>

      <Section id="gaps-islands" title="Streaks: gaps and islands" eyebrow="The famous trick">
        <p>
          “Longest streak of login days” is Asha&apos;s question for many people. <code>GROUP BY</code> alone cannot do it, because no column says
          which streak a day is in. The trick makes that column. With several people, <code>PARTITION BY user_id</code> numbers each person&apos;s
          days from 1 again.
        </p>
        <p>Press Next and watch equal numbers form islands. Then switch DISTINCT off for Ana.</p>
        <GapsAndIslands />
        <Trap
          title="The trick works on the raw login rows"
          wrong={
            <p>
              Ana logged in twice on day 6. The second copy gets a different answer and joins days 1, 2, 3. That pile wrongly shows 4 days, from 1
              to 6.
            </p>
          }
          right={
            <p>
              First keep one row per person per day. <code>DISTINCT</code> does that: it removes repeated rows. Then number them.
            </p>
          }
          why="The difference stays the same only if the day goes up by exactly 1 from one row to the next."
        />
        <p>
          The trick also works for ids or hours that go up by 1. Here is a second way to find streaks.
        </p>
        <CompareTable
          head={["user_id", "login_date"]}
          rows={[
            ["1", "1"],
            ["1", "2"],
            ["1", "2"],
            ["1", "5"],
            ["1", "6"],
            ["2", "3"],
            ["2", "4"],
          ]}
        />
        <p>
          It marks each row that starts a streak with 1, then keeps a running total. <code>CASE WHEN … THEN 0 ELSE 1 END</code>{" "}
          means “if this is true write 0, otherwise 1”. The star in <code>SELECT *</code> means all columns, and the comma after the first step
          adds a second step.
        </p>
        <CodeBlock
          lang="sql"
          title="Another way: LAG marks a new streak, a running SUM numbers it"
          code={`WITH d AS (SELECT DISTINCT user_id, login_date FROM logins),
f AS (
  SELECT *, CASE WHEN login_date - LAG(login_date) OVER (
                 PARTITION BY user_id ORDER BY login_date) = 1
            THEN 0 ELSE 1 END AS new_streak
  FROM d
)
SELECT user_id, login_date,
       SUM(new_streak) OVER (PARTITION BY user_id ORDER BY login_date) AS streak_id
FROM f
ORDER BY user_id, login_date;`}
          output={`user_id  login_date  streak_id
1        1           1
1        2           1
1        5           2
1        6           2
2        3           1
2        4           1`}
        />
        <p>
          <strong>In words:</strong> for person 1, day 2 is 1 after day 1, so it gets 0. Day 5 is 3 after day 2, so it gets 1. The running total
          turns 1, 0, 1, 0 into streak numbers 1, 1, 2, 2.
        </p>
        <Callout kind="note" title="Going deeper: real dates in PostgreSQL">
          <p>
            Our days are whole numbers. With a real date column, <code>ROW_NUMBER()</code> returns a large integer type (bigint), and PostgreSQL
            cannot subtract that from a date. Convert it first: <code>login_date - CAST(ROW_NUMBER() OVER (…) AS int)</code>.
          </p>
        </Callout>
      </Section>

      <Section id="retention" title="Retention and cohorts" eyebrow="Who came back?">
        <p>
          Picture 10 friends who join a gym in the same week. Three weeks later, 4 of them still come. A group that starts together is a{" "}
          <strong>cohort</strong>, usually the people who signed up in one week. <strong>Retention</strong> at week 3 is the share of the cohort who
          were active 3 weeks later: here 4 out of 10, or 40%.
        </p>
        <p>
          The query combines two tables: a small one of users and a big one of events (things they did). A <strong>join</strong> puts them side by
          side by matching the user. Count the group size from the users table, so quiet users are not lost.
        </p>
        <p>Click a square in the grid. Read its top number, its bottom number and the query. Then switch DISTINCT off.</p>
        <CohortHeatmap />
        <Callout kind="note" title="Going deeper: two bottom numbers, two meanings">
          <p>
            In the weekly view the bottom number is the cohort size: everyone who signed up that week. “Day-N” retention (active exactly N days
            after signup) counts only people who signed up at least N days before the data ends. If you mix these up, newer cohorts look worse only
            because they are newer.
          </p>
        </Callout>
        <QuickCheck
          question="Your retention query returns 130% for week 3. Most likely cause?"
          options={[
            "The bottom number is wrong because of a RIGHT JOIN",
            "COUNT(*) was used on the events table instead of COUNT(DISTINCT user_id)",
            "Week numbers were computed with DATE_TRUNC",
            "Floating point rounding",
          ]}
          answer={1}
          explanation="A user with several events in one week is counted once per event. COUNT(DISTINCT user_id) counts each user once, so the share cannot go above 100%."
        />
      </Section>

      <Section id="bugs" title="Silent bugs to look for" eyebrow="Edge cases">
        <p>
          These queries run without an error and look right, but give wrong numbers. A common follow-up is: “what does this return for a customer
          with no orders?”
        </p>
        <p>
          Words you need: <code>LEFT JOIN</code> keeps every row of the first table, and fills NULL where nothing matches.{" "}
          <code>COALESCE(x, 0)</code> means “use x, or 0 if x is NULL”. In each case, pick what is wrong before you read the answer.
        </p>
        <SpotTheBug />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card before you turn it.</p>
        <RecallCards
          cards={[
            { front: "Streaks: what do you subtract from what?", back: "Day − ROW_NUMBER() in day order (per person). Days in one streak get the same answer. Then GROUP BY it and COUNT(*)." },
            { front: "Walk days 1, 2, 3, 5, 6, 8: what are the answers of day − line number?", back: "0, 0, 0, 1, 1, 2. The pile sizes are 3, 2 and 1, so the longest streak is 3 days." },
            { front: "2nd highest pay per team, ties kept: which function?", back: "DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) in a CTE, then WHERE dr = 2 outside it." },
            { front: "Why does day − line number stay the same inside a streak?", back: "Both go up by 1 from one row to the next. A missed day makes the day jump further, so the difference grows." },
            { front: "Why can't a window function go in WHERE?", back: "WHERE picks rows before the window functions are worked out. Compute it in a CTE or subquery, then filter outside." },
            { front: "Does the streak trick work if a day appears twice?", back: "No. The extra row shifts the line numbers and mixes up the piles. Keep one row per person per day first." },
            { front: "After a LEFT JOIN, does COUNT(*) give 0 for a customer with no orders?", back: "No, it gives 1, because the row filled with NULLs is still a row. Use COUNT(o.id)." },
            { front: "2 refunds out of 5 orders, both whole numbers: what is 2 / 5 in PostgreSQL?", back: "0, because whole number ÷ whole number drops the fraction. 2 * 1.0 / 5 gives 0.4." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/window-functions", title: "Window functions", why: "ROW_NUMBER, DENSE_RANK, LAG and running totals in full." },
            { href: "/sql/subqueries-ctes", title: "Subqueries and CTEs", why: "How to build an answer one named step at a time." },
            { href: "/sql/joins", title: "Joins", why: "Why a join can add, repeat or lose rows." },
            { href: "/sql/group-by-having", title: "GROUP BY and HAVING", why: "Piles, and filtering them." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Patterns">
        <CompareTable
          head={["Question", "Main idea", "Watch out for"]}
          rows={[
            ["Nth highest per group", "DENSE_RANK() OVER (PARTITION BY g ORDER BY x DESC) in a CTE, filter outside", "Ties, groups with fewer than N different values"],
            ["Streaks", "date − ROW_NUMBER(), then GROUP BY that", "Repeated dates, time zones"],
            ["Retention", "Group size from users; COUNT(DISTINCT user_id) from events", "People too new to have reached week N, where a week starts"],
            ["Month-over-month", "LAG(value) OVER (ORDER BY month), NULLIF on the bottom number", "First row is NULL, missing months"],
            ["Cumulative %", "SUM(x) OVER (ORDER BY x DESC ROWS UNBOUNDED PRECEDING) ÷ SUM(x) OVER ()", "Without ROWS, tied rows share one running total"],
            ["Duplicates", "ROW_NUMBER() OVER (PARTITION BY key ORDER BY id), keep rn > 1", "NULL keys, capital letters and spaces"],
            ["Median (middle value)", "PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY x), or middle rows via ROW_NUMBER", "With an even count, average the two middle rows"],
          ]}
        />
        <KeyIdeas
          items={[
            { title: "Grain first", body: "Say what one row means. A join can quietly change it." },
            { title: "Add up, then window, then filter", body: "Give each job its own step." },
            { title: "LEFT JOIN safety", body: "Put tests on the right-hand table in ON, and count with COUNT(column), not COUNT(*)." },
            { title: "Name the tie rule", body: "RANK, DENSE_RANK and ROW_NUMBER differ only on ties. Ask which is wanted." },
            { title: "Check with a tiny example", body: "Try five rows, including a NULL and a repeat." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "How do you find duplicate rows in a table?",
            a: (
              <>
                <strong>In short:</strong> pile up equal values and keep piles with more than one row. A <em>key</em> is a column that should not
                repeat. To list repeating keys: <code>GROUP BY key HAVING COUNT(*) &gt; 1</code> (<code>HAVING</code> filters piles).
                To find the extra rows, for deleting: number them with <code>ROW_NUMBER() OVER (PARTITION BY key ORDER BY id)</code> in a CTE and
                keep <code>rn &gt; 1</code>. First tidy the values (<code>LOWER</code> for capitals, <code>TRIM</code> for spaces) and decide what a
                NULL key means.
              </>
            ),
          },
          {
            level: "Easy",
            q: "Why does COUNT(*) return 1 for a customer with no orders after a LEFT JOIN?",
            a: (
              <>
                <strong>In short:</strong> the customer still has one row, and <code>COUNT(*)</code> counts rows. The join fills the order columns of
                that row with NULL. <code>COUNT(o.id)</code> skips NULLs and returns 0.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Get the second highest salary in each department, handling ties.",
            a: (
              <>
                <strong>In short:</strong> rank the salaries inside each department and keep rank 2. In a CTE, write{" "}
                <code>DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS dr</code>. Outside it, use <code>WHERE dr = 2</code>, and add{" "}
                <code>DISTINCT</code> if you want only the salary. A department with one distinct salary returns nothing. If it must appear with
                NULL, <code>LEFT JOIN</code> from a department table.
              </>
            ),
          },
          {
            level: "Medium",
            q: "Compute month-over-month revenue growth.",
            a: (
              <>
                <strong>In short:</strong> total each month, then compare it with the row before. Add up revenue per month, take{" "}
                <code>LAG(rev) OVER (ORDER BY month) AS prev</code>, then <code>100.0 * (rev - prev) / NULLIF(prev, 0)</code>.{" "}
                <code>NULLIF(prev, 0)</code> turns a 0 into NULL, so you do not divide by zero. The <code>100.0</code> makes a percent and stops
                whole-number division. The first month is NULL. If months can be missing, join to a calendar table (one row per month) first, because{" "}
                <code>LAG</code> takes the previous row, not the previous month.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Find each user's longest streak of consecutive active days.",
            a: (
              <>
                <strong>In short:</strong> day minus line number is the same for every day of one streak. Keep one row per user per date. Compute{" "}
                <code>grp = date - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY date)</code>; in PostgreSQL, cast the row number to{" "}
                <code>int</code> for a real date. Group by user and <code>grp</code>, take <code>COUNT(*)</code> for each island, then{" "}
                <code>MAX</code> per user. Days in a row share <code>grp</code> because both sides rise by 1 per row.
              </>
            ),
          },
          {
            level: "Hard",
            q: "Write day-7 retention and explain what can silently go wrong.",
            a: (
              <>
                <strong>In short:</strong> of the people who could have come back on day 7, count the share who did. Bottom number: users who signed
                up at least 7 days before the data ends. Top number: those with an event exactly on <code>signup_date + 7</code>. Use a{" "}
                <code>LEFT JOIN</code> with that date test in the <code>ON</code> clause, and <code>COUNT(DISTINCT e.user_id)</code>. What goes wrong:
                users too new to count are included; events are counted instead of users; a date test in <code>WHERE</code> makes cohorts with nobody
                returning vanish; signup and event times are in different time zones.
              </>
            ),
          },
        ]}
      />
    </>
  );
}
