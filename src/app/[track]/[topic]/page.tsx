import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { english } from "@/components/pages/edition";
import { LessonPage } from "@/components/pages/lesson-page";
import { getTopic, getTrack } from "@/content/tracks";
import { allLiveParams, getLessonLoader } from "@/lessons/registry";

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

export default async function Page({ params }: PageProps<"/[track]/[topic]">) {
  const { track: trackSlug, topic: topicSlug } = await params;
  const track = getTrack(trackSlug);
  const topic = getTopic(trackSlug, topicSlug);
  const load = getLessonLoader(trackSlug, topicSlug);
  if (!track || !topic || !load) notFound();
  const { default: Lesson } = await load();

  return (
    <LessonPage edition={english(track)} topic={topic}>
      <Lesson />
    </LessonPage>
  );
}
