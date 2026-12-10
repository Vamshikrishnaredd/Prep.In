import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { CohortHeatmap, GapsAndIslands, PatternGallery, SpotTheBug } from "./widgets/sql-interview-patterns";

export default function Lesson() {
  return (
    <>
      <Lead>
        SQL interviews recycle about a dozen question shapes: top-N per group, streaks, retention, growth, running totals, duplicates. Each one is
        solved the same way: pin down the grain, build the answer one CTE at a time, and test the edge cases before you say you are done.
      </Lead>

      <Section id="approach" title="A routine that works every time" eyebrow="Approach">
        <StepsList
          items={[
            { title: "Clarify the grain", body: "What does one row of each table mean, and what should one row of the answer mean? Per user, per day, per cohort?" },
            { title: "Ask about ties, NULLs and empty groups", body: "Is the 2nd highest salary distinct or positional? Should customers with zero orders appear?" },
            { title: "Write CTEs, one idea each", body: "Aggregate first, rank or lag second, filter last. Run each CTE alone and look at it." },
            { title: "Sanity-check the result", body: "Row counts before and after joins, totals that must add to 100%, a hand-checked example." },
          ]}
        />
        <p>
          Try the four classics below. The right-hand table is the intermediate result of the highlighted query lines, so you can see exactly what each CTE
          contributes. Interviewers care far more about this decomposition than about clever one-liners.
        </p>
        <PatternGallery />
        <Callout kind="tip" title="Window functions cannot go in WHERE">
          WHERE runs before windows are computed. Whenever the question says &quot;the Nth ...&quot;, &quot;the first ...&quot;, or &quot;above the group average&quot;, put the window in a
          CTE or subquery and filter outside it.
        </Callout>
        <QuickCheck
          question="Eng salaries are 150, 140, 140, 120. What does filtering on rank = 2 return under DENSE_RANK, RANK and ROW_NUMBER?"
          options={[
            "All three return 140 for both tied rows",
            "DENSE_RANK and RANK return 140 twice (both tied rows have rank 2); ROW_NUMBER returns 140 once, an arbitrary one of the pair",
            "DENSE_RANK returns 140, RANK returns 120, ROW_NUMBER returns 140",
          ]}
          answer={1}
          explanation="Ranks: DENSE_RANK is 1,2,2,3; RANK is 1,2,2,4; ROW_NUMBER is 1,2,3,4. The two 140 rows both have rank 2 under DENSE_RANK and RANK, so both match; ROW_NUMBER gives rank 2 to only one of them (arbitrary without a tiebreaker). The difference shows up at the third highest: DENSE_RANK 3 returns 120 while RANK 3 returns nothing."
        />
      </Section>

      <Section id="gaps-islands" title="Streaks: gaps and islands" eyebrow="The famous trick">
        <p>
          &quot;Longest streak of consecutive login days&quot; cannot be solved with a plain GROUP BY, because the groups are not a column yet. The trick manufactures
          one: number the (distinct) dates, subtract the row number from the date, and every consecutive run collapses to the same constant.
        </p>
        <GapsAndIslands />
        <Callout kind="pitfall" title="One row per user per day first">
          The trick assumes dates are strictly increasing by 1 inside a streak. A duplicate date breaks that, so de-duplicate before numbering. Toggle DISTINCT
          off for Ana to watch the island fall apart. For non-date sequences (ids, hours) the same idea works with integer subtraction.
        </Callout>
        <CodeBlock
          lang="sql"
          title="Alternative: LAG flags a new streak, a running SUM numbers it"
          code={`WITH d AS (SELECT DISTINCT user_id, login_date FROM logins),
f AS (
  SELECT *, CASE WHEN login_date - LAG(login_date) OVER (
                 PARTITION BY user_id ORDER BY login_date) = 1
            THEN 0 ELSE 1 END AS new_streak
  FROM d
)
SELECT user_id, login_date,
       SUM(new_streak) OVER (PARTITION BY user_id ORDER BY login_date) AS streak_id
FROM f;`}
        />
      </Section>

      <Section id="retention" title="Retention and cohorts" eyebrow="Product analytics">
        <p>
          A cohort is a group of users who share a starting event, usually signup week. Retention at week N is the share of that cohort who were active N weeks
          later. The query joins a small users table to a large events table, so the denominator must come from the users side.
        </p>
        <CohortHeatmap />
        <Callout kind="note" title="Two denominators, two meanings">
          Cohort size is fixed (everyone who signed up that week). Day-N retention restricts to users old enough to be observed at day N. Mixing them gives
          cohorts that look worse simply because they are newer.
        </Callout>
        <QuickCheck
          question="Your retention query returns 130% for week 3. Most likely cause?"
          options={[
            "The denominator is wrong because of a RIGHT JOIN",
            "COUNT(*) was used on the events table instead of COUNT(DISTINCT user_id)",
            "Week numbers were computed with DATE_TRUNC",
            "Floating point rounding",
          ]}
          answer={1}
          explanation="A user with several events in the same week is counted once per event. DISTINCT user_id restores one vote per user, so the ratio can never exceed 100%."
        />
      </Section>

      <Section id="bugs" title="Silent bugs interviewers love" eyebrow="Edge cases">
        <p>
          These queries all run and look right. They are the standard follow-up trap: &quot;walk me through what this returns for a customer with no orders.&quot;
        </p>
        <SpotTheBug />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet" eyebrow="Patterns">
        <CompareTable
          head={["Question", "Core pattern", "Watch out for"]}
          rows={[
            ["Nth highest per group", "DENSE_RANK() OVER (PARTITION BY g ORDER BY x DESC) in a CTE, filter outside", "Ties, groups with fewer than N values"],
            ["Streaks", "date - ROW_NUMBER(), GROUP BY that", "Duplicate dates, time zones"],
            ["Retention", "Cohort size from users; COUNT(DISTINCT user) from events", "Right-censoring, week boundaries"],
            ["Month-over-month", "LAG(metric) OVER (ORDER BY month), NULLIF on the denominator", "First row NULL, missing months"],
            ["Cumulative % / Pareto", "SUM() OVER (ORDER BY x DESC ROWS UNBOUNDED PRECEDING) / SUM() OVER ()", "RANGE default with ties"],
            ["Duplicates", "ROW_NUMBER() OVER (PARTITION BY key ORDER BY id), rn > 1", "NULL keys, case and whitespace"],
            ["Median", "PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY x), or middle rows via ROW_NUMBER", "Even counts average two rows"],
          ]}
        />
        <KeyIdeas
          items={[
            { title: "Grain first", body: "Say what one row means before writing SQL; most wrong answers are a grain mismatch after a join." },
            { title: "Aggregate, then window, then filter", body: "That is also the order the engine evaluates them in, so each CTE maps to one clause." },
            { title: "LEFT JOIN safety", body: "Right-table filters go in ON, and count with COUNT(col), not COUNT(*)." },
            { title: "Name the tie rule", body: "RANK, DENSE_RANK and ROW_NUMBER differ only on ties, so ask which one the business wants." },
            { title: "Check with a tiny example", body: "Run your CTEs on five hand-picked rows, including a NULL and a duplicate." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "How do you find duplicate rows in a table?", a: "To find which keys repeat: GROUP BY key HAVING COUNT(*) > 1. To find the specific extra rows (for deleting): ROW_NUMBER() OVER (PARTITION BY key ORDER BY id) in a CTE, then keep rn > 1. Normalise first (LOWER, TRIM) and decide how NULL keys should behave." },
          { level: "Easy", q: "Why does COUNT(*) return 1 for a customer with no orders after a LEFT JOIN?", a: "The join emits one row with NULLs for the missing order, and COUNT(*) counts rows. COUNT(o.id) ignores NULLs and returns 0." },
          { level: "Medium", q: "Get the second highest salary in each department, handling ties.", a: "DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) as dr in a CTE, then WHERE dr = 2 (with DISTINCT if only the salary is wanted). Departments with a single distinct salary return nothing; LEFT JOIN a department table if they must appear as NULL." },
          { level: "Medium", q: "Compute month-over-month revenue growth.", a: "Aggregate to monthly revenue, then LAG(rev) OVER (ORDER BY month) for the previous month, and (rev - prev) / NULLIF(prev, 0). The first month is NULL by construction. If months can be missing, join to a calendar table first, since LAG uses the previous row, not the previous month." },
          { level: "Hard", q: "Find each user's longest streak of consecutive active days.", a: "De-duplicate to one row per user per date, compute grp = date - ROW_NUMBER() OVER (PARTITION BY user ORDER BY date), group by user and grp, take COUNT(*) per island, then MAX per user. Consecutive days share the same grp because both sides rise by 1 per row." },
          { level: "Hard", q: "Write day-7 retention and explain what can silently go wrong.", a: "Denominator: users who signed up at least 7 days before the end of the data. Numerator: those with an event exactly on signup_date + 7 (LEFT JOIN with the date in the ON clause, COUNT(DISTINCT user_id)). Pitfalls: including users too new to observe, counting events instead of users, putting the date filter in WHERE so retained-zero cohorts vanish, and time-zone shifts between signup and event timestamps." },
        ]}
      />
    </>
  );
}
