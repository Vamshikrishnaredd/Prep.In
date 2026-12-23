import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LEVELS, chapterLabel, getTopic, getTrack, orderedTopics, workbookHref, type Level, type Track } from "@/content/tracks";
import { allLiveParams, getLessonLoader, isLive } from "@/lessons/registry";
import { TrackIcon } from "@/components/track-icon";

// Every page here is prerendered from generateStaticParams and all of its content depends on the
// URL params, so there is no shared App Shell to reuse across links.
export const instant = false;

export function generateStaticParams() {
  return allLiveParams();
}

export async function generateMetadata({ params }: PageProps<"/[track]/[topic]">): Promise<Metadata> {
  const { track, topic } = await params;
  const tr = getTrack(track);
  const tp = getTopic(track, topic);
  if (!tr || !tp) return {};
  return { title: `${tp.title} · ${tr.short}`, description: tp.blurb };
}

const LEVEL_CHIP: Record<Level, string> = {
  Basics: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Core: "bg-sky-50 text-sky-700 ring-sky-200",
  Advanced: "bg-violet-50 text-violet-700 ring-violet-200",
};

export default async function LessonPage({ params }: PageProps<"/[track]/[topic]">) {
  const { track: trackSlug, topic: topicSlug } = await params;
  const track = getTrack(trackSlug);
  const topic = getTopic(trackSlug, topicSlug);
  const load = getLessonLoader(trackSlug, topicSlug);
  if (!track || !topic || !load) notFound();
  const { default: Lesson } = await load();

  const ordered = orderedTopics(track);
  const idx = ordered.findIndex((t) => t.slug === topic.slug);
  const live = ordered.filter((t) => isLive(track.slug, t.slug));
  const liveIdx = live.findIndex((t) => t.slug === topic.slug);
  const prev = live[liveIdx - 1];
  const next = live[liveIdx + 1];
  const chapterHref = workbookHref(track, topic);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-10">
      <aside className="hidden lg:block">
        <div className="sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto py-8 pr-2">
          <TrackNav track={track} current={topic.slug} />
        </div>
      </aside>

      <article className="min-w-0 max-w-[52rem] pb-8">
        <nav className="flex flex-wrap items-center gap-x-2 pt-5 text-sm text-zinc-500 sm:pt-8">
          <Link href="/" className="hover:text-zinc-900">
            Home
          </Link>
          <span className="text-zinc-300">/</span>
          <Link href={`/${track.slug}`} className="hover:text-zinc-900">
            {track.short}
          </Link>
          <span className="text-zinc-300">/</span>
          <span className="truncate text-zinc-700">{topic.title}</span>
        </nav>

        <details className="group mt-4 rounded-xl border border-zinc-200 bg-white lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-zinc-700 [&::-webkit-details-marker]:hidden">
            <span>
              Lesson {idx + 1} of {track.topics.length} in {track.short}
            </span>
            <span className="flex shrink-0 items-center gap-1 text-zinc-500">
              All lessons
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="transition-transform group-open:rotate-180" aria-hidden>
                <path d="m6 9 6 6 6-6" />
              </svg>
            </span>
          </summary>
          <div className="border-t border-zinc-100 px-3 py-3">
            <TrackNav track={track} current={topic.slug} compact />
          </div>
        </details>

        <header className="pb-2 pt-5 sm:pt-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className={`rounded-full px-2.5 py-0.5 ring-1 ${LEVEL_CHIP[topic.level]}`}>{topic.level}</span>
            {topic.chapter &&
              (chapterHref ? (
                <Link
                  href={chapterHref}
                  title="Open this chapter in the workbook reader"
                  className="rounded-full bg-zinc-50 px-2.5 py-0.5 text-zinc-700 ring-1 ring-zinc-200 transition-colors hover:bg-indigo-50 hover:text-indigo-700 hover:ring-indigo-200"
                >
                  Workbook {chapterLabel(topic.chapter).toLowerCase()} →
                </Link>
              ) : (
                <span className="rounded-full bg-zinc-50 px-2.5 py-0.5 text-zinc-700 ring-1 ring-zinc-200">Workbook {chapterLabel(topic.chapter).toLowerCase()}</span>
              ))}
            {/* The lesson picker above already says this below the lg breakpoint. */}
            <span className="text-zinc-400 max-lg:hidden">
              {track.short} · Lesson {idx + 1} of {track.topics.length}
            </span>
          </div>
          <h1 className="mt-3 text-[1.75rem] font-semibold leading-tight tracking-tight text-zinc-900 sm:text-[2.6rem] sm:leading-[1.12]">{topic.title}</h1>
          <p className="mt-2.5 text-[1.05rem] leading-relaxed text-zinc-500 sm:mt-3 sm:text-lg">{topic.blurb}</p>
        </header>

        <div className="mt-6">
          <Lesson />
        </div>

        <nav className="mt-16 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link href={`/${track.slug}/${prev.slug}`} className="group rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition hover:border-indigo-300 hover:shadow">
              <div className="text-xs font-medium text-zinc-400">← Previous</div>
              <div className="mt-1 font-semibold text-zinc-900 group-hover:text-indigo-700">{prev.title}</div>
            </Link>
          ) : (
            <Link href={`/${track.slug}`} className="group rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition hover:border-indigo-300 hover:shadow">
              <div className="text-xs font-medium text-zinc-400">← Back to</div>
              <div className="mt-1 font-semibold text-zinc-900 group-hover:text-indigo-700">{track.title}</div>
            </Link>
          )}
          {next ? (
            <Link
              href={`/${track.slug}/${next.slug}`}
              className="group rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-right shadow-xs transition hover:border-indigo-400 hover:shadow"
            >
              <div className="text-xs font-medium text-indigo-500">Next lesson →</div>
              <div className="mt-1 font-semibold text-zinc-900 group-hover:text-indigo-700">{next.title}</div>
            </Link>
          ) : (
            <Link href="/#path" className="group rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-right shadow-xs transition hover:border-indigo-400 hover:shadow">
              <div className="text-xs font-medium text-indigo-500">Track complete →</div>
              <div className="mt-1 font-semibold text-zinc-900 group-hover:text-indigo-700">Pick your next track</div>
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}

function TrackNav({ track, current, compact = false }: { track: Track; current: string; compact?: boolean }) {
  const ordered = orderedTopics(track);
  return (
    <div>
      {!compact && (
        <Link href={`/${track.slug}`} className="mb-5 flex items-center gap-3">
          <TrackIcon slug={track.slug} color={track.color} size={34} />
          <span className="text-sm font-semibold leading-tight text-zinc-900">{track.title}</span>
        </Link>
      )}
      {LEVELS.map((level) => {
        const items = track.topics.filter((t) => t.level === level);
        if (!items.length) return null;
        return (
          <div key={level} className="mb-4">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{level}</div>
            <ul className="space-y-0.5">
              {items.map((t) => {
                const n = ordered.indexOf(t) + 1;
                const on = t.slug === current;
                const live = isLive(track.slug, t.slug);
                const cls = `flex items-start gap-2.5 rounded-lg px-2 leading-snug ${compact ? "py-2.5 text-[14.5px]" : "py-1.5 text-[13.5px]"} ${
                  on ? "bg-indigo-50 font-semibold text-indigo-900" : live ? "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900" : "text-zinc-400"
                }`;
                const num = (
                  <span className={`mt-px w-4 shrink-0 text-right font-mono text-[11px] ${on ? "text-indigo-500" : "text-zinc-400"}`}>{n}</span>
                );
                return (
                  <li key={t.slug}>
                    {live ? (
                      <Link href={`/${track.slug}/${t.slug}`} className={cls} aria-current={on ? "page" : undefined}>
                        {num}
                        <span className="min-w-0 flex-1">{t.title}</span>
                        {t.chapter && <span className="mt-px shrink-0 pl-1 font-mono text-[10.5px] font-normal text-zinc-400">{chapterLabel(t.chapter, true)}</span>}
                      </Link>
                    ) : (
                      <span className={cls}>
                        {num}
                        <span className="min-w-0 flex-1">{t.title}</span>
                        {t.chapter && <span className="mt-px shrink-0 pl-1 font-mono text-[10.5px] font-normal text-zinc-400">{chapterLabel(t.chapter, true)}</span>}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
