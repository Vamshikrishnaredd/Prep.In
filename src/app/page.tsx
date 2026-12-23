import Link from "next/link";
import { GROUPS, LEVELS, totalTopics, tracks } from "@/content/tracks";
import { liveCount, liveTopics } from "@/lessons/registry";
import { TrackIcon } from "@/components/track-icon";
import { GaltonBoard } from "@/components/home/galton-board";

const HOW = [
  { n: "1", title: "See it", body: "Every concept starts as a picture: a moving diagram, not a wall of definitions." },
  { n: "2", title: "Play with it", body: "Drag points, slide parameters, step through algorithms and run simulations." },
  { n: "3", title: "Check yourself", body: "Predict before you reveal. Quick checks catch the misconceptions interviewers probe." },
  { n: "4", title: "Answer like a pro", body: "Each lesson ends with real interview questions and model answers to say out loud." },
];

export default function Home() {
  const live = liveCount();

  return (
    <div>
      <section className="relative overflow-hidden border-b border-zinc-200/70 bg-gradient-to-b from-indigo-50/60 via-white to-transparent">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[32rem] rounded-full bg-indigo-200/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pb-12 pt-9 sm:gap-10 sm:px-6 sm:pb-16 sm:pt-20 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-700 shadow-xs ring-1 ring-indigo-100">
              <span className="size-1.5 rounded-full bg-indigo-500" />
              Visual interview prep for data science
            </p>
            <h1 className="mt-4 text-[2.5rem] font-semibold leading-[1.1] tracking-tight text-zinc-900 sm:mt-5 sm:text-[3.4rem] sm:leading-[1.05]">
              Don&apos;t memorize it.
              <br />
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">Watch it work.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[1.05rem] leading-relaxed text-zinc-600 sm:mt-5 sm:text-lg">
              Python, SQL, DSA, statistics, probability, linear algebra, calculus, machine learning, deep learning, system design,
              puzzles, and aptitude and reasoning for government exams. Every idea is a visual you can drag, step through and simulate, from the basics to the follow-up questions.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 max-sm:grid max-sm:grid-cols-1 max-sm:text-center sm:mt-8">
              <Link href="#path" className="rounded-lg bg-indigo-600 px-5 py-3 text-sm sm:py-2.5 font-semibold text-white shadow-sm hover:bg-indigo-500">
                Explore the learning path →
              </Link>
              <Link
                href="/machine-learning/linear-regression"
                className="rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm sm:py-2.5 font-semibold text-zinc-800 shadow-xs hover:bg-zinc-50"
              >
                Try a lesson
              </Link>
            </div>
            <dl className="mt-8 grid sm:mt-10 max-w-md grid-cols-3 gap-4">
              {[
                [String(tracks.length), "tracks"],
                [String(live || totalTopics), "visual lessons"],
                ["3", "levels each"],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-2xl font-semibold tracking-tight text-zinc-900">{v}</dd>
                  <dd className="text-xs text-zinc-500">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="min-w-0 rounded-3xl border border-zinc-200 bg-white/90 p-4 shadow-xl shadow-indigo-100/60 backdrop-blur sm:p-5">
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-semibold text-zinc-900">The central limit theorem, live</span>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-100">Live</span>
            </div>
            <GaltonBoard />
            <p className="px-1 text-[13px] leading-relaxed text-zinc-500">
              Each ball flips a fair coin at every peg. Thousands of random left/right choices pile up into a bell curve.{" "}
              <Link href="/probability/lln-clt" className="font-medium text-indigo-600 hover:text-indigo-500">
                Learn why →
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">How every lesson works</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HOW.map((h) => (
            <div key={h.n} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:block sm:p-5">
              <span className="row-span-2 flex size-8 items-center justify-center rounded-lg bg-indigo-600 font-mono text-sm font-bold text-white">{h.n}</span>
              <div className="font-semibold text-zinc-900 sm:mt-3">{h.title}</div>
              <p className="mt-1 text-sm leading-relaxed text-zinc-600">{h.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="path" className="mx-auto max-w-6xl scroll-mt-10 px-4 pt-14 sm:scroll-mt-20 sm:px-6 sm:pt-20">
        <p className="text-sm font-semibold text-indigo-600">Learning path</p>
        <h2 className="mt-1 text-[1.7rem] font-semibold tracking-tight text-zinc-900 max-sm:leading-tight sm:text-3xl">Everything a data science interview covers</h2>
        <p className="mt-2 max-w-2xl text-zinc-600">
          Go top to bottom for a full course, or jump straight to the track your next interview needs. Each track runs from basics to advanced.
        </p>

        <div className="mt-8 space-y-10 sm:mt-10 sm:space-y-12">
          {GROUPS.map((g, gi) => (
            <div key={g.name} className="grid gap-4 lg:grid-cols-[14rem_1fr]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex size-6 items-center justify-center rounded-full bg-zinc-900 font-mono text-xs font-bold text-white">{gi + 1}</span>
                  <h3 className="font-semibold text-zinc-900">{g.name}</h3>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">{g.blurb}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {tracks
                  .filter((t) => t.group === g.name)
                  .map((t) => {
                    const lv = liveTopics(t).length;
                    return (
                      <Link
                        key={t.slug}
                        href={`/${t.slug}`}
                        className="group flex flex-col rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs transition sm:p-5 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                      >
                        <div className="flex items-center gap-3">
                          <TrackIcon slug={t.slug} color={t.color} size={42} />
                          <div className="min-w-0">
                            <div className="font-semibold text-zinc-900 group-hover:text-indigo-700">{t.title}</div>
                            <div className="text-xs text-zinc-500">{t.topics.length} lessons</div>
                          </div>
                        </div>
                        <p className="mt-2.5 flex-1 text-sm sm:mt-3 leading-relaxed text-zinc-600">{t.blurb}</p>
                        <div className="mt-3 flex items-center gap-1.5 sm:mt-4">
                          {LEVELS.map((l) => {
                            const c = t.topics.filter((x) => x.level === l).length;
                            return c ? (
                              <span key={l} className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                                {c} {l.toLowerCase()}
                              </span>
                            ) : null;
                          })}
                          {lv < t.topics.length && <span className="ml-auto text-[11px] text-zinc-400">{lv} live</span>}
                        </div>
                      </Link>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
