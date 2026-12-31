import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { telugu } from "@/components/pages/edition";
import { LessonPage } from "@/components/pages/lesson-page";
import { TeluguVastu } from "@/components/vastu/te-provider";
import { teluguLessons } from "@/lessons/vastu/te";

// The same as the English lesson pages: prerendered, and all of it depends on the URL.
export const instant = false;

export function generateStaticParams() {
  return Object.keys(teluguLessons).map((topic) => ({ topic }));
}

const topicOf = (slug: string) => (telugu.has(slug) ? telugu.track.topics.find((t) => t.slug === slug) : undefined);

export async function generateMetadata({ params }: PageProps<"/te/vastu/[topic]">): Promise<Metadata> {
  const topic = topicOf((await params).topic);
  return topic ? { title: `${topic.title} · ${telugu.track.short}`, description: topic.blurb } : {};
}

export default async function Page({ params }: PageProps<"/te/vastu/[topic]">) {
  const topic = topicOf((await params).topic);
  if (!topic) notFound();
  const { lesson, words } = await teluguLessons[topic.slug]();
  const Lesson = lesson.default;

  return (
    <TeluguVastu words={words}>
      <LessonPage edition={telugu} topic={topic}>
        <Lesson />
      </LessonPage>
    </TeluguVastu>
  );
}
