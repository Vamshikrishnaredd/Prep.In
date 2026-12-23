"use client";

// The full-screen reader for a workbook PDF the reader has added on this device.
// Pages are drawn by pdf.js onto canvases, and only the ones near the screen are kept, so a 300-page book stays light on a phone.

import { memo, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { usePhone } from "@/components/viz/use-phone";
import { loadPdfJs } from "@/lib/pdf";
import {
  chapterAt,
  chapterHeading,
  linesOf,
  pickChapters,
  searchPages,
  textColumn,
  textEdges,
  workbookVersion,
  type Chapter,
  type TextRun,
  type WorkbookScan,
} from "@/lib/workbook-scan";
import { flushProgress, loadFile, loadScan, noteProgress, patchWorkbook, readShelf, saveScan } from "@/lib/workbook-store";

export type ReaderTarget = { kind: "resume" } | { kind: "chapter"; n: number } | { kind: "page"; page: number };
export type ReaderFailure = { text: string; /** The saved file cannot be used and should be forgotten. */ forget: boolean };

/** "#open", "#chapter-8" and "#page-145" open the reader. Anything else leaves it closed. */
export function parseTarget(hash: string): ReaderTarget | null {
  const h = hash.replace(/^#/, "");
  if (h === "open") return { kind: "resume" };
  const m = /^(chapter|page)-(\d{1,4})$/.exec(h);
  if (!m) return null;
  return m[1] === "chapter" ? { kind: "chapter", n: Number(m[2]) } : { kind: "page", page: Number(m[2]) };
}

// Keep these three in step with the classes on the page list and the bars (gap-3, h-12, pt-15).
const GAP = 12;
const BAR = 48;
const TOP = BAR + GAP;
/** Points of margin kept each side of the text column when a phone fits the text to the screen. */
const PAD = 10;
const MAX_FIT = 1.6;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 5;
/** Largest canvas drawn for one page. Past this the page is drawn a little softer instead of using more memory. */
const MAX_PIXELS = 6_000_000;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ---------------------------------------------------------------------------------------------------------------
// Opening the file and reading its text

type Opened = {
  task: PDFDocumentLoadingTask;
  doc: PDFDocumentProxy;
  pages: number;
  /** Size of a typical page, in points. */
  size: [number, number];
  fingerprint: string;
  scan: WorkbookScan | null;
  column: [number, number] | null;
  /** Where to start: the page, and how far down it (0 to 1). */
  start: [number, number];
  /** A chapter to jump to as soon as the first read of the file finds it. */
  seek: number | null;
  zoom: number | "fit";
};

async function runsOfPage(doc: PDFDocumentProxy, no: number): Promise<TextRun[]> {
  const page = await doc.getPage(no);
  const content = await page.getTextContent();
  const runs: TextRun[] = [];
  for (const it of content.items) {
    if ("str" in it) runs.push({ str: it.str, x: Number(it.transform[4]), y: Number(it.transform[5]), w: it.width, h: it.height });
  }
  return runs;
}

/** The text column, measured on nine pages spread through the file. Quick enough to do before the first page shows. */
async function sampleColumn(doc: PDFDocumentProxy, pageWidth: number): Promise<[number, number] | null> {
  const n = doc.numPages;
  const picks = [...new Set(Array.from({ length: 9 }, (_, i) => clamp(Math.round(((i + 1) * n) / 10), 1, n)))];
  try {
    const edges = await Promise.all(picks.map(async (no) => textEdges(await runsOfPage(doc, no))));
    return textColumn(edges, pageWidth);
  } catch {
    return null;
  }
}

async function openWorkbook(slot: string, to: string): Promise<Opened | ReaderFailure> {
  const file = await loadFile(slot);
  if (!file) return { text: "The saved copy is no longer on this device: the browser cleared it. Choose the PDF again.", forget: true };
  let lib: Awaited<ReturnType<typeof loadPdfJs>>;
  try {
    lib = await loadPdfJs();
  } catch {
    return { text: "The reader could not load. Check your connection and try again.", forget: false };
  }
  // pdf.js takes ownership of the bytes it is given, so it gets a copy.
  const task = lib.getDocument({ data: new Uint8Array(file.data.slice(0)), isEvalSupported: false });
  try {
    const doc = await task.promise;
    const first = (await doc.getPage(1)).getViewport({ scale: 1 });
    const pages = doc.numPages;
    const fingerprint = doc.fingerprints[0] ?? `${file.name}:${file.size}`;
    const scan = await loadScan(fingerprint, pages);
    const column = scan ? scan.column : await sampleColumn(doc, first.width);
    const info = readShelf()[slot];
    const target = parseTarget(to);
    let start: [number, number] = info?.at ? [clamp(info.at[0], 1, pages), clamp(info.at[1], 0, 1)] : [clamp(info?.page ?? 1, 1, pages), 0];
    let seek: number | null = null;
    if (target?.kind === "page") start = [clamp(target.page, 1, pages), 0];
    if (target?.kind === "chapter") {
      const hit = scan?.chapters.find((c) => c.n === target.n);
      if (hit) start = [hit.page, 0];
      else if (!scan) seek = target.n;
    }
    patchWorkbook(slot, { pages, fingerprint, ...(scan ? { chapters: scan.chapters, version: scan.version } : {}) });
    return { task, doc, pages, size: [first.width, first.height], fingerprint, scan, column, start, seek, zoom: info?.zoom ?? "fit" };
  } catch (e) {
    void task.destroy();
    const locked = e instanceof Error && e.name === "PasswordException";
    return {
      text: locked ? "This PDF is locked with a password, so the reader cannot open it." : "This file could not be opened as a PDF. Choose the workbook PDF again.",
      forget: true,
    };
  }
}

/** One pass over every page: chapter starts, the edition and the text for search. Gives way to page drawing. */
async function scanWorkbook(
  doc: PDFDocumentProxy,
  pageWidth: number,
  hooks: { dead: () => boolean; idle: () => Promise<void>; step: (at: number, chapters: Chapter[]) => void },
): Promise<WorkbookScan | null> {
  const found: Chapter[] = [];
  const edges: ([number, number] | null)[] = [];
  const text: string[] = [];
  let shown = 0;
  for (let no = 1; no <= doc.numPages; no++) {
    await hooks.idle();
    if (hooks.dead()) return null;
    let runs: TextRun[] = [];
    try {
      runs = await runsOfPage(doc, no);
    } catch {
      /* a page that cannot be read is left out of search */
    }
    if (hooks.dead()) return null;
    const lines = linesOf(runs);
    text.push(lines.map((l) => l.text).join(" "));
    edges.push(textEdges(runs));
    const head = chapterHeading(lines);
    if (head) found.push({ ...head, page: no });
    if (head || no - shown >= 12 || no === doc.numPages) {
      shown = no;
      hooks.step(no, pickChapters(found));
    }
  }
  return { v: 1, pages: doc.numPages, chapters: pickChapters(found), column: textColumn(edges, pageWidth), version: workbookVersion(text.slice(0, 6).join(" ")), text };
}

// ---------------------------------------------------------------------------------------------------------------
// Drawing pages

/**
 * Draws the pages near the screen, one at a time, nearest the reader first, and frees the ones that scroll away.
 * It owns the canvases inside the page boxes; React renders those boxes empty and never touches their contents.
 */
class Painter {
  private readonly near_ = new Map<number, HTMLElement>();
  private readonly live = new Map<number, { canvas: HTMLCanvasElement; cssW: number }>();
  private readonly failed = new Map<number, number>();
  private task: { no: number; cssW: number; render: RenderTask } | null = null;
  private running = false;
  private dead = false;
  /** The page the reader is on: it is drawn first. */
  focus = 1;

  constructor(
    private readonly doc: PDFDocumentProxy,
    private readonly onSize: (no: number, w: number, h: number) => void,
  ) {}

  get busy(): boolean {
    return this.running;
  }

  /** Called as a page box comes near the screen (with its element) or leaves (with null). Follow a batch of these with go(). */
  near(no: number, el: HTMLElement | null) {
    if (this.dead) return;
    if (el) this.near_.set(no, el);
    else {
      this.near_.delete(no);
      this.drop(no);
    }
  }

  /** Starts drawing whatever is near and not drawn yet. */
  go() {
    if (!this.dead) void this.pump();
  }

  /** Called after the page boxes change size: anything drawn for the old size is drawn again. */
  refresh() {
    if (this.dead) return;
    if (this.task && this.near_.get(this.task.no)?.clientWidth !== this.task.cssW) this.task.render.cancel();
    this.failed.clear();
    void this.pump();
  }

  destroy() {
    this.dead = true;
    this.task?.render.cancel();
    for (const { canvas } of this.live.values()) release(canvas);
    this.live.clear();
    this.near_.clear();
  }

  private drop(no: number) {
    if (this.task?.no === no) this.task.render.cancel();
    this.failed.delete(no);
    const have = this.live.get(no);
    if (!have) return;
    release(have.canvas);
    this.live.delete(no);
    // Lets pdf.js free the page's decoded images and fonts.
    void this.doc.getPage(no).then(
      (p) => p.cleanup(),
      () => {},
    );
  }

  private next(): number | null {
    let best: number | null = null;
    for (const [no, el] of this.near_) {
      const w = el.clientWidth;
      if (this.live.get(no)?.cssW === w || this.failed.get(no) === w) continue;
      if (best === null || Math.abs(no - this.focus) < Math.abs(best - this.focus)) best = no;
    }
    return best;
  }

  private async pump() {
    if (this.running || this.dead) return;
    this.running = true;
    try {
      for (let no = this.next(); no !== null && !this.dead; no = this.next()) await this.paint(no);
    } finally {
      this.running = false;
    }
  }

  private async paint(no: number) {
    const el = this.near_.get(no);
    if (!el) return;
    const cssW = el.clientWidth;
    let canvas: HTMLCanvasElement | null = null;
    try {
      if (!cssW) throw new Error("page box has no width");
      const page = await this.doc.getPage(no);
      if (this.dead || this.near_.get(no) !== el) return;
      const base = page.getViewport({ scale: 1 });
      this.onSize(no, base.width, base.height);
      let k = (cssW * Math.min(window.devicePixelRatio || 1, 2)) / base.width;
      const pixels = base.width * base.height * k * k;
      if (pixels > MAX_PIXELS) k *= Math.sqrt(MAX_PIXELS / pixels);
      const viewport = page.getViewport({ scale: k });
      canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      canvas.className = "absolute inset-0 block h-full w-full";
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) throw new Error("no 2D canvas");
      const render = page.render({ canvasContext: ctx, viewport });
      this.task = { no, cssW, render };
      try {
        await render.promise;
      } finally {
        this.task = null;
      }
      if (this.dead || this.near_.get(no) !== el) {
        release(canvas);
        return;
      }
      const old = this.live.get(no);
      el.replaceChildren(canvas);
      if (old) release(old.canvas);
      this.live.set(no, { canvas, cssW });
    } catch (e) {
      if (canvas) release(canvas);
      // A cancelled page is simply drawn again if it is still wanted; anything else is not retried at this size.
      if (!(e instanceof Error && e.name === "RenderingCancelledException")) this.failed.set(no, cssW);
    }
  }
}

function release(canvas: HTMLCanvasElement) {
  canvas.remove();
  canvas.width = 0;
  canvas.height = 0;
}

/** Index of the last entry of `tops` that is at or above y. */
function indexAt(tops: number[], y: number): number {
  let lo = 0;
  let hi = tops.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (tops[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

type Layout = { tops: number[]; dims: [number, number][] };

// ---------------------------------------------------------------------------------------------------------------
// Small pieces of the toolbar

const TOOL =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-zinc-700 transition-colors hover:bg-zinc-100 disabled:pointer-events-none disabled:opacity-35 pointer-coarse:size-10";
const FIELD = "rounded-lg border border-zinc-300 bg-white text-zinc-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";

const ICONS = {
  close: "M6 6l12 12M18 6 6 18",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  find: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4.5 4.5",
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

function PageControls({ page, pages, onGo }: { page: number; pages: number; onGo: (page: number, focus?: boolean) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const n = parseInt(draft, 10);
    if (Number.isFinite(n)) onGo(n, true);
    setDraft(null);
  };
  return (
    <div className="flex items-center gap-0.5">
      <button type="button" className={TOOL} aria-label="Previous page" title="Previous page" disabled={page <= 1} onClick={() => onGo(page - 1)}>
        <Icon name="left" />
      </button>
      <label className="flex items-center gap-1.5 text-[13px] tabular-nums text-zinc-600">
        <input
          inputMode="numeric"
          autoComplete="off"
          aria-label="Page number"
          value={draft ?? String(page)}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 4))}
          onFocus={(e) => e.target.select()}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              e.stopPropagation();
              setDraft(null);
            }
          }}
          className={`w-12 px-1 py-1 text-center text-base sm:text-[13px] ${FIELD}`}
        />
        <span className="whitespace-nowrap">of {pages}</span>
      </label>
      <button type="button" className={TOOL} aria-label="Next page" title="Next page" disabled={page >= pages} onClick={() => onGo(page + 1)}>
        <Icon name="right" />
      </button>
    </div>
  );
}

