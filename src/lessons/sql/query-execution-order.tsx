import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { AliasScope, ClauseOrderGame, PipelineRunner, QeoTables, WillItRun } from "./widgets/query-execution-order";

/** How much is left after each step of the tea shop question: 6, 5, 3, 2, 1. One unit = 22 px. */
function ShrinkingPicture() {
  const steps: [string, number, string][] = [
    ["FROM", 6, "6 lines"],
    ["WHERE", 5, "5 lines"],
    ["GROUP BY", 3, "3 piles"],
    ["HAVING", 2, "2 piles"],
    ["LIMIT", 1, "1 line"],
  ];
  return (
    <svg
      viewBox="0 0 260 148"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Bars that get shorter: 6 lines after FROM, 5 lines after WHERE, 3 piles after GROUP BY, 2 piles after HAVING, 1 line after LIMIT"
    >
      {steps.map(([name, n, text], i) => (
        <g key={name}>
          <text x={8} y={22 + i * 28} fontSize={11} fontFamily="ui-monospace, monospace" fontWeight={700} fill="#18181b">
            {name}
          </text>
          <rect x={70} y={8 + i * 28} width={n * 22} height={20} rx={4} fill={i === 4 ? "#4f46e5" : "#a5b4fc"} />
          <text x={76 + n * 22} y={22 + i * 28} fontSize={11} fill="#3f3f46">
            {text}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function QueryExecutionOrder() {
  return (
    <>
      <Lead>
        <p>
          A <strong>table</strong> is a sheet of facts, like a page in a shop&apos;s notebook. Each line across is a <strong>row</strong>: one thing
          that happened. Each heading at the top, such as name or amount, names a <strong>column</strong>. A <strong>query</strong> is a question you
          ask the tables. You write it in a language called SQL.
        </p>
        <p>
          A tea shop owner asks: who spent the most on paid orders? To answer, you do small steps in a fixed order. A database does the same. That
          order is not the order you write the words in. Once you know it, you can see why many queries fail.
        </p>
      </Lead>

      <BigIdea
        hook="A query is a line of steps, and each step works only on what the step before it left."
        because="Nobody can add up a pile before the pile exists. Nobody can use a new name before it is written."
        mnemonic="From Where Groups Have Selected Orders, Limit. It gives FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT."
      >
        <ShrinkingPicture />
      </BigIdea>

      <Section id="by-hand" title="The tea shop notebook" eyebrow="Start here">
        <p>Here are six orders from the notebook. The table is called orders:</p>
        <CompareTable
          head={["id", "name", "amount", "status"]}
          rows={[
            ["1", "Asha", "40", "paid"],
            ["2", "Ben", "30", "paid"],
            ["3", "Asha", "30", "paid"],
            ["4", "Chitra", "90", "unpaid"],
            ["5", "Ben", "35", "paid"],
            ["6", "Dev", "20", "paid"],
          ]}
          caption="Amounts are in ₹."
        />
        <p>
          The owner asks: “Who spent more than ₹50 on paid orders? Show me only the biggest.”
        </p>
        <QuickCheck
          kind="predict"
          question="No paid order in the notebook is above ₹50. Who is the answer?"
          options={["Nobody", "Chitra, with ₹90", "Asha", "Ben"]}
          answer={2}
          explanation="Asha. Chitra's ₹90 is not paid, so it does not count. But Asha has two paid orders, 40 and 30. Together they make 70. The question is about each person's total, not about one line."
        />
        <p>Now do it on paper. Watch how much is left after each step.</p>
        <CompareTable
          head={["Step", "What you do on paper", "What is left"]}
          rows={[
            ["1", "Take the notebook", "6 lines"],
            ["2", "Cross out the unpaid lines", "5 lines (Chitra is gone)"],
            ["3", "Make one pile per person and add it up", "Asha 40 + 30 = 70, Ben 30 + 35 = 65, Dev 20"],
            ["4", "Throw away piles of 50 or less", "2 piles (Dev is gone)"],
            ["5", "Write name and total on a new sheet", "2 lines"],
            ["6", "Put the biggest total first", "Asha 70, Ben 65"],
            ["7", "Keep the first line only", "Asha 70"],
          ]}
        />
        <p>
          You could not check a pile&apos;s total in step 2. The piles did not exist yet. Keep that in mind: it explains most of this lesson.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name", "Word in SQL"]}
          rows={[
            ["The notebook page", "table", "FROM"],
            ["One line in it", "row", "(none)"],
            ["Crossing out lines", "filter", "WHERE"],
            ["A pile per person", "group", "GROUP BY"],
            ["The total of one pile", "aggregate (one number for a pile)", "SUM"],
            ["Throwing piles away", "filter on groups", "HAVING"],
            ["The new sheet", "result", "SELECT"],
            ["Biggest first", "sorting", "ORDER BY"],
            ["Keep the first lines", "limit", "LIMIT"],
          ]}
        />
        <p>Here is the owner&apos;s question written as a query. Each line is one of your paper steps.</p>
        <CodeBlock
          lang="sql"
          title="The owner's question"
          code={`SELECT name, SUM(amount) AS total
FROM orders
WHERE status = 'paid'
GROUP BY name
HAVING SUM(amount) > 50
ORDER BY total DESC
LIMIT 1;`}
          output={`name  total
Asha  70`}
        />
        <p>
          <strong>In words:</strong> take orders, keep the paid rows, and make a group for each name. Keep the groups whose amounts add up to more
          than 50. Show the name and that sum. Put the biggest first and keep 1 row: Asha, 70.
        </p>
        <p>Read the new marks like this:</p>
        <ul>
          <li>
            <code>SUM(amount)</code> adds up the amounts. The brackets say what to add.
          </li>
          <li>
            <code>AS total</code> gives that sum a new name. Such a name is an <strong>alias</strong>.
          </li>
          <li>
            <code>&apos;paid&apos;</code> is a piece of text, so it sits in single quotes. <code>&gt;</code> means “more than”.
          </li>
          <li>
            <code>DESC</code> means descending: biggest first. The <code>;</code> ends the query.
          </li>
        </ul>
        <p>
          You write <code>SELECT</code> first, but the database does it fifth. Each part that starts with such a word is called a{" "}
          <strong>clause</strong>.
        </p>
      </Section>

      <Section id="written-vs-run" title="Written order is not run order" eyebrow="Basics">
        <p>
          A form asks for your name at the top, but the clerk may check your age first. SQL is like that. You write <code>SELECT … FROM … WHERE …</code>.
          The database starts at <code>FROM</code>, because it needs rows before it can do anything.
        </p>
        <p>Two more clauses can join the line:</p>
        <ul>
          <li>
            <code>JOIN … ON</code> puts two tables side by side. <code>ON</code> says which rows belong together.
          </li>
          <li>
            <code>DISTINCT</code> removes repeated rows from the result.
          </li>
        </ul>
        <p>That makes nine clauses. Now test yourself: tap them in the order the database does them.</p>
        <ClauseOrderGame />
        <p>
          This table lists the full order. With <code>JOIN</code> counted, <code>SELECT</code> is sixth.
        </p>
        <CompareTable
          head={["#", "Clause", "What it does", "What it can see"]}
          rows={[
            ["1", "FROM", "Picks the table", "The table's rows"],
            ["2", "JOIN … ON", "Adds matching rows of a second table", "Columns of both tables"],
            ["3", "WHERE", "Keeps rows that pass a yes/no test", "One row at a time. No sums, no new names"],
            ["4", "GROUP BY", "Makes one group for each value", "The columns of each row"],
            ["5", "HAVING", "Keeps groups that pass a yes/no test", "The grouped column, and sums or counts"],
            ["6", "SELECT", "Works out the columns of the result", "The groups (or the rows, if not grouped)"],
            ["7", "DISTINCT", "Removes repeated result rows", "Only the selected columns"],
            ["8", "ORDER BY", "Sorts the result", "New names, and table columns (not after DISTINCT)"],
            ["9", "LIMIT / OFFSET", "Keeps some rows. OFFSET skips rows first", "The sorted result"],
          ]}
        />
        <Callout kind="intuition">
          <p>
            Each clause gets what the clause before it handed over. It can only use things that exist at its step. That one rule explains every error
            in this lesson.
          </p>
        </Callout>
      </Section>

      <Section id="watch-it-run" title="Watch a query run" eyebrow="See it">
        <p>
          Now a bigger case with two tables: users, and their orders. A <strong>key</strong> is the column that says who a row belongs to. Here it is{" "}
          <code>user_id</code>. Order 107 belongs to user 9, and there is no user 9. Perhaps that account was deleted.
        </p>
        <QeoTables />
        <p>Three things in the queries below are new:</p>
        <ul>
          <li>
            <code>orders o</code> gives the table the short name <code>o</code>. Then <code>o.amount</code> means “the amount column of orders”.
          </li>
          <li>
            <code>COUNT(*)</code> counts rows. The <code>*</code> means “the whole row”.
          </li>
          <li>
            <code>JOIN users u ON u.user_id = o.user_id</code> sticks each order to the user with the same number.
          </li>
        </ul>
        <QuickCheck
          kind="predict"
          question={
            <>
              In <code>SELECT DISTINCT country … ORDER BY country LIMIT 2</code>, does LIMIT keep 2 rows before or after repeats are removed?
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
              DISTINCT is step 7, ORDER BY step 8, LIMIT step 9. You get 2 <em>different</em> countries if there are at least 2. An index is a helper
              for speed. It never changes the result. Try the second query in the figure below.
            </>
          }
        />
        <p>Press play, or step through the figure. Watch the row count drop, then watch rows turn into groups.</p>
        <PipelineRunner />
      </Section>

      <Section id="aliases" title="A new name is born in SELECT" eyebrow="Core">
        <p>
          You cannot call a person by a nickname before anyone gave it. An alias such as <code>AS net</code> is given in <code>SELECT</code>, step 6.
          So <code>WHERE</code> (step 3) does not know it. <code>ORDER BY</code> (step 8) does.
        </p>
        <p>In the figure, pick where to use the new name. Look at whether the query runs.</p>
        <AliasScope />
        <Trap
          title="“I named it in SELECT, so WHERE can use the name”"
          wrong="SELECT amount - 5 AS net … WHERE net > 30. PostgreSQL says: column net does not exist."
          right="WHERE amount - 5 > 30. Write the sum again, because WHERE runs before the name exists."
        />
        <p>
          Suppose the tea shop gives ₹5 off each order. You want the orders that still cost more than ₹30. There are three ways round the problem.
        </p>
        <p>The first way writes the sum twice.</p>
        <CodeBlock
          lang="sql"
          title="1. Repeat the sum"
          code={`SELECT id, amount - 5 AS net
FROM orders
WHERE amount - 5 > 30
ORDER BY id;`}
          output={`id  net
1   35
4   85`}
        />
        <p>
          <strong>In words:</strong> order 1 has 40 − 5 = 35, which passes. Order 4 has 90 − 5 = 85. Order 5 has 35 − 5 = 30, which is not more than
          30.
        </p>
        <p>
          The second way makes the name first, in a named step. <code>WITH t AS ( … )</code> runs the query in the brackets and calls its result{" "}
          <code>t</code>. It is called a <strong>CTE</strong>.
        </p>
        <CodeBlock
          lang="sql"
          title="2. Make the name first, then filter"
          code={`WITH t AS (
  SELECT id, amount - 5 AS net
  FROM orders
)
SELECT id, net FROM t
WHERE net > 30
ORDER BY id;`}
          output={`id  net
1   35
4   85`}
        />
        <p>
          <strong>In words:</strong> <code>t</code> holds six rows with the nets 35, 25, 25, 85, 30, 15. The second query sees <code>net</code> as a
          real column and keeps 35 and 85. A query written inside another query&apos;s <code>FROM</code> (a <strong>subquery</strong>) works the same
          way.
        </p>
        <p>
          The third way works in PostgreSQL. <code>CROSS JOIN LATERAL</code> works out a small extra value for each row, early enough for{" "}
          <code>WHERE</code>.
        </p>
        <CodeBlock
          lang="sql"
          title="3. PostgreSQL: LATERAL"
          code={`SELECT o.id, x.net
FROM orders o
CROSS JOIN LATERAL (SELECT o.amount - 5 AS net) AS x
WHERE x.net > 30;`}
        />
        <p>
          <strong>In words:</strong> for the order of 40, <code>x.net</code> is 35. It is made during <code>FROM</code>, so <code>WHERE</code> can
          test it. The rows kept are again orders 1 and 4.
        </p>
        <p>
          One more word before the quiz. A <strong>window function</strong> looks at other rows but keeps every row.{" "}
          <code>ROW_NUMBER() OVER (ORDER BY amount)</code> numbers the rows 1, 2, 3 from the smallest amount. <code>OVER</code> says which order to
          number in. These numbers are also made in <code>SELECT</code>.
        </p>
        <QuickCheck
          question="Which of these WHERE clauses is valid in PostgreSQL?"
          options={[
            <span key="a">
              <code>WHERE net &gt; 50</code>, where <code>net</code> is a SELECT alias
            </span>,
            <span key="b">
              <code>WHERE amount - discount &gt; 50</code>
            </span>,
            <span key="c">
              <code>WHERE ROW_NUMBER() OVER (ORDER BY amount) = 1</code>
            </span>,
            <span key="d">
              <code>WHERE COUNT(*) &gt; 1</code>
            </span>,
          ]}
          answer={1}
          explanation={
            <>
              WHERE can work with the columns of the row in front of it. The alias does not exist yet (step 6). A count needs groups (step 4), so it
              goes in HAVING. Row numbers are made in SELECT, so filter them in an outer query.
            </>
          }
        />
      </Section>

      <Section id="predict-errors" title="Predict the error before you run it" eyebrow="Practice">
        <p>
          Interviewers like to show a short query and ask “will this work?”. Ask yourself one thing: <em>does this exist yet at this step?</em>
        </p>
        <p>
          One query uses a <strong>primary key</strong>: a key that never repeats, so it points at one row. Decide first, then read why.
        </p>
        <WillItRun />

        <SubHeading>The order for thinking and the order for working</SubHeading>
        <p>
          The nine steps say what the result must be. This is the <strong>logical order</strong>. The database may do the work in another way, if the
          result stays the same. The part that chooses the way is the <strong>optimizer</strong>.
        </p>
        <p>
          Think of a shopper who picks up items in a handier order than the list. The bag holds the same things. Type <code>EXPLAIN</code> before a
          query to see the route chosen. Use the nine steps to judge whether a query is correct.
        </p>
        <Callout kind="note" title="Going deeper: what the optimizer may do">
          <p>
            It can test <code>WHERE</code> while it is still reading a table, or before a join. It can join tables in another order. It can use an{" "}
            <strong>index</strong> (a sorted list, like the one at the back of a book) instead of reading every row. For{" "}
            <code>ORDER BY … LIMIT 10</code> it can keep only the best 10 as it goes, without sorting everything.
          </p>
        </Callout>
        <Trap
          title="“LIMIT 10 gives me the first 10 rows”"
          wrong="LIMIT 10 with no ORDER BY, expecting the same rows every time."
          right="ORDER BY created_at DESC, order_id DESC LIMIT 10. The second column settles ties."
          why="A table has no fixed order. Without ORDER BY, any 10 rows may come back, and they can change between runs. If two rows tie on the sort column at the cut, either one may be kept."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "In what order does a query run?", back: "FROM and JOIN, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT." },
            { front: "WHERE or HAVING: which tests a group's total?", back: "HAVING. WHERE tests single rows before the groups exist. HAVING tests the groups after." },
            { front: "Where can a name made with AS be used?", back: "In ORDER BY, when the name stands alone. Not in WHERE. In PostgreSQL also not in HAVING, but GROUP BY accepts it." },
            { front: "Why can't WHERE use SUM(amount)?", back: "WHERE runs before GROUP BY. There are no piles yet, so there is nothing to add up." },
            { front: "Why can ORDER BY use a new name when WHERE cannot?", back: "ORDER BY runs after SELECT, where the name is made. WHERE runs before it." },
            { front: "Does LIMIT 3 without ORDER BY give the first 3 rows of a table?", back: "No. It gives any 3 rows, and they can change between runs. Add ORDER BY with no ties." },
            { front: "Can WHERE keep only the rows where ROW_NUMBER() is 1?", back: "No. Row numbers are made in SELECT. Number the rows in an inner query, then filter in the outer one." },
            { front: "Ben's paid orders are 30 and 35. Does HAVING SUM(amount) > 65 keep Ben?", back: "No. The sum is 65, and 65 is not more than 65. Use >= 65 to keep Ben." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/filtering-and-nulls", title: "Filtering and NULLs", why: "What WHERE does when a box is blank." },
            { href: "/sql/group-by-having", title: "GROUP BY and HAVING", why: "Steps 4 and 5 in full: piles and their totals." },
            { href: "/sql/joins", title: "Joins", why: "Step 2 in full: what happens to rows with no match, like order 107." },
            { href: "/sql/window-functions", title: "Window functions", why: "Numbers that look at other rows, made at the SELECT step." },
          ]}
        />
        <p>
          Next, try <Link href="/sql/filtering-and-nulls" className="text-indigo-700 underline">filtering and NULLs</Link>.
        </p>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "The order", body: "FROM → JOIN/ON → WHERE → GROUP BY → HAVING → SELECT (with window functions) → DISTINCT → ORDER BY → LIMIT." },
            { title: "WHERE vs HAVING", body: "WHERE filters rows before grouping, so no sums or counts. HAVING filters groups after they are added up." },
            { title: "Aliases", body: "Born in SELECT. ORDER BY can use them, WHERE cannot. In HAVING: not in PostgreSQL. In GROUP BY: PostgreSQL and MySQL allow it, standard SQL does not." },
            { title: "Window functions", body: "Made in SELECT, so WHERE cannot test them. Use a CTE or subquery. Some databases (not PostgreSQL) also have QUALIFY." },
            { title: "DISTINCT + ORDER BY", body: "ORDER BY runs after DISTINCT, so it can sort only by what you selected." },
            { title: "Logical ≠ physical", body: "The optimizer may work in another order for speed. The result still matches the logical order." },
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
                  <strong>In short:</strong> a query runs step by step, starting at FROM, and each step sees only what came before.
                </p>
                <p>
                  FROM (and JOINs with their ON tests) → WHERE → GROUP BY → HAVING → SELECT (sums, counts, window functions) → DISTINCT → ORDER BY →
                  LIMIT/OFFSET.
                </p>
                <p>
                  So aliases fail in WHERE, and sums fail in WHERE. Window functions need a subquery before you can filter them. ORDER BY can use
                  aliases.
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
                  <strong>In short:</strong> WHERE runs before SELECT, so the name does not exist yet.
                </p>
                <p>
                  If revenue comes from one row, repeat the calculation in WHERE, or make it in a CTE first. If it is a sum, such as{" "}
                  <code>SUM(amount) AS revenue</code>, the test belongs in HAVING. This query keeps users whose total is above 100:
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT user_id, SUM(amount) AS revenue
FROM orders
GROUP BY user_id
HAVING SUM(amount) > 100;`}
                />
                <p>
                  <strong>In words:</strong> add up each user&apos;s amounts. In the two-table case above, user 1 has 120 + 35 = 155 and is shown. User 4 has 25 + 30 = 55 and is not.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Can you use HAVING without GROUP BY? What does it return?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> yes, and all the rows count as one single group.
                </p>
                <p>
                  HAVING then decides whether that one result row appears at all. <code>SELECT COUNT(*) FROM orders HAVING COUNT(*) &gt; 1000</code>{" "}
                  gives one row if there are more than 1,000 orders. Otherwise it gives no rows.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you keep only the latest order per user, given that window functions can't go in WHERE?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> number each user&apos;s orders in an inner step, then keep number 1 outside.
                </p>
                <p>
                  In the inner query, <code>PARTITION BY user_id</code> restarts the numbers for each user. <code>ORDER BY created_at DESC</code>{" "}
                  gives the newest order number 1. <code>o.*</code> means every column of orders.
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
                <p>
                  <strong>In words:</strong> a user with orders on day 1 and day 3 gets 1 on day 3 and 2 on day 1. The outer WHERE keeps the 1.
                </p>
                <p>
                  Snowflake, BigQuery and DuckDB also offer <code>QUALIFY</code>, a filter that runs after window functions. PostgreSQL does not.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Does the database really execute FROM first and SELECT sixth?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> that is the order of meaning, not always the order of work.
                </p>
                <p>
                  The optimizer may push tests down into the table reads or below joins, reorder joins, or read only an index. It may pass rows
                  through several steps at once, or stop early for <code>ORDER BY … LIMIT</code> (a top-N sort). Any plan is allowed if it returns
                  what the logical order defines.
                </p>
              </>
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
                  <strong>In short:</strong> after DISTINCT, one country stands for several names, so there is no single name to sort by.
                </p>
                <p>
                  PostgreSQL says “for SELECT DISTINCT, ORDER BY expressions must appear in select list”. Say which name you mean.{" "}
                  <code>MIN(name)</code> is the name that comes first in the alphabet.
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT country
FROM users
GROUP BY country
ORDER BY MIN(name);`}
                />
                <p>
                  <strong>In words:</strong> the first names are US → Ana, UK → Ben, DE → Dara, FR → Fay. So the order is US, UK, DE, FR.
                </p>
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
              <>
                <p>
                  <strong>In short:</strong> only if no two orders share the same <code>created_at</code>.
                </p>
                <p>
                  Deterministic means you get the same rows every run. If the 10th and 11th rows tie on time, the plan decides which one you get. That
                  can break paging (page 1, page 2) and tests. Add a column that never repeats:{" "}
                  <code>ORDER BY created_at DESC, order_id DESC</code>. With no ORDER BY at all, any 10 rows may come back.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
