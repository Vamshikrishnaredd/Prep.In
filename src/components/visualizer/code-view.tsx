import { Fragment, type ReactNode } from "react";

const TOKEN =
  /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(\d+(?:\.\d+)?)\b|\b(def|return|for|in|if|elif|else|while|import|from|as|class|lambda|and|or|not|is|None|True|False|yield|with|pass|break|continue)\b|\b(print|len|range|id|list|dict|tuple|set|str|int)\b/g;

function highlight(line: string) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    const i = m.index ?? 0;
    if (i > last) parts.push(line.slice(last, i));
    const cls = m[1]
      ? "text-zinc-400 italic"
      : m[2]
        ? "text-emerald-700"
        : m[3]
          ? "text-amber-700"
          : m[4]
            ? "text-violet-700 font-medium"
            : "text-sky-700";
    parts.push(
      <span key={i} className={cls}>
        {m[0]}
      </span>,
    );
    last = i + m[0].length;
  }
  if (last < line.length) parts.push(line.slice(last));
  return parts;
}

type Props = {
  code: string[];
  /** 1-based line that just ran (0 = none). */
  current: number;
};

export function CodeView({ code, current }: Props) {
  const next = current < code.length ? current + 1 : 0;
  return (
    <pre className="overflow-x-auto rounded-xl border border-zinc-200 bg-white py-3 font-mono text-[13.5px] leading-7">
      <code className="grid grid-cols-[auto_auto_1fr]">
        {code.map((line, idx) => {
          const n = idx + 1;
          const isCurrent = n === current;
          const isNext = n === next;
          return (
            <Fragment key={n}>
              <span
                aria-hidden
                className={`w-6 pl-2 text-center text-xs leading-7 ${
                  isCurrent ? "text-indigo-600" : isNext ? "text-zinc-400" : "text-transparent"
                }`}
              >
                {isCurrent ? "▶" : isNext ? "›" : "·"}
              </span>
              <span
                className={`select-none pr-4 text-right text-zinc-400 ${isCurrent ? "bg-indigo-50" : ""}`}
              >
                {n}
              </span>
              <span className={`pr-4 ${isCurrent ? "bg-indigo-50 text-zinc-900" : "text-zinc-800"}`}>
                {highlight(line)}
                {isCurrent && <span className="sr-only"> (just ran)</span>}
              </span>
            </Fragment>
          );
        })}
      </code>
    </pre>
  );
}
