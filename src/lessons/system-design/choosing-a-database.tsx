import Link from "next/link";
import { Callout, CompareTable, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { ChooseForYourApp, FamilyPicker, PowerCut, TwoWaysShop } from "./widgets/choosing-a-database";

function ShopPicture() {
  return (
    <svg
      viewBox="0 0 260 176"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Left: three lists, where a new address is changed in 1 place. Right: three order folders, where it is changed in 3 places."
    >
      <g fill="#ffffff" stroke="#71717a">
        <rect x={8} y={22} width={108} height={50} rx={4} />
        <rect x={8} y={80} width={108} height={26} rx={4} />
        <rect x={8} y={112} width={108} height={26} rx={4} />
        <rect x={142} y={22} width={106} height={36} rx={4} />
        <rect x={142} y={66} width={106} height={36} rx={4} />
        <rect x={142} y={110} width={106} height={36} rx={4} />
      </g>
      <g fill="#fef3c7" stroke="#d97706">
        <rect x={12} y={39} width={100} height={14} />
        <rect x={146} y={41} width={98} height={14} />
        <rect x={146} y={85} width={98} height={14} />
        <rect x={146} y={129} width={98} height={14} />
      </g>
      <line x1={129} y1={8} x2={129} y2={168} stroke="#d4d4d8" />
      <g fontSize={10} fill="#18181b">
        <text x={62} textAnchor="middle" y={13} fontWeight="bold">three lists</text>
        <text x={195} textAnchor="middle" y={13} fontWeight="bold">three folders</text>
        <text x={62} textAnchor="middle" y={35}>people</text>
        <text x={62} textAnchor="middle" y={50}>Asha, 9 Park Lane</text>
        <text x={62} textAnchor="middle" y={66}>Ben, 5 Hill St</text>
        <text x={62} textAnchor="middle" y={97}>orders</text>
        <text x={62} textAnchor="middle" y={129}>items</text>
        <text x={195} textAnchor="middle" y={36}>order 101</text>
        <text x={195} textAnchor="middle" y={51}>9 Park Lane</text>
        <text x={195} textAnchor="middle" y={80}>order 103</text>
        <text x={195} textAnchor="middle" y={95}>9 Park Lane</text>
        <text x={195} textAnchor="middle" y={124}>order 104</text>
        <text x={195} textAnchor="middle" y={139}>9 Park Lane</text>
        <text x={62} textAnchor="middle" y={164} fill="#b45309" fontWeight="bold">1 change</text>
        <text x={195} textAnchor="middle" y={164} fill="#b45309" fontWeight="bold">3 changes</text>
      </g>
    </svg>
  );
}

const SHOP = `import sqlite3

db = sqlite3.connect(":memory:")   # a database that lives in memory
db.executescript("""
CREATE TABLE people (name TEXT PRIMARY KEY, address TEXT);
CREATE TABLE orders (no INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE items  (no INTEGER, thing TEXT, qty INTEGER);
INSERT INTO people VALUES ('Asha', '12 Lake Road'), ('Ben', '5 Hill Street');
INSERT INTO orders VALUES (101, 'Asha'), (102, 'Ben'), (103, 'Asha'), (104, 'Asha');
INSERT INTO items VALUES (101,'tea',2), (101,'cake',1), (102,'tea',1),
                         (103,'tea',3), (104,'cake',2);
""")

# Way A: join the three tables to show order 101
for row in db.execute("""
    SELECT p.name, p.address, i.thing, i.qty
    FROM orders o
    JOIN people p ON p.name = o.name
    JOIN items i ON i.no = o.no
    WHERE o.no = 101
    ORDER BY i.thing DESC"""):
    print(row)

# Way B: the same order as one document
order_101 = {"no": 101, "name": "Asha", "address": "12 Lake Road",
             "items": [{"thing": "tea", "qty": 2}, {"thing": "cake", "qty": 1}]}
print(order_101)

print(db.execute("SELECT SUM(qty) FROM items WHERE thing = 'tea'").fetchone()[0])`;

const TRANSFER = `import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE money (name TEXT PRIMARY KEY, "
           "rupees INTEGER CHECK (rupees >= 0))")   # rule: never below 0
db.execute("INSERT INTO money VALUES ('Asha', 80), ('Ben', 20)")
db.commit()

def balances():
    return db.execute("SELECT name, rupees FROM money ORDER BY name").fetchall()

def transfer(amount, fail_in_middle):
    try:
        with db:   # one transaction: commit at the end, undo on an error
            db.execute("UPDATE money SET rupees = rupees + ? WHERE name = 'Ben'", (amount,))
            if fail_in_middle:
                raise RuntimeError("stopped after the first write")
            db.execute("UPDATE money SET rupees = rupees - ? WHERE name = 'Asha'", (amount,))
        print("done", balances())
    except (RuntimeError, sqlite3.IntegrityError) as error:
        print("undone:", error)
        print("     ", balances())

transfer(50, fail_in_middle=True)    # stops halfway
transfer(500, fail_in_middle=False)  # Asha does not have 500
transfer(50, fail_in_middle=False)   # works`;

export default function Lesson() {
  return (
    <>
      <Lead>
        <p>
          A school shop writes its orders on paper. Should it keep short separate lists, or one folder for each order?
        </p>
        <p>
          Apps face the same choice when they pick a <strong>database</strong> (a program that stores data and answers questions about it).
        </p>
      </Lead>

      <BigIdea
        hook="Choose the shape of your data by the questions you will ask it most."
        because="A shape that makes one question cheap usually makes another one cost more."
      >
        <ShopPicture />
      </BigIdea>

      <Section id="by-hand" title="One shop, on paper" eyebrow="Start here">
        <p>Here are the four orders.</p>
        <CompareTable
          head={["Order", "Who", "What"]}
          rows={[
            ["101", "Asha", "2 tea, 1 cake"],
            ["102", "Ben", "1 tea"],
            ["103", "Asha", "3 tea"],
            ["104", "Asha", "2 cake"],
          ]}
        />
        <p>
          <strong>Way A</strong> uses three lists. “People” holds name and address. “Orders” holds number and name. “Items” holds order number, thing and how many, in 5 lines.
        </p>
        <p>
          <strong>Way B</strong> uses one folder per order. Each folder holds everything: name, address and items.
        </p>
        <QuickCheck
          kind="predict"
          question="Asha moves house. In way B, how many places must you change?"
          options={["1", "2", "3", "4"]}
          answer={2}
          explanation="Her address is written in folders 101, 103 and 104. Way A writes it once, in the people list. The table below shows the other jobs too."
        />
        <CompareTable
          head={["Job", "Way A", "Way B"]}
          rows={[
            ["Show order 101", "3 lists", "1 folder"],
            ["Asha moves", "1 line", "3 folders"],
            ["Count teas", "1 list", "4 folders"],
          ]}
          caption="Teas sold: 2 + 1 + 3 = 6. Way A reads the 5 item lines. Way B opens every folder."
        />
        <p>
          Forget one of the three folders, and two addresses disagree. But way B shows a whole order at once. Neither way wins every job.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["A list with fixed columns", "table"],
            ["A store made of linked tables", "relational (SQL) database"],
            ["A folder with everything inside", "document"],
            ["A store made of folders", "document database"],
            ["Each fact written once", "normalized data"],
            ["Facts copied into many places", "denormalized data"],
            ["Putting lists together again", "join"],
          ]}
        />
        <p>
          <strong>SQL</strong> is the language most relational databases use for questions. <strong>NoSQL</strong> is a loose name for databases that are not mainly relational. Document databases are one kind.
        </p>
      </Section>

      <Section id="two-ways" title="Two ways to store the same shop" eyebrow="The basic choice">
        <p>
          In a relational database, a table has <strong>rows</strong> (lines) and <strong>columns</strong> (named fields). A <strong>key</strong> is the value that picks out a row, such as order number 101. The orders table stores only a key of the person, their name here. Real systems usually use an id number, since names repeat.
        </p>
        <p>Pick each job in the figure. Watch which lines light up on each side.</p>
        <TwoWaysShop />
        <p>
          Way A pays at reading time, because it must join. Way B pays at writing time, because copies must be updated. A database can use an <strong>index</strong> (a sorted look-up list) so a join need not read every line.
        </p>
        <p>This code builds way A, joins it, and then writes order 101 as way B.</p>
        <CodeBlock
          lang="python"
          title="shop.py"
          code={SHOP}
          output={`('Asha', '12 Lake Road', 'tea', 2)
('Asha', '12 Lake Road', 'cake', 1)
{'no': 101, 'name': 'Asha', 'address': '12 Lake Road', 'items': [{'thing': 'tea', 'qty': 2}, {'thing': 'cake', 'qty': 1}]}
6`}
        />
        <p>
          <strong>In words:</strong> <code>JOIN … ON</code> matches order 101 to Asha, then to its 2 item lines. So you get 2 rows, one for tea and one for cake. The dictionary holds the same facts in one piece. <code>SUM(qty)</code> adds 2, 1 and 3 to give 6.
        </p>
        <Trap
          title="“Copying data is always bad design”"
          wrong="Store the price once, in the product list. Old orders look up today’s price."
          right="Also copy the price into each order. If tea goes from ₹10 to ₹12, order 101 still says ₹10."
          why="The price paid is its own fact. Copy on purpose, when history must stay fixed or a read must be fast."
        />
      </Section>

      <Section id="transaction" title="All or nothing: a transaction" eyebrow="Safety">
        <p>
          New case: Asha has ₹80 and Ben has ₹20. Asha sends Ben ₹50. That takes two <strong>writes</strong> (changes to stored data). What if the power fails between them?
        </p>
        <QuickCheck
          kind="predict"
          question="Each write is saved on its own. The power fails after ₹50 leaves Asha. What is the total after restart?"
          options={["₹100", "₹50", "₹150", "₹0"]}
          answer={1}
          explanation="Asha has ₹30 and Ben still has ₹20. ₹50 has vanished. The figure shows how a transaction prevents this."
        />
        <p>Cut the power at each point. Then switch the transaction on and repeat.</p>
        <PowerCut />
        <p>
          A <strong>transaction</strong> is a group of changes treated as one. <strong>Commit</strong> means “make them all final”. <strong>Rollback</strong> means “undo them all”. Its four promises are called <strong>ACID</strong>.
        </p>
        <CompareTable
          head={["Letter", "Word", "Promise in plain words"]}
          rows={[
            ["A", "Atomic", "All the changes happen, or none do."],
            ["C", "Consistent", "Your declared rules still hold, such as no balance below 0."],
            ["I", "Isolated", "Others working at the same time do not trip over your half-done work. How strictly depends on a setting."],
            ["D", "Durable", "After “done”, the change survives a power cut, if the disk survives."],
          ]}
        />
        <p>This code stops one transfer halfway, tries a too-large one, then does a good one.</p>
        <CodeBlock
          lang="python"
          title="transfer.py"
          code={TRANSFER}
          output={`undone: stopped after the first write
      [('Asha', 80), ('Ben', 20)]
undone: CHECK constraint failed: rupees >= 0
      [('Asha', 80), ('Ben', 20)]
done [('Asha', 30), ('Ben', 70)]`}
        />
        <p>
          <strong>In words:</strong> the first call adds ₹50 to Ben, then fails, so Ben goes back to ₹20. The second adds ₹500 to Ben. Then Asha would drop to −420, which the rule forbids. Both changes are undone. The third ends at 30 and 70. The error is raised by us, standing in for a crash.
        </p>
        <Callout kind="note" title="Going deeper: isolation has levels">
          Two buyers may both see “1 cake left” and both buy it. Weaker isolation levels allow some such mix-ups, to gain speed. The strictest, <strong>serializable</strong>, gives the result of running transactions one at a time. It may make you retry. Defaults differ between databases.
        </Callout>
      </Section>

      <Section id="families" title="The families of databases" eyebrow="The menu">
        <p>Each family keeps data in a different shape. Each shape has a question it loves.</p>
        <CompareTable
          head={["Family (examples)", "Shape", "Good question", "Poor question"]}
          rows={[
            ["Relational (PostgreSQL, MySQL)", "Linked tables", "“All orders with their buyers”", "Very heavy writes on one machine"],
            ["Key-value (Redis, DynamoDB)", "A key and its value", "“The basket of user 42”", "“Which baskets hold tea?”"],
            ["Document (MongoDB)", "Records like nested dictionaries", "“Everything on product p1”", "Many links between records"],
            ["Wide-column (Cassandra)", "Rows grouped by a chosen key, sorted inside", "“Sensor 7, last hour”", "A new question you did not plan"],
            ["Graph (Neo4j)", "Dots and links", "“Friends of my friends”", "Totals over every record"],
          ]}
        />
        <p>
          A wide-column store is built to spread over many machines. You choose a <strong>partition key</strong> (the value that decides which machine holds a row). Redis keeps data mainly in memory, so it is often used as a <Link href="/system-design/caching" className="text-indigo-700 underline">cache</Link> (a fast shelf of copies).
        </p>
        <p>
          Systems often add helpers beside the main database. The main one stays the source of truth, and helpers get copies.
        </p>
        <CompareTable
          head={["Helper", "What it is for"]}
          rows={[
            ["Search index (Elasticsearch)", "Find words in text and rank results"],
            ["Time series store", "Values stamped with time, such as sensor readings"],
            ["Vector store", "Find items whose lists of numbers are close, for “similar to this”"],
            ["Column store", "Big reports that read a few columns of very many rows"],
          ]}
        />
        <p>
          Two kinds of work get names. <strong>OLTP</strong> (online transaction processing) is many small reads and writes, like taking orders. <strong>OLAP</strong> (online analytical processing) is a few big questions, like a yearly sales report. A column store suits OLAP.
        </p>
        <FamilyPicker />
        <QuickCheck
          question="Your app only ever asks “give me the settings of user 42”. Later the boss asks, “Which users use dark mode?” You chose a plain key-value store. What happens?"
          options={[
            "It answers at once from the key",
            "You must look through every value, or keep a second look-up list yourself",
            "It joins the values for you",
            "The data is lost",
          ]}
          answer={1}
          explanation="A plain key-value store finds by key. It does not look inside values for you. Some products add secondary indexes (extra look-up lists), but plan for your questions first."
        />
      </Section>

      <Section id="choose" title="How to choose" eyebrow="The decision">
        <p>Ask these five things before naming any product.</p>
        <ul className="my-3 list-disc space-y-1 pl-5 text-[15px] text-zinc-700">
          <li><b>What questions?</b> Write the three most common ones.</li>
          <li><b>How often?</b> Count reads and writes per second.</li>
          <li><b>How much data?</b> Does it fit on one machine?</li>
          <li><b>Must it be exact?</b> Money and seats usually must.</li>
          <li><b>Will the fields change?</b> Or differ between records?</li>
        </ul>
        <p>
          Try the school shop. Guess 500 orders on a busy day, all in one lunch hour. An hour has 3,600 seconds, so 500 ÷ 3,600 is about 0.14 writes a second. At a rough 1 KB (about 1,000 bytes) per order, 365 such days add about 183 MB. One small relational database is plenty. See <Link href="/system-design/capacity-estimation" className="text-indigo-700 underline">capacity estimation</Link> for this kind of sum.
        </p>
        <p>
          A good default: <strong>start with a relational database unless you have a clear reason not to</strong>. It handles exact changes and questions you have not thought of yet. A clear reason might be a huge stream of writes, or records that are all different.
        </p>
        <p>Switch needs on and off. Watch which bar grows, and read the reasons under it.</p>
        <ChooseForYourApp />
      </Section>

      <Section id="myths" title="Three myths" eyebrow="Say it right">
        <Trap
          title="“SQL databases cannot grow”"
          wrong="Traffic is large, so a relational database is ruled out."
          right="Add read replicas (full copies that answer reads). Split the data into shards (parts on separate machines). Some systems, such as Vitess, Citus or CockroachDB, do much of the splitting for you."
          why="Splitting has a price: joins and transactions across shards get harder or slower."
        />
        <p>
          <strong>“NoSQL has no transactions.”</strong> Many have some. A single-document write in MongoDB is all or nothing. Since version 4.0 it also offers transactions across documents. DynamoDB has transactions too. Check the limits of the one you pick.
        </p>
        <p>
          <strong>“NoSQL has no schema.”</strong> A <strong>schema</strong> is the list of fields and their types. If the database does not enforce one, your code still expects one. An old document without <code>phone</code> can break a new screen. PostgreSQL, for its part, can also store JSON (a text format like nested dictionaries).
        </p>
        <p>
          How to split and copy data is its own topic: <Link href="/system-design/replication-sharding" className="text-indigo-700 underline">replication and sharding</Link>.
        </p>
      </Section>

      <Section id="deeper" title="Under the hood: two ways to write" eyebrow="Advanced">
        <p>
          Picture your 6 teas as records on disk. A <strong>B-tree</strong> keeps them in a sorted tree of <strong>pages</strong> (fixed-size blocks). A change updates the right page in place. A <strong>log</strong> (a list written in order) is usually written first, for safety.
        </p>
        <p>
          An <strong>LSM tree</strong> (log-structured merge tree) takes a new write into memory and a log. When memory fills, it saves a sorted file. Later it merges files, which is called <strong>compaction</strong>.
        </p>
        <CompareTable
          head={["", "B-tree", "LSM tree"]}
          rows={[
            ["Write", "Find the page, change it", "Add to memory and log"],
            ["Read", "Follow one path down", "May check several files"],
            ["Usual strength", "Steady reads", "Many writes"],
            ["Extra work", "Splitting full pages", "Compaction"],
          ]}
        />
        <p>
          PostgreSQL indexes are B-trees by default. Cassandra uses an LSM design. These are tendencies, not laws: measure your own load. The tree idea appears again in <Link href="/sql/indexes-query-plans" className="text-indigo-700 underline">indexes and query plans</Link>.
        </p>
        <Callout kind="note" title="Going deeper: design tables around the questions">
          Wide-column stores such as Cassandra have no joins. So you make a table per question. “Orders by person” is one table and “orders by day” is another. The same order is written into both. That is denormalizing on purpose: cheap reads, extra writes, and copies to keep in step.
        </Callout>
        <QuickCheck
          question="In a wide-column store, you have a table keyed by person. You now need all orders of one day. What is the usual answer?"
          options={[
            "Join the table with a calendar table",
            "Scan all people for every request",
            "Keep a second table keyed by day, written together with the first",
            "Rename the key column",
          ]}
          answer={2}
          explanation="Each table serves one question. Scanning everything works on tiny data only. A very busy day in one partition can become a hot spot, so real designs may split the day into buckets."
        />
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer aloud, then flip.</p>
        <RecallCards
          cards={[
            { front: "Asha has 3 orders and moves. How many changes: lists or folders?", back: "Lists: 1 line. Folders: 3, one per order. Miss one and the addresses disagree." },
            { front: "What do normalized and denormalized mean?", back: "Normalized: each fact written once. Denormalized: copies kept on purpose, often to read faster." },
            { front: "What are the four letters of ACID?", back: "Atomic (all or nothing), Consistent (rules hold), Isolated (no half-done mix-ups), Durable (saved means saved)." },
            { front: "₹80 and ₹20. ₹50 leaves Asha, power fails, no transaction. Total?", back: "₹30 + ₹20 = ₹50. Inside one transaction it would stay ₹100." },
            { front: "Why start with a relational database?", back: "It handles exact changes and new questions through joins. Leave it when you have a clear reason." },
            { front: "Can a relational database never grow past one machine?", back: "It can: read replicas and shards. Some systems split data for you. Joins across shards cost more." },
            { front: "Does NoSQL mean there is no schema?", back: "No. If the database does not enforce it, your code must still expect certain fields." },
            { front: "B-tree or LSM tree for a heavy stream of writes?", back: "Usually LSM: writes go to memory and a log, sorted files are merged later. Reads may check more files." },
          ]}
        />
        <Connections
          items={[
            { href: "/sql/joins", title: "Joins", why: "Putting the three lists back together." },
            { href: "/sql/indexes-query-plans", title: "Indexes and query plans", why: "How a database finds rows without reading all." },
            { href: "/system-design/replication-sharding", title: "Replication and sharding", why: "What to do when one machine is not enough." },
            { href: "/system-design/cap-consistency", title: "Consistency", why: "What copies on different machines can promise." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Questions first", body: "List your most common reads and writes. Then pick the shape." },
            { title: "Once or copied", body: "Once: easy changes, joins on read. Copied: quick reads, many places to update." },
            { title: "Transactions", body: "Use one when changes must happen together, such as moving money." },
            { title: "Families", body: "Tables for links and exactness, key-value for known keys, documents for varied records, wide-column for heavy writes, graph for long walks." },
            { title: "Default", body: "Start relational. Add helpers (search, reports) as copies beside it." },
            { title: "Under the hood", body: "B-tree changes pages in place. LSM appends now and merges later." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "Explain SQL versus NoSQL in one minute.",
            a: (
              <p>
                <strong>In short:</strong> SQL databases keep linked tables, and NoSQL is several other shapes. Relational databases give joins, a schema and transactions. NoSQL includes key-value, document, wide-column and graph stores. Many trade some joins or cross-record guarantees for easier spreading or a shape that fits. I would choose by access patterns (the questions asked most) and by how exact the data must be.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "What does ACID mean?",
            a: (
              <p>
                <strong>In short:</strong> it is the set of promises a transaction makes. Atomic means all or nothing. Consistent means declared rules still hold. Isolated means concurrent transactions do not see harmful half-done work, to the degree of the isolation level. Durable means a committed change survives a crash. A money transfer needs all four.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "When would you copy data on purpose?",
            a: (
              <p>
                <strong>In short:</strong> when a read must be fast, or a past value must stay fixed. Copying a name into an order saves a join on a busy page. Copying the price keeps history right. The cost is extra storage and keeping copies in step, so I decide who updates them and how late they may be.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What do you lose with a key-value store?",
            a: (
              <p>
                <strong>In short:</strong> you mostly lose the power to ask new questions. A plain one finds by key: no joins, and no search inside values unless you build your own index. Transactions across keys are often limited. In return you get a plain model, fast look-ups and easy splitting by key.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How would you store a product catalogue?",
            a: (
              <p>
                <strong>In short:</strong> documents fit well, and so does a relational table with a JSON column. A shirt has a size and a laptop has RAM, so fields differ. I would ask how products are searched and filtered. Text search can go to a search index fed from the main store. Stock counts and orders I would keep where transactions are strong.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Can a relational database scale?",
            a: (
              <p>
                <strong>In short:</strong> yes, but writes and joins take more care as it grows. First add indexes and a bigger machine. Then a cache and read replicas for reads, remembering replicas can lag. For more writes, shard by a key that spreads load evenly. Queries and transactions across shards become harder, so pick the key to keep common work inside one shard.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "Compare a B-tree and an LSM tree.",
            a: (
              <p>
                <strong>In short:</strong> a B-tree updates data in place, while an LSM tree adds now and tidies later. LSM turns many small writes into larger sequential (in order) ones, so it often takes heavy writes well. A read may check memory and several files. Bloom filters (a quick test that says “surely not here”) skip many files. Compaction costs disk and processor time. B-trees usually give steadier reads.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
