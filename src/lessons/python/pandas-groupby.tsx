import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { AggTransformCompare, BooleanMaskLab, NaNAggregations, SelectorPlayground, SplitApplyCombine } from "./widgets/pandas-groupby";

/** Five shop bills, sorted into one pile per person, then one line per pile. */
function PilesPicture() {
  const slips = [
    ["Asha 120", "#e0e7ff"],
    ["Ben 80", "#ffedd5"],
    ["Asha 40", "#e0e7ff"],
    ["Ben 60", "#ffedd5"],
    ["Asha 20", "#e0e7ff"],
  ];
  const piles = [
    { y: 24, fill: "#e0e7ff", values: ["120", "40", "20"] },
    { y: 96, fill: "#ffedd5", values: ["80", "60"] },
  ];
  return (
    <svg
      viewBox="0 0 260 150"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Five bills, sorted into an Asha pile and a Ben pile, then a small table with one total for each person"
    >
      <g fontSize={10} textAnchor="middle" fill="#18181b">
        <text x={33} y={13}>5 bills</text>
        <text x={112} y={13}>2 piles</text>
        <text x={210} y={46}>totals</text>
        {slips.map(([label, fill], i) => (
          <g key={label}>
            <rect x={6} y={20 + i * 24} width={54} height={20} rx={3} fill={fill} />
            <text x={33} y={34 + i * 24}>{label}</text>
          </g>
        ))}
        {piles.map((p) =>
          p.values.map((v, i) => (
            <g key={v}>
              <rect x={94} y={p.y + i * 18} width={36} height={16} rx={3} fill={p.fill} />
              <text x={112} y={p.y + 12 + i * 18}>{v}</text>
            </g>
          )),
        )}
        <text x={75} y={75}>→</text>
        <text x={150} y={75}>→</text>
        <rect x={168} y={52} width={84} height={22} fill="#e0e7ff" stroke="#a1a1aa" />
        <rect x={168} y={74} width={84} height={22} fill="#ffedd5" stroke="#a1a1aa" />
        <text x={210} y={67} textAnchor="middle">Asha 180</text>
        <text x={210} y={89} textAnchor="middle">Ben 140</text>
      </g>
    </svg>
  );
}

