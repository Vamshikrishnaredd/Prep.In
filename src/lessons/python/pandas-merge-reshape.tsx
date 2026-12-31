import Link from "next/link";
import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ConcatVisualizer, JoinVisualizer, ManyToManyBlowup, ReshapeAnimator } from "./widgets/pandas-merge-reshape";

/** Three friends, three food orders, and a line from a friend to each of their orders. */
function TwoListsPicture() {
  const friends = [
    ["Asha", 36],
    ["Ben", 72],
    ["Chitra", 108],
  ] as const;
  const orders = [
    ["Asha: tea", 24],
    ["Asha: dosa", 60],
    ["Dev: idli", 108],
  ] as const;
  return (
    <svg
      viewBox="0 0 240 144"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="A list of friends beside a list of orders. Two lines join Asha to Asha's two orders. Ben, Chitra and Dev have no line."
    >
      <line x1={80} y1={36} x2={146} y2={24} stroke="#4f46e5" strokeWidth={2.5} />
      <line x1={80} y1={36} x2={146} y2={60} stroke="#4f46e5" strokeWidth={2.5} />
      {friends.map(([name, y]) => (
        <g key={name}>
          <rect x={10} y={y - 12} width={70} height={24} rx={5} fill="#ffffff" stroke="#a1a1aa" />
          <text x={45} y={y + 4} fontSize={11} textAnchor="middle" fill="#18181b">
            {name}
          </text>
        </g>
      ))}
      {orders.map(([label, y]) => (
        <g key={label}>
          <rect x={146} y={y - 12} width={84} height={24} rx={5} fill="#ffffff" stroke="#a1a1aa" />
          <text x={188} y={y + 4} fontSize={11} textAnchor="middle" fill="#18181b">
            {label}
          </text>
        </g>
      ))}
      <text x={45} y={138} fontSize={10} textAnchor="middle" fill="#52525b">
        friends
      </text>
      <text x={188} y={138} fontSize={10} textAnchor="middle" fill="#52525b">
        orders
      </text>
    </svg>
  );
}

