import Link from "next/link";
import { GROUPS, tracks } from "@/content/tracks";
import { TrackIcon } from "@/components/track-icon";
import { CloseOnClick } from "@/components/close-on-click";
import { ReviewLink } from "@/components/review/review-link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-zinc-900">
          <span className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-sm font-bold text-white shadow-sm">
            P
          </span>
          Prep.In
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium">
          <details className="group relative">
            <summary className="flex cursor-pointer list-none items-center gap-1 rounded-lg px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 [&::-webkit-details-marker]:hidden">
              Tracks
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="transition-transform group-open:rotate-180" aria-hidden>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </summary>
            <CloseOnClick className="absolute right-0 top-11 w-[min(94vw,46rem)] rounded-2xl border border-zinc-200 bg-white p-3 shadow-xl sm:p-4">
              <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                {GROUPS.map((g) => (
                  <div key={g.name}>
                    <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{g.name}</div>
                    {tracks
                      .filter((t) => t.group === g.name)
                      .map((t) => (
                        <Link key={t.slug} href={`/${t.slug}`} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-zinc-50">
                          <TrackIcon slug={t.slug} color={t.color} size={30} />
                          <span className="min-w-0">
                            <span className="block font-semibold text-zinc-900">{t.title}</span>
                            <span className="block text-xs text-zinc-500">{t.topics.length} lessons</span>
                          </span>
                        </Link>
                      ))}
                  </div>
                ))}
              </div>
            </CloseOnClick>
          </details>
          <ReviewLink />
          <Link href="/#path" className="hidden rounded-lg px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 sm:block">
            Learning path
          </Link>
          <Link href="/machine-learning" className="hidden rounded-lg px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 md:block">
            ML
          </Link>
          <Link href="/statistics" className="hidden rounded-lg px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 md:block">
            Stats
          </Link>
          <Link href="/dsa" className="hidden rounded-lg px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 md:block">
            DSA
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-zinc-200/70 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-[1fr_2fr]">
        <div>
          <div className="font-semibold text-zinc-900">Prep.In</div>
          <p className="mt-2 max-w-xs text-zinc-500">Visual interview prep for data science, ML and software roles. See it, play with it, then explain it.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
          {tracks.map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="text-zinc-600 hover:text-zinc-900">
              {t.title}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
