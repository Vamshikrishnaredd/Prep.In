import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { FanOutCounter, JoinExplorer, OnVsWhere, SelfJoin } from "./widgets/joins";

/** Three customers, four orders, one line for each pair with the same name. */
function TwoListsPicture() {
  const orders = [
    [22, "Asha ₹40"],
    [56, "Asha ₹30"],
    [96, "Ben ₹20"],
    [136, "(blank) ₹15"],
  ] as const;
  return (
    <svg
      viewBox="0 0 250 166"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A list of customers and a list of orders. Asha has lines to two orders, Ben to one, Chitra to none, and the order with no name has no line."
    >
      <text x={47} y={12} fontSize={11} textAnchor="middle" fill="#52525b">
        customers
      </text>
      <text x={204} y={12} fontSize={11} textAnchor="middle" fill="#52525b">
        orders
      </text>
      <line x1={82} y1={43} x2={164} y2={34} stroke="#4f46e5" strokeWidth={2} />
      <line x1={82} y1={43} x2={164} y2={68} stroke="#4f46e5" strokeWidth={2} />
      <line x1={82} y1={91} x2={164} y2={108} stroke="#4f46e5" strokeWidth={2} />
      {["Asha", "Ben", "Chitra"].map((name, i) => (
        <g key={name}>
          <rect x={12} y={31 + i * 48} width={70} height={24} rx={5} fill={i === 2 ? "#fef3c7" : "#eef2ff"} stroke="#a1a1aa" />
          <text x={47} y={47 + i * 48} fontSize={11} textAnchor="middle" fill="#18181b">
            {name}
          </text>
        </g>
      ))}
      {orders.map(([y, label]) => (
        <g key={label}>
          <rect x={164} y={y} width={80} height={24} rx={5} fill={y === 136 ? "#fef3c7" : "#eef2ff"} stroke="#a1a1aa" />
          <text x={204} y={y + 16} fontSize={11} textAnchor="middle" fill="#18181b">
            {label}
          </text>
        </g>
      ))}
      <text x={90} y={143} fontSize={10} fill="#b45309">
        no line
      </text>
    </svg>
  );
}

