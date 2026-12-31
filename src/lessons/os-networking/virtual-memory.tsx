import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, StepsList, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { BigIdea, Connections, Trap } from "@/components/lesson/memory";
import { QuickCheck } from "@/components/lesson/quick-check";
import { RecallCards } from "@/components/lesson/recall-cards";
import { Tex } from "@/components/math/tex";
import { AccessTimeCalc, AddressTranslation, BeladyAnomaly, PageReplacementLab, ThrashingCurve } from "./widgets/virtual-memory";

/** Asha's notebook: four pages, a list (the arrows), three places on the desk and a cupboard. */
function NotebookPicture() {
  return (
    <svg
      viewBox="0 0 260 172"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label="Four notebook pages on the left. Arrows lead pages 0, 2 and 3 to three places on the desk, and page 1 to the cupboard."
    >
      {/* each arrow ends at [x, y]; page 1 goes to the cupboard */}
      {[[188, 70], [170, 148], [188, 40], [188, 100]].map(([x, y], i) => (
        <g key={i} stroke={i === 1 ? "#ea580c" : "#4f46e5"}>
          <line x1={58} y1={40 + 30 * i} x2={x} y2={y} strokeWidth={2} strokeDasharray={i === 1 ? "5 4" : undefined} />
          <rect x={6} y={28 + 30 * i} width={52} height={24} rx={4} fill={i === 1 ? "#ffedd5" : "#eef2ff"} />
        </g>
      ))}
      {[28, 58, 88].map((y) => (
        <rect key={y} x={188} y={y} width={66} height={24} rx={4} fill="#ccfbf1" stroke="#0f766e" />
      ))}
      <rect x={170} y={136} width={86} height={26} rx={4} fill="#ffedd5" stroke="#ea580c" />
      {[0, 1, 2, 3].map((n) => (
        <text key={n} x={32} y={44 + 30 * n} fontSize={11} textAnchor="middle" fill="#18181b">{`page ${n}`}</text>
      ))}
      {[0, 1, 2].map((n) => (
        <text key={n} x={221} y={44 + 30 * n} fontSize={11} textAnchor="middle" fill="#18181b">{`place ${n}`}</text>
      ))}
      <text x={213} y={153} fontSize={10} textAnchor="middle" fill="#9a3412">
        cupboard (disk)
      </text>
      <text x={123} y={16} fontSize={11} textAnchor="middle" fill="#3730a3">
        the list
      </text>
      <text x={221} y={16} fontSize={11} textAnchor="middle" fill="#115e59">
        desk (RAM)
      </text>
    </svg>
  );
}

