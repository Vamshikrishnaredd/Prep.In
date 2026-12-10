"use client";

// Small helpers shared by the part-a puzzle lessons (Fermi, Monty Hall, birthdays, coin patterns,
// two eggs, 25 horses). Everything here is deterministic and hook-free.

import type { ReactNode } from "react";
import { Button } from "@/components/viz/controls";

/** Human-friendly number with ~2 significant figures: 2.7M, 450k, 86,400, 0.35. */
export function human(n: number, sig = 2): string {
  if (!Number.isFinite(n)) return "∞";
  const a = Math.abs(n);
  if (a >= 1e15) {
    const e = Math.floor(Math.log10(a));
    const m = n / 10 ** e;
    return `${trimSig(m, sig)}×10${String(e).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)])}`;
  }
  const units: [number, string][] = [
    [1e12, "T"],
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "k"],
  ];
  for (const [u, s] of units) {
    if (a >= u * 0.9995 && (u > 1e3 || a >= 1e4)) {
      const v = n / u;
      return `${trimSig(v, sig)}${s}`;
    }
  }
  if (a >= 1000) return Math.round(n).toLocaleString("en-US");
  if (a >= 1) return trimSig(n, Math.max(sig, 2));
  if (a === 0) return "0";
  return trimSig(n, sig);
}

function trimSig(v: number, sig: number): string {
  const a = Math.abs(v);
  const digits = a >= 100 ? 0 : a >= 10 ? Math.max(0, sig - 2) : a >= 1 ? Math.max(0, sig - 1) : Math.max(0, sig - 1 - Math.floor(Math.log10(a)));
  const s = v.toFixed(Math.min(digits, 6));
  return (s.includes(".") ? s.replace(/\.?0+$/, "") : s).replace("-", "−");
}

/** Multiplicative error as text: 1.8 -> "×1.8", 0.5 -> "÷2.0". */
export function factorText(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio <= 0) return "—";
  return ratio >= 1 ? `×${trimSig(ratio, 2)}` : `÷${trimSig(1 / ratio, 2)}`;
}

/** "Run 1 / 100 / 10,000" style buttons plus an optional reset. */
export function RunButtons({
  counts,
  onRun,
  onReset,
  disabled,
  verb = "Run",
  noun,
}: {
  counts: readonly number[];
  onRun: (n: number) => void;
  onReset?: () => void;
  disabled?: boolean;
  verb?: string;
  noun?: (n: number) => string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {counts.map((n, i) => (
        <Button key={n} onClick={() => onRun(n)} disabled={disabled} variant={i === counts.length - 1 ? "primary" : "secondary"}>
          {verb} {n.toLocaleString("en-US")}
          {noun ? ` ${noun(n)}` : ""}
        </Button>
      ))}
      <div className="flex-1" />
      {onReset && (
        <Button onClick={onReset} variant="ghost">
          Reset
        </Button>
      )}
    </div>
  );
}

/** A horizontal rate bar (0..1) with an optional dashed target marker. */
export function RateBar({
  label,
  value,
  target,
  color,
  sub,
  pattern,
}: {
  label: ReactNode;
  value: number | null;
  target?: number;
  color: string;
  sub?: ReactNode;
  /** Draw diagonal stripes so identity isn't color alone. */
  pattern?: boolean;
}) {
  const w = value === null ? 0 : Math.max(0, Math.min(1, value)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="font-medium text-zinc-700">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-zinc-900">{value === null ? "—" : `${(value * 100).toFixed(1)}%`}</span>
      </div>
      <div className="relative mt-1.5 h-4 overflow-hidden rounded-md bg-zinc-100 ring-1 ring-zinc-200">
        <div
          className="h-full rounded-md transition-[width] duration-300 ease-out"
          style={{
            width: `${w}%`,
            background: pattern ? `repeating-linear-gradient(135deg, ${color} 0 6px, ${color}cc 6px 10px)` : color,
          }}
        />
        {target !== undefined && (
          <div className="absolute inset-y-0 w-0 border-l-2 border-dashed border-zinc-900/70" style={{ left: `${target * 100}%` }} title={`Theory: ${(target * 100).toFixed(1)}%`} />
        )}
      </div>
      {sub && <div className="mt-1 text-[11.5px] text-zinc-500">{sub}</div>}
    </div>
  );
}

/** A small pill used for status/score chips. */
export function Chip({ children, tone = "zinc" }: { children: ReactNode; tone?: "zinc" | "green" | "red" | "amber" | "indigo" }) {
  const cls = {
    zinc: "bg-zinc-100 text-zinc-700 ring-zinc-200",
    green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    red: "bg-rose-50 text-rose-800 ring-rose-200",
    amber: "bg-amber-50 text-amber-900 ring-amber-200",
    indigo: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ring-1 ${cls}`}>{children}</span>;
}