export default function Joins() {
  return (
    <>
      <Lead>
        <p>
          A shop keeps one list of customers and another list of orders. The owner asks: “Who bought what, and how much did each person spend?” No
          single list can answer that. You have to put the two side by side.
        </p>
        <p>
          That step is called a join. It can quietly lose a customer or count the same money twice. Here you learn to say how many lines will come
          out before you run it.
        </p>
      </Lead>

      <BigIdea
        hook="Draw a line between two rows when they match. Each line becomes one row of the answer."
        because="One customer with two orders has two lines, so their name appears twice. A row with no line appears only if you ask to keep it."
      >
        <TwoListsPicture />
      </BigIdea>

      <Section id="by-hand" title="Two lists on paper" eyebrow="Start here">
        <p>Here are three customers and four orders. Order 4 has no name written on it.</p>
        <CompareTable head={["Customer", "City"]} rows={[["Asha", "Pune"], ["Ben", "Delhi"], ["Chitra", "Kochi"]]} />
        <CompareTable head={["Order", "Name on it", "Amount"]} rows={[["1", "Asha", "₹40"], ["2", "Asha", "₹30"], ["3", "Ben", "₹20"], ["4", "(blank)", "₹15"]]} />
        <p>Match the lists by name. You can decide what happens to a line with no partner in three ways.</p>
        <CompareTable
          head={["Rule", "Lines you write", "Count"]}
          rows={[
            ["Only pairs", "Asha ₹40, Asha ₹30, Ben ₹20", "3"],
            ["Keep every customer", "The 3 pairs, and Chitra with a blank amount", "4"],
            ["Keep every order", "The 3 pairs, and order 4 with a blank customer", "4"],
          ]}
        />
        <p>Asha appears twice because she ordered twice.</p>

        <p>
          Now the same thing as a query, which is a question you type to the database. In <code>customers c</code>, the <code>c</code> is a short
          nickname, and <code>c.name</code> means the name column of that table. <code>ON</code> states when two rows match. This query keeps only pairs.
        </p>
        <CodeBlock
          lang="sql"
          title="Only pairs"
          code={`SELECT c.name, o.order_id, o.amount
FROM customers c
JOIN orders o ON o.customer = c.name
ORDER BY o.order_id;`}
          output={`name  order_id  amount
Asha  1         40
Asha  2         30
Ben   3         20`}
        />
        <p>
          <strong>In words:</strong> Asha meets orders 1 and 2, and Ben meets order 3. Chitra and order 4 have no partner, so they are left out.
        </p>
        <p>
          <code>LEFT JOIN</code> keeps every row of the table written before it, here <code>customers</code>.
        </p>
        <CodeBlock
          lang="sql"
          title="Keep every customer"
          code={`SELECT c.name, o.order_id, o.amount
FROM customers c
LEFT JOIN orders o ON o.customer = c.name
ORDER BY c.name, o.order_id;`}
          output={`name    order_id  amount
Asha    1         40
Asha    2         30
Ben     3         20
Chitra  NULL      NULL`}
        />
        <p>
          <strong>In words:</strong> the same three pairs, plus Chitra. She has no order, so her order cells say <code>NULL</code>, which means blank.
        </p>
        <p>To keep every order instead, write the orders table first.</p>
        <CodeBlock
          lang="sql"
          title="Keep every order"
          code={`SELECT c.name, o.order_id, o.amount
FROM orders o
LEFT JOIN customers c ON o.customer = c.name
ORDER BY o.order_id;`}
          output={`name  order_id  amount
Asha  1         40
Asha  2         30
Ben   3         20
NULL  4         15`}
        />
        <p>
          <strong>In words:</strong> order 4 stays, with a blank customer name.
        </p>

        <SubHeading>A third list, and a trap</SubHeading>
        <p>The shop also has a list of phone numbers. Asha has two.</p>
        <CompareTable head={["Name", "Phone"]} rows={[["Asha", "111"], ["Asha", "222"], ["Ben", "333"]]} />
        <QuickCheck
          kind="predict"
          question="Asha spent ₹40 + ₹30 = ₹70. You match customers to orders and also to phones, then add up the money. What total does Asha get?"
          options={["₹70", "₹110", "₹140", "₹280"]}
          answer={2}
          explanation="₹140. Each of her 2 orders is paired with each of her 2 phones, which gives 4 lines: 40, 40, 30, 30. The query below shows it."
        />
        <p>
          This query adds up money per name. <code>SUM</code> adds, and <code>GROUP BY c.name</code> makes one pile of lines for each name.
        </p>
        <CodeBlock
          lang="sql"
          title="Wrong: the money is counted twice"
          code={`SELECT c.name, SUM(o.amount) AS total
FROM customers c
JOIN orders o ON o.customer = c.name
JOIN phones p ON p.customer = c.name
GROUP BY c.name
ORDER BY c.name;`}
          output={`name  total
Asha  140
Ben   20`}
        />
        <p>
          <strong>In words:</strong> Asha’s true total is ₹70, but her money was copied once for each phone. Ben has one phone, so ₹20 is right. (
          <code>AS total</code> names the result column.)
        </p>
        <p>
          The fix is to add up the orders first, then join. <code>WITH</code> gives a name to a small query so you can use it like a table. The comma
          starts a second one.
        </p>
        <CodeBlock
          lang="sql"
          title="Right: add up first, then join"
          code={`WITH order_totals AS (
  SELECT customer, SUM(amount) AS total
  FROM orders GROUP BY customer
), phone_counts AS (
  SELECT customer, COUNT(*) AS phones
  FROM phones GROUP BY customer
)
SELECT t.customer, t.total, p.phones
FROM order_totals t
JOIN phone_counts p ON p.customer = t.customer
ORDER BY t.customer;`}
          output={`customer  total  phones
Asha      70     2
Ben       20     1`}
        />
        <p>
          <strong>In words:</strong> each small list now has one row per name. Asha meets Asha once, so ₹70 stays ₹70. <code>COUNT(*)</code> counts
          the rows in a pile.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["The name that links the two lists", "key (join key)"],
            ["Keeping only pairs", "inner join"],
            ["Keeping the whole left list", "left join"],
            ["A blank cell", "NULL"],
            ["Lines multiplying, as with Asha’s money", "fan-out"],
          ]}
        />
      </Section>

      <Section id="join-types" title="Matching rows on a key" eyebrow="Basics">
        <p>
          Picture trying every left row against every right row. You keep the pairs where the <code>ON</code> test is TRUE. The join <em>type</em>{" "}
          only decides what happens to rows with no partner.
        </p>
        <p>
          The “left” table is the one written before the word <code>JOIN</code>, and the “right” table comes after it. A <strong>CROSS</strong> join has
          no <code>ON</code> test at all. The word OUTER is optional.
        </p>
        <CompareTable
          head={["Join", "Keeps", "Rows with no partner", "Paper lists"]}
          rows={[
            ["INNER (or just JOIN)", "Matching pairs only", "Dropped from both sides", "3 rows"],
            ["LEFT (OUTER)", "Every left row", "Kept, with NULL on the right", "4 rows"],
            ["RIGHT (OUTER)", "Every right row", "Kept, with NULL on the left", "4 rows"],
            ["FULL (OUTER)", "Every row of both", "Kept, with NULL on the missing side", "5 rows"],
            ["CROSS", "Every pair (no ON)", "No such thing", "3 × 4 = 12"],
          ]}
        />
        <p>
          The figure uses its own tables, <code>users</code> and <code>orders</code>, not the paper lists. Pick a join type and press Play. Watch
          which rows come out with a NULL.
        </p>
        <JoinExplorer />
        <Callout kind="note" title="Going deeper: circle pictures (Venn diagrams)">
          <p>
            The small circles in the figure show <em>which rows with no partner survive</em>. They hide the most important fact: how many rows come
            out. One user with two orders gives two rows. Circles describe sets, but joins build pairs.
          </p>
        </Callout>
        <QuickCheck
          question={
            <>
              In the figure, <code>users</code> has 4 rows and <code>orders</code> has 5. From these two counts, what can you say for sure about{" "}
              <code>users LEFT JOIN orders</code>?
            </>
          }
          options={["Exactly 4", "Exactly 5", "At least 4 (could be more)", "At most 4"]}
          answer={2}
          explanation={
            <>
              Every user appears at least once, and a user with 3 matching orders appears 3 times. So the count is at least 4. Here it is 5, because
              Ana has two orders. A LEFT JOIN keeps the left row count only when the right key never repeats.
            </>
          }
        />
      </Section>

      <Section id="fan-out" title="Repeated keys multiply rows" eyebrow="Core">
        <p>
          Asha’s 2 orders and 2 phones gave 4 lines. The rule for one key is <strong>(left rows with it) × (right rows with it)</strong>.
        </p>
        <p>
          If one side never repeats the key, nothing gets copied from the other side. Such a column is called <strong>unique</strong>. A{" "}
          <strong>primary key</strong> is the unique column that names each row. If both sides repeat the key, rows multiply. Adding up a copied column
          gives a wrong total, a very common mistake in reports.
        </p>
        <p>
          Now the figure’s own tables: each user has orders and sessions (visits to the site). Change the counts and compare “True revenue” with “SUM
          after join”.
        </p>
        <FanOutCounter />
        <Trap
          title="“I only added one more table, so the total cannot change”"
          wrong="Join orders and phones, then SUM(amount). Asha gets ₹140."
          right="Add up orders to one row per name first, then join. Asha gets ₹70."
          why="Each order row is copied once for every matching phone."
        />
        <QuickCheck
          question="A user has 3 orders and 4 support tickets (help requests). You join orders to tickets on user_id and add up the order amounts. By what factor is the total wrong?"
          options={["It is correct", "×3", "×4", "×12"]}
          answer={2}
          explanation="Each of the 3 orders is paired with each of the 4 tickets, so each amount appears 4 times. The total is 4 times too big, and there are 12 rows. Reduce each table to one row per user first, then join."
        />
        <p>
          Before you join, say what one row stands for in each table. This is the <strong>grain</strong>: “one row per order”, “one row per phone”.
          This query finds keys that repeat. <code>HAVING</code> keeps only the piles that pass its test.
        </p>
        <CodeBlock
          lang="sql"
          title="Which names repeat?"
          code={`SELECT customer, COUNT(*) AS copies
FROM phones
GROUP BY customer
HAVING COUNT(*) > 1;`}
          output={`customer  copies
Asha      2`}
        />
        <p>
          <strong>In words:</strong> only Asha has more than one phone row, so only Asha’s rows can be copied.
        </p>
      </Section>

      <Section id="on-vs-where" title="ON vs WHERE in outer joins" eyebrow="Core">
        <p>
          Back to the paper orders, now with their status and the day each was made.
        </p>
        <CompareTable
          head={["Order", "Name", "Amount", "Status", "Day"]}
          rows={[
            ["1", "Asha", "40", "paid", "3"],
            ["2", "Asha", "30", "refunded", "10"],
            ["3", "Ben", "20", "refunded", "12"],
            ["4", "(blank)", "15", "paid", "20"],
          ]}
        />
        <p>
          <code>ON</code> decides which rows match. <code>WHERE</code> is a second test that runs afterwards, on the joined rows. An{" "}
          <strong>outer join</strong> is LEFT, RIGHT or FULL: it keeps rows with no partner and fills the gaps with NULL.
        </p>
        <p>
          A test on a blank cell, such as <code>NULL = &apos;paid&apos;</code>, answers <strong>UNKNOWN</strong>: we do not know.{" "}
          <code>WHERE</code> keeps only TRUE, so it throws those rows away. For an inner join, moving a test between ON and WHERE gives the same result.
        </p>
        <Trap
          title="“I used LEFT JOIN, so every customer is still there”"
          wrong="LEFT JOIN, then WHERE o.status = 'paid'. Result: 1 row, Asha. Ben and Chitra are gone."
          right="Put o.status = 'paid' inside ON. Result: 3 rows: Asha with order 1, Ben and Chitra with NULL."
          why="Chitra’s status is NULL, so the WHERE test is not TRUE. The LEFT JOIN acts like an inner join."
        />
        <p>
          The figure uses its own <code>users</code> and <code>orders</code>. Switch between “filter in ON” and “filter in WHERE” and watch which users
          survive.
        </p>
        <OnVsWhere />

        <SubHeading>Anti-joins and semi-joins</SubHeading>
        <p>
          “Customers with at least one paid order, each listed once” is a <strong>semi-join</strong>. “Customers with none” is an{" "}
          <strong>anti-join</strong>. <code>EXISTS (…)</code> asks “does the inner query find any row?”. It never copies a customer, so it usually
          beats a plain JOIN here. These two queries use the paper tables.
        </p>
        <CodeBlock
          lang="sql"
          title="Semi-join: at least one paid order"
          code={`SELECT c.*
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o
              WHERE o.customer = c.name AND o.status = 'paid')
ORDER BY c.name;`}
          output={`name  city  customer_id
Asha  Pune  1`}
        />
        <p>
          <strong>In words:</strong> only Asha has a paid order with a name on it. <code>c.*</code> means every column of <code>c</code>, and{" "}
          <code>SELECT 1</code> is a stand-in, because only the existence of a row matters.
        </p>
        <CodeBlock
          lang="sql"
          title="Anti-join: no paid order"
          code={`SELECT c.*
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o
                  WHERE o.customer = c.name AND o.status = 'paid')
ORDER BY c.name;`}
          output={`name    city   customer_id
Ben     Delhi  2
Chitra  Kochi  3`}
        />
        <p>
          <strong>In words:</strong> <code>NOT</code> flips the answer. Ben has only a refund and Chitra has no order, so both are listed.
        </p>
      </Section>

      <Section id="self-join" title="Self joins and other join shapes" eyebrow="Core">
        <p>
          Sometimes both lists are the same list. A staff table has each person’s manager, and the manager is also a row in that table. A{" "}
          <strong>self join</strong> joins a table to itself under two nicknames, called <strong>aliases</strong>. It compares a row with a related row:
          a visit with the previous visit, or a product with others in its category.
        </p>
        <p>The figure has a staff table. Switch the question and watch which arrows light up.</p>
        <SelfJoin />
        <SubHeading>Non-equi joins</SubHeading>
        <p>
          The <code>ON</code> test does not have to use <code>=</code>. It can be any yes/no test. Here each order is matched to the sale campaign
          running on its day.
        </p>
        <CompareTable head={["Campaign", "Starts", "Ends"]} rows={[["Diwali", "1", "10"], ["Winter", "10", "18"]]} />
        <p>This query attaches a campaign name to every paper order.</p>
        <CodeBlock
          lang="sql"
          title="Attach each order to the campaign running at the time"
          code={`SELECT o.order_id, o.created_at, c.campaign_name
FROM orders o
LEFT JOIN campaigns c
  ON o.created_at >= c.starts_at
 AND o.created_at <  c.ends_at
ORDER BY o.order_id;`}
          output={`order_id  created_at  campaign_name
1         3           Diwali
2         10          Winter
3         12          Winter
4         20          NULL`}
        />
        <p>
          <strong>In words:</strong> day 10 counts for Winter only, because Diwali needs a day below 10. Day 20 fits no campaign. Including the start
          and leaving out the end is called a <strong>half-open range</strong>. It stops double counting at the boundary.
        </p>
        <Callout kind="pitfall">
          <p>
            <code>USING (col)</code> joins on a column with the same name in both tables. <code>NATURAL JOIN</code> joins on every shared column name,
            without you listing them. If someone later adds <code>updated_at</code> to both tables, a NATURAL JOIN silently requires equal times too.
            In real projects, write out <code>ON</code>.
          </p>
        </Callout>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What does the join type decide?", back: "What happens to rows with no partner. ON decides which rows match." },
            { front: "How many rows does one key give?", back: "(left rows with that key) × (right rows with that key). Outer joins also keep some rows that have no partner." },
            { front: "Asha has 2 orders (₹70) and 2 phones. Join all, then SUM. Result?", back: "₹140. Each order is copied once per phone." },
            { front: "How do you fix a doubled total after a join?", back: "Add up each table to one row per key first, then join." },
            { front: "Does a LEFT JOIN always return the left table's row count?", back: "No. It returns at least that many, and more when a key repeats on the right." },
            { front: "Why can WHERE undo a LEFT JOIN?", back: "A test on a NULL right column is UNKNOWN, and WHERE keeps only TRUE. Put the test in ON." },
            { front: "Why does a row with a NULL key never match on = ?", back: "NULL = anything, even NULL = NULL, is UNKNOWN, and only TRUE pairs match." },
            { front: "Customers with no order: two ways to write it?", back: "NOT EXISTS (…), or LEFT JOIN orders and keep rows where the order's primary key IS NULL." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/query-execution-order", title: "Query execution order", why: "Why ON acts before WHERE." },
            { href: "/sql/filtering-and-nulls", title: "Filtering and NULLs", why: "How TRUE, FALSE and UNKNOWN work." },
            { href: "/sql/group-by-having", title: "GROUP BY and HAVING", why: "How to shrink a table to one row per key before joining." },
            { href: "/sql/subqueries-ctes", title: "Subqueries and CTEs", why: "More on EXISTS and WITH." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Join = pairs + a rule", body: "ON picks matching pairs. The join type decides whether rows with no partner stay, padded with NULL." },
            { title: "Row count", body: "Per key: left rows × right rows. LEFT JOIN returns at least the left row count, more if the right key repeats." },
            { title: "Fan-out", body: "Do not SUM after joining two tables that both repeat the key. Add up each side to one row per key first." },
            { title: "ON vs WHERE", body: "On a LEFT JOIN, put tests on the right table in ON. In WHERE they usually turn it into an inner join." },
            { title: "NULL keys", body: "NULL never equals anything, so with = they never match. They appear only if an outer join keeps them." },
            { title: "Semi / anti", body: "Use EXISTS / NOT EXISTS. For anti you can also use LEFT JOIN … WHERE primary key IS NULL." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between INNER JOIN and LEFT JOIN? When would you choose each?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> INNER keeps only pairs, and LEFT also keeps every left row.
                </p>
                <p>
                  Left rows with no match get NULL on the right. Use INNER when the question needs both sides, as in “revenue by product category”. Use
                  LEFT when the left table says who must be listed, as in “all users and their order count, including zero”.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "Find customers who have never placed an order.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> keep every customer, then keep only those who found no order.
                </p>
                <p>This query uses an ID number as the key. It tests the order’s primary key, which is blank only when nothing matched.</p>
                <CodeBlock
                  lang="sql"
                  code={`SELECT c.customer_id, c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;
-- or: WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)`}
                />
                <p>
                  <strong>In words:</strong> on the paper lists, only Chitra has no order. (<code>--</code> starts a comment the database ignores.)
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Table A has 1,000 rows, table B has 500. What are the minimum and maximum row counts of A INNER JOIN B, A LEFT JOIN B and A FULL JOIN B?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it depends on how often keys repeat, not only on table size.
                </p>
                <p>
                  INNER: 0 (no matches) to 500,000 (every pair matches, for example all keys equal). LEFT: 1,000 (each A row matches at most one B row)
                  to 500,000. FULL: 1,000 (every B row matches a different A row) to 500,000. With no matches at all, FULL gives 1,500.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Your LEFT JOIN from users to orders with WHERE orders.created_at >= '2024-01-01' drops users with no orders. Why, and how do you fix it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> WHERE throws away the blank rows, so move the test into ON.
                </p>
                <p>
                  WHERE runs after the join. For a user without orders, <code>created_at</code> is NULL, so the test is UNKNOWN and the row goes. This
                  query counts each user’s orders since 2024:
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
                <p>
                  <strong>In words:</strong> <code>COUNT(o.order_id)</code> skips blanks, so a user with no matching order gets 0.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Total revenue doubled after you joined orders to a shipments table. What happened and what's the fix?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> fan-out copied order rows, one copy per shipment.
                </p>
                <p>
                  Some orders had more than one shipment (split deliveries), so their amounts were added again and again. Reduce shipments to one row
                  per order before joining, or use EXISTS if you only need to filter. Check by comparing <code>COUNT(*)</code> with{" "}
                  <code>COUNT(DISTINCT order_id)</code> (different orders) after the join.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Find employees who earn more than their manager, and employees who earn more than everyone in their manager's other reports.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> join the staff table to itself, once per comparison.
                </p>
                <p>The first query compares each person with the manager. The second compares them with the others under the same manager.</p>
                <CodeBlock
                  lang="sql"
                  code={`-- 1. Earns more than their manager
SELECT e.name
FROM employees e
JOIN employees m ON m.id = e.manager_id
WHERE e.salary > m.salary;

-- 2. Earns more than every other report of the same manager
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
                <p>
                  <strong>In words:</strong> in the figure’s staff table, query 1 finds Ivy (185 against 180) and Zoe (195 against 190). Query 2 finds Lena, Ivy
                  and Zoe: no one else under their manager earns as much or more. <code>&lt;&gt;</code> means “not equal”.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Why can't a FULL OUTER JOIN on a nullable key match two rows that both have NULL keys? How would you match them if you wanted to?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> NULL = NULL is UNKNOWN, not TRUE, so each row comes out on its own.
                </p>
                <p>
                  To treat two blanks as equal in an inner or left join, write <code>a.k IS NOT DISTINCT FROM b.k</code> (PostgreSQL) or{" "}
                  <code>a.k &lt;=&gt; b.k</code> (MySQL, which has no FULL JOIN).
                </p>
                <p>
                  PostgreSQL rejects <code>IS NOT DISTINCT FROM</code> in a FULL JOIN. One way around it is{" "}
                  <code>COALESCE(a.k, -1) = COALESCE(b.k, -1)</code>, if −1 is never a real key. <code>COALESCE</code> returns the first value that is
                  not blank.
                </p>
                <Callout kind="note" title="Going deeper: why it is rejected">
                  <p>
                    PostgreSQL runs a FULL JOIN only with conditions it can hash or merge (two fast ways to pair rows).{" "}
                    <code>IS NOT DISTINCT FROM</code> supports neither, so it can also slow down other joins.
                  </p>
                </Callout>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
