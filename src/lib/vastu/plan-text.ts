// The plan engine writes finished English sentences: names, notes, reasons, and one title and one paragraph for every check.
// This file finds their Telugu. On the English pages nothing changes.

import type { T } from "@/components/i18n/lang";
import { fill, type Words } from "@/lib/i18n";

/** A figure as the engine writes it: 13'9", 4', 12, 1.5. */
const FIGURE = String.raw`\d+'(?:\d+")?|\d+(?:\.\d+)?`;
const FIGURES = new RegExp(FIGURE, "g");

/** The sentence with its figures taken out: "A 3BHK does not fit…" becomes "A {1}BHK does not fit…" and 1 = "3". */
function withoutFigures(text: string): { key: string; values: Record<string, string> } {
  const values: Record<string, string> = {};
  let n = 0;
  const key = text.replace(FIGURES, (figure) => {
    values[++n] = figure;
    return `{${n}}`;
  });
  return { key, values };
}

/** A name or a sentence that has only figures in it. */
export function planText(t: T, text: string): string {
  const { key, values } = withoutFigures(text);
  return t(key, values);
}

/* ------------------------------------------------------------------ sentences with words in them */

// A sentence can also hold words that change: "{room}: {zone} ({fit})". What stands in such a gap is looked up by itself, and
// if it has no Telugu the sentence does not count as found. Three kinds of gap:
//   {1}, {2}                  a figure
//   {listOfRooms}             one or more things with commas or "and" between them
//   {deity}, {deityB}         a door position: Indra the deity, not the word in another sense
//   {zone}, {room}, …         a word or a phrase

/** Cuts a text after every full stop. (No lookbehind in the expression: older iPhones cannot read it.) */
function sentencesOf(text: string): string[] {
  const out: string[] = [];
  const stop = /[.!?] (?=[A-Z0-9“{×])/g;
  let from = 0;
  for (let m = stop.exec(text); m; m = stop.exec(text)) {
    out.push(text.slice(from, m.index + 1));
    from = m.index + 2;
  }
  out.push(text.slice(from));
  return out;
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface Pattern {
  test: RegExp;
  gaps: string[];
  telugu: string;
  /** Its longest fixed piece: a quick look before the real comparison. */
  fixed: string;
  sentences: number;
}

function compile(english: string, telugu: string): Pattern {
  const gaps: string[] = [];
  let fixed = "";
  const source = english
    .split(/(\{\w+\})/)
    .map((piece) => {
      const gap = /^\{(\w+)\}$/.exec(piece)?.[1];
      if (gap === undefined) {
        if (piece.length > fixed.length) fixed = piece;
        return piece.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
      gaps.push(gap);
      return /^\d+$/.test(gap) ? `(${FIGURE})` : gap.startsWith("list") ? "(.+?)" : "([^.!?]+?)";
    })
    .join("");
  return { test: new RegExp(`^${source}$`), gaps, telugu, fixed, sentences: sentencesOf(english).length };
}

/** " and the " comes before " and ": "the first and the second floor" is a list of floors, "… and the pooja gets a room" is not. */
const SEPARATORS = ["; ", ", ", " and the ", " and "];

/**
 * Makes a function that puts the engine's sentences into Telugu. `words` are fixed texts, searched in order; `sentences` are
 * texts with gaps as above. A text of several sentences is taken in the longest pieces that are known. A sentence without
 * Telugu stays English and goes to `missing`: node scripts/check-telugu.cjs house-plan-maker draws plans and lists them.
 */
export function planSpeaker(words: readonly Words[], sentences: Words, missing?: (text: string) => void): (text: string) => string {
  const patterns = Object.entries(sentences)
    .filter(([english]) => english.includes("{"))
    .map(([english, telugu]) => compile(english, telugu));
  const all = [sentences, ...words];
  const look = (key: string) => all.find((w) => Object.hasOwn(w, key))?.[key];
  const found = new Map<string, string | null>();

  /** The Telugu of one text, or null. */
  function find(text: string): string | null {
    const before = found.get(text);
    if (before !== undefined) return before;
    const result = search(text);
    found.set(text, result);
    return result;
  }

  function search(text: string): string | null {
    const same = look(text);
    if (same !== undefined) return same;
    // "First floor: …"
    const tagged = /^([^:.]*floor[^:.]*): (.+)$/.exec(text);
    if (tagged) {
      const [floor, rest] = [find(tagged[1]), find(tagged[2])];
      if (floor !== null && rest !== null) return `${floor}: ${rest}`;
    }
    const { key, values } = withoutFigures(text);
    if (/^[\s{}\d]*$/.test(key)) return text; // figures only
    const plain = look(key);
    if (plain !== undefined) return fill(plain, values);
    const count = sentencesOf(text).length;
    for (const p of patterns) {
      if (p.sentences !== count || !text.includes(p.fixed)) continue;
      const parts = p.test.exec(text);
      if (!parts) continue;
      const filled: Record<string, string> = {};
      const complete = p.gaps.every((gap, i) => {
        const te = inGap(gap, parts[i + 1]);
        if (te !== null) filled[gap] = te;
        return te !== null;
      });
      if (complete) return fill(p.telugu, filled);
    }
    // A name or a list that stands alone as a sentence: "Toilet 2.6 sq m …; Kitchen 4.1 sq m …."
    if (count === 1 && text.endsWith(".")) {
      const te = list(text.slice(0, -1));
      if (te !== null) return `${te}.`;
    }
    return null;
  }

  function inGap(gap: string, text: string): string | null {
    if (/^\d+$/.test(gap)) return text;
    if (gap.startsWith("list")) return list(text);
    if (gap.startsWith("deity")) return look(`pada|${text}`) ?? find(text);
    return find(text) ?? find(capital(text));
  }

  /** "the kitchen, the hall and the store": the longest first piece that is known, then the rest. */
  function list(text: string): string | null {
    const whole = find(text) ?? find(capital(text));
    if (whole !== null) return whole;
    for (let at = text.length - 1; at > 0; at--) {
      const here = SEPARATORS.filter((s) => text.startsWith(s, at));
      if (here.length === 0) continue;
      const piece = text.slice(0, at);
      const first = find(piece) ?? find(capital(piece));
      if (first === null) continue;
      for (const separator of here) {
        const rest = list(text.slice(at + separator.length));
        if (rest !== null) return `${first}${separator === "; " ? "; " : ", "}${rest}`;
      }
    }
    return null;
  }

  return (text) => {
    const whole = find(text);
    if (whole !== null) return whole;
    const parts = sentencesOf(text);
    const out: string[] = [];
    for (let i = 0; i < parts.length; ) {
      let end = parts.length;
      let te: string | null = null;
      for (; end > i; end--) {
        te = find(parts.slice(i, end).join(" "));
        if (te !== null) break;
      }
      if (te === null) {
        missing?.(parts[i]);
        out.push(parts[i]);
        i++;
      } else {
        out.push(te);
        i = end;
      }
    }
    return out.join(" ");
  };
}
