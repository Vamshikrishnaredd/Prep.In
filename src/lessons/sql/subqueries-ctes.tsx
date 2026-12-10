import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { CorrelatedStepper, CtePipeline, InExistsJoin, RecursiveOrg } from "./widgets/subqueries-ctes";

export default function Lesson() {
  return (
    <>
      <Lead>
        A subquery is a query nested inside another query; a CTE is the same idea given a name and pulled to the top. Interviewers use them to test whether you can break a question into steps, and whether you know the traps: correlated re-evaluation, NOT IN with NULLs, and recursion that never ends.
      </Lead>

      <Section id="where" title="Where a subquery can appear" eyebrow="Basics">
        <p>
          A subquery is any SELECT in parentheses. What it is allowed to return depends on where it sits:
        </p>
        <CompareTable
          head={["Position", "Must return", "Example"]}
          rows={[
            ["SELECT list or comparison (scalar)", "one column, at most one row", "salary > (SELECT AVG(salary) FROM employees)"],
            ["IN / NOT IN", "one column, any number of rows", "id IN (SELECT customer_id FROM orders)"],
            ["EXISTS / NOT EXISTS", "anything (only row presence matters)", "EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)"],
            ["FROM (derived table)", "a table, must be aliased", "FROM (SELECT dept, AVG(salary) a FROM employees GROUP BY dept) d"],
          ]}
        />
        <Callout kind="pitfall" title="Scalar means one row">
          A scalar subquery that returns two rows is a runtime error in most databases. A scalar subquery that returns zero rows quietly becomes NULL.
        </Callout>
      </Section>

      <Section id="correlated" title="Scalar vs correlated subqueries" eyebrow="Core">
        <p>
          An <b>uncorrelated</b> subquery never mentions the outer query, so it can be evaluated once. A <b>correlated</b> one references a column of the outer row (<code>e.dept</code> below), so its meaning changes per outer row. Conceptually it runs once per row; step through both versions and compare the run counter.
        </p>
        <CorrelatedStepper />
        <QuickCheck
          question="In the correlated query, Ava is the only employee in dept 'Exec' and earns 200. Is she returned by salary > (SELECT AVG(salary) ... WHERE dept = e.dept)?"
          options={["Yes, she earns the most", "No, her department average is 200 and 200 > 200 is false", "She is returned with a NULL average"]}
          answer={1}
          explanation="The inner query averages only her own department, which contains just her. Nobody is strictly above their own value when they are alone, so single-person groups never qualify with a strict inequality."
        />
        <Callout kind="note" title="Conceptual vs actual cost">
          Modern optimizers often rewrite a correlated subquery into a join with a pre-aggregated table (decorrelation), so it does not always run once per row. But you cannot count on it: always check the plan.
        </Callout>
      </Section>

      <Section id="in-exists" title="IN, EXISTS, JOIN and the NOT IN trap" eyebrow="Core">
        <p>
          Three ways to ask &ldquo;which customers have orders&rdquo;: <code>IN</code>, <code>EXISTS</code>, <code>JOIN</code>. They agree on clean data and disagree in two places: duplicates (JOIN multiplies rows) and NULLs (NOT IN breaks). Flip the question to &ldquo;no orders&rdquo;, pick NOT IN, then add the guest order whose customer_id is NULL.
        </p>
        <InExistsJoin />
        <Callout kind="pitfall" title="NOT IN + NULL returns nothing">
          <code>x NOT IN (1, 2, NULL)</code> expands to <code>x &lt;&gt; 1 AND x &lt;&gt; 2 AND x &lt;&gt; NULL</code>. The last term is UNKNOWN, so the whole AND is never TRUE and WHERE discards every row. Use NOT EXISTS (NULL-safe) or add <code>WHERE customer_id IS NOT NULL</code> inside the subquery.
        </Callout>
        <QuickCheck
          question="orders.customer_id contains a NULL. Which query still correctly returns customers with no orders?"
          options={["WHERE id NOT IN (SELECT customer_id FROM orders)", "WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id)", "Both behave identically"]}
          answer={1}
          explanation="NOT EXISTS tests row presence, and the NULL row never satisfies the correlation equality, so it is ignored. NOT IN turns UNKNOWN into 'no rows'."
        />
      </Section>

      <Section id="ctes" title="CTEs: readability and reuse" eyebrow="Core">
        <p>
          <code>WITH name AS (query)</code> defines a named result you can reference like a table, in order, later in the same statement. A chain of CTEs reads top to bottom like a pipeline instead of inside-out like nested subqueries, and a CTE referenced twice is written once.
        </p>
        <CtePipeline />
        <SubHeading>Performance notes</SubHeading>
        <ul className="list-disc space-y-1 pl-6">
          <li>PostgreSQL 12+ inlines a CTE that is referenced once (no optimization fence); one referenced several times is materialized unless you say <code>NOT MATERIALIZED</code>. Older versions always materialized.</li>
          <li>SQL Server and others treat a CTE as a view: it is expanded into the query and recomputed per reference. A CTE is not a cache.</li>
          <li>CTEs do not get indexes. If you reuse a large intermediate result many times, a temp table you can index may be faster.</li>
          <li>EXISTS can stop at the first match; a JOIN or IN of a huge list may not. Prefer EXISTS for &ldquo;is there any&rdquo;, JOIN when you need columns from the other table.</li>
        </ul>
      </Section>

      <Section id="recursive" title="Recursive CTEs" eyebrow="Advanced">
        <p>
          A recursive CTE has an <b>anchor</b> member (the starting rows), <code>UNION ALL</code>, and a <b>recursive</b> member that references the CTE itself. Each round it sees only the rows added by the previous round, and it stops when a round adds nothing. It is the standard tool for hierarchies (org charts, categories) and graph walks.
        </p>
        <RecursiveOrg />
        <Callout kind="tip" title="Guard against cycles">
          Bad data (A manages B manages A) makes recursion infinite. Cap the depth (<code>WHERE lvl &lt; 10</code>), track the path in an array and skip visited nodes, or use your engine&apos;s cycle clause. SQL Server omits the RECURSIVE keyword; PostgreSQL, MySQL 8 and SQLite require it.
        </Callout>
      </Section>

      <Section id="patterns" title="Interview patterns" eyebrow="Interview">
        <p>The classic: second-highest salary. Three accepted answers, each with a different tie and edge-case behavior.</p>
        <CodeBlock
          lang="sql"
          title="Second-highest salary"
          code={`-- 1. Nested scalar subquery: ties collapse, NULL if fewer than 2 distinct salaries
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);

-- 2. Window function: generalises to Nth
SELECT MAX(salary) AS second_highest
FROM (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
      FROM employees) t
WHERE rnk = 2;

-- 3. LIMIT/OFFSET: wrap in a subquery so you get NULL (not zero rows) when missing
SELECT (SELECT DISTINCT salary FROM employees
        ORDER BY salary DESC LIMIT 1 OFFSET 1) AS second_highest;`}
        />
        <CodeBlock
          lang="sql"
          title="Above their department's average (CTE version)"
          code={`WITH dept_avg AS (
  SELECT dept, AVG(salary) AS avg_sal FROM employees GROUP BY dept
)
SELECT e.name, e.salary
FROM employees e
JOIN dept_avg d ON d.dept = e.dept
WHERE e.salary > d.avg_sal;`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Scalar vs correlated", body: "Uncorrelated subqueries are computed once; correlated ones depend on the outer row and conceptually run per row." },
            { title: "Prefer NOT EXISTS", body: "NOT IN returns zero rows if the subquery yields any NULL. NOT EXISTS and anti-joins are NULL-safe." },
            { title: "JOIN multiplies", body: "Joining to a one-to-many table duplicates rows; EXISTS and IN only test presence." },
            { title: "CTEs name steps", body: "WITH makes a query read as a pipeline. It is for readability and reuse, not automatically a cache." },
            { title: "Recursion", body: "Anchor + UNION ALL + recursive member; stops when a round is empty. Always guard against cycles." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          { level: "Easy", q: "What is the difference between a subquery and a CTE?", a: "A subquery is nested inline; a CTE is declared with WITH before the main query, gets a name, can be referenced multiple times and can be recursive. For non-recursive uses they are logically equivalent." },
          { level: "Easy", q: "What is a correlated subquery?", a: "A subquery that references columns of the outer query, so it cannot be evaluated independently and is conceptually re-evaluated for each outer row." },
          { level: "Medium", q: "Why does NOT IN return no rows when the subquery contains a NULL?", a: "x NOT IN (a, b, NULL) becomes x<>a AND x<>b AND x<>NULL. The last comparison is UNKNOWN, so the conjunction is FALSE or UNKNOWN, never TRUE, and WHERE only keeps TRUE. Use NOT EXISTS or filter NULLs out of the subquery." },
          { level: "Medium", q: "IN vs EXISTS vs JOIN: when does each differ?", a: "On duplicates: JOIN returns one row per match, IN and EXISTS return each outer row once. On NULLs: NOT IN is unsafe, NOT EXISTS is safe. Performance is usually similar after optimization; EXISTS can short-circuit." },
          { level: "Medium", q: "Write a query for the second-highest salary that returns NULL when there is none.", a: "SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees); MAX over an empty set is NULL. Alternatively DENSE_RANK() = 2 for Nth, or LIMIT 1 OFFSET 1 wrapped in a scalar subquery." },
          { level: "Hard", q: "How does a recursive CTE execute, and how do you stop an infinite loop?", a: "Run the anchor, then repeatedly run the recursive member against only the rows produced in the previous iteration, appending results, until an iteration returns no rows. Prevent infinite loops with a depth limit, path tracking to skip visited nodes, or the engine's CYCLE clause; UNION (instead of UNION ALL) only helps if repeated rows are fully identical, which a changing depth column defeats." },
        ]}
      />
    </>
  );
}