export default function VirtualMemory() {
  return (
    <>
      <Lead>
        <p>
          Asha has a big notebook but a tiny desk. Only a few pages fit on the desk, and the rest wait in a cupboard. She asks for “line 25 of my
          notebook”. How does anyone find it?
        </p>
        <p>
          Your computer does this for every program. The address a program uses is not the real place in memory. A list turns it into the real place.
        </p>
      </Lead>

      <BigIdea
        hook="A program names a line in its own notebook, and a list says where that page really lies."
        because="Only the page number is looked up. The line inside the page stays the same. A page may also wait on the disk until someone needs it."
      >
        <NotebookPicture />
      </BigIdea>

      <Section id="by-hand" title="Find the line yourself" eyebrow="Start here">
        <p>
          Asha&apos;s notebook has pages 0, 1, 2 and 3. Each page has 10 lines, numbered 0 to 9. So her line 25 is page 2, line 5. The desk has 3
          places, numbered 0, 1 and 2. Each place holds one page. A list says where each page is:
        </p>
        <CompareTable head={["Page", "0", "1", "2", "3"]} rows={[["Where", "place 1", "cupboard", "place 0", "place 2"]]} />
        <p>The desk lines are numbered in one row: place 0 has lines 0 to 9, place 1 has 10 to 19, place 2 has 20 to 29.</p>
        <QuickCheck
          kind="predict"
          question="Asha asks for her line 25. Which line on the desk do you read?"
          options={["Desk line 25", "Desk line 5", "Desk line 15", "Desk line 2"]}
          answer={1}
          explanation="Her line 25 is page 2, line 5. The list puts page 2 at place 0. So it is desk line 0 × 10 + 5 = 5. Desk line 25 holds page 3!"
        />
        <p>Do the same for three more requests:</p>
        <CompareTable
          head={["Her line", "Page, line", "Place", "Desk line"]}
          rows={[
            ["25", "2, 5", "0", "5"],
            ["8", "0, 8", "1", "18"],
            ["37", "3, 7", "2", "27"],
            ["13", "1, 3", "cupboard", "stop"],
          ]}
        />
        <p>Line 13 is in the cupboard, and the desk is full. So you do this:</p>
        <StepsList
          items={[
            { title: "Put one page away", body: "Say page 3 goes to the cupboard. Place 2 is now free." },
            { title: "Fetch page 1", body: "It goes to place 2." },
            { title: "Change the list", body: "Page 1 → place 2. Page 3 → cupboard." },
            { title: "Look again", body: "Desk line 2 × 10 + 3 = 23. Slow, but the answer is right." },
          ]}
        />
        <p>
          Ben has a notebook too, with his own list. His line 25 lies somewhere else. So he cannot read Asha&apos;s pages by accident.
        </p>
        <p>
          The code below does the same lookup. <code>{"//"}</code> divides and drops the remainder. <code>%</code> gives the remainder. The{" "}
          <code>{"{ }"}</code> is a dictionary: here it maps a page to its place.
        </p>
        <CodeBlock
          title="Asha's list in Python"
          code={`PAGE_SIZE = 10
page_table = {0: 1, 2: 0, 3: 2}     # page -> place (page 1 is away)

def translate(address):
    page = address // PAGE_SIZE     # which page
    offset = address % PAGE_SIZE    # which line in the page
    if page not in page_table:
        return f"page fault on page {page}"
    return page_table[page] * PAGE_SIZE + offset

for a in [25, 8, 37, 13]:
    print(a, "->", translate(a))`}
          output={`25 -> 5
8 -> 18
37 -> 27
13 -> page fault on page 1`}
        />
        <p>
          <strong>In words:</strong> 25 splits into page 2 and line 5. Page 2 is at place 0, so the answer is 0 × 10 + 5 = 5. Page 1 is not in the
          list, so line 13 stops with a “page fault”.
        </p>
        <SubHeading>Now give the parts their names</SubHeading>
        <CompareTable
          head={["What you just used", "Its name"]}
          rows={[
            ["Her line number, such as 25", "virtual address (VA)"],
            ["The page number, 2", "virtual page number (VPN)"],
            ["The line inside the page, 5", "offset"],
            ["A place on the desk", "frame"],
            ["The desk line, 5", "physical address (PA)"],
            ["The list", "page table"],
            ["10 lines per page", "page size (usually 4,096 bytes)"],
            ["The cupboard", "disk (the part used is “swap”)"],
            ["Stopping to fetch a page", "page fault"],
            ["Choosing which page to put away", "page replacement"],
          ]}
        />
      </Section>

      <Section id="pages" title="Pages, frames and the address split" eyebrow="Basics">
        <p>
          A <strong>process</strong> is a running program. The operating system (OS) gives each process its own notebook of addresses. It looks as if
          the process owns all the memory. This is <strong>virtual memory</strong>.
        </p>
        <p>
          The OS cuts virtual memory into equal <strong>pages</strong>, usually 4 KB (4,096 bytes). It cuts real memory (RAM) into{" "}
          <strong>frames</strong> of the same size. Each process has its own <strong>page table</strong>: which page is in which frame. This buys four
          things:
        </p>
        <ul>
          <li>
            <strong>Isolation</strong>: you cannot even name another process&apos;s memory, unless the OS shares it.
          </li>
          <li>
            <strong>A simple, unbroken space</strong>: addresses run on in order, even if the frames are scattered.
          </li>
          <li>
            <strong>Sharing</strong>: one frame can appear in many tables. The C library (libc) is loaded once this way.
          </li>
          <li>
            <strong>Laziness</strong>: a page gets a frame only when you first touch it.
          </li>
        </ul>
        <p>
          Asha split 25 into page 2 and line 5 with a division by 10. A computer uses a page size that is a power of two. Then the split is a cut
          between bits (the 0s and 1s). 4,096 = 2¹², so the last 12 bits are the offset.
        </p>
        <p>
          Now a real example. <code>0x3A7C</code> is written in <strong>hex</strong> (base 16), where one digit stands for 4 bits. So the last three
          digits, <code>A7C</code>, are the offset. The first digit, <code>3</code>, is the page.
        </p>
        <Formula
          label="Splitting an address"
          tex={String.raw`\text{VA} = \underbrace{\text{VPN}}_{n-k \text{ bits}}\;\Vert\;\underbrace{\text{offset}}_{k \text{ bits}},\qquad 2^k = \text{page size},\qquad \text{PA} = \text{frame}(\text{VPN}) \,\Vert\, \text{offset}`}
          where={[
            [String.raw`n`, "bits in a virtual address"],
            [String.raw`k`, "offset bits: 12 for 4 KB pages"],
            [String.raw`2^{n-k}`, "how many virtual pages there are"],
            [String.raw`\Vert`, "“written next to each other”"],
          ]}
        >
          <strong>In words:</strong> cut the address into page number and offset. Look up the frame for the page. Write the same offset after it. With{" "}
          <code>0x3A7C</code>: page 3 is in frame 0, so the real address is <code>0x0A7C</code>.
        </Formula>
        <p>
          In the figure, press the step buttons to follow one address. The small machine has 16 pages and 8 frames. Watch which part of the address
          changes. The <strong>TLB</strong> in it is a short memo of recent answers, explained in the next section.
        </p>
        <AddressTranslation />
        <Trap
          title="a page fault means the program has crashed"
          wrong={<p>“The page is not in RAM, so the program dies.”</p>}
          right={
            <p>
              A <strong>page fault</strong> is normal: the kernel (the core of the OS) fetches the page and carries on. A{" "}
              <strong>segmentation fault</strong> is different: the address is not allowed at all, so there is nothing to fetch.
            </p>
          }
          why="Asha's line 13 was in the cupboard, so you fetched it. A line 95 would not exist in her 40-line notebook."
        />
        <QuickCheck
          question="A process reads a valid variable on the heap (its long-life storage). Its page was moved out to disk. What happens?"
          options={[
            "Segmentation fault: the page isn't in memory",
            "A page fault the kernel handles by itself; the read only takes much longer",
            "The CPU returns zeros",
            "The TLB loads the page from disk",
          ]}
          answer={1}
          explanation="The kernel finds a frame, reads the page back, fixes the page table and runs the instruction again. The program never notices. A segmentation fault happens only when the address is not mapped, or you may not use it that way."
        />
      </Section>

      <Section id="page-tables" title="Page tables, TLBs and what they cost" eyebrow="Core">
        <p>
          Asha&apos;s list had 4 lines. A real notebook is enormous. With 48-bit addresses and 4 KB pages there are{" "}
          <Tex>{String.raw`2^{36}`}</Tex> pages. A plain (“flat”) list with 8 bytes per page would take 512 GB for each process. Almost all of it
          would describe pages nobody uses.
        </p>
        <p>
          So real tables are a <strong>tree</strong>, like an index of an index. Branches for unused areas are never created. This is a{" "}
          <strong>multi-level page table</strong>. x86-64 (most PC processors) usually uses four levels. Each table has 512 entries and fills exactly
          one 4 KB page.
        </p>
        <Formula
          label="x86-64 four-level paging"
          tex={String.raw`\underbrace{47\ldots39}_{\text{PML4: 9}}\;\underbrace{38\ldots30}_{\text{PDPT: 9}}\;\underbrace{29\ldots21}_{\text{PD: 9}}\;\underbrace{20\ldots12}_{\text{PT: 9}}\;\underbrace{11\ldots0}_{\text{offset: 12}}`}
        >
          <strong>In words:</strong> the 48 bits are 9 + 9 + 9 + 9 + 12. Each group of 9 picks one of 512 entries at one level. The names PML4, PDPT,
          PD and PT are the four levels, top first. So one lookup (a <strong>page walk</strong>) can need four memory reads, one after another.
        </Formula>
        <p>
          Four extra reads for every access would be far too slow. So the processor keeps a short memo of recent answers: the <strong>TLB</strong>{" "}
          (translation lookaside buffer). In typical programs it usually answers more than 99% of the time.
        </p>
        <p>
          Each table entry also has yes/no marks, called bits. <strong>Present</strong>: the page is in RAM. <strong>Writable</strong>: you may change
          it. <strong>User/kernel</strong>: who may use it. <strong>Accessed</strong>: it was used. <strong>Dirty</strong>: it was changed, so save it
          before dropping it. <strong>No-execute</strong>: its bytes may not run as code.
        </p>
        <p>
          Now the cost. Move the sliders below and watch the average time per access. At the starting values, a TLB hit takes 101 ns and a miss
          takes 501 ns. With 98% hits and one fault per million accesses on an SSD (a flash disk), the average is about 109 ns.
        </p>
        <AccessTimeCalc />
        <Callout kind="tip" title="TLB reach and huge pages">
          <p>
            <strong>TLB reach</strong> is how much memory the memo covers: entries × page size. About 1,500 entries × 4 KB covers only about 6 MB. The
            same entries with 2 MB pages cover about 3 GB. So big databases and Java programs often use these <strong>huge pages</strong>. The price:
            some space inside big pages is wasted, and big unbroken blocks of RAM are harder to find.
          </p>
        </Callout>
        <p>
          When the processor switches to another process (a <strong>context switch</strong>), the old answers are wrong for the new one. It either
          empties the TLB, or tags each answer with a process number. That is one reason why switching processes costs more than switching threads
          (workers that share one notebook).
        </p>
        <Callout kind="note" title="Going deeper: the finer points">
          <p>
            The process number is called ASID on ARM and PCID on x86. A 2 MB huge page stops the walk one level early, so its offset has 21 bits.
            Newer processors add a fifth level for 57-bit addresses. A small TLB may check all its entries at once. A bigger one checks only a few
            places.
          </p>
        </Callout>
      </Section>

      <Section id="replacement" title="Page replacement: who gets thrown out?" eyebrow="Core">
        <p>
          Pages are loaded only when touched. This is <strong>demand paging</strong>. When RAM is full, a fault must first throw one page out. We say
          we <strong>evict</strong> it. You did this when page 3 went to the cupboard.
        </p>
        <p>
          The choice matters. A fault on an SSD costs about as much as a thousand memory reads. On a hard disk it is about a hundred thousand. The
          best page to evict is the one you will not need for the longest time. A rule for choosing is called a <strong>policy</strong>:
        </p>
        <CompareTable
          head={["Policy", "Evicts", "Notes"]}
          rows={[
            ["FIFO (first in, first out)", "The page loaded earliest", "Very easy; ignores use; can get worse with more memory"],
            ["Optimal (OPT, Bélády's MIN)", "The page used furthest in the future", "Needs the future, so it is only the yardstick: nobody can do better"],
            ["LRU (least recently used)", "The page unused for longest", "Good when programs reuse recent pages; the exact version is costly"],
            ["Clock (second chance)", "First page whose “used” bit is 0, clearing bits on the way", "A cheap copy of LRU; real kernels build on this idea"],
          ]}
        />
        <p>
          A <strong>reference string</strong> is the list of pages a program asks for, in order. Before you play with it, guess:
        </p>
        <QuickCheck
          kind="predict"
          question="A loop asks for pages 1 2 3 4 1 2 3 4 … again and again, with 3 frames. How many hits (no fault) does LRU get?"
          options={["About half", "About a quarter", "None: every request faults", "All but the first four"]}
          answer={2}
          explanation="LRU always evicts exactly the page the loop needs next, because it was used longest ago. Try the “Loop of 4” preset below. LRU and FIFO fault every time, while OPT faults half as often."
        />
        <p>Pick a policy and press Next. Read why each page goes, then compare the totals.</p>
        <PageReplacementLab />
        <p>
          A loop bigger than memory is the worst case for LRU. So databases use smarter rules for their own page memory, so that one long scan does not
          flush everything.
        </p>
        <p>
          Now LRU in code. An <code>OrderedDict</code> is a dictionary that remembers the order of its keys. The function counts the faults.
        </p>
        <CodeBlock
          title="LRU in an interview: OrderedDict as a recency list"
          code={`from collections import OrderedDict

def lru_faults(refs, frames):
    mem = OrderedDict()                # pages, least recently used first
    faults = 0
    for p in refs:
        if p in mem:
            mem.move_to_end(p)         # hit: now the most recently used
        else:
            faults += 1
            if len(mem) == frames:
                mem.popitem(last=False)  # evict the least recently used
            mem[p] = True
    return faults

print(lru_faults([7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1], 3))`}
          output="12"
          highlightLines={[8, 12]}
        />
        <p>
          <strong>In words:</strong> 7, 0 and 1 fill the three frames. Then 2 evicts 7, the oldest. The next 0 is a hit, so <code>move_to_end</code>{" "}
          makes it the newest. <code>popitem(last=False)</code> removes the first, oldest key. Of the 20 requests, 12 fault.
        </p>
      </Section>

      <Section id="belady" title="Belady's anomaly" eyebrow="Advanced">
        <QuickCheck
          kind="predict"
          question="FIFO runs 1 2 3 4 1 2 5 1 2 3 4 5. It has 9 faults with 3 frames. What happens with 4 frames?"
          options={["Fewer than 9", "Still 9", "More than 9", "No faults after the first four"]}
          answer={2}
          explanation="It gets 10 faults. The extra frame changes which page is oldest, and FIFO then throws out pages it needs soon. Bélády, Nelson and Shedler found such a case in 1969."
        />
        <BeladyAnomaly />
        <Callout kind="note" title="Going deeper: why LRU is safe">
          <p>
            LRU and OPT are <strong>stack algorithms</strong>. With <Tex>n</Tex> frames they always hold a part of what they would hold with{" "}
            <Tex>n + 1</Tex>. So every hit with less memory is still a hit with more. What FIFO holds depends on load order, which changes with the
            frame count. So FIFO has no such promise.
          </p>
        </Callout>
      </Section>

      <Section id="thrashing" title="Thrashing" eyebrow="Advanced">
        <p>
          The pages a process used lately are its <strong>working set</strong>. “Lately” can mean its last Δ requests, for a chosen Δ. If all
          working sets fit in RAM, faults are rare. If together they need more than RAM, processes keep evicting pages others need soon. This is{" "}
          <strong>thrashing</strong>: the computer mostly moves pages, and the processor waits.
        </p>
        <p>
          A naive system sees an idle processor and starts <em>more</em> processes. That makes it worse. In the figure, raise the number of
          processes until the curve drops. Then add memory.
        </p>
        <ThrashingCurve />
        <SubHeading>Fixes</SubHeading>
        <ul>
          <li>
            <strong>Working-set model:</strong> measure each process&apos;s working set. Run only as many as fit, and pause (swap out) the rest.
          </li>
          <li>
            <strong>Page-fault frequency:</strong> give a process more frames when it faults too often, and take some back when it faults rarely. If
            none are free, pause a process.
          </li>
          <li>
            <strong>In practice:</strong> add RAM, run fewer workers, or fix memory leaks (memory never freed). As a last resort, Linux&apos;s{" "}
            <strong>OOM killer</strong> (out of memory) ends a big process. Linux also reports memory “pressure” in <code>/proc/pressure/memory</code>,
            so you can see trouble early.
          </li>
        </ul>
      </Section>

      <Section id="remember" title="Lock it in" eyebrow="Remember">
        <p>Answer each card from memory before you flip it.</p>
        <RecallCards
          cards={[
            { front: "How is a virtual address split, and what gets looked up?", back: "Into page number and offset. Only the page number is looked up. The offset is copied unchanged." },
            { front: "Pages are 10 lines. Page 2 is at place 0. Where is line 25?", back: "25 = 2 × 10 + 5. Desk line = 0 × 10 + 5 = 5." },
            { front: "How many offset bits do 4 KB pages need?", back: "12, because 4,096 = 2¹². With 32-bit addresses, 20 bits are left for the page number." },
            { front: "Why is a page table a tree with levels?", back: "A flat table needs an entry for every page, used or not (512 GB for 48-bit). A tree skips unused areas." },
            { front: "Why does the TLB matter?", back: "It remembers recent answers. Without it, each access could need four extra reads to walk the table." },
            { front: "Is a page fault the same as a segfault?", back: "No. A page fault is normal: the kernel fetches the page. A segfault means the address or the action is not allowed." },
            { front: "Does more memory always mean fewer faults?", back: "No, not for FIFO: 1 2 3 4 1 2 5 1 2 3 4 5 gives 9 faults with 3 frames and 10 with 4. LRU and OPT never get worse." },
            { front: "What is thrashing?", back: "Working sets together are bigger than RAM. Processes keep faulting and the processor waits." },
          ]}
        />
        <Connections
          items={[
            { href: "/os-networking/processes-threads", title: "Processes and threads", why: "Each process has its own page table. Threads share one." },
            { href: "/os-networking/cpu-scheduling", title: "CPU scheduling", why: "How many processes run at once decides whether memory thrashes." },
            { href: "/system-design/caching", title: "Caching", why: "A TLB is a cache, and LRU is used there too." },
          ]}
        />
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Translation", body: "VA = VPN ‖ offset (‖: written side by side). Page table gives VPN → frame. PA = frame ‖ same offset. 4 KB pages → 12 offset bits." },
            { title: "Multi-level tables", body: "x86-64: usually 4 levels × 9 bits + 12-bit offset = 48 bits. Unused branches are not created." },
            { title: "TLB", body: "Remembers translations. A miss costs a page walk (up to 4 reads). Reach = entries × page size; huge pages extend it." },
            { title: "Page fault vs segfault", body: "Fault: valid page not in RAM, the kernel loads it. Segfault: bad address or not allowed, the process is usually killed." },
            { title: "Replacement", body: "OPT is the yardstick. LRU is copied cheaply by Clock. FIFO can show Belady's anomaly." },
            { title: "Thrashing", body: "Working sets together > RAM: constant faults, idle processor. Run fewer processes or add memory." },
          ]}
        />
      </Section>

      <InterviewQuestions
        items={[
          {
            level: "Easy",
            q: "What is virtual memory, and what problems does it solve?",
            a: (
              <p>
                <strong>In short:</strong> every process gets its own private set of addresses, and a table turns them into real places. The processor&apos;s
                memory unit (the MMU) translates with each process&apos;s page table. This gives isolation and protection (permission bits), and simple,
                unbroken addresses (the same layout each run, apart from ASLR, which shifts it randomly for safety). It allows sharing: shared
                libraries, shared memory, and copy-on-write (share until someone writes). It also lets the OS promise more memory than RAM, loading
                pages lazily and keeping rarely used ones on disk.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "With 32-bit virtual addresses and 4 KB pages, how many bits are the page number and the offset? How many pages?",
            a: (
              <p>
                <strong>In short:</strong> 12 bits of offset, 20 bits of page number, about one million pages. 4 KB = 2¹² bytes, so 32 − 12 = 20 bits
                remain, giving 2²⁰ pages. A flat table with 4-byte entries is 4 MB per process. So even 32-bit x86 used a two-level table (10 + 10 +
                12).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Walk me through what happens on a page fault.",
            a: (
              <p>
                <strong>In short:</strong> the processor stops, the kernel brings the page in, and the instruction runs again. After a TLB miss and page
                walk, the MMU finds the table entry (PTE) not present and raises an exception. The kernel checks the process&apos;s memory map. A bad
                address or forbidden action gets the signal SIGSEGV (segfault). Otherwise the kernel takes a free frame, or evicts one (saving it if
                dirty, and removing its PTE and TLB entries). It fills the frame from swap, from a file, or with zeros for new memory. Then it updates
                the PTE and the instruction re-runs. A <strong>minor fault</strong> needs no disk (the data is already in RAM, or zeros). A{" "}
                <strong>major fault</strong> waits for the disk.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why are page tables multi-level, and what does that cost?",
            a: (
              <p>
                <strong>In short:</strong> to avoid storing entries for memory nobody uses, at the price of a longer lookup. A flat table for 48-bit
                addresses and 4 KB pages needs 2³⁶ × 8 B = 512 GB per process. A tree builds lower tables only for areas in use, so a typical process
                needs only a small amount of table memory. The cost is up to 4 dependent reads on x86-64 after a TLB miss. The TLB, caches for the upper
                levels and huge pages reduce it.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do real kernels approximate LRU?",
            a: (
              <p>
                <strong>In short:</strong> they mark used pages and evict ones that stay unmarked. Exact LRU would need a note on every memory access,
                which hardware does not make. Instead the MMU sets the accessed bit. The clock algorithm sweeps the frames in a circle, clearing bits,
                and evicts the first page whose bit is already 0. Linux keeps “active” and “inactive” lists and moves pages between them using these
                bits. Since 6.1 it can also use a multi-generation LRU. It prefers to evict clean (unchanged) pages.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is Belady's anomaly and which algorithms are immune?",
            a: (
              <p>
                <strong>In short:</strong> with FIFO, more frames can cause more faults. The string 1 2 3 4 1 2 5 1 2 3 4 5 has 9 faults with 3 frames
                and 10 with 4. Stack algorithms such as LRU and OPT are immune. Their pages with n frames are always a subset of their pages with n + 1,
                so every hit stays a hit.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A server's CPU is at 10% but requests are slow and the disk is pegged. What might be going on and how do you confirm it?",
            a: (
              <p>
                <strong>In short:</strong> probably thrashing: processes need more memory than the RAM, so they wait on the disk. Check{" "}
                <code>vmstat</code> (high si/so, meaning swap in and out, and high wa, waiting for disk). Check major faults per second with{" "}
                <code>sar -B</code> (or the counter in <code>/proc/vmstat</code>), memory pressure in <code>/proc/pressure/memory</code>, and each
                process&apos;s RAM use (RSS). Fix it with fewer workers or smaller caches, by fixing leaks, or by adding RAM. Linux “cgroup” limits
                can stop one job from pushing out the others.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "malloc(8 GB) succeeds on a machine with 4 GB of RAM. How? What happens later?",
            a: (
              <p>
                <strong>In short:</strong> malloc only promises addresses; RAM is given when you first write. This is <strong>overcommit</strong>. Frames
                arrive by demand paging. Untouched memory costs no RAM (reading it shows a shared page of zeros). Linux&apos;s default check (mode 0)
                still refuses one request bigger than RAM plus swap. So one 8 GB call needs enough swap (4 GB or more here), or{" "}
                <code>vm.overcommit_memory=1</code>. Several smaller calls can each pass. If the program then writes more than RAM plus swap, the OOM
                killer ends a process, chosen by its oom_score. With <code>vm.overcommit_memory=2</code>, the allocation fails up front instead.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
