import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { ConcatVisualizer, JoinVisualizer, ManyToManyBlowup, ReshapeAnimator } from "./widgets/pandas-merge-reshape";

export default function PandasMergeReshape() {
  return (
    <>
      <Lead>
        <p>
          Real analysis starts with combining tables and reshaping them into the form a model or chart needs. These are also where silent bugs
          live: a join that drops customers, a duplicate key that quietly multiplies revenue, a pivot that averages away data. Interviewers probe
          exactly these failure modes. After this lesson you&apos;ll predict the row count of any join, guard it with <code>validate=</code>, and move
          between long and wide formats with confidence.
        </p>
      </Lead>

      <Section id="joins" title="Joins: which rows survive" eyebrow="Basics">
        <p>
          <code>merge</code> is SQL&apos;s JOIN. For every key it pairs each matching left row with each matching right row; <code>how=</code> only
          decides what happens to rows that find <em>no</em> partner. Unmatched rows are dropped (inner) or kept with NaN filling the other side
          (left, right, outer).
        </p>
        <JoinVisualizer />
        <QuickCheck
          question={
            <>
              <code>customers</code> has 4 rows with unique <code>cust_id</code>. After <code>customers.merge(orders, on=&quot;cust_id&quot;, how=&quot;left&quot;)</code>,
              how many rows can the result have?
            </>
          }
          options={["Exactly 4, a left join keeps the left table's size", "At most 4", "At least 4, possibly more", "Any number, possibly fewer than 4"]}
          answer={2}
          explanation={
            <>
              A left join never drops a left row, so you get at least 4. But every customer with k orders appears k times, so the result grows with
              duplicate keys on the right (Ben appears twice above: 5 rows). &quot;My left join added rows&quot; always means duplicate keys in the
              right table.
            </>
          }
        />
        <CodeBlock
          title="Join recipes"
          code={`customers.merge(orders, on="cust_id", how="left", indicator=True)   # audit with _merge
customers.merge(orders, left_on="cust_id", right_on="customer")      # different key names
a.merge(b, on="k", suffixes=("_a", "_b"))                             # overlapping columns (default _x, _y)

# anti-join: customers with no orders
m = customers.merge(orders, on="cust_id", how="left", indicator=True)
m[m["_merge"] == "left_only"]
customers[~customers["cust_id"].isin(orders["cust_id"])]              # same rows, simpler`}
          highlightLines={[6, 7]}
        />
      </Section>

      <Section id="many-to-many" title="Duplicate keys and validate=" eyebrow="Core">
        <p>
          For each key, the output has <strong>n_left(k) × n_right(k)</strong> rows, so the total is the sum of those products. With unique keys on at
          least one side the join is one-to-many and safe. With duplicates on both sides you get a many-to-many cross product, which is rarely what
          you meant and can be enormous.
        </p>
        <ManyToManyBlowup />
        <CodeBlock
          title="State the relationship you expect; pandas checks it"
          code={`orders.merge(customers, on="cust_id", how="left", validate="many_to_one")
# raises pandas.errors.MergeError if a cust_id appears twice in customers

# check before you join
customers["cust_id"].is_unique
orders["cust_id"].value_counts().head()`}
          highlightLines={[1]}
        />
        <Callout kind="tip">
          <p>
            In an interview, say the row-count check out loud: &quot;Before merging I&apos;d confirm the key is unique on the lookup side and pass{" "}
            <code>validate</code>; after merging I&apos;d compare <code>len()</code> before and after and look at <code>_merge.value_counts()</code>.&quot;
            That sentence alone signals production experience.
          </p>
        </Callout>
      </Section>

      <Section id="reshape" title="Long vs wide: pivot, pivot_table, melt" eyebrow="Core">
        <p>
          The same data can be stored <strong>long</strong> (one row per observation: date, city, temp) or <strong>wide</strong> (one row per date,
          one column per city). Long is &quot;tidy&quot; and what groupby, plotting libraries and models want; wide is what humans read and what you
          need for side-by-side comparisons or a feature matrix.
        </p>
        <ReshapeAnimator />
        <CompareTable
          head={["Operation", "Direction", "Key behavior"]}
          rows={[
            [<code key="p">pivot</code>, "long → wide", "Pure reshape. Raises ValueError on duplicate (index, column) pairs."],
            [<code key="pt">pivot_table</code>, "long → wide", "Reshape + aggregate duplicates (aggfunc='mean' by default); margins=True adds totals."],
            [<code key="m">melt</code>, "wide → long", "Column labels become values in a new column; new 0..n−1 index; keeps NaN."],
            [<code key="s">stack</code>, "wide → long", "Column labels move into the innermost index level (Series with a MultiIndex)."],
            [<code key="u">unstack</code>, "long → wide", "Innermost index level moves out to the columns; inverse of stack."],
          ]}
        />
        <CodeBlock
          title="The whole family on one table"
          code={`wide = long.pivot(index="date", columns="city", values="temp")
long.pivot_table(index="date", columns="city", values="temp", aggfunc="mean")

back = wide.reset_index().melt(id_vars="date", var_name="city", value_name="temp")

s = long.set_index(["date", "city"])["temp"]   # Series with a 2-level index
s.unstack()          # city -> columns  (same as the pivot)
s.unstack(level=0)   # date -> columns  (the transpose)`}
        />
        <QuickCheck
          question={
            <>
              <code>df.pivot(index=&quot;user&quot;, columns=&quot;day&quot;, values=&quot;clicks&quot;)</code> raises &quot;Index contains duplicate
              entries, cannot reshape&quot;. What&apos;s the right fix?
            </>
          }
          options={[
            "Call df.drop_duplicates() first, always",
            "Decide how duplicates combine and use pivot_table(..., aggfunc='sum') (or fix the upstream bug)",
            "Use melt instead",
            "Reset the index before pivoting",
          ]}
          answer={1}
          explanation={
            <>
              Some (user, day) pair occurs more than once, so a single cell would need two values. Either it&apos;s a data bug to fix upstream, or
              it&apos;s legitimate and you must choose an aggregation: clicks should be <em>summed</em>, so <code>pivot_table(aggfunc=&quot;sum&quot;)</code>.
              Blind <code>drop_duplicates</code> only works for fully identical rows and would silently lose clicks otherwise.
            </>
          }
        />
      </Section>

      <Section id="concat" title="Stacking tables with concat" eyebrow="Advanced">
        <p>
          <code>pd.concat</code> doesn&apos;t match on values at all. It glues a list of frames along one axis and aligns the other axis by{" "}
          <em>labels</em>: column names for <code>axis=0</code>, index labels for <code>axis=1</code>. Anything that doesn&apos;t line up becomes NaN
          (or is dropped with <code>join=&quot;inner&quot;</code>).
        </p>
        <ConcatVisualizer />
        <CompareTable
          head={["", "merge", "join", "concat"]}
          rows={[
            ["Matches on", "Column values (or index)", "Index of the other frame", "Labels of the non-concatenated axis"],
            ["Default how", "inner", "left", "outer"],
            ["Typical use", "Relational joins", "Quick lookups on an index", "Appending batches, side-by-side columns"],
            ["Duplicate keys", "Cross product per key", "Cross product per key", "Kept as duplicate labels"],
          ]}
        />
        <Callout kind="pitfall">
          <p>
            Don&apos;t grow a DataFrame with <code>concat</code> inside a loop: each call copies everything accumulated so far, giving quadratic time.
            Collect the pieces in a list and call <code>pd.concat(pieces, ignore_index=True)</code> once. (<code>DataFrame.append</code> was removed
            in pandas 2.0 for this reason.)
          </p>
        </Callout>
        <SubHeading>Time-aware joins</SubHeading>
        <p>
          When keys are timestamps that never match exactly (trades vs quotes, events vs the latest price), an equality join returns nothing.{" "}
          <code>pd.merge_asof</code> matches each left row to the most recent right row at or before it:
        </p>
        <CodeBlock
          code={`pd.merge_asof(trades.sort_values("time"), quotes.sort_values("time"),
              on="time", by="ticker", direction="backward",
              tolerance=pd.Timedelta("5s"))   # both inputs must be sorted on "time"`}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Row count of a join", body: "Σ over keys of n_left(k) × n_right(k), plus unmatched rows kept by left/right/outer." },
            { title: "Audit every merge", body: "indicator=True and _merge.value_counts(); compare len() before and after." },
            { title: "validate=", body: "one_to_one, one_to_many, many_to_one raise MergeError on unexpected duplicate keys." },
            { title: "NaN side effects", body: "Unmatched rows bring NaN, which turns int columns into float64." },
            { title: "pivot vs pivot_table", body: "pivot reshapes and fails on duplicates; pivot_table aggregates them (mean by default)." },
            { title: "melt / stack", body: "Wide → long. melt orders column by column and keeps NaN; stack goes row by row into a MultiIndex." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain inner, left, right and outer joins.",
            a: (
              <p>
                All four pair every matching left row with every matching right row. They differ in what happens to unmatched rows: inner drops them
                from both sides, left keeps unmatched left rows (right columns NaN), right keeps unmatched right rows, outer keeps both. In pandas,
                inner preserves left-key order, left and right preserve their side&apos;s order, and outer sorts the keys.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What's the difference between long and wide format, and how do you convert between them?",
            a: (
              <p>
                Long: one row per observation with an identifier column for the variable (date, city, temp). Wide: one row per entity with a column
                per variable value (date, Oslo, Rome). Long → wide with <code>pivot</code>, <code>pivot_table</code> or <code>unstack</code>; wide →
                long with <code>melt</code> or <code>stack</code>. Long suits groupby, plotting and storage; wide suits reports and feature matrices.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "After a left join your table has more rows than before. Why, and what do you do?",
            a: (
              <p>
                The right table has duplicate join keys, so left rows match several times. Check with{" "}
                <code>right[&quot;key&quot;].duplicated().sum()</code> or <code>value_counts()</code>. Then decide: deduplicate if the duplicates are
                errors, aggregate the right side to one row per key if you need a summary, or join on a more specific key. Guard the merge with{" "}
                <code>validate=&quot;many_to_one&quot;</code> so this fails loudly next time.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "pivot vs pivot_table?",
            a: (
              <p>
                <code>pivot</code> only reshapes: each (index, column) pair must be unique, otherwise ValueError. <code>pivot_table</code> groups by
                index and columns and aggregates (default mean), so duplicates are fine, and it supports <code>fill_value</code>,{" "}
                <code>margins</code> and multiple aggfuncs. Prefer <code>pivot</code> when duplicates would be a bug: the error is a free data-quality
                check.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do you find customers who never placed an order?",
            a: (
              <p>
                An anti-join. Either <code>customers[~customers.cust_id.isin(orders.cust_id)]</code>, or a left merge with{" "}
                <code>indicator=True</code> filtered to <code>_merge == &quot;left_only&quot;</code>. The <code>isin</code> version is simplest and
                avoids creating duplicate rows; the merge version generalizes to multi-column keys.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When would you use concat instead of merge?",
            a: (
              <p>
                When you&apos;re stacking tables with the same schema (monthly files, batches) or placing frames that share an index side by side.{" "}
                <code>concat</code> aligns by labels and doesn&apos;t look at values; <code>merge</code> matches rows by key values. Watch for duplicate
                index labels after <code>axis=0</code> (use <code>ignore_index=True</code> or <code>keys=</code>) and NaN from misaligned labels with{" "}
                <code>axis=1</code>.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Join each trade to the most recent quote for the same ticker. Equality joins return nothing. What do you do?",
            a: (
              <p>
                Use <code>pd.merge_asof(trades, quotes, on=&quot;time&quot;, by=&quot;ticker&quot;, direction=&quot;backward&quot;)</code>. Both frames
                must be sorted by the <code>on</code> key. It matches each trade to the last quote at or before its timestamp; add{" "}
                <code>tolerance=</code> so stale quotes become NaN, and <code>allow_exact_matches=False</code> if a quote at the same instant
                shouldn&apos;t count (to avoid look-ahead in backtests).
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A merge of two 50-million-row tables runs out of memory. How do you approach it?",
            a: (
              <p>
                First check the cardinality: a many-to-many key can make the output far larger than either input, so aggregate or deduplicate first.
                Select only needed columns before merging, downcast dtypes, and convert string keys to <code>category</code> (or integer codes). Filter
                both sides to the rows that can match. If it still doesn&apos;t fit, process in chunks by key range, or push the join to a database,
                DuckDB, Polars or Spark, which can spill to disk and parallelize.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
