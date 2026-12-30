"use client";

import { useId, useRef, type MouseEvent, type ReactNode } from "react";

/** Labeled range slider. Shows the current value on the right. */
export function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step,
  format,
  hint,
  disabled,
}: {
  label: ReactNode;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  /** Always say it: 1 for whole numbers. A forgotten step once let “days” become 3.47. */
  step: number;
  format?: (v: number) => string;
  hint?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  const shown = format ? format(value) : String(+value.toFixed(3));
  const pct = ((value - min) / (max - min)) * 100;
  // Phones move the slider on the first touch of an up/down swipe, then cancel the touch to scroll the page.
  const before = useRef(value);
  return (
    <div className={disabled ? "pi-gap opacity-50" : "pi-gap"}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-zinc-700">
          {label}
        </label>
        <span className="font-mono text-[13px] font-semibold tabular-nums text-zinc-900">{shown}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerDown={() => {
          before.current = value;
        }}
        onPointerCancel={() => {
          if (value !== before.current) onChange(before.current);
        }}
        className="pi-range mt-1.5 w-full pointer-coarse:my-0"
        style={{ ["--pct" as string]: `${pct}%` }}
      />
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

/** A row of mutually exclusive options (like radio buttons). */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  size = "md",
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label?: ReactNode;
  size?: "sm" | "md";
}) {
  return (
    <div>
      {label && <div className="mb-1.5 text-[13px] font-medium text-zinc-700">{label}</div>}
      <div role="radiogroup" className="inline-flex flex-wrap gap-1 rounded-xl bg-zinc-100 p-1">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={`rounded-lg font-medium transition-colors ${size === "sm" ? "px-2.5 py-1 text-xs pointer-coarse:min-h-8 pointer-coarse:text-[13px]" : "px-3 py-1.5 text-[13px] pointer-coarse:min-h-9"} ${
                on ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200" : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** On/off switch. */
export function Toggle({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-zinc-700 pointer-coarse:min-h-9">
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-5 w-9 rounded-full bg-zinc-300 transition-colors peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-400 peer-focus-visible:ring-offset-2" />
        <span className="absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
      {label}
    </label>
  );
}

export function Button({
  children,
  onClick,
  variant = "secondary",
  size = "md",
  disabled,
  title,
  className = "",
}: {
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  disabled?: boolean;
  title?: string;
  className?: string;
}) {
  const v =
    variant === "primary"
      ? "bg-indigo-600 text-white shadow-sm hover:bg-indigo-500"
      : variant === "ghost"
        ? "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
        : "border border-zinc-200 bg-white text-zinc-800 shadow-xs hover:bg-zinc-50";
  const sz = size === "sm" ? "px-2.5 py-1 text-xs pointer-coarse:min-h-9 pointer-coarse:px-3 pointer-coarse:text-[13px]" : "px-3.5 py-1.5 text-[13px] pointer-coarse:min-h-10";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40 ${v} ${sz} ${className}`}
    >
      {children}
    </button>
  );
}

/** Lays out sliders and buttons in a responsive grid. */
export function ControlGrid({ children, cols = 2, className = "" }: { children: ReactNode; cols?: 1 | 2 | 3 | 4; className?: string }) {
  const c = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[cols];
  return <div className={`pi-gap grid gap-x-6 gap-y-4 ${c} ${className}`}>{children}</div>;
}
