import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LEVELS, chapterLabel, getTrack, orderedTopics, tracks, type Level } from "@/content/tracks";
import { isLive, liveTopics } from "@/lessons/registry";
import { TrackIcon } from "@/components/track-icon";

// Every page here is prerendered from generateStaticParams and all of its content depends on the
// URL params, so there is no shared App Shell to reuse across links.
export const instant = false;

export function generateStaticParams() {
  return tracks.map((t) => ({ track: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[track]">): Promise<Metadata> {
  const { track } = await params;
  const t = getTrack(track);
  return t ? { title: t.title, description: t.blurb } : {};
}

const LEVEL_INFO: Record<Level, { label: string; blurb: string; dot: string }> = {
  Basics: { label: "Basics", blurb: "Start here. The core picture every question builds on.", dot: "bg-emerald-500" },
  Core: { label: "Core", blurb: "What most questions are about.", dot: "bg-sky-500" },
  Advanced: { label: "Advanced", blurb: "Senior-level depth, the hardest exam questions and the follow-ups.", dot: "bg-violet-500" },
};

export default async function TrackPage({ params }: PageProps<"/[track]">) {
  const { track: slug } = await params;
  const track = getTrack(slug);
  if (!track) notFound();
  const live = liveTopics(track);
  const first = live[0];
  const ordered = orderedTopics(track);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="relative pb-10 pt-12 sm:pt-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-10 left-0 h-56 w-[36rem] max-w-full rounded-full opacity-[0.13] blur-3xl"
          style={{ background: track.color }}
        />
        <nav className="relative text-sm text-zinc-500">
          <Link href="/" className="hover:text-zinc-900">
            Home
          </Link>
          <span className="mx-2 text-zinc-300">/</span>
          <span className="text-zinc-700">{track.group}</span>
        </nav>
        <div className="relative mt-5 flex items-start gap-4">
          <TrackIcon slug={track.slug} color={track.color} size={56} />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">{track.title}</h1>
            <p className="mt-2 max-w-2xl text-lg leading-relaxed text-zinc-600">{track.blurb}</p>
          </div>
        </div>
        <div className="relative mt-6 flex flex-wrap items-center gap-3">
          {first && (
            <Link href={`/${track.slug}/${first.slug}`} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500">
              Start with “{first.title}” →
            </Link>
          )}
          <span className="text-sm text-zinc-500">
            {track.topics.length} lessons · basics to advanced · every lesson is interactive
          </span>
        </div>
      </section>

      <div className="space-y-12">
        {LEVELS.map((level) => {
          const items = track.topics.filter((t) => t.level === level);
          if (!items.length) return null;
          const info = LEVEL_INFO[level];
          return (
            <section key={level}>
              <div className="flex items-baseline gap-3">
                <span className={`size-2.5 rounded-full ${info.dot}`} />
                <h2 className="text-lg font-semibold tracking-tight text-zinc-900">{info.label}</h2>
                <span className="text-sm text-zinc-500">{info.blurb}</span>
              </div>
              <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                {items.map((topic) => {
                  const n = ordered.indexOf(topic) + 1;
                  const on = isLive(track.slug, topic.slug);
                  const inner = (
                    <>
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-semibold ${
                          on ? "text-white" : "bg-zinc-100 text-zinc-400"
                        }`}
                        style={on ? { background: track.color } : undefined}
                      >
                        {n}
                      </span>
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className={`font-semibold ${on ? "text-zinc-900 group-hover:text-indigo-700" : "text-zinc-500"}`}>{topic.title}</span>
                          {topic.chapter && (
                            <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-600">{chapterLabel(topic.chapter)}</span>
                          )}
                          {!on && <span className="text-xs font-medium text-zinc-400">Coming soon</span>}
                        </span>
                        <span className="mt-1 block text-sm leading-relaxed text-zinc-600">{topic.blurb}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={topic.slug}>
                      {on ? (
                        <Link
                          href={`/${track.slug}/${topic.slug}`}
                          className="group flex h-full gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                        >
                          {inner}
                        </Link>
                      ) : (
                        <div className="flex h-full gap-4 rounded-2xl border border-dashed border-zinc-200 p-4">{inner}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
