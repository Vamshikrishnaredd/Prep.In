"use client";

// "Your copy of the workbook": add the PDF once, then open it in the full-screen reader at a chapter or where you stopped.
// The file stays in this browser. The site does not hold or receive a copy.

import { useEffect, useRef, useState, useSyncExternalStore, type DragEvent, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Figure } from "@/components/viz/figure";
import { dropWorkbook, readShelf, removeFile, saveFile, serverShelf, setWorkbook, subscribeShelf, UNKNOWN_SHELF } from "@/lib/workbook-store";
import { parseTarget, WorkbookView, type ReaderFailure } from "./workbook-view";

// The reader is open while the address ends in #open, #chapter-N or #page-N, so the Back button closes it and links can point into it.
const hashSubs = new Set<() => void>();
/** True when this page added the history entry the reader is open on, so closing can simply go back. */
let pushed = false;

function onHash() {
  if (!parseTarget(window.location.hash)) pushed = false;
  hashSubs.forEach((f) => f());
}
function subscribeHash(cb: () => void): () => void {
  if (!hashSubs.size) {
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
  }
  hashSubs.add(cb);
  return () => {
    hashSubs.delete(cb);
    if (!hashSubs.size) {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
    }
  };
}
const readHash = () => window.location.hash;
const serverHash = () => "";

function openReader(to: string) {
  if (window.location.hash === `#${to}`) return;
  pushed = true;
  window.history.pushState(null, "", `#${to}`);
  onHash();
}
function closeReader() {
  if (pushed) {
    pushed = false;
    window.history.back();
    return;
  }
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  onHash();
}
/** Lets a plain link open the reader without leaving a second history entry behind. New-tab clicks are left alone. */
function follow(e: MouseEvent, to: string) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  openReader(to);
}

/** A link that opens the reader, e.g. to="chapter-8". Works from anywhere on the page that holds the shelf. */
export function WorkbookLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <a href={`#${to}`} className={className} onClick={(e) => follow(e, to)}>
      {children}
    </a>
  );
}

const MAX_BYTES = 80 * 1024 * 1024;
const megabytes = (bytes: number) => `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`;

/** Checks the file and saves it on this device. Resolves to what went wrong, or null. */
async function addWorkbook(slot: string, file: File): Promise<string | null> {
  if (file.size > MAX_BYTES) return `That file is ${megabytes(file.size)}. A workbook is a few MB, so this is probably a different file.`;
  let data: ArrayBuffer;
  try {
    data = await file.arrayBuffer();
  } catch {
    return "The browser could not read that file. Try choosing it again.";
  }
  // Told by its contents, not its name: a workbook saved from a chat app often has no ".pdf" at the end.
  const head = new TextDecoder("latin1").decode(new Uint8Array(data, 0, Math.min(1024, data.byteLength)));
  if (!head.includes("%PDF-")) return "That file is not a PDF. Choose the workbook PDF.";
  const old = readShelf()[slot];
  if (old) await removeFile(slot, old.fingerprint);
  const kept = await saveFile(slot, { name: file.name, size: file.size, data });
  setWorkbook(slot, { name: file.name, size: file.size, kept });
  // Asks the browser not to clear the saved copy when the device runs short of space. It may say no; the reader copes either way.
  if (kept) void navigator.storage?.persist?.().catch(() => {});
  return null;
}

const PRIMARY =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white no-underline shadow-sm transition-colors hover:bg-indigo-500 focus-within:ring-2 focus-within:ring-indigo-300 max-sm:w-full max-sm:py-2.5";
const QUIET =
  "inline-flex cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[13px] font-semibold text-zinc-800 shadow-xs transition-colors hover:bg-zinc-50 focus-within:ring-2 focus-within:ring-indigo-300 pointer-coarse:min-h-10";

export type LatestEdition = { version: string; from: string; checked: string };

