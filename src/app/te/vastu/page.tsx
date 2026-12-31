import type { Metadata } from "next";
import { telugu } from "@/components/pages/edition";
import { TrackPage } from "@/components/pages/track-page";

export const metadata: Metadata = { title: telugu.track.title, description: telugu.track.blurb };

export default function Page() {
  return <TrackPage edition={telugu} />;
}
