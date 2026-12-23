"use client";

import { useState } from "react";
import { Button, Segmented, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { C } from "@/components/viz/colors";
import { AnimStyles, Chip, PanelTitle, flyStyle } from "./_shared";

// ------------------------------------------------------------------
// 1. The address space of one process.
// ------------------------------------------------------------------

type Region = "kernel" | "stack" | "mmap" | "heap" | "bss" | "data" | "text";

const REGION: Record<Region, { name: string; color: string; perms: string; addr: string; about: string }> = {
  kernel: {
    name: "Kernel space",
    color: C.ink,
    perms: "---",
    addr: "0xffff8000…",
    about: "Mapped into every process but only usable in kernel mode. A user-mode access to it faults.",
  },
  stack: {
    name: "Stack",
    color: C.blue,
    perms: "rw-",
    addr: "0x7ffc…",
    about:
      "One frame per active call: locals, arguments, saved registers and the return address. Grows down toward lower addresses. Linux's default limit is 8 MB (ulimit -s).",
  },
  mmap: {
    name: "Shared libs + mmap",
    color: C.violet,
    perms: "r-x / rw-",
    addr: "0x7f2e…",
    about: "libc.so and other shared libraries, memory-mapped files, and big malloc()s (glibc uses mmap for blocks above 128 KB by default).",
  },
  heap: {
    name: "Heap",
    color: C.orange,
    perms: "rw-",
    addr: "0x55d4…",
    about: "malloc / new. Grows up when the allocator asks the kernel for more (brk or mmap). Freed blocks leave holes that later mallocs reuse.",
  },
  bss: {
    name: ".bss",
    color: C.yellow,
    perms: "rw-",
    addr: "0x55d4…",
    about: "Globals and statics that start at zero. The executable only records the size; the kernel hands out zero-filled pages.",
  },
  data: {
    name: ".data",
    color: C.aqua,
    perms: "rw-",
    addr: "0x55d4…",
    about: "Globals and statics with a non-zero initial value. The initial values are stored in the executable file.",
  },
  text: {
    name: ".text + .rodata",
    color: C.green,
    perms: "r-x",
    addr: "0x55d4…",
    about: "Machine code and read-only constants such as string literals. Read-only, so every process running this program can share one physical copy.",
  },
};

type CodeLine = { code: string; regions: Region[]; note?: string };

const CODE: CodeLine[] = [
  { code: "int counter = 5;", regions: ["data"], note: "counter is a global with a non-zero initializer, so it lives in .data." },
  { code: "int table[1000];", regions: ["bss"], note: "table is a zero-initialized global: .bss. The file stores just '4000 bytes of zeros', not 4000 zero bytes." },
  {
    code: 'const char *msg = "hello";',
    regions: ["data", "text"],
    note: 'Two things: the pointer msg is an initialized global (.data); the bytes "hello" are a string literal in read-only .rodata. Writing through msg crashes.',
  },
  { code: "", regions: [] },
  { code: "int square(int n) {", regions: ["text"], note: "The compiled instructions of square() live in .text, mapped read + execute." },
  { code: "    static int calls;", regions: ["bss"], note: "A static local is NOT on the stack: it lives in .bss with the globals and keeps its value between calls." },
  { code: "    int r = n * n;", regions: ["stack"], note: "n and r live in square()'s stack frame. They vanish when square() returns." },
  { code: "    calls++;", regions: ["bss"], note: "Updates the static variable in .bss." },
  { code: "    return r;", regions: ["stack"], note: "The return value travels back in a register (rax on x86-64); the frame is popped." },
  { code: "}", regions: [] },
  { code: "", regions: [] },
  { code: "int main(void) {", regions: ["text"], note: "main() is code too: .text." },
  { code: "    int x = 7;", regions: ["stack"], note: "x is a local: main()'s stack frame." },
  {
    code: "    int *p = malloc(64 * 1024);",
    regions: ["stack", "heap"],
    note: "Two places again: the pointer p is a local on the stack; the 64 KB block it points to is on the heap.",
  },
  { code: "    p[0] = square(x);", regions: ["stack", "heap"], note: "Calling square() pushes a new frame; the result is written into the heap block." },
  { code: "    free(p);", regions: ["heap"], note: "free() returns the block to the allocator. The hole can be reused by the next malloc." },
  { code: "}", regions: [] },
];

const H = 460;
const KERNEL_H = 36;
const FRAME_H = 28;
const STACK_MAX = 6;
const STACK_LIMIT_Y = KERNEL_H + 10 + STACK_MAX * FRAME_H; // guard page sits here
const MMAP_Y = STACK_LIMIT_Y + 16;
const MMAP_H = 32;
const TEXT_H = 48;
const DATA_H = 28;
const BSS_H = 28;
const HEAP_BASE = H - TEXT_H - DATA_H - BSS_H;
const BLOCK_H = 22;
const HEAP_MAX = 3;

type Block = { id: number; used: boolean };

export function AddressSpace() {
  const [frames, setFrames] = useState<string[]>(["main()  x, p"]);
  const [overflow, setOverflow] = useState(false);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [nextId, setNextId] = useState(1);
  const [line, setLine] = useState<number | null>(13);
  const [msg, setMsg] = useState<string | null>(null);

  const sel: Region[] = line !== null ? CODE[line].regions : [];
  const stackH = 10 + frames.length * FRAME_H;
  const heapH = blocks.length * BLOCK_H;
  const usedKb = blocks.filter((b) => b.used).length * 64;
  const holes = blocks.filter((b) => !b.used).length;

  function push(name: string) {
    if (overflow) return;
    if (frames.length >= STACK_MAX) {
      setFrames([...frames, name]);
      setOverflow(true);
      setMsg("Stack overflow! The next frame crossed the guard page below the stack limit. The kernel delivers SIGSEGV and the process dies.");
      return;
    }
    setFrames([...frames, name]);
    setMsg(`Called ${name.split(" ")[0]}: a new frame is pushed. The stack pointer moves DOWN by the frame size.`);
  }
  function pop() {
    if (frames.length <= 1 || overflow) return;
    setMsg(`Returned from ${frames[frames.length - 1].split(" ")[0]}: its frame is popped and its locals are gone (the bytes stay, but they are garbage now).`);
    setFrames(frames.slice(0, -1));
  }
  function malloc() {
    const hole = blocks.findIndex((b) => !b.used);
    if (hole >= 0) {
      setBlocks(blocks.map((b, i) => (i === hole ? { id: nextId, used: true } : b)));
      setNextId(nextId + 1);
      setMsg("malloc(64 KB) found a free hole and reused it. The heap did not have to grow.");
      return;
    }
    if (blocks.length >= HEAP_MAX) {
      setMsg("In this toy the heap has hit the mapped libraries. A real allocator would switch to mmap or malloc would return NULL.");
      return;
    }
    setBlocks([...blocks, { id: nextId, used: true }]);
    setNextId(nextId + 1);
    setMsg("malloc(64 KB): no hole big enough, so the allocator grows the heap UP (brk) and hands out the new block.");
  }
  function free(i: number) {
    const next = blocks.map((b, j) => (j === i ? { ...b, used: false } : b));
    let end = next.length;
    while (end > 0 && !next[end - 1].used) end--;
    const trimmed = next.slice(0, end);
    setBlocks(trimmed);
    setMsg(
      trimmed.length < next.length
        ? "free() on the topmost block: the allocator can shrink the heap and give the memory back."
        : "free() in the middle leaves a hole: fragmentation. The heap cannot shrink past a block that is still in use.",
    );
  }
  function reset() {
    setFrames(["main()  x, p"]);
    setOverflow(false);
    setBlocks([]);
    setMsg(null);
  }

  const narration =
    msg ??
    (line !== null && CODE[line].note
      ? CODE[line].note
      : "Click a line of the program to see where its bytes live, or use the buttons to call functions and allocate memory.");

  function regionStyle(r: Region, top: number, height: number) {
    const on = sel.includes(r);
    const col = REGION[r].color;
    return {
      top,
      height,
      background: r === "kernel" ? "#27272a" : `${col}${on ? "40" : "1f"}`,
      boxShadow: on ? `inset 0 0 0 2.5px ${col}` : `inset 0 0 0 1px ${col}55`,
    };
  }

  return (
    <Figure
      title="Where does each variable live?"
      caption={
        <>
          The virtual address space of one process, high addresses at the top. Click code lines on the left, call functions to grow the{" "}
          <strong>stack downward</strong>, malloc to grow the <strong>heap upward</strong>, and click a heap block to free it. Keep recursing to hit
          the stack limit.
        </>
      }
      controls={
        <div className="space-y-3">
          <Readouts cols={4}>
            <Readout label="Stack frames" value={overflow ? "overflow" : frames.length} color={C.blue} />
            <Readout label="Heap in use" value={`${usedKb} KB`} color={C.orange} />
            <Readout label="Heap holes" value={holes} sub="freed, reusable" />
            <Readout label="Stack limit" value="8 MB" sub="default on Linux" />
          </Readouts>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => push("square()  n, r")} disabled={overflow}>
              Call square()
            </Button>
            <Button onClick={() => push(`fact(${7 - frames.length})  n`)} disabled={overflow}>
              Recursive call
            </Button>
            <Button onClick={pop} disabled={frames.length <= 1 || overflow}>
              Return
            </Button>
            <Button onClick={malloc} disabled={overflow}>
              malloc(64 KB)
            </Button>
            <div className="flex-1" />
            <Button onClick={reset} variant="ghost">
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div>
          <PanelTitle>program.c (click a line)</PanelTitle>
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-50/60 py-2 font-mono text-[12.5px] leading-[1.55]">
            {CODE.map((c, i) => {
              const clickable = c.regions.length > 0;
              const on = line === i;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!clickable}
                  onClick={() => {
                    setLine(i);
                    setMsg(null);
                  }}
                  className={`flex w-full items-center gap-2 whitespace-pre px-3 text-left transition-colors ${on ? "bg-indigo-100/80" : clickable ? "hover:bg-indigo-50" : ""}`}
                >
                  <span className="w-5 shrink-0 select-none text-right text-zinc-300">{i + 1}</span>
                  <span className="min-w-0 flex-1 text-zinc-800 max-sm:whitespace-pre-wrap max-sm:[overflow-wrap:anywhere]">{c.code || " "}</span>
                  {on &&
                    c.regions.map((r) => (
                      <span key={r} className="size-2 shrink-0 rounded-full" style={{ background: REGION[r].color }} />
                    ))}
                </button>
              );
            })}
          </div>
          {line !== null && sel.length > 0 && (
            <div className="mt-3 space-y-2">
              {sel.map((r) => (
                <div key={r} className="pi-pop rounded-lg px-3 py-2 text-[13px] text-zinc-700" style={{ background: `${REGION[r].color}14`, boxShadow: `inset 3px 0 0 ${REGION[r].color}` }}>
                  <span className="font-semibold" style={{ color: REGION[r].color === C.yellow ? "#a16207" : REGION[r].color }}>
                    {REGION[r].name}
                  </span>{" "}
                  <span className="font-mono text-[11px] text-zinc-500">{REGION[r].perms}</span>: {REGION[r].about}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <div className="relative w-[4.5rem] shrink-0 font-mono text-[10px] text-zinc-500" style={{ height: H }}>
            <span className="absolute right-0" style={{ top: 2 }}>
              high
            </span>
            <span className="absolute right-0" style={{ top: KERNEL_H + 2 }}>
              {REGION.stack.addr}
            </span>
            <span className="absolute right-0" style={{ top: MMAP_Y + 2 }}>
              {REGION.mmap.addr}
            </span>
            <span className="absolute right-0" style={{ top: HEAP_BASE - 14 }}>
              {REGION.heap.addr}
            </span>
            <span className="absolute right-0" style={{ top: H - 14 }}>
              low
            </span>
          </div>
          <div className="relative min-w-0 flex-1 overflow-hidden rounded-xl border border-zinc-300 bg-white" style={{ height: H }}>
            {/* kernel */}
            <div className="absolute inset-x-0 flex items-center justify-center text-[11.5px] font-semibold text-zinc-200" style={regionStyle("kernel", 0, KERNEL_H)}>
              kernel space (no user access)
            </div>
            {/* stack */}
            <div className="absolute inset-x-0 transition-all duration-300" style={{ ...regionStyle("stack", KERNEL_H, Math.min(stackH, STACK_LIMIT_Y + 30 - KERNEL_H)), zIndex: overflow ? 5 : undefined }}>
              <div className="px-2 pt-0.5 text-[10.5px] font-semibold" style={{ color: C.blue }}>
                stack ↓
              </div>
              {frames.map((f, i) => {
                const bad = overflow && i === frames.length - 1;
                return (
                  <div
                    key={`${i}-${f}`}
                    className={`pi-pop mx-2 mb-[3px] flex items-center justify-between rounded-md px-2 font-mono text-[11px] ${bad ? "osn-shake" : ""}`}
                    style={{ height: FRAME_H - 3, background: bad ? C.red : i === frames.length - 1 ? C.blue : "#ffffffcc", color: bad || i === frames.length - 1 ? "#fff" : C.text }}
                  >
                    <span>{f}</span>
                    {i === frames.length - 1 && <span className="text-[9.5px] opacity-80">← SP</span>}
                  </div>
                );
              })}
            </div>
            {/* guard */}
            <div
              className="absolute inset-x-0 flex items-center justify-end pr-2 text-[9.5px] font-semibold"
              style={{ top: STACK_LIMIT_Y, height: 8, background: "repeating-linear-gradient(135deg, #fecaca 0 4px, #fff 4px 8px)", color: C.red }}
            >
              <span className="-mt-4">guard page</span>
            </div>
            {/* mmap */}
            <div className="absolute inset-x-0 flex items-center px-2 text-[11px] font-semibold" style={{ ...regionStyle("mmap", MMAP_Y, MMAP_H), color: C.violet }}>
              libc.so, mmap regions
            </div>
            <div className="absolute inset-x-0 flex items-center justify-center text-[10.5px] italic text-zinc-400" style={{ top: MMAP_Y + MMAP_H, height: Math.max(0, HEAP_BASE - heapH - 16 - MMAP_Y - MMAP_H) }}>
              {HEAP_BASE - heapH - 16 - MMAP_Y - MMAP_H > 24 && "unmapped gap"}
            </div>
            {/* heap */}
            <div className="absolute inset-x-0 transition-all duration-300" style={regionStyle("heap", HEAP_BASE - heapH - 16, heapH + 16)}>
              <div className="flex flex-col-reverse">
                <div className="px-2 text-[10.5px] font-semibold" style={{ color: C.orange }}>
                  heap ↑
                </div>
                {blocks.map((b, i) =>
                  b.used ? (
                    <button
                      key={`u${b.id}`}
                      type="button"
                      onClick={() => free(i)}
                      title="Click to free"
                      className="pi-pop mx-2 mb-[2px] flex items-center justify-between rounded-md px-2 font-mono text-[11px] text-white hover:opacity-80"
                      style={{ height: BLOCK_H - 2, background: C.orange }}
                    >
                      <span>64 KB block #{b.id}</span>
                      <span className="text-[9.5px] opacity-80">free()</span>
                    </button>
                  ) : (
                    <div
                      key={`h${i}`}
                      className="mx-2 mb-[2px] flex items-center rounded-md px-2 font-mono text-[10.5px] text-zinc-500"
                      style={{ height: BLOCK_H - 2, background: "repeating-linear-gradient(135deg, #fff 0 5px, #fde7d9 5px 9px)", boxShadow: `inset 0 0 0 1px ${C.orange}66` }}
                    >
                      hole (free)
                    </div>
                  ),
                )}
              </div>
            </div>
            {/* bss / data / text */}
            <div className="absolute inset-x-0 flex items-center px-2 text-[11px] font-semibold text-amber-700" style={regionStyle("bss", HEAP_BASE, BSS_H)}>
              .bss: table[1000], calls
            </div>
            <div className="absolute inset-x-0 flex items-center px-2 text-[11px] font-semibold" style={{ ...regionStyle("data", HEAP_BASE + BSS_H, DATA_H), color: "#047857" }}>
              .data: counter = 5, msg
            </div>
            <div className="absolute inset-x-0 flex flex-col justify-center px-2 text-[11px] font-semibold" style={{ ...regionStyle("text", H - TEXT_H, TEXT_H), color: C.green }}>
              <span>.text: main, square (machine code)</span>
              <span className="font-normal text-zinc-500">.rodata: &quot;hello&quot;</span>
            </div>
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Process states.
// ------------------------------------------------------------------

type PState = "new" | "ready" | "running" | "waiting" | "terminated";

const STATE_POS: Record<PState, [number, number]> = {
  new: [70, 70],
  ready: [245, 70],
  running: [455, 70],
  terminated: [625, 70],
  waiting: [350, 215],
};

const STATE_LABEL: Record<PState, string> = { new: "New", ready: "Ready", running: "Running", waiting: "Waiting", terminated: "Terminated" };

type PEvent = { id: string; label: string; from: PState; to: PState; why: string };

const EVENTS: PEvent[] = [
  { id: "admit", label: "admit", from: "new", to: "ready", why: "The kernel has built the PCB and address space; the process joins the run queue." },
  { id: "dispatch", label: "dispatch", from: "ready", to: "running", why: "The scheduler picked it: its registers are loaded onto a core and it runs." },
  { id: "preempt", label: "timer interrupt", from: "running", to: "ready", why: "Its time slice ran out (or a higher-priority task woke up). It's still runnable, so it goes back to the run queue." },
  { id: "block", label: "read() / sleep()", from: "running", to: "waiting", why: "It asked for something slow (disk, network, a lock). Instead of spinning, it blocks and leaves the CPU to others." },
  { id: "wake", label: "I/O done", from: "waiting", to: "ready", why: "The data arrived; an interrupt handler wakes it up. It is runnable again but must wait for a core: Waiting never jumps straight to Running." },
  { id: "exit", label: "exit()", from: "running", to: "terminated", why: "It exited. Until the parent calls wait() it stays a zombie: just a PCB holding the exit status." },
];

export function ProcessStates() {
  const [hist, setHist] = useState<PState[]>(["new"]);
  const [why, setWhy] = useState("A process is born in New. Fire the events that are legal from its current state and watch it move.");
  const cur = hist[hist.length - 1];
  const prev = hist.length > 1 ? hist[hist.length - 2] : cur;
  const visits = (s: PState) => hist.filter((h) => h === s).length;

  // [from, to, label, perpendicular offset, label dx, label dy]
  const arrows: [PState, PState, string, number, number, number][] = [
    ["new", "ready", "admit", 0, 0, -8],
    ["ready", "running", "dispatch", -14, 0, -8],
    ["running", "ready", "timer interrupt", -14, 0, 16],
    ["running", "waiting", "read() / sleep()", 0, 58, 4],
    ["waiting", "ready", "I/O done", 0, -40, 4],
    ["running", "terminated", "exit()", 0, 0, -8],
  ];

  return (
    <Figure
      title="The life of a process"
      caption="Only events that are legal from the current state are enabled. Notice there is no edge from Waiting to Running: a woken process always goes through the run queue."
      controls={
        <div className="flex flex-wrap items-center gap-2">
          {EVENTS.map((e) => (
            <Button
              key={e.id}
              size="sm"
              disabled={e.from !== cur}
              onClick={() => {
                setHist([...hist, e.to]);
                setWhy(e.why);
              }}
            >
              {e.label}
            </Button>
          ))}
          <div className="flex-1" />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setHist(["new"]);
              setWhy("A process is born in New. Fire the events that are legal from its current state and watch it move.");
            }}
          >
            Reset
          </Button>
        </div>
      }
    >
      <AnimStyles />
      <Narration>{why}</Narration>
      <svg viewBox="0 0 700 270" className="mt-3 block h-auto w-full" role="img" aria-label="Process state diagram with a token showing the current state">
        <defs>
          <marker id="ps-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0L10,5L0,10Z" fill={C.muted} />
          </marker>
        </defs>
        {arrows.map(([a, b, label, off, ldx, ldy], i) => {
          const [x1, y1] = STATE_POS[a];
          const [x2, y2] = STATE_POS[b];
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.hypot(dx, dy);
          const ux = dx / len;
          const uy = dy / len;
          const nx = -uy * off;
          const ny = ux * off;
          const r = 46;
          const sx = x1 + ux * r + nx;
          const sy = y1 + uy * (r - 14) + ny;
          const ex = x2 - ux * r + nx;
          const ey = y2 - uy * (r - 14) + ny;
          const live = a === cur;
          return (
            <g key={i}>
              <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={live ? C.indigo : C.faint} strokeWidth={live ? 2.2 : 1.6} markerEnd="url(#ps-arrow)" />
              <text
                x={(sx + ex) / 2 + ldx}
                y={(sy + ey) / 2 + ldy}
                textAnchor="middle"
                fontSize={11}
                fill={live ? C.indigo : C.muted}
                fontWeight={live ? 650 : 500}
                paintOrder="stroke"
                stroke="#fff"
                strokeWidth={4}
              >
                {label}
              </text>
            </g>
          );
        })}
        {(Object.keys(STATE_POS) as PState[]).map((s) => {
          const [x, y] = STATE_POS[s];
          const on = s === cur;
          const col = s === "running" ? C.green : s === "waiting" ? C.yellow : s === "terminated" ? C.red : s === "ready" ? C.blue : C.muted;
          return (
            <g key={s}>
              <rect x={x - 52} y={y - 22} width={104} height={44} rx={12} fill={on ? col : "#fff"} fillOpacity={on ? 0.14 : 1} stroke={col} strokeWidth={on ? 2.5 : 1.5} />
              <text x={x} y={y - 2} textAnchor="middle" fontSize={13} fontWeight={650} fill={C.ink}>
                {STATE_LABEL[s]}
              </text>
              <text x={x} y={y + 13} textAnchor="middle" fontSize={10} fill={C.muted}>
                visited {visits(s)}×
              </text>
            </g>
          );
        })}
        <g key={hist.length} className="osn-anim" style={flyStyle(STATE_POS[prev][0], STATE_POS[prev][1] - 36, STATE_POS[cur][0], STATE_POS[cur][1] - 36, 550, "stay")}>
          <circle r={11} fill={C.indigo} stroke="#fff" strokeWidth={2} />
          <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">
            P
          </text>
        </g>
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
        <span className="font-semibold uppercase tracking-wide">History:</span>
        {hist.slice(-10).map((h, i) => (
          <Chip key={`${hist.length}-${i}`}>{STATE_LABEL[h]}</Chip>
        ))}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Threads share, processes copy.
// ------------------------------------------------------------------

type Mode = "threads" | "processes";

function MemCell({ label, value, color, flash }: { label: string; value: string | number; color: string; flash: string | null }) {
  return (
    <div className="rounded-lg px-2.5 py-1.5" style={{ background: `${color}14`, boxShadow: `inset 0 0 0 1px ${color}55` }}>
      <div className="text-[10.5px] font-semibold uppercase tracking-wide" style={{ color }}>
        {label}
      </div>
      <div key={flash ?? "x"} className={`font-mono text-[15px] font-bold text-zinc-900 ${flash ? "pi-pop" : ""}`}>
        {value}
      </div>
    </div>
  );
}

function StaticCell({ label, body }: { label: string; body: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 px-2.5 py-1.5 ring-1 ring-zinc-200">
      <div className="text-[10.5px] font-semibold uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="whitespace-pre-line font-mono text-[12px] text-zinc-700">{body}</div>
    </div>
  );
}

export function ThreadsVsProcesses() {
  const [mode, setMode] = useState<Mode>("threads");
  const [shared, setShared] = useState(0);
  const [copy, setCopy] = useState<[number, number]>([0, 0]);
  const [mine, setMine] = useState<[number, number]>([0, 0]);
  const [last, setLast] = useState<{ w: 0 | 1; n: number } | null>(null);

  function run(w: 0 | 1) {
    if (mode === "threads") setShared(shared + 1);
    else setCopy(w === 0 ? [copy[0] + 1, copy[1]] : [copy[0], copy[1] + 1]);
    setMine(w === 0 ? [mine[0] + 1, mine[1]] : [mine[0], mine[1] + 1]);
    setLast({ w, n: (last?.n ?? 0) + 1 });
  }
  function switchMode(m: Mode) {
    setMode(m);
    setShared(0);
    setCopy([0, 0]);
    setMine([0, 0]);
    setLast(null);
  }

  const seen = (w: 0 | 1) => (mode === "threads" ? shared : copy[w]);
  const names = ["A", "B"];
  const fl = (w: 0 | 1) => (last && last.w === w ? `${last.n}` : null);
  const flShared = last ? `${last.n}` : null;

  const narration =
    !last
      ? mode === "threads"
        ? "Two threads in ONE process. Each run does counter++ (a global) and mine++ (a local). Click both workers."
        : "Two processes (a parent and its fork()ed child). Same program, same code: counter++ and mine++. Click both workers."
      : mode === "threads"
        ? `Worker ${names[last.w]} incremented the single shared counter: both threads now read ${shared}. But mine is per-thread: it lives on each thread's own stack.`
        : `Worker ${names[last.w]} incremented ITS copy of counter. A reads ${copy[0]}, B reads ${copy[1]}: after fork() the two address spaces are separate, so writes never leak across.`;

  return (
    <Figure
      title="Threads share an address space, processes don't"
      caption="Run the same code as two threads and as two processes. Globals and the heap are shared by threads (convenient, but now you need locks); processes need explicit IPC to share anything."
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-3">
            <Segmented
              label="Run the workers as"
              value={mode}
              onChange={switchMode}
              options={[
                { value: "threads", label: "2 threads, 1 process" },
                { value: "processes", label: "2 processes" },
              ]}
            />
            <div className="flex-1" />
            <Button onClick={() => run(0)}>Run worker A</Button>
            <Button onClick={() => run(1)}>Run worker B</Button>
            <Button variant="ghost" onClick={() => switchMode(mode)}>
              Reset
            </Button>
          </div>
          <Readouts cols={4}>
            <Readout label="A reads counter" value={seen(0)} color={C.blue} />
            <Readout label="B reads counter" value={seen(1)} color={C.orange} />
            <Readout label="A's mine" value={mine[0]} />
            <Readout label="B's mine" value={mine[1]} />
          </Readouts>
        </div>
      }
    >
      <Narration>{narration}</Narration>
      <div className="mt-4">
        {mode === "threads" ? (
          <div className="pi-pop rounded-2xl border-2 border-zinc-300 p-3">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-[13px] font-semibold text-zinc-800">
              Process <Chip>PID 4242</Chip>
              <span className="text-xs font-normal text-zinc-500">one address space, one page table, one fd table</span>
            </div>
            <PanelTitle>Shared by every thread</PanelTitle>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StaticCell label="code (.text)" body="worker()" />
              <MemCell label="global counter" value={shared} color={C.violet} flash={flShared} />
              <StaticCell label="heap" body="malloc'd data" />
              <StaticCell label="open files" body="fd 0 1 2 3(sock)" />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {([0, 1] as const).map((w) => (
                <div key={w} className="rounded-xl border p-2.5" style={{ borderColor: w === 0 ? C.blue : C.orange, background: w === 0 ? "#257de00a" : "#f472300a" }}>
                  <div className="mb-2 flex items-center gap-2 text-[12.5px] font-semibold" style={{ color: w === 0 ? C.blue : C.orange }}>
                    Thread {names[w]} <Chip color={w === 0 ? C.blue : C.orange}>TID {4242 + w}</Chip>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <MemCell label="own stack: mine" value={mine[w]} color={w === 0 ? C.blue : C.orange} flash={fl(w)} />
                    <StaticCell label="own registers" body={w === 0 ? "PC 0x4011a6\nSP 0x7ffd…" : "PC 0x4011b2\nSP 0x7f8a…"} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="pi-pop grid gap-3 sm:grid-cols-2">
            {([0, 1] as const).map((w) => (
              <div key={w} className="rounded-2xl border-2 p-3" style={{ borderColor: w === 0 ? C.blue : C.orange }}>
                <div className="mb-2 flex flex-wrap items-center gap-2 text-[13px] font-semibold" style={{ color: w === 0 ? C.blue : C.orange }}>
                  {w === 0 ? "Parent" : "Child"} process <Chip color={w === 0 ? C.blue : C.orange}>PID {4242 + w}</Chip>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <StaticCell label="code (.text)" body="worker()" />
                  <MemCell label="its own counter" value={copy[w]} color={C.violet} flash={fl(w)} />
                  <MemCell label="stack: mine" value={mine[w]} color={w === 0 ? C.blue : C.orange} flash={fl(w)} />
                  <StaticCell label="open files" body="copy of fd table" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Context switch step-through.
// ------------------------------------------------------------------

type Regs = { PC: string; SP: string; RAX: string; CR3: string };

const P1: Regs = { PC: "0x4011a6", SP: "0x7ffd2e40", RAX: "42", CR3: "0x1a000" };
const P2_PROC: Regs = { PC: "0x5530f0", SP: "0x7ffc9a10", RAX: "7", CR3: "0x2b000" };
const P2_THREAD: Regs = { PC: "0x401f30", SP: "0x7f8a1c20", RAX: "7", CR3: "0x1a000" };
const STALE: Regs = { PC: "0x401002", SP: "0x7ffd2f00", RAX: "13", CR3: "0x1a000" };

type CsStep = {
  title: string;
  text: (thread: boolean) => string;
  cpu: "p1" | "p2" | "mixed";
  mode: "user" | "kernel";
  pcb1: "stale" | "saved";
  s1: string;
  s2: string;
  changed: ("cpu" | "pcb1" | "cr3" | "q" | "s1" | "s2")[];
};

const CS_STEPS: CsStep[] = [
  {
    title: "P1 running",
    text: () => "P1 runs in user mode. Its live state is in the CPU registers: program counter, stack pointer, general registers, and CR3 (the page-table base).",
    cpu: "p1",
    mode: "user",
    pcb1: "stale",
    s1: "RUNNING",
    s2: "READY",
    changed: [],
  },
  {
    title: "Timer interrupt",
    text: () => "Tick! The timer interrupt fires. The CPU switches to kernel mode and jumps to the interrupt handler on the kernel stack. P1's user code is frozen mid-instruction stream.",
    cpu: "p1",
    mode: "kernel",
    pcb1: "stale",
    s1: "RUNNING",
    s2: "READY",
    changed: [],
  },
  {
    title: "Save P1",
    text: () => "The kernel saves P1's registers into P1's PCB (Linux: task_struct + kernel stack). Without this, P1 could never resume where it was.",
    cpu: "p1",
    mode: "kernel",
    pcb1: "saved",
    s1: "READY",
    s2: "READY",
    changed: ["pcb1", "s1"],
  },
  {
    title: "Pick next",
    text: () => "The scheduler chooses the next task from the run queue: P2. (Which one and why is the CPU scheduling lesson.)",
    cpu: "p1",
    mode: "kernel",
    pcb1: "saved",
    s1: "READY",
    s2: "READY",
    changed: ["q"],
  },
  {
    title: "Switch address space",
    text: (thread) =>
      thread
        ? "P2 is another thread of the SAME process: same page table, so CR3 is left alone. The TLB and caches stay warm. This is the main reason thread switches are cheaper."
        : "P2 is a different process: load its page-table base into CR3. The old TLB entries are useless now (flushed, or kept apart by PCID tags), and caches are full of P1's data.",
    cpu: "mixed",
    mode: "kernel",
    pcb1: "saved",
    s1: "READY",
    s2: "READY",
    changed: ["cr3"],
  },
  {
    title: "Restore P2",
    text: () => "Load P2's saved registers from its PCB into the CPU: PC, SP, general registers.",
    cpu: "p2",
    mode: "kernel",
    pcb1: "saved",
    s1: "READY",
    s2: "READY",
    changed: ["cpu"],
  },
  {
    title: "Resume P2",
    text: () =>
      "Return from the interrupt to user mode. P2 continues at exactly the instruction it was stopped at, unaware it was ever paused. Everything in steps 2 to 6 was pure overhead: no user work got done.",
    cpu: "p2",
    mode: "user",
    pcb1: "saved",
    s1: "READY",
    s2: "RUNNING",
    changed: ["s2"],
  },
];

function RegTable({ regs, highlight, dim, onlyCr3 }: { regs: Regs; highlight?: boolean; dim?: boolean; onlyCr3?: boolean }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 font-mono text-[12px]">
      {(Object.keys(regs) as (keyof Regs)[]).map((k) => {
        const hl = highlight && (!onlyCr3 || k === "CR3");
        return (
          <div key={k} className="contents">
            <span className="text-zinc-400">{k}</span>
            <span className={`rounded px-1 transition-colors duration-300 ${hl ? "bg-amber-100 font-semibold text-zinc-900" : dim ? "text-zinc-300" : "text-zinc-800"}`}>{regs[k]}</span>
          </div>
        );
      })}
    </div>
  );
}

export function ContextSwitch() {
  const [thread, setThread] = useState(false);
  const st = useStepper(CS_STEPS.length, { interval: 2200 });
  const step = CS_STEPS[st.i];
  const P2 = thread ? P2_THREAD : P2_PROC;
  const cpuRegs: Regs = step.cpu === "p1" ? P1 : step.cpu === "p2" ? P2 : { ...P1, CR3: P2.CR3 };
  const ch = (k: CsStep["changed"][number]) => step.changed.includes(k);
  const stateColor = (s: string) => (s === "RUNNING" ? C.green : C.blue);

  return (
    <Figure
      title="A context switch, register by register"
      caption={
        <>
          Step through a timer-driven switch from P1 to P2. Then flip the toggle so P2 is a thread of the same process and watch step 5 become (almost)
          free.
        </>
      }
      controls={
        <div className="space-y-3">
          <Toggle label="P2 is a thread of the same process as P1" checked={thread} onChange={setThread} />
          <StepControls stepper={st} label={`Step ${st.i + 1} of ${CS_STEPS.length}: ${step.title}`} />
        </div>
      }
    >
      <Narration>{step.text(thread)}</Narration>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border-2 p-3" style={{ borderColor: step.mode === "kernel" ? C.red : C.green }}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-zinc-900">CPU core</span>
            <span key={step.mode} className="pi-pop">
              <Chip solid color={step.mode === "kernel" ? C.red : C.green}>
                {step.mode} mode
              </Chip>
            </span>
          </div>
          <div key={`cpu-${st.i}-${thread}`} className={ch("cpu") || ch("cr3") ? "pi-pop" : ""}>
            <RegTable regs={cpuRegs} highlight={ch("cpu") || ch("cr3")} onlyCr3={ch("cr3")} />
          </div>
          <div className="mt-2 text-[11.5px] text-zinc-500">
            running:{" "}
            <strong className="text-zinc-800">{step.cpu === "p2" && step.mode === "user" ? "P2" : step.mode === "kernel" ? "kernel (on behalf of the switch)" : "P1"}</strong>
          </div>
          {ch("cr3") && (
            <div className="pi-pop mt-2 rounded-lg px-2 py-1 text-[11.5px] font-medium" style={{ background: thread ? "#00b89418" : "#ec464718", color: thread ? "#047857" : C.red }}>
              {thread ? "CR3 unchanged: TLB stays warm" : "CR3 ← 0x2b000: TLB entries for P1 invalid"}
            </div>
          )}
        </div>
        {(
          [
            ["P1", step.s1, step.pcb1 === "saved" ? P1 : STALE, step.pcb1 !== "saved", ch("pcb1"), ch("s1")],
            ["P2", step.s2, P2, false, false, ch("s2")],
          ] as const
        ).map(([name, s, regs, dim, hl, sch]) => (
          <div key={name} className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[13px] font-semibold text-zinc-900">
                PCB of {name} {thread && name === "P2" ? "(thread)" : ""}
              </span>
              <span key={`${name}-${s}`} className={sch ? "pi-pop" : ""}>
                <Chip color={stateColor(s)}>{s}</Chip>
              </span>
            </div>
            <div key={`${name}-${st.i}`} className={hl ? "pi-pop" : ""}>
              <RegTable regs={regs} highlight={hl} dim={dim} />
            </div>
            <div className="mt-2 text-[11px] text-zinc-500">{dim ? "stale: saved at P1's previous switch" : "saved registers, PID, state, open files, page-table pointer…"}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[12px] text-zinc-600">
        <span className="font-semibold uppercase tracking-wide text-zinc-400">Run queue</span>
        {st.i < 5 && (
          <span className={ch("q") ? "osn-pulse" : ""}>
            <Chip color={C.blue}>{st.i >= 3 ? "P2 ← picked" : "P2"}</Chip>
          </span>
        )}
        {st.i >= 2 && (
          <span className="pi-pop">
            <Chip color={C.blue}>P1</Chip>
          </span>
        )}
      </div>
      <div className="mt-3">
        <div className="flex h-7 overflow-hidden rounded-lg text-[11px] font-semibold text-white ring-1 ring-zinc-200">
          <div className="flex items-center justify-center" style={{ width: "38%", background: C.blue }}>
            P1 user code
          </div>
          <div className="flex items-center justify-center transition-opacity duration-300" style={{ width: "24%", background: st.i >= 1 ? C.red : "#e4e4e7", opacity: st.i >= 1 ? 1 : 0.6 }}>
            {st.i >= 1 ? "switch overhead" : ""}
          </div>
          <div className="flex items-center justify-center transition-opacity duration-300" style={{ width: "38%", background: st.i >= 6 ? C.orange : "#e4e4e7" }}>
            {st.i >= 6 ? "P2 user code" : ""}
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. fork() with copy-on-write.
// ------------------------------------------------------------------

type Pte = { name: string; frame: number; writable: boolean; cow: boolean };
type PFrame = { label: string; refs: number; ver: number } | null;
type ForkSt = { parent: Pte[]; child: Pte[] | null; frames: PFrame[]; faults: number; copies: number; msg: string; hot: { who: "parent" | "child"; name: string } | null; exec: boolean };

const NFRAMES = 8;

function initFork(): ForkSt {
  const frames: PFrame[] = Array.from({ length: NFRAMES }, () => null);
  frames[1] = { label: "code", refs: 1, ver: 0 };
  frames[3] = { label: "data", refs: 1, ver: 0 };
  frames[4] = { label: "heap", refs: 1, ver: 0 };
  frames[6] = { label: "stack", refs: 1, ver: 0 };
  return {
    parent: [
      { name: "text", frame: 1, writable: false, cow: false },
      { name: "data", frame: 3, writable: true, cow: false },
      { name: "heap", frame: 4, writable: true, cow: false },
      { name: "stack", frame: 6, writable: true, cow: false },
    ],
    child: null,
    frames,
    faults: 0,
    copies: 0,
    msg: "One process, four virtual pages mapped to four physical frames. Call fork().",
    hot: null,
    exec: false,
  };
}

function doFork(s: ForkSt): ForkSt {
  const frames = s.frames.map((f) => (f ? { ...f } : null));
  for (const p of s.parent) frames[p.frame]!.refs += 1;
  const mark = (p: Pte): Pte => (p.writable || p.cow ? { ...p, writable: false, cow: true } : { ...p });
  return {
    ...s,
    parent: s.parent.map(mark),
    child: s.parent.map(mark),
    frames,
    msg: "fork(): the child gets a COPY OF THE PAGE TABLE, not of the memory. Both map the same frames, and every writable page is now read-only + copy-on-write. Nothing was copied yet.",
    hot: null,
  };
}

function doWrite(s: ForkSt, who: "parent" | "child", name: string): ForkSt {
  const pt = who === "parent" ? s.parent : s.child;
  if (!pt) return s;
  const idx = pt.findIndex((p) => p.name === name);
  if (idx < 0) return s;
  const pte = pt[idx];
  const frames = s.frames.map((f) => (f ? { ...f } : null));
  const Who = who === "parent" ? "Parent" : "Child";
  let next: Pte;
  let msg: string;
  let faults = s.faults;
  let copies = s.copies;
  if (pte.writable) {
    frames[pte.frame]!.ver += 1;
    next = pte;
    msg = `${Who} writes ${name}: the page is privately writable, so the write just happens. No fault, no copy.`;
  } else if (!pte.cow) {
    return { ...s, msg: `${Who} tries to write ${name}: it's genuinely read-only, so this is a real protection fault (SIGSEGV).`, hot: { who, name } };
  } else if (frames[pte.frame]!.refs > 1) {
    const free = frames.findIndex((f, i) => f === null && i > 0);
    if (free < 0) return { ...s, msg: "Out of physical frames in this toy. Reset to try again.", hot: null };
    frames[pte.frame]!.refs -= 1;
    frames[free] = { label: name, refs: 1, ver: frames[pte.frame]!.ver + 1 };
    next = { ...pte, frame: free, writable: true, cow: false };
    faults += 1;
    copies += 1;
    msg = `${Who} writes ${name} → page fault (the page is read-only). The kernel sees it is copy-on-write and shared (refs > 1), copies frame F${pte.frame} into free frame F${free}, maps it writable for the ${who}, and restarts the write. Only this one page was copied.`;
  } else {
    frames[pte.frame]!.ver += 1;
    next = { ...pte, writable: true, cow: false };
    faults += 1;
    msg = `${Who} writes ${name} → page fault, but F${pte.frame} now has only one owner. No copy needed: the kernel just marks it writable again.`;
  }
  const newPt = pt.map((p, i) => (i === idx ? next : p));
  return { ...s, frames, faults, copies, msg, hot: { who, name }, parent: who === "parent" ? newPt : s.parent, child: who === "child" ? newPt : s.child };
}

function doExec(s: ForkSt): ForkSt {
  if (!s.child) return s;
  const frames = s.frames.map((f) => (f ? { ...f } : null));
  for (const p of s.child) {
    frames[p.frame]!.refs -= 1;
    if (frames[p.frame]!.refs === 0) frames[p.frame] = null;
  }
  const take = (label: string) => {
    const i = frames.findIndex((f, k) => f === null && k > 0);
    frames[i] = { label, refs: 1, ver: 0 };
    return i;
  };
  const child: Pte[] = [
    { name: "ls text", frame: take("ls code"), writable: false, cow: false },
    { name: "ls data", frame: take("ls data"), writable: true, cow: false },
    { name: "ls stack", frame: take("ls stack"), writable: true, cow: false },
  ];
  return {
    ...s,
    frames,
    child,
    exec: true,
    hot: null,
    msg: "exec(\"/bin/ls\"): the child throws away its whole address space (dropping its references to the parent's frames) and loads a new program. Thanks to COW, fork+exec copied almost nothing. The parent's pages are writable again on their next write (refs = 1).",
  };
}

export function ForkCow() {
  const [s, setS] = useState<ForkSt>(initFork);
  const [who, setWho] = useState<"parent" | "child">("child");
  const used = s.frames.filter(Boolean).length;
  const rowY = (i: number) => 46 + i * 44;
  const frameY = (f: number) => 22 + f * 36;
  const writable = (who === "parent" ? s.parent : (s.child ?? [])).filter((p) => p.name !== "text" && p.name !== "ls text");

  const ptBlock = (pt: Pte[], x: number, owner: "parent" | "child", color: string) =>
    pt.map((p, i) => {
      const y = rowY(i);
      const hot = s.hot && s.hot.who === owner && s.hot.name === p.name;
      const badge = p.cow ? "COW" : p.writable ? "RW" : "R";
      const bcol = p.cow ? C.red : p.writable ? C.green : C.muted;
      return (
        <g key={`${owner}-${p.name}-${p.frame}`} className="osn-anim" style={{ animation: "osn-appear 350ms ease-out both" }}>
          <rect x={x} y={y} width={150} height={32} rx={7} fill={hot ? `${color}22` : "#fff"} stroke={color} strokeWidth={hot ? 2.2 : 1.2} />
          <text x={x + 10} y={y + 20} fontSize={12} fontWeight={600} fill={C.ink}>
            {p.name}
          </text>
          <text x={x + 82} y={y + 20} fontSize={11} fill={C.text} fontFamily="ui-monospace, monospace">
            F{p.frame}
          </text>
          <rect x={x + 108} y={y + 8} width={36} height={16} rx={4} fill={bcol} />
          <text x={x + 126} y={y + 20} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#fff">
            {badge}
          </text>
        </g>
      );
    });

  return (
    <Figure
      title="fork() and copy-on-write"
      caption={
        <>
          Fork, then make the parent or the child write to a page. Watch which frames get copied, when, and the reference counts on each physical frame.
          Finish with exec() to see why fork+exec is cheap even for a huge parent.
        </>
      }
      controls={
        <div className="space-y-3">
          <Readouts cols={4}>
            <Readout label="Physical frames used" value={`${used} / ${NFRAMES}`} />
            <Readout label="COW page faults" value={s.faults} color={C.red} />
            <Readout label="Pages copied" value={s.copies} color={C.orange} />
            <Readout label="Processes" value={s.child ? 2 : 1} />
          </Readouts>
          <div className="flex flex-wrap items-end gap-2">
            <Button variant="primary" onClick={() => setS(doFork(s))} disabled={!!s.child}>
              fork()
            </Button>
            <Segmented
              size="sm"
              value={who}
              onChange={setWho}
              options={[
                { value: "parent", label: "parent writes" },
                { value: "child", label: "child writes" },
              ]}
            />
            {writable.map((p) => (
              <Button key={p.name} size="sm" onClick={() => setS(doWrite(s, who, p.name))} disabled={!s.child && who === "child"}>
                write {p.name}
              </Button>
            ))}
            <Button size="sm" onClick={() => setS(doExec(s))} disabled={!s.child || s.exec}>
              child: exec(&quot;ls&quot;)
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setS(initFork())}>
              Reset
            </Button>
          </div>
        </div>
      }
    >
      <AnimStyles />
      <Narration>{s.msg}</Narration>
      <svg viewBox="0 0 640 318" className="mt-3 block h-auto w-full" role="img" aria-label="Parent and child page tables pointing at shared physical frames">
        <text x={85} y={30} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.blue}>
          Parent page table
        </text>
        <text x={320} y={14} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.ink}>
          Physical memory
        </text>
        <text x={555} y={30} textAnchor="middle" fontSize={12} fontWeight={700} fill={s.child ? C.orange : C.faint}>
          {s.child ? (s.exec ? "Child (after exec)" : "Child page table") : "(no child yet)"}
        </text>
        {/* links */}
        {s.parent.map((p, i) => (
          <line key={`lp${i}-${p.frame}`} x1={160} y1={rowY(i) + 16} x2={250} y2={frameY(p.frame) + 15} stroke={C.blue} strokeWidth={1.8} opacity={0.75} className="osn-anim" style={{ animation: "osn-appear 400ms ease-out both" }} />
        ))}
        {s.child?.map((p, i) => (
          <line key={`lc${i}-${p.frame}`} x1={480} y1={rowY(i) + 16} x2={390} y2={frameY(p.frame) + 15} stroke={C.orange} strokeWidth={1.8} opacity={0.75} className="osn-anim" style={{ animation: "osn-appear 400ms ease-out both" }} />
        ))}
        {ptBlock(s.parent, 10, "parent", C.blue)}
        {s.child && ptBlock(s.child, 480, "child", C.orange)}
        {s.frames.map((f, i) => {
          const y = frameY(i);
          return (
            <g key={`f${i}-${f?.label ?? "free"}-${f?.ver ?? 0}`} className={f ? "osn-anim" : undefined} style={f ? { animation: "osn-appear 350ms ease-out both" } : undefined}>
              <rect x={250} y={y} width={140} height={30} rx={6} fill={f ? (f.refs > 1 ? "#f4723014" : "#fff") : "#fafafa"} stroke={f ? (f.refs > 1 ? C.orange : C.faint) : "#e4e4e7"} strokeDasharray={f ? undefined : "4 3"} />
              <text x={260} y={y + 19} fontSize={10.5} fill={C.muted} fontFamily="ui-monospace, monospace">
                F{i}
              </text>
              <text x={286} y={y + 19} fontSize={11.5} fontWeight={600} fill={f ? C.ink : C.faint}>
                {f ? `${f.label}${f.ver ? ` v${f.ver + 1}` : ""}` : "free"}
              </text>
              {f && (
                <text x={382} y={y + 19} textAnchor="end" fontSize={10.5} fontWeight={700} fill={f.refs > 1 ? C.orange : C.muted}>
                  refs {f.refs}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap gap-3 text-[11.5px] text-zinc-500">
        <span>
          <Chip solid color={C.green}>
            RW
          </Chip>{" "}
          private, writable
        </span>
        <span>
          <Chip solid color={C.red}>
            COW
          </Chip>{" "}
          read-only until someone writes
        </span>
        <span>
          <Chip solid color={C.muted}>
            R
          </Chip>{" "}
          truly read-only (code)
        </span>
      </div>
    </Figure>
  );
}
