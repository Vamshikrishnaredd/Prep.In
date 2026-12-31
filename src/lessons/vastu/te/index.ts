// The Vastu lessons in Telugu: one lesson file and one file with the words of its figures for each topic.
// The figures themselves are shared with the English lessons (../widgets).

import type { Words } from "@/lib/i18n";
import type { LessonModule } from "../../types";

export const teluguLessons: Record<string, () => Promise<{ lesson: LessonModule; words: Words }>> = {
  "directions-and-elements": async () => ({
    lesson: await import("./directions-and-elements"),
    words: (await import("./directions-and-elements.words")).words,
  }),
  "vastu-purusha-mandala": async () => ({
    lesson: await import("./vastu-purusha-mandala"),
    words: (await import("./vastu-purusha-mandala.words")).words,
  }),
  "choosing-a-plot": async () => ({
    lesson: await import("./choosing-a-plot"),
    words: (await import("./choosing-a-plot.words")).words,
  }),
  "site-layout": async () => ({
    lesson: await import("./site-layout"),
    words: (await import("./site-layout.words")).words,
  }),
  "water-and-drainage": async () => ({
    lesson: await import("./water-and-drainage"),
    words: (await import("./water-and-drainage.words")).words,
  }),
  "main-door-and-gate": async () => ({
    lesson: await import("./main-door-and-gate"),
    words: (await import("./main-door-and-gate.words")).words,
  }),
  "room-placement": async () => ({
    lesson: await import("./room-placement"),
    words: (await import("./room-placement.words")).words,
  }),
  "staircases-and-floors": async () => ({
    lesson: await import("./staircases-and-floors"),
    words: (await import("./staircases-and-floors.words")).words,
  }),
  interiors: async () => ({
    lesson: await import("./interiors"),
    words: (await import("./interiors.words")).words,
  }),
  "defects-and-remedies": async () => ({
    lesson: await import("./defects-and-remedies"),
    words: (await import("./defects-and-remedies.words")).words,
  }),
  "ayadi-calculation": async () => ({
    lesson: await import("./ayadi-calculation"),
    words: (await import("./ayadi-calculation.words")).words,
  }),
  "plans-by-facing": async () => ({
    lesson: await import("./plans-by-facing"),
    words: (await import("./plans-by-facing.words")).words,
  }),
  "construction-sequence": async () => ({
    lesson: await import("./construction-sequence"),
    words: (await import("./construction-sequence.words")).words,
  }),
  // The plan maker brings its own words: see plan-maker.tsx.
  "house-plan-maker": async () => ({ lesson: await import("./house-plan-maker"), words: {} }),
};
