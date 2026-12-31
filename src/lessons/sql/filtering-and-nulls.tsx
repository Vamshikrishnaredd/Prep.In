import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { NotInTrap, NullAggregates, TruthTables, WherePlayground } from "./widgets/filtering-and-nulls";

/** Four name cards sorted by the question "age 18 or older?" into three trays. */
function ThreeTraysPicture() {
  // [tray x, tray label, colour, names]
  const trays: [number, string, string, string[]][] = [
    [6, "yes", "#059669", ["Asha 25", "Dev 40"]],
    [90, "no", "#e11d48", ["Ben 17"]],
    [174, "don't know", "#d97706", ["Chitra ?"]],
  ];
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Name cards in three trays. Yes: Asha and Dev. No: Ben. Don't know: Chitra, whose age is blank. WHERE keeps only the yes tray."
    >
      <text x={130} y={14} fontSize={12} textAnchor="middle" fill="#18181b">
        Is the age 18 or older?
      </text>
      {trays.map(([x, label, colour, names]) => (
        <g key={label}>
          <rect x={x} y={24} width={80} height={94} rx={8} fill="none" stroke={colour} strokeWidth={2} />
          <text x={x + 40} y={40} fontSize={11} textAnchor="middle" fill={colour}>
            {label}
          </text>
          {names.map((n, i) => (
            <g key={n}>
              <rect x={x + 6} y={50 + i * 32} width={68} height={26} rx={5} fill="#f4f4f5" stroke="#a1a1aa" />
              <text x={x + 40} y={67 + i * 32} fontSize={11} textAnchor="middle" fill="#18181b">
                {n}
              </text>
            </g>
          ))}
        </g>
      ))}
      <text x={46} y={136} fontSize={11} textAnchor="middle" fill="#047857">
        WHERE keeps
      </text>
      <text x={130} y={136} fontSize={11} textAnchor="middle" fill="#52525b">
        dropped
      </text>
      <text x={214} y={136} fontSize={11} textAnchor="middle" fill="#52525b">
        dropped
      </text>
    </svg>
  );
}

