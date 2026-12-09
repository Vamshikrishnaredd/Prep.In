import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-zinc-900">
          <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
            P
          </span>
          Prep.In
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium">
          <Link href="/python" className="rounded-lg px-3 py-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900">
            Python
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-zinc-200/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-8 text-sm text-zinc-500 sm:flex-row sm:justify-between sm:px-6">
        <span>Prep.In: see interview concepts step by step.</span>
        <span>More tracks are on the way.</span>
      </div>
    </footer>
  );
}
