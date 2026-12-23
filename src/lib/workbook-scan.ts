// Reads the structure of a workbook PDF from its own text: chapter starts, the text column, the edition, and a search index.
// It runs in the reader's browser on the reader's own file. Pure functions with no DOM and no pdf.js,
// so `node scripts/check-workbook.cjs <file.pdf>` can test them on a real workbook.

/** One run of text on a page as pdf.js reports it: PDF points, origin at the bottom-left of the page. */
export type TextRun = { str: string; x: number; y: number; w: number; h: number };

export type Line = { text: string; /** Height of the tallest run: the font size, near enough. */ h: number };

export type Chapter = { n: number; title: string; page: number };

/** What one pass over the file finds. Saved on the device so the pass happens once. */
export type WorkbookScan = {
  v: 1;
  pages: number;
  chapters: Chapter[];
  /** Left and right edge of the text on a typical page, in points. */
  column: [number, number] | null;
  /** The "Workbook Version" printed on the first pages, e.g. "February 2026". */
  version: string | null;
  /** Text of every page, for search. */
  text: string[];
};

function joinRuns(parts: TextRun[]): string {
  let out = "";
  let end = -Infinity;
  for (const p of parts) {
    const gap = p.x - end;
    if (out && gap > 0.18 * (p.h || 10) && !out.endsWith(" ") && !p.str.startsWith(" ")) out += " ";
    out += p.str;
    end = p.x + p.w;
  }
  return out.replace(/\s+/g, " ").trim();
}

/** The page's text as lines, top to bottom. */
export function linesOf(runs: TextRun[]): Line[] {
  const rows: { y: number; h: number; parts: TextRun[] }[] = [];
  for (const r of runs) {
    if (!r.str.trim()) continue;
    const row = rows.find((q) => Math.abs(q.y - r.y) <= Math.max(2, 0.35 * Math.max(q.h, r.h)));
    if (row) {
      row.parts.push(r);
      row.h = Math.max(row.h, r.h);
    } else rows.push({ y: r.y, h: r.h, parts: [r] });
  }
  rows.sort((a, b) => b.y - a.y);
  return rows.map((row) => ({ text: joinRuns(row.parts.sort((a, b) => a.x - b.x)), h: row.h })).filter((l) => l.text);
}

export function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const SMALL = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "vs", "with"]);
const CAPS = new Set(["sebi", "nism", "rbi", "ipo", "esg", "gdp", "eps", "dcf", "etf", "nav", "ii", "iii", "iv"]);

/** "FUNDAMENTALS OF RESEARCH" becomes "Fundamentals of Research". A title that already has lower case is left alone. */
export function tidyTitle(raw: string): string {
  const s = raw.replace(/\s+/g, " ").trim();
  if (/[a-z]/.test(s)) return s;
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => {
      const bare = w.replace(/[^a-z]/g, "");
      if (CAPS.has(bare)) return w.toUpperCase();
      if (i > 0 && SMALL.has(bare)) return w;
      return w.replace(/[a-z]/, (c) => c.toUpperCase());
    })
    .join(" ");
}

const HEADING = /^chapter\s+(\d{1,2})\s*[:.\-–—]\s*(\S.*)$/i;
const BARE = /^chapter\s+(\d{1,2})\s*[:.\-–—]?$/i;
/** A line from a contents list: dot leaders, or a page number at the end. */
const CONTENTS = /\.{3,}|…|\s\d{1,4}$/;

/**
 * The chapter heading at the top of a page, if the page starts a chapter.
 * It must be among the first lines, must not look like a contents entry, and must be set larger than the page's body text.
 */
export function chapterHeading(lines: Line[]): { n: number; title: string } | null {
  const body = median(lines.map((l) => l.h));
  const top = lines.slice(0, 4);
  for (let i = 0; i < top.length; i++) {
    const { text, h } = top[i];
    if (body > 0 && h < 1.08 * body) continue;
    const full = HEADING.exec(text);
    if (full) {
      if (CONTENTS.test(text)) continue;
      return { n: Number(full[1]), title: tidyTitle(full[2]) };
    }
    const bare = BARE.exec(text);
    const next = top[i + 1];
    if (bare && next && !CONTENTS.test(next.text) && next.text.length <= 90) return { n: Number(bare[1]), title: tidyTitle(next.text) };
  }
  return null;
}