export default function FilteringAndNulls() {
  return (
    <>
      <Lead>
        <p>A sign-up sheet has four names, but one person left the age box empty. You ask who is an adult. Where does that person go?</p>
        <p>
          SQL is the language you use to ask a table questions. It calls an empty box <strong>NULL</strong>. NULL can make rows go missing from your
          answer, with no error message. Here you learn to see it coming.
        </p>
      </Lead>

      <BigIdea
        hook="A blank means “we do not know”. A filter keeps a row only when the answer is a clear yes."
        because="SQL does not guess a missing value. So a question about a blank gets a third answer: not yes, not no."
        mnemonic="Yes stays. No goes. Don't know goes too."
      >
        <ThreeTraysPicture />
      </BigIdea>

      <Section id="by-hand" title="Four people, one blank" eyebrow="Start here">
        <p>Here is the sheet. In SQL a sheet like this is a table, and we call it <code>signup</code>.</p>
        <CompareTable
          head={["name", "age"]}
          rows={[
            ["Asha", "25"],
            ["Ben", "17"],
            ["Chitra", "(blank)"],
            ["Dev", "40"],
          ]}
        />
        <QuickCheck
          kind="predict"
          question="You list everyone who is 18 or older. Then you list everyone who is NOT 18 or older. How many names are on the two lists together?"
          options={["4", "3", "2", "5"]}
          answer={1}
          explanation="3. Asha and Dev are on the first list, and Ben is on the second. Chitra is on neither, because we do not know her age."
        />
        <p>Do it on paper. Ask each person the question:</p>
        <CompareTable
          head={["Name", "18 or older?", "NOT that?"]}
          rows={[
            ["Asha", "yes", "no"],
            ["Ben", "no", "yes"],
            ["Chitra", "don't know", "don't know"],
            ["Dev", "yes", "no"],
          ]}
        />
        <p>
          Turning “yes” around gives “no”. Turning “don&apos;t know” around still gives “don&apos;t know”. To find Chitra you must ask a different
          question: “whose age is blank?”
        </p>
        <p>
          Now the same three questions in SQL. <code>SELECT name</code> says which column to show. <code>FROM signup</code> names the table.{" "}
          <code>WHERE</code> holds the yes/no test for each row. <code>ORDER BY name</code> sorts the answer, and <code>;</code> ends a query.
        </p>
        <CodeBlock
          lang="sql"
          title="Three lists from the sign-up sheet"
          code={`SELECT name FROM signup WHERE age >= 18 ORDER BY name;        -- >= means "at least"
SELECT name FROM signup WHERE NOT (age >= 18) ORDER BY name;  -- NOT turns the answer round
SELECT name FROM signup WHERE age IS NULL;                    -- IS NULL means "is blank"`}
          output={`name
Asha
Dev

name
Ben

name
Chitra`}
        />
        <p>
          <strong>In words:</strong> the first list is Asha (25) and Dev (40). The second is Ben (17). Only the third finds Chitra. The text after{" "}
          <code>--</code> is a note for people, and SQL skips it.
        </p>
        <p>
          Now ask for the average age. By hand: (25 + 17 + 40) ÷ 3 = 27.33. The blank is left out. It is <em>not</em> counted as 0, which would give 82
          ÷ 4 = 20.5.
        </p>
        <p>
          SQL can also count. <code>COUNT(*)</code> counts the lines on the sheet. <code>COUNT(age)</code> counts the ages that are filled in.{" "}
          <code>AVG(age)</code> is the average. <code>AS</code> gives a result column a name.
        </p>
        <CodeBlock
          lang="sql"
          title="Count and average"
          code={`SELECT COUNT(*) AS people, COUNT(age) AS ages, AVG(age) AS average_age
FROM signup;`}
          output={`people  ages  average_age
4       3     27.3333`}
        />
        <p>
          <strong>In words:</strong> 4 people, but only 3 ages: 25, 17 and 40. Their total is 82, and 82 ÷ 3 is about 27.33. PostgreSQL, the database
          these lessons teach, shows more decimal places.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The sheet, with its columns", "table"],
            ["One line of the sheet", "row"],
            ["A question you ask the table", "query"],
            ["An empty box", "NULL"],
            ["The yes/no test after WHERE", "condition, or predicate"],
            ["The answer “don't know”", "UNKNOWN"],
            ["Three possible answers: yes, no, don't know", "three-valued logic (TRUE, FALSE, UNKNOWN)"],
          ]}
        />
      </Section>

      <Section id="unknown" title="NULL means unknown, so the answer is unknown too" eyebrow="Basics">
        <p>
          Is Chitra older than 30? Nobody can say. Are two blank boxes hiding the same age? Nobody can say that either. NULL is not a value like 0 or
          an empty piece of text. It is a mark for <strong>“we do not know”</strong>.
        </p>
        <p>
          So if you compare anything with NULL, using <code>=</code>, <code>&gt;</code> or <code>&lt;&gt;</code> (“not equal to”), the answer is{" "}
          <strong>UNKNOWN</strong>. A few tools are made to handle blanks:
        </p>
        <CompareTable
          head={["You write", "You get", "Why"]}
          rows={[
            [<code key="a">NULL = NULL</code>, "UNKNOWN", "Two unknown things may or may not be equal"],
            [<code key="a">NULL &lt;&gt; 5</code>, "UNKNOWN", "The blank might be 5"],
            [<code key="a">NULL + 1</code>, "NULL", "Unknown plus 1 is still unknown"],
            [<code key="a">x IS NULL</code>, "TRUE / FALSE", "The usual test for a blank. Never UNKNOWN"],
            [<code key="a">NULL IS DISTINCT FROM NULL</code>, "FALSE", "“Is it different?”, counting two blanks as the same"],
            [<code key="a">5 IS DISTINCT FROM NULL</code>, "TRUE", "A real value differs from a blank"],
          ]}
        />
        <p>
          <code>AND</code> needs both sides to be true. <code>OR</code> needs at least one. <code>NOT</code> turns an answer round. With an UNKNOWN
          inside, try it both ways: as TRUE and as FALSE. If the result is the same both times, that is the answer. If not, the result is UNKNOWN.
        </p>
        <p>
          Example: FALSE AND UNKNOWN is FALSE, because one “no” already sinks an AND. TRUE OR UNKNOWN is TRUE. In the figure, pick AND, OR or NOT and
          tap a square.
        </p>
        <TruthTables />
        <Callout kind="note" title="Going deeper: joining text">
          <p>
            In PostgreSQL, gluing text with <code>||</code> also gives NULL if one part is NULL. Other tools differ: Oracle treats a NULL there as
            empty text.
          </p>
        </Callout>
      </Section>

      <Section id="where" title="WHERE keeps only TRUE" eyebrow="See it">
        <p>
          Think of a guard who lets in only a clear “yes”. <code>WHERE</code> does not keep the rows that are “not false”. It keeps the rows where the
          condition is <strong>TRUE</strong>. FALSE rows and UNKNOWN rows are both dropped.
        </p>
        <QuickCheck
          kind="predict"
          question={
            <>
              A users table has 3 rows with a blank age. How many rows does <code>SELECT * FROM users WHERE age = NULL</code> return? (
              <code>*</code> means “all columns”.)
            </>
          }
          options={["3", "0", "All rows except those 3", "It raises an error"]}
          answer={1}
          explanation={
            <>
              0. <code>age = NULL</code> is UNKNOWN for every row, even a row whose age is blank. PostgreSQL gives no error, only an empty result.
              Write <code>WHERE age IS NULL</code>. Try both in the figure below.
            </>
          }
        />
        <p>
          The table below has blanks in <code>country</code>, <code>age</code> and <code>referrer_id</code> (who invited this user). Pick a condition
          and watch which rows stay. <code>COALESCE(age, 0)</code> means “use age, or 0 if age is blank”.
        </p>
        <WherePlayground />
        <Trap
          title="“country <> 'US' gives me everyone else”"
          wrong={
            <>
              <code>WHERE country &lt;&gt; &apos;US&apos;</code> returns 3 of the 7 users above: Ben, Eli and Gus. Chen and Fay, with a blank country,
              are gone.
            </>
          }
          right={
            <>
              <code>WHERE country &lt;&gt; &apos;US&apos; OR country IS NULL</code> returns 5. So does the shorter{" "}
              <code>WHERE country IS DISTINCT FROM &apos;US&apos;</code>.
            </>
          }
          why="Is a blank country different from 'US'? Unknown. So decide what you mean about blanks, and say it in the query."
        />
        <Callout kind="note" title="Going deeper: CHECK rules work the other way">
          <p>
            A <code>CHECK</code> rule on a table, such as “age must be above 0”, rejects a row only when the test is FALSE. So a blank age passes it.
          </p>
        </Callout>
      </Section>

      <Section id="not-in" title="The NOT IN trap" eyebrow="Core">
        <p>
          You have a list of users and a list of banned ids. One banned id was left blank. Who is not banned? Here are the two tables:
        </p>
        <CompareTable
          head={["user_id", "name"]}
          rows={[
            ["1", "Ana"],
            ["2", "Ben"],
            ["3", "Chen"],
            ["4", "Dara"],
            ["5", "Eli"],
          ]}
          caption="users"
        />
        <CompareTable head={["user_id"]} rows={[["2"], ["4"], ["(blank)"]]} caption="banned" />
        <p>
          <code>x IN (2, 4)</code> asks “is x one of these?” Now take <code>x NOT IN (2, 4, NULL)</code>. It is a short way to write{" "}
          <code>x &lt;&gt; 2 AND x &lt;&gt; 4 AND x &lt;&gt; NULL</code>. The last part is UNKNOWN. So the whole AND can never be TRUE.
        </p>
        <p>
          The list often comes from a <strong>subquery</strong>: a query in brackets inside another query. If it returns even one NULL,{" "}
          <code>NOT IN</code> gives zero rows, with no error. In the figure, switch the NULL off and on.
        </p>
        <NotInTrap />
        <p>
          Here are three safe ways to ask. <code>u</code> and <code>b</code> are short names for the two tables, and <code>u.user_id</code> means
          “user_id from u”.
        </p>
        <p>
          <code>NOT EXISTS (…)</code> is true when the query inside finds no row. <code>SELECT 1</code> is there because only “any row?” matters.
        </p>
        <p>
          <code>LEFT JOIN … ON</code> puts each user beside the banned row with the same id. A user with no match gets NULL there.
        </p>
        <CodeBlock
          lang="sql"
          title="Safe ways to say 'users who are not banned'"
          code={`-- Preferred: NOT EXISTS
SELECT u.*
FROM users u
WHERE NOT EXISTS (SELECT 1 FROM banned b WHERE b.user_id = u.user_id)
ORDER BY u.user_id;

-- Join, then keep the users with no partner
SELECT u.*
FROM users u
LEFT JOIN banned b ON b.user_id = u.user_id
WHERE b.user_id IS NULL
ORDER BY u.user_id;

-- If you must use NOT IN, take the NULLs out first
SELECT u.*
FROM users u
WHERE u.user_id NOT IN (SELECT user_id FROM banned WHERE user_id IS NOT NULL)
ORDER BY u.user_id;`}
          output={`user_id  name
1        Ana
3        Chen
5        Eli

user_id  name
1        Ana
3        Chen
5        Eli

user_id  name
1        Ana
3        Chen
5        Eli`}
        />
        <p>
          <strong>In words:</strong> ids 2 and 4 are banned, so all three queries return Ana (1), Chen (3) and Eli (5). The blank in{" "}
          <code>banned</code> matches nobody.
        </p>
        <Callout kind="note" title="Going deeper: IN is safe, and join plans">
          <p>
            Plain <code>IN</code> is safe in WHERE. <code>3 IN (2, 4, NULL)</code> is UNKNOWN, not FALSE, but both drop the row. A real match still
            gives TRUE. The trouble starts with <code>NOT</code>.
          </p>
          <p>
            The join that keeps rows with no partner is called an <strong>anti-join</strong>. PostgreSQL can usually run NOT EXISTS that way too.
          </p>
        </Callout>
      </Section>

      <Section id="aggregates" title="Blanks when you total, sort and group" eyebrow="Core">
        <p>
          An <strong>aggregate</strong> turns many rows into one number: a count, a total (<code>SUM</code>), an average, the smallest (
          <code>MIN</code>) or the largest (<code>MAX</code>). <strong>Aggregates skip NULLs.</strong> The exception is <code>COUNT(*)</code>, which
          counts rows.
        </p>
        <p>
          So <code>AVG(rating)</code> is the average of the ratings you know, not of all rows. In the figure, pick a calculation and see which rows are
          used. Then try the two other tabs.
        </p>
        <NullAggregates />
        <p>
          <code>ORDER BY</code> sorts rows. In PostgreSQL, NULLs come last going up (<code>ASC</code>) and first going down (<code>DESC</code>).{" "}
          <code>NULLS FIRST</code> or <code>NULLS LAST</code> lets you choose. <code>GROUP BY</code> makes one pile per value, and all the NULLs share
          one pile.
        </p>
        <Trap
          title="“a blank counts as 0”"
          wrong="Average age of 25, 17, blank, 40: 82 ÷ 4 = 20.5."
          right="AVG(age) skips the blank: 82 ÷ 3 = 27.33. Use AVG(COALESCE(age, 0)) only if a blank really means 0, which gives 20.5."
          why="“We do not know” is not the same as “zero”."
        />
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
              A query with an aggregate and no GROUP BY (and no HAVING, a filter on piles) returns one row. With nothing to add, SUM, AVG, MIN and MAX
              give NULL, while COUNT gives 0. Write <code>COALESCE(SUM(amount), 0)</code> if a report needs 0.
            </>
          }
        />
        <SubHeading>Your NULL toolkit</SubHeading>
        <p>
          A <strong>column</strong> is written <code>col</code> below. Square brackets mean that a word is optional.
        </p>
        <CompareTable
          head={["Tool", "Does", "Typical use"]}
          rows={[
            [<code key="t">COALESCE(a, b, …)</code>, "Gives the first value that is not NULL", "A stand-in: COALESCE(nickname, name)"],
            [<code key="t">NULLIF(a, b)</code>, "NULL if a = b, else a", "No dividing by zero: revenue / NULLIF(visits, 0)"],
            [<code key="t">IS [NOT] NULL</code>, "Tests for a blank", "Filters and anti-joins"],
            [<code key="t">IS [NOT] DISTINCT FROM</code>, "Compares, treating two blanks as the same", "Spotting whether a value changed"],
            [<code key="t">COUNT(*) - COUNT(col)</code>, "Counts the blanks in col", "Checking data quality"],
            [<code key="t">NULLS FIRST / LAST</code>, "Says where blanks sort", "Top-10 lists where unknowns should not win"],
          ]}
        />
        <Callout kind="tip">
          <p>
            Before you write a query, ask “can this column be NULL?” The answer changes NOT IN, COUNT(col) and AVG. It also matters when you join on
            that column with <code>=</code>, because a NULL key never matches.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What does WHERE keep?", back: "Only rows where the condition is TRUE. FALSE and UNKNOWN rows are both dropped." },
            { front: "How do you find blank ages?", back: "WHERE age IS NULL. Writing age = NULL finds nothing." },
            { front: "Why is NULL = NULL not TRUE?", back: "NULL means “we do not know”. Two unknown values may or may not be the same, so the answer is UNKNOWN." },
            { front: "Why can one NULL empty a NOT IN result?", back: "NOT IN is a chain of <> joined by AND. x <> NULL is UNKNOWN, so the chain is never TRUE." },
            { front: "Does a blank count as 0 in AVG?", back: "No. AVG skips it. Ages 25, 17, blank, 40 average 27.33, not 20.5." },
            { front: "Do p and NOT p together cover every row?", back: "No. Rows where p is UNKNOWN are in neither. Use p IS NOT TRUE to get all the rest." },
            { front: "Sheet with ages 25, 17, blank, 40: COUNT(*) and COUNT(age)?", back: "COUNT(*) = 4 (rows). COUNT(age) = 3 (ages filled in)." },
            { front: "What is SUM over no rows?", back: "NULL, not 0. COUNT gives 0. Use COALESCE(SUM(x), 0) if you need 0." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/joins", title: "Joins", why: "NULL keys never match, and unmatched rows are filled with NULL." },
            { href: "/sql/group-by-having", title: "GROUP BY and HAVING", why: "Aggregates skip NULLs, and NULLs form one group." },
            { href: "/sql/subqueries-ctes", title: "Subqueries and CTEs", why: "NOT IN and NOT EXISTS come back there." },
          ]}
        />
        <p>
          Next, see the order in which a query runs in{" "}
          <Link href="/sql/query-execution-order" className="text-indigo-700 underline">
            query execution order
          </Link>
          .
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Three answers", body: "A comparison with NULL is UNKNOWN. FALSE AND anything is FALSE. TRUE OR anything is TRUE." },
            { title: "WHERE keeps TRUE only", body: "FALSE and UNKNOWN rows are dropped, and NOT UNKNOWN is still UNKNOWN." },
            { title: "Test with IS NULL", body: "= NULL is always UNKNOWN. Use IS NULL, or IS [NOT] DISTINCT FROM to compare blanks." },
            { title: "NOT IN trap", body: "One NULL in the list or subquery makes NOT IN return nothing. Use NOT EXISTS or an anti-join." },
            { title: "Aggregates skip NULLs", body: "COUNT(*) counts rows. COUNT(col), SUM, AVG, MIN and MAX skip NULLs. SUM of nothing is NULL." },
            { title: "Sort and group", body: "PostgreSQL sorts NULLs last going up, first going down. GROUP BY and DISTINCT treat all NULLs as one." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between COUNT(*), COUNT(col) and COUNT(DISTINCT col)?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they count rows, filled boxes, and different values.
                </p>
                <p>
                  <code>COUNT(*)</code> counts rows. <code>COUNT(col)</code> counts rows where col is not NULL. <code>COUNT(DISTINCT col)</code> counts
                  the different values, ignoring NULL. For the values (5, NULL, 4, 4) you get 4, 3 and 2. <code>COUNT(*) - COUNT(col)</code> is the
                  number of NULLs.
                </p>
              </>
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
              <>
                <p>
                  <strong>In short:</strong> nothing equals a blank, so write <code>WHERE manager_id IS NULL</code>.
                </p>
                <p>
                  A comparison with NULL gives UNKNOWN, and WHERE keeps only TRUE. So every row is dropped, even the rows with a blank manager_id. To
                  match two columns that may both be NULL, use <code>a IS NOT DISTINCT FROM b</code>.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "A query 'customers who never ordered' uses NOT IN (SELECT customer_id FROM orders) and suddenly returns 0 rows after a data load. Why?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> the new data put a NULL customer_id into orders.
                </p>
                <p>
                  A guest checkout is one way this happens. <code>x NOT IN (…, NULL)</code> contains <code>x &lt;&gt; NULL</code>, which is UNKNOWN.
                  So no row is ever TRUE. This version uses NOT EXISTS and keeps working:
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
              <>
                <p>
                  <strong>In short:</strong> fill each blank with 3 before averaging, and subtract the two counts.
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT AVG(COALESCE(rating, 3))  AS avg_rating_imputed,  -- blanks count as 3
       AVG(rating)               AS avg_rating_known,    -- blanks skipped
       COUNT(*) - COUNT(rating)  AS n_missing
FROM reviews;`}
                />
                <p>“Imputed” means that the gaps were filled in with a chosen value.</p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you compute a click-through rate safely when some days have zero impressions?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> wrap the bottom number in <code>NULLIF(…, 0)</code>.
                </p>
                <p>
                  Click-through rate is clicks divided by impressions (times an ad was shown). Dividing by zero raises an error in PostgreSQL.{" "}
                  <code>NULLIF</code> turns that 0 into NULL, so the result is NULL (unknown). Multiply by 1.0 first, or whole numbers are divided as
                  whole numbers and the decimals are lost.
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
              <>
                <p>
                  <strong>In short:</strong> yes to the first, no to the second.
                </p>
                <p>
                  Both forms in the first question are UNKNOWN when a is NULL, so both drop those rows. In the second, <code>p</code> stands for any
                  condition. Where p is UNKNOWN, NOT p is UNKNOWN too, so those rows are in neither result. <code>WHERE p IS NOT TRUE</code> gets all
                  the other rows, because it is TRUE for both FALSE and UNKNOWN.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Where do NULLs go in ORDER BY, GROUP BY, DISTINCT, UNION and UNIQUE constraints?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> sorting differs by database, grouping puts NULLs together, and UNIQUE usually lets many in.
                </p>
                <p>
                  ORDER BY: PostgreSQL and Oracle sort NULLs last in ASC and first in DESC. MySQL, SQLite and SQL Server sort them first in ASC. Write
                  NULLS FIRST or LAST where your database supports it.
                </p>
                <p>
                  GROUP BY, DISTINCT (drop repeats), UNION (stack two results) and PARTITION BY (split into piles) treat all NULLs as one value.
                </p>
                <p>
                  A UNIQUE constraint is a rule that bans repeats. By default it allows many NULLs, because they are not counted as equal. PostgreSQL
                  15 and later can change that with <code>UNIQUE NULLS NOT DISTINCT</code>.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
