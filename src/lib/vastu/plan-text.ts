// Sentences that the plan engine builds with figures in them, looked up with the figures taken out:
// "A 3BHK does not fit this plot…" is found under "A {1}BHK does not fit this plot…". On the English pages nothing changes.

import type { T } from "@/components/i18n/lang";

export function planText(t: T, text: string): string {
  const values: Record<string, string> = {};
  let n = 0;
  const key = text.replace(/\d+'(?:\d+")?|\d+(?:\.\d+)?/g, (figure) => {
    values[++n] = figure;
    return `{${n}}`;
  });
  return t(key, values);
}
