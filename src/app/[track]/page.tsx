import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { english } from "@/components/pages/edition";
import { TrackPage } from "@/components/pages/track-page";
import { getTrack, tracks } from "@/content/tracks";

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

export default async function Page({ params }: PageProps<"/[track]">) {
  const { track: slug } = await params;
  const track = getTrack(slug);
  if (!track) notFound();
  return <TrackPage edition={english(track)} />;
}
