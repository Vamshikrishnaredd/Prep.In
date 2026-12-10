import { Callout, CompareTable, Formula, InterviewQuestions, KeyIdeas, Lead, Section, SubHeading } from "@/components/lesson/blocks";
import { CodeBlock } from "@/components/lesson/code-block";
import { QuickCheck } from "@/components/lesson/quick-check";
import { Tex } from "@/components/math/tex";
import { AccessTimeCalc, AddressTranslation, BeladyAnomaly, PageReplacementLab, ThrashingCurve } from "./widgets/virtual-memory";

export default function VirtualMemory() {
  return (
    <>
      <Lead>
        <p>
          Every pointer your program uses is a lie: it is a <em>virtual</em> address that hardware translates, on every single access, into a physical
          one. Interviewers love this topic because it ties together hardware (MMU, TLB), the kernel (page faults, swapping) and performance (why a
          cache-unfriendly loop or an overloaded machine suddenly crawls). After this page you can translate an address by hand, trace FIFO, LRU and
          OPT on any reference string, and explain thrashing.
        </p>
      </Lead>

      <Section id="pages" title="Pages, frames and the address split" eyebrow="Basics">
        <p>
          Virtual memory gives each process its own private address space, as if it owned all of memory. The OS divides virtual memory into fixed-size{" "}
          <strong>pages</strong> (usually 4 KB) and physical memory into <strong>frames</strong> of the same size, and keeps a per-process{" "}
          <strong>page table</strong> mapping pages to frames. That buys four things: <strong>isolation</strong> (you can&apos;t name another
          process&apos;s memory), the illusion of a big <strong>contiguous</strong> space, <strong>sharing</strong> (map one frame into many processes,
          e.g. libc) and <strong>laziness</strong> (memory is only given a frame when first touched).
        </p>
        <Formula
          label="Splitting an address"
          tex={String.raw`\text{VA} = \underbrace{\text{VPN}}_{n-k \text{ bits}}\;\Vert\;\underbrace{\text{offset}}_{k \text{ bits}},\qquad 2^k = \text{page size},\qquad \text{PA} = \text{frame}(\text{VPN}) \,\Vert\, \text{offset}`}
          where={[
            [String.raw`n`, "bits in a virtual address"],
            [String.raw`k`, "offset bits: 12 for 4 KB pages"],
            [String.raw`2^{n-k}`, "number of virtual pages"],
          ]}
        >
          Translation replaces only the page number. The offset is copied through untouched, which is why page sizes are powers of two.
        </Formula>
        <AddressTranslation />
        <QuickCheck
          question="A process reads a valid heap variable whose page was swapped out to disk. What happens?"
          options={[
            "Segmentation fault: the page isn't in memory",
            "A page fault the kernel handles transparently; the read just takes much longer",
            "The CPU returns zeros",
            "The TLB loads the page from disk",
          ]}
          answer={1}
          explanation={
            <>
              A page fault is a normal event: the kernel finds a frame, reads the page back, fixes the page table and re-runs the instruction. The program
              never knows. A <em>segmentation fault</em> is different: the address isn&apos;t mapped at all (or the access violates permissions), so
              there is nothing to load.
            </>
          }
        />
      </Section>

      <Section id="page-tables" title="Page tables, TLBs and what they cost" eyebrow="Core">
        <p>
          A flat page table for a 48-bit address space with 4 KB pages needs <Tex>{String.raw`2^{36}`}</Tex> entries of 8 bytes: 512 GB per process.
          Almost all of it would describe unused addresses, so real tables are <strong>multi-level trees</strong> where unused subtrees simply
          don&apos;t exist. x86-64 uses four levels of 512 entries each (each level-table is exactly one 4 KB page):
        </p>
        <Formula
          label="x86-64 four-level paging"
          tex={String.raw`\underbrace{47\ldots39}_{\text{PML4: 9}}\;\underbrace{38\ldots30}_{\text{PDPT: 9}}\;\underbrace{29\ldots21}_{\text{PD: 9}}\;\underbrace{20\ldots12}_{\text{PT: 9}}\;\underbrace{11\ldots0}_{\text{offset: 12}}`}
        >
          Each 9-bit field indexes one level. The price: a translation can need four dependent memory reads. A 2 MB huge page stops the walk one level
          early (21-bit offset). Newer CPUs add a fifth level for 57-bit addresses.
        </Formula>
        <p>
          Four extra reads per access would be ruinous, so the MMU caches recent translations in the <strong>TLB</strong> (translation lookaside
          buffer), a small, fully associative cache that hits well over 99% of the time for typical code. Each page-table entry also carries bits the
          hardware and OS rely on: <strong>present</strong>, <strong>writable</strong>, <strong>user/kernel</strong>, <strong>accessed</strong>{" "}
          (set on use, read by replacement), <strong>dirty</strong> (set on write, so clean pages can be dropped without writing back) and{" "}
          <strong>no-execute</strong>.
        </p>
        <AccessTimeCalc />
        <Callout kind="tip" title="TLB reach and huge pages">
          <p>
            TLB reach is entries × page size. About 1,500 entries × 4 KB covers only ~6 MB; the same entries with 2 MB pages cover ~3 GB. Databases and
            JVMs with big heaps enable huge pages for exactly this reason. The cost: internal fragmentation and harder allocation of large contiguous
            physical regions.
          </p>
        </Callout>
        <p>
          On a context switch to another process the old translations become wrong. CPUs either flush the TLB or tag entries with an address-space ID
          (ASID on ARM, PCID on x86) so entries from several processes can coexist; that is a big part of why process switches cost more than thread
          switches.
        </p>
      </Section>

      <Section id="replacement" title="Page replacement: who gets evicted?" eyebrow="Core">
        <p>
          With <strong>demand paging</strong>, pages are loaded only when touched. When memory is full, a fault must evict some resident page. The
          policy matters because a fault costs around a thousand memory accesses (SSD) or a hundred thousand (hard disk). The goal: evict the page that
          won&apos;t be needed for the longest time.
        </p>
        <PageReplacementLab />
        <CompareTable
          head={["Policy", "Evicts", "Notes"]}
          rows={[
            ["FIFO", "The page loaded earliest", "Trivial; ignores use; suffers Belady's anomaly"],
            ["Optimal (OPT, Bélády's MIN)", "The page used furthest in the future", "Needs the future: a lower bound to compare others against"],
            ["LRU", "The page unused for longest", "Great with locality; exact LRU needs a timestamp or list update on every access"],
            ["Clock (second chance)", "First page with reference bit 0, clearing bits as the hand passes", "Cheap LRU approximation using the hardware accessed bit; what real kernels build on"],
          ]}
        />
        <QuickCheck
          question="A loop touches pages 1 2 3 4 1 2 3 4 … repeatedly, with 3 frames. How many hits does LRU get?"
          options={["About half", "About a quarter", "None: every reference faults", "All but the first four"]}
          answer={2}
          explanation={
            <>
              LRU always evicts exactly the page the loop needs next (it is the least recently used). Try the &quot;Loop of 4&quot; preset: LRU and FIFO
              fault on every reference while OPT halves the faults. Cyclic scans bigger than memory are LRU&apos;s worst case, which is why databases use
              scan-resistant policies for their buffer pools.
            </>
          }
        />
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
      </Section>

      <Section id="belady" title="Belady's anomaly" eyebrow="Advanced">
        <p>
          You would expect more memory to mean fewer faults. For FIFO that is not guaranteed. Bélády, Nelson and Shedler found the counterexample in
          1969:
        </p>
        <BeladyAnomaly />
        <p>
          LRU and OPT are <strong>stack algorithms</strong>: the set of pages they keep with <Tex>n</Tex> frames is always a subset of the set they keep
          with <Tex>n + 1</Tex>. Anything that hits with less memory therefore still hits with more, so the fault curve can only go down. FIFO&apos;s
          contents depend on load order, which changes with the frame count, so it has no such guarantee.
        </p>
      </Section>

      <Section id="thrashing" title="Thrashing" eyebrow="Advanced">
        <p>
          Each process has a <strong>working set</strong>: the pages it touched in a recent window (say the last Δ references). While the working sets of
          all running processes fit in memory, faults are rare. Once their sum exceeds physical memory, every process keeps evicting pages another one
          is about to need: the system spends its time moving pages and the CPU goes idle. A naive scheduler sees an idle CPU and admits{" "}
          <em>more</em> processes, making it worse.
        </p>
        <ThrashingCurve />
        <SubHeading>Fixes</SubHeading>
        <ul>
          <li>
            <strong>Working-set model:</strong> track each process&apos;s working-set size and only run a set of processes whose working sets fit;
            suspend (swap out) the rest.
          </li>
          <li>
            <strong>Page-fault frequency:</strong> give a process more frames when its fault rate is above a threshold and take frames away when it is
            below; if no frames are free, suspend someone.
          </li>
          <li>
            <strong>In practice:</strong> add RAM, reduce concurrency (fewer workers), fix memory leaks, or let the OOM killer end the biggest offender.
            Linux exposes &quot;pressure stall information&quot; (<code>/proc/pressure/memory</code>) to detect this before it gets bad.
          </li>
        </ul>
      </Section>

      <Section id="cheat-sheet" title="Cheat sheet">
        <KeyIdeas
          items={[
            { title: "Translation", body: "VA = VPN ‖ offset. Page table maps VPN → frame; PA = frame ‖ same offset. 4 KB pages → 12 offset bits." },
            { title: "Multi-level tables", body: "x86-64: 4 levels × 9 bits + 12-bit offset = 48 bits. Unused subtrees aren't allocated." },
            { title: "TLB", body: "Caches translations; a miss costs a page walk (up to 4 reads). Reach = entries × page size; huge pages extend it." },
            { title: "Page fault vs segfault", body: "Fault: valid page not resident, kernel loads it. Segfault: invalid address or permission, process is killed." },
            { title: "Replacement", body: "OPT is the lower bound; LRU approximates it (Clock in practice); FIFO can show Belady's anomaly." },
            { title: "Thrashing", body: "Σ working sets > RAM → constant faults, idle CPU. Fix by reducing multiprogramming or adding memory." },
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
                An abstraction in which every process gets its own address space, translated to physical memory by the MMU using per-process page tables.
                It provides isolation and protection (a process can only reach memory mapped into its own table, with permission bits), simplifies
                programs (contiguous addresses, same layout every run modulo ASLR), enables sharing (shared libraries, copy-on-write, shared memory) and
                lets the OS overcommit physical memory by keeping rarely used pages on disk and loading pages lazily.
              </p>
            ),
          },
          {
            level: "Easy",
            q: "With 32-bit virtual addresses and 4 KB pages, how many bits are the page number and the offset? How many pages?",
            a: (
              <p>
                4 KB = 2¹² bytes, so 12 offset bits and 32 − 12 = 20 bits of page number: 2²⁰ ≈ one million pages. A flat table with 4-byte entries is 4 MB
                per process, which is why even 32-bit x86 used a two-level table (10 + 10 + 12).
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Walk me through what happens on a page fault.",
            a: (
              <p>
                The MMU finds the PTE not present (after a TLB miss and page walk) and raises an exception. The kernel looks up the faulting address in the
                process&apos;s memory map: if it isn&apos;t in any valid region or the access violates permissions, it sends SIGSEGV. Otherwise it picks
                a free frame, or evicts a victim (writing it back if dirty, invalidating its PTE and TLB entries), then fills the frame: from swap, from
                the backing file, or with zeros for a fresh anonymous page. It updates the PTE and returns, and the faulting instruction re-executes. A
                minor fault needs no disk I/O (page already in the page cache, or zero-fill); a major fault waits for the disk.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "Why are page tables multi-level, and what does that cost?",
            a: (
              <p>
                A flat table must have an entry for every virtual page whether used or not: for 48-bit addresses and 4 KB pages that is 2³⁶ × 8 B = 512 GB
                per process. A tree allocates second-level tables only for regions in use, so a typical process needs a few hundred KB of tables. The cost
                is a longer walk (4 dependent reads on x86-64) on a TLB miss, mitigated by the TLB, paging-structure caches and huge pages.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "How do real kernels approximate LRU?",
            a: (
              <p>
                Exact LRU would need to update a timestamp or list on every memory access, which hardware doesn&apos;t do. Instead the MMU sets an accessed
                bit in the PTE on use. The clock algorithm sweeps frames in a circle, clearing accessed bits and evicting the first page whose bit is
                already clear (it wasn&apos;t used since the last sweep). Linux keeps active and inactive lists (and, since 6.1, multi-generational LRU),
                aging pages between them based on those accessed bits, and prefers evicting clean pages.
              </p>
            ),
          },
          {
            level: "Medium",
            q: "What is Belady's anomaly and which algorithms are immune?",
            a: (
              <p>
                For some reference strings, giving FIFO more frames increases faults: 1 2 3 4 1 2 5 1 2 3 4 5 has 9 faults with 3 frames and 10 with 4.
                Stack algorithms such as LRU and OPT are immune because the pages held with n frames are always a subset of those held with n + 1 frames, so
                every hit with fewer frames is still a hit with more.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "A server's CPU is at 10% but requests are slow and the disk is pegged. What might be going on and how do you confirm it?",
            a: (
              <p>
                Thrashing: the combined working sets exceed RAM, so processes constantly fault and wait on swap. Confirm with <code>vmstat</code> (high
                si/so swap-in/out, high wa), <code>sar -B</code> or <code>/proc/vmstat</code> (major faults per second), memory PSI in{" "}
                <code>/proc/pressure/memory</code>, and per-process RSS. Fix by reducing concurrency (fewer workers or smaller caches), fixing leaks,
                adding RAM, or isolating memory-heavy jobs with cgroup limits so one job can&apos;t push the rest out.
              </p>
            ),
          },
          {
            level: "Hard",
            q: "malloc(8 GB) succeeds on a machine with 4 GB of RAM. How? What happens later?",
            a: (
              <p>
                Linux overcommits by default: malloc reserves virtual address space (via mmap) and no frames are assigned until pages are touched (demand
                paging; untouched pages all map to the shared zero page or nothing). If the program actually writes most of it, the kernel runs out of
                RAM plus swap and the OOM killer terminates a process (chosen by oom_score). Setting vm.overcommit_memory=2 makes allocation fail up front
                instead.
              </p>
            ),
          },
        ]}
      />
    </>
  );
}
