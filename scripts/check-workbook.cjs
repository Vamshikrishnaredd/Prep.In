/* eslint-disable @typescript-eslint/no-require-imports */
// Checks what the in-site workbook reader would find in a workbook PDF: chapters, text column, edition, search.
//   node scripts/check-workbook.cjs "C:/path/to/workbook.pdf"            summary
//   node scripts/check-workbook.cjs "C:/path/to/workbook.pdf" --find ebitda   also search for a term
// The PDF is read from where it is. Never copy a workbook into this repository: it is its publisher's book.

const fs = require("fs");
const path = require("path");
const Module = require("module");
const ts = require("typescript");

const ROOT = path.join(__dirname, "..");
Module._extensions[".ts"] = (module, file) => {
  const out = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    fileName: file,
  });
  module._compile(out.outputText, file);
};
const scan = require(path.join(ROOT, "src", "lib", "workbook-scan.ts"));

const file = process.argv[2];
const findAt = process.argv.indexOf("--find");
const term = findAt > 0 ? process.argv[findAt + 1] : null;
if (!file) {
  console.error('usage: node scripts/check-workbook.cjs "<file.pdf>" [--find <term>]');
  process.exit(2);
}

(async () => {
  const warn = console.warn;
  console.warn = () => {}; // pdf.js warns that Node has no canvas; only text is read here
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(file)), isEvalSupported: false }).promise;
  const first = (await doc.getPage(1)).getViewport({ scale: 1 });
  const found = [];
  const edges = [];
  const text = [];
  const t0 = Date.now();
  for (let no = 1; no <= doc.numPages; no++) {
    const page = await doc.getPage(no);
    const content = await page.getTextContent();
    const runs = [];
    for (const it of content.items) if ("str" in it) runs.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height });
    const lines = scan.linesOf(runs);
    text.push(lines.map((l) => l.text).join(" "));
    edges.push(scan.textEdges(runs));
    const head = scan.chapterHeading(lines);
    if (head) found.push({ ...head, page: no });
    page.cleanup();
  }
  console.warn = warn;
  const chapters = scan.pickChapters(found);
  const column = scan.textColumn(edges, first.width);
  console.log(`pages ${doc.numPages} | page ${Math.round(first.width)} x ${Math.round(first.height)} pt | outline ${(await doc.getOutline())?.length ?? 0} | read in ${Date.now() - t0} ms`);
  console.log(`edition: ${scan.workbookVersion(text.slice(0, 6).join(" ")) ?? "not found"}`);
  console.log(`text column: ${column ? column.map((v) => Math.round(v)).join(" to ") + " pt" : "not found"}`);
  console.log(`headings seen ${found.length}, chapters kept ${chapters.length}`);
  for (const c of chapters) console.log(`  ${String(c.n).padStart(2)}  p.${String(c.page).padStart(3)}  (${c.title.length} letters)`);
  const gaps = chapters.map((c, i) => c.n - (chapters[i - 1]?.n ?? 0)).filter((g) => g !== 1).length;
  console.log(gaps ? `WARN: ${gaps} gap(s) in the chapter numbers` : "chapter numbers run 1, 2, 3 … with no gap");
  if (term) {
    const res = scan.searchPages(text, text.map((t) => t.toLowerCase()), term, 8);
    console.log(`"${term}": ${res.total} match(es) on ${res.pages} page(s); first pages: ${res.hits.map((h) => `p.${h.page}×${h.count}`).join(", ")}`);
  }
  await doc.destroy();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
