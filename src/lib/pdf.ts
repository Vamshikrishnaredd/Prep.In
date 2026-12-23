// Loads pdf.js (Mozilla's PDF renderer, Apache-2.0) only when a page needs it: it is a few hundred kB.
// The "legacy" build is used because it still runs on the older phone browsers this site is read on.

type PdfJs = typeof import("pdfjs-dist");

let lib: Promise<PdfJs> | null = null;

export function loadPdfJs(): Promise<PdfJs> {
  lib ??= import("pdfjs-dist/legacy/build/pdf.mjs")
    .then((m) => {
      // The bundler copies the worker script into the build and gives back its address, so it always matches the library.
      m.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      return m;
    })
    .catch((e: unknown) => {
      lib = null;
      throw e;
    });
  return lib;
}
