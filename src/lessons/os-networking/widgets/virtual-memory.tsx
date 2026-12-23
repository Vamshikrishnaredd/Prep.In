"use client";

import { useMemo, useState } from "react";
import { Button, ControlGrid, Segmented, Slider, Toggle } from "@/components/viz/controls";
import { Figure, Narration, Readout, Readouts } from "@/components/viz/figure";
import { StepControls, useStepper } from "@/components/viz/stepper";
import { Dot, Label, Legend, Plot, Polyline, VLine } from "@/components/viz/plot";
import { C } from "@/components/viz/colors";
import { mulberry32, newSeed, randInt } from "@/lib/rng";
import { fmt } from "@/lib/format";
import { Chip, PanelTitle } from "./_shared";

// ------------------------------------------------------------------
// Shared formatting
// ------------------------------------------------------------------

const hex = (n: number, digits = 4) => `0x${n.toString(16).toUpperCase().padStart(digits, "0")}`;

function fmtNs(ns: number): string {
  if (ns < 1000) return `${fmt(ns, 0)} ns`;
  if (ns < 1e6) return `${fmt(ns / 1000, ns < 1e4 ? 2 : 1)} µs`;
  return `${fmt(ns / 1e6, 2)} ms`;
}

function Bits({ value, groups }: { value: number; groups: { bits: number; color: string; label: string }[] }) {
  const total = groups.reduce((a, g) => a + g.bits, 0);
  return (
    <div className="flex flex-wrap items-end gap-1.5">
      {groups.map((g, gi) => {
        const start = total - groups.slice(0, gi).reduce((a, h) => a + h.bits, 0);
        return (
          <div key={g.label}>
            <div className="flex gap-[2px]">
              {Array.from({ length: g.bits }, (_, k) => {
                const bit = (value >> (start - 1 - k)) & 1;
                return (
                  <span
                    key={k}
                    className="flex h-6 w-[1.05rem] items-center justify-center rounded-[4px] font-mono text-[12px] font-bold"
                    style={{ background: `${g.color}${bit ? "e6" : "26"}`, color: bit ? "#fff" : g.color }}
                  >
                    {bit}
                  </span>
                );
              })}
            </div>
            <div className="mt-0.5 text-center text-[10.5px] font-semibold" style={{ color: g.color }}>
              {g.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------
// 1. Address translation step-through.
// ------------------------------------------------------------------

type Pte = { kind: "mem"; frame: number } | { kind: "disk" } | { kind: "none" };
type TlbE = { vpn: number; frame: number; used: number } | null;
type FrameE = { vpn: number; used: number } | null;
type VM = { pt: Pte[]; tlb: TlbE[]; frames: FrameE[]; clock: number };
type Hl = { tlb?: number; tlbMiss?: boolean; pte?: number; frame?: number; disk?: number };
type VStep = { title: string; text: string; vm: VM; cost: number; hl: Hl; pa?: number; outcome?: "hit" | "miss" | "fault" | "segv" };

const NPAGES = 16;
const NFRAMES = 8;
const T_TLB = 1;
const T_MEM = 100;
const T_DISK = 100_000;

function initialVM(): VM {
  const pt: Pte[] = Array.from({ length: NPAGES }, () => ({ kind: "none" }) as Pte);
  const map: [number, number][] = [
    [0, 2],
    [1, 5],
    [3, 0],
    [4, 7],
    [7, 3],
    [15, 6],
  ];
  const frames: FrameE[] = Array.from({ length: NFRAMES }, () => null);
  map.forEach(([v, f], i) => {
    pt[v] = { kind: "mem", frame: f };
    frames[f] = { vpn: v, used: i };
  });
  for (const v of [2, 5, 8, 14]) pt[v] = { kind: "disk" };
  return { pt, tlb: [{ vpn: 1, frame: 5, used: 4 }, { vpn: 3, frame: 0, used: 5 }, null, null], frames, clock: 6 };
}

const cloneVM = (vm: VM): VM => ({ pt: vm.pt.map((p) => ({ ...p })), tlb: vm.tlb.map((e) => (e ? { ...e } : null)), frames: vm.frames.map((f) => (f ? { ...f } : null)), clock: vm.clock });

function translate(vm0: VM, va: number): { steps: VStep[]; final: VM } {
  const vm = cloneVM(vm0);
  vm.clock += 1;
  const now = vm.clock;
  const vpn = va >> 12;
  const off = va & 0xfff;
  const steps: VStep[] = [];
  const push = (s: Omit<VStep, "vm">) => steps.push({ ...s, vm: cloneVM(vm) });
  let cost = 0;

  push({
    title: "Split the address",
    text: `With 4 KB pages the low 12 bits are the offset inside the page and the remaining high bits are the virtual page number. ${hex(va)} → VPN ${vpn} (0x${vpn.toString(16).toUpperCase()}), offset ${hex(off, 3)}.`,
    cost,
    hl: {},
  });

  cost += T_TLB;
  let frame: number;
  let outcome: VStep["outcome"] = "hit";
  const ti = vm.tlb.findIndex((e) => e !== null && e.vpn === vpn);
  if (ti >= 0) {
    frame = vm.tlb[ti]!.frame;
    vm.tlb[ti]!.used = now;
    vm.frames[frame]!.used = now;
    push({ title: "TLB hit", text: `The TLB (a tiny cache of recent translations, checked in parallel) has VPN ${vpn} → frame ${frame}. No page-table access needed: about 1 ns.`, cost, hl: { tlb: ti } });
  } else {
    outcome = "miss";
    push({ title: "TLB miss", text: `VPN ${vpn} isn't in the TLB. The hardware (on x86) walks the page table in memory.`, cost, hl: { tlbMiss: true } });
    cost += T_MEM;
    const pte = vm.pt[vpn];
    if (pte.kind === "none") {
      push({
        title: "Segmentation fault",
        text: `PTE[${vpn}] says this page isn't part of any mapping (never allocated). The kernel can't fix this, so it sends SIGSEGV: a segmentation fault. A page fault is normal; a segfault is a bug.`,
        cost,
        hl: { pte: vpn },
        outcome: "segv",
      });
      return { steps, final: vm };
    }
    if (pte.kind === "disk") {
      outcome = "fault";
      push({
        title: "Page fault",
        text: `PTE[${vpn}] is valid but not present: the page was swapped out to disk. The MMU raises a page-fault exception and the kernel's fault handler takes over.`,
        cost,
        hl: { pte: vpn },
      });
      let f = vm.frames.findIndex((x) => x === null);
      if (f >= 0) {
        push({ title: "Find a frame", text: `Frame ${f} is free, so no eviction is needed.`, cost, hl: { frame: f } });
      } else {
        f = vm.frames.reduce((b, x, i) => (x!.used < vm.frames[b]!.used ? i : b), 0);
        const victim = vm.frames[f]!.vpn;
        vm.pt[victim] = { kind: "disk" };
        vm.tlb = vm.tlb.map((e) => (e && e.vpn === victim ? null : e));
        vm.frames[f] = null;
        push({
          title: "Evict a victim",
          text: `Memory is full. Evict VPN ${victim} from frame ${f} (least recently used): write it to swap if it's dirty, mark its PTE not-present and invalidate any TLB entry for it.`,
          cost,
          hl: { frame: f, disk: victim },
        });
      }
      cost += T_DISK;
      vm.frames[f] = { vpn, used: now };
      vm.pt[vpn] = { kind: "mem", frame: f };
      push({
        title: "Read the page from disk",
        text: `Read VPN ${vpn} from swap into frame ${f} and set PTE[${vpn}] = frame ${f}, present. This takes ~100 µs on an SSD (~10 ms on a hard disk): a thousand times a memory access. The CPU runs other processes meanwhile.`,
        cost,
        hl: { frame: f, pte: vpn },
      });
      frame = f;
      cost += T_TLB + T_MEM;
    } else {
      frame = pte.frame;
      vm.frames[frame]!.used = now;
      push({
        title: "Walk the page table",
        text: `Read PTE[${vpn}] from memory: present, frame ${frame}. (+100 ns. Real x86-64 tables have 4 levels, so a walk can take 4 memory reads.)`,
        cost,
        hl: { pte: vpn },
      });
    }
    let slot = vm.tlb.findIndex((e) => e === null);
    let evicted: number | null = null;
    if (slot < 0) {
      slot = vm.tlb.reduce((b, e, i) => (e!.used < vm.tlb[b]!.used ? i : b), 0);
      evicted = vm.tlb[slot]!.vpn;
    }
    vm.tlb[slot] = { vpn, frame, used: now };
    push({
      title: outcome === "fault" ? "Restart the instruction" : "Fill the TLB",
      text:
        (outcome === "fault"
          ? "Return from the fault and re-execute the same instruction. TLB miss again, but now the walk finds a present PTE. "
          : "Cache the translation so the next access to this page is a TLB hit. ") +
        (evicted !== null ? `The TLB is full, so VPN ${evicted}'s entry (least recently used) is replaced.` : "There was a free TLB slot."),
      cost,
      hl: { tlb: slot, pte: vpn },
    });
  }
  cost += T_MEM;
  const pa = (frame << 12) | off;
  push({
    title: "Access physical memory",
    text: `Physical address = frame ${frame} followed by the unchanged offset: ${hex(pa)}. Total for this access: ${fmtNs(cost)}${outcome === "hit" ? "." : `, ${fmt(cost / (T_TLB + T_MEM), 0)}× a TLB hit.`}`,
    cost,
    hl: { frame },
    pa,
    outcome,
  });
  return { steps, final: vm };
}

const START_VA = 0x3a7c;
const START = translate(initialVM(), START_VA);

const PRESETS: { va: number; label: string }[] = [
  { va: 0x3a7c, label: "0x3A7C" },
  { va: 0x0123, label: "0x0123" },
  { va: 0x7ff0, label: "0x7FF0" },
  { va: 0x2f00, label: "0x2F00" },
  { va: 0x6004, label: "0x6004" },
];

export function AddressTranslation() {
  const [trace, setTrace] = useState(START);
  const [va, setVa] = useState(START_VA);
  const [text, setText] = useState("3A7C");
  const [history, setHistory] = useState<{ va: number; outcome: string }[]>([]);
  const st = useStepper(trace.steps.length, { interval: 1600 });
  const step = trace.steps[st.i];
  const vm = step.vm;
  const hl = step.hl;
  const vpn = va >> 12;
  const done = st.atEnd;
  const outcome = trace.steps[trace.steps.length - 1].outcome;

  function go(v: number) {
    const base = trace.final;
    const tr = translate(base, v);
    if (done || st.i > 0) setHistory([...history.slice(-7), { va, outcome: outcome ?? "" }]);
    setTrace(tr);
    setVa(v);
    setText(v.toString(16).toUpperCase().padStart(4, "0"));
    st.reset();
  }
  function reset() {
    setTrace(START);
    setVa(START_VA);
    setText("3A7C");
    setHistory([]);
    st.reset();
  }
  const parsed = /^[0-9a-f]{1,4}$/i.test(text.trim()) ? parseInt(text.trim(), 16) : NaN;

  const outcomeChip = (o: string) =>
    o === "hit" ? <Chip color={C.green}>TLB hit</Chip> : o === "miss" ? <Chip color={C.blue}>TLB miss</Chip> : o === "fault" ? <Chip color={C.orange}>page fault</Chip> : <Chip color={C.red}>segfault</Chip>;

  return (
    <Figure
      title="Translate a virtual address, one hardware step at a time"
      caption={
        <>
          A toy machine: 16-bit virtual addresses, 4 KB pages (so 16 pages and the top hex digit is the page number), 8 physical frames and a 4-entry
          TLB. Try the presets in order: a TLB hit, a TLB miss, a page fault, then a segfault. State carries over, so translating the same address twice
          turns a miss into a hit.
        </>
      }
      controls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-zinc-700">Address</span>
            <div className="flex items-center rounded-lg bg-white ring-1 ring-zinc-300">
              <span className="pl-2 font-mono text-[13px] text-zinc-400">0x</span>
              <input
                aria-label="Virtual address in hex"
                value={text}
                onChange={(e) => setText(e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 4))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && Number.isFinite(parsed)) go(parsed);
                }}
                className="w-16 bg-transparent px-1 py-1 font-mono text-[13px] font-semibold uppercase text-zinc-900 outline-none"
              />
            </div>
            <Button size="sm" variant="primary" disabled={!Number.isFinite(parsed)} onClick={() => go(parsed)}>
              Translate
            </Button>
            {PRESETS.map((p) => (
              <Button key={p.va} size="sm" onClick={() => go(p.va)}>
                {p.label}
              </Button>
            ))}
            <Button
              size="sm"
              onClick={() => {
                const rng = mulberry32(newSeed());
                go((randInt(rng, 0, 15) << 12) | randInt(rng, 0, 0xfff));
              }}
            >
              Random
            </Button>
            <div className="flex-1" />
            <Button size="sm" variant="ghost" onClick={reset}>
              Reset machine
            </Button>
          </div>
          <StepControls stepper={st} label={`Step ${st.i + 1} of ${trace.steps.length}: ${step.title}`} />
        </div>
      }
    >
      <Narration>{step.text}</Narration>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <PanelTitle>Virtual address {hex(va)}</PanelTitle>
          <Bits
            value={va}
            groups={[
              { bits: 4, color: C.blue, label: `VPN = ${vpn}` },
              { bits: 12, color: C.orange, label: `offset = ${hex(va & 0xfff, 3)}` },
            ]}
          />
          <div className={`mt-3 transition-opacity duration-300 ${step.pa !== undefined ? "opacity-100" : "opacity-30"}`}>
            <PanelTitle>Physical address {step.pa !== undefined ? hex(step.pa) : "?"}</PanelTitle>
            <Bits
              value={step.pa ?? 0}
              groups={[
                { bits: 3, color: C.aqua, label: step.pa !== undefined ? `frame = ${step.pa >> 12}` : "frame = ?" },
                { bits: 12, color: C.orange, label: "same offset" },
              ]}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:w-60 lg:grid-cols-1">
          <Readout label="Time so far" value={fmtNs(step.cost)} sub={step.cost > 0 ? `${fmt(step.cost / (T_TLB + T_MEM), 1)}× a TLB hit` : "TLB 1 ns · RAM 100 ns · SSD 100 µs"} color={step.cost > 1000 ? C.red : C.blue} />
          <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
            <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">Recent</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {history.length === 0 && <span className="text-[11.5px] text-zinc-400">none yet</span>}
              {history.map((h, i) => (
                <span key={i} className="inline-flex items-center gap-1 font-mono text-[10.5px] text-zinc-500">
                  {hex(h.va)}
                  {outcomeChip(h.outcome)}
                </span>
              ))}
              {done && outcome && <span className="pi-pop">{outcomeChip(outcome)}</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <PanelTitle>TLB</PanelTitle>
          <div className={`space-y-1 rounded-xl p-1.5 ring-1 transition-colors ${hl.tlbMiss ? "bg-rose-50 ring-rose-200" : "bg-zinc-50 ring-zinc-200"}`}>
            {vm.tlb.map((e, i) => (
              <div
                key={`${i}-${e?.vpn ?? "x"}`}
                className={`flex justify-between rounded-md px-2 py-1 font-mono text-[12px] transition-all ${hl.tlb === i ? "pi-pop bg-emerald-100 font-bold text-emerald-900 ring-2 ring-emerald-400" : "bg-white text-zinc-700"}`}
              >
                {e ? (
                  <>
                    <span>VPN {e.vpn}</span>
                    <span>→ F{e.frame}</span>
                  </>
                ) : (
                  <span className="text-zinc-300">empty</span>
                )}
              </div>
            ))}
          </div>
        </div>
        <div>
          <PanelTitle>Page table (in RAM)</PanelTitle>
          <div className="grid grid-cols-4 gap-1">
            {vm.pt.map((p, i) => {
              const on = hl.pte === i;
              const cls =
                p.kind === "mem" ? "bg-sky-50 text-sky-900 ring-sky-200" : p.kind === "disk" ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-zinc-50 text-zinc-400 ring-zinc-200";
              return (
                <div
                  key={`${i}-${p.kind}-${p.kind === "mem" ? p.frame : ""}`}
                  className={`rounded-md px-1 py-1 text-center font-mono text-[11px] ring-1 ${cls} ${on ? "pi-pop ring-2 ring-indigo-500" : ""}`}
                >
                  <div className="font-semibold">{i}</div>
                  <div>{p.kind === "mem" ? `F${p.frame}` : p.kind === "disk" ? "disk" : "—"}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-1 flex gap-2 text-[10.5px] text-zinc-500">
            <span>F# = present</span>
            <span>disk = swapped out</span>
            <span>— = unmapped</span>
          </div>
        </div>
        <div>
          <PanelTitle>Physical frames</PanelTitle>
          <div className="grid grid-cols-4 gap-1">
            {vm.frames.map((f, i) => (
              <div
                key={`${i}-${f?.vpn ?? "free"}`}
                className={`rounded-md px-1 py-1 text-center font-mono text-[11px] ring-1 ${f ? "bg-teal-50 text-teal-900 ring-teal-200" : "bg-white text-zinc-300 ring-zinc-200"} ${hl.frame === i ? "pi-pop ring-2 ring-indigo-500" : ""}`}
              >
                <div className="font-semibold">F{i}</div>
                <div>{f ? `VPN ${f.vpn}` : "free"}</div>
              </div>
            ))}
          </div>
          <PanelTitle className="mt-3">Swap on disk</PanelTitle>
          <div className="flex flex-wrap gap-1">
            {vm.pt.map((p, i) =>
              p.kind === "disk" ? (
                <span key={i} className={hl.disk === i || (hl.pte === i && step.title === "Page fault") ? "pi-pop" : ""}>
                  <Chip color={hl.disk === i ? C.red : C.yellow}>VPN {i}</Chip>
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 2. Effective access time.
// ------------------------------------------------------------------

export function AccessTimeCalc() {
  const [h, setH] = useState(0.98);
  const [levels, setLevels] = useState(4);
  const [logP, setLogP] = useState(-6);
  const [hdd, setHdd] = useState(false);
  const tFault = hdd ? 8e6 : 1e5;
  const p = 10 ** logP;
  const hitPath = T_TLB + T_MEM;
  const missPath = T_TLB + (levels + 1) * T_MEM;
  const noFault = h * hitPath + (1 - h) * missPath;
  const eat = (1 - p) * noFault + p * tFault;
  const slow = eat / hitPath;
  const pFor10 = (0.1 * noFault) / (tFault - noFault);

  return (
    <Figure
      title="Effective access time: why TLBs and rare faults matter"
      caption={
        <>
          Average time per memory access. Move the TLB hit rate and see misses add whole page-table walks; then raise the page-fault rate and watch one
          fault in a million accesses (on a hard disk) swamp everything else.
        </>
      }
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="TLB hit rate h" value={h} min={0.5} max={1} step={0.005} onChange={setH} format={(v) => `${fmt(v * 100, 1)}%`} />
            <Slider label="Page-table levels" value={levels} min={1} max={5} step={1} onChange={setLevels} hint="x86-64: 4 (5 with LA57)" />
            <Slider label="Page-fault rate" value={logP} min={-9} max={-3} step={0.5} onChange={setLogP} format={(v) => `1 in ${fmt(10 ** -v, 0)}`} />
            <div className="flex items-center">
              <Toggle label={`Swap on a hard disk (8 ms) instead of an SSD (100 µs)`} checked={hdd} onChange={setHdd} />
            </div>
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="TLB-hit access" value={fmtNs(hitPath)} />
            <Readout label="TLB-miss access" value={fmtNs(missPath)} />
            <Readout label="Effective access" value={fmtNs(eat)} color={slow > 2 ? C.red : C.blue} />
            <Readout label="Slowdown" value={`${fmt(slow, slow < 10 ? 2 : 0)}×`} sub="vs always hitting" />
          </Readouts>
        </div>
      }
    >
      <Narration>
        EAT = (1 − p)·[h·{fmtNs(hitPath)} + (1 − h)·{fmtNs(missPath)}] + p·{fmtNs(tFault)} = <strong>{fmtNs(eat)}</strong>. To stay within 10% of the
        no-fault time you need fewer than 1 fault per {fmt(1 / pFor10, 0)} accesses.
      </Narration>
      <div className="mt-4 space-y-2">
        {[
          { label: "TLB hits", v: (1 - p) * h * hitPath, color: C.green },
          { label: "TLB misses (walks)", v: (1 - p) * (1 - h) * missPath, color: C.blue },
          { label: "Page faults", v: p * tFault, color: C.red },
        ].map((r) => (
          <div key={r.label} className="flex items-center gap-3">
            <div className="w-36 shrink-0 text-right text-[12.5px] font-medium text-zinc-600">{r.label}</div>
            <div className="h-5 min-w-0 flex-1 overflow-hidden rounded bg-zinc-100">
              <div className="h-full rounded transition-[width] duration-300" style={{ width: `${(r.v / eat) * 100}%`, background: r.color }} />
            </div>
            <div className="w-24 shrink-0 font-mono text-[12px] text-zinc-700">{fmtNs(r.v)}</div>
          </div>
        ))}
        <div className="pl-[9.75rem] text-[11px] text-zinc-500">contribution of each path to the average access time</div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 3. Page replacement.
// ------------------------------------------------------------------

export type PRAlgo = "fifo" | "lru" | "opt" | "clock";
type PRStep = { ref: number; frames: (number | null)[]; fault: boolean; slot: number; victim: number | null; refBits: boolean[]; hand: number; why: string };

export function runPR(refs: readonly number[], F: number, algo: PRAlgo): PRStep[] {
  const frames: (number | null)[] = Array.from({ length: F }, () => null);
  const loaded = Array.from({ length: F }, () => -1);
  const lastUse = Array.from({ length: F }, () => -1);
  const refBit = Array.from({ length: F }, () => false);
  let hand = 0;
  const out: PRStep[] = [];
  refs.forEach((p, t) => {
    const hit = frames.indexOf(p);
    if (hit >= 0) {
      lastUse[hit] = t;
      refBit[hit] = true;
      out.push({ ref: p, frames: frames.slice(), fault: false, slot: hit, victim: null, refBits: refBit.slice(), hand, why: `Page ${p} is already in frame ${hit}: hit.${algo === "clock" ? " Its reference bit is set to 1." : algo === "lru" ? " It becomes the most recently used." : ""}` });
      return;
    }
    let slot = frames.indexOf(null);
    let why: string;
    let victim: number | null = null;
    if (slot >= 0) {
      why = `Page ${p} is not in memory: fault. Frame ${slot} is still empty, so no eviction.`;
    } else {
      if (algo === "fifo") {
        slot = loaded.reduce((b, v, i) => (v < loaded[b] ? i : b), 0);
        why = `Fault. FIFO evicts the page loaded earliest: ${frames[slot]} (loaded at step ${loaded[slot] + 1}), even if it is in heavy use.`;
      } else if (algo === "lru") {
        slot = lastUse.reduce((b, v, i) => (v < lastUse[b] ? i : b), 0);
        why = `Fault. LRU evicts the page unused for longest: ${frames[slot]} (last used at step ${lastUse[slot] + 1}).`;
      } else if (algo === "opt") {
        const next = frames.map((q) => {
          const k = refs.indexOf(q as number, t + 1);
          return k < 0 ? Infinity : k;
        });
        slot = next.reduce((b, v, i) => (v > next[b] ? i : b), 0);
        why =
          next[slot] === Infinity
            ? `Fault. OPT looks into the future: page ${frames[slot]} is never used again, so it goes.`
            : `Fault. OPT evicts the page whose next use is furthest away: ${frames[slot]} (next needed at step ${next[slot] + 1}).`;
      } else {
        const skipped: number[] = [];
        while (refBit[hand]) {
          refBit[hand] = false;
          skipped.push(frames[hand] as number);
          hand = (hand + 1) % F;
        }
        slot = hand;
        hand = (hand + 1) % F;
        why = `Fault. The clock hand ${skipped.length ? `gives a second chance to ${skipped.join(", ")} (clearing their bits) and ` : ""}evicts ${frames[slot]}, whose reference bit was 0.`;
      }
      victim = frames[slot];
    }
    frames[slot] = p;
    loaded[slot] = t;
    lastUse[slot] = t;
    refBit[slot] = true;
    out.push({ ref: p, frames: frames.slice(), fault: true, slot, victim, refBits: refBit.slice(), hand, why });
  });
  return out;
}

const countFaults = (refs: readonly number[], F: number, algo: PRAlgo) => runPR(refs, F, algo).filter((s) => s.fault).length;

function RefGrid({ refs, steps, upto, frames, clock }: { refs: readonly number[]; steps: PRStep[]; upto: number; frames: number; clock?: boolean }) {
  return (
    <div className="overflow-x-auto pb-1">
      <table className="border-separate border-spacing-[3px] font-mono text-[12.5px]">
        <thead>
          <tr>
            <th className="pr-1 text-right text-[10px] font-semibold uppercase text-zinc-400">ref</th>
            {refs.map((r, t) => (
              <th key={t} className={`h-7 w-7 rounded-md text-[13px] font-bold ${t === upto - 1 ? "bg-indigo-600 text-white" : t < upto ? "text-zinc-800" : "text-zinc-300"}`}>
                {r}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: frames }, (_, row) => (
            <tr key={row}>
              <td className="pr-1 text-right text-[10px] font-semibold text-zinc-400">F{row}</td>
              {refs.map((_, t) => {
                if (t >= upto) return <td key={t} className="h-7 w-7 rounded-md bg-zinc-50" />;
                const s = steps[t];
                const v = s.frames[row];
                const isSlot = s.slot === row;
                const bg = isSlot ? (s.fault ? "#fde2e1" : "#d7f5ea") : v === null ? "#fafafa" : "#ffffff";
                const ring = isSlot ? (s.fault ? C.red : C.aqua) : "#e4e4e7";
                return (
                  <td
                    key={t}
                    className={`relative h-7 w-7 rounded-md text-center ${t === upto - 1 ? "pi-pop" : ""}`}
                    style={{ background: bg, boxShadow: `inset 0 0 0 ${isSlot ? 1.75 : 1}px ${ring}`, color: v === null ? C.faint : C.ink, fontWeight: isSlot ? 700 : 500 }}
                  >
                    {v ?? "·"}
                    {clock && v !== null && s.refBits[row] && <span className="absolute right-0.5 top-0 text-[8px] leading-none text-indigo-600">1</span>}
                    {clock && t === upto - 1 && s.hand === row && <span className="absolute -left-1 top-1/2 -translate-y-1/2 text-[9px] text-indigo-600">▶</span>}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr>
            <td />
            {refs.map((_, t) => (
              <td key={t} className="h-5 text-center text-[11px] font-bold">
                {t < upto ? steps[t].fault ? <span style={{ color: C.red }}>F</span> : <span style={{ color: C.aqua }}>✓</span> : ""}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

const REF_PRESETS: { label: string; refs: string }[] = [
  { label: "Textbook", refs: "7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1" },
  { label: "Loop of 4", refs: "1 2 3 4 1 2 3 4 1 2 3 4 1 2 3 4" },
  { label: "Locality", refs: "1 2 1 3 1 2 1 4 5 4 5 6 4 5 1 2 1 3" },
  { label: "Belady", refs: "1 2 3 4 1 2 5 1 2 3 4 5" },
];

const ALGO_NAME: Record<PRAlgo, string> = { fifo: "FIFO", lru: "LRU", opt: "Optimal", clock: "Clock" };

function parseRefs(s: string): number[] {
  return s
    .split(/[\s,]+/)
    .filter((x) => /^\d$/.test(x))
    .map(Number)
    .slice(0, 30);
}

export function PageReplacementLab() {
  const [text, setText] = useState(REF_PRESETS[0].refs);
  const [frames, setFrames] = useState(3);
  const [algo, setAlgo] = useState<PRAlgo>("fifo");
  const refs = useMemo(() => parseRefs(text), [text]);
  const steps = useMemo(() => runPR(refs, frames, algo), [refs, frames, algo]);
  const all = useMemo(() => (["fifo", "lru", "opt", "clock"] as PRAlgo[]).map((a) => ({ a, f: countFaults(refs, frames, a) })), [refs, frames]);
  const st = useStepper(refs.length + 1, { interval: 650 });
  const upto = st.i;
  const faults = steps.slice(0, upto).filter((s) => s.fault).length;
  const cur = upto > 0 ? steps[upto - 1] : null;

  return (
    <Figure
      title="Page replacement simulator"
      caption={
        <>
          Each column is one memory reference; each row is a physical frame. Red cells are faults (page loaded there), green are hits. Edit the
          reference string (digits 0 to 9), change the number of frames and the policy, and step through. The Clock view shows reference bits (small
          1) and the hand (▶).
        </>
      }
      controls={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-zinc-700">Reference string</span>
            <input
              aria-label="Reference string"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                st.reset();
              }}
              className="min-w-0 flex-1 rounded-lg bg-white px-2.5 py-1.5 max-sm:basis-full font-mono text-[13px] text-zinc-900 ring-1 ring-zinc-300 outline-none focus:ring-indigo-400"
            />
            {REF_PRESETS.map((p) => (
              <Button
                key={p.label}
                size="sm"
                onClick={() => {
                  setText(p.refs);
                  st.reset();
                }}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <ControlGrid cols={2}>
            <Segmented
              label="Policy"
              value={algo}
              onChange={(a) => {
                setAlgo(a);
                st.reset();
              }}
              options={(["fifo", "lru", "opt", "clock"] as PRAlgo[]).map((a) => ({ value: a, label: ALGO_NAME[a] }))}
            />
            <Slider label="Physical frames" value={frames} min={1} max={7} step={1} onChange={(v) => setFrames(v)} />
          </ControlGrid>
          <StepControls stepper={st} label={upto === 0 ? "Ready: press Play or Next" : `Reference ${upto} of ${refs.length}`} />
        </div>
      }
    >
      <Narration>{cur ? cur.why : `${refs.length} references, ${frames} frames, ${ALGO_NAME[algo]}. Predict the number of faults, then press Play.`}</Narration>
      <div className="mt-4">
        <RefGrid refs={refs} steps={steps} upto={upto} frames={frames} clock={algo === "clock"} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
        <Readouts cols={2}>
          <Readout label="Faults so far" value={faults} color={C.red} />
          <Readout label="Hit ratio" value={upto ? `${Math.round(((upto - faults) / upto) * 100)}%` : "—"} color={C.aqua} />
        </Readouts>
        <div className="rounded-xl border border-zinc-200 bg-white px-3 py-2">
          <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">Total faults on the whole string ({frames} frames)</div>
          <div className="mt-1.5 grid grid-cols-4 gap-2">
            {all.map(({ a, f }) => (
              <button
                key={a}
                type="button"
                onClick={() => {
                  setAlgo(a);
                  st.reset();
                }}
                className={`rounded-lg px-2 py-1 text-left transition-colors ${a === algo ? "bg-indigo-50 ring-1 ring-indigo-200" : "hover:bg-zinc-50"}`}
              >
                <div className="text-[11px] text-zinc-500">{ALGO_NAME[a]}</div>
                <div className="font-mono text-[15px] font-semibold text-zinc-900">{f}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 4. Belady's anomaly.
// ------------------------------------------------------------------

const BELADY = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];

export function BeladyAnomaly() {
  const [algo, setAlgo] = useState<"fifo" | "lru">("fifo");
  const s3 = useMemo(() => runPR(BELADY, 3, algo), [algo]);
  const s4 = useMemo(() => runPR(BELADY, 4, algo), [algo]);
  const curve = useMemo(
    () => (["fifo", "lru"] as const).map((a) => Array.from({ length: 7 }, (_, k) => [k + 1, countFaults(BELADY, k + 1, a)] as [number, number])),
    [],
  );
  const st = useStepper(BELADY.length + 1, { interval: 700 });
  const upto = st.i;
  const f3 = s3.slice(0, upto).filter((s) => s.fault).length;
  const f4 = s4.slice(0, upto).filter((s) => s.fault).length;
  const end3 = s3.filter((s) => s.fault).length;
  const end4 = s4.filter((s) => s.fault).length;

  const story =
    upto < BELADY.length
      ? `Race the two machines. After ${upto} references: ${f3} faults with 3 frames, ${f4} with 4 frames.`
      : algo === "fifo"
        ? `Belady's anomaly: FIFO with MORE memory (4 frames) faults MORE: ${end4} vs ${end3}. The extra frame changes which pages are oldest, and FIFO keeps evicting exactly the page needed next.`
        : `LRU never does this: ${end4} faults with 4 frames vs ${end3} with 3. LRU is a stack algorithm: the pages held with n frames are always a subset of those held with n + 1, so more memory can't hurt.`;

  return (
    <Figure
      title="Belady's anomaly: more memory, more faults"
      caption="The reference string 1 2 3 4 1 2 5 1 2 3 4 5 on a 3-frame and a 4-frame machine, stepping in lockstep. Run FIFO to the end, then switch to LRU. The chart shows faults for every frame count."
      controls={
        <div className="space-y-3">
          <Segmented
            label="Policy"
            value={algo}
            onChange={(a) => {
              setAlgo(a);
              st.reset();
            }}
            options={[
              { value: "fifo", label: "FIFO" },
              { value: "lru", label: "LRU" },
            ]}
          />
          <StepControls stepper={st} label={upto === 0 ? "Ready" : `Reference ${upto} of ${BELADY.length}`} />
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <PanelTitle className="mb-0">3 frames</PanelTitle>
            <span className="font-mono text-[13px] font-bold" style={{ color: C.blue }}>
              {f3} faults
            </span>
          </div>
          <RefGrid refs={BELADY} steps={s3} upto={upto} frames={3} />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <PanelTitle className="mb-0">4 frames</PanelTitle>
            <span className="font-mono text-[13px] font-bold" style={{ color: C.orange }}>
              {f4} faults
            </span>
          </div>
          <RefGrid refs={BELADY} steps={s4} upto={upto} frames={4} />
        </div>
      </div>
      <div className="mt-4">
        <Plot x={[0.5, 7.5]} y={[0, 13]} height={220} xTicks={[1, 2, 3, 4, 5, 6, 7]} xLabel="number of frames" yLabel="page faults" ariaLabel="Page faults versus number of frames for FIFO and LRU">
          {(s) => (
            <>
              <VLine s={s} x={4} color={C.red} dash="3 3" opacity={0.6} />
              <Polyline s={s} points={curve[0]} color={C.blue} width={2.5} />
              <Polyline s={s} points={curve[1]} color={C.orange} width={2.5} dash="6 4" />
              {curve[0].map(([x, y]) => (
                <Dot key={`f${x}`} s={s} x={x} y={y} color={C.blue} r={algo === "fifo" ? 5 : 4} />
              ))}
              {curve[1].map(([x, y]) => (
                <rect key={`l${x}`} x={s.x(x) - 4} y={s.y(y) - 4} width={8} height={8} fill={C.orange} stroke="#fff" />
              ))}
              <Label s={s} x={4} y={curve[0][3][1]} dx={8} dy={-8} color={C.blue} size={11}>
                FIFO goes UP at 4
              </Label>
            </>
          )}
        </Plot>
        <Legend
          className="mt-1"
          items={[
            { label: "FIFO", color: C.blue },
            { label: "LRU", color: C.orange, dash: true },
          ]}
        />
      </div>
    </Figure>
  );
}

// ------------------------------------------------------------------
// 5. Thrashing.
// ------------------------------------------------------------------

/** CPU utilization model: min(CPU-bound limit, paging-disk limit). */
function utilization(n: number, mem: number, ws: number, pIo: number, k = 20) {
  const r = Math.min(1, mem / (n * ws));
  const cpu = 1 - pIo ** n;
  const disk = r >= 1 ? Infinity : 1 / (k * (1 - r));
  return { u: Math.min(cpu, disk), r, cpu, diskBusy: r >= 1 ? 0 : Math.min(1, Math.min(cpu, disk) * k * (1 - r)) };
}

export function ThrashingCurve() {
  const [n, setN] = useState(6);
  const [mem, setMem] = useState(64);
  const [ws, setWs] = useState(8);
  const [pIo, setPIo] = useState(0.8);
  const NMAX = 20;
  const pts = useMemo(() => Array.from({ length: NMAX }, (_, i) => [i + 1, utilization(i + 1, mem, ws, pIo).u] as [number, number]), [mem, ws, pIo]);
  const cur = utilization(n, mem, ws, pIo);
  const knee = Math.floor(mem / ws);
  const best = pts.reduce((b, p) => (p[1] > b[1] ? p : b), pts[0]);

  const story =
    cur.r >= 1
      ? `${n} processes × ${ws} pages = ${n * ws} of ${mem} frames: every working set fits. More processes keep the CPU busier while others wait for I/O (utilization ${fmt(cur.u * 100, 0)}%).`
      : `${n} × ${ws} = ${n * ws} pages wanted, only ${mem} frames. Each process keeps ${fmt(cur.r * 100, 0)}% of its working set, so it faults constantly; the paging disk is ${fmt(cur.diskBusy * 100, 0)}% busy and the CPU sits idle (${fmt(cur.u * 100, 0)}%). Adding processes now makes it worse: thrashing.`;

  return (
    <Figure
      title="Thrashing: when adding processes kills throughput"
      caption="A simple model: utilization is limited either by I/O waits (1 − pⁿ) or, once working sets no longer fit, by the paging disk. Drag the number of processes past the knee, then give the machine more memory."
      controls={
        <div className="space-y-4">
          <ControlGrid cols={2}>
            <Slider label="Processes (degree of multiprogramming)" value={n} min={1} max={NMAX} step={1} onChange={setN} />
            <Slider label="Physical memory" value={mem} min={32} max={128} step={8} onChange={setMem} format={(v) => `${v} frames`} />
            <Slider label="Working set per process" value={ws} min={4} max={16} step={1} onChange={setWs} format={(v) => `${v} pages`} />
            <Slider label="Fraction of time waiting on I/O" value={pIo} min={0.5} max={0.95} step={0.05} onChange={setPIo} format={(v) => fmt(v, 2)} />
          </ControlGrid>
          <Readouts cols={4}>
            <Readout label="CPU utilization" value={`${fmt(cur.u * 100, 0)}%`} color={C.blue} />
            <Readout label="Working set resident" value={`${fmt(cur.r * 100, 0)}%`} />
            <Readout label="Paging disk busy" value={`${fmt(cur.diskBusy * 100, 0)}%`} color={C.red} />
            <Readout label="Best n" value={best[0]} sub={`fits: ⌊${mem}/${ws}⌋ = ${knee}`} />
          </Readouts>
        </div>
      }
    >
      <Narration>{story}</Narration>
      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Plot x={[0.5, NMAX + 0.5]} y={[0, 1]} height={260} xLabel="number of processes" yLabel="CPU utilization" formatY={(v) => `${Math.round(v * 100)}%`} ariaLabel="CPU utilization versus degree of multiprogramming">
          {(s) => (
            <>
              <rect x={s.x(knee + 0.5)} y={s.top} width={Math.max(0, s.right - s.x(knee + 0.5))} height={s.bottom - s.top} fill={C.red} opacity={0.06} />
              {knee < NMAX && (
                <Label s={s} x={Math.min(NMAX - 3, knee + 1)} y={0.95} color={C.red} size={11}>
                  thrashing zone
                </Label>
              )}
              <Polyline s={s} points={pts} color={C.blue} width={2.5} />
              {pts.map(([x, y]) => (
                <Dot key={x} s={s} x={x} y={y} r={x === n ? 7 : 3} color={x === n ? C.orange : C.blue} />
              ))}
            </>
          )}
        </Plot>
        <div>
          <PanelTitle>Physical memory ({mem} frames)</PanelTitle>
          <div className="flex h-8 overflow-hidden rounded-lg ring-1 ring-zinc-300">
            {Array.from({ length: n }, (_, i) => (
              <div
                key={i}
                className="h-full border-r border-white/70 transition-all duration-300"
                style={{ width: `${(Math.min(ws * n, mem) / mem / n) * 100}%`, background: `hsl(${(i * 47) % 360} 60% ${cur.r >= 1 ? 62 : 70}%)` }}
                title={`process ${i + 1}`}
              />
            ))}
          </div>
          <div className="mt-1 text-[11.5px] text-zinc-500">
            {cur.r >= 1 ? `${mem - n * ws} frames free` : `${n * ws - mem} pages of working sets don't fit`}
          </div>
          <PanelTitle className="mt-4">What each process is doing</PanelTitle>
          <div className="space-y-1.5">
            {[
              { label: "computing", v: cur.u, color: C.green },
              { label: "waiting on page faults", v: cur.r >= 1 ? 0 : cur.diskBusy, color: C.red },
            ].map((r) => (
              <div key={r.label} className="flex items-center gap-2">
                <div className="w-40 shrink-0 text-[12px] text-zinc-600">{r.label}</div>
                <div className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${r.v * 100}%`, background: r.color }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11.5px] leading-snug text-zinc-500">CPU busy (green) vs paging disk busy (red). In thrashing the disk is saturated while the CPU idles.</p>
        </div>
      </div>
    </Figure>
  );
}