function ZoomControls({ scale, fitted, onZoom, onFit }: { scale: number; fitted: boolean; onZoom: (factor: number) => void; onFit: () => void }) {
  return (
    <div className="flex items-center gap-0.5">
      <button type="button" className={TOOL} aria-label="Zoom out" title="Zoom out" disabled={scale <= MIN_ZOOM} onClick={() => onZoom(1 / 1.2)}>
        <Icon name="minus" />
      </button>
      <button
        type="button"
        onClick={onFit}
        aria-pressed={fitted}
        title="Fit to the screen"
        className={`h-9 min-w-13 rounded-lg px-2 text-[13px] font-semibold tabular-nums transition-colors pointer-coarse:h-10 ${fitted ? "bg-indigo-50 text-indigo-700" : "text-zinc-700 hover:bg-zinc-100"}`}
      >
        {fitted ? "Fit" : `${Math.round((scale * 72 * 100) / 96)}%`}
      </button>
      <button type="button" className={TOOL} aria-label="Zoom in" title="Zoom in" disabled={scale >= MAX_ZOOM} onClick={() => onZoom(1.2)}>
        <Icon name="plus" />
      </button>
    </div>
  );
}

function Finder({
  text,
  at,
  pages,
  chapters,
  query,
  onQuery,
  onPick,
}: {
  text: string[] | null;
  at: number;
  pages: number;
  chapters: Chapter[];
  query: string;
  onQuery: (q: string) => void;
  onPick: (page: number) => void;
}) {
  const typed = useDeferredValue(query);
  const lower = useMemo(() => (text ? text.map((t) => t.toLowerCase()) : []), [text]);
  const found = useMemo(() => (text ? searchPages(text, lower, typed) : null), [text, lower, typed]);
  const ask = typed.trim().length >= 2;
  return (
    <div className="absolute inset-x-0 top-12 z-10 flex max-h-[75%] flex-col border-b border-zinc-300 bg-white shadow-xl sm:inset-x-auto sm:right-3 sm:top-14 sm:w-[26rem] sm:rounded-xl sm:border">
      <div className="border-b border-zinc-100 p-2.5">
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Find a word or phrase"
          aria-label="Find in the workbook"
          className={`w-full px-3 py-2 text-base sm:text-sm ${FIELD}`}
        />
        <p className="mt-1.5 px-0.5 text-xs text-zinc-500" role="status">
          {!found
            ? `Getting search ready: page ${at} of ${pages}. This happens once on each device.`
            : !ask
              ? "Type at least two letters, for example a ratio or a regulation."
              : found.pages === 0
                ? "No page has that."
                : `${found.total} ${found.total === 1 ? "match" : "matches"} on ${found.pages} ${found.pages === 1 ? "page" : "pages"}${found.pages > found.hits.length ? `. Showing the first ${found.hits.length} pages.` : "."}`}
        </p>
      </div>
      {found && ask && found.hits.length > 0 && (
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1">
          {found.hits.map((h) => {
            const ch = chapterAt(chapters, h.page);
            return (
              <li key={h.page}>
                <button type="button" onClick={() => onPick(h.page)} className="block w-full px-3 py-2 text-left hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none">
                  <span className="flex items-baseline gap-2 text-xs font-semibold text-zinc-900">
                    <span className="tabular-nums">Page {h.page}</span>
                    {ch && <span className="min-w-0 truncate font-normal text-zinc-500">Chapter {ch.n}</span>}
                    {h.count > 1 && <span className="ml-auto shrink-0 font-normal tabular-nums text-zinc-500">{h.count} matches</span>}
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-zinc-600 [overflow-wrap:anywhere]">
                    {h.before}
                    <mark className="rounded-sm bg-amber-200 px-0.5 text-zinc-900">{h.hit}</mark>
                    {h.after}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** The page boxes. React renders them empty; the Painter puts a canvas in each one that is near the screen. */
const Sheets = memo(function Sheets({ dims }: { dims: [number, number][] }) {
  return (
    <div className="flex w-max min-w-full flex-col items-center gap-3 pb-15 pt-15 sm:pb-3">
      {dims.map(([w, h], i) => (
        <div
          key={i}
          data-page={i + 1}
          role="img"
          aria-label={`Page ${i + 1}`}
          className="relative shrink-0 overflow-hidden bg-white shadow-sm ring-1 ring-zinc-300 before:absolute before:inset-0 before:grid before:place-items-center before:text-sm before:text-zinc-300 before:content-[attr(data-page)]"
          style={{ width: w, height: h }}
        />
      ))}
    </div>
  );
});

// ---------------------------------------------------------------------------------------------------------------
// The reader

type ScanState = { at: number; chapters: Chapter[]; text: string[] | null; done: boolean };

function Reader({ slot, opened, onClose }: { slot: string; opened: Opened; onClose: () => void }) {
  const [W, H] = opened.size;
  const column = opened.column;
  const [box, setBox] = useState<[number, number]>([0, 0]);
  const [page, setPage] = useState(opened.start[0]);
  const [zoom, setZoom] = useState<number | "fit">(opened.zoom);
  /** Pages whose size differs from the first page's, found as they are drawn. */
  const [odd, setOdd] = useState<Record<number, [number, number]>>({});
  const [scan, setScan] = useState<ScanState>(() =>
    opened.scan ? { at: opened.pages, chapters: opened.scan.chapters, text: opened.scan.text, done: true } : { at: 0, chapters: [], text: null, done: false },
  );
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState("");
  const [bars, setBars] = useState(true);

  const scroller = useRef<HTMLDivElement>(null);
  const painter = useRef<Painter | null>(null);
  const layoutNow = useRef<Layout | null>(null);
  /** Where the reader is: the page under the top bar, how far down it, and how far across (null when the page fits). */
  const anchor = useRef<{ page: number; frac: number; fx: number | null }>({ page: opened.start[0], frac: opened.start[1], fx: null });
  const seek = useRef<number | null>(opened.seek);
  const frame = useRef(0);
  const pointer = useRef("mouse");

  const ready = box[0] > 0;
  /** Phone-width screens get the two-bar layout and the text column fitted to the screen. Same breakpoint as the bars' classes. */
  const phone = usePhone();
  const fit = !ready ? 1 : phone ? box[0] / (column ? column[1] - column[0] + 2 * PAD : W) : Math.min((box[0] - 32) / W, MAX_FIT);
  const scale = zoom === "fit" ? fit : zoom;
  /** On a phone, "fit" shows the text column edge to edge, so the page starts scrolled past its left margin. */
  const inset = zoom === "fit" && phone && column ? Math.round((column[0] - PAD) * scale) : null;

  const layout = useMemo<Layout>(() => {
    const tops: number[] = [];
    const dims: [number, number][] = [];
    let y = TOP;
    for (let no = 1; no <= opened.pages; no++) {
      const [w, h] = odd[no] ?? [W, H];
      const cw = Math.max(1, Math.round(w * scale));
      const ch = Math.max(1, Math.round(h * scale));
      tops.push(y);
      dims.push([cw, ch]);
      y += ch + GAP;
    }
    return { tops, dims };
  }, [opened.pages, odd, W, H, scale]);

  // The size of the reading area.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setBox((b) => (b[0] === w && b[1] === h ? b : [w, h]));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // While the reader is open the page behind it does not scroll. Closing saves the place.
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    scroller.current?.focus({ preventScroll: true });
    window.addEventListener("pagehide", flushProgress);
    return () => {
      root.style.overflow = before;
      window.removeEventListener("pagehide", flushProgress);
      flushProgress();
    };
  }, []);

  // Draw the pages near the screen.
  useEffect(() => {
    const root = scroller.current;
    if (!root || !ready) return;
    const p = new Painter(opened.doc, (no, w, h) => {
      if (Math.abs(w - W) > 0.5 || Math.abs(h - H) > 0.5) setOdd((o) => (o[no] ? o : { ...o, [no]: [w, h] }));
    });
    p.focus = anchor.current.page;
    painter.current = p;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const el = e.target as HTMLElement;
          p.near(Number(el.dataset.page), e.isIntersecting ? el : null);
        }
        // Only now, with every change known, so the page on screen is drawn before its neighbours.
        p.go();
      },
      { root, rootMargin: "120% 0px" },
    );
    root.querySelectorAll<HTMLElement>("[data-page]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      p.destroy();
      painter.current = null;
    };
  }, [opened.doc, ready, W, H]);

  // When the pages change size (zoom, a turned phone), keep the same line of the same page under the top bar.
  useLayoutEffect(() => {
    const el = scroller.current;
    layoutNow.current = layout;
    if (!el || !ready) return;
    const a = anchor.current;
    const i = clamp(a.page, 1, layout.tops.length) - 1;
    el.scrollTop = layout.tops[i] - TOP + a.frac * layout.dims[i][1];
    const range = el.scrollWidth - el.clientWidth;
    if (inset !== null) el.scrollLeft = inset;
    else if (range > 0) el.scrollLeft = (a.fx ?? 0.5) * range;
    painter.current?.refresh();
  }, [layout, ready, inset]);

  // First visit: read the whole file once for its chapters and for search, then keep the result on this device.
  useEffect(() => {
    if (opened.scan) return;
    let dead = false;
    const idle = () =>
      new Promise<void>((done) => {
        const wait = () => {
          if (!dead && painter.current?.busy) setTimeout(wait, 60);
          else done();
        };
        wait();
      });
    const step = (at: number, chapters: Chapter[]) => {
      if (!dead) setScan((s) => ({ ...s, at, chapters }));
    };
    scanWorkbook(opened.doc, W, { dead: () => dead, idle, step }).then(
      (full) => {
        if (dead || !full) return;
        setScan({ at: full.pages, chapters: full.chapters, text: full.text, done: true });
        void saveScan(opened.fingerprint, full);
        patchWorkbook(slot, { chapters: full.chapters, version: full.version });
      },
      () => {},
    );
    return () => {
      dead = true;
    };
  }, [opened, slot, W]);

  // A link to "chapter 8" opened before the chapters were known: go there as soon as the chapter is found.
  useEffect(() => {
    const n = seek.current;
    const el = scroller.current;
    const now = layoutNow.current;
    if (n === null || !el || !now) return;
    const hit = scan.chapters.find((c) => c.n === n);
    if (hit) {
      seek.current = null;
      anchor.current = { page: hit.page, frac: 0, fx: anchor.current.fx };
      if (painter.current) painter.current.focus = hit.page;
      el.scrollTop = now.tops[hit.page - 1] - TOP;
    } else if (scan.done) seek.current = null;
  }, [scan.chapters, scan.done]);

  const onScroll = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const el = scroller.current;
      const now = layoutNow.current;
      if (!el || !now) return;
      const y = el.scrollTop + TOP;
      const i = indexAt(now.tops, y);
      const frac = clamp((y - now.tops[i]) / now.dims[i][1], 0, 1);
      const range = el.scrollWidth - el.clientWidth;
      anchor.current = { page: i + 1, frac, fx: range > 0 ? el.scrollLeft / range : null };
      // The page shown in the toolbar is the one a little below the top bar, so it changes when most of the screen has.
      const shown = indexAt(now.tops, y + Math.min(0.4 * (el.clientHeight - TOP), 0.5 * now.dims[i][1])) + 1;
      setPage(shown);
      if (painter.current) painter.current.focus = shown;
      noteProgress(slot, shown, [i + 1, frac]);
    });
  };

  /** Puts the top of a page under the top bar. `focus` hands the keyboard to the pages, for jumps made from a menu or a field. */
  const goTo = (to: number, focus = false) => {
    const el = scroller.current;
    const now = layoutNow.current;
    if (!el || !now) return;
    const no = clamp(Math.round(to), 1, opened.pages);
    seek.current = null;
    anchor.current = { page: no, frac: 0, fx: anchor.current.fx };
    if (painter.current) painter.current.focus = no;
    el.scrollTop = now.tops[no - 1] - TOP;
    if (focus) el.focus({ preventScroll: true });
  };

  const zoomBy = (factor: number) => {
    const next = clamp(Math.round(scale * factor * 100) / 100, MIN_ZOOM, MAX_ZOOM);
    setZoom(next);
    patchWorkbook(slot, { zoom: next });
  };
  const zoomFit = () => {
    setZoom("fit");
    patchWorkbook(slot, { zoom: undefined });
  };

  const here = chapterAt(scan.chapters, page);
  const front = scan.chapters.length > 0 && scan.chapters[0].page > 1;
  const controls = <PageControls page={page} pages={opened.pages} onGo={goTo} />;
  const zooms = <ZoomControls scale={scale} fitted={zoom === "fit"} onZoom={zoomBy} onFit={zoomFit} />;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workbook reader"
      className="fixed inset-0 z-50 bg-zinc-200 text-zinc-900"
      onKeyDown={(e) => {
        const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement;
        if (e.key === "Escape") {
          if (finding) setFinding(false);
          else onClose();
        } else if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
        else if (e.key === "ArrowLeft") goTo(page - 1);
        else if (e.key === "ArrowRight") goTo(page + 1);
        else if (e.key === "+" || e.key === "=") zoomBy(1.2);
        else if (e.key === "-") zoomBy(1 / 1.2);
        else return;
        e.preventDefault();
      }}
    >
      <div
        ref={scroller}
        tabIndex={0}
        aria-label="Pages"
        onScroll={onScroll}
        onPointerDown={(e) => {
          pointer.current = e.pointerType;
          seek.current = null;
        }}
        onWheel={() => {
          seek.current = null;
        }}
        onClick={() => {
          // A tap on the page (not a mouse click) closes search, or hides and shows the bars to give the page the whole screen.
          if (finding) setFinding(false);
          else if (pointer.current === "touch") setBars((b) => !b);
        }}
        className="absolute inset-0 overflow-auto overscroll-contain outline-none [scrollbar-gutter:stable]"
      >
        {ready && <Sheets dims={layout.dims} />}
      </div>

      <header
        inert={!bars}
        className={`absolute inset-x-0 top-0 flex h-12 items-center gap-1 border-b border-zinc-300 bg-white/95 px-1.5 backdrop-blur transition-transform duration-200 sm:gap-2 sm:px-3 ${bars ? "" : "-translate-y-full"}`}
      >
        <button type="button" onClick={onClose} title="Close the reader (Esc)" className={`${TOOL} sm:w-auto sm:gap-1.5 sm:px-2.5`}>
          <Icon name="close" />
          <span className="text-[13px] font-semibold max-sm:sr-only">Close</span>
        </button>
        {scan.chapters.length > 0 ? (
          <select
            aria-label="Chapter"
            value={here ? String(here.page) : "1"}
            onChange={(e) => goTo(Number(e.target.value), true)}
            className={`min-w-0 flex-1 truncate py-1.5 pl-2 pr-7 text-base font-medium sm:max-w-md sm:text-sm ${FIELD}`}
          >
            {front && <option value="1">Front pages</option>}
            {scan.chapters.map((c) => (
              <option key={c.n} value={c.page}>
                {c.n}. {c.title}
              </option>
            ))}
          </select>
        ) : (
          <p className="min-w-0 flex-1 truncate px-1 text-sm text-zinc-500">{scan.done ? "No chapter headings found in this file" : "Finding the chapters…"}</p>
        )}
        <div className="ml-auto hidden items-center gap-2 sm:flex">
          {controls}
          {zooms}
        </div>
        <button
          type="button"
          onClick={() => setFinding((f) => !f)}
          aria-expanded={finding}
          title="Find in the workbook"
          className={`${TOOL} sm:w-auto sm:gap-1.5 sm:px-2.5 ${finding ? "bg-indigo-50 text-indigo-700" : ""}`}
        >
          <Icon name="find" />
          <span className="text-[13px] font-semibold max-sm:sr-only">Find</span>
        </button>
        {!scan.done && (
          <div
            className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-indigo-500 transition-transform"
            style={{ transform: `scaleX(${scan.at / opened.pages})` }}
            role="progressbar"
            aria-label="Reading the chapters"
            aria-valuemin={0}
            aria-valuemax={opened.pages}
            aria-valuenow={scan.at}
          />
        )}
      </header>

      <footer
        inert={!bars}
        className={`absolute inset-x-0 bottom-0 flex h-[calc(3rem+env(safe-area-inset-bottom))] items-center justify-between border-t border-zinc-300 bg-white/95 px-1.5 pb-[env(safe-area-inset-bottom)] backdrop-blur transition-transform duration-200 sm:hidden ${bars ? "" : "translate-y-full"}`}
      >
        {controls}
        {zooms}
      </footer>

      {finding && bars && (
        <Finder
          text={scan.text}
          at={scan.at}
          pages={opened.pages}
          chapters={scan.chapters}
          query={query}
          onQuery={setQuery}
          onPick={(to) => {
            goTo(to, phone);
            if (phone) setFinding(false);
          }}
        />
      )}
    </div>
  );
}

