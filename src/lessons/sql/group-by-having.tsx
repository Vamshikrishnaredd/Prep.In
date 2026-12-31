import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ConditionalAgg, GbOrdersTable, GroupByRule, GroupFold, WhereVsHaving } from "./widgets/group-by-having";

/** Six slips, one pile for each item, then one line for each pile. */
function PilesPicture() {
  const slips = ["tea 10", "samosa 20", "tea 15", "coffee 30", "samosa 25", "tea 10"];
  const fill: Record<string, string> = { tea: "#ffedd5", samosa: "#dcfce7", coffee: "#e0e7ff" };
  const piles = [
    { item: "coffee", amounts: "30", y: 32 },
    { item: "samosa", amounts: "20 25", y: 74 },
    { item: "tea", amounts: "10 15 10", y: 116 },
  ];
  const lines = [
    { item: "coffee", total: "30", y: 56 },
    { item: "samosa", total: "45", y: 80 },
    { item: "tea", total: "35", y: 104 },
  ];
  return (
    <svg
      viewBox="0 0 260 170"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Six sales slips are sorted into three piles, coffee, samosa and tea, and each pile becomes one line with its total: coffee 30, samosa 45, tea 35"
    >
      <text x={34} y={14} fontSize={10} textAnchor="middle" fill="#52525b">
        6 slips
      </text>
      <text x={127} y={14} fontSize={10} textAnchor="middle" fill="#52525b">
        3 piles
      </text>
      <text x={222} y={14} fontSize={10} textAnchor="middle" fill="#52525b">
        3 totals
      </text>
      {slips.map((slip, i) => (
        <g key={i}>
          <rect x={4} y={24 + i * 23} width={62} height={19} rx={3} fill={fill[slip.split(" ")[0]]} stroke="#a1a1aa" />
          <text x={35} y={37 + i * 23} fontSize={10} textAnchor="middle" fill="#18181b">
            {slip}
          </text>
        </g>
      ))}
      <line x1={70} y1={90} x2={86} y2={90} stroke="#4f46e5" strokeWidth={2} />
      <path d="M86 85 L94 90 L86 95 Z" fill="#4f46e5" />
      {piles.map((p) => (
        <g key={p.item}>
          <rect x={98} y={p.y} width={58} height={34} rx={4} fill={fill[p.item]} stroke="#71717a" />
          <text x={127} y={p.y + 14} fontSize={11} textAnchor="middle" fill="#18181b">
            {p.item}
          </text>
          <text x={127} y={p.y + 28} fontSize={10} textAnchor="middle" fill="#3f3f46">
            {p.amounts}
          </text>
        </g>
      ))}
      <line x1={160} y1={90} x2={176} y2={90} stroke="#4f46e5" strokeWidth={2} />
      <path d="M176 85 L184 90 L176 95 Z" fill="#4f46e5" />
      {lines.map((l) => (
        <g key={l.item}>
          <rect x={188} y={l.y} width={68} height={24} fill={fill[l.item]} stroke="#71717a" />
          <text x={193} y={l.y + 16} fontSize={11} fill="#18181b">
            {l.item}
          </text>
          <text x={251} y={l.y + 16} fontSize={11} textAnchor="end" fill="#18181b">
            {l.total}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function GroupByHaving() {
  return (
    <>
      <Lead>
        <p>
          A tea stall keeps one paper slip for each sale. At noon the owner asks: how much money did tea bring in? And samosas? You would not read the
          slips out one by one. You would make one pile for each item and add up each pile.
        </p>
        <p>
          SQL is the language you use to ask a database questions, and a question is called a <strong>query</strong>. The words{" "}
          <code>GROUP BY</code> in a query make those piles for you. You will do it by hand first, then see the query.
        </p>
      </Lead>

      <BigIdea
        hook="Make one pile for each value, then write one line about each pile."
        because="A question about each item needs one answer per item. Once the rows are piled, the answer can only talk about piles, not about single rows."
      >
        <PilesPicture />
      </BigIdea>

      <Section id="by-hand" title="Six slips, three piles" eyebrow="Start here">
        <p>
          Here are one morning&apos;s slips as a <strong>table</strong>, a sheet with named columns. It is called <code>sales</code>. Each{" "}
          <strong>row</strong>, or line, is one slip. The amount is in ₹.
        </p>
        <CompareTable
          head={["item", "amount"]}
          rows={[
            ["tea", "10"],
            ["samosa", "20"],
            ["tea", "15"],
            ["coffee", "30"],
            ["samosa", "25"],
            ["tea", "10"],
          ]}
        />
        <p>Put the slips with the same item together. Then write one line per pile: how many slips, and their total.</p>
        <CompareTable
          head={["item", "amounts", "slips", "total"]}
          rows={[
            ["coffee", "30", "1", "30"],
            ["samosa", "20, 25", "2", "45"],
            ["tea", "10, 15, 10", "3", "35"],
          ]}
        />
        <p>
          Now the owner asks: “Show only items sold at least twice.” You look at the finished piles and throw coffee away. Left: samosa 45 and tea 35.
        </p>
        <QuickCheck
          kind="predict"
          question="A different question: count only slips of ₹15 or more. What is tea's total now?"
          options={["35, because tea still has its pile", "25", "15", "10"]}
          answer={2}
          explanation="15. This time you check each slip before it reaches a pile. Both ₹10 tea slips are left out, so only the ₹15 slip is piled. The table below shows all three piles."
        />
        <CompareTable
          head={["item", "slips kept", "slips", "total"]}
          rows={[
            ["coffee", "30", "1", "30"],
            ["samosa", "20, 25", "2", "45"],
            ["tea", "15", "1", "15"],
          ]}
          caption="Only slips of ₹15 or more went into the piles."
        />
        <p>Now as queries. The first one makes the piles.</p>
        <CodeBlock
          lang="sql"
          title="One line per item"
          code={`SELECT item, COUNT(*) AS slips, SUM(amount) AS total
FROM sales
GROUP BY item
ORDER BY item;`}
          output={`item    slips  total
coffee  1      30
samosa  2      45
tea     3      35`}
        />
        <p>
          <strong>In words:</strong> <code>FROM sales</code> takes the six slips. <code>GROUP BY item</code> makes the coffee, samosa and tea piles.{" "}
          <code>SELECT</code> says what to show; <code>ORDER BY item</code> sorts A to Z.
        </p>
        <p>
          The signs: commas separate the things you want. <code>COUNT(*)</code> counts the rows in a pile; the star means “whole rows”.{" "}
          <code>SUM(amount)</code> adds up the amounts. <code>AS total</code> names that column. <code>;</code> ends the query.
        </p>
        <p>This next query adds one line that drops small piles.</p>
        <CodeBlock
          lang="sql"
          title="Only items sold at least twice"
          code={`SELECT item, COUNT(*) AS slips, SUM(amount) AS total
FROM sales
GROUP BY item
HAVING COUNT(*) >= 2
ORDER BY item;`}
          output={`item    slips  total
samosa  2      45
tea     3      35`}
        />
        <p>
          <strong>In words:</strong> make the three piles, then keep a pile only if it has 2 slips or more (<code>&gt;=</code>). Coffee has 1, so it
          goes.
        </p>
        <p>The last query checks each slip before piling.</p>
        <CodeBlock
          lang="sql"
          title="Only slips of ₹15 or more"
          code={`SELECT item, COUNT(*) AS slips, SUM(amount) AS total
FROM sales
WHERE amount >= 15
GROUP BY item
ORDER BY item;`}
          output={`item    slips  total
coffee  1      30
samosa  2      45
tea     1      15`}
        />
        <p>
          <strong>In words:</strong> drop the two ₹10 slips first, then pile the other four. Tea fell from 35 to 15, because two of its slips never
          reached the pile.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["One pile of slips", "group"],
            ["Making the piles", "GROUP BY"],
            ["One number for a pile (count, total, average)", "aggregate: COUNT, SUM, AVG"],
            ["Checking each slip before piling", "WHERE"],
            ["Checking each pile afterwards", "HAVING"],
          ]}
        />
      </Section>

      <Section id="fold" title="Rows fold into groups" eyebrow="Basics">
        <p>GROUP BY works in three steps:</p>
        <ul>
          <li>It reads each row&apos;s value in the column you name. That value is the row&apos;s <strong>group key</strong>.</li>
          <li>It puts rows with the same key in the same pile.</li>
          <li>It turns each pile into exactly one row of the answer.</li>
        </ul>
        <p>
          A pile holds many values, and an aggregate turns them into one. The common ones are <code>COUNT</code>, <code>SUM</code>, <code>AVG</code>{" "}
          (average), <code>MIN</code> (smallest) and <code>MAX</code> (largest). Now a bigger table, <code>orders</code>:
        </p>
        <GbOrdersTable />
        <p>In the figure, press Play and watch ten rows turn into a few. Then change what you group by.</p>
        <GroupFold />
        <Callout kind="intuition">
          <p>After GROUP BY region, one line of the answer means “a region”, not “an order”. HAVING, SELECT and ORDER BY now talk about regions.</p>
          <p>
            You can group by two columns, written with a comma: <code>GROUP BY region, category</code>. Then one line means “one region with one
            category”. Here that gives 6 groups. A pair that never occurs gets no group.
          </p>
        </Callout>
        <Callout kind="note" title="Going deeper: blank keys">
          <p>
            A blank cell is called <code>NULL</code>: we do not know the value. All rows with a NULL key go into one group together.
          </p>
        </Callout>
        <p>
          You can count in different ways. <code>COUNT(customer_id)</code> counts the cells in that column that are not NULL.{" "}
          <code>COUNT(DISTINCT customer_id)</code> counts each different value once; <strong>distinct</strong> means different.
        </p>
        <QuickCheck
          question={
            <>
              In the EU group, the customer ids are c1, c3, c1, c6. What do <code>COUNT(customer_id)</code> and <code>COUNT(DISTINCT customer_id)</code>{" "}
              return?
            </>
          }
          options={["4 and 4", "4 and 3", "3 and 3", "1 and 3"]}
          answer={1}
          explanation={
            <>
              <code>COUNT(customer_id)</code> counts every filled cell, repeats included: 4. <code>COUNT(DISTINCT customer_id)</code> counts c1, c3 and
              c6 once each: 3. Orders and customers are counted differently.
            </>
          }
        />
      </Section>

      <Section id="where-vs-having" title="WHERE filters rows, HAVING filters groups" eyebrow="Core">
        <p>
          Think of the tea stall again. <strong>WHERE</strong> checks one slip at a time, before any pile exists. <strong>HAVING</strong> checks one
          finished pile at a time. So HAVING can ask about a total or a count. WHERE cannot, because no pile exists yet.
        </p>
        <p>WHERE goes first, so it also changes the totals. Move both sliders below and watch which rows and which groups drop out.</p>
        <WhereVsHaving />
        <CompareTable
          head={["", "WHERE", "HAVING"]}
          rows={[
            ["Runs", "Before GROUP BY", "After GROUP BY"],
            ["Filters", "Rows", "Groups"],
            ["Can use aggregates", "No (error)", "Yes"],
            ["Can use plain columns", "Any column", "Only grouping columns (or inside aggregates)"],
            ["Typical use", "status = 'paid', date ranges", "COUNT(*) >= 5, SUM(amount) > 1000"],
          ]}
        />
        <p>
          In the next question, <code>…</code> stands for the start of the query. Text in single quotes, like <code>&apos;paid&apos;</code>, is a value
          to match.
        </p>
        <QuickCheck
          question="You need regions whose paid orders total more than 50. Which query is right?"
          options={[
            <code key="a">… WHERE status = &apos;paid&apos; AND SUM(amount) &gt; 50 GROUP BY region</code>,
            <code key="b">… WHERE status = &apos;paid&apos; GROUP BY region HAVING SUM(amount) &gt; 50</code>,
            <code key="c">… GROUP BY region HAVING status = &apos;paid&apos; AND SUM(amount) &gt; 50</code>,
            <code key="d">… GROUP BY region HAVING SUM(amount) &gt; 50 WHERE status = &apos;paid&apos;</code>,
          ]}
          answer={1}
          explanation={
            <>
              The test on each row (status) goes in WHERE, so only paid orders are added. The test on each pile (the total) goes in HAVING. A fails
              because WHERE cannot use SUM. C fails because <code>status</code> is not a grouping column. D fails because WHERE must come before GROUP
              BY.
            </>
          }
        />
      </Section>

      <Section id="group-by-rule" title="Why a column must appear in GROUP BY" eyebrow="Core">
        <p>
          Look at the tea pile: its amounts are 10, 15 and 10. Ask for “the amount” on the tea line, and which one should you write? There is no single
          answer, so the database will not guess.
        </p>
        <p>After grouping, each pile becomes one row. So everything you SELECT must have one value per pile. That means either of these:</p>
        <ul>
          <li>a <strong>grouping column</strong>, the one you piled by, or</li>
          <li>an aggregate, such as <code>SUM(amount)</code>.</li>
        </ul>
        <p>
          Anything else gives the error that names this section: a column “must appear in the GROUP BY clause”. A <strong>clause</strong> is one part of
          a query. In the figure, switch columns on and off and see which ones cause the error.
        </p>
        <GroupByRule />
        <Trap
          title="“it works if the group happens to hold one value”"
          wrong="The coffee pile has only one amount, so SELECT item, amount … GROUP BY item will run."
          right="Use an aggregate, such as MAX(amount), or add amount to GROUP BY."
          why="PostgreSQL checks the query as written, not the data in the table. Adding amount to GROUP BY also changes what one row means."
        />
        <Callout kind="note" title="Going deeper: the primary key exception">
          <p>
            A <strong>primary key</strong> is a column that never repeats, so it names one row. Group by a table&apos;s primary key, and PostgreSQL lets
            you select that table&apos;s other columns too. Each key has one row, so each column has one value. The textbook words: those columns are{" "}
            <strong>functionally dependent</strong> on the key.
          </p>
          <p>
            So <code>SELECT u.id, u.name, COUNT(o.order_id) FROM users u JOIN orders o … GROUP BY u.id</code> works in PostgreSQL. Here{" "}
            <code>u</code> and <code>o</code> are short names for two tables. <code>u.id</code> means “the id from u”. <code>JOIN</code> puts the tables
            side by side.
          </p>
          <p>
            MySQL has a setting called <code>ONLY_FULL_GROUP_BY</code> for this rule. With it switched off, MySQL picks any value from the pile
            instead of raising an error. That causes silent bugs.
          </p>
        </Callout>
      </Section>

      <Section id="conditional" title="Conditional aggregation" eyebrow="Advanced">
        <p>
          Say you want paid and refunded counts for each region. One WHERE cannot do both, because it drops rows for
          the whole query. So you put the test inside the aggregate. This is <strong>conditional aggregation</strong>.
        </p>
        <p>There are two ways to write the test:</p>
        <ul>
          <li>
            <code>CASE WHEN status = &apos;paid&apos; THEN amount ELSE 0 END</code> means: if the row is paid, use its amount, otherwise use 0.
          </li>
          <li>
            <code>FILTER (WHERE …)</code> after an aggregate means: feed this aggregate only the rows that pass.
          </li>
        </ul>
        <p>Pick a measure below and watch what each row feeds in.</p>
        <ConditionalAgg />
        <p>The query below counts each status in its own column.</p>
        <CodeBlock
          lang="sql"
          title="Pivot: one column per status"
          code={`SELECT region,
       COUNT(*) FILTER (WHERE status = 'paid')     AS paid,
       COUNT(*) FILTER (WHERE status = 'refunded') AS refunded,
       COUNT(*) FILTER (WHERE status = 'pending')  AS pending
FROM orders
GROUP BY region
ORDER BY region;`}
          output={`region  paid  refunded  pending
APAC    2     0         0
EU      2     1         1
US      3     1         0`}
        />
        <p>
          <strong>In words:</strong> the EU pile holds orders 1, 3, 6 and 9. Orders 1 and 6 are paid, 3 is refunded and 9 is pending, giving 2, 1, 1.
          This is a <strong>pivot</strong>: values become columns.
        </p>
        <SubHeading>Subtotals with ROLLUP</SubHeading>
        <p>
          <code>GROUP BY ROLLUP (region)</code> gives the usual line per region, plus one grand total line. This is PostgreSQL syntax.
        </p>
        <CodeBlock
          lang="sql"
          code={`SELECT region, SUM(amount) AS revenue
FROM orders
GROUP BY ROLLUP (region)
ORDER BY region NULLS LAST;`}
        />
        <p>
          <strong>In words:</strong> total each region, then total everything. The grand total line has NULL as its region, and{" "}
          <code>NULLS LAST</code> puts it at the bottom. The result is:
        </p>
        <CompareTable
          head={["region", "revenue"]}
          rows={[
            ["APAC", "60"],
            ["EU", "110"],
            ["US", "160"],
            ["NULL", "330"],
          ]}
          caption="The last line is the grand total."
        />
        <Callout kind="note" title="Going deeper: more kinds of subtotal">
          <p>
            <code>GROUPING SETS</code> lets you list exactly which groupings you want in one query. <code>CUBE</code> gives every combination of the
            columns you name.
          </p>
        </Callout>
        <Trap
          title="“the average of the averages is the average”"
          wrong="The regions average 30, 27.5 and 40 per order, so overall it is 32.5."
          right="Total money ÷ total orders: 330 ÷ 10 = 33."
          why="The regions have 2, 4 and 4 orders, so they should not count equally. Keep sums and counts, and divide at the end: SUM(revenue) / SUM(n)."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "In what order do WHERE, GROUP BY and HAVING work?", back: "WHERE checks rows, then GROUP BY makes piles, then HAVING checks piles." },
            { front: "What do COUNT(*), COUNT(col) and COUNT(DISTINCT col) count?", back: "Rows. Non-NULL values in col. Different non-NULL values in col." },
            { front: "How do you count only paid rows inside one group?", back: "COUNT(*) FILTER (WHERE status = 'paid')\nor COUNT(CASE WHEN status = 'paid' THEN 1 END)" },
            { front: "Why can't WHERE use SUM(amount)?", back: "WHERE runs before the piles exist. There is no total yet. Use HAVING." },
            { front: "Why can't you select a column you did not group by?", back: "A pile can hold several values of it, but it gets only one row. (A grouped primary key is an exception in PostgreSQL.)" },
            { front: "Is the average of each group's average the overall average?", back: "Usually not, if group sizes differ. Divide the total sum by the total count." },
            { front: "Is ELSE 0 safe inside COUNT(CASE …)?", back: "No. COUNT counts zeros, so every row is counted. Leave out ELSE, or use SUM with 1 and 0." },
            { front: "Tea slips: 10, 15, 10. Total with WHERE amount >= 15?", back: "15. The two ₹10 slips never reach the pile. Without WHERE the total is 35." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/query-execution-order", title: "Query execution order", why: "Where WHERE, GROUP BY, HAVING and SELECT sit in the full order of a query." },
            { href: "/sql/filtering-and-nulls", title: "Filtering and NULLs", why: "How blank cells behave in the tests you write in WHERE." },
            { href: "/sql/window-functions", title: "Window functions", why: "Totals for a pile without folding its rows away." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "One row per group", body: "GROUP BY piles rows by key and turns each pile into one row. What one row means changes." },
            { title: "The SELECT rule", body: "Select only grouping columns, aggregates, or columns fixed by a grouped primary key." },
            { title: "WHERE vs HAVING", body: "WHERE filters rows before grouping (no aggregates). HAVING filters groups after (aggregates allowed)." },
            { title: "COUNT variants", body: "COUNT(*) rows, COUNT(col) non-NULL values, COUNT(DISTINCT col) different non-NULL values." },
            { title: "Conditional aggregates", body: "SUM(CASE WHEN … THEN x ELSE 0 END). COUNT(CASE WHEN … THEN 1 END). AVG of a 0/1 flag = rate. Or FILTER (WHERE …)." },
            { title: "Combine averages correctly", body: "Do not average averages of unequal groups. Keep sums and counts, and divide at the end." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Find customers who placed more than 3 orders in 2024.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> keep the 2024 orders, pile them by customer, and keep piles with more than 3.
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT customer_id, COUNT(*) AS n_orders
FROM orders
WHERE order_date >= DATE '2024-01-01'
  AND order_date <  DATE '2025-01-01'
GROUP BY customer_id
HAVING COUNT(*) > 3;`}
                />
                <p>
                  <code>AND</code> means both tests pass. “Before 1 January 2025” also catches times late on 31 December.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What's the difference between WHERE and HAVING? Can a condition that works in WHERE also go in HAVING?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> WHERE filters rows, HAVING filters groups, and only some conditions can go in either.
                </p>
                <p>
                  WHERE runs before grouping and cannot use aggregates. A test on a grouping column (<code>region &lt;&gt; &apos;APAC&apos;</code>,
                  where <code>&lt;&gt;</code> means “is not”) works in both and gives the same result. Prefer WHERE: the dropped rows are never grouped,
                  so it is clearer and no slower. A test on a column you did not group by usually cannot go in HAVING, unless it is inside an aggregate.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: (
              <>
                Why does <code>SELECT department, name, MAX(salary) FROM employees GROUP BY department</code> fail, and how do you get the highest-paid
                employee per department?
              </>
            ),
            a: (
              <>
                <p>
                  <strong>In short:</strong> a department has many names, so rank the people inside each department instead.
                </p>
                <p>
                  <code>name</code> has no single value per group. Even if the database picked one, nothing would tie it to the row with the top salary.
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT department, name, salary
FROM (
  SELECT e.*, RANK() OVER (PARTITION BY department ORDER BY salary DESC) AS rk
  FROM employees e
) t
WHERE rk = 1;          -- RANK keeps ties; ROW_NUMBER would pick one arbitrarily`}
                />
                <p>
                  The inner query keeps every row (<code>e.*</code>) and adds a rank. <code>OVER (PARTITION BY department …)</code> restarts the rank in
                  each department. <code>DESC</code> means biggest first. The outer query keeps rank 1. <code>ROW_NUMBER</code> would keep only one of
                  two tied people, and you could not say which.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "In one query, report per country: total users, users on the paid plan, and the paid share.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> group by country and put the paid test inside the aggregates.
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT country,
       COUNT(*)                                          AS users,
       COUNT(*) FILTER (WHERE plan = 'paid')             AS paid_users,
       AVG(CASE WHEN plan = 'paid' THEN 1.0 ELSE 0 END)  AS paid_share
FROM users
GROUP BY country
ORDER BY users DESC;`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you find duplicate emails in a users table, and how many extra rows they account for?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> pile the rows by email and keep piles with more than one row.
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT LOWER(email) AS email, COUNT(*) AS copies, COUNT(*) - 1 AS extra
FROM users
GROUP BY LOWER(email)
HAVING COUNT(*) > 1
ORDER BY copies DESC;`}
                />
                <p>
                  <code>LOWER</code> turns capitals into small letters, so <code>A@x.com</code> and <code>a@x.com</code> match. <code>extra</code> is
                  per email; add that column up for the total. Blank (NULL) emails would form one pile, so filter them out if needed.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A dashboard averages the daily conversion rate over a month and gets 4.1%, but finance says the monthly conversion rate is 3.2%. Who's right?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> finance, usually, because a quiet day should not count as much as a busy one.
                </p>
                <p>
                  The <strong>conversion rate</strong> is the share of visits that end in a purchase. Averaging daily rates gives every day the same
                  weight. So a quiet day at 20% counts as much as the busiest day. The monthly rate is <code>SUM(conversions) / SUM(visits)</code>,
                  which weighs days by traffic. Add up the top and bottom numbers first and divide at the end. Average the rates only when every day
                  should truly count the same.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Return, per region, the number of orders and the share of all orders it represents, in a single query.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> count per region, then divide each count by the sum of all the counts.
                </p>
                <p>
                  The second step uses a <strong>window function</strong>, marked by <code>OVER</code>. It looks across the result rows without folding
                  them. It runs after GROUP BY, in SELECT.
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT region,
       COUNT(*) AS n,
       ROUND(COUNT(*) * 1.0 / SUM(COUNT(*)) OVER (), 2) AS share
FROM orders
GROUP BY region
ORDER BY region;`}
                  output={`region  n  share
APAC    2  0.20
EU      4  0.40
US      4  0.40`}
                />
                <p>
                  <strong>In words:</strong> the empty <code>OVER ()</code> means “all result rows”, so the sum is 2 + 4 + 4 = 10. EU gets 4 ÷ 10 =
                  0.40. The <code>* 1.0</code> keeps the decimals, and <code>ROUND(…, 2)</code> keeps two of them.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
