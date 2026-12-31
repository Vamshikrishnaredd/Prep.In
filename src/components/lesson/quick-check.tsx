"use client";

import { useState, type ReactNode } from "react";
import { useT } from "@/components/i18n/lang";

/** A one-question multiple-choice check with instant feedback. */
export function QuickCheck({
  question,
  options,
  answer,
  explanation,
  kind = "check",
}: {
  question: ReactNode;
  options: ReactNode[];
  /** Index of the correct option. */
  answer: number;
  explanation: ReactNode;
  /** "predict": ask before the figure, so the reader commits to a guess and then sees why. */
  kind?: "check" | "predict";
}) {
  const t = useT();
  const predict = kind === "predict";
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  const right = picked === answer;
  return (
    <div className="my-8 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
      <div className={`flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider ${predict ? "text-amber-600" : "text-indigo-600"}`}>
                <span className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] text-white ${predict ? "bg-amber-500" : "bg-indigo-600"}`}>{predict ? "!" : "?"}</span>
                <span className="shrink-0">{predict ? t("Guess first") : t("Quick check")}</span>

        {predict && <span className="font-normal normal-case tracking-normal text-zinc-500">· {t("commit to an answer, then the figure shows why")}</span>}
      </div>
      <div className="mt-2 font-medium leading-relaxed text-zinc-900">{question}</div>
      <div className="mt-3 grid gap-2">
        {options.map((o, i) => {
          const isAns = i === answer;
          const isPick = i === picked;
          const style = !done
            ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40"
            : isAns
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : isPick
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-zinc-200 bg-white opacity-60";
          return (
            <button
              key={i}
              type="button"
              disabled={done}
              onClick={() => setPicked(i)}
              className={`flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[14.5px] transition-colors ${style}`}
            >
              <span className="mt-px font-mono text-xs font-semibold text-zinc-400">{String.fromCharCode(65 + i)}</span>
              <span className="min-w-0 flex-1">{o}</span>
              {done && isAns && <span className="text-emerald-600">✓</span>}
              {done && isPick && !isAns && <span className="text-rose-600">✗</span>}
            </button>
          );
        })}
      </div>
      {done && (
        <div className={`mt-3 rounded-xl px-4 py-3 text-[14.5px] leading-relaxed ${right ? "bg-emerald-50 text-emerald-950" : "bg-amber-50 text-amber-950"}`}>
          <span className="font-semibold">{right ? (predict ? t("Good guess.") : t("Correct.")) : predict ? t("Not quite, and that is fine: a wrong guess still helps you remember.") : t("Not quite.")} </span>
          {explanation}
          <button type="button" onClick={() => setPicked(null)} className="ml-2 text-sm font-medium text-indigo-700 underline-offset-2 hover:underline">
            {t("Try again")}
          </button>
        </div>
      )}
    </div>
  );
}