/** Opens the saved file and shows the reader over the whole screen. */
export function WorkbookView({ slot, to, onClose, onFail }: { slot: string; to: string; onClose: () => void; onFail: (failure: ReaderFailure) => void }) {
  const [result, setResult] = useState<Opened | ReaderFailure | null>(null);

  useEffect(() => {
    let dead = false;
    let live: Opened | null = null;
    openWorkbook(slot, to).then((r) => {
      if ("doc" in r) {
        if (dead) {
          void r.task.destroy();
          return;
        }
        live = r;
      }
      if (!dead) setResult(r);
    });
    return () => {
      dead = true;
      void live?.task.destroy();
    };
  }, [slot, to]);

  if (result && "doc" in result) return <Reader slot={slot} opened={result} onClose={onClose} />;

  return (
    <div role="dialog" aria-modal="true" aria-label="Workbook reader" className="fixed inset-0 z-50 grid place-items-center bg-zinc-200 p-6 text-center text-zinc-900">
      {result ? (
        <div className="max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <p className="text-[15px] font-semibold">The workbook did not open</p>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">{result.text}</p>
          <button type="button" onClick={() => onFail(result)} className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500">
            {result.forget ? "Choose the file again" : "Close"}
          </button>
        </div>
      ) : (
        <div>
          <div className="mx-auto size-8 animate-spin rounded-full border-[3px] border-zinc-300 border-t-indigo-600" aria-hidden />
          <p className="mt-3 text-sm font-medium text-zinc-600" role="status">
            Opening the workbook…
          </p>
          <button type="button" onClick={onClose} className="mt-4 rounded-lg px-3 py-1.5 text-[13px] font-semibold text-zinc-600 hover:bg-zinc-300/60">
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
