// Small helpers for text in two languages. No hooks, so usable from server and client components.
// The English text stays in the code and is also the key of its Telugu version (see components/i18n/lang.tsx).

import { Fragment, type ReactNode } from "react";

export type Lang = "en" | "te";
/** English text -> the same text in the other language. */
export type Words = Readonly<Record<string, string>>;
export type Values = Readonly<Record<string, string | number>>;

/** Puts values into a text: fill("{n} of {all}", { n: 2, all: 8 }) is "2 of 8". */
export function fill(text: string, values?: Values): string {
  return values ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole)) : text;
}

/** Telugu letters much narrower or wider than the rest, and the signs that stand beside a letter, in widths of a Latin letter. */
const TELUGU_WIDTH: Readonly<Record<string, number>> = {
  "\u0C15": 1.2, "\u0C17": 1.3, "\u0C36": 1.25, "\u0C2E": 2.3, "\u0C18": 2.3, "\u0C39": 2.2, "\u0C2F": 2.85, "\u0C02": 1.45, // క గ శ మ ఘ హ య ం
  "\u0C3E": 0.6, "\u0C41": 0.7, "\u0C42": 1.3, "\u0C43": 1.25, "\u0C4A": 0.6, "\u0C4B": 0.6, "\u0C4C": 0.75, // ా ు ూ ృ ొ ో ౌ
};

/** Rough width of a text, counted in Latin letters. */
export function textLength(text: string): number {
  if (!/[\u0C00-\u0C7F]/.test(text)) return text.length;
  let width = 0;
  let last = "";
  for (const c of text) {
    if (/[\u0C05-\u0C39]/.test(c)) width += last === "\u0C4D" ? 0.2 : (TELUGU_WIDTH[c] ?? 1.75); // the second letter of a pair hangs below the first
    else if (/[\u0C00-\u0C7F]/.test(c)) width += TELUGU_WIDTH[c] ?? 0.1;
    else if (!/[\u200B-\u200D]/.test(c)) width += /[\s.,:;'"()]/.test(c) ? 0.5 : /\d/.test(c) ? 1.2 : 1;
    last = c;
  }
  return width;
}

/** Like fill, for parts that are elements: mix("Best: {zone}", { zone: <b>South</b> }). */
export function mix(text: string, parts: Readonly<Record<string, ReactNode>>): ReactNode[] {
  return text.split(/(\{\w+\})/).map((piece, i) => {
    const name = /^\{(\w+)\}$/.exec(piece)?.[1];
    return <Fragment key={i}>{name !== undefined && name in parts ? parts[name] : piece}</Fragment>;
  });
}