/** One page per chapter number, in order: for each number, the first heading found after the previous chapter's page. */
export function pickChapters(found: Chapter[]): Chapter[] {
  const byPage = [...found].sort((a, b) => a.page - b.page);
  const last = byPage.reduce((m, c) => Math.max(m, c.n), 0);
  const out: Chapter[] = [];
  let after = 0;
  for (let n = 1; n <= last; n++) {
    const hit = byPage.find((c) => c.n === n && c.page > after);
    if (!hit) continue;
    out.push(hit);
    after = hit.page;
  }
  return out;
}

/** Left and right edge of the text on one page, in points. */
export function textEdges(runs: TextRun[]): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const r of runs) {
    if (!r.str.trim()) continue;
    lo = Math.min(lo, r.x);
    hi = Math.max(hi, r.x + r.w);
  }
  return hi > lo ? [lo, hi] : null;
}

/** The text column most pages share: the median left edge and the median right edge. */
export function textColumn(edges: ([number, number] | null)[], pageWidth: number): [number, number] | null {
  const ok = edges.filter((e): e is [number, number] => e !== null);
  if (ok.length < 3) return null;
  const left = median(ok.map((e) => e[0]));
  const right = median(ok.map((e) => e[1]));
  if (left < 0 || right > pageWidth || right - left < 0.5 * pageWidth) return null;
  return [left, right];
}

/** "Workbook Version: February 2026" on one of the first pages gives "February 2026". */
export function workbookVersion(text: string): string | null {
  const m = /workbook\s+version\s*:?\s*([A-Za-z]{3,9})\s*,?\s*(\d{4})/i.exec(text);
  return m ? `${m[1][0].toUpperCase()}${m[1].slice(1).toLowerCase()} ${m[2]}` : null;
}

/** The chapter a page belongs to: the last chapter that starts on or before it. */
export function chapterAt(chapters: Chapter[], page: number): Chapter | null {
  let at: Chapter | null = null;
  for (const c of chapters) if (c.page <= page) at = c;
  return at;
}

export type SearchHit = { page: number; count: number; before: string; hit: string; after: string };

/** Contents pages are full of dot leaders; an excerpt reads better with each run shown as one ellipsis. */
const noLeaders = (s: string) => s.replace(/\s*\.{4,}[.\s]*/g, " … ");

/** Pages whose text contains the query, with one excerpt each. `lower` is `pages` in lower case. */
export function searchPages(pages: string[], lower: string[], query: string, limit = 50): { hits: SearchHit[]; pages: number; total: number } {
  const q = query.replace(/\s+/g, " ").trim().toLowerCase();
  const out = { hits: [] as SearchHit[], pages: 0, total: 0 };
  if (q.length < 2) return out;
  for (let i = 0; i < lower.length; i++) {
    const hay = lower[i];
    const first = hay.indexOf(q);
    if (first < 0) continue;
    let count = 0;
    for (let at = first; at >= 0; at = hay.indexOf(q, at + q.length)) count++;
    out.pages++;
    out.total += count;
    if (out.hits.length >= limit) continue;
    // Lower-casing can change a string's length for a few letters; then the excerpt comes from the lower-case text.
    const src = pages[i].length === hay.length ? pages[i] : hay;
    let a = Math.max(0, first - 48);
    const b = Math.min(src.length, first + q.length + 72);
    if (a > 0) {
      const sp = src.indexOf(" ", a);
      if (sp >= 0 && sp < first) a = sp + 1;
    }
    const tail = noLeaders(src.slice(first + q.length, b));
    out.hits.push({
      page: i + 1,
      count,
      before: (a > 0 ? "… " : "") + noLeaders(src.slice(a, first)),
      hit: src.slice(first, first + q.length),
      after: tail + (b < src.length && !tail.trimEnd().endsWith("…") ? " …" : ""),
    });
  }
  return out;
}