export function WorkbookShelf({
  slot,
  book,
  sourceHref,
  latest,
}: {
  /** Where the file is kept on this device, e.g. the track's slug. */
  slot: string;
  /** What the book is called in sentences, e.g. "the NISM workbook". */
  book: string;
  /** The publisher's own page for getting the workbook. */
  sourceHref: string;
  /** The newest edition seen on the publisher's site, and when that was checked. */
  latest?: LatestEdition;
}) {
  const shelf = useSyncExternalStore(subscribeShelf, readShelf, serverShelf);
  const hash = useSyncExternalStore(subscribeHash, readHash, serverHash);
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);

  const known = shelf !== UNKNOWN_SHELF;
  const info = known ? shelf[slot] : undefined;
  const target = parseTarget(hash);

  // A link into the reader that arrives before a copy has been added: bring the "add your copy" box into view.
  const zone = useRef<HTMLDivElement>(null);
  const waiting = known && !info && target !== null;
  useEffect(() => {
    if (waiting) zone.current?.scrollIntoView({ block: "start" });
  }, [waiting]);

  const take = (file: File | undefined) => {
    if (!file || busy) return;
    setBusy(true);
    setNote(null);
    addWorkbook(slot, file).then((problem) => {
      setBusy(false);
      if (problem) setNote({ bad: true, text: problem });
      else if (!parseTarget(window.location.hash)) openReader("open");
    });
  };
  const remove = () => {
    const fingerprint = info?.fingerprint;
    dropWorkbook(slot);
    void removeFile(slot, fingerprint);
    setNote({ bad: false, text: "Removed from this device." });
  };
  const fail = (failure: ReaderFailure) => {
    if (failure.forget) {
      const fingerprint = readShelf()[slot]?.fingerprint;
      dropWorkbook(slot);
      void removeFile(slot, fingerprint);
    }
    setNote({ bad: true, text: failure.text });
    closeReader();
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files[0]);
  };

  const picker = (label: string, className: string) => (
    <label className={`${className} ${busy ? "pointer-events-none opacity-60" : ""}`}>
      {busy ? "Adding…" : label}
      <input
        type="file"
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );

  const wanted = target?.kind === "chapter" ? `chapter ${target.n}` : target?.kind === "page" ? `page ${target.page}` : null;
  const outdated = info?.version && latest && info.version.toLowerCase() !== latest.version.toLowerCase();

  return (
    <>
      <div ref={zone} className="scroll-mt-20" aria-hidden />
      <Figure title="Your copy of the workbook" tag="On this device">
        {!known ? (
          <p className="py-6 text-center text-sm text-zinc-500">Looking for your copy on this device…</p>
        ) : !info ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={drop}
            className={`rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors sm:py-9 ${over ? "border-indigo-400 bg-indigo-50" : "border-zinc-300 bg-zinc-50/70"}`}
          >
            <p className="text-[15px] font-semibold text-zinc-900">Add your copy of {book}</p>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-zinc-600">
              Choose the PDF from this phone or computer. It opens here, is saved on this device only, and is not uploaded.
              {wanted && <> It will open at {wanted}.</>}
            </p>
            <div className="mt-4">{picker("Choose the PDF", PRIMARY)}</div>
            <p className="mt-3 text-xs leading-relaxed text-zinc-500">
              On a computer you can also drop the file here. The file&apos;s name does not matter.{" "}
              <a href={sourceHref} target="_blank" rel="noreferrer" className="font-medium text-indigo-700 underline underline-offset-2">
                Get the workbook from NISM
              </a>
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-zinc-900 [overflow-wrap:anywhere]">{info.name}</p>
                <p className="mt-0.5 text-[13px] text-zinc-500">
                  {megabytes(info.size)}
                  {info.pages ? ` · ${info.pages} pages` : ""}
                  {info.version ? ` · version ${info.version}` : ""}
                </p>
              </div>
              <a href="#open" onClick={(e) => follow(e, "open")} className={PRIMARY}>
                {info.page && info.page > 1 ? `Continue reading · page ${info.page}` : "Start reading"}
              </a>
            </div>

            {outdated && latest && (
              <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-[13.5px] leading-relaxed text-amber-900 ring-1 ring-amber-200">
                <b>This copy may be an older edition.</b> It says version {info.version}. On {latest.checked}, NISM&apos;s site showed version {latest.version}, for
                exams on or after {latest.from}.{" "}
                <a href={sourceHref} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">
                  Get the current one from NISM
                </a>
              </p>
            )}
            {!info.kept && (
              <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-[13.5px] leading-relaxed text-amber-900 ring-1 ring-amber-200">
                This browser did not let the site save the file, so it will stay only until you close this tab. A private window does this.
              </p>
            )}

            {info.chapters && info.chapters.length > 0 ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Open at a chapter</p>
                <ol className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {info.chapters.map((c) => (
                    <li key={c.n}>
                      <a
                        href={`#chapter-${c.n}`}
                        onClick={(e) => follow(e, `chapter-${c.n}`)}
                        className="flex h-full items-baseline gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-[13.5px] leading-snug text-zinc-800 no-underline transition-colors hover:border-indigo-300 hover:bg-indigo-50"
                      >
                        <span className="w-5 shrink-0 font-mono text-xs font-semibold text-indigo-700">{c.n}</span>
                        <span className="min-w-0 flex-1">{c.title}</span>
                        <span className="shrink-0 text-xs tabular-nums text-zinc-400">p. {c.page}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <p className="text-[13.5px] text-zinc-500">Open it once and the list of chapters appears here.</p>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
              {picker("Use another file", QUIET)}
              <button type="button" onClick={remove} className={QUIET}>
                Remove from this device
              </button>
            </div>
          </div>
        )}
        {note && (
          <p role="status" className={`mt-3 rounded-lg px-3 py-2 text-[13.5px] ring-1 ${note.bad ? "bg-rose-50 text-rose-800 ring-rose-200" : "bg-emerald-50 text-emerald-800 ring-emerald-200"}`}>
            {note.text}
          </p>
        )}
      </Figure>
      {target && info && createPortal(<WorkbookView key={hash} slot={slot} to={hash} onClose={closeReader} onFail={fail} />, document.body)}
    </>
  );
}
