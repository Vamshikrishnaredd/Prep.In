import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { ConditionalAgg, GbOrdersTable, GroupByRule, GroupFold, WhereVsHaving } from "./widgets/group-by-having";

export default function GroupByHaving() {
  return (
    <>
      <Lead>
        <p>
          Almost every analytics question is an aggregation: revenue by region, users per plan, conversion by week. GROUP BY is how SQL answers them,
          and interviewers probe the edges: why a column &quot;must appear in the GROUP BY clause&quot;, where a filter belongs, how to count several
          things in one pass. Here you&apos;ll see rows physically fold into groups, then learn the rules that follow from that picture.
        </p>
      </Lead>

      <Section id="fold" title="Rows fold into groups" eyebrow="Basics">
        <p>
          GROUP BY does three things: compute a key for every row, put rows with equal keys in the same bucket, and collapse each bucket into exactly
          one output row. Aggregates (<code>COUNT</code>, <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code>, …) are how the
          bucket&apos;s many values become one. We&apos;ll use this orders table throughout:
        </p>
        <GbOrdersTable />
        <GroupFold />
        <Callout kind="intuition">
          <p>
            After GROUP BY the unit of the query changes from &quot;an order&quot; to &quot;a region&quot;. Every later clause (HAVING, SELECT, ORDER BY)
            talks about regions. Grouping by <code>region, category</code> makes the unit &quot;a region-category pair&quot;: 6 groups here, because only
            combinations that actually occur produce groups.
          </p>
        </Callout>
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
              <code>COUNT(col)</code> counts non-NULL values, duplicates included: 4. <code>COUNT(DISTINCT col)</code> counts each distinct value once: c1,
              c3, c6 = 3. &quot;Orders&quot; vs &quot;customers&quot; is exactly this difference.
            </>
          }
        />
      </Section>

      <Section id="where-vs-having" title="WHERE filters rows, HAVING filters groups" eyebrow="Core">
        <p>
          WHERE runs before grouping and sees individual rows; HAVING runs after grouping and sees groups, so it can use aggregates. Because WHERE
          runs first, it also changes what the aggregates compute.
        </p>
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
              The row condition (status) goes in WHERE so only paid orders are summed; the group condition (the sum) goes in HAVING. A fails because
              aggregates aren&apos;t allowed in WHERE, C because <code>status</code> isn&apos;t a grouping column, D because WHERE must come before GROUP
              BY.
            </>
          }
        />
      </Section>

      <Section id="group-by-rule" title="Why a column must appear in GROUP BY" eyebrow="Core">
        <p>
          The famous error is not arbitrary. After grouping, each group becomes one row. A grouping column has one value per group, and an aggregate
          produces one value per group, but any other column may have many values in the group, and the database refuses to choose one for you.
        </p>
        <GroupByRule />
        <Callout kind="note">
          <p>
            One exception: if you group by a table&apos;s <strong>primary key</strong>, PostgreSQL lets you select any other column of that table,
            because they are functionally dependent on the key (each key has exactly one row). That&apos;s why{" "}
            <code>SELECT u.id, u.name, COUNT(o.order_id) FROM users u JOIN orders o … GROUP BY u.id</code> works in PostgreSQL. MySQL with{" "}
            <code>ONLY_FULL_GROUP_BY</code> disabled used to pick an arbitrary value instead of erroring; that&apos;s a source of silent bugs, not a
            feature.
          </p>
        </Callout>
      </Section>

      <Section id="conditional" title="Conditional aggregation" eyebrow="Advanced">
        <p>
          Putting a CASE expression (or a FILTER clause) inside an aggregate lets one GROUP BY compute many differently filtered metrics in a single
          pass: paid revenue, refund counts, rates. It&apos;s also how you pivot rows into columns.
        </p>
        <ConditionalAgg />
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
          output={`region | paid | refunded | pending
-------+------+----------+--------
APAC   |    2 |        0 |       0
EU     |    2 |        1 |       1
US     |    3 |        1 |       0`}
        />
        <SubHeading>Subtotals with ROLLUP</SubHeading>
        <p>
          <code>GROUP BY ROLLUP (region)</code> adds a grand-total row (with NULL in the grouping column); <code>GROUPING SETS</code> and{" "}
          <code>CUBE</code> generalize it to any combination of groupings in one query.
        </p>
        <CodeBlock
          lang="sql"
          code={`SELECT region, SUM(amount) AS revenue
FROM orders
GROUP BY ROLLUP (region)
ORDER BY region NULLS LAST;`}
          output={`region | revenue
-------+--------
APAC   |      60
EU     |     110
US     |     160
NULL   |     330     -- grand total`}
        />
        <Callout kind="pitfall">
          <p>
            Averages of averages are wrong when groups have different sizes. The mean of per-region average order values (30, 27.5, 40) is 32.5, but
            the true average order value is 330 / 10 = 33. Re-aggregate from sums and counts: <code>SUM(revenue) / SUM(n)</code>.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "One row per group", body: "GROUP BY buckets rows by key and collapses each bucket to one row; the grain of the query changes." },
            { title: "The SELECT rule", body: "Every selected item must be a grouping column, an aggregate, or functionally dependent on the key (PK)." },
            { title: "WHERE vs HAVING", body: "WHERE filters rows before aggregation (no aggregates); HAVING filters groups after (aggregates allowed)." },
            { title: "COUNT variants", body: "COUNT(*) rows, COUNT(col) non-NULL values, COUNT(DISTINCT col) distinct non-NULL values." },
            { title: "Conditional aggregates", body: "SUM(CASE WHEN … THEN x ELSE 0 END), COUNT(CASE WHEN … THEN 1 END), AVG(0/1 flag) = rate, or FILTER (WHERE …)." },
            { title: "Re-aggregate correctly", body: "Never average averages across unequal groups; carry sums and counts and divide at the end." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Find customers who placed more than 3 orders in 2024.",
            a: (
              <CodeBlock
                lang="sql"
                code={`SELECT customer_id, COUNT(*) AS n_orders
FROM orders
WHERE order_date >= DATE '2024-01-01'
  AND order_date <  DATE '2025-01-01'
GROUP BY customer_id
HAVING COUNT(*) > 3;`}
              />
            ),
          },
          {
            level: "Easy",
            q: "What's the difference between WHERE and HAVING? Can a condition that works in WHERE also go in HAVING?",
            a: (
              <p>
                WHERE filters rows before grouping and can&apos;t reference aggregates; HAVING filters groups after aggregation. A condition on a grouping
                column (<code>region &lt;&gt; &apos;APAC&apos;</code>) is valid in both and gives the same result, but in WHERE the excluded rows are never
                aggregated, so it&apos;s cheaper and clearer. A condition on a non-grouped column can&apos;t go in HAVING at all.
              </p>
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
                  A department has many names, so <code>name</code> has no single value per group. Note that even if the database picked one, nothing ties
                  it to the row with the max salary. Rank within each department instead:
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
              </>
            ),
          },
          {
            level: "Medium",
            q: "In one query, report per country: total users, users on the paid plan, and the paid share.",
            a: (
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
            ),
          },
          {
            level: "Medium",
            q: "How do you find duplicate emails in a users table, and how many extra rows they account for?",
            a: (
              <CodeBlock
                lang="sql"
                code={`SELECT LOWER(email) AS email, COUNT(*) AS copies, COUNT(*) - 1 AS extra
FROM users
GROUP BY LOWER(email)
HAVING COUNT(*) > 1
ORDER BY copies DESC;`}
              />
            ),
          },
          {
            level: "Hard",
            q: "A dashboard averages the daily conversion rate over a month and gets 4.1%, but finance says the monthly conversion rate is 3.2%. Who's right?",
            a: (
              <p>
                Finance, usually. Averaging daily rates weights every day equally, so a low-traffic day with 20% conversion counts as much as a peak day.
                The monthly rate is <code>SUM(conversions) / SUM(visits)</code>, which weights by traffic. Compute ratios at the end from summed numerators
                and denominators; only average rates when every day should genuinely count the same.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Return, per region, the number of orders and the share of all orders it represents, in a single query.",
            a: (
              <>
                <p>Aggregate first, then use a window function over the grouped result (window functions run after GROUP BY, in SELECT):</p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT region,
       COUNT(*) AS n,
       ROUND(COUNT(*) * 1.0 / SUM(COUNT(*)) OVER (), 2) AS share
FROM orders
GROUP BY region
ORDER BY region;`}
                  output={`region | n | share
-------+---+------
APAC   | 2 | 0.20
EU     | 4 | 0.40
US     | 4 | 0.40`}
                />
              </>
            ),
          },
        ]}
      />
    </>
  );
}
