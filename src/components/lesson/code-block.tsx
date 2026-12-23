// Syntax-highlighted code for lessons (Python and SQL). No hooks.

import type { ReactNode } from "react";

const PY =
  /(#.*$)|((?:[rbfu]|rb|br|fr|rf)?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'))|(@[\w.]+)|\b(\d+(?:\.\d+)?(?:e-?\d+)?j?)\b|\b(def|return|for|in|if|elif|else|while|import|from|as|class|lambda|and|or|not|is|None|True|False|yield|with|pass|break|continue|try|except|finally|raise|global|nonlocal|assert|del|async|await|match|case)\b|\b(print|len|range|id|list|dict|tuple|set|str|int|float|bool|sum|min|max|abs|sorted|reversed|enumerate|zip|map|filter|any|all|isinstance|type|iter|next|open|super|self|object|frozenset|round|hash|repr|getattr|setattr|hasattr|np|pd|torch|nn|sklearn)\b/gm;

const SQL_KW =
  "select|from|where|join|left|right|inner|outer|full|cross|on|using|group|by|order|having|limit|offset|as|and|or|not|in|is|null|case|when|then|else|end|with|recursive|over|partition|rows|range|between|unbounded|preceding|following|current|row|distinct|union|all|intersect|except|exists|desc|asc|insert|into|values|update|set|delete|create|table|view|index|primary|key|like|ilike|filter|interval|date|true|false|nulls|first|last|lateral|qualify|window";
const SQL_FN =
  "count|sum|avg|min|max|row_number|rank|dense_rank|ntile|lag|lead|first_value|last_value|nth_value|coalesce|nullif|cast|round|date_trunc|extract|percent_rank|cume_dist|abs|length|lower|upper|concat|substring|greatest|least|stddev|variance|percentile_cont|date_diff|datediff|now|current_date";
const SQL = new RegExp(
  `(--.*$)|('(?:[^'\\\\]|\\\\.)*')|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(${SQL_KW})\\b|\\b(${SQL_FN})(?=\\s*\\()`,
  "gim",
);

function highlight(code: string, lang: "python" | "sql" | "text"): ReactNode[] {
  if (lang === "text") return [code];
  const re = lang === "python" ? PY : SQL;
  const out: ReactNode[] = [];
  let last = 0;
  re.lastIndex = 0;
  for (const m of code.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) out.push(code.slice(last, i));
    let cls: string;
    if (lang === "python") {
      cls = m[1]
        ? "text-zinc-400 italic"
        : m[2]
          ? "text-emerald-700"
          : m[3]
            ? "text-amber-700"
            : m[4]
              ? "text-orange-700"
              : m[5]
                ? "text-violet-700 font-medium"
                : "text-sky-700";
    } else {
      cls = m[1] ? "text-zinc-400 italic" : m[2] ? "text-emerald-700" : m[3] ? "text-orange-700" : m[4] ? "text-violet-700 font-medium" : "text-sky-700";
    }
    out.push(
      <span key={i} className={cls}>
        {lang === "sql" && m[4] ? m[0].toUpperCase() : m[0]}
      </span>,
    );
    last = i + m[0].length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}

/**
 * A code sample. `code` is a template string; leading/trailing blank lines are trimmed.
 * `highlightLines` (1-based) get a tinted background. `output` shows a console panel below.
 */
export function CodeBlock({
  code,
  lang = "python",
  title,
  highlightLines = [],
  output,
}: {
  code: string;
  lang?: "python" | "sql" | "text";
  title?: ReactNode;
  highlightLines?: number[];
  output?: string;
}) {
  const lines = code.replace(/^\n+|\s+$/g, "").split("\n");
  const hl = new Set(highlightLines);
  return (
    <div className="my-6 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xs">
      {title !== undefined && (
        <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50/80 px-4 py-2 text-xs font-medium text-zinc-500">
          <span>{title}</span>
          <span className="font-mono uppercase tracking-wider text-zinc-400">{lang === "python" ? "py" : lang}</span>
        </div>
      )}
      <pre className="overflow-x-auto py-3 font-mono text-[13px] leading-6 max-sm:text-[12px] max-sm:leading-[1.4rem]">
        <code className="grid min-w-max grid-cols-[auto_1fr]">
          {lines.map((line, idx) => {
            const on = hl.has(idx + 1);
            return (
              <span key={idx} className="contents">
                <span className={`select-none pl-4 pr-4 text-right max-sm:pl-3 max-sm:pr-3 text-zinc-300 ${on ? "bg-amber-50" : ""}`}>{idx + 1}</span>
                <span className={`pr-6 text-zinc-800 ${on ? "bg-amber-50" : ""}`}>{line ? highlight(line, lang) : " "}</span>
              </span>
            );
          })}
        </code>
      </pre>
      {output !== undefined && (
        <div className="border-t border-zinc-800 bg-zinc-900 px-4 py-3 font-mono text-[13px] leading-6">
          <div className="mb-1 font-sans text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500">Output</div>
          <pre className="whitespace-pre-wrap text-emerald-300">{output.replace(/^\n+|\s+$/g, "")}</pre>
        </div>
      )}
    </div>
  );
}
