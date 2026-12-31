// A track in one language: its titles, where its pages live, and the words of the page around a lesson.
// Every track is in English. The Vastu track is in Telugu as well.

import type { Track } from "@/content/tracks";
import { PAGE_TE, vastuTe } from "@/content/vastu-te";
import { isLive } from "@/lessons/registry";
import { teluguLessons } from "@/lessons/vastu/te";
import { fill, type Lang, type Values } from "@/lib/i18n";

export type Edition = {
  lang: Lang;
  track: Track;
  /** Address of the track page: "/vastu" or "/te/vastu". */
  base: string;
  /** Is this topic's lesson there in this language? */
  has: (topic: string) => boolean;
  /** Words of the page around a lesson. The key is the English text. */
  t: (text: string, values?: Values) => string;
};

export const english = (track: Track): Edition => ({
  lang: "en",
  track,
  base: `/${track.slug}`,
  has: (topic) => isLive(track.slug, topic),
  t: fill,
});

export const telugu: Edition = {
  lang: "te",
  track: vastuTe,
  base: "/te/vastu",
  has: (topic) => Object.hasOwn(teluguLessons, topic),
  t: (text, values) => fill(PAGE_TE[text] ?? text, values),
};

/** Address of a topic's lesson: the English one when this language has none, null when there is no lesson at all. */
export function hrefOf(edition: Edition, topic: string): string | null {
  const { track, base, has } = edition;
  if (has(topic)) return `${base}/${topic}`;
  return isLive(track.slug, topic) ? `/${track.slug}/${topic}` : null;
}

/** The languages a track page, or one of its lessons, can be read in. */
export function languagesOf({ track }: Edition, topic?: string): { lang: Lang; href: string }[] {
  const tail = topic ? `/${topic}` : "";
  const list: { lang: Lang; href: string }[] = [{ lang: "en", href: `/${track.slug}${tail}` }];
  if (track.slug === telugu.track.slug && (!topic || telugu.has(topic))) list.push({ lang: "te", href: `${telugu.base}${tail}` });
  return list;
}
