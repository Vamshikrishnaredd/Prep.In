import type { Metadata } from "next";
import Link from "next/link";
import { getTrack } from "@/content/tracks";

export const metadata: Metadata = {
  title: "Python",
  description: "Visual, step-by-step explanations of the Python concepts interviewers ask about.",
};

export default function PythonTrack() {
  const track = getTrack("python")!;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="pb-10 pt-12 sm:pt-16">
        <p className="text-sm font-semibold text-indigo-600">Track</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">Python</h1>
        <p className="mt-3 max-w-2xl text-zinc-600">{track.blurb} Pick a topic and step through the code line by line.</p>
      </section>

      <ol className="grid gap-3 sm:grid-cols-2">
        {track.topics.map((topic, i) => {
          const inner = (
            <>
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-semibold ${
                  topic.live ? "bg-indigo-600 text-white" : "bg-zinc-100 text-zinc-400"
                }`}
              >
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  <span className={`font-semibold ${topic.live ? "text-zinc-900" : "text-zinc-500"}`}>{topic.title}</span>
                  {!topic.live && <span className="text-xs font-medium text-zinc-400">Coming soon</span>}
                </span>
                <span className="mt-1 block text-sm text-zinc-600">{topic.blurb}</span>
              </span>
            </>
          );
          return (
            <li key={topic.slug}>
              {topic.live ? (
                <Link
                  href={`/python/${topic.slug}`}
                  className="flex h-full gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow"
                >
                  {inner}
                </Link>
              ) : (
                <div className="flex h-full gap-4 rounded-xl border border-dashed border-zinc-200 p-4">{inner}</div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
