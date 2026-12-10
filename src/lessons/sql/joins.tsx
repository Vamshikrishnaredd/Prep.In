import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { FanOutCounter, JoinExplorer, OnVsWhere, SelfJoin } from "./widgets/joins";

export default function Joins() {
  return (
    <>
      <Lead>
        <p>
          Joins are where analytics numbers go wrong: a revenue total that doubles after adding a table, a LEFT JOIN that quietly drops customers, a
          count that includes NULL padding. Interviewers know this, so they ask you to predict row counts, not just write syntax. Here you&apos;ll
          watch every join type build its result row by row, then learn the three traps that matter in practice: fan-out, ON vs WHERE, and NULL keys.
        </p>
      </Lead>

      <Section id="join-types" title="Matching rows on a key" eyebrow="Basics">
        <p>
          A join takes two tables and a condition (the <code>ON</code> clause). Conceptually it considers every pair of rows, one from each side, and
          keeps the pairs where the condition is TRUE. The join <em>type</em> only decides what happens to rows that found no partner:
        </p>
        <CompareTable
          head={["Join", "Keeps", "Unmatched rows"]}
          rows={[
            ["INNER", "Matching pairs only", "Dropped from both sides"],
            ["LEFT (OUTER)", "Every left row", "Left rows without a match get NULLs on the right"],
            ["RIGHT (OUTER)", "Every right row", "Right rows without a match get NULLs on the left"],
            ["FULL (OUTER)", "Every row of both", "Padded on whichever side is missing"],
            ["CROSS", "Every pair (no ON)", "Not applicable: |A| × |B| rows"],
          ]}
        />
        <JoinExplorer />
        <Callout kind="note">
          <p>
            The Venn icons show <em>which unmatched rows survive</em>, but they hide the most important fact about joins: how many rows come out. One
            user with two orders produces two rows. Venn diagrams describe sets; joins produce combinations.
          </p>
        </Callout>
        <QuickCheck
          question={
            <>
              <code>users</code> has 4 rows, <code>orders</code> has 5. What can you say for sure about the row count of{" "}
              <code>users LEFT JOIN orders</code>?
            </>
          }
          options={["Exactly 4", "Exactly 5", "At least 4 (could be more)", "At most 4"]}
          answer={2}
          explanation={
            <>
              Every user appears at least once (padded if needed), and a user with k matching orders appears k times. So the count is at least 4, and
              here it&apos;s 5 because Ana has two orders. &quot;LEFT JOIN preserves the left row count&quot; is only true when the right key is unique.
            </>
          }
        />
      </Section>

      <Section id="fan-out" title="Duplicate keys multiply rows" eyebrow="Core">
        <p>
          The number of output rows for a key is <strong>(rows with that key on the left) × (rows with that key on the right)</strong>. That is
          harmless when one side is unique (a primary key), and explosive when both sides repeat. The bug it causes is the most common analytics error
          there is: summing a column after a join that duplicated it.
        </p>
        <FanOutCounter />
        <QuickCheck
          question="A user has 3 orders and 4 support tickets. You join orders to tickets on user_id and compute SUM(order.amount) for that user. By what factor is it wrong?"
          options={["It's correct", "×3", "×4", "×12"]}
          answer={2}
          explanation={
            <>
              Each of the 3 orders is paired with each of the 4 tickets, so each order amount appears 4 times: the sum is 4× too big (and the row count is
              12). Aggregate each table to one row per user first, then join.
            </>
          }
        />
        <Callout kind="tip">
          <p>
            Before any join, state the grain out loud: &quot;orders is one row per order, users is one row per user, so the result is one row per
            order&quot;. If both sides are many-per-key, you&apos;re about to fan out. Check with <code>SELECT key, COUNT(*) … GROUP BY key HAVING COUNT(*)
            &gt; 1</code>.
          </p>
        </Callout>
      </Section>

      <Section id="on-vs-where" title="ON vs WHERE in outer joins" eyebrow="Core">
        <p>
          For an INNER join, a condition in ON and the same condition in WHERE give the same result. For outer joins they don&apos;t, because of the
          execution order: <strong>ON decides which rows match</strong> (unmatched rows still get padded), while <strong>WHERE runs afterwards</strong>{" "}
          and sees the padded NULLs. A WHERE test on the right table&apos;s columns is UNKNOWN on padded rows, so it deletes exactly the rows the LEFT
          JOIN was supposed to preserve.
        </p>
        <OnVsWhere />
        <SubHeading>Anti-joins and semi-joins</SubHeading>
        <p>
          &quot;Rows in A with no match in B&quot; is an <strong>anti-join</strong>; &quot;rows in A with at least one match in B&quot; is a{" "}
          <strong>semi-join</strong>. A semi-join must not duplicate A&apos;s rows, which is why <code>EXISTS</code> is better than a JOIN for it.
        </p>
        <CodeBlock
          lang="sql"
          title="Semi-join and anti-join"
          code={`-- Semi-join: users with at least one paid order (each user once)
SELECT u.*
FROM users u
WHERE EXISTS (SELECT 1 FROM orders o
              WHERE o.user_id = u.id AND o.status = 'paid');

-- Anti-join: users with no paid order
SELECT u.*
FROM users u
WHERE NOT EXISTS (SELECT 1 FROM orders o
                  WHERE o.user_id = u.id AND o.status = 'paid');`}
        />
      </Section>

      <Section id="self-join" title="Self joins and other join shapes" eyebrow="Core">
        <p>
          A self join is an ordinary join where both inputs are the same table under different aliases. It&apos;s how you compare a row to a related
          row of the same entity type: employees to managers, a session to the previous session, a product to products in the same category.
        </p>
        <SelfJoin />
        <SubHeading>Non-equi joins</SubHeading>
        <p>
          The ON condition can be any boolean expression, not just key equality. Range joins attach events to the period that contains them:
        </p>
        <CodeBlock
          lang="sql"
          title="Attach each order to the campaign running at the time"
          code={`SELECT o.order_id, c.campaign_name
FROM orders o
LEFT JOIN campaigns c
  ON o.created_at >= c.starts_at
 AND o.created_at <  c.ends_at;     -- half-open range: no double counting at the boundary`}
        />
        <Callout kind="pitfall">
          <p>
            <code>NATURAL JOIN</code> and <code>USING</code> join on columns by <em>name</em>. If someone later adds an <code>updated_at</code> column to
            both tables, a NATURAL JOIN silently starts requiring equal timestamps. Spell out <code>ON</code> conditions in production queries.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Join = pairs + policy", body: "ON picks matching pairs; the join type decides whether unmatched rows survive with NULL padding." },
            { title: "Row count", body: "Per key: left rows × right rows. LEFT JOIN returns at least |left| rows, more if the right key repeats." },
            { title: "Fan-out", body: "Never SUM after joining two many-per-key tables. Aggregate each side to the join grain first." },
            { title: "ON vs WHERE", body: "On outer joins, filters on the optional table go in ON. In WHERE they turn the LEFT JOIN into an INNER JOIN." },
            { title: "NULL keys", body: "NULL never equals anything, so NULL-keyed rows never match; they only appear via outer-join padding." },
            { title: "Semi / anti", body: "Use EXISTS / NOT EXISTS (or LEFT JOIN … WHERE pk IS NULL). They don't duplicate rows and are NULL-safe." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between INNER JOIN and LEFT JOIN? When would you choose each?",
            a: (
              <p>
                INNER JOIN returns only pairs that satisfy ON. LEFT JOIN returns every row of the left table, matched where possible and padded with NULLs
                otherwise. Use INNER when the relationship is required for the question (&quot;revenue by product category&quot;); use LEFT when the left
                table defines the population and missing matches are meaningful (&quot;all users and their order count, including zero&quot;).
              </p>
            ),
          },
          {
            level: "Easy",
            q: "Find customers who have never placed an order.",
            a: (
              <CodeBlock
                lang="sql"
                code={`SELECT c.customer_id, c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;
-- or: WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)`}
              />
            ),
          },
          {
            level: "Medium",
            q: "Table A has 1,000 rows, table B has 500. What are the minimum and maximum row counts of A INNER JOIN B, A LEFT JOIN B and A FULL JOIN B?",
            a: (
              <p>
                INNER: 0 (no matches) to 500,000 (every pair matches, e.g. all keys equal). LEFT: 1,000 (each A row matches at most one B row) to
                500,000. FULL: 1,000 (every B row matches a different A row) to 500,000; with no matches at all it is 1,500. The point: key uniqueness,
                not table size, bounds a join.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Your LEFT JOIN from users to orders with WHERE orders.created_at >= '2024-01-01' drops users with no orders. Why, and how do you fix it?",
            a: (
              <>
                <p>
                  WHERE runs after the join. For users without orders, <code>created_at</code> is NULL on the padded row, the comparison is UNKNOWN, and
                  the row is filtered: the LEFT JOIN became an INNER JOIN. Move the condition into ON:
                </p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT u.user_id, COUNT(o.order_id) AS orders_2024
FROM users u
LEFT JOIN orders o
  ON o.user_id = u.user_id
 AND o.created_at >= '2024-01-01'
GROUP BY u.user_id;`}
                />
              </>
            ),
          },
          {
            level: "Medium",
            q: "Total revenue doubled after you joined orders to a shipments table. What happened and what's the fix?",
            a: (
              <p>
                Fan-out: some orders have more than one shipment (split deliveries), so each such order row was repeated once per shipment and its
                amount summed repeatedly. Fix by aggregating shipments to one row per order before joining (or use EXISTS if you only need to filter), and
                sanity-check grain with <code>COUNT(*)</code> vs <code>COUNT(DISTINCT order_id)</code> after the join.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Find employees who earn more than their manager, and employees who earn more than everyone in their manager's other reports.",
            a: (
              <>
                <p>The first is a self join; the second compares each employee to their siblings, another self join on the shared manager.</p>
                <CodeBlock
                  lang="sql"
                  code={`-- 1. Earns more than their manager
SELECT e.name
FROM employees e
JOIN employees m ON m.id = e.manager_id
WHERE e.salary > m.salary;

-- 2. Top earner among siblings (strictly more than every other report)
SELECT e.name
FROM employees e
WHERE e.manager_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM employees s
      WHERE s.manager_id = e.manager_id
        AND s.id <> e.id
        AND s.salary >= e.salary
  );`}
                />
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why can't a FULL OUTER JOIN on a nullable key match two rows that both have NULL keys? How would you match them if you wanted to?",
            a: (
              <p>
                The ON condition <code>a.k = b.k</code> evaluates to UNKNOWN when either side is NULL, and only TRUE pairs match, so both rows appear
                separately with padding. To treat NULLs as equal, use a null-safe comparison: <code>ON a.k IS NOT DISTINCT FROM b.k</code> (PostgreSQL)
                or <code>a.k &lt;=&gt; b.k</code> (MySQL). Be aware that such conditions can prevent the planner from using a plain hash or merge join on
                some engines.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