export default function PandasMergeReshape() {
  return (
    <>
      <Lead>
        <p>
          You have a list of friends with their cities. You have a second list of food orders with names. Which city does each order go to? You
          match the two lists by name.
        </p>
        <p>
          <strong>pandas</strong> is a Python library for working with tables. It can match two tables like this, and it can change the shape of a
          table. Both can go wrong without any error message, so you will learn to count the lines.
        </p>
      </Lead>

      <BigIdea
        hook="To join two tables, pair up the rows that share a name. One name can pair more than once."
        because="Every matching left row meets every matching right row. Asha is on one line of friends and two lines of orders, so Asha gets two lines."
      >
        <TwoListsPicture />
      </BigIdea>

      <Section id="by-hand" title="Two lists on paper" eyebrow="Start here">
        <p>Here are the two lists:</p>
        <CompareTable head={["Friend", "City"]} rows={[["Asha", "Pune"], ["Ben", "Delhi"], ["Chitra", "Kochi"]]} />
        <CompareTable head={["Name", "Food"]} rows={[["Asha", "tea"], ["Asha", "dosa"], ["Dev", "idli"]]} />
        <QuickCheck
          kind="predict"
          question="Put the lists side by side. Keep only the names that are on both lists. How many lines do you get?"
          options={["1", "2", "3", "6"]}
          answer={1}
          explanation="2 lines. Only Asha is on both lists. But Asha ordered twice, so Asha gets one line for tea and one for dosa."
        />
        <p>You also have to decide what happens to a name with no partner. There are four choices:</p>
        <CompareTable
          head={["You keep", "Lines you get", "Count"]}
          rows={[
            ["Names on both lists", "Asha tea, Asha dosa", "2"],
            ["Every friend", "Asha twice, Ben (no food), Chitra (no food)", "4"],
            ["Every order", "Asha twice, Dev (no city)", "3"],
            ["Everything", "Asha twice, Ben, Chitra, Dev", "5"],
          ]}
        />
        <p>Now the same thing in code. The square brackets hold lists. The curly braces hold pairs of a column name and its values.</p>
        <p>
          <code>pd.DataFrame</code> builds a table. <code>merge</code> matches two tables, <code>on=</code> names the column to match, and{" "}
          <code>how=</code> picks what to keep. This sample keeps every friend.
        </p>
        <CodeBlock
          title="Keep every friend"
          code={`import pandas as pd

friends = pd.DataFrame({"name": ["Asha", "Ben", "Chitra"],
                        "city": ["Pune", "Delhi", "Kochi"]})
orders = pd.DataFrame({"name": ["Asha", "Asha", "Dev"],
                       "food": ["tea", "dosa", "idli"]})

print(friends.merge(orders, on="name", how="left"))`}
          output={`     name   city  food
0    Asha   Pune   tea
1    Asha   Pune  dosa
2     Ben  Delhi   NaN
3  Chitra  Kochi   NaN`}
        />
        <p>
          <strong>In words:</strong> <code>friends</code> is written first, so it is the “left” table. Asha gets two lines. Ben and Chitra stay,
          with <code>NaN</code> (a blank) under food. The numbers 0 to 3 are row labels that pandas adds.
        </p>
        <p>
          The same marks can also be written in two ways. In the first, each line holds one fact: one person, one subject, one mark.
        </p>
        <CompareTable head={["Name", "Subject", "Marks"]} rows={[["Asha", "maths", "80"], ["Asha", "physics", "70"], ["Ben", "maths", "60"], ["Ben", "physics", "90"]]} />
        <p>In the second, each person has one line, and each subject has its own column. The four numbers are the same.</p>
        <CompareTable head={["Name", "maths", "physics"]} rows={[["Asha", "80", "70"], ["Ben", "60", "90"]]} />
        <p>
          <code>pivot</code> turns the first shape into the second. You tell it what becomes the rows, the columns and the cells.{" "}
          <code>melt</code> turns it back.
        </p>
        <CodeBlock
          title="The same marks, two shapes"
          code={`import pandas as pd

long = pd.DataFrame({"name": ["Asha", "Asha", "Ben", "Ben"],
                     "subject": ["maths", "physics", "maths", "physics"],
                     "marks": [80, 70, 60, 90]})

wide = long.pivot(index="name", columns="subject", values="marks")
print(wide)

back = wide.reset_index().melt(id_vars="name", value_name="marks")
print(back)`}
          output={`subject  maths  physics
name                   
Asha        80       70
Ben         60       90
   name  subject  marks
0  Asha    maths     80
1   Ben    maths     60
2  Asha  physics     70
3   Ben  physics     90`}
        />
        <p>
          <strong>In words:</strong> <code>pivot</code> gives one row each to Asha and Ben. <code>reset_index()</code> turns the row labels (the
          names) back into a normal column. <code>id_vars=&quot;name&quot;</code> says “keep this column”. <code>melt</code> then lists all maths
          marks first and all physics marks next.
        </p>

        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A table", "DataFrame"],
            ["Putting two lists side by side", "merge, or join"],
            ["The column you match on (name)", "key"],
            ["A blank cell", "NaN"],
            ["Names on both lists only", "inner join"],
            ["Every friend (first table)", "left join"],
            ["Every order (second table)", "right join"],
            ["Everything", "outer join"],
            ["One line per fact", "long table"],
            ["One line per person", "wide table"],
          ]}
        />
      </Section>

      <Section id="joins" title="Joins: which rows survive" eyebrow="Basics">
        <p>
          <code>merge</code> does what <Link href="/sql/joins" className="text-indigo-700 underline">JOIN</Link> does in SQL, the language of
          databases. Every left row meets every right row with the same key.
        </p>
        <p>
          <code>how=</code> only decides about rows with <em>no</em> partner. <strong>inner</strong> drops them. <strong>left</strong>,{" "}
          <strong>right</strong> and <strong>outer</strong> keep some or all, with NaN on the empty side. The default is <code>inner</code>.
        </p>
        <p>
          In the figure, the tables are customers and orders, matched on a customer number, <code>cust_id</code>. Try each <code>how</code> and
          watch which rows fade.
        </p>
        <JoinVisualizer />
        <QuickCheck
          question={
            <>
              <code>customers</code> has 4 rows, and no <code>cust_id</code> repeats in it. You run{" "}
              <code>customers.merge(orders, on=&quot;cust_id&quot;, how=&quot;left&quot;)</code>. How many rows can the result have?
            </>
          }
          options={["Exactly 4, a left join keeps the left table's size", "At most 4", "At least 4, possibly more", "Any number, possibly fewer than 4"]}
          answer={2}
          explanation={
            <>
              A left join never drops a left row, so you get at least 4. A customer with 2 or more orders appears once per order. Ben does this
              above, giving 5 rows. If a left join added rows, a key repeats in the right table.
            </>
          }
        />
        <Trap
          title="“a left join keeps the number of rows”"
          wrong="3 friends go in, so 3 lines come out."
          right="Asha has 2 orders, so 3 friends give 4 lines. Count the rows before and after."
          why="A left join promises that no left row is lost. It does not promise that no left row is copied."
        />
        <p>
          The next sample shows everyday tricks. <code>indicator=True</code> adds a column <code>_merge</code> that says where each row came from.
          An <strong>anti-join</strong> means “friends with no order”.
        </p>
        <CodeBlock
          title="Join recipes"
          code={`import pandas as pd

friends = pd.DataFrame({"name": ["Asha", "Ben", "Chitra"],
                        "city": ["Pune", "Delhi", "Kochi"]})
orders = pd.DataFrame({"name": ["Asha", "Asha", "Dev"],
                       "food": ["tea", "dosa", "idli"]})

m = friends.merge(orders, on="name", how="left", indicator=True)
print(m)

# anti-join, two ways: friends with no order
print(m[m["_merge"] == "left_only"][["name", "city"]])
print(friends[~friends["name"].isin(orders["name"])])

# the key has a different name in the second table
o2 = orders.rename(columns={"name": "buyer"})
print(friends.merge(o2, left_on="name", right_on="buyer"))

# both tables have a column called "score"
a = pd.DataFrame({"k": [1, 2], "score": [10, 20]})
b = pd.DataFrame({"k": [1, 2], "score": [30, 40]})
print(a.merge(b, on="k", suffixes=("_a", "_b")))`}
          highlightLines={[12, 13]}
          output={`     name   city  food     _merge
0    Asha   Pune   tea       both
1    Asha   Pune  dosa       both
2     Ben  Delhi   NaN  left_only
3  Chitra  Kochi   NaN  left_only
     name   city
2     Ben  Delhi
3  Chitra  Kochi
     name   city
1     Ben  Delhi
2  Chitra  Kochi
   name  city buyer  food
0  Asha  Pune  Asha   tea
1  Asha  Pune  Asha  dosa
   k  score_a  score_b
0  1       10       30
1  2       20       40`}
        />
        <p>
          <strong>In words:</strong> Ben and Chitra are marked <code>left_only</code>, so they never ordered. In <code>m[...]</code>, the square
          brackets keep the rows where the test is true. <code>isin</code> asks “is this name in that column?”, and <code>~</code> means “not”.{" "}
          <code>suffixes</code> adds endings to the two <code>score</code> columns. Without it, pandas uses <code>_x</code> and <code>_y</code>.
        </p>
        <Callout kind="note" title="Going deeper: order, decimals and blank keys">
          <p>
            An inner join keeps the key order of the left table. Left and right joins keep the order of their own side. An outer join sorts the
            keys.
          </p>
          <p>
            NaN is stored as a decimal number. So a column of whole numbers that gets a NaN turns into decimals (<code>float64</code>). Also,
            pandas matches a blank key with another blank key. SQL does not do that.
          </p>
        </Callout>
      </Section>

      <Section id="many-to-many" title="Duplicate keys and validate=" eyebrow="Core">
        <p>
          Suppose one name is on 2 lines of the first table and 3 lines of the second. Each of the 2 meets each of the 3. That makes 6 lines.
        </p>
        <Formula
          label="Rows of an inner join"
          tex={String.raw`\text{rows}=\sum_{k} n_L(k)\times n_R(k)`}
          where={[
            [String.raw`k`, "one key value, such as the name Asha"],
            [String.raw`n_L(k)`, "how many left rows have that key"],
            [String.raw`n_R(k)`, "how many right rows have that key"],
            [String.raw`\sum_k`, "add this up over all the keys"],
          ]}
        >
          <strong>In words:</strong> for each name, multiply its two counts, then add. Asha gives 1 × 2 = 2. Ben and Chitra give 1 × 0 = 0, and Dev
          gives 0 × 1 = 0. The total is 2. Left, right and outer joins then add the unmatched rows they keep.
        </Formula>
        <p>
          If the key does not repeat on one side, the join is <strong>one-to-many</strong> and safe. If it repeats on both sides, it is{" "}
          <strong>many-to-many</strong>. That is rarely what you meant, and the result can be huge.
        </p>
        <p>In the figure, raise the two counts for key a. Then pick a <code>validate=</code> rule and see whether it stops the join.</p>
        <ManyToManyBlowup />
        <p>
          <code>validate=</code> states what you expect, and pandas checks it. <code>&quot;many_to_one&quot;</code> means: the key must not repeat
          in the second table. <code>try</code> and <code>except</code> catch the error, so that the program goes on.
        </p>
        <CodeBlock
          title="State what you expect; pandas checks it"
          code={`import pandas as pd

friends = pd.DataFrame({"name": ["Asha", "Ben", "Chitra"],
                        "city": ["Pune", "Delhi", "Kochi"]})
orders = pd.DataFrame({"name": ["Asha", "Asha", "Dev"],
                       "food": ["tea", "dosa", "idli"]})

print(orders.merge(friends, on="name", how="left",
                   validate="many_to_one"))

try:
    friends.merge(orders, on="name", validate="many_to_one")
except pd.errors.MergeError:
    print("MergeError: a name repeats in orders")

# check before you join
print(friends["name"].is_unique, orders["name"].is_unique)
print(orders["name"].value_counts())`}
          highlightLines={[9]}
          output={`   name  food  city
0  Asha   tea  Pune
1  Asha  dosa  Pune
2   Dev  idli   NaN
MergeError: a name repeats in orders
True False
name
Asha    2
Dev     1
Name: count, dtype: int64`}
        />
        <p>
          <strong>In words:</strong> the first merge passes, because no name repeats in <code>friends</code>. The second fails, because Asha is
          twice in <code>orders</code>. <code>is_unique</code> asks “no repeats?”, and <code>value_counts()</code> counts each name.
        </p>
        <Callout kind="tip">
          <p>
            In an interview, say the check out loud: “Before merging I confirm that the key does not repeat on the lookup side, and I pass{" "}
            <code>validate</code>. After merging I compare <code>len()</code> (the row count) before and after, and look at{" "}
            <code>_merge.value_counts()</code>.”
          </p>
        </Callout>
      </Section>

      <Section id="reshape" title="Long vs wide: pivot, pivot_table, melt" eyebrow="Core">
        <p>
          A <strong>long</strong> table has one row per fact (name, subject, marks). Grouping, charting libraries and models usually want this
          shape. It is often called <strong>tidy</strong>.
        </p>
        <p>
          A <strong>wide</strong> table has one row per thing and one column per kind of value. People read it easily. A model can also use it as a{" "}
          <strong>feature matrix</strong> (one row per example, one column per input).
        </p>
        <p>
          The figure uses temperatures in two cities. Press <strong>pivot</strong>, then <strong>melt</strong> or <strong>stack</strong>, and watch
          the order of the numbers. Then try the missing and duplicate data.
        </p>
        <ReshapeAnimator />
        <p>
          Some words for the table below. The <strong>index</strong> is the set of row labels. An index with two levels, such as name then subject,
          is a <strong>MultiIndex</strong>. A <strong>Series</strong> is a single column. To <strong>aggregate</strong> is to turn several values
          into one.
        </p>
        <CompareTable
          head={["Operation", "Direction", "What it does"]}
          rows={[
            [<code key="p">pivot</code>, "long → wide", "Only reshapes. Raises ValueError if a (row, column) pair repeats."],
            [<code key="pt">pivot_table</code>, "long → wide", "Reshapes and aggregates repeats (mean by default). margins=True adds totals."],
            [<code key="m">melt</code>, "wide → long", "Column names become values in a new column. New 0..n−1 index. Keeps NaN."],
            [<code key="s">stack</code>, "wide → long", "Column names move into the innermost index level. Gives a Series with a MultiIndex."],
            [<code key="u">unstack</code>, "long → wide", "The innermost index level moves out to the columns. It undoes stack."],
          ]}
        />
        <p>The next sample runs the other members of the family on the same marks.</p>
        <CodeBlock
          title="More ways to reshape the marks"
          code={`import pandas as pd

long = pd.DataFrame({"name": ["Asha", "Asha", "Ben", "Ben"],
                     "subject": ["maths", "physics", "maths", "physics"],
                     "marks": [80, 70, 60, 90]})

print(long.pivot_table(index="name", columns="subject",
                       values="marks", aggfunc="mean"))

s = long.set_index(["name", "subject"])["marks"]  # 2-level index
print(s.unstack())         # subjects become columns
print(s.unstack(level=0))  # names become columns
print(s.unstack().stack()) # and back to long`}
          output={`subject  maths  physics
name                   
Asha      80.0     70.0
Ben       60.0     90.0
subject  maths  physics
name                   
Asha        80       70
Ben         60       90
name     Asha  Ben
subject           
maths      80   60
physics    70   90
name  subject
Asha  maths      80
      physics    70
Ben   maths      60
      physics    90
dtype: int64`}
        />
        <p>
          <strong>In words:</strong> <code>aggfunc</code> says how to combine. Here it is the mean (average) of one mark each, so 80 shows as 80.0. <code>set_index</code> makes name
          and subject the row labels, and <code>[&quot;marks&quot;]</code> picks that column. <code>unstack()</code> moves the last level, subject,
          up into columns. <code>level=0</code> moves the first level, name, instead. The last line returns to one mark per row.
        </p>
        <QuickCheck
          question={
            <>
              <code>df.pivot(index=&quot;user&quot;, columns=&quot;day&quot;, values=&quot;clicks&quot;)</code> raises “Index contains duplicate
              entries, cannot reshape”. What is the right fix?
            </>
          }
          options={[
            "Call df.drop_duplicates() first, always",
            "Decide how repeats combine and use pivot_table(..., aggfunc='sum') (or fix the source data)",
            "Use melt instead",
            "Reset the index before pivoting",
          ]}
          answer={1}
          explanation={
            <>
              Some (user, day) pair occurs more than once, so one cell would need two values. It may be a bug in the data: then fix it there. If both
              rows are real, choose how to combine them. Clicks should be <em>added</em>, so <code>pivot_table(aggfunc=&quot;sum&quot;)</code>.{" "}
              <code>drop_duplicates</code> only removes fully identical rows, which may be real clicks.
            </>
          }
        />
        <p>
          With our marks: give Asha a second maths mark, 90. <code>pivot</code> refuses. <code>pivot_table</code> writes the mean of 80 and
          90, which is 85.
        </p>
      </Section>

      <Section id="concat" title="Stacking tables with concat" eyebrow="Advanced">
        <p>
          Sometimes you do not match anything. You put one list under another, like adding this month&apos;s sheet below last month&apos;s.{" "}
          <code>pd.concat</code> does that. It never matches on the values inside the cells.
        </p>
        <p>
          It takes a list of tables and glues them in one direction. <code>axis=0</code> (the default) puts them under each other and lines up
          column names. <code>axis=1</code> puts them side by side and lines up row labels.
        </p>
        <p>
          A place with nothing to line up gets NaN. With <code>join=&quot;inner&quot;</code>, columns or rows that are not in every table are left out
          instead. Stacked tables keep their old row labels, so labels can repeat. In the figure, switch <code>axis</code> and <code>join</code> and
          watch the red cells.
        </p>
        <ConcatVisualizer />
        <p>
          Three tools can combine tables. <code>join</code> is a short form of merge that matches on the row labels of the second table.
        </p>
        <CompareTable
          head={["", "merge", "join", "concat"]}
          rows={[
            ["Matches on", "Column values (or index)", "Index of the other table", "Labels on the other axis"],
            ["Default how", "inner", "left", "outer"],
            ["Typical use", "Database-style joins", "Quick lookups on an index", "Adding batches, side-by-side columns"],
            ["Repeated keys", "Every pair per key", "Every pair per key", "Kept as repeated labels"],
          ]}
        />
        <Trap
          title="“add each new piece with concat inside the loop”"
          wrong="result = pd.concat([result, piece]) on every turn of a loop."
          right="Append each piece to a plain list. After the loop, call pd.concat(pieces, ignore_index=True) once."
          why="Each call copies everything gathered so far. Twice as many pieces means about four times the work. (DataFrame.append was removed in pandas 2.0.)"
        />
        <SubHeading>Time-aware joins</SubHeading>
        <p>
          A shop sale happens at 10:00:09. The last price change was at 10:00:07. The two times are not equal, so a normal join finds nothing.
        </p>
        <p>
          <code>pd.merge_asof</code> takes the last row at or before each time. Below, trades (sales of a share) look up quotes (prices) for the
          same ticker (the share&apos;s short name).
        </p>
        <CodeBlock
          title="Match the latest earlier price"
          code={`import pandas as pd

trades = pd.DataFrame({
    "time": pd.to_datetime(["10:00:03", "10:00:09", "10:00:20"],
                           format="%H:%M:%S"),
    "ticker": ["ABC", "ABC", "ABC"], "qty": [5, 2, 7]})
quotes = pd.DataFrame({
    "time": pd.to_datetime(["10:00:01", "10:00:07"], format="%H:%M:%S"),
    "ticker": ["ABC", "ABC"], "price": [100, 102]})

r = pd.merge_asof(trades.sort_values("time"), quotes.sort_values("time"),
                  on="time", by="ticker", direction="backward",
                  tolerance=pd.Timedelta("5s"))
r["time"] = r["time"].dt.strftime("%H:%M:%S")
print(r)`}
          output={`       time ticker  qty  price
0  10:00:03    ABC    5  100.0
1  10:00:09    ABC    2  102.0
2  10:00:20    ABC    7    NaN`}
        />
        <p>
          <strong>In words:</strong> the trade at 10:00:03 takes the price from 10:00:01. The trade at 10:00:09 takes 102 from 10:00:07. At
          10:00:20 the last price is 13 seconds old. <code>tolerance</code> allows 5 seconds, so it gets NaN. Both tables must be sorted by time.
        </p>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Say each answer aloud before you flip the card.</p>
        <RecallCards
          cards={[
            { front: "How many rows does an inner join give?", back: "For each key, left count × right count. Then add these up over all keys." },
            { front: "What do inner, left, right and outer keep?", back: "inner: matches only. left: all left rows. right: all right rows. outer: all of both." },
            { front: "Which way do pivot and melt go?", back: "pivot: long → wide.\nmelt: wide → long." },
            { front: "Why can a left join add rows?", back: "A key repeats in the right table, so one left row meets several right rows." },
            { front: "Why does pivot raise an error when a pair repeats?", back: "One cell would need two values. pivot only reshapes. pivot_table combines them, by mean unless you choose." },
            { front: "Does a left join keep the row count of the left table?", back: "Not always. No left row is lost, but a row is copied for every extra match." },
            { front: "Does concat match rows by the values in a column?", back: "No. It lines up by labels: column names for axis=0, row labels for axis=1. To match values, use merge." },
            { front: "Asha: 1 row in friends, 2 in orders. Ben: 1 and 0. Left join rows?", back: "Asha gives 2 rows. Ben is kept with NaN: 1 row. Total 3." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/joins", title: "SQL joins", why: "The same four joins, written as database questions." },
            { href: "/python/pandas-groupby", title: "pandas groupby", why: "The piling and combining that pivot_table does for you." },
            { href: "/python/data-structures", title: "Data structures", why: "Matching by key is the same idea as looking up a dict." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Row count of a join", body: "Add up left count × right count over the keys. Then add the unmatched rows that left, right or outer keep." },
            { title: "Check every merge", body: "indicator=True and _merge.value_counts(). Compare len() before and after." },
            { title: "validate=", body: "one_to_one, one_to_many and many_to_one raise MergeError when a key repeats where it must not. many_to_many checks nothing." },
            { title: "NaN side effects", body: "Unmatched rows bring NaN, which turns int columns into float64." },
            { title: "pivot vs pivot_table", body: "pivot reshapes and fails on repeats. pivot_table combines them (mean by default)." },
            { title: "melt / stack", body: "Wide → long. melt goes column by column and keeps NaN. stack goes row by row into a MultiIndex." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain inner, left, right and outer joins.",
            a: (
              <>
                <p>
                  <strong>In short:</strong> they differ only in what happens to rows with no partner.
                </p>
                <p>
                  All four pair every matching left row with every matching right row. Inner drops unmatched rows from both sides. Left keeps
                  unmatched left rows, and right keeps unmatched right rows, with NaN in the other columns. Outer keeps both. In pandas, inner
                  keeps the left key order, left and right keep their side&apos;s order, and outer sorts the keys.
                </p>
              </>
            ),
          },
          {
            level: "Easy",
            q: "What's the difference between long and wide format, and how do you convert between them?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> long has one row per fact, wide has one row per thing.
                </p>
                <p>
                  Long: a column says which variable each value is, such as subject. Wide: each value of that variable gets its own column. Go long
                  → wide with <code>pivot</code>, <code>pivot_table</code> or <code>unstack</code>. Go wide → long with <code>melt</code> or{" "}
                  <code>stack</code>. Long suits groupby, plotting and storage. Wide suits reports and feature matrices.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "After a left join your table has more rows than before. Why, and what do you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> a key repeats in the right table.
                </p>
                <p>
                  Check with <code>right[&quot;key&quot;].duplicated().sum()</code> or <code>value_counts()</code>. Then decide. Remove the repeats if
                  they are errors. Summarize the right side to one row per key if you need a summary. Or join on a more exact key. Add{" "}
                  <code>validate=&quot;many_to_one&quot;</code>, so that next time it fails loudly.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "pivot vs pivot_table?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> <code>pivot</code> only reshapes, <code>pivot_table</code> can also combine repeats.
                </p>
                <p>
                  <code>pivot</code> needs each (index, column) pair once, or it raises ValueError. <code>pivot_table</code> groups by index and
                  columns and aggregates (mean by default). It also supports <code>fill_value</code> (what to put in blanks), <code>margins</code>{" "}
                  (totals) and several functions at once. Use <code>pivot</code> when a repeat would be a bug: the error is a free data check.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "How do you find customers who never placed an order?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> use an anti-join: keep the customers whose key is not in orders.
                </p>
                <p>
                  Write <code>customers[~customers.cust_id.isin(orders.cust_id)]</code>. Or do a left merge with <code>indicator=True</code> and keep{" "}
                  <code>_merge == &quot;left_only&quot;</code>. The <code>isin</code> version is shorter and never copies rows. The merge version also
                  works when the key is made of several columns.
                </p>
              </>
            ),
          },
          {
            level: "Medium",
            q: "When would you use concat instead of merge?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> use concat to stack tables, and merge to match rows by values.
                </p>
                <p>
                  Typical cases are monthly files with the same columns, or tables that share an index and go side by side. <code>concat</code>{" "}
                  lines up labels and ignores values. After <code>axis=0</code>, watch for repeated row labels (use <code>ignore_index=True</code> or{" "}
                  <code>keys=</code>, which tags each piece). With <code>axis=1</code>, watch for NaN from labels that do not match.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "Join each trade to the most recent quote for the same ticker. Equality joins return nothing. What do you do?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> use <code>merge_asof</code>, which takes the latest earlier row.
                </p>
                <p>
                  Write <code>pd.merge_asof(trades, quotes, on=&quot;time&quot;, by=&quot;ticker&quot;, direction=&quot;backward&quot;)</code>. Both
                  tables must be sorted by <code>time</code>. Each trade gets the last quote at or before its time. <code>tolerance=</code> turns old
                  quotes into NaN. <code>allow_exact_matches=False</code> ignores a quote at the very same instant. In a backtest (a test on past
                  data), this avoids using information from the future.
                </p>
              </>
            ),
          },
          {
            level: "Hard",
            q: "A merge of two 50-million-row tables runs out of memory. How do you approach it?",
            a: (
              <>
                <p>
                  <strong>In short:</strong> first check for repeated keys, then make both tables smaller.
                </p>
                <p>
                  A many-to-many key can make the result far larger than either input, so summarize or remove repeats first. Keep only the columns you
                  need. Use smaller number types, and turn text keys into <code>category</code> (stored as integer codes). Drop rows that cannot
                  match. If it still does not fit, work in chunks by key range. Or move the join to a database, DuckDB, Polars or Spark, which can use
                  the disk and several processors.
                </p>
              </>
            ),
          },
        ]}
      />
    </>
  );
}
