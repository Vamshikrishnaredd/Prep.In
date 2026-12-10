import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { AggTransformCompare, BooleanMaskLab, NaNAggregations, SelectorPlayground, SplitApplyCombine } from "./widgets/pandas-groupby";

export default function PandasGroupby() {
  return (
    <>
      <Lead>
        <p>
          Pandas questions in data-science interviews are rarely about obscure methods. They test whether you can select exactly the rows you mean,
          and whether you understand what <code>groupby</code> returns. Get loc vs iloc, boolean masks and split-apply-combine right and you can
          answer most of them live, without guessing at output shapes. We&apos;ll use one small employee table throughout, with one deliberately
          missing salary.
        </p>
      </Lead>

      <Section id="loc-iloc" title="Selecting: loc vs iloc" eyebrow="Basics">
        <p>
          Every DataFrame row has two addresses: its <strong>label</strong> in the index and its <strong>position</strong> (0, 1, 2, …).{" "}
          <code>.loc</code> speaks labels, <code>.iloc</code> speaks positions, and the two disagree on one important detail: label slices include
          their end, position slices don&apos;t.
        </p>
        <SelectorPlayground />
        <CompareTable
          head={["", ".loc[...]", ".iloc[...]"]}
          rows={[
            ["Addresses rows by", "Index label ('ben', 2023-01-05, 42)", "Integer position 0 … n−1"],
            ["Slice a:b", "Inclusive of b", "Exclusive of b (Python style)"],
            ["Accepts booleans", "Yes: a boolean Series aligned on the index", "Only a plain boolean array, not a Series"],
            ["Missing key", "KeyError", "IndexError"],
            ["Single value", "Series (or scalar if both axes are single)", "Same"],
          ]}
        />
        <QuickCheck
          question={
            <>
              <code>df</code> has the default index 0, 1, …, 5. How many rows do <code>df.loc[1:3]</code> and <code>df.iloc[1:3]</code> return?
            </>
          }
          options={["2 and 2", "3 and 2", "2 and 3", "3 and 3"]}
          answer={1}
          explanation={
            <>
              The numbers look the same, but <code>loc</code> reads 1 and 3 as <em>labels</em> and includes the end label (rows 1, 2, 3), while{" "}
              <code>iloc</code> reads them as positions and stops before 3 (rows 1, 2). With a default RangeIndex this is the only difference, which
              is exactly why it bites later, after a sort or filter scrambles the labels.
            </>
          }
        />
      </Section>

      <Section id="masks" title="Boolean masks" eyebrow="Basics">
        <p>
          Filtering in pandas is two steps: build a Series of True/False with a vectorized comparison, then index with it. Combine conditions with
          the elementwise operators <code>&amp;</code>, <code>|</code> and <code>~</code>, and wrap every condition in parentheses.
        </p>
        <BooleanMaskLab />
        <CodeBlock
          title="Idioms worth knowing"
          code={`df[(df["salary"] > 100) & (df["dept"] == "eng")]
df[df["dept"].isin(["eng", "ops"]) & df["years"].between(3, 6)]   # between is inclusive
df.query("salary > 100 and dept == 'eng'")                        # 'and' is fine inside query strings

df.loc[df["salary"].isna(), "salary"] = 0      # assign through ONE .loc call`}
          highlightLines={[5]}
        />
        <Callout kind="pitfall">
          <p>
            <code>df[df[&quot;years&quot;] &gt; 4][&quot;salary&quot;] = 0</code> is <em>chained assignment</em>: the first <code>[...]</code> builds a
            new object and the assignment lands on that temporary, not on <code>df</code>. Older pandas warns with <code>SettingWithCopyWarning</code>;
            under Copy-on-Write (the default from pandas 3.0) it never modifies <code>df</code>. Always write{" "}
            <code>df.loc[mask, &quot;salary&quot;] = 0</code>.
          </p>
        </Callout>
      </Section>

      <Section id="split-apply-combine" title="What groupby actually does" eyebrow="Core">
        <p>
          <code>df.groupby(&quot;dept&quot;)</code> doesn&apos;t compute anything. It returns a lazy object that knows which rows belong to which key.
          The work happens when you call an aggregation, in three phases popularized by Hadley Wickham: <strong>split</strong> the rows by key,{" "}
          <strong>apply</strong> a function to each piece, <strong>combine</strong> the results.
        </p>
        <SplitApplyCombine />
        <CodeBlock
          title="Named aggregation: several outputs, readable column names"
          code={`df.groupby("dept").agg(
    n=("name", "size"),
    avg_salary=("salary", "mean"),
    max_years=("years", "max"),
)`}
          output={`       n  avg_salary  max_years
dept
eng    3  121.666667          8
ops    3   87.500000          6
sales  2   82.500000          7`}
        />
        <QuickCheck
          question={
            <>
              The ops group has salaries 85, NaN and 90. What do <code>count()</code> and <code>size()</code> return for it?
            </>
          }
          options={["3 and 3", "2 and 3", "3 and 2", "2 and 2"]}
          answer={1}
          explanation={
            <>
              <code>count</code> counts non-missing values (2); <code>size</code> counts rows (3), NaN or not. On a whole DataFrame,{" "}
              <code>groupby(...).count()</code> gives a per-column count while <code>size()</code> gives one number per group.
            </>
          }
        />
        <Callout kind="tip">
          <p>
            Useful switches: <code>as_index=False</code> keeps keys as columns (handy before a merge), <code>sort=False</code> keeps keys in order of
            first appearance and skips the sort, and a list of keys (<code>groupby([&quot;dept&quot;, &quot;level&quot;])</code>) gives a MultiIndex
            result you can <code>.unstack()</code> into a table.
          </p>
        </Callout>
      </Section>

      <Section id="agg-transform" title="agg, transform, apply, filter" eyebrow="Advanced">
        <p>
          After the split, pandas offers four verbs that differ in <em>what shape comes back</em>. Picking the right one is the most common
          groupby interview question in disguise (&quot;add a column with each employee&apos;s salary relative to their department average&quot; is a{" "}
          <code>transform</code>).
        </p>
        <AggTransformCompare />
        <CompareTable
          head={["Method", "Function receives", "Must return", "Output"]}
          rows={[
            [<code key="a">agg</code>, "Each group's column(s)", "A scalar per column", "One row per group, keys as index"],
            [<code key="t">transform</code>, "Each group's column(s)", "A scalar (broadcast) or a same-length result", "Same index as the input"],
            [<code key="ap">apply</code>, "Each group (Series or DataFrame)", "Anything", "Depends on what you return"],
            [<code key="f">filter</code>, "Each group as a DataFrame", "A single True/False", "Original rows of passing groups"],
          ]}
        />
        <CodeBlock
          title="transform in practice"
          code={`g = df.groupby("dept")["salary"]
df["vs_dept_avg"] = df["salary"] - g.transform("mean")     # demean within group
df["share"]       = df["salary"] / g.transform("sum")      # share of department payroll
df["rank"]        = g.rank(ascending=False)                # 1 = highest in dept

# top 2 earners per dept, without apply:
df.sort_values("salary", ascending=False).groupby("dept").head(2)`}
          highlightLines={[2]}
        />
        <Callout kind="tip">
          <p>
            Prefer built-in names (<code>&quot;mean&quot;</code>, <code>&quot;sum&quot;</code>, <code>rank</code>, <code>cumsum</code>,{" "}
            <code>head</code>) over <code>apply(lambda …)</code>. Built-ins run in compiled code over all groups at once; <code>apply</code> calls a
            Python function per group and can be 10–100× slower with many small groups.
          </p>
        </Callout>
      </Section>

      <Section id="missing-data" title="Missing data in aggregations" eyebrow="Advanced">
        <p>
          pandas treats NaN as &quot;unknown, leave it out&quot;. Reductions skip it by default, comparisons with it are False, and{" "}
          <code>groupby</code> drops rows whose <em>key</em> is NaN. Each default is reasonable; together they can quietly change your numbers.
        </p>
        <NaNAggregations />
        <SubHeading>NaN in the group key</SubHeading>
        <CodeBlock
          code={`k = pd.DataFrame({"k": ["a", None, "a", "b"], "v": [1, 2, 3, 4]})
k.groupby("k")["v"].sum()                 # a: 4, b: 4    -> the None row vanished
k.groupby("k", dropna=False)["v"].sum()   # a: 4, b: 4, NaN: 2`}
        />
        <Callout kind="pitfall">
          <p>
            A group whose values are all NaN sums to <strong>0</strong>, not NaN, while its mean is NaN. In a revenue report that turns &quot;no
            data&quot; into &quot;zero sales&quot;. Use <code>sum(min_count=1)</code> when the difference matters, and always check{" "}
            <code>df.isna().sum()</code> before aggregating.
          </p>
        </Callout>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "loc = labels, iloc = positions", body: "loc slices include the end label; iloc slices exclude the end. After sorting or filtering, labels ≠ positions." },
            { title: "Masks", body: "Use &, |, ~ and parentheses, never and/or. NaN compares False, so ~(s > t) is not s <= t." },
            { title: "Assign with one .loc", body: "df.loc[mask, col] = v. Chained df[mask][col] = v writes to a temporary." },
            { title: "groupby is lazy", body: "Split by key (sorted), apply per group, combine. Keys become the index unless as_index=False." },
            { title: "Pick the verb by shape", body: "agg → one row per group; transform → one row per input row; filter → whole groups kept or dropped; apply → anything." },
            { title: "NaN defaults", body: "skipna=True in reductions, count ≠ size, all-NaN sum = 0 (use min_count=1), NaN keys dropped unless dropna=False." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between loc and iloc?",
            a: (
              <p>
                <code>loc</code> selects by index label and column name; <code>iloc</code> selects by integer position. Label slices are inclusive of
                the end (<code>df.loc[&quot;a&quot;:&quot;c&quot;]</code> includes &quot;c&quot;); position slices are exclusive like Python lists.{" "}
                <code>loc</code> also accepts an aligned boolean Series. The trap: on an integer index that isn&apos;t 0..n−1 (after a sort or filter),{" "}
                <code>df.loc[0]</code> is the row <em>labeled</em> 0, which may be anywhere.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "In a groupby, what's the difference between count() and size()?",
            a: (
              <p>
                <code>size()</code> counts rows per group, including rows with NaN, and returns one number per group. <code>count()</code> counts
                non-null values, per column. They differ exactly when the column has missing values.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Add a column with each employee's salary minus their department's average salary.",
            a: (
              <>
                <p>
                  <code>df[&quot;diff&quot;] = df[&quot;salary&quot;] - df.groupby(&quot;dept&quot;)[&quot;salary&quot;].transform(&quot;mean&quot;)</code>.{" "}
                  <code>transform</code> returns a Series aligned with the original index (the group mean repeated on every row), so plain subtraction
                  works.
                </p>
                <p>
                  An <code>agg</code> result has one row per department, so you&apos;d need to merge it back on <code>dept</code>, which is more code
                  and an easy place to introduce a join bug.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does df[(df.a > 1) and (df.b < 3)] raise an error, and what's the fix?",
            a: (
              <p>
                <code>and</code> calls <code>bool()</code> on each operand to short-circuit, and a Series with many values has no single truth value,
                so pandas raises &quot;The truth value of a Series is ambiguous&quot;. Use <code>&amp;</code>, which works elementwise:{" "}
                <code>df[(df.a &gt; 1) &amp; (df.b &lt; 3)]</code>. Keep the parentheses: <code>&amp;</code> binds tighter than comparisons.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is SettingWithCopyWarning and how do you avoid it?",
            a: (
              <p>
                It flags chained assignment like <code>df[df.x &gt; 0][&quot;y&quot;] = 1</code>, where the first indexing step may return a copy, so
                the assignment may never reach <code>df</code>. Fix it with a single <code>df.loc[df.x &gt; 0, &quot;y&quot;] = 1</code>. If you really
                want a separate subset to modify, take an explicit <code>.copy()</code>. Under Copy-on-Write (default in pandas 3.0) chained
                assignment simply never writes to the original.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How does groupby treat missing values?",
            a: (
              <p>
                In the values: aggregations skip NaN (<code>skipna=True</code>), so <code>mean</code> divides by the non-null count, <code>count</code>{" "}
                excludes NaN and an all-NaN group sums to 0 unless you pass <code>min_count=1</code>. In the keys: rows with a NaN key are dropped by
                default; pass <code>dropna=False</code> to keep them as their own group.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Return the top 3 rows by revenue within each region. Give two approaches and compare them.",
            a: (
              <>
                <p>
                  Vectorized: <code>df.sort_values(&quot;revenue&quot;, ascending=False).groupby(&quot;region&quot;).head(3)</code>. One sort plus a
                  cheap per-group counter, all in compiled code. Equivalent:{" "}
                  <code>df[df.groupby(&quot;region&quot;)[&quot;revenue&quot;].rank(method=&quot;first&quot;, ascending=False) &lt;= 3]</code>.
                </p>
                <p>
                  Flexible: <code>df.groupby(&quot;region&quot;).apply(lambda g: g.nlargest(3, &quot;revenue&quot;))</code>, which calls Python once per
                  group and adds the key as an extra index level. Fine for a few groups, slow for many. Mention how ties are handled (
                  <code>method=</code> in rank, <code>keep=</code> in nlargest).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A groupby().apply on 2 million rows and 500,000 groups takes minutes. How do you speed it up?",
            a: (
              <p>
                Replace the Python function with built-in grouped operations (<code>agg</code> with string names, <code>transform</code>,{" "}
                <code>cumsum</code>, <code>rank</code>, <code>shift</code>) that run in Cython over all groups at once. Rewrite custom logic as
                vectorized column math on <code>transform</code> outputs. Convert string keys to <code>category</code> (passing{" "}
                <code>observed=True</code> so unused categories don&apos;t create empty groups) and use <code>sort=False</code> if order doesn&apos;t
                matter. If logic truly can&apos;t be vectorized, use Numba or move the job to Polars or DuckDB.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
