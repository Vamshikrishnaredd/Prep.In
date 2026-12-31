import Link from "next/link";
import { LEVELS, READER_SLUG, chapterLabel, orderedTopics, type Level } from "@/content/tracks";
import { TrackIcon } from "@/components/track-icon";
import { hrefOf, type Edition } from "./edition";
import { LangSwitch } from "./lang-switch";

const LEVEL_INFO: Record<Level, { label: string; blurb: string; dot: string }> = {
  Basics: { label: "Basics", blurb: "Start here. The core picture every question builds on.", dot: "bg-emerald-500" },
  Core: { label: "Core", blurb: "What most questions are about.", dot: "bg-sky-500" },
  Advanced: { label: "Advanced", blurb: "Senior-level depth, the hardest exam questions and the follow-ups.", dot: "bg-violet-500" },
};

/** The page of a track: what it is, where to start, and its lessons, in the language of the edition. */
export function TrackPage({ edition }: { edition: Edition }) {
  const { track, base, has, t } = edition;
  const ordered = orderedTopics(track);
  const live = ordered.filter((x) => has(x.slug));
  const first = live[0];
  const reader = live.find((x) => x.slug === READER_SLUG);
  const tool = track.tool && { label: track.tool.label, href: hrefOf(edition, track.tool.slug) };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="relative pb-8 pt-6 sm:pb-10 sm:pt-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-10 left-0 h-56 w-[36rem] max-w-full rounded-full opacity-[0.13] blur-3xl"
          style={{ background: track.color }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <nav className="text-sm text-zinc-500">
            <Link href="/" className="hover:text-zinc-900">
              {t("Home")}
            </Link>
            <span className="mx-2 text-zinc-300">/</span>
            <span className="text-zinc-700">{t(track.group)}</span>
          </nav>
          <LangSwitch edition={edition} />
        </div>
        {/* Phones: icon beside the title only, so the description gets the full width. */}
        <div className="relative mt-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 sm:items-start">
          <div className="sm:row-span-2">
            <TrackIcon slug={track.slug} color={track.color} size={56} />
          </div>
          <h1 className="text-[1.7rem] font-semibold tracking-tight max-sm:leading-tight text-zinc-900 sm:text-4xl">{track.title}</h1>
          <p className="mt-3 max-w-2xl text-[1.05rem] leading-relaxed text-zinc-600 max-sm:col-span-2 sm:mt-2 sm:text-lg">{track.blurb}</p>
        </div>
        <div className="relative mt-6 flex flex-wrap items-center gap-3">
          {first && (
            <Link href={`${base}/${first.slug}`} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 max-sm:w-full max-sm:py-3 max-sm:text-center">
              {t("Start with “{title}” →", { title: first.title })}
            </Link>
          )}
          {reader && (
            <Link
              href={`${base}/${reader.slug}`}
              className="rounded-lg border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 shadow-xs hover:bg-zinc-50 max-sm:w-full max-sm:py-3 max-sm:text-center"
            >
              {reader.title}
            </Link>
          )}
          {tool?.href && (
            <Link
              href={tool.href}
              className="rounded-lg border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 shadow-xs hover:bg-zinc-50 max-sm:w-full max-sm:py-3 max-sm:text-center"
            >
              {tool.label} →
            </Link>
          )}
          <span className="text-sm text-zinc-500">
            {t("{n} lessons · basics to advanced · every lesson is interactive", { n: track.topics.length })}
          </span>
        </div>
      </section>

      <div className="space-y-10 sm:space-y-12">
        {LEVELS.map((level) => {
          const items = track.topics.filter((x) => x.level === level);
          if (!items.length) return null;
          const info = LEVEL_INFO[level];
          return (
            <section key={level}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className={`size-2.5 shrink-0 rounded-full ${info.dot}`} />
                <h2 className="text-lg font-semibold tracking-tight text-zinc-900">{t(info.label)}</h2>
                <span className="text-sm text-zinc-500 max-sm:basis-full">{t(info.blurb)}</span>
              </div>
              <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                {items.map((topic) => {
                  const n = ordered.indexOf(topic) + 1;
                  const href = hrefOf(edition, topic.slug);
                  const on = href !== null;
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
                          {!on && <span className="text-xs font-medium text-zinc-400">{t("Coming soon")}</span>}
                          {on && !has(topic.slug) && <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-600">{t("In English")}</span>}
                        </span>
                        <span className="mt-1 block text-sm leading-relaxed text-zinc-600">{topic.blurb}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={topic.slug}>
                      {href ? (
                        <Link
                          href={href}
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