export default function PandasGroupby() {
  return (
    <>
      <Lead>
        <p>
          You have a shoe box with five shop bills. Some are Asha&apos;s and some are Ben&apos;s. Who spent more in total? Who spends more on a usual visit?
        </p>
        <p>
          You would make one pile per person, then add up each pile. Pandas, a Python tool for tables, does this with <code>groupby</code>.
        </p>
      </Lead>

      <BigIdea
        hook="Sort the rows into piles, work out an answer for each pile, and put the answers together."
        because="Rows with the same name belong together. Each pile can be worked out on its own, without looking at the other piles."
      >
        <PilesPicture />
      </BigIdea>

      <Section id="by-hand" title="Five bills in a shoe box" eyebrow="Start here">
        <CompareTable
          head={["Bill", "name", "spent (₹)"]}
          rows={[
            ["0", "Asha", "120"],
            ["1", "Ben", "80"],
            ["2", "Asha", "40"],
            ["3", "Ben", "60"],
            ["4", "Asha", "20"],
          ]}
          caption="The bills are numbered from 0, the way Python counts."
        />
        <QuickCheck
          kind="predict"
          question="Asha spent more than Ben in total. Who has the higher average bill (total ÷ number of bills)?"
          options={["Asha, because the total is bigger", "Ben", "They have the same average", "Five bills are too few to work it out"]}
          answer={1}
          explanation="Ben. Asha: 180 ÷ 3 = 60. Ben: 140 ÷ 2 = 70. Asha has more bills, so the bigger total is shared over more of them."
        />
        <p>Make one pile for each person, then work out numbers for each.</p>
        <CompareTable
          head={["Pile", "Bills", "Total", "Count", "Average"]}
          rows={[
            ["Asha", "120, 40, 20", "180", "3", "60"],
            ["Ben", "80, 60", "140", "2", "70"],
          ]}
        />
        <p>Or keep all five bills, and write the pile&apos;s average next to each one. Then you see how far each bill is from the usual.</p>
        <CompareTable
          head={["name", "spent", "usual", "difference"]}
          rows={[
            ["Asha", "120", "60", "+60"],
            ["Ben", "80", "70", "+10"],
            ["Asha", "40", "60", "−20"],
            ["Ben", "60", "70", "−10"],
            ["Asha", "20", "60", "−40"],
          ]}
        />
        <p>
          Now the same work in Python. A <strong>DataFrame</strong> is pandas&apos; name for a table. A <strong>column</strong> is one named list of
          values, such as <code>spent</code>. The <strong>index</strong> is the set of row labels, here 0 to 4. You write <code>df[&quot;spent&quot;]</code>{" "}
          to take one column out of the table <code>df</code>.
        </p>
        <p>
          Two bits of writing to know. <code>import pandas as pd</code> loads the tool and gives it the short name <code>pd</code>. Curly braces{" "}
          {"{ }"} pair each column name with its list of values, which sits in square brackets [ ].
        </p>
        <p>This code builds the table, makes the two piles, and prints both kinds of answer.</p>
        <CodeBlock
          title="The shoe box in pandas"
          code={`import pandas as pd

df = pd.DataFrame({
    "name": ["Asha", "Ben", "Asha", "Ben", "Asha"],
    "spent": [120, 80, 40, 60, 20],
})

piles = df.groupby("name")["spent"]          # one pile of 'spent' per name
print(piles.agg(["sum", "mean", "count"]))   # one line per pile
df["usual"] = piles.transform("mean")        # one value per bill
df["diff"] = df["spent"] - df["usual"]
print(df)`}
          output={`      sum  mean  count
name                  
Asha  180  60.0      3
Ben   140  70.0      2
   name  spent  usual  diff
0  Asha    120   60.0  60.0
1   Ben     80   70.0  10.0
2  Asha     40   60.0 -20.0
3   Ben     60   70.0 -10.0
4  Asha     20   60.0 -40.0`}
        />
        <p>
          <strong>In words:</strong> <code>agg</code> gives 180, 60.0 and 3 for Asha, and 140, 70.0 and 2 for Ben. <code>transform</code> writes 60.0
          or 70.0 beside every bill. <code>mean</code> means average. The <code>.0</code> shows a number that can have decimals.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Making one pile per person", "split"],
            ["Working out a number for each pile", "apply (also: aggregate)"],
            ["Putting the answers into one new table", "combine"],
            ["One line per pile", "agg"],
            ["One value for every bill", "transform"],
          ]}
        />
      </Section>

      <Section id="loc-iloc" title="Selecting: loc vs iloc" eyebrow="Basics">
        <p>
          In a queue with name tags, you can call “Ben” or “the second person”. A row has the same two addresses: its <strong>label</strong> in the
          index, and its <strong>position</strong>, counting 0, 1, 2.
        </p>
        <p>
          <code>.loc</code> finds rows by label. <code>.iloc</code> finds rows by position. Inside the brackets, <code>a:b</code> means “from a to b”,
          and this is called a <strong>slice</strong>. A label slice includes b. A position slice stops before b. A comma, as in{" "}
          <code>df.loc[rows, columns]</code>, separates which rows from which columns.
        </p>
        <p>Click an example below and watch which cells light up.</p>
        <SelectorPlayground />
        <CompareTable
          head={["", ".loc[...]", ".iloc[...]"]}
          rows={[
            ["Finds rows by", "Label ('ben', a date, 42)", "Position 0, 1, 2 …"],
            ["Slice a:b", "Includes b", "Stops before b, like a Python list"],
            ["Takes True/False lists", "Yes, also a True/False column (matched by label)", "A plain True/False array, but not a column with labels"],
            ["Asking for something missing", "KeyError", "IndexError (for one position)"],
            ["What you get back", "One value, one column or row (Series), or a table", "The same"],
          ]}
        />
        <p>
          A <strong>Series</strong> is one column or row, with labels. An <strong>array</strong> is a list of values without labels. The two Error
          names are Python&apos;s “not found” messages.
        </p>
        <QuickCheck
          question={
            <>
              <code>df</code> has the default labels 0, 1, …, 5. How many rows do <code>df.loc[1:3]</code> and <code>df.iloc[1:3]</code> return?
            </>
          }
          options={["2 and 2", "3 and 2", "2 and 3", "3 and 3"]}
          answer={1}
          explanation={
            <>
              <code>loc</code> reads 1 and 3 as <em>labels</em> and includes label 3, so you get rows 1, 2, 3. <code>iloc</code> reads them as
              positions and stops before 3, so you get rows 1, 2. Here labels and positions look the same. After a sort or a filter they no longer do.
            </>
          }
        />
      </Section>

      <Section id="masks" title="Boolean masks: keep the rows that pass" eyebrow="Basics">
        <p>
          To find the big bills, you go down the list and put a tick or a cross on each one. Then you keep the ticked ones. Pandas does the same: a
          test such as <code>df[&quot;salary&quot;] &gt; 100</code> gives True or False for every row. This column of ticks is a{" "}
          <strong>boolean mask</strong>. Writing <code>df[mask]</code> keeps the True rows.
        </p>
        <p>
          To join two tests, use <code>&amp;</code> for “and”, <code>|</code> for “or” and <code>~</code> for “not”. Put round brackets around every
          test. Move the controls below and watch which rows stay.
        </p>
        <BooleanMaskLab />
        <p>This code filters a small staff table four ways, then fills in one missing salary.</p>
        <CodeBlock
          title="Common filters"
          code={`import pandas as pd

df = pd.DataFrame({
    "name":   ["ana", "ben", "cai", "dev", "eva", "fin"],
    "dept":   ["eng", "ops", "eng", "sales", "ops", "eng"],
    "salary": [120, 85, 135, 70, None, 110],
    "years":  [5, 3, 8, 2, 6, 1],
})

big_eng = df[(df["salary"] > 100) & (df["dept"] == "eng")]
mid = df[df["dept"].isin(["eng", "ops"]) & df["years"].between(3, 6)]
same = df.query("salary > 100 and dept == 'eng'")

df.loc[df["salary"].isna(), "salary"] = 0   # change cells with ONE .loc
print(big_eng["name"].tolist())
print(mid["name"].tolist())
print(same["name"].tolist())
print(df.loc[4, "salary"])`}
          highlightLines={[14]}
          output={`['ana', 'cai', 'fin']
['ana', 'ben', 'eva']
['ana', 'cai', 'fin']
0.0`}
        />
        <p>
          <strong>In words:</strong> <code>==</code> asks “equal?”, while <code>=</code> stores a value. <code>isin</code> means “is one of these”.{" "}
          <code>between(3, 6)</code> includes 3 and 6. <code>query</code> takes the test as text, so <code>and</code> works there. eva&apos;s salary was{" "}
          <code>None</code> (no value), so it becomes 0.0.
        </p>
        <Trap
          title="“two pairs of brackets in a row can change the table”"
          wrong={'df[df["years"] > 4]["salary"] = 0 looks like it sets those salaries to 0.'}
          right={'df.loc[df["years"] > 4, "salary"] = 0 changes df. One step, one .loc.'}
          why="The first brackets can build a new, separate copy. The 0 lands on that copy, which is then thrown away."
        />
        <Callout kind="note" title="Going deeper: the warning you may see">
          <p>
            This is called <em>chained assignment</em>. Older pandas warns with <code>SettingWithCopyWarning</code>. Under a rule called
            Copy-on-Write (the default from pandas 3.0), it never changes <code>df</code>.
          </p>
        </Callout>
      </Section>

      <Section id="split-apply-combine" title="What groupby actually does" eyebrow="Core">
        <p>
          <code>df.groupby(&quot;dept&quot;)</code> alone adds nothing. It only notes which rows belong to which pile. This is called{" "}
          <strong>lazy</strong>. The value that names a pile, here the department, is the <strong>key</strong>.
        </p>
        <p>
          Then three steps happen: <strong>split</strong> the rows by key, <strong>apply</strong> a calculation to each pile, and{" "}
          <strong>combine</strong> the answers. (Hadley Wickham, a statistician, made this name popular.) The table below has 8 people. One salary is
          missing, shown as <strong>NaN</strong>, which means a blank cell.
        </p>
        <CompareTable
          head={["name", "dept", "salary", "years"]}
          rows={[
            ["ana", "eng", "120", "5"],
            ["ben", "ops", "85", "3"],
            ["cai", "eng", "135", "8"],
            ["dev", "sales", "70", "2"],
            ["eva", "ops", "NaN", "6"],
            ["fin", "eng", "110", "1"],
            ["gus", "sales", "95", "7"],
            ["hal", "ops", "90", "4"],
          ]}
        />
        <p>Step through the figure and watch the rows move into piles.</p>
        <SplitApplyCombine />
        <p>This code asks for three answers per department and names each new column.</p>
        <CodeBlock
          title="Named aggregation: you choose the column names"
          code={`import pandas as pd

df = pd.DataFrame({
    "name":   ["ana", "ben", "cai", "dev", "eva", "fin", "gus", "hal"],
    "dept":   ["eng", "ops", "eng", "sales", "ops", "eng", "sales", "ops"],
    "salary": [120, 85, 135, 70, None, 110, 95, 90],
    "years":  [5, 3, 8, 2, 6, 1, 7, 4],
})

summary = df.groupby("dept").agg(
    n=("name", "size"),
    avg_salary=("salary", "mean"),
    max_years=("years", "max"),
)
print(summary)`}
          output={`       n  avg_salary  max_years
dept                           
eng    3  121.666667          8
ops    3   87.500000          6
sales  2   82.500000          7`}
        />
        <p>
          <strong>In words:</strong> each line reads <code>new_name=(column, calculation)</code>. So <code>n</code> is the number of rows in the pile,
          3 for eng. <code>avg_salary</code> for ops is (85 + 90) ÷ 2 = 87.5, because the blank is left out.
        </p>
        <QuickCheck
          question={
            <>
              The ops pile has salaries 85, NaN and 90. What do <code>count()</code> and <code>size()</code> return for it?
            </>
          }
          options={["3 and 3", "2 and 3", "3 and 2", "2 and 2"]}
          answer={1}
          explanation={
            <>
              <code>count</code> counts the filled cells: 2. <code>size</code> counts the rows: 3, blank or not. On a whole table,{" "}
              <code>groupby(...).count()</code> gives a count for each column, while <code>size()</code> gives one number per pile.
            </>
          }
        />
        <Callout kind="tip" title="Useful switches">
          <p>
            <code>as_index=False</code> keeps the key as an ordinary column, which helps before joining tables. <code>sort=False</code> lists piles in
            the order they first appear and skips the sorting. A list of keys, <code>groupby([&quot;dept&quot;, &quot;level&quot;])</code>, makes piles
            for each pair. The result has two-part labels (a <strong>MultiIndex</strong>), and <code>.unstack()</code> spreads it into a grid.
          </p>
        </Callout>
      </Section>

      <Section id="agg-transform" title="agg, transform, apply, filter" eyebrow="Advanced">
        <p>
          After the split, four commands are on offer. They differ in how many rows come back. “Show each salary next to the department average”
          needs <code>transform</code>.
        </p>
        <p>Pick each method in the figure and count the rows that come out.</p>
        <AggTransformCompare />
        <CompareTable
          head={["Method", "Your function gets", "It must return", "What you get"]}
          rows={[
            [<code key="a">agg</code>, "Each pile’s column(s)", "One value per column", "One row per pile, keys as labels"],
            [<code key="t">transform</code>, "Each pile’s column(s)", "One value (copied to all rows) or one per row", "Same labels as the input"],
            [<code key="ap">apply</code>, "Each whole pile", "Anything", "Depends on what you return"],
            [<code key="f">filter</code>, "Each pile as a table", "One True or False", "The original rows of the piles that pass"],
          ]}
        />
        <p>This code adds three columns beside every person, then finds the top two earners in each department.</p>
        <CodeBlock
          title="transform in practice"
          code={`import pandas as pd

df = pd.DataFrame({
    "name":   ["ana", "ben", "cai", "dev", "eva", "fin", "gus", "hal"],
    "dept":   ["eng", "ops", "eng", "sales", "ops", "eng", "sales", "ops"],
    "salary": [120, 85, 135, 70, None, 110, 95, 90],
})

g = df.groupby("dept")["salary"]
df["vs_avg"] = (df["salary"] - g.transform("mean")).round(2)
df["share"] = (df["salary"] / g.transform("sum")).round(2)
df["rank"] = g.rank(ascending=False)     # 1 = highest in the pile
print(df)

top2 = df.sort_values("salary", ascending=False).groupby("dept").head(2)
print(top2[["name", "dept", "salary"]])`}
          highlightLines={[10]}
          output={`  name   dept  salary  vs_avg  share  rank
0  ana    eng   120.0   -1.67   0.33   2.0
1  ben    ops    85.0   -2.50   0.49   2.0
2  cai    eng   135.0   13.33   0.37   1.0
3  dev  sales    70.0  -12.50   0.42   2.0
4  eva    ops     NaN     NaN    NaN   NaN
5  fin    eng   110.0  -11.67   0.30   3.0
6  gus  sales    95.0   12.50   0.58   1.0
7  hal    ops    90.0    2.50   0.51   1.0
  name   dept  salary
2  cai    eng   135.0
0  ana    eng   120.0
6  gus  sales    95.0
7  hal    ops    90.0
1  ben    ops    85.0
3  dev  sales    70.0`}
        />
        <p>
          <strong>In words:</strong> the eng average is 121.67, so ana&apos;s <code>vs_avg</code> is −1.67. ana&apos;s <code>share</code> is 120 ÷ 365 =
          0.33. eva has no salary, so those cells stay blank. <code>head(2)</code> keeps the first two rows of each sorted pile.
        </p>
        <Callout kind="tip" title="Use the built-in names first">
          <p>
            Ready-made names such as <code>&quot;mean&quot;</code>, <code>&quot;sum&quot;</code>, <code>rank</code>, <code>cumsum</code> (running
            total) and <code>head</code> run in fast built-in code, over all piles together. <code>apply(lambda …)</code> runs your Python function
            once per pile. A <strong>lambda</strong> is a small function with no name. With many small piles, this can be 10 to 100 times slower.
          </p>
        </Callout>
      </Section>

      <Section id="missing-data" title="Blank cells in groupby" eyebrow="Advanced">
        <p>
          A blank cell is like a torn-off amount. Sums and averages usually skip it. <code>NaN &gt; 100</code> is False (only <code>!=</code>, “not
          equal”, gives True). A row with a blank <em>key</em> joins no pile. So your numbers can change without any warning.
        </p>
        <p>Click a number below to blank it out, and watch the answers.</p>
        <NaNAggregations />
        <SubHeading>A blank in the key</SubHeading>
        <p>This code sums values by key, where one key is missing.</p>
        <CodeBlock
          code={`import pandas as pd

k = pd.DataFrame({"k": ["a", None, "a", "b"], "v": [1, 2, 3, 4]})
print(k.groupby("k")["v"].sum())
print(k.groupby("k", dropna=False)["v"].sum())`}
          output={`k
a    4
b    4
Name: v, dtype: int64
k
a      4
b      4
NaN    2
Name: v, dtype: int64`}
        />
        <p>
          <strong>In words:</strong> the row with key <code>None</code> and value 2 vanishes in the first result. <code>dropna=False</code> means “do
          not drop blanks”, so it gets its own pile. <code>dtype: int64</code> says the values are whole numbers.
        </p>
        <Trap
          title="“a pile with no data has a blank total”"
          wrong="All sales in a region are blank, sum() shows 0.0, so the report says “zero sales”."
          right="Use sum(min_count=1): it stays blank unless at least 1 value is filled."
          why="The sum of nothing is 0, while the average of nothing is NaN. Check df.isna().sum(), the number of blanks per column, before you add up."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "What are the three steps of groupby?", back: "Split the rows into one pile per key, apply a calculation to each pile, combine the answers." },
            { front: "agg or transform: which keeps every row?", back: "transform: one value per input row. agg gives one row per pile." },
            { front: "loc vs iloc: which slice includes the end?", back: "loc (labels) includes it. iloc (positions) stops before it." },
            { front: "Why wrap each test in ( ) when you use & or |?", back: "& and | are done before > and ==. Without brackets Python joins the wrong things and fails." },
            { front: "Why does df[mask]['col'] = 0 not change df?", back: "The first brackets can make a copy, and the 0 goes to the copy. Use df.loc[mask, 'col'] = 0." },
            { front: "Does count() include blank cells?", back: "No. count() counts filled cells. size() counts all rows in the pile." },
            { front: "All values in a pile are blank. Is the sum blank?", back: "No, it is 0 (the mean is NaN). Use sum(min_count=1) to keep it blank." },
            { front: "Bills: Asha 120, 40, 20. Ben 80, 60. Averages?", back: "Asha 180 ÷ 3 = 60. Ben 140 ÷ 2 = 70. Ben's average is higher, though Asha's total is bigger." },
          ]}
        />
        <Connections
          items={[
            { href: "/python/pandas-merge-reshape", title: "Merge and reshape", why: "Join a per-pile table back onto the rows, or spread it into a grid." },
            { href: "/sql/group-by-having", title: "GROUP BY and HAVING", why: "The same piles in a database. HAVING keeps or drops whole piles, like filter." },
            { href: "/sql/window-functions", title: "Window functions", why: "The database version of transform: an answer for the pile, written beside every row." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "loc = labels, iloc = positions", body: "loc slices include the end; iloc slices stop before it." },
            { title: "Masks", body: "Use &, |, ~ with brackets, not and/or. A blank compares False, so ~(s > t) is not the same as s <= t." },
            { title: "Change cells with one .loc", body: "df.loc[mask, col] = v. Writing df[mask][col] = v changes a copy." },
            { title: "groupby waits", body: "Split by key, apply, combine. Keys become row labels." },
            { title: "Pick by shape", body: "agg: one row per pile. transform: one per input row. filter: whole piles. apply: anything." },
            { title: "Blanks", body: "count ≠ size. All-blank sum is 0. Blank keys need dropna=False." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What's the difference between loc and iloc?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> <code>loc</code> picks by name, <code>iloc</code> picks by place in line.
                </p>
                <p>
                  <code>loc</code> uses index labels and column names. <code>iloc</code> uses whole-number positions. Label slices include the end (
                  <code>df.loc[&quot;a&quot;:&quot;c&quot;]</code> includes “c”). Position slices stop before it, like Python lists.{" "}
                  <code>loc</code> also takes a True/False column, matched by label.
                </p>
                <p>
                  The trap: after a sort or filter, number labels no longer match positions. Then <code>df.loc[0]</code> is the row <em>labelled</em>{" "}
                  0, which may be anywhere.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "In a groupby, what's the difference between count() and size()?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> <code>size</code> counts rows, <code>count</code> counts filled cells.
                </p>
                <p>
                  <code>size()</code> gives one number per pile and includes rows with blanks. <code>count()</code> counts non-blank values, for each
                  column. They differ when that column has blanks.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Add a column with each employee's salary minus their department's average salary.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> use <code>transform</code>, which gives the department average on every row.
                </p>
                <p>
                  <code>df[&quot;diff&quot;] = df[&quot;salary&quot;] - df.groupby(&quot;dept&quot;)[&quot;salary&quot;].transform(&quot;mean&quot;)</code>.
                  The result has the same row labels as <code>df</code>, so you can subtract directly.
                </p>
                <p>
                  <code>agg</code> gives one row per department. You would have to merge (join) it back on <code>dept</code>. That is more code and an
                  easy place for a mistake.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "Why does df[(df.a > 1) and (df.b < 3)] raise an error, and what's the fix?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> <code>and</code> wants one True or False, but a column holds many.
                </p>
                <p>
                  <code>and</code> asks each side for a single truth value (<code>bool()</code>). A column with many values has none, so pandas raises
                  “The truth value of a Series is ambiguous”. Use <code>&amp;</code>, which works row by row:{" "}
                  <code>df[(df.a &gt; 1) &amp; (df.b &lt; 3)]</code>. Keep the brackets, because <code>&amp;</code> is done before <code>&gt;</code>{" "}
                  and <code>&lt;</code>. (<code>df.a</code> is a short way to write <code>df[&quot;a&quot;]</code>.)
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "What is SettingWithCopyWarning and how do you avoid it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> it warns that your change may land on a copy, not on your table.
                </p>
                <p>
                  It flags <code>df[df.x &gt; 0][&quot;y&quot;] = 1</code>. The first brackets may return a copy, so <code>df</code> may stay the same.
                  Write <code>df.loc[df.x &gt; 0, &quot;y&quot;] = 1</code> instead. If you want a separate smaller table to change, add{" "}
                  <code>.copy()</code>. Under Copy-on-Write (default in pandas 3.0), the two-step version never changes the original.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How does groupby treat missing values?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> blank values are skipped, and rows with a blank key are dropped.
                </p>
                <p>
                  In the values, calculations skip NaN (<code>skipna=True</code>). So <code>mean</code> divides by the number of filled cells, and{" "}
                  <code>count</code> leaves blanks out. An all-blank pile sums to 0 unless you pass <code>min_count=1</code>. In the keys, pass{" "}
                  <code>dropna=False</code> to keep blank keys as their own pile.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Return the top 3 rows by revenue within each region. Give two approaches and compare them.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> sort once and take the first 3 of each region, or run a function on each region.
                </p>
                <p>
                  Fast: <code>df.sort_values(&quot;revenue&quot;, ascending=False).groupby(&quot;region&quot;).head(3)</code>. One sort and a cheap
                  count per pile, all in built-in code. Same rows:{" "}
                  <code>df[df.groupby(&quot;region&quot;)[&quot;revenue&quot;].rank(method=&quot;first&quot;, ascending=False) &lt;= 3]</code>, in the
                  original order.
                </p>
                <p>
                  Flexible: <code>df.groupby(&quot;region&quot;).apply(lambda g: g.nlargest(3, &quot;revenue&quot;))</code>. It calls Python once per
                  region and adds the region as an extra label level. Fine for a few piles, slow for many. Say how ties are handled (
                  <code>method=</code> in <code>rank</code>, <code>keep=</code> in <code>nlargest</code>).
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A groupby().apply on 2 million rows and 500,000 groups takes minutes. How do you speed it up?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> stop calling your own Python function half a million times.
                </p>
                <p>
                  Use built-in group operations (<code>agg</code> with names, <code>transform</code>, <code>cumsum</code>, <code>rank</code>,{" "}
                  <code>shift</code>). They run in compiled code (Cython) over all piles together. Rewrite your own logic as whole-column maths on{" "}
                  <code>transform</code> results.
                </p>
                <p>
                  Turn text keys into the <code>category</code> type, which stores each name once. Pass <code>observed=True</code> so unused
                  categories make no empty piles. Use <code>sort=False</code> if order does not matter. If the logic cannot be written that way, try
                  Numba (compiles Python) or move the job to Polars or DuckDB (faster table tools).
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
