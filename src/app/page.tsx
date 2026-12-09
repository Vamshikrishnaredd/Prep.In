import Link from "next/link";
import { tracks } from "@/content/tracks";

export default function Home() {
  const python = tracks.find((t) => t.slug === "python")!;
  const firstTopic = python.topics.find((t) => t.live)!;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="pb-14 pt-16 sm:pt-24">
        <p className="text-sm font-semibold text-indigo-600">Visual interview prep</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl">
          See how it works, then explain it in the interview.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-600">
          Prep.In runs through the concepts interviewers ask about one step at a time, so you can watch
          what actually happens instead of memorizing definitions. We&apos;re starting with Python.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={`/python/${firstTopic.slug}`}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
          >
            Try the first visual →
          </Link>
          <Link
            href="/python"
            className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            Browse Python topics
          </Link>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">Tracks</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tracks.map((track) => {
            const liveCount = track.topics.filter((t) => t.live).length;
            const body = (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-zinc-900">{track.title}</h3>
                  {track.live ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                      {liveCount} live
                    </span>
                  ) : (
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">
                      Coming soon
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">{track.blurb}</p>
              </>
            );
            return track.live ? (
              <Link
                key={track.slug}
                href={`/${track.slug}`}
                className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow"
              >
                {body}
              </Link>
            ) : (
              <div key={track.slug} className="rounded-xl border border-dashed border-zinc-200 p-5">
                {body}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
