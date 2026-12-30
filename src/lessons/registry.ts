// All lesson registries, keyed by track slug.

import { orderedTopics, tracks, type Topic, type Track } from "@/content/tracks";
import type { LessonLoaders } from "./types";
import { lessons as python } from "./python";
import { lessons as dsa } from "./dsa";
import { lessons as sql } from "./sql";
import { lessons as linearAlgebra } from "./linear-algebra";
import { lessons as calculus } from "./calculus";
import { lessons as probability } from "./probability";
import { lessons as statistics } from "./statistics";
import { lessons as machineLearning } from "./machine-learning";
import { lessons as deepLearning } from "./deep-learning";
import { lessons as genAi } from "./gen-ai";
import { lessons as interpretability } from "./interpretability";
import { lessons as systemDesign } from "./system-design";
import { lessons as osNetworking } from "./os-networking";
import { lessons as puzzles } from "./puzzles";
import { lessons as quantitativeAptitude } from "./quantitative-aptitude";
import { lessons as reasoning } from "./reasoning";
import { lessons as nismResearchAnalyst } from "./nism-research-analyst";
import { lessons as vastu } from "./vastu";
import { lessons as houseConstruction } from "./house-construction";

const registry: Record<string, LessonLoaders> = {
  python,
  dsa,
  sql,
  "linear-algebra": linearAlgebra,
  calculus,
  probability,
  statistics,
  "machine-learning": machineLearning,
  "deep-learning": deepLearning,
  "gen-ai": genAi,
  interpretability,
  "system-design": systemDesign,
  "os-networking": osNetworking,
  puzzles,
  "quantitative-aptitude": quantitativeAptitude,
  reasoning,
  "nism-research-analyst": nismResearchAnalyst,
  vastu,
  "house-construction": houseConstruction,
};

export function getLessonLoader(track: string, topic: string) {
  return registry[track]?.[topic];
}

export function isLive(track: string, topic: string): boolean {
  return Boolean(registry[track]?.[topic]);
}

export function liveTopics(track: Track): Topic[] {
  return orderedTopics(track).filter((t) => isLive(track.slug, t.slug));
}

export function allLiveParams(): { track: string; topic: string }[] {
  return tracks.flatMap((t) => liveTopics(t).map((topic) => ({ track: t.slug, topic: topic.slug })));
}

export const liveCount = () => tracks.reduce((n, t) => n + liveTopics(t).length, 0);
