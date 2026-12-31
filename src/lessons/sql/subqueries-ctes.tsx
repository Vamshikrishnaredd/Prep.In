import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { CorrelatedStepper, CtePipeline, InExistsJoin, RecursiveOrg } from "./widgets/subqueries-ctes";

/** A small question (the average) sitting inside a bigger one, with the answer under it. */
function QuestionInQuestionPicture() {
  return (
    <svg
      viewBox="0 0 240 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A small box saying average equals 50 sits inside a bigger box asking who scored more. An arrow leads to the answer: Chitra."
    >
      <rect x={8} y={8} width={224} height={96} rx={10} fill="#eef2ff" stroke="#4f46e5" strokeWidth={1.5} />
      <text x={120} y={28} fontSize={12} textAnchor="middle" fill="#3730a3">
        Who scored more than…?
      </text>
      <rect x={50} y={40} width={140} height={52} rx={8} fill="#fff7ed" stroke="#ea580c" strokeWidth={1.5} />
      <text x={120} y={59} fontSize={10} textAnchor="middle" fill="#9a3412">
        inner question first
      </text>
      <text x={120} y={80} fontSize={14} textAnchor="middle" fill="#9a3412">
        average = 50
      </text>
      <line x1={120} y1={104} x2={120} y2={120} stroke="#4f46e5" strokeWidth={2} />
      <path d="M 114 116 L 120 124 L 126 116" fill="none" stroke="#4f46e5" strokeWidth={2} />
      <text x={120} y={141} fontSize={12} textAnchor="middle" fill="#18181b">
        Answer: Chitra (80)
      </text>
    </svg>
  );
}

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          Four friends play cricket in two teams. You want to know who scored more than the average. You cannot answer in one step. First you must work
          out the average, and only then can you compare.
        </p>
        <p>
          SQL lets you do the same. You can put one question inside another. You can also give the first step a name and use it afterwards.
        </p>
      </Lead>

      <BigIdea
        hook="Answer the small question first, then use its answer in the big question."
        because="A query can sit inside another query, in parentheses ( ). You can also write it first, under a name, and then read from that name."
      >
        <QuestionInQuestionPicture />
      </BigIdea>

      <Section id="by-hand" title="Who scored more than the average?" eyebrow="Start here">
        <p>
          Here is the <strong>table</strong> (a sheet with columns). Its name is <code>scores</code>. Each <strong>row</strong> (line) is one player.
        </p>
        <CompareTable
          head={["name", "team", "runs"]}
          rows={[
            ["Asha", "Red", "40"],
            ["Ben", "Red", "30"],
            ["Chitra", "Blue", "80"],
            ["Dev", "Blue", "50"],
          ]}
        />
        <StepsList
          items={[
            { title: "Step 1: find the average", body: "(40 + 30 + 80 + 50) ÷ 4 = 50." },
            { title: "Step 2: who is above 50?", body: "Only Chitra, with 80. Dev has exactly 50, which is not more than 50." },
          ]}
        />
        <p>
          A <strong>query</strong> is a question you send to the tables. This one has a second query inside its parentheses. <code>SELECT</code> picks
          columns, <code>FROM</code> names the table, and <code>WHERE</code> keeps the rows that pass a test. <code>AVG</code> means average. This query
          asks for the players above the average:
        </p>
        <CodeBlock
          lang="sql"
          title="Above the average of everyone"
          code={`SELECT name, runs
FROM scores
WHERE runs > (SELECT AVG(runs) FROM scores);`}
          output={`name    runs
Chitra  80`}
        />
        <p>
          <strong>In words:</strong> the part in parentheses gives 50. The rest then reads “keep the players with runs above 50”.
        </p>

        <p>Now change the question. Compare each player with the average of their own team.</p>
        <QuickCheck
          kind="predict"
          question="Red is Asha (40) and Ben (30). Blue is Chitra (80) and Dev (50). Who scored more than their own team's average?"
          options={["Chitra and Dev, the two highest scores", "Asha and Chitra", "Only Chitra"]}
          answer={1}
          explanation="Red's average is 35 and Blue's is 65. Asha's 40 beats 35. Dev's 50 does not beat 65, although 50 is more than 40."
        />
        <CompareTable
          head={["name", "runs", "team avg", "above?"]}
          rows={[
            ["Asha", "40", "35", "yes"],
            ["Ben", "30", "35", "no"],
            ["Chitra", "80", "65", "yes"],
            ["Dev", "50", "65", "no"],
          ]}
        />
        <p>
          Here the inner answer changes with the player you are looking at. In the next query, <code>AS s</code> gives the table a short nickname.{" "}
          <code>s.team</code> means “the team of the player in row s”. The inner query reads the same table under another nickname, <code>t</code>.{" "}
          <code>ORDER BY</code> sorts the answer.
        </p>
        <CodeBlock
          lang="sql"
          title="Above the average of their own team"
          code={`SELECT s.name, s.runs
FROM scores AS s
WHERE s.runs > (SELECT AVG(t.runs)
                FROM scores AS t
                WHERE t.team = s.team)
ORDER BY s.name;`}
          output={`name    runs
Asha    40
Chitra  80`}
        />
        <p>
          <strong>In words:</strong> for Asha, the inner query averages the Red rows and gets 35. Is 40 above 35? Yes. For Dev it averages the Blue
          rows and gets 65. Is 50 above 65? No.
        </p>

        <p>
          You can also write the team averages first (Red 35, Blue 65), as a small named table. <code>WITH team_avg AS ( … )</code> means “call this
          result team_avg”. <code>GROUP BY team</code> makes one pile of rows per team. <code>JOIN … ON</code> puts each player next to the row for
          their team.
        </p>
        <CodeBlock
          lang="sql"
          title="The same answer with a named step"
          code={`WITH team_avg AS (
  SELECT team, AVG(runs) AS avg_runs
  FROM scores
  GROUP BY team
)
SELECT s.name, s.runs
FROM scores AS s
JOIN team_avg AS a ON a.team = s.team
WHERE s.runs > a.avg_runs
ORDER BY s.name;`}
          output={`name    runs
Asha    40
Chitra  80`}
        />
        <p>
          <strong>In words:</strong> Asha sits next to 35 and passes, and Ben fails. Chitra sits next to 65 and passes, and Dev fails.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A query inside a query", "subquery"],
            ["An inner query that gives one single value, like 50", "scalar subquery"],
            ["An inner query that looks at the outer row, like s.team", "correlated subquery"],
            ["A named step written with WITH", "CTE (common table expression)"],
          ]}
        />
        <p>
          The <strong>outer</strong> query is the big one. The <strong>inner</strong> query is in parentheses.
        </p>
      </Section>

      <Section id="where" title="Where a subquery can appear" eyebrow="Basics">
        <p>
          The rest of the lesson uses a company table called <code>employees</code>. <code>dept</code> is the department. <code>mgr</code> is the{" "}
          <code>id</code> of the person&apos;s boss. <code>NULL</code> means blank: we do not know, or there is none.
        </p>
        <CompareTable
          head={["id", "name", "dept", "salary", "mgr"]}
          rows={[
            ["1", "Ava", "Exec", "200", "NULL"],
            ["2", "Ben", "Eng", "150", "1"],
            ["3", "Cleo", "Eng", "120", "2"],
            ["4", "Dev", "Eng", "110", "2"],
            ["5", "Eli", "Sales", "100", "1"],
            ["6", "Fay", "Sales", "80", "5"],
            ["7", "Gus", "Sales", "70", "5"],
            ["8", "Hana", "Ops", "90", "1"],
            ["9", "Ivan", "Ops", "60", "8"],
            ["10", "Jo", "Eng", "95", "3"],
          ]}
        />
        <p>
          A subquery is any <code>SELECT</code> inside parentheses. What it may give back depends on where you put it. Some examples use <code>customers</code> and <code>orders</code>.
        </p>
        <CompareTable
          head={["Where it sits", "What it must give back", "Example"]}
          rows={[
            ["In the SELECT list, or next to =, > or < (a scalar subquery)", "one column, at most one row", <code key="a">salary &gt; (SELECT AVG(salary) FROM employees)</code>],
            ["After IN or NOT IN (“is it in this list?”)", "one column, any number of rows", <code key="b">id IN (SELECT customer_id FROM orders)</code>],
            ["After EXISTS or NOT EXISTS (“is there any row?”)", "anything: only whether a row is there counts", <code key="c">EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)</code>],
            ["In FROM (a derived table: a result used as a table)", "a table, and you give it a name", <code key="d">FROM (SELECT dept, AVG(salary) a FROM employees GROUP BY dept) d</code>],
          ]}
        />
        <p>
          Here <code>o</code>, <code>c</code>, <code>a</code> and <code>d</code> are nicknames. <code>SELECT 1</code> means “any value will do”, because EXISTS never reads it.
        </p>
        <Callout kind="pitfall" title="Scalar means one row">
          If a scalar subquery gives back two rows, PostgreSQL and most other databases stop with an error. If it gives back no rows, you get NULL and
          no warning.
        </Callout>
        <Callout kind="note" title="Going deeper: two exceptions">
          SQLite takes the first row and shows no error. PostgreSQL 16 and later lets a derived table go without a name.
        </Callout>
      </Section>

      <Section id="correlated" title="Scalar vs correlated subqueries" eyebrow="Core">
        <p>
          An <strong>uncorrelated</strong> subquery never mentions the outer query, like the average of everyone. It can be worked out once. A{" "}
          <strong>correlated</strong> one uses a value from the outer row (<code>e.dept</code> below). So you can think of it as asked again for each
          row.
        </p>
        <p>Press play in both versions. Watch the counter of inner runs.</p>
        <CorrelatedStepper />
        <QuickCheck
          question="Ava is the only person in dept 'Exec' and earns 200. Does salary > (SELECT AVG(salary) … WHERE dept = e.dept) keep her?"
          options={["Yes, she earns the most", "No: her department average is 200, and 200 > 200 is false", "She is kept, with a NULL average"]}
          answer={1}
          explanation="The inner query averages only her own department, which holds only her. So the average is her own salary. Nobody is more than their own value, so with > a group of one never gets in."
        />
        <Callout kind="note" title="Going deeper: what the database really does">
          The optimizer (the part that plans the work) can often rewrite a correlated subquery. It works out all the averages once and joins them on.
          This is called <strong>decorrelation</strong>. You cannot count on it, so check the query plan (the route the database chose).
        </Callout>
      </Section>

      <Section id="in-exists" title="IN, EXISTS, JOIN and the NOT IN trap" eyebrow="Core">
        <p>
          Here are three ways to ask “which customers have orders?”. <code>IN</code> checks whether the customer&apos;s id is in a list.{" "}
          <code>EXISTS</code> checks whether at least one order row is there. <code>JOIN</code> puts each customer next to each of their orders.
        </p>
        <p>
          On neat data they find the same customers. But JOIN repeats a customer who has two orders, and <code>NOT IN</code> breaks on a NULL. In the
          figure, pick “no orders” and IN. Then add the guest order, whose customer_id is NULL.
        </p>
        <InExistsJoin />
        <p>
          Why does the answer become empty? <code>&lt;&gt;</code> means “is not equal to”. So <code>x NOT IN (1, 2, NULL)</code> means:
        </p>
        <p>
          <code>x &lt;&gt; 1 AND x &lt;&gt; 2 AND x &lt;&gt; NULL</code>
        </p>
        <p>
          Is x different from a blank? Nobody knows, so the last test is <strong>UNKNOWN</strong>. With AND, the whole line can then never be TRUE.{" "}
          <code>WHERE</code> keeps only TRUE, so every row is dropped.
        </p>
        <Trap
          title="“NOT IN finds the customers with no order”"
          wrong={
            <>
              <code>WHERE id NOT IN (SELECT customer_id FROM orders)</code> with one NULL order gives 0 rows.
            </>
          }
          right={
            <>
              <code>NOT EXISTS</code> still gives Cirrus and Echo. You can also add <code>WHERE customer_id IS NOT NULL</code> inside the subquery.
            </>
          }
          why="NOT EXISTS only asks whether a matching row is there. A blank customer_id matches nobody, so that order is ignored."
        />
        <p>
          With JOIN, use <code>LEFT JOIN … WHERE o.id IS NULL</code>: it keeps only customers with no order. This <strong>anti-join</strong> is safe
          with NULLs too.
        </p>
        <QuickCheck
          question="orders.customer_id contains a NULL. Which query still correctly returns customers with no orders?"
          options={["WHERE id NOT IN (SELECT customer_id FROM orders)", "WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)", "Both behave the same"]}
          answer={1}
          explanation="NOT EXISTS asks whether a matching row is there. The NULL row matches no customer, so it changes nothing. NOT IN gets UNKNOWN for every customer without an order, so it returns no rows."
        />
      </Section>

      <Section id="ctes" title="CTEs: name each step" eyebrow="Core">
        <p>
          <code>WITH name AS (query)</code> makes a named result. Later parts of the same statement can read it like a table. For a second step, write a
          comma, then another <code>name AS (query)</code>. You do not repeat WITH.
        </p>
        <p>
          Nested subqueries read from the inside out, but a chain of CTEs reads from top to bottom. A result you use twice is written once.
        </p>
        <p>
          The figure has two CTEs, then a final query. In it, <code>COUNT(*)</code> counts rows, <code>MAX</code> takes the largest value and{" "}
          <code>DESC</code> means biggest first. Click each stage to light up its lines.
        </p>
        <CtePipeline />
        <SubHeading>Speed notes</SubHeading>
        <ul className="list-disc space-y-1 pl-6">
          <li>A CTE is not a saved copy (a cache) that is sure to be reused. It depends on the database.</li>
          <li>
            For “is there any?”, prefer EXISTS: it can stop at the first match. Use JOIN when you need columns from the other table.
          </li>
          <li>
            A CTE has no <strong>index</strong> (a sorted lookup list). To reuse a large result many times, a temporary table with an index may be
            faster.
          </li>
        </ul>
        <Callout kind="note" title="Going deeper: inline or materialize">
          To <strong>inline</strong> a CTE is to merge it into the main query. To <strong>materialize</strong> it is to work it out once and keep the
          rows. PostgreSQL 12 and later inlines a plain SELECT CTE that is used once. It usually materializes one used several times, unless you write{" "}
          <code>NOT MATERIALIZED</code>. Older versions always materialized. SQL Server usually expands a CTE like a view (a saved query) and works it
          out again each time.
        </Callout>
      </Section>

      <Section id="recursive" title="Recursive CTEs" eyebrow="Advanced">
        <p>
          Who works under Ben, at any depth? Find Ben, then the people whose boss is Ben, then their people. A CTE that reads from itself can do this.
          It is called a <strong>recursive</strong> CTE. It has an <strong>anchor</strong> (the starting rows). Then comes <code>UNION ALL</code> (stack the
          next rows underneath) and a <strong>recursive part</strong> that reads the CTE&apos;s own name.
        </p>
        <p>This query lists Ben (id 2) and everyone under Ben, with their level:</p>
        <CodeBlock
          lang="sql"
          title="Everyone under Ben"
          code={`WITH RECURSIVE org AS (
  SELECT id, name, 0 AS lvl          -- anchor
  FROM employees WHERE id = 2
  UNION ALL
  SELECT e.id, e.name, o.lvl + 1     -- recursive part
  FROM employees AS e
  JOIN org AS o ON e.mgr = o.id
)
SELECT name, lvl FROM org ORDER BY lvl, id;`}
          output={`name  lvl
Ben   0
Cleo  1
Dev   1
Jo    2`}
        />
        <p>
          <strong>In words:</strong> Ben is level 0. Cleo and Dev have mgr 2, so they are level 1. Jo&apos;s mgr is Cleo, so Jo is level 2. Nobody
          reports to Jo, so it stops. (<code>--</code> starts a comment, a note the database skips.)
        </p>
        <p>
          Each round sees only the rows added by the round before. It stops when a round adds nothing. It suits company charts and folders. Step through it below, then turn on the bad data.
        </p>
        <RecursiveOrg />
        <Callout kind="tip" title="Guard against loops">
          Bad data (A manages B, and B manages A) can make it run forever. That loop is called a <strong>cycle</strong>. Stop at a fixed depth (
          <code>WHERE o.lvl &lt; 10</code> in the recursive part), or remember who you have visited and skip them.
        </Callout>
        <Callout kind="note" title="Going deeper: differences between databases">
          You can keep the visited path in an array (a list inside one cell). Some databases have a <code>CYCLE</code> clause (PostgreSQL 14 and later). PostgreSQL and MySQL 8 require the word RECURSIVE. SQLite accepts it but does not require it. SQL Server leaves it out.
        </Callout>
      </Section>

      <Section id="patterns" title="Interview patterns" eyebrow="Interview">
        <p>
          A classic question: find the second-highest salary. In <code>employees</code> it is 150. Here are three ways. They differ in how they handle
          ties and missing values.
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>MAX below MAX:</strong> the largest salary that is less than the largest.
          </li>
          <li>
            <strong>Ranking:</strong> <code>DENSE_RANK()</code> gives each salary a place, and equal salaries share it. <code>OVER (ORDER BY salary DESC)</code>{" "}
            says to number from the biggest down.
          </li>
          <li>
            <strong>Skip one:</strong> <code>DISTINCT</code> drops repeats. <code>LIMIT 1 OFFSET 1</code> skips one row and takes the next.
          </li>
        </ul>
        <CodeBlock
          lang="sql"
          title="Second-highest salary"
          code={`-- 1. Nested scalar subquery: NULL if there is no second salary
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);

-- 2. Window function: change 2 to get the Nth
SELECT MAX(salary) AS second_highest
FROM (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
      FROM employees) t
WHERE rnk = 2;

-- 3. LIMIT/OFFSET: the outer SELECT turns "no row" into NULL
SELECT (SELECT DISTINCT salary FROM employees
        ORDER BY salary DESC LIMIT 1 OFFSET 1) AS second_highest;`}
          output={`second_highest
150

second_highest
150

second_highest
150`}
        />
        <p>
          <strong>In words:</strong> 1: the top is 200, and the largest salary below 200 is 150. 2: 200 gets place 1 and 150 gets place 2. 3: skip 200,
          take 150.
        </p>
        <p>The next query lists people who earn more than their department&apos;s average. It is the team question again, with a CTE.</p>
        <CodeBlock
          lang="sql"
          title="Above their department's average (CTE version)"
          code={`WITH dept_avg AS (
  SELECT dept, AVG(salary) AS avg_sal FROM employees GROUP BY dept
)
SELECT e.name, e.salary
FROM employees e
JOIN dept_avg d ON d.dept = e.dept
WHERE e.salary > d.avg_sal
ORDER BY e.id;`}
          output={`name  salary
Ben   150
Cleo  120
Eli   100
Hana  90`}
        />
        <p>
          <strong>In words:</strong> the averages are Exec 200, Eng 118.75, Sales about 83.3 and Ops 75. Ben (150) and Cleo (120) beat Eng. Eli (100)
          beats Sales. Hana (90) beats Ops.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What is the shape of a CTE?", back: "WITH name AS (query) SELECT … FROM name\nA second step: add a comma, then name2 AS (query)." },
            { front: "The three parts of a recursive CTE?", back: "The anchor (starting rows), UNION ALL, and a recursive part that reads the CTE's own name." },
            { front: "A safe way to ask “which customers have no order?”", back: "WHERE NOT EXISTS (SELECT 1 FROM orders o\nWHERE o.customer_id = c.id)" },
            { front: "Why does one NULL in the list make NOT IN return nothing?", back: "x <> NULL is UNKNOWN. So the chain of ANDs can never be TRUE, and WHERE keeps only TRUE." },
            { front: "Why is a correlated subquery different from a plain one?", back: "It uses a value from the outer row, so its answer can change from row to row." },
            { front: "Is a CTE always worked out once and reused?", back: "No. It depends on the database. Some merge it into the query or work it out again each time." },
            { front: "Do IN, EXISTS and JOIN all give one row per customer?", back: "No. IN and EXISTS give each customer once. JOIN gives one row per matching order." },
            { front: "Red scored 40 and 30, Blue 80 and 50. Who beats their team average?", back: "Averages: Red 35, Blue 65. So Asha (40) and Chitra (80)." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/filtering-and-nulls", title: "Filtering and NULLs", why: "Why a test on a blank gives UNKNOWN, the root of the NOT IN trap." },
            { href: "/sql/joins", title: "Joins", why: "How a JOIN can repeat rows, and how an anti-join works." },
            { href: "/sql/window-functions", title: "Window functions", why: "Another way to put a team average beside each player." },
            { href: "/sql/sql-interview-patterns", title: "SQL interview patterns", why: "Second-highest and top-per-group come back here." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Scalar vs correlated", body: "An uncorrelated subquery can be worked out once. A correlated one uses the outer row, so think of it as run for each row." },
            { title: "Prefer NOT EXISTS", body: "NOT IN returns no rows if the subquery gives any NULL. NOT EXISTS and anti-joins are safe with NULLs." },
            { title: "JOIN multiplies", body: "Joining to a table with many rows per key repeats rows. EXISTS and IN only test whether a match is there." },
            { title: "CTEs name steps", body: "WITH makes a query read top to bottom. It is for clear reading and reuse, not a sure cache." },
            { title: "Recursion", body: "Anchor + UNION ALL + recursive part. It stops when a round is empty. Guard against cycles." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is the difference between a subquery and a CTE?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a subquery sits inside the query, and a CTE is written first and given a name.
                </p>
                <p>
                  A CTE starts with <code>WITH</code>, can be used several times in that statement and can be recursive. When it is not recursive, both
                  forms give the same result.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What is a correlated subquery?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> an inner query that uses a value from the outer row.
                </p>
                <p>
                  So it cannot run on its own. In principle it is worked out again for each outer row, though the database may rewrite it into a join.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does NOT IN return no rows when the subquery contains a NULL?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a comparison with a blank is never TRUE.
                </p>
                <p>
                  <code>x NOT IN (a, b, NULL)</code> becomes <code>x&lt;&gt;a AND x&lt;&gt;b AND x&lt;&gt;NULL</code>. The last test is UNKNOWN. So the
                  whole line is FALSE or UNKNOWN, never TRUE. <code>WHERE</code> keeps only TRUE. Use <code>NOT EXISTS</code>, or filter the NULLs out
                  inside the subquery.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "IN vs EXISTS vs JOIN: when does each differ?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they differ on repeated rows and on NULLs.
                </p>
                <p>
                  JOIN returns one row per match. IN and EXISTS return each outer row once. NOT IN is unsafe with NULLs and NOT EXISTS is safe. Speed is
                  usually similar after the database plans the query. EXISTS can stop at the first match.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Write a query for the second-highest salary that returns NULL when there is none.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> take the largest salary that is below the largest salary.
                </p>
                <p>
                  <code>SELECT MAX(salary) FROM employees WHERE salary &lt; (SELECT MAX(salary) FROM employees);</code>  MAX over no rows is NULL. For the Nth salary use <code>DENSE_RANK()</code>. Or put <code>LIMIT 1 OFFSET 1</code> (with DISTINCT and
                  ORDER BY … DESC) inside a scalar subquery.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "How does a recursive CTE execute, and how do you stop an infinite loop?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it runs round after round until a round finds nothing new.
                </p>
                <p>
                  Run the anchor. Then run the recursive part on only the rows from the previous round, and add what it finds. Stop when a round returns
                  no rows.  To stop loops, limit the depth, track the path and skip visited rows, or use the database&apos;s <code>CYCLE</code> clause.{" "}
                  <code>UNION</code> in place of <code>UNION ALL</code> drops only rows that are fully identical. A depth column that keeps growing
                  makes every row different, so it does not help there.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
