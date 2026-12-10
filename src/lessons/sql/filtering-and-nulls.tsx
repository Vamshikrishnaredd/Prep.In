import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { NotInTrap, NullAggregates, TruthTables, WherePlayground } from "./widgets/filtering-and-nulls";

export default function FilteringAndNulls() {
  return (
    <>
      <Lead>
        <p>
          NULL is where confident SQL goes quietly wrong: no error, just a dashboard that is missing rows. Interviewers use it to separate people who
          have written queries from people who have debugged them. After this lesson you&apos;ll be able to evaluate any WHERE clause with NULLs in
          your head, spot the NOT IN trap instantly, and say exactly what COUNT, AVG, ORDER BY and GROUP BY do with missing values.
        </p>
      </Lead>

      <Section id="unknown" title="NULL means unknown, so comparisons become unknown" eyebrow="Basics">
        <p>
          NULL is not a value; it&apos;s a marker for &quot;we don&apos;t know&quot;. Is an unknown age greater than 30? Unknown. Is an unknown country
          equal to another unknown country? Also unknown. So SQL has a third truth value, <strong>UNKNOWN</strong>, and any comparison with a NULL
          operand produces it.
        </p>
        <CompareTable
          head={["Expression", "Result", "Why"]}
          rows={[
            [<code key="a">NULL = NULL</code>, "UNKNOWN", "Two unknowns might or might not be equal"],
            [<code key="a">NULL &lt;&gt; 5</code>, "UNKNOWN", "Same reason"],
            [<code key="a">NULL + 1</code>, "NULL", "Arithmetic and string concatenation with NULL give NULL"],
            [<code key="a">x IS NULL</code>, "TRUE / FALSE", "The only reliable NULL test; never UNKNOWN"],
            [<code key="a">NULL IS DISTINCT FROM NULL</code>, "FALSE", "Null-safe comparison: treats two NULLs as equal"],
            [<code key="a">5 IS DISTINCT FROM NULL</code>, "TRUE", "…and a value as different from NULL"],
          ]}
        />
        <p>
          AND, OR and NOT then need rules for UNKNOWN. You don&apos;t have to memorize the tables: treat UNKNOWN as &quot;could be TRUE or FALSE&quot;
          and check whether the answer depends on which.
        </p>
        <TruthTables />
      </Section>

      <Section id="where" title="WHERE keeps only TRUE" eyebrow="See it">
        <p>
          A WHERE clause doesn&apos;t keep rows that are &quot;not false&quot;; it keeps rows where the condition is <strong>TRUE</strong>. FALSE and
          UNKNOWN rows are both discarded. (CHECK constraints are the mirror image: they reject only FALSE, so UNKNOWN passes.) Play with the table
          below, which has NULLs in <code>country</code>, <code>age</code> and <code>referrer_id</code>.
        </p>
        <WherePlayground />
        <QuickCheck
          question={
            <>
              The users table has 3 rows with a NULL age. How many rows does <code>SELECT * FROM users WHERE age = NULL</code> return?
            </>
          }
          options={["3", "0", "All rows except those 3", "It raises an error"]}
          answer={1}
          explanation={
            <>
              <code>age = NULL</code> is UNKNOWN for every row, even when age is NULL, and WHERE drops UNKNOWN. PostgreSQL doesn&apos;t raise an
              error; it silently returns nothing. Write <code>WHERE age IS NULL</code>.
            </>
          }
        />
        <Callout kind="pitfall">
          <p>
            &quot;Everyone not from the US&quot; written as <code>country &lt;&gt; &apos;US&apos;</code> silently drops users with an unknown country.
            Decide what you mean and say it: <code>country &lt;&gt; &apos;US&apos; OR country IS NULL</code>, or the null-safe{" "}
            <code>country IS DISTINCT FROM &apos;US&apos;</code>.
          </p>
        </Callout>
      </Section>

      <Section id="not-in" title="The NOT IN trap" eyebrow="Core">
        <p>
          <code>x NOT IN (a, b, c)</code> is shorthand for <code>x &lt;&gt; a AND x &lt;&gt; b AND x &lt;&gt; c</code>. If any element is NULL, one
          conjunct is UNKNOWN, and the whole AND can then never be TRUE. A single NULL in a subquery turns the result into zero rows, with no error.
        </p>
        <NotInTrap />
        <CodeBlock
          lang="sql"
          title="Safe ways to say 'users who are not banned'"
          code={`-- Preferred: NOT EXISTS (NULL-safe, usually planned as an anti-join)
SELECT u.*
FROM users u
WHERE NOT EXISTS (SELECT 1 FROM banned b WHERE b.user_id = u.user_id);

-- Equivalent anti-join
SELECT u.*
FROM users u
LEFT JOIN banned b ON b.user_id = u.user_id
WHERE b.user_id IS NULL;

-- If you must use NOT IN, remove NULLs explicitly
SELECT u.*
FROM users u
WHERE u.user_id NOT IN (SELECT user_id FROM banned WHERE user_id IS NOT NULL);`}
        />
        <Callout kind="note">
          <p>
            Plain <code>IN</code> is safe in WHERE: <code>3 IN (2, 4, NULL)</code> is UNKNOWN rather than FALSE, but both drop the row, and a real match
            still gives TRUE. The asymmetry only bites with <code>NOT</code>.
          </p>
        </Callout>
      </Section>

      <Section id="aggregates" title="NULLs in aggregates, sorting and grouping" eyebrow="Core">
        <p>
          Aggregates follow one rule: <strong>they ignore NULL inputs</strong>, except <code>COUNT(*)</code>, which counts rows. That makes{" "}
          <code>AVG(rating)</code> an average over the known ratings, not over all rows, which is usually what you want, but you have to know it.
        </p>
        <NullAggregates />
        <QuickCheck
          question={
            <>
              <code>SELECT SUM(amount) FROM orders WHERE status = &apos;chargeback&apos;</code> matches no rows. What comes back?
            </>
          }
          options={["Zero rows", "One row containing 0", "One row containing NULL", "An error"]}
          answer={2}
          explanation={
            <>
              An aggregate without GROUP BY always returns exactly one row. Over zero inputs, SUM, AVG, MIN and MAX return NULL, while COUNT returns 0.
              Wrap it as <code>COALESCE(SUM(amount), 0)</code> when a report needs 0.
            </>
          }
        />
        <SubHeading>Your NULL toolkit</SubHeading>
        <CompareTable
          head={["Tool", "Does", "Typical use"]}
          rows={[
            [<code key="t">COALESCE(a, b, …)</code>, "First non-NULL argument", "Defaults: COALESCE(discount, 0), COALESCE(nickname, name)"],
            [<code key="t">NULLIF(a, b)</code>, "NULL if a = b, else a", "Avoid division by zero: revenue / NULLIF(visits, 0)"],
            [<code key="t">IS [NOT] NULL</code>, "Tests for NULL, never UNKNOWN", "Filters and anti-joins"],
            [<code key="t">IS [NOT] DISTINCT FROM</code>, "Null-safe equality", "Comparing columns that may both be NULL (change detection)"],
            [<code key="t">COUNT(*) - COUNT(col)</code>, "Number of NULLs in col", "Data-quality checks"],
            [<code key="t">NULLS FIRST / LAST</code>, "Overrides NULL sort position", "Top-N lists where unknowns shouldn't win"],
          ]}
        />
        <Callout kind="tip">
          <p>
            When an interviewer gives you a schema, ask &quot;can this column be NULL?&quot; before writing the query. It signals experience, and it
            changes the answer for NOT IN, COUNT(col), AVG and every equality join on that column (NULL keys never match).
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Three values", body: "Comparisons with NULL are UNKNOWN. FALSE AND anything = FALSE; TRUE OR anything = TRUE; otherwise UNKNOWN spreads." },
            { title: "WHERE keeps TRUE only", body: "FALSE and UNKNOWN rows are both dropped, and NOT UNKNOWN is still UNKNOWN." },
            { title: "Test with IS NULL", body: "= NULL is always UNKNOWN. Use IS NULL, or IS DISTINCT FROM for null-safe equality." },
            { title: "NOT IN trap", body: "One NULL in the list or subquery makes NOT IN return nothing. Use NOT EXISTS or an anti-join." },
            { title: "Aggregates skip NULLs", body: "COUNT(*) counts rows; COUNT(col), SUM, AVG, MIN, MAX ignore NULLs. SUM of nothing is NULL." },
            { title: "Sort and group", body: "PostgreSQL sorts NULLs last in ASC, first in DESC. GROUP BY and DISTINCT put all NULLs in one group." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between COUNT(*), COUNT(col) and COUNT(DISTINCT col)?",
            a: (
              <p>
                <code>COUNT(*)</code> counts rows, regardless of values. <code>COUNT(col)</code> counts rows where col is not NULL.{" "}
                <code>COUNT(DISTINCT col)</code> counts distinct non-NULL values. So <code>COUNT(*) - COUNT(col)</code> is the number of NULLs, and on a
                column with values (5, NULL, 4, 4) you get 4, 3 and 2.
              </p>
            ),
          },
          {
            level: "Easy",
            q: (
              <>
                Why does <code>WHERE manager_id = NULL</code> return no rows, and what should you write?
              </>
            ),
            a: (
              <p>
                Any comparison with NULL yields UNKNOWN, and WHERE keeps only TRUE rows, so the predicate filters out everything, including the rows
                where manager_id is NULL. Use <code>WHERE manager_id IS NULL</code>. If you&apos;re comparing two nullable columns and want NULLs to match,
                use <code>a IS NOT DISTINCT FROM b</code>.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "A query 'customers who never ordered' uses NOT IN (SELECT customer_id FROM orders) and suddenly returns 0 rows after a data load. Why?",
            a: (
              <>
                <p>
                  The load introduced an order with a NULL customer_id (guest checkout, say). <code>x NOT IN (…, NULL)</code> expands to{" "}
                  <code>… AND x &lt;&gt; NULL</code>, which is UNKNOWN for every customer who isn&apos;t in the list, so no row is ever TRUE. Rewrite with
                  NOT EXISTS:
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT c.*
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id
);`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Compute the average rating where missing ratings should count as 3 (neutral), and also report how many were missing.",
            a: (
              <CodeBlock
                lang="sql"
                code={`SELECT AVG(COALESCE(rating, 3))  AS avg_rating_imputed,
       AVG(rating)               AS avg_rating_known,
       COUNT(*) - COUNT(rating)  AS n_missing
FROM reviews;`}
              />
            ),
          },
          {
            level: "Medium",
            q: "How do you compute a click-through rate safely when some days have zero impressions?",
            a: (
              <>
                <p>
                  Division by zero raises an error in PostgreSQL. <code>NULLIF</code> turns the zero denominator into NULL, so the ratio becomes NULL
                  (unknown) instead of failing. Multiply by 1.0 (or cast) to avoid integer division.
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT day,
       clicks * 1.0 / NULLIF(impressions, 0) AS ctr
FROM daily_stats;`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: (
              <>
                Do <code>WHERE NOT (a &gt; 5)</code> and <code>WHERE a &lt;= 5</code> return the same rows? Do <code>WHERE p</code> and{" "}
                <code>WHERE NOT p</code> together cover the table?
              </>
            ),
            a: (
              <p>
                Yes to the first: both are UNKNOWN when a is NULL, so both drop those rows. No to the second: rows where p is UNKNOWN appear in neither
                result, because NOT UNKNOWN is UNKNOWN. That&apos;s why splitting a table with <code>WHERE p</code> / <code>WHERE NOT p</code> loses
                NULL rows; use <code>WHERE p IS NOT TRUE</code> for the complement (it is TRUE for both FALSE and UNKNOWN).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Where do NULLs go in ORDER BY, GROUP BY, DISTINCT, UNION and UNIQUE constraints?",
            a: (
              <p>
                ORDER BY: PostgreSQL and Oracle sort NULLs last in ASC and first in DESC; MySQL, SQLite and SQL Server sort them first in ASC. Use NULLS
                FIRST/LAST to be explicit. GROUP BY, DISTINCT, UNION and PARTITION BY treat all NULLs as one value (&quot;not distinct&quot;). UNIQUE
                constraints are the opposite by default: multiple NULLs are allowed because they aren&apos;t considered equal (PostgreSQL 15+ can change
                that with <code>UNIQUE NULLS NOT DISTINCT</code>).
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
